use super::*;
use rusqlite::params;

fn temp(name: &str) -> PathBuf {
    let dir = std::env::temp_dir().join(format!(
        "miyuki-{name}-{}-{}",
        std::process::id(),
        SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .unwrap()
            .as_nanos()
    ));
    std::fs::create_dir_all(&dir).unwrap();
    dir
}
fn run(ex: &catalog::Exercise, action: &str, content: &str) -> Value {
    tauri::async_runtime::block_on(runner::run(ex, action, content, "", &[])).unwrap()
}

#[test]
fn draft_result_and_older_content_survive_reopen() {
    let dir = temp("reopen");
    let root = dir.join("progress.sqlite3");
    {
        let mut lab = Lab::new(Connection::open(&root).unwrap()).unwrap();
        assert_eq!(lab.org, content::default_org().unwrap());
        lab.select(None, Some(1)).unwrap();
        assert_eq!(lab.book.exercises.len(), 6);
        let ex = catalog::exercise(&lab.catalog, 3).unwrap();
        assert_eq!(ex.name, "El doble");
        assert!(
            !ex.builtin,
            "la guía inicial de starter.sql no es un libro incluido"
        );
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
    std::fs::remove_dir_all(dir).unwrap();
}
#[test]
fn catalog_import_is_scoped_and_idempotent() {
    let mut lab = Lab::new(Connection::open_in_memory().unwrap()).unwrap();
    let dir = temp("import");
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
fn builtin_books_load_completely() {
    let user = Connection::open_in_memory().unwrap();
    user.execute_batch(
        "CREATE TABLE preferences(key TEXT PRIMARY KEY,value TEXT NOT NULL);
        CREATE TABLE progress(scope TEXT NOT NULL,id INTEGER NOT NULL,draft TEXT,submitted TEXT,
            result TEXT,passed INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(scope,id));
        PRAGMA user_version=1;
        INSERT INTO preferences VALUES('organization','1');",
    )
    .unwrap();
    // A profile from an older version opens the first book, not its former starter organization.
    let mut lab = Lab::new(user).unwrap();
    assert_eq!(lab.scope, "starter:3");
    assert_eq!(lab.book.name, "Final de Paradigmas");
    // Each built-in book is its own organization with only its own guides.
    for loaded in content::books().unwrap() {
        lab.select(None, Some(loaded.book.id)).unwrap();
        let total: usize = loaded.guides.iter().map(|g| g.ids().len()).sum();
        assert_eq!(
            lab.book.guides.len(),
            loaded.guides.len(),
            "{}",
            loaded.book.name
        );
        assert_eq!(lab.book.exercises.len(), total, "{}", loaded.book.name);
        assert!(lab.book.guides.iter().all(|g| g.chapter_id.is_some()));
        for g in &loaded.guides {
            let shown = lab.book.guides.iter().find(|b| b.id == g.id).unwrap();
            assert_eq!(shown.paradigm, g.paradigm);
            assert_eq!(shown.frequency, g.frequency);
        }
    }
    for g in content::guides().unwrap() {
        let ids = g.ids();
        if !g.theory.trim().is_empty() {
            let reading = catalog::exercise(&lab.catalog, ids[0]).unwrap();
            assert_eq!(
                (reading.kind.as_str(), reading.language.as_str()),
                ("Reading", "text")
            );
            assert!(!reading.evaluator, "{}: la teoría no usa Docker", g.name);
            assert_eq!(run(&reading, "confirm", "")["status"], "passed");
        }
        for (id, e) in g.numbered() {
            let ex = catalog::exercise(&lab.catalog, id).unwrap();
            assert_eq!(ex.name, e.name);
            assert!(ex.builtin);
            if e.context.is_some() || !g.context.trim().is_empty() {
                assert!(
                    ex.description.contains("Código del enunciado"),
                    "{}",
                    e.name
                );
            }
            if e.is_choice() {
                let editor = if e.is_multiple() { 4 } else { 3 };
                assert_eq!(
                    (ex.language.as_str(), ex.editor),
                    ("text", editor),
                    "{}",
                    e.name
                );
                assert!(!ex.evaluator, "{}: se corrige sin Docker", e.name);
                let right = run(&ex, "test", &e.expected());
                assert_eq!(right["status"], "passed", "{}", e.name);
                assert!(right.get("choice").is_none());
                if e.is_multiple() {
                    // Every option explains itself: why to mark it or why not.
                    for c in &e.choices {
                        assert!(
                            !c.why().trim().is_empty(),
                            "{}: falta why en «{}»",
                            e.name,
                            c.text()
                        );
                    }
                    // Marking every option is wrong unless every option is correct.
                    let all = (0..e.choices.len())
                        .map(|i| i.to_string())
                        .collect::<Vec<_>>()
                        .join(":");
                    if e.answers.len() < e.choices.len() {
                        let wrong = run(&ex, "test", &all);
                        assert_eq!(wrong["status"], "failed", "{}", e.name);
                        assert!(!wrong["choice"]["wrong"].as_array().unwrap().is_empty());
                    }
                    let none = run(&ex, "test", "");
                    assert_eq!(
                        none["choice"]["missing"].as_array().unwrap().len(),
                        e.answers.len()
                    );
                    continue;
                }
                assert!(ex.choices.contains(&e.answer));
                for c in e.choices.iter().filter(|c| c.text() != e.answer) {
                    // Every wrong option explains the reasoning that leads to it.
                    assert!(
                        !c.why().trim().is_empty(),
                        "{}: falta why en «{}»",
                        e.name,
                        c.text()
                    );
                    let wrong = run(&ex, "test", c.text());
                    assert_eq!(wrong["status"], "failed", "{}", e.name);
                    let choice = &wrong["choice"];
                    assert_eq!(choice["answer"], e.answer.as_str());
                    assert!(!choice["why"].as_str().unwrap().is_empty(), "{}", e.name);
                    assert_eq!(choice["explanation"], ex.corollary.as_str());
                }
            } else {
                let language = e.code_language(g).unwrap();
                assert_eq!(
                    (ex.language.as_str(), ex.editor),
                    (language, 0),
                    "{}",
                    e.name
                );
                assert!(ex.evaluator);
                assert_eq!(ex.visible_extra.is_some(), !e.extra.trim().is_empty());
                assert!(ex.corollary.contains("Una solución posible"));
                assert!(
                    ex.corollary.contains(&format!("language-{language}")),
                    "{}: la solución se resalta en su lenguaje",
                    e.name
                );
                assert!(
                    !ex.corollary.contains("```"),
                    "{}: el bloque de la solución cierra",
                    e.name
                );
            }
        }
    }
}
#[test]
fn builtin_book_entries_carry_their_level_and_source() {
    let lab = Lab::new(Connection::open_in_memory().unwrap()).unwrap();
    for g in content::guides()
        .unwrap()
        .into_iter()
        .filter(|g| g.paradigm.is_some())
    {
        let entries: Vec<_> = lab
            .book
            .exercises
            .iter()
            .filter(|e| e.guide == g.id)
            .collect();
        assert_eq!(entries.len(), 4, "{}", g.name);
        assert_eq!(entries[0].kind, "Reading");
        let levels: Vec<_> = entries[1..].iter().map(|e| e.level).collect();
        use content::Level::*;
        assert_eq!(
            levels,
            [Some(Facil), Some(Parcial), Some(Final)],
            "{}",
            g.name
        );
        assert!(!entries[3].source.is_empty() || [64, 74, 78].contains(&g.id));
    }
    // An external catalog never gets built-in metadata, even with colliding ids.
    let dir = temp("meta");
    let path = dir.join("fixture.sqlite3");
    let fixture = Connection::open(&path).unwrap();
    fixture.execute_batch(include_str!("starter.sql")).unwrap();
    drop(fixture);
    let db = catalog::open(Some(&path)).unwrap();
    let book = catalog::book(&db, 1, false).unwrap();
    assert!(book
        .exercises
        .iter()
        .all(|e| e.level.is_none() && e.source.is_empty()));
    drop(db);
    std::fs::remove_dir_all(dir).unwrap();
}
#[test]
fn highlighted_code_survives_sanitizing() {
    let html =
        catalog::markdown("```haskell\nf = id\n```\n\n<code class=\"evil language-x\">x</code>");
    assert!(html.contains("class=\"language-haskell\""), "{html}");
    assert!(
        !html.contains("evil") && !html.contains("language-x"),
        "{html}"
    );
}

fn shelf<'a>(library: &'a Value, key: &str) -> &'a Value {
    library["shelves"]
        .as_array()
        .unwrap()
        .iter()
        .find(|s| s["shelf"] == key)
        .unwrap()
}
fn order(library: &Value) -> Vec<String> {
    library["shelves"]
        .as_array()
        .unwrap()
        .iter()
        .map(|s| s["shelf"].as_str().unwrap().to_owned())
        .collect()
}
#[test]
fn library_puts_the_started_incomplete_book_first() {
    let dir = temp("library");
    let mut lab = Lab::new(Connection::open(dir.join("progress.sqlite3")).unwrap()).unwrap();
    let ids = |org: i64| -> Vec<i64> {
        let db = catalog::open(None).unwrap();
        catalog::book(&db, org, true)
            .unwrap()
            .exercises
            .iter()
            .map(|e| e.id)
            .collect()
    };
    // Nothing started: the first incomplete book, then the rest in order.
    let library = lab.library().unwrap();
    assert_eq!(order(&library), ["starter:3", "starter:2"]);
    assert_eq!(shelf(&library, "starter:3")["continue"], true);
    assert_eq!(shelf(&library, "starter:3")["started"], false);
    assert_eq!(shelf(&library, "starter:3")["next"]["chapter"], "Funcional");
    // Started the recuperatorio: it goes first even though it comes later.
    lab.select(None, Some(2)).unwrap();
    let recu = ids(2);
    lab.save(recu[1], "algo").unwrap();
    lab.touch("starter:2").unwrap();
    let library = lab.library().unwrap();
    assert_eq!(order(&library), ["starter:2", "starter:3"]);
    let first = shelf(&library, "starter:2");
    assert_eq!(
        (first["started"].clone(), first["solved"].clone()),
        (json!(true), json!(0))
    );
    assert_eq!(first["next"]["id"], recu[0]);
    // Orphan rows (exercises no longer in the book) do not count as started.
    lab.user
        .execute(
            "INSERT INTO progress(scope,id,passed) VALUES('starter:3',999999,1)",
            [],
        )
        .unwrap();
    assert_eq!(
        shelf(&lab.library().unwrap(), "starter:3")["started"],
        false
    );
    // Two started books: the most recent activity first.
    let fin = ids(3);
    lab.user
        .execute(
            "INSERT INTO progress(scope,id,draft) VALUES('starter:3',?,'x')",
            [fin[0]],
        )
        .unwrap();
    lab.user
        .execute(
            "INSERT OR REPLACE INTO preferences VALUES('activity:starter:3',?)",
            [store::now() + 10],
        )
        .unwrap();
    assert_eq!(order(&lab.library().unwrap()), ["starter:3", "starter:2"]);
    // A complete book is never the one to continue.
    for id in &recu {
        lab.record(*id, "ok", &json!({"status":"passed"})).unwrap();
    }
    lab.user
        .execute(
            "INSERT OR REPLACE INTO preferences VALUES('activity:starter:2',?)",
            [store::now() + 20],
        )
        .unwrap();
    let library = lab.library().unwrap();
    assert_eq!(order(&library), ["starter:3", "starter:2"]);
    assert_eq!(shelf(&library, "starter:2")["complete"], true);
    assert!(shelf(&library, "starter:2")["next"].is_null());
    // Every book complete: nothing to continue, and the order of the books.
    lab.select(None, Some(3)).unwrap();
    for id in &fin {
        lab.record(*id, "ok", &json!({"status":"passed"})).unwrap();
    }
    let library = lab.library().unwrap();
    assert_eq!(order(&library), ["starter:3", "starter:2"]);
    assert!(library["shelves"]
        .as_array()
        .unwrap()
        .iter()
        .all(|s| s["complete"] == true && s.get("continue").is_none()));
    drop(lab);
    std::fs::remove_dir_all(dir).unwrap();
}
#[test]
fn external_catalog_is_remembered_and_reopened() {
    let dir = temp("external");
    let root = dir.join("progress.sqlite3");
    let path = dir.join("fixture.sqlite3");
    let fixture = Connection::open(&path).unwrap();
    fixture.execute_batch(include_str!("starter.sql")).unwrap();
    drop(fixture);
    {
        let mut lab = Lab::new(Connection::open(&root).unwrap()).unwrap();
        lab.select(Some(path.clone()), None).unwrap();
        assert_eq!(lab.org, 1);
        lab.save(3, "doble x = x * 2").unwrap();
        // Opening a built-in book does not forget the external catalog.
        lab.open_book("starter:2").unwrap();
        let library = lab.library().unwrap();
        // Started and incomplete, so it is where to continue; the rest keep their order.
        assert_eq!(order(&library), ["external", "starter:3", "starter:2"]);
        let external = shelf(&library, "external");
        assert_eq!(external["available"], true);
        assert_eq!(external["started"], true);
        assert_eq!(external["file"], "fixture.sqlite3");
        assert_eq!(library["current"], "starter:2");
        assert_eq!(lab.overview().unwrap()["missing"], false);
    }
    // The last book opened is what reopens.
    let mut lab = Lab::new(Connection::open(&root).unwrap()).unwrap();
    assert_eq!(lab.scope, "starter:2");
    lab.open_book("external").unwrap();
    assert!(lab.path.is_some());
    drop(lab);
    let lab = Lab::new(Connection::open(&root).unwrap()).unwrap();
    assert!(lab.path.is_some(), "reabre el catálogo externo");
    assert_eq!(lab.draft(3).unwrap().as_deref(), Some("doble x = x * 2"));
    drop(lab);
    // A disconnected volume: the default book opens and the library marks the shelf unavailable.
    std::fs::remove_file(&path).unwrap();
    let mut lab = Lab::new(Connection::open(&root).unwrap()).unwrap();
    assert!(lab.path.is_none());
    assert_eq!(lab.overview().unwrap()["missing"], true);
    assert_eq!(
        shelf(&lab.library().unwrap(), "external")["available"],
        false
    );
    assert!(lab.open_book("external").is_err());
    assert!(
        lab.open_book("starter:1").is_err(),
        "la guía inicial no está en la biblioteca"
    );
    lab.open_book("starter:3").unwrap();
    assert_eq!(lab.overview().unwrap()["missing"], false);
    drop(lab);
    std::fs::remove_dir_all(dir).unwrap();
}
#[test]
fn older_profiles_reopen_what_they_had_open() {
    // Before `open`, a remembered catalog meant it was the last one opened.
    let dir = temp("legacy-prefs");
    let path = dir.join("fixture.sqlite3");
    let fixture = Connection::open(&path).unwrap();
    fixture.execute_batch(include_str!("starter.sql")).unwrap();
    drop(fixture);
    let user = Connection::open_in_memory().unwrap();
    user.execute_batch(
        "CREATE TABLE preferences(key TEXT PRIMARY KEY,value TEXT NOT NULL);
        CREATE TABLE progress(scope TEXT NOT NULL,id INTEGER NOT NULL,draft TEXT,submitted TEXT,
            result TEXT,passed INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(scope,id));
        PRAGMA user_version=1;",
    )
    .unwrap();
    user.execute(
        "INSERT INTO preferences VALUES('catalog',?),('organization','1')",
        [path.to_string_lossy()],
    )
    .unwrap();
    let lab = Lab::new(user).unwrap();
    assert_eq!(lab.path.as_deref(), Some(path.as_path()));
    let user = Connection::open_in_memory().unwrap();
    drop(lab);
    user.execute_batch(
        "CREATE TABLE preferences(key TEXT PRIMARY KEY,value TEXT NOT NULL);
        CREATE TABLE progress(scope TEXT NOT NULL,id INTEGER NOT NULL,draft TEXT,submitted TEXT,
            result TEXT,passed INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(scope,id));
        PRAGMA user_version=1; INSERT INTO preferences VALUES('starter-organization','2');",
    )
    .unwrap();
    assert_eq!(Lab::new(user).unwrap().scope, "starter:2");
    // An older copy of the app forgot the catalog after going back to a built-in book: that book
    // reopens, and nothing is missing.
    let user = Connection::open_in_memory().unwrap();
    user.execute_batch(
        "CREATE TABLE preferences(key TEXT PRIMARY KEY,value TEXT NOT NULL);
        CREATE TABLE progress(scope TEXT NOT NULL,id INTEGER NOT NULL,draft TEXT,submitted TEXT,
            result TEXT,passed INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(scope,id));
        PRAGMA user_version=1;
        INSERT INTO preferences VALUES('open','external'),('starter-organization','2');",
    )
    .unwrap();
    let lab = Lab::new(user).unwrap();
    assert_eq!(lab.scope, "starter:2");
    assert_eq!(lab.overview().unwrap()["missing"], false);
    drop(lab);
    // A built-in book was open last: a remembered catalog whose volume is gone is not missing.
    let user = Connection::open_in_memory().unwrap();
    user.execute_batch(
        "CREATE TABLE preferences(key TEXT PRIMARY KEY,value TEXT NOT NULL);
        CREATE TABLE progress(scope TEXT NOT NULL,id INTEGER NOT NULL,draft TEXT,submitted TEXT,
            result TEXT,passed INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(scope,id));
        PRAGMA user_version=1;
        INSERT INTO preferences VALUES('open','starter:2'),('catalog','/no/existe.sqlite3');",
    )
    .unwrap();
    let lab = Lab::new(user).unwrap();
    assert_eq!(lab.scope, "starter:2");
    assert_eq!(lab.overview().unwrap()["missing"], false);
    assert_eq!(
        shelf(&lab.library().unwrap(), "external")["available"],
        false
    );
    drop(lab);
    std::fs::remove_dir_all(dir).unwrap();
}

