use super::*;
use rusqlite::params;

#[test]
fn draft_result_and_older_content_survive_reopen() {
    let root = std::env::temp_dir().join(format!(
        "miyuki-{}-{}.sqlite3",
        std::process::id(),
        SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .unwrap()
            .as_nanos()
    ));
    {
        let mut lab = Lab::new(Connection::open(&root).unwrap()).unwrap();
        assert_eq!(lab.org, content::ORG_ID);
        lab.select(None, Some(1)).unwrap();
        assert_eq!(lab.book.exercises.len(), 6);
        let ex = catalog::exercise(&lab.catalog, 3).unwrap();
        assert_eq!(ex.name, "El doble");
        lab.save(3, "doble x = x * 2").unwrap();
        lab.record(3, "doble x = x * 2", &json!({"status":"passed","tests":[]}))
            .unwrap();
        lab.save(3, "unfinished").unwrap();
    }
    let lab = Lab::new(Connection::open(&root).unwrap()).unwrap();
    assert_eq!(
        lab.scope, "starter:1",
        "la organización elegida se recuerda"
    );
    assert_eq!(lab.draft(3).unwrap().as_deref(), Some("unfinished"));
    assert_eq!(lab.overview().unwrap()["progress"]["3"], true);
    assert_eq!(
        lab.resolve(4, "/*...previousSolution...*/", &mut vec![])
            .unwrap(),
        "doble x = x * 2"
    );
    drop(lab);
    std::fs::remove_file(root).unwrap();
}
#[test]
fn catalog_import_is_scoped_and_idempotent() {
    let mut lab = Lab::new(Connection::open_in_memory().unwrap()).unwrap();
    let dir = std::env::temp_dir().join(format!("miyuki-import-{}", std::process::id()));
    std::fs::create_dir_all(&dir).unwrap();
    let path = dir.join("fixture.sqlite3");
    let fixture = Connection::open(&path).unwrap();
    fixture.execute_batch(include_str!("starter.sql")).unwrap();
    fixture
        .execute(
            "INSERT INTO organizations(id,name,book_id) VALUES(2,'other',1)",
            [],
        )
        .unwrap();
    drop(fixture);
    lab.select(Some(path.clone()), Some(1)).unwrap();
    let data = json!({"/organization/1/user/<incognito>/exercise/3/submission":{"submission":{"solution[content]":"good"},"result":{"status":"passed","html":"<script>bad()</script>OK"}},"/organization/2/user/<incognito>/exercise/3/submission":"invalid"});
    let backup = dir.join("backup.sqlite3");
    assert_eq!(lab.import(&data, &backup).unwrap()["imported"], 1);
    lab.save(3, "newer").unwrap();
    assert_eq!(lab.import(&data, &backup).unwrap()["imported"], 0);
    assert_eq!(lab.draft(3).unwrap().unwrap(), "newer");
    lab.select(Some(path), Some(2)).unwrap();
    assert!(lab.draft(3).unwrap().is_none());
    drop(lab);
    std::fs::remove_dir_all(dir).unwrap();
}
#[test]
fn objetos_book_is_the_default_and_complete() {
    let user = Connection::open_in_memory().unwrap();
    user.execute_batch(
        "CREATE TABLE preferences(key TEXT PRIMARY KEY,value TEXT NOT NULL);
        CREATE TABLE progress(scope TEXT NOT NULL,id INTEGER NOT NULL,draft TEXT,submitted TEXT,
            result TEXT,passed INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(scope,id));
        PRAGMA user_version=1;
        INSERT INTO preferences VALUES('organization','1');",
    )
    .unwrap();
    // A profile from the previous version opens the new book, not its former starter organization.
    let mut lab = Lab::new(user).unwrap();
    assert_eq!(lab.scope, format!("starter:{}", content::ORG_ID));
    assert_eq!(lab.book.name, "Objetos: recuperatorio");
    // Each built-in book is its own organization with only its own guides.
    for source in content::BOOKS {
        lab.select(None, Some(source.id)).unwrap();
        let guides = source.guides().unwrap();
        let total: usize = guides.iter().map(|g| g.exercises.len()).sum();
        assert_eq!(
            lab.book.guides.len(),
            guides.len(),
            "{}",
            source.organization
        );
        assert_eq!(lab.book.exercises.len(), total, "{}", source.organization);
        assert!(lab.book.guides.iter().all(|g| g.chapter_id.is_some()));
    }
    for g in &content::guides().unwrap() {
        for (i, e) in g.exercises.iter().enumerate() {
            let id = content::exercise_id(g.id, i + 1);
            let ex = catalog::exercise(&lab.catalog, id).unwrap();
            assert_eq!(ex.name, e.name);
            if e.context.is_some() || !g.context.trim().is_empty() {
                assert!(ex.description.contains("Código del enunciado"), "{}", e.name);
            }
            if e.is_choice() {
                assert_eq!((ex.language.as_str(), ex.editor), ("text", 3), "{}", e.name);
                assert!(ex.choices.contains(&e.answer));
                assert!(!ex.evaluator, "{}: se corrige sin Docker", e.name);
                let right =
                    tauri::async_runtime::block_on(runner::run(&ex, "test", &e.answer, "", &[]))
                        .unwrap();
                assert_eq!(right["status"], "passed", "{}", e.name);
                assert!(right.get("choice").is_none());
                for c in e.choices.iter().filter(|c| c.text() != e.answer) {
                    // Every wrong option explains the reasoning that leads to it.
                    assert!(!c.why().trim().is_empty(), "{}: falta why en «{}»", e.name, c.text());
                    let wrong =
                        tauri::async_runtime::block_on(runner::run(&ex, "test", c.text(), "", &[]))
                            .unwrap();
                    assert_eq!(wrong["status"], "failed", "{}", e.name);
                    let choice = &wrong["choice"];
                    assert_eq!(choice["answer"], e.answer.as_str());
                    assert!(!choice["why"].as_str().unwrap().is_empty(), "{}", e.name);
                    assert_eq!(choice["explanation"], ex.corollary.as_str());
                }
            } else {
                assert_eq!(
                    (ex.language.as_str(), ex.editor),
                    ("wollok", 0),
                    "{}",
                    e.name
                );
                assert_eq!(ex.visible_extra.is_some(), !e.extra.trim().is_empty());
                assert!(ex.corollary.contains("Una solución posible"));
            }
        }
    }
}
#[test]
#[ignore = "requires the local Wollok image (Preparar evaluador)"]
fn live_objetos_solutions() {
    let db = catalog::open(None).unwrap();
    for g in content::guides().unwrap() {
        for (i, e) in g
            .exercises
            .iter()
            .enumerate()
            .filter(|(_, e)| !e.is_choice())
        {
            let ex = catalog::exercise(&db, content::exercise_id(g.id, i + 1)).unwrap();
            let run = |code: &str| {
                tauri::async_runtime::block_on(runner::run(&ex, "test", code, "", &[])).unwrap()
            };
            let good = run(&e.solution);
            assert_eq!(good["status"], "passed", "{}: {good}", e.name);
            assert_ne!(run(&e.initial)["status"], "passed", "{}", e.name);
        }
    }
}
#[test]
#[ignore = "requires MIYUKI_TEST_CATALOG pointing at the PDEP distribution"]
fn pdep_catalog() {
    let path = PathBuf::from(std::env::var("MIYUKI_TEST_CATALOG").unwrap());
    let mut lab = Lab::new(Connection::open_in_memory().unwrap()).unwrap();
    lab.select(Some(path), None).unwrap();
    assert_eq!((lab.book.guides.len(), lab.book.exercises.len()), (45, 498));
    for entry in &lab.book.exercises {
        let ex = catalog::exercise(&lab.catalog, entry.id).unwrap();
        for text in [
            &ex.initial,
            ex.request["extra"].as_str().unwrap(),
            ex.request["test"].as_str().unwrap(),
        ] {
            lab.resolve(entry.id, text, &mut vec![])
                .unwrap_or_else(|e| panic!("{}: {e}", entry.name));
        }
    }
    let id = lab
        .catalog
        .query_row(
            "SELECT id FROM exercises WHERE editor=3 ORDER BY id LIMIT 1",
            [],
            |r| r.get::<_, i64>(0),
        )
        .unwrap();
    let ex = catalog::exercise(&lab.catalog, id).unwrap();
    let answer = ex.choices[0].clone();
    let r = tauri::async_runtime::block_on(runner::run(&ex, "test", &answer, "", &[])).unwrap();
    assert_eq!(r["status"], "passed");
    assert_eq!(
        tauri::async_runtime::block_on(runner::run(&ex, "test", "incorrecta", "", &[])).unwrap()
            ["status"],
        "failed"
    );
    assert!(lab
        .catalog
        .execute("UPDATE exercises SET name=? WHERE id=?", params!["bad", id])
        .is_err());
}
#[test]
#[ignore = "requires the official Haskell runner on port 3030"]
fn live_haskell() {
    let db = catalog::open(None).unwrap();
    let ex = catalog::exercise(&db, 3).unwrap();
    for (solution, expected) in [("doble x = x * 2", "passed"), ("doble x = x + 1", "failed")] {
        let r =
            tauri::async_runtime::block_on(runner::run(&ex, "test", solution, "", &[])).unwrap();
        assert_eq!(r["status"], expected, "{r}");
        assert_eq!(r["tests"].as_array().unwrap().len(), 3);
    }
    let r = tauri::async_runtime::block_on(runner::run(
        &ex,
        "query",
        "doble x = x * 2",
        "doble 4",
        &[],
    ))
    .unwrap();
    assert_eq!(r["status"], "passed", "{r}");
    assert!(r["out"].as_str().unwrap().contains('8'), "{r}");
}

