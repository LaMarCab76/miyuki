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
    let mut command = Command::new(docker);
    // Apps opened from Finder get a minimal PATH. Docker needs its credential helper
    // (docker-credential-desktop), which lives next to the CLI, to pull and build images.
    if let Some(dir) = std::path::Path::new(docker).parent().filter(|d| d.is_dir()) {
        let path = std::env::var_os("PATH").unwrap_or_default();
        let paths = std::iter::once(dir.to_path_buf()).chain(std::env::split_paths(&path));
        if let Ok(joined) = std::env::join_paths(paths) {
            command.env("PATH", joined);
        }
    }
    command
}

/// The Docker CLI cannot reach its engine: Docker Desktop is closed or still starting.
fn engine_down(stderr: &str) -> bool {
    let s = stderr.to_lowercase();
    s.contains("failed to connect to the docker api")
        || s.contains("cannot connect to the docker daemon")
        || s.contains("is the docker daemon running")
        || s.contains("docker.sock")
}
const ENGINE_DOWN: &str = "Docker no está en ejecución. Abrí Docker Desktop, esperá a que indique \
    «Engine running» y volvé a intentar.";

fn engine_ready() -> std::result::Result<(), String> {
    let out = docker()
        .args(["info", "--format", "{{.ServerVersion}}"])
        .output()
        .map_err(|e| format!("No se encontró Docker. Instalá Docker Desktop. {e}"))?;
    if out.status.success() {
        Ok(())
    } else {
        Err(String::from_utf8_lossy(&out.stderr).into_owned())
    }
}

