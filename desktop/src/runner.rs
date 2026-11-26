use crate::{catalog::Exercise, error, Result};
use serde_json::{json, Value};
use std::{
    io::Write,
    process::{Command, Stdio},
    time::Duration,
};

fn port(language: &str) -> Result<u16> {
    match language {
        "haskell" => Ok(3030),
        "bash" => Ok(3031),
        "html" => Ok(3032),
        "prolog" => Ok(3033),
        "text" => Ok(3034),
        "wollok" => Ok(3035),
        _ => Err(format!("No hay evaluador configurado para {language}.")),
    }
}

fn docker() -> Command {
    #[cfg(target_os = "macos")]
    let docker = [
        "/Applications/Docker.app/Contents/Resources/bin/docker",
        "/opt/homebrew/bin/docker",
        "/usr/local/bin/docker",
    ]
    .into_iter()
    .find(|path| std::path::Path::new(path).is_file())
    .unwrap_or("docker");
    #[cfg(not(target_os = "macos"))]
    let docker = "docker";
    Command::new(docker)
}

fn compose(args: &[&str]) -> Result<()> {
    let mut child = docker()
        .args(["compose", "-p", "miyuki-desktop", "-f", "-"])
        .args(args)
        .stdin(Stdio::piped())
        .stdout(Stdio::null())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|e| format!("No se pudo iniciar Docker Compose. {e}"))?;
    if let Some(mut stdin) = child.stdin.take() {
        stdin
            .write_all(include_bytes!("../runners.yml"))
            .map_err(error)?;
    }
    let out = child.wait_with_output().map_err(error)?;
    if !out.status.success() {
        return Err(String::from_utf8_lossy(&out.stderr)
            .lines()
            .rev()
            .take(3)
            .collect::<Vec<_>>()
            .into_iter()
            .rev()
            .collect::<Vec<_>>()
            .join("\n"));
    }
    Ok(())
}
const WOLLOK_IMAGE: &str = "miyuki-wollok-local:4.3.0-1";
pub fn start(language: &str, resources: &std::path::Path) -> Result<()> {
    if language == "wollok" {
        let out = docker()
            .args(["build", "-t", WOLLOK_IMAGE])
            .arg(resources.join("wollok"))
            .output()
            .map_err(error)?;
        return if out.status.success() {
            Ok(())
        } else {
            Err(String::from_utf8_lossy(&out.stderr)
                .chars()
                .rev()
                .take(1200)
                .collect::<String>()
                .chars()
                .rev()
                .collect())
        };
    }
    if !matches!(language, "haskell" | "bash" | "html" | "prolog" | "text") {
        return Err(format!("PDEP no distribuye el servicio {language}. Podés conectar un runner compatible en localhost:{}.",port(language)?));
    }
    compose(&["up", "-d", "--wait", "--wait-timeout", "120", language])?;
    if language == "text" {
        return Ok(());
    }
    // Pull into the dedicated inner daemon. The image name is supplied by the installed runner.
    compose(&["exec","-T",language,"bundle","exec","ruby","-e",
        "require_relative Dir['lib/*_runner.rb'].first; Docker::Image.create('fromImage' => Mumukit.config.docker_image)"])
}
fn simple(status: &str) -> Value {
    json!({"status":status,"tests":[],"out":""})
}