#[test]
#[ignore = "requires the PDEP catalog and local Prolog, text and Wollok runners"]
fn live_pdep_languages() {
    let path = PathBuf::from(std::env::var("MIYUKI_TEST_CATALOG").unwrap());
    let lab = catalog::open(Some(&path)).unwrap();
    for (id, answer) in [
        (385, "cuantoFalta(3)."),
        (454, "https://github.com/alumna/mumuki-proyecto-base"),
        (9, "object pepita {}"),
    ] {
        let ex = catalog::exercise(&lab, id).unwrap();
        let result =
            tauri::async_runtime::block_on(runner::run(&ex, "test", answer, "", &[])).unwrap();
        assert!(
            matches!(
                result["status"].as_str(),
                Some("passed" | "passed_with_warnings")
            ),
            "{}: {result}",
            ex.language
        );
        let bad = tauri::async_runtime::block_on(runner::run(&ex, "test", "incorrecta", "", &[]))
            .unwrap();
        assert!(
            matches!(bad["status"].as_str(), Some("failed" | "errored")),
            "{}: {bad}",
            ex.language
        );
    }
}

#[test]
#[ignore = "requires the PDEP catalog and local Bash and HTML runners"]
fn live_pdep_bash_html() {
    let path = PathBuf::from(std::env::var("MIYUKI_TEST_CATALOG").unwrap());
    let db = catalog::open(Some(&path)).unwrap();
    let bash = catalog::exercise(&db, 116).unwrap();
    let run = |command: &str| {
        tauri::async_runtime::block_on(runner::run(&bash, "try", "", command, &[])).unwrap()
    };
    assert_eq!(run("ls")["status"], "passed");
    assert_ne!(run("pwd")["status"], "passed");
    let html = catalog::exercise(&db, 113).unwrap();
    let run = |content: &str| {
        tauri::async_runtime::block_on(runner::run(&html, "test", content, "", &[])).unwrap()
    };
    let correct = run(html.request["test"].as_str().unwrap());
    assert_eq!(correct["status"], "passed", "{correct}");
    assert_ne!(run("<p>hola</p>")["status"], "passed");
}