/// Starts Docker Desktop when its engine is down and waits until it answers.
fn ensure_engine() -> Result<()> {
    let Err(detail) = engine_ready() else {
        return Ok(());
    };
    if !engine_down(&detail) {
        return Err(detail);
    }
    #[cfg(target_os = "macos")]
    let launched = Command::new("open")
        .args(["-g", "-a", "Docker"])
        .status()
        .is_ok_and(|s| s.success());
    #[cfg(target_os = "windows")]
    let launched = std::env::var_os("ProgramFiles")
        .map(|p| std::path::PathBuf::from(p).join("Docker/Docker/Docker Desktop.exe"))
        .is_some_and(|exe| Command::new(exe).spawn().is_ok());
    #[cfg(not(any(target_os = "macos", target_os = "windows")))]
    let launched = false;
    if !launched {
        return Err(ENGINE_DOWN.into());
    }
    for _ in 0..60 {
        std::thread::sleep(Duration::from_secs(2));
        if engine_ready().is_ok() {
            return Ok(());
        }
    }
    Err(
        "Docker Desktop se está abriendo pero su motor todavía no responde. Esperá a que \
        indique «Engine running» y volvé a intentar."
            .into(),
    )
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
/// Its tag changes with `wollok/evaluate.cjs`, so an installed app builds the new one.
const WOLLOK_IMAGE: &str = "miyuki-wollok-local:4.3.0-2";
pub fn start(language: &str, resources: &std::path::Path) -> Result<()> {
    ensure_engine()?;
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
    // Pull into the dedicated inner daemon, only when the image is missing. The image name is
    // supplied by the installed runner.
    compose(&["exec","-T",language,"bundle","exec","ruby","-e",
        "require_relative Dir['lib/*_runner.rb'].first; image = Mumukit.config.docker_image; Docker::Image.exist?(image) || Docker::Image.create('fromImage' => image)"])
}

/// What the student needs to know about an evaluator before relying on it.
pub async fn status(language: &str) -> Value {
    let state =
        |state: &str, detail: String| json!({"language":language,"state":state,"detail":detail});
    let engine = tauri::async_runtime::spawn_blocking(engine_ready).await;
    match engine {
        Ok(Ok(())) => (),
        Ok(Err(detail)) if engine_down(&detail) => return state("docker_off", ENGINE_DOWN.into()),
        Ok(Err(detail)) => return state("error", detail),
        Err(e) => return state("error", e.to_string()),
    }
    let image = match language {
        // Wollok has no service: its image lives in the host's Docker and runs once per evaluation.
        "wollok" => {
            let present = tauri::async_runtime::spawn_blocking(|| {
                docker()
                    .args(["image", "inspect", "--format", "{{.Id}}", WOLLOK_IMAGE])
                    .output()
                    .is_ok_and(|o| o.status.success())
            })
            .await
            .unwrap_or(false);
            return if present {
                state("ready", String::new())
            } else {
                state("missing", "Falta preparar la imagen de Wollok.".into())
            };
        }
        "haskell" | "prolog" => match info(language).await {
            Some(image) => image,
            None => {
                return state(
                    "stopped",
                    format!("El evaluador {language} no está iniciado."),
                )
            }
        },
        _ => {
            return state(
                "error",
                format!("No hay evaluador configurado para {language}."),
            )
        }
    };
    // Haskell and Prolog run each submission in an image of the inner Docker daemon.
    let inner = tauri::async_runtime::spawn_blocking(move || {
        compose(&[
            "exec",
            "-T",
            "miyuki-dind",
            "docker",
            "image",
            "inspect",
            "--format",
            "{{.Id}}",
            &image,
        ])
    })
    .await;
    match inner {
        Ok(Ok(())) => state("ready", String::new()),
        Ok(Err(detail)) if detail.contains("No such") => state(
            "missing",
            format!("Falta descargar la imagen del evaluador {language}."),
        ),
        Ok(Err(detail)) => state("error", detail),
        Err(e) => state("error", e.to_string()),
    }
}
/// The image a running Haskell or Prolog service evaluates with, or None if it does not answer.
async fn info(language: &str) -> Option<String> {
    let client = reqwest::Client::builder()
        .no_proxy()
        .timeout(Duration::from_secs(3))
        .build()
        .ok()?;
    let url = format!("http://127.0.0.1:{}/info", port(language).ok()?);
    let body: Value = client.get(url).send().await.ok()?.json().await.ok()?;
    body["worker_image"].as_str().map(str::to_owned)
}
/// The first Haskell evaluation compiles with GHC under emulation and can take minutes. An
/// exam warms it up during the check before the clock starts.
pub async fn warm(language: &str) -> Result<()> {
    if language != "haskell" {
        return Ok(());
    }
    let request = json!({"content":"calentar :: Bool\ncalentar = True","extra":"\n","expectations":[],
        "test":"describe \"calentar\" $ do\n  it \"compila\" $ calentar `shouldBe` True"});
    http(language, "test", &request)
        .await
        .map(|_| ())
        .map_err(|e| e.to_string())
}
/// Why an evaluation produced no result.
#[derive(Debug)]
pub enum Failure {
    /// The evaluator is not available: Docker closed, image missing, no connection or an HTTP
    /// timeout. Nothing is known about the submission, so it stays pending.
    Infra(String),
    /// The submission itself was stopped: it does not terminate or uses too much memory.
    Submission(String),
}
impl std::fmt::Display for Failure {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            Failure::Infra(m) | Failure::Submission(m) => f.write_str(m),
        }
    }
}
/// The correct option of a choice exercise that is corrected in Rust, without a runner.
pub fn local_choice(ex: &Exercise) -> Option<String> {
    if ex.kind != "Problem" || ex.language != "text" || !matches!(ex.editor, 3 | 4) {
        return None;
    }
    let request = &ex.request;
    let rule = serde_yaml::from_str::<Value>(request["test"].as_str().unwrap_or("")).ok()?;
    let equal = rule["equal"].as_str()?;
    (rule.as_object().is_some_and(|o| o.len() == 1)
        && request["expectations"] == json!([])
        && request["custom_expectations"]
            .as_str()
            .unwrap_or("")
            .trim()
            .is_empty())
    .then(|| equal.to_string())
}
/// A wrong answer shows the correct option, why it is correct and, when the catalog explains it,
/// the reasoning behind the option that was chosen.
fn choice_result(ex: &Exercise, answer: &str, content: &str) -> Value {
    if ex.editor == 4 {
        return selection_result(ex, answer, content);
    }
    if content == answer {
        return simple("passed");
    }
    let why = ex
        .choices
        .iter()
        .position(|c| c == content)
        .and_then(|i| ex.why.get(i))
        .map(|w| crate::catalog::markdown(w))
        .unwrap_or_default();
    // Single choice only: a multiple-choice answer is a list of indexes.
    let reveal = ex.editor == 3;
    let mut result = simple("failed");
    result["choice"] = json!({
        "chosen": content,
        "why": why,
        "answer": if reveal { answer } else { "" },
        "explanation": if reveal { ex.corollary.as_str() } else { "" },
    });
    result
}
/// The positions of a multiple selection, as the desktop sends them: «0:2».
fn positions(answer: &str) -> Option<Vec<usize>> {
    let mut positions = answer
        .split(':')
        .filter(|s| !s.trim().is_empty())
        .map(|s| s.trim().parse().ok())
        .collect::<Option<Vec<usize>>>()?;
    positions.sort_unstable();
    positions.dedup();
    Some(positions)
}
/// All or nothing. A wrong selection explains each option marked by mistake and each correct
/// option left out, and shows the correct selection.
fn selection_result(ex: &Exercise, answer: &str, content: &str) -> Value {
    let right = positions(answer).unwrap_or_default();
    let chosen = positions(content).unwrap_or_default();
    if chosen == right {
        return simple("passed");
    }
    let explain = |&i: &usize| json!({"option":ex.choices.get(i),"why":ex.why.get(i).map(|w| crate::catalog::markdown(w)).unwrap_or_default()});
    let mut result = simple("failed");
    result["choice"] = json!({
        "chosen": content,
        "why": "",
        "answer": answer,
        "answers": right.iter().filter_map(|&i| ex.choices.get(i)).collect::<Vec<_>>(),
        "wrong": chosen.iter().filter(|i| !right.contains(i)).map(explain).collect::<Vec<_>>(),
        "missing": right.iter().filter(|i| !chosen.contains(i)).map(explain).collect::<Vec<_>>(),
        "explanation": ex.corollary,
    });
    result
}
fn simple(status: &str) -> Value {
    json!({"status":status,"tests":[],"out":""})
}