pub async fn run(
    ex: &Exercise,
    action: &str,
    content: &str,
    query: &str,
    cookie: &[String],
) -> Result<Value> {
    if action == "confirm" && ex.kind == "Reading" {
        return Ok(simple("passed"));
    }
    if ex.manual {
        return Err("Este ejercicio requiere revisión docente.".into());
    }
    let mut request = ex.request.clone();
    match action {
        "test" if ex.kind == "Problem" => {
            if ex.language == "text" && matches!(ex.editor, 3 | 4) {
                if let Ok(rule) =
                    serde_yaml::from_str::<Value>(request["test"].as_str().unwrap_or(""))
                {
                    if let Some(equal) = rule["equal"].as_str() {
                        if rule.as_object().is_some_and(|o| o.len() == 1)
                            && request["expectations"] == json!([])
                            && request["custom_expectations"]
                                .as_str()
                                .unwrap_or("")
                                .trim()
                                .is_empty()
                        {
                            return Ok(simple(if content == equal { "passed" } else { "failed" }));
                        }
                    }
                }
            }
            request.as_object_mut().unwrap().remove("goal");
            request["content"] = json!(content);
        }
        "query" if ex.queriable && matches!(ex.kind.as_str(), "Playground" | "Problem") => {
            request = json!({"query":query,"cookie":cookie,"content":content,"extra":request["extra"],"settings":request["settings"]});
        }
        "try" if ex.kind == "Interactive" => {
            request = json!({"query":query,"cookie":cookie,"extra":request["extra"],"settings":request["settings"],"goal":request["goal"],"locale":request["locale"]});
        }
        _ => return Err("Esta acción no corresponde al ejercicio.".into()),
    }
    if ex.language == "wollok" {
        request["action"] = json!(action);
        let input = serde_json::to_vec(&request).map_err(error)?;
        let body = tauri::async_runtime::spawn_blocking(move || wollok(&input))
            .await
            .map_err(error)??;
        return normalize(&body, action, &request);
    }
    let url = format!("http://127.0.0.1:{}/{action}", port(&ex.language)?);
    let client = reqwest::Client::builder()
        .no_proxy()
        .redirect(reqwest::redirect::Policy::none())
        .timeout(Duration::from_secs(90))
        .build()
        .map_err(error)?;
    let response = client.post(url).json(&request).send().await.map_err(|e| {
        if e.is_connect() {
            format!(
                "El evaluador {} está desconectado. Iniciá el servicio y volvé a intentar.",
                ex.language
            )
        } else if e.is_timeout() {
            "El evaluador superó el tiempo de espera.".into()
        } else {
            e.to_string()
        }
    })?;
    let code = response.status();
    let body: Value = response
        .json()
        .await
        .map_err(|_| format!("Respuesta inválida del evaluador (HTTP {code})."))?;
    if !code.is_success() {
        return Err(format!(
            "Error del evaluador (HTTP {code}): {}",
            body["out"].as_str().unwrap_or("")
        ));
    }
    normalize(&body, action, &request)
}
fn wollok(input: &[u8]) -> Result<Value> {
    let mut child = docker()
        .args([
            "run",
            "--pull=never",
            "--rm",
            "-i",
            "--network",
            "none",
            "--read-only",
            "--cap-drop=ALL",
            "--security-opt=no-new-privileges",
            "--pids-limit=48",
            "--memory=320m",
            "--cpus=1",
            WOLLOK_IMAGE,
        ])
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|e| format!("El evaluador wollok está desconectado: {e}"))?;
    let written = child.stdin.take().unwrap().write_all(input);
    let out = child.wait_with_output().map_err(error)?;
    if !out.status.success() {
        let detail = String::from_utf8_lossy(&out.stderr);
        return Err(match out.status.code() {
            Some(125) => format!("El evaluador wollok está desconectado. {detail}"),
            Some(124 | 137) => "Wollok superó el límite de tiempo o memoria.".into(),
            _ => format!("Error de Wollok: {detail}"),
        });
    }
    written.map_err(error)?;
    serde_json::from_slice(&out.stdout).map_err(error)
}
fn normalize(body: &Value, action: &str, request: &Value) -> Result<Value> {
    let mut tests = body["testResults"].as_array().cloned().unwrap_or_default();
    // Wollok-TS reports test names with their source quotes.
    for t in &mut tests {
        if let Some(title) = t["title"].as_str() {
            if let Some(inner) = title.strip_prefix('"').and_then(|s| s.strip_suffix('"')) {
                t["title"] = json!(inner);
            }
        }
    }
    let out = body["out"].as_str().unwrap_or("");
    let mut status = if action == "test" && !tests.is_empty() {
        if tests.iter().all(|t| t["status"] == "passed")
            && (out.is_empty() || body["exit"] == "passed")
        {
            "passed"
        } else {
            "failed"
        }
    } else {
        body["exit"]
            .as_str()
            .ok_or("El evaluador no informó un estado.")?
    };
    let expectations = body["expectationResults"]
        .as_array()
        .cloned()
        .unwrap_or_default();
    if status == "passed" && expectations.iter().any(|e| e["result"] != true) {
        status = if request["test"].as_str().unwrap_or("").trim().is_empty() {
            "failed"
        } else {
            "passed_with_warnings"
        };
    }
    Ok(
        json!({"status":status,"tests":tests,"out":out,"expectations":expectations,"feedback":body["feedback"],"query_result":body["queryResult"]}),
    )
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn warnings_and_mixed_results() {
        let mut r = json!({"exit":"passed","testResults":[{"title":"sample","status":"passed"}],"expectationResults":[{"result":false}]});
        assert_eq!(
            normalize(&r, "test", &json!({"test":"it x"})).unwrap()["status"],
            "passed_with_warnings"
        );
        assert_eq!(
            normalize(&r, "test", &json!({})).unwrap()["status"],
            "failed"
        );
        r["exit"] = json!("errored");
        r["out"] = json!("error");
        assert_eq!(
            normalize(&r, "test", &json!({})).unwrap()["status"],
            "failed"
        );
    }
}
