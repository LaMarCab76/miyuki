mod catalog;
mod content;
mod exam;
mod runner;
mod store;

use rusqlite::{params, Connection, OptionalExtension};
use serde_json::{json, Value};
use std::{
    path::PathBuf,
    sync::{
        atomic::{AtomicBool, Ordering},
        Mutex, MutexGuard,
    },
    time::{SystemTime, UNIX_EPOCH},
};
use store::Lab;
use tauri::{Manager, State};

type Result<T> = std::result::Result<T, String>;
fn error(e: impl std::fmt::Display) -> String {
    e.to_string()
}
struct Desktop {
    lab: Mutex<Lab>,
    dir: PathBuf,
    /// A simulacro is being corrected: its code runs one item at a time, outside the lock.
    grading: AtomicBool,
}
impl Desktop {
    fn lock(&self) -> Result<MutexGuard<'_, Lab>> {
        self.lab.lock().map_err(error)
    }
}
#[tauri::command]
fn bootstrap(state: State<Desktop>) -> Result<Value> {
    Ok(
        json!({"accepted":state.lock()?.pref("license")?.is_some(),"principles":include_str!("../../PRINCIPLES"),"license":include_str!("../../LICENSE"),"agpl":include_str!("../../agpl-3.0.txt"),"authors":include_str!("../../AUTHORS")}),
    )
}
#[tauri::command]
fn accept_license(state: State<Desktop>) -> Result<()> {
    state
        .lock()?
        .user
        .execute(
            "INSERT OR REPLACE INTO preferences VALUES('license','1')",
            [],
        )
        .map_err(error)?;
    Ok(())
}
#[tauri::command]
fn quit(app: tauri::AppHandle) {
    app.exit(0)
}
#[tauri::command]
fn open_reference(href: String) -> Result<()> {
    let url = reqwest::Url::parse(&href).map_err(error)?;
    if !matches!(url.scheme(), "http" | "https") || url.host_str().is_none() {
        return Err("Enlace no compatible.".into());
    }
    #[cfg(target_os = "macos")]
    let mut cmd = std::process::Command::new("open");
    #[cfg(target_os = "linux")]
    let mut cmd = std::process::Command::new("xdg-open");
    #[cfg(target_os = "windows")]
    let mut cmd = {
        let mut c = std::process::Command::new("rundll32.exe");
        c.arg("url.dll,FileProtocolHandler");
        c
    };
    cmd.arg(url.as_str()).spawn().map_err(error)?;
    Ok(())
}
#[tauri::command]
fn overview(state: State<Desktop>) -> Result<Value> {
    state.lock()?.overview()
}
#[tauri::command]
fn library(state: State<Desktop>) -> Result<Value> {
    state.lock()?.library()
}
/// Opens a shelf of the library (`starter:{org}` or `external`) and returns its overview.
#[tauri::command]
fn open_book(state: State<Desktop>, shelf: String) -> Result<Value> {
    let mut lab = state.lock()?;
    lab.open_book(&shelf)?;
    lab.overview()
}
#[tauri::command]
async fn choose_catalog(state: State<'_, Desktop>) -> Result<bool> {
    let Some(file) = rfd::AsyncFileDialog::new()
        .set_title("Abrir catálogo de Miyuki")
        .add_filter("SQLite", &["sqlite3", "sqlite", "db"])
        .pick_file()
        .await
    else {
        return Ok(false);
    };
    state
        .lock()?
        .select(Some(file.path().canonicalize().map_err(error)?), None)?;
    Ok(true)
}
#[tauri::command]
fn select_org(state: State<Desktop>, id: i64) -> Result<()> {
    let mut lab = state.lock()?;
    let path = lab.path.clone();
    lab.select(path, Some(id))
}
#[tauri::command]
fn starter(state: State<Desktop>) -> Result<()> {
    state.lock()?.select(None, None)
}
#[tauri::command]
fn exercise(state: State<Desktop>, scope: String, id: i64) -> Result<Value> {
    let lab = state.lock()?;
    lab.check(&scope, id)?;
    let mut ex = catalog::exercise(&lab.catalog, id)?;
    if let Some(extra) = &mut ex.visible_extra {
        *extra = lab.resolve(id, extra, &mut vec![])?;
    }
    ex.initial = lab.resolve(id, &ex.initial, &mut vec![])?;
    let saved: Option<(Option<String>, Option<String>)> = lab
        .user
        .query_row(
            "SELECT submitted,result FROM progress WHERE scope=? AND id=?",
            params![scope, id],
            |r| Ok((r.get(0)?, r.get(1)?)),
        )
        .optional()
        .map_err(error)?;
    let (submitted, result) = saved.unwrap_or_default();
    lab.user
        .execute(
            "INSERT OR REPLACE INTO preferences VALUES(?,?)",
            params![format!("last:{scope}"), id],
        )
        .map_err(error)?;
    lab.touch(&scope)?;
    Ok(
        json!({"exercise":ex,"draft":lab.draft(id)?,"submitted":submitted,"result":result.and_then(|r|serde_json::from_str::<Value>(&r).ok())}),
    )
}
#[tauri::command]
fn save_draft(state: State<Desktop>, scope: String, id: i64, content: String) -> Result<()> {
    let lab = state.lock()?;
    lab.check(&scope, id)?;
    lab.save(id, &content)
}
#[tauri::command]
async fn evaluate(
    state: State<'_, Desktop>,
    scope: String,
    id: i64,
    action: String,
    content: String,
    query: String,
    cookie: Vec<String>,
) -> Result<Value> {
    let ex = {
        let mut lab = state.lock()?;
        lab.check(&scope, id)?;
        if lab.busy {
            return Err("Hay una evaluación en curso.".into());
        }
        let mut ex = catalog::exercise(&lab.catalog, id)?;
        for key in ["extra", "test"] {
            let s = ex.request[key].as_str().unwrap_or("");
            ex.request[key] = json!(lab.resolve(id, s, &mut vec![])?);
        }
        // Problem console queries can omit the solution. Editing already saves the draft.
        if action != "query" || ex.kind != "Problem" {
            lab.save(id, &content)?;
        }
        lab.busy = true;
        ex
    };
    let evaluated = runner::run(&ex, &action, &content, &query, &cookie).await;
    let mut lab = state.lock()?;
    lab.busy = false;
    let result = evaluated?;
    if action != "query" || (ex.kind == "Playground" && result["status"] == "passed") {
        lab.record(id, &content, &result)?;
    }
    lab.touch(&scope)?;
    Ok(result)
}
#[tauri::command]
async fn start_runner(app: tauri::AppHandle, language: String) -> Result<()> {
    let resources = app.path().resource_dir().map_err(error)?;
    tauri::async_runtime::spawn_blocking(move || runner::start(&language, &resources))
        .await
        .map_err(error)?
}
const RUNNERS: [&str; 3] = ["haskell", "prolog", "wollok"];
fn runners(languages: Vec<String>) -> Result<Vec<String>> {
    if let Some(other) = languages.iter().find(|l| !RUNNERS.contains(&l.as_str())) {
        return Err(format!("No hay evaluador configurado para {other}."));
    }
    Ok(languages)
}
/// State of each evaluator: ready, stopped, missing (image), docker_off or error. The UI polls it.
#[tauri::command]
async fn runner_status(languages: Vec<String>) -> Result<Vec<Value>> {
    let mut states = vec![];
    for language in runners(languages)? {
        states.push(runner::status(&language).await);
    }
    Ok(states)
}
/// Starts each evaluator, downloading or building its image only when it is missing. With
/// `warm`, also compiles a first Haskell submission (the exam does it before the clock starts).
#[tauri::command]
async fn prepare_runners(
    app: tauri::AppHandle,
    languages: Vec<String>,
    warm: bool,
) -> Result<Vec<Value>> {
    let resources = app.path().resource_dir().map_err(error)?;
    let mut states = vec![];
    for language in runners(languages)? {
        let (lang, dir) = (language.clone(), resources.clone());
        let started = tauri::async_runtime::spawn_blocking(move || runner::start(&lang, &dir))
            .await
            .map_err(error)?;
        let warmed = match started {
            Ok(()) if warm => runner::warm(&language).await,
            other => other,
        };
        let mut state = runner::status(&language).await;
        if let Err(e) = warmed {
            state["error"] = json!(e);
        }
        states.push(state);
    }
    Ok(states)
}
#[tauri::command]
async fn import_progress(state: State<'_, Desktop>) -> Result<Option<Value>> {
    let Some(file) = rfd::AsyncFileDialog::new()
        .add_filter("Progreso de Miyuki", &["json"])
        .pick_file()
        .await
    else {
        return Ok(None);
    };
    let bytes = std::fs::read(file.path()).map_err(error)?;
    let data = serde_json::from_slice(&bytes).map_err(error)?;
    let stamp = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_err(error)?
        .as_nanos();
    let backup = state.dir.join(format!("antes-de-importar-{stamp}.sqlite3"));
    let mut lab = state.lock()?;
    if lab.busy {
        return Err("Esperá a que termine la evaluación.".into());
    }
    lab.import(&data, &backup).map(Some)
}
#[tauri::command]
fn reset_guide(state: State<Desktop>, scope: String, guide: i64) -> Result<()> {
    let mut lab = state.lock()?;
    if lab.busy || lab.scope != scope {
        return Err("El catálogo está ocupado o cambió.".into());
    }
    let ids: Vec<i64> = lab
        .book
        .exercises
        .iter()
        .filter(|e| e.guide == guide)
        .map(|e| e.id)
        .collect();
    let tx = lab.user.transaction().map_err(error)?;
    for id in ids {
        tx.execute(
            "DELETE FROM progress WHERE scope=? AND id=?",
            params![scope, id],
        )
        .map_err(error)?;
    }
    tx.commit().map_err(error)
}
/// The simulacros to choose from and the history of submitted attempts.
#[tauri::command]
fn exam_list(state: State<Desktop>) -> Result<Value> {
    exam::list(&state.lock()?.user, store::now())
}
/// The attempt in progress or being corrected, if any: the UI opens it at launch.
#[tauri::command]
fn exam_status(state: State<Desktop>) -> Result<Value> {
    exam::status(&state.lock()?.user, store::now())
}
#[tauri::command]
fn start_exam(state: State<Desktop>, exam: i64) -> Result<Value> {
    let lab = state.lock()?;
    let now = store::now();
    let attempt = exam::start(&lab.user, exam, now)?;
    exam::view(&lab.user, attempt, now)
}
#[tauri::command]
fn exam_view(state: State<Desktop>, attempt: i64) -> Result<Value> {
    exam::view(&state.lock()?.user, attempt, store::now())
}
#[tauri::command]
fn save_exam_answer(
    state: State<Desktop>,
    attempt: i64,
    item: i64,
    content: String,
    note: String,
) -> Result<()> {
    exam::save(
        &state.lock()?.user,
        attempt,
        item,
        &content,
        &note,
        store::now(),
    )
}
/// «Verificar que compila»: loads the answer without its tests, so no result shows.
#[tauri::command]
async fn check_compiles(
    state: State<'_, Desktop>,
    attempt: i64,
    item: i64,
    content: String,
) -> Result<Value> {
    let job = {
        let mut lab = state.lock()?;
        if lab.busy {
            return Err("Hay una evaluación en curso.".into());
        }
        let job = exam::compile_job(&lab.user, attempt, item, &content, store::now())?;
        lab.busy = true;
        job
    };
    let exercise = job.exercise();
    let evaluated = runner::evaluate(&exercise, "test", &job.content, "", &[]).await;
    state.lock()?.busy = false;
    exam::compile_report(&job, evaluated)
}
#[tauri::command]
fn submit_exam(state: State<Desktop>, attempt: i64) -> Result<Value> {
    let lab = state.lock()?;
    let now = store::now();
    exam::submit(&lab.user, attempt, now)?;
    exam::result(&lab.user, attempt)
}
/// Clears the flag even when a step fails.
struct Grading<'a>(&'a AtomicBool);
impl Drop for Grading<'_> {
    fn drop(&mut self) {
        self.0.store(false, Ordering::SeqCst);
    }
}
/// Runs the code of a submitted attempt, one answer at a time. An evaluator that fails leaves its
/// answers pending and the rest go on; `retry` queues them again.
#[tauri::command]
async fn grade_exam(state: State<'_, Desktop>, attempt: i64, retry: bool) -> Result<Value> {
    if state.grading.swap(true, Ordering::SeqCst) {
        return Err("El simulacro ya se está corrigiendo.".into());
    }
    let _grading = Grading(&state.grading);
    if retry {
        exam::retry(&state.lock()?.user, attempt)?;
    }
    loop {
        let job = exam::next(&state.lock()?.user, attempt)?;
        let Some(job) = job else { break };
        let exercise = job.exercise();
        let evaluated = runner::evaluate(&exercise, "test", &job.content, "", &[]).await;
        exam::record(
            &state.lock()?.user,
            attempt,
            job.item,
            evaluated,
            store::now(),
        )?;
    }
    let lab = state.lock()?;
    exam::finish(&lab.user, attempt, store::now())?;
    exam::result(&lab.user, attempt)
}
/// Abandoning an attempt in progress deletes it: it leaves no history.
#[tauri::command]
fn abandon_exam(state: State<Desktop>, attempt: i64) -> Result<()> {
    exam::abandon(&state.lock()?.user, attempt)
}
#[tauri::command]
fn exam_result(state: State<Desktop>, attempt: i64) -> Result<Value> {
    exam::result(&state.lock()?.user, attempt)
}
/// The criteria of a rubric the student marked in the review.
#[tauri::command]
fn save_self_assessment(
    state: State<Desktop>,
    attempt: i64,
    item: i64,
    marks: Vec<bool>,
) -> Result<Value> {
    exam::assess(&state.lock()?.user, attempt, item, &marks, store::now())
}
pub fn builder() -> tauri::Builder<tauri::Wry> {
    tauri::Builder::default()
        .setup(|app| {
            let dir = app.path().app_data_dir()?;
            std::fs::create_dir_all(&dir)?;
            // Development builds share the data folder with the installed app: they keep their
            // own progress, which can start as a copy of the real one to try a migration.
            let file = if cfg!(debug_assertions) {
                "progress-dev.sqlite3"
            } else {
                "progress.sqlite3"
            };
            let lab = Lab::new(Connection::open(dir.join(file))?).map_err(std::io::Error::other)?;
            // Progress moves to the new topics once the old bank is retired. A failed copy is
            // retried at the next launch; it must never keep the app from opening.
            if !content::retired_bank_loaded() {
                if let Err(e) = lab.migrate(&dir.join("respaldos")) {
                    eprintln!("No se pudo migrar el progreso: {e}");
                }
            }
            app.manage(Desktop {
                lab: Mutex::new(lab),
                dir,
                grading: AtomicBool::new(false),
            });
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            bootstrap,
            accept_license,
            quit,
            overview,
            library,
            open_book,
            runner_status,
            prepare_runners,
            open_reference,
            choose_catalog,
            select_org,
            starter,
            exercise,
            save_draft,
            evaluate,
            start_runner,
            import_progress,
            reset_guide,
            exam_list,
            exam_status,
            start_exam,
            exam_view,
            save_exam_answer,
            check_compiles,
            submit_exam,
            grade_exam,
            abandon_exam,
            exam_result,
            save_self_assessment
        ])
}
#[cfg(test)]
mod tests;

#[cfg(feature = "ui-test")]
pub fn open_test_catalog(app: &tauri::AppHandle, path: PathBuf) -> std::result::Result<(), String> {
    app.state::<Desktop>().lock()?.select(Some(path), None)
}