/// Practice: a submission stopped for time or memory is a result («Evaluación interrumpida»),
/// and an unavailable evaluator is an error to show.
pub async fn run(
    ex: &Exercise,
    action: &str,
    content: &str,
    query: &str,
    cookie: &[String],
) -> Result<Value> {
    practice(action, evaluate(ex, action, content, query, cookie).await)
}
fn practice(action: &str, evaluated: std::result::Result<Value, Failure>) -> Result<Value> {
    match evaluated {
        Ok(result) => Ok(result),
        Err(Failure::Submission(out)) if action == "test" => {
            Ok(json!({"status":"aborted","tests":[],"out":out}))
        }
        // A console query that never ends is an error, so the console does not replay it.
        Err(failure) => Err(failure.to_string()),
    }
}
pub async fn evaluate(
    ex: &Exercise,
    action: &str,
    content: &str,
    query: &str,
    cookie: &[String],
) -> std::result::Result<Value, Failure> {
    let infra = |e: String| Failure::Infra(e);
    if action == "confirm" && ex.kind == "Reading" {
        return Ok(simple("passed"));
    }
    if ex.manual {
        return Err(infra("Este ejercicio requiere revisión docente.".into()));
    }
    let mut request = ex.request.clone();
    match action {
        "test" if ex.kind == "Problem" => {
            if let Some(answer) = local_choice(ex) {
                return Ok(choice_result(ex, &answer, content));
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
        _ => return Err(infra("Esta acción no corresponde al ejercicio.".into())),
    }
    let body = if ex.language == "wollok" {
        request["action"] = json!(action);
        let input = serde_json::to_vec(&request).map_err(|e| infra(e.to_string()))?;
        tauri::async_runtime::spawn_blocking(move || wollok(&input))
            .await
            .map_err(|e| infra(e.to_string()))??
    } else {
        classify(&ex.language, http(&ex.language, action, &request).await?)?
    };
    normalize(&body, action, &request, &ex.language, ex.builtin).map_err(infra)
}
/// Haskell and Prolog services answer 200 even when they could not run the submission: a Ruby
/// exception from their Docker client (missing worker image, inner daemon down) comes back as
/// `errored`, and a submission stopped after their time limit as `aborted`.
fn classify(language: &str, body: Value) -> std::result::Result<Value, Failure> {
    let out = body["out"].as_str().unwrap_or("");
    let tests = body["testResults"]
        .as_array()
        .is_some_and(|t| !t.is_empty());
    match body["exit"].as_str() {
        Some("errored")
            if [
                "(Errno::",
                "Docker::Error",
                "Excon::Error",
                "/vendor/bundle/ruby/",
                "/usr/local/lib/ruby/",
                "No such image",
                "docker.sock",
            ]
            .iter()
            .any(|s| out.contains(s)) =>
        {
            Err(Failure::Infra(format!(
                "El evaluador {language} está desconectado: no pudo correr la solución."
            )))
        }
        Some("aborted") if !tests => Err(Failure::Submission(if out.is_empty() {
            "La evaluación superó el límite de tiempo: revisá que tu solución termine.".into()
        } else {
            out.to_owned()
        })),
        _ => Ok(body),
    }
}
/// Haskell and Prolog services stop a submission after a few seconds and answer `aborted`. The
/// HTTP timeout stays well above that limit (GHC compiles under emulation on Apple Silicon), so
/// it only expires when the service hangs.
async fn http(
    language: &str,
    action: &str,
    request: &Value,
) -> std::result::Result<Value, Failure> {
    let url = format!(
        "http://127.0.0.1:{}/{action}",
        port(language).map_err(Failure::Infra)?
    );
    post(language, &url, request).await
}
async fn post(language: &str, url: &str, request: &Value) -> std::result::Result<Value, Failure> {
    let infra = |e: String| Failure::Infra(e);
    let client = reqwest::Client::builder()
        .no_proxy()
        .redirect(reqwest::redirect::Policy::none())
        .timeout(Duration::from_secs(180))
        .build()
        .map_err(|e| infra(e.to_string()))?;
    let response = client.post(url).json(request).send().await.map_err(|e| {
        infra(if e.is_connect() {
            format!(
                "El evaluador {language} está desconectado. Iniciá el servicio y volvé a intentar."
            )
        } else if e.is_timeout() {
            "El evaluador superó el tiempo de espera.".into()
        } else {
            e.to_string()
        })
    })?;
    let code = response.status();
    let body: Value = response
        .json()
        .await
        .map_err(|_| infra(format!("Respuesta inválida del evaluador (HTTP {code}).")))?;
    if !code.is_success() {
        return Err(infra(format!(
            "Error del evaluador (HTTP {code}): {}",
            body["out"].as_str().unwrap_or("")
        )));
    }
    Ok(body)
}
fn wollok(input: &[u8]) -> std::result::Result<Value, Failure> {
    let infra = |e: String| Failure::Infra(e);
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
        .map_err(|e| infra(format!("El evaluador wollok está desconectado: {e}")))?;
    let written = child.stdin.take().unwrap().write_all(input);
    let out = child.wait_with_output().map_err(|e| infra(e.to_string()))?;
    if !out.status.success() {
        return Err(wollok_failure(
            out.status.code(),
            &String::from_utf8_lossy(&out.stderr),
        ));
    }
    written.map_err(|e| infra(e.to_string()))?;
    // The result is the last line: anything printed before it is not the evaluator's.
    let last = out
        .stdout
        .split(|b| *b == b'\n')
        .rfind(|l| !l.iter().all(u8::is_ascii_whitespace))
        .unwrap_or(&[]);
    serde_json::from_slice(last).map_err(|e| infra(e.to_string()))
}
fn wollok_failure(code: Option<i32>, detail: &str) -> Failure {
    let infra = |e: String| Failure::Infra(e);
    match code {
        _ if engine_down(detail) => infra(format!(
            "El evaluador wollok está desconectado. {ENGINE_DOWN}"
        )),
        Some(125) if detail.contains("No such image") => {
            infra("El evaluador wollok está desconectado: falta preparar su imagen.".into())
        }
        Some(125) => infra(format!("El evaluador wollok está desconectado. {detail}")),
        // The evaluator's timeout (124), the kernel's OOM kill (137) or V8 running out of heap
        // (134): the submission does not terminate or uses too much memory.
        Some(124 | 134 | 137) => Failure::Submission(
            "Wollok superó el límite de tiempo o de memoria: revisá que tu solución termine."
                .into(),
        ),
        _ => infra(format!("Error de Wollok: {detail}")),
    }
}
fn normalize(
    body: &Value,
    action: &str,
    request: &Value,
    language: &str,
    builtin: bool,
) -> Result<Value> {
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
    // The Prolog service loads a file with syntax errors anyway and reports them in `out`, with
    // the tests that did not need the broken clauses passing.
    if language == "prolog" && action == "test" && status == "passed" && out.contains("ERROR:") {
        status = "errored";
    }
    let mut expectations = body["expectationResults"]
        .as_array()
        .cloned()
        .unwrap_or_default();
    // Built-in books grade only the expectations they declare, not the service's automatic
    // smells (such as one-letter names, common in exam code like `f`).
    // The service answers the declared ones first, in order (possibly renamed, like HasGuards →
    // UsesGuards), and appends its smells.
    if builtin {
        expectations.truncate(request["expectations"].as_array().map_or(0, Vec::len));
    }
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
    fn closed_docker_desktop_is_detected() {
        // The message from the user's screen when Docker Desktop is closed.
        assert!(engine_down("failed to connect to the docker API at unix:///Users/a/.docker/run/docker.sock; check if the path is correct and if the daemon is running: dial unix /Users/a/.docker/run/docker.sock: connect: no such file or directory"));
        assert!(engine_down("Cannot connect to the Docker daemon at unix:///var/run/docker.sock. Is the docker daemon running?"));
        assert!(!engine_down("pull access denied for miyuki"));
    }
    #[test]
    fn warnings_and_mixed_results() {
        let mut r = json!({"exit":"passed","testResults":[{"title":"sample","status":"passed"}],"expectationResults":[{"result":false}]});
        let status = |r: &Value, request: &Value, builtin: bool| {
            normalize(r, "test", request, "haskell", builtin).unwrap()["status"].clone()
        };
        assert_eq!(
            status(&r, &json!({"test":"it x"}), false),
            "passed_with_warnings"
        );
        assert_eq!(status(&r, &json!({}), false), "failed");
        r["exit"] = json!("errored");
        r["out"] = json!("error");
        assert_eq!(status(&r, &json!({}), false), "failed");
    }
    #[test]
    fn builtin_books_ignore_automatic_smells() {
        let smell = json!({"expectation":{"binding":"f","inspection":"HasTooShortIdentifiers"},"result":false});
        let result = |inspection: &str, ok: bool| json!({"expectation":{"binding":"f","inspection":inspection},"result":ok});
        let passed = |expectations: Vec<Value>| json!({"testResults":[{"title":"t","status":"passed"}],"expectationResults":expectations});
        let request = |declared: &[&str]| json!({"test":"it x","expectations":declared.iter().map(|i| json!({"binding":"f","inspection":i})).collect::<Vec<_>>()});
        let run = |r: &Value, request: &Value, builtin| {
            normalize(r, "test", request, "haskell", builtin).unwrap()
        };
        let none = request(&[]);
        let only_smell = passed(vec![smell.clone()]);
        assert_eq!(run(&only_smell, &none, true)["status"], "passed");
        assert_eq!(run(&only_smell, &none, true)["expectations"], json!([]));
        assert_eq!(
            run(&only_smell, &none, false)["status"],
            "passed_with_warnings"
        );
        // The declared ones come first and still count, even renamed by the service.
        let guards = request(&["HasGuards"]);
        let met = passed(vec![result("UsesGuards", true), smell.clone()]);
        assert_eq!(run(&met, &guards, true)["status"], "passed");
        assert_eq!(
            run(&met, &guards, true)["expectations"],
            json!([result("UsesGuards", true)])
        );
        let unmet = passed(vec![result("UsesGuards", false), smell]);
        assert_eq!(run(&unmet, &guards, true)["status"], "passed_with_warnings");
    }
    #[test]
    fn runner_failures_are_told_apart_from_submissions() {
        let infra = |r: std::result::Result<Value, Failure>| matches!(r, Err(Failure::Infra(_)));
        let submission =
            |r: std::result::Result<Value, Failure>| matches!(r, Err(Failure::Submission(_)));
        // What Mumukit answers when its Docker client fails, plain (Haskell) and as Markdown
        // (Prolog).
        let ruby = "No such file or directory - connect(2) for /var/run/docker.sock (Errno::ENOENT)\n/usr/local/lib/ruby/3.2.0/socket.rb:1";
        assert!(infra(classify(
            "haskell",
            json!({"exit":"errored","out":ruby})
        )));
        let markdown =
            "**Docker::Error::NotFoundError: No such image: mumuki/mumuki-plunit-worker:2.0**";
        assert!(infra(classify(
            "prolog",
            json!({"exit":"errored","out":markdown})
        )));
        // A compilation error of the submission is a result.
        let compile =
            json!({"exit":"errored","out":"Solution.hs:3:7: error: Variable not in scope: fliter"});
        assert_eq!(classify("haskell", compile.clone()).unwrap(), compile);
        // A submission stopped for time: aborted, with or without the service's message.
        assert!(submission(classify(
            "prolog",
            json!({"exit":"aborted","out":""})
        )));
        match classify(
            "haskell",
            json!({"exit":"aborted","out":"Execution time limit of 4s exceeded"}),
        ) {
            Err(Failure::Submission(out)) => assert!(out.contains("time limit")),
            other => panic!("{other:?}"),
        }
        assert!(classify("haskell", json!({"exit":"passed","testResults":[]})).is_ok());
        // Wollok, by exit code.
        assert!(matches!(
            wollok_failure(Some(124), ""),
            Failure::Submission(_)
        ));
        assert!(matches!(
            wollok_failure(Some(137), ""),
            Failure::Submission(_)
        ));
        assert!(matches!(
            wollok_failure(Some(134), "FATAL ERROR: heap limit"),
            Failure::Submission(_)
        ));
        assert!(matches!(
            wollok_failure(Some(125), "Unable to find image: No such image: miyuki-wollok-local"),
            Failure::Infra(m) if m.contains("falta preparar")
        ));
        assert!(matches!(
            wollok_failure(Some(1), "Cannot connect to the Docker daemon at unix:///var/run/docker.sock"),
            Failure::Infra(m) if m.contains("Docker Desktop")
        ));
        assert!(matches!(wollok_failure(Some(1), "boom"), Failure::Infra(_)));
    }
    #[test]
    fn only_a_test_turns_an_interrupted_submission_into_a_result() {
        let stopped = || Err(Failure::Submission("tiempo".into()));
        assert_eq!(practice("test", stopped()).unwrap()["status"], "aborted");
        // The console must not keep a query that never ends.
        assert!(practice("query", stopped()).is_err());
        assert!(practice("try", stopped()).is_err());
        assert!(practice("test", Err(Failure::Infra("x".into()))).is_err());
    }
    #[test]
    fn a_closed_port_is_a_disconnected_runner() {
        let failure =
            tauri::async_runtime::block_on(post("haskell", "http://127.0.0.1:9/test", &json!({})));
        assert!(matches!(failure, Err(Failure::Infra(m)) if m.contains("desconectado")));
    }
    #[test]
    fn prolog_syntax_errors_do_not_pass() {
        // What the Prolog service answers for a clause with a syntax error and a trivial test.
        let body = json!({"exit":"passed","out":"```\nERROR: solution:3:22: Syntax error: Operator expected\n```"});
        let status = |language| {
            normalize(&body, "test", &json!({}), language, true).unwrap()["status"].clone()
        };
        assert_eq!(status("prolog"), "errored");
        let warning = json!({"exit":"passed","out":"Warning: Test succeeded with choicepoint"});
        assert_eq!(
            normalize(&warning, "test", &json!({}), "prolog", true).unwrap()["status"],
            "passed"
        );
    }
    fn choice(editor: i64, choices: &[&str], answer: &str) -> Exercise {
        Exercise {
            name: "x".into(),
            description: String::new(),
            hint: String::new(),
            corollary: "<p>porque</p>".into(),
            kind: "Problem".into(),
            language: "text".into(),
            extension: "txt".into(),
            comment_type: String::new(),
            editor,
            layout: 0,
            number: 1,
            visible_extra: None,
            initial: String::new(),
            choices: choices.iter().map(|c| c.to_string()).collect(),
            queriable: false,
            evaluator: false,
            why: choices.iter().map(|c| format!("why {c}")).collect(),
            request: json!({"test":format!("equal: '{answer}'"),"expectations":[],"custom_expectations":""}),
            manual: false,
            builtin: true,
        }
    }
    #[test]
    fn multiple_selection_is_all_or_nothing_and_explains_each_option() {
        let ex = choice(4, &["a", "b", "c", "d"], "0:2");
        let answer = local_choice(&ex).unwrap();
        assert_eq!(answer, "0:2");
        assert_eq!(choice_result(&ex, &answer, "0:2")["status"], "passed");
        // The order the options were marked in does not matter.
        assert_eq!(choice_result(&ex, &answer, "2:0")["status"], "passed");
        let r = choice_result(&ex, &answer, "0:1");
        assert_eq!(r["status"], "failed");
        assert_eq!(r["choice"]["answers"], json!(["a", "c"]));
        assert_eq!(
            r["choice"]["wrong"],
            json!([{"option":"b","why":"<p>why b</p>\n"}])
        );
        assert_eq!(
            r["choice"]["missing"],
            json!([{"option":"c","why":"<p>why c</p>\n"}])
        );
        assert_eq!(r["choice"]["explanation"], "<p>porque</p>");
        assert_eq!(choice_result(&ex, &answer, "")["status"], "failed");
        assert_eq!(choice_result(&ex, &answer, "0:2:9")["status"], "failed");
    }
}