#[test]
fn retired_exercises_move_inside_the_final_book() {
    let moves = content::meta().moves.get(&3).cloned().unwrap_or_default();
    assert!(
        !moves.is_empty(),
        "los temas nuevos reubican ejercicios del banco"
    );
    let db = catalog::open(None).unwrap();
    let book = catalog::book(&db, 3, true).unwrap();
    for (old, target) in moves {
        assert!((4101..=4212).contains(&old), "{old}");
        assert!(
            book.exercises
                .iter()
                .any(|e| e.id == target && e.kind == "Problem"),
            "{old} → {target}"
        );
    }
}
#[test]
fn migration_copies_once_and_never_overwrites() {
    let dir = temp("migrate");
    let backups = dir.join("respaldos");
    let lab = Lab::new(Connection::open(dir.join("progress.sqlite3")).unwrap()).unwrap();
    let moves = std::collections::HashMap::from([(
        3,
        vec![(4101, 7204), (4102, 5704), (4103, 6602), (4104, 5702)],
    )]);
    let insert = |scope: &str, id: i64, draft: &str, passed: bool| {
        lab.user
            .execute(
                "INSERT INTO progress(scope,id,draft,submitted,result,passed) VALUES(?,?,?,?,?,?)",
                params![scope, id, draft, draft, r#"{"status":"passed"}"#, passed],
            )
            .unwrap();
    };
    let row = |scope: &str, id: i64| -> Option<(String, bool)> {
        lab.user
            .query_row(
                "SELECT draft,passed FROM progress WHERE scope=? AND id=?",
                params![scope, id],
                |r| Ok((r.get(0)?, r.get(1)?)),
            )
            .optional()
            .unwrap()
    };
    let migrated = || -> i64 {
        lab.user
            .query_row("SELECT count(*) FROM migrated", [], |r| r.get(0))
            .unwrap()
    };
    let backups_made = || std::fs::read_dir(&backups).map_or(0, |d| d.count());
    // Nothing to move: no backup.
    assert_eq!(lab.migrate_moves(&moves, &backups).unwrap(), 0);
    assert_eq!(backups_made(), 0);
    insert("starter:3", 4101, "solución vieja", true);
    insert("starter:3", 4102, "vieja", true);
    insert("starter:3", 5704, "ya estaba", false);
    insert("/otro.sqlite3:3", 4104, "externo", true);
    // 4103 was only opened: it was the last exercise, with no progress.
    lab.user
        .execute(
            "INSERT OR REPLACE INTO preferences VALUES('last:starter:3','4103')",
            [],
        )
        .unwrap();
    assert_eq!(lab.migrate_moves(&moves, &backups).unwrap(), 1);
    assert_eq!(
        row("starter:3", 7204),
        Some(("solución vieja".into(), true))
    );
    assert_eq!(
        row("starter:3", 4101),
        Some(("solución vieja".into(), true)),
        "no borra"
    );
    assert_eq!(
        row("starter:3", 5704),
        Some(("ya estaba".into(), false)),
        "no pisa"
    );
    assert!(row("starter:3", 6602).is_none());
    assert!(row("starter:3", 5702).is_none(), "solo el libro incluido");
    assert_eq!(lab.pref("last:starter:3").unwrap().as_deref(), Some("6602"));
    assert_eq!(migrated(), 2, "solo lo que tenía progreso");
    assert_eq!(backups_made(), 1);
    // Only the untouched copy may receive a pending legacy draft from localStorage.
    let copies = lab.unchanged_copies().unwrap();
    assert_eq!(copies.get("4101"), Some(&json!(7204)));
    assert!(!copies.contains_key("4102"), "ya había trabajo en destino");
    lab.save(7204, "edición posterior").unwrap();
    assert!(lab.unchanged_copies().unwrap().is_empty());
    // Idempotent, and a reset of the new topic is not undone at the next launch.
    lab.user
        .execute(
            "DELETE FROM progress WHERE scope='starter:3' AND id=7204",
            [],
        )
        .unwrap();
    assert_eq!(lab.migrate_moves(&moves, &backups).unwrap(), 0);
    assert!(row("starter:3", 7204).is_none());
    assert_eq!(backups_made(), 1, "sin copia si no hay nada");
    // Progress that appears later on an exercise that was only opened is still copied.
    insert("starter:3", 4103, "después", true);
    assert_eq!(lab.migrate_moves(&moves, &backups).unwrap(), 1);
    assert_eq!(row("starter:3", 6602), Some(("después".into(), true)));
    assert_eq!(backups_made(), 2);
    // The UI remaps drafts only once the old bank is gone, like the migration.
    let moved = lab.overview().unwrap()["moved"].clone();
    assert_eq!(moved == json!({}), content::retired_bank_loaded());
    drop(lab);
    std::fs::remove_dir_all(dir).unwrap();
}
#[test]
#[ignore = "requires the local evaluators (Preparar evaluador). MIYUKI_LIVE=haskell,prolog,wollok picks languages"]
fn live_builtin_solutions() {
    let only = std::env::var("MIYUKI_LIVE").unwrap_or_default();
    let db = catalog::open(None).unwrap();
    for g in content::guides().unwrap() {
        for (id, e) in g.numbered().filter(|(_, e)| !e.is_choice()) {
            let language = e.code_language(g).unwrap();
            if !only.is_empty() && !only.split(',').any(|l| l == language) {
                continue;
            }
            let ex = catalog::exercise(&db, id).unwrap();
            let good = run(&ex, "test", &e.solution);
            assert_eq!(good["status"], "passed", "{} ({id}): {good}", e.name);
            let bad = run(&ex, "test", &e.initial);
            assert_ne!(
                bad["status"], "passed",
                "{} ({id}): el código inicial no debe pasar",
                e.name
            );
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
    assert_eq!(run(&ex, "test", &answer)["status"], "passed");
    assert_eq!(run(&ex, "test", "incorrecta")["status"], "failed");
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
        let r = run(&ex, "test", solution);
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
#[ignore = "requires the local Haskell, Prolog and Wollok evaluators"]
fn live_runner_status() {
    for language in ["haskell", "prolog", "wollok"] {
        let state = tauri::async_runtime::block_on(runner::status(language));
        assert_eq!(state["state"], "ready", "{state}");
    }
    let state = tauri::async_runtime::block_on(runner::status("cobol"));
    assert_eq!(state["state"], "error");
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
        let result = run(&ex, "test", answer);
        assert!(
            matches!(
                result["status"].as_str(),
                Some("passed" | "passed_with_warnings")
            ),
            "{}: {result}",
            ex.language
        );
        let bad = run(&ex, "test", "incorrecta");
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
    let run_bash = |command: &str| {
        tauri::async_runtime::block_on(runner::run(&bash, "try", "", command, &[])).unwrap()
    };
    assert_eq!(run_bash("ls")["status"], "passed");
    assert_ne!(run_bash("pwd")["status"], "passed");
    let html = catalog::exercise(&db, 113).unwrap();
    let correct = run(&html, "test", html.request["test"].as_str().unwrap());
    assert_eq!(correct["status"], "passed", "{correct}");
    assert_ne!(run(&html, "test", "<p>hola</p>")["status"], "passed");
}

/// The test simulacro in every state the UI shows: to choose, in progress, graded (with a rubric
/// pending) and the history.
fn preview_exam() -> Value {
    let db = Connection::open_in_memory().unwrap();
    exam::init(&db).unwrap();
    let fixture = exam::fixture();
    let now = 1_800_000_000;
    let done = exam::begin(&db, &fixture, now - 86_400).unwrap();
    let answers = [
        (9901, "Una función de orden superior", ""),
        (9902, "edades = map edad", ""),
        (9903, "0:1", ""),
        (9904, "abuelo(A, N) :- progenitor(A, P), progenitor(P, N).", ""),
        (9905, "object pepita {\n  var energia = 100\n  method energia() = energia\n  method volar(km) { energia = energia - 10 }\n}", ""),
        (9906, "", "pepita -> energia -> 90"),
    ];
    for (item, content, note) in answers {
        exam::save(&db, done, item, content, note, now - 86_400 + 30).unwrap();
    }
    exam::submit(&db, done, now - 86_400 + 50).unwrap();
    let test = |title: &str, passed: bool, result: &str| json!({"title": title, "status": if passed { "passed" } else { "failed" }, "result": result});
    let results = [
        (
            9902,
            json!({"status":"passed","out":"","tests":[
            test("edades sin mascotas no hay edades", true, ""),
            test("edades da la edad de cada mascota en orden", true, ""),
            test("edades repite las edades iguales", true, "")]}),
        ),
        (
            9904,
            json!({"status":"passed","out":"","tests":[
            test("abe_es_abuelo_de_bart", true, ""), test("nietos_de_abe", true, ""),
            test("abuelos_de_lisa", true, ""), test("homero_no_es_abuelo", true, "")]}),
        ),
        (
            9905,
            json!({"status":"failed","out":"","tests":[
            test("pepita arranca con 100 de energía", true, ""),
            test("pepita volar gasta un punto por kilómetro", true, ""),
            test("pepita los vuelos se acumulan", false, "Expected <85> but found <80>")]}),
        ),
    ];
    for (item, result) in results {
        exam::record(&db, done, item, Ok(result), now - 86_400 + 80).unwrap();
    }
    let result = exam::result(&db, done).unwrap();
    let assessed = exam::assess(&db, done, 9906, &[true, false], now - 86_400 + 120).unwrap();
    let open = exam::begin(&db, &fixture, now - 20).unwrap();
    exam::save(
        &db,
        open,
        9901,
        "Una función de orden superior",
        "",
        now - 10,
    )
    .unwrap();
    let mut list = exam::list(&db, now).unwrap();
    list["exams"]
        .as_array_mut()
        .unwrap()
        .insert(0, exam::card(&fixture));
    json!({
        "list": list,
        "status": exam::status(&db, now).unwrap(),
        "view": exam::view(&db, open, now).unwrap(),
        "result": result,
        "assessed": assessed,
        "compile": {
            "ok": {"compiles": true, "out": ""},
            "error": {"compiles": false, "out": "Línea 2, columna 11:\n    Couldn't match expected type ‘Int’ with actual type ‘Bool’"},
        },
    })
}
#[test]
#[ignore = "set MIYUKI_WRITE_PREVIEW=1 to regenerate tests/preview/data.js"]
fn preview_fixtures() {
    // A full integration run with --include-ignored must leave the checkout alone.
    if std::env::var("MIYUKI_WRITE_PREVIEW").as_deref() != Ok("1") {
        return;
    }
    let lab = Lab::new(Connection::open_in_memory().unwrap()).unwrap();
    let mut overview = lab.overview().unwrap();
    let mut library = lab.library().unwrap();
    for shelf in library["shelves"].as_array_mut().unwrap() {
        shelf.as_object_mut().unwrap().remove("description");
    }
    // Keep the table of contents but only embed exercises for the sample topic.
    for g in overview["book"]["guides"].as_array_mut().unwrap() {
        if g["id"] != 57 {
            g["description"] = json!("");
        }
    }
    let mut exercises = json!({});
    let mut results = json!({});
    for id in 5701..=5704 {
        let ex = catalog::exercise(&lab.catalog, id).unwrap();
        if id == 5702 {
            for choice in &ex.choices {
                results[choice] = run(&ex, "test", choice);
            }
        }
        exercises[id.to_string()] = json!(ex);
    }
    let data = json!({"library":library,"overview":overview,"exercises":exercises,"results":results,
        "exam":preview_exam()});
    std::fs::write(
        "tests/preview/data.js",
        format!(
            "const sample = {};\n",
            serde_json::to_string_pretty(&data).unwrap()
        ),
    )
    .unwrap();
}
