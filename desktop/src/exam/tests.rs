use super::*;

const SAMPLE: &str = r#"
id: 90
name: Simulacro de prueba
based_on: Final de prueba
minutes: 150
description: Tres partes.
parts:
  - paradigm: funcional
    title: Parte A
    context: |
      ```haskell
      data Perro = Perro String Int
      ```
    items:
      - name: Orden superior
        description: ¿Qué es `map`?
        points: 1
        choices:
          - Una función de orden superior
          - option: Un tipo de dato
            why: "Recibe una función: es una función."
        answer: Una función de orden superior
      - name: Doble
        description: Definí `doble`.
        points: 2
        stubs: ""
        test: |
          describe "doble" $ do
            it "duplica" $ do
              doble 2 `shouldBe` 4
        solution: |
          doble :: Int -> Int
          doble x = x * 2
  - paradigm: logico
    title: Parte B
    items:
      - name: Inversibilidad
        description: Marcá las inversibles.
        points: 1
        choices:
          - option: padre/2
            why: Liga por hechos.
          - option: mayor/2
            why: Usa `>` sin ligar.
          - option: hijo/2
            why: Liga por padre/2.
        answers: [padre/2, hijo/2]
      - name: Padre
        description: Definí `padre/2`.
        points: 2.5
        stubs: "progenitor(homero, bart).\n"
        test: |
          test(padre) :- padre(homero, bart).
        solution: |
          padre(Padre, Hijo) :- progenitor(Padre, Hijo).
  - paradigm: objetos
    title: Parte C
    items:
      - name: Pepita
        description: Definí a `pepita`.
        points: 2.5
        stubs: ""
        test: |
          test "vuela" { pepita.volar(10) assert.equals(90, pepita.energia()) }
        solution: |
          object pepita {
            var property energia = 100
            method volar(km) { energia = energia - km }
          }
      - name: Diagrama
        description: Hacé el diagrama de clases.
        self_points: 1
        rubric: [Están las clases, Están las relaciones]
        model: Una clase `Ave` con `volar(km)`.
"#;

fn sample() -> Exam {
    serde_yaml::from_str(SAMPLE).unwrap()
}
fn check(exam: &Exam) -> Result<()> {
    validate(std::slice::from_ref(exam), &HashSet::from([1, 51]))
}
fn rejected(change: impl FnOnce(&mut Exam), message: &str) {
    let mut exam = sample();
    change(&mut exam);
    let error = check(&exam).err().unwrap_or_default();
    assert!(error.contains(message), "«{error}» no dice «{message}»");
}

#[test]
fn builtin_exams_load() {
    let exams = exams().unwrap();
    let mut ids: Vec<i64> = exams.iter().map(|e| e.id).collect();
    ids.dedup();
    assert_eq!(ids.len(), exams.len());
}

#[test]
fn the_interface_fixture_is_valid() {
    let exam = fixture();
    assert_eq!(exam.minutes, 1);
    check(&exam).unwrap();
    assert!(exams().unwrap().iter().all(|e| e.id != exam.id));
}

#[test]
fn validation() {
    check(&sample()).unwrap();
    let ids: Vec<i64> = sample().items().map(|(id, _, _)| id).collect();
    assert_eq!(ids, [9001, 9002, 9003, 9004, 9005, 9006]);
    let kinds: Vec<Kind> = sample().items().map(|(_, _, i)| i.kind()).collect();
    assert_eq!(
        kinds,
        [
            Kind::Choice,
            Kind::Code,
            Kind::Multiple,
            Kind::Code,
            Kind::Code,
            Kind::Open
        ]
    );

    rejected(|e| e.id = 51, "id repetido");
    rejected(|e| e.parts[1].paradigm = Paradigm::Funcional, "tres partes");
    rejected(|e| e.parts.truncate(2), "tres partes");
    rejected(|e| e.parts[0].items[0].points = 0.5, "entre 3 y 4");
    // 4 + 3 + 3,5: each part is fine, the exam is not.
    rejected(
        |e| {
            e.parts[0].items[0].points = 2.0;
            e.parts[2].items[0].points = 1.5;
            e.parts[2].items[1].self_points = 1.5;
        },
        "vale 10,50",
    );
    rejected(
        |e| {
            e.parts[0].items[0].points = 0.995;
            e.parts[0].items[1].points = 2.005;
        },
        "dos decimales",
    );
    rejected(
        |e| e.parts[0].items[0].choices[1] = Choice::Plain("Un tipo de dato".into()),
        "lleva why",
    );
    rejected(
        |e| e.parts[0].items[0].answer = "Otra".into(),
        "no está entre las opciones",
    );
    rejected(
        |e| e.parts[1].items[0].choices[0] = Choice::Plain("padre/2".into()),
        "cada opción lleva why",
    );
    rejected(
        |e| e.parts[1].items[0].answers.push("hijo/2".into()),
        "answers",
    );
    rejected(|e| e.parts[0].items[1].stubs = None, "stubs");
    rejected(
        |e| e.parts[0].items[1].test = "doble 2 == 4".into(),
        "formato",
    );
    rejected(
        |e| e.parts[2].items[1].rubric.truncate(1),
        "rubric de 2 a 4",
    );
    rejected(|e| e.parts[2].items[1].model.clear(), "model");
    rejected(
        |e| e.parts[0].items[0].rubric = vec!["a".into(), "b".into()],
        "solo para self_points",
    );
    // The solution of one item cannot show anywhere while the exam runs.
    rejected(
        |e| e.parts[1].context += "\n    doble   x = x * 2\n",
        "deja ver la solución de «Doble»",
    );
    // In its own part's context it is given code, and the item has nothing left to write.
    rejected(
        |e| e.parts[0].context += "\n    doble   x = x * 2\n",
        "no tiene renglones propios",
    );
    rejected(
        |e| e.parts[2].items[1].description += "\npadre(Padre, Hijo) :- progenitor(Padre, Hijo).",
        "deja ver la solución de «Padre»",
    );
    // The code an item gives to change is not its answer.
    let mut exam = sample();
    exam.parts[1].context = "```wollok\nmethod volar(km) { energia = energia - km }\n```".into();
    check(&exam).unwrap_err();
    exam.parts[2].items[0].initial =
        "object pepita {\n  method volar(km) { energia = energia - km }\n}".into();
    check(&exam).unwrap();
    // A signature is not a solution.
    let mut exam = sample();
    exam.parts[0].items[1].description += "\n`doble :: Int -> Int`";
    check(&exam).unwrap();
}

fn score(paradigm: Paradigm, points: i64, self_points: i64, earned: i64) -> Score {
    Score {
        paradigm,
        points,
        self_points,
        earned: Some(earned),
        self_score: (self_points == 0).then_some(0),
    }
}
use Paradigm::{Funcional as F, Logico as L, Objetos as O};

#[test]
fn passing_needs_sixty_percent_and_half_of_each_part() {
    let state = |scores: &[Score]| outcome(scores)["state"].as_str().unwrap().to_string();
    // Exactly 60 % with exactly half of a part passes.
    let exact = [
        score(F, 300, 0, 150),
        score(L, 350, 0, 175),
        score(O, 350, 0, 275),
    ];
    assert_eq!(state(&exact), "passed");
    assert_eq!(outcome(&exact)["obtained"], 600);
    // One hundredth less is a fail.
    let under = [
        score(F, 300, 0, 150),
        score(L, 350, 0, 175),
        score(O, 350, 0, 274),
    ];
    let o = outcome(&under);
    assert_eq!(
        (o["state"].as_str(), o["definitive"].as_bool()),
        (Some("failed"), Some(true))
    );
    assert_eq!(o["reasons"], json!(["Total 5,99/10: menos del 60 %"]));
    // 49 % of a part fails even with a good total.
    let part = [
        score(F, 300, 0, 147),
        score(L, 350, 0, 350),
        score(O, 350, 0, 350),
    ];
    let o = outcome(&part);
    assert_eq!(o["state"], "failed");
    assert_eq!(o["reasons"], json!(["Funcional 1,47/3: menos de la mitad"]));
    // Code still running: no verdict.
    let mut running = exact;
    running[0].earned = None;
    assert_eq!(state(&running), "grading");
}

#[test]
fn pending_rubrics_decide_only_when_they_could_change_the_verdict() {
    let o = |scores: &[Score]| {
        let o = outcome(scores);
        (
            o["state"].as_str().unwrap().to_string(),
            o["definitive"].as_bool().unwrap(),
            o["pending"].as_i64().unwrap(),
        )
    };
    // Passing without the rubric: it can only add.
    let mut passed = [
        score(F, 300, 0, 300),
        score(L, 350, 0, 350),
        score(O, 250, 100, 250),
    ];
    passed[2].self_score = None;
    assert_eq!(o(&passed), ("passed".into(), true, 100));
    // Short now, but the rubric could still make it.
    let mut maybe = [
        score(F, 300, 0, 200),
        score(L, 350, 0, 200),
        score(O, 250, 100, 150),
    ];
    maybe[2].self_score = None;
    assert_eq!(o(&maybe), ("provisional".into(), false, 100));
    assert_eq!(
        outcome(&maybe)["reasons"],
        json!([
            "Objetos 1,50/3,50: menos de la mitad",
            "Total 5,50/10: menos del 60 %"
        ])
    );
    // Not even every pending point is enough.
    let mut lost = [
        score(F, 300, 0, 100),
        score(L, 350, 0, 350),
        score(O, 250, 100, 250),
    ];
    lost[2].self_score = None;
    assert_eq!(o(&lost), ("failed".into(), true, 100));
    // Once marked, the rubric counts.
    maybe[2].self_score = Some(100);
    assert_eq!(o(&maybe), ("passed".into(), true, 0));
}

#[test]
fn grades_show_two_decimals() {
    assert_eq!(show(0), "0,00");
    assert_eq!(show(5), "0,05");
    assert_eq!(show(1000), "10,00");
    assert_eq!(show_max(350), "3,50");
    assert_eq!(show_max(300), "3");
}

fn db() -> Connection {
    let db = Connection::open_in_memory().unwrap();
    init(&db).unwrap();
    init(&db).unwrap();
    db
}
const START: i64 = 1_000;
const DEADLINE: i64 = START + 150 * 60;
fn answer(db: &Connection, attempt: i64, item: i64) -> (String, Option<i64>) {
    db.query_row(
        "SELECT state,earned FROM exam_answers WHERE attempt=? AND item=?",
        params![attempt, item],
        |r| Ok((r.get(0)?, r.get(1)?)),
    )
    .unwrap()
}
fn passed(n: usize, of: usize) -> std::result::Result<Value, Failure> {
    let tests: Vec<Value> = (0..of)
        .map(|i| json!({"status": if i < n { "passed" } else { "failed" }, "result": ""}))
        .collect();
    Ok(json!({"status": if n == of { "passed" } else { "failed" }, "tests": tests, "out": ""}))
}

#[test]
fn one_attempt_at_a_time_and_abandoning_leaves_no_trace() {
    let db = db();
    let exam = sample();
    let first = begin(&db, &exam, START).unwrap();
    let error = begin(&db, &exam, START + 1).unwrap_err();
    assert!(error.contains("Ya hay un simulacro abierto"), "{error}");
    save(&db, first, 9002, "doble = id", "", START + 5).unwrap();
    assert!(save(&db, first, 9999, "x", "", START + 5).is_err());
    assert_eq!(
        status(&db, START + 6).unwrap()["current"]["answered"],
        json!([9002])
    );
    abandon(&db, first).unwrap();
    assert!(abandon(&db, first).is_err());
    assert_eq!(status(&db, START + 7).unwrap()["current"], Value::Null);
    assert_eq!(list(&db, START + 7).unwrap()["history"], json!([]));
    let count: i64 = db
        .query_row("SELECT count(*) FROM exam_answers", [], |r| r.get(0))
        .unwrap();
    assert_eq!(count, 0);
    // A new attempt starts empty.
    let second = begin(&db, &exam, START + 10).unwrap();
    let view = view(&db, second, START + 11).unwrap();
    assert_eq!(view["parts"][0]["items"][1]["saved"], Value::Null);
    // The view hides keys, tests and solutions.
    let text = view.to_string();
    for secret in [
        "shouldBe",
        "x * 2",
        "answer",
        "progenitor(Padre",
        "Una clase `Ave`",
    ] {
        assert!(!text.contains(secret), "la vista deja ver {secret}");
    }
    assert_eq!(
        view["parts"][0]["items"][0]["choices"],
        json!(["Una función de orden superior", "Un tipo de dato"])
    );
    // Submitted attempts cannot be abandoned.
    submit(&db, second, START + 20).unwrap();
    assert!(abandon(&db, second).is_err());
}

#[test]
fn time_runs_out() {
    let db = db();
    let id = begin(&db, &sample(), START).unwrap();
    assert_eq!(status(&db, START).unwrap()["current"]["deadline"], DEADLINE);
    // At 0:00 the UI still flushes what was pending.
    save(
        &db,
        id,
        9001,
        "Una función de orden superior",
        "",
        DEADLINE + 10,
    )
    .unwrap();
    let error = save(&db, id, 9002, "doble x = x * 2", "", DEADLINE + GRACE + 1).unwrap_err();
    assert!(error.contains("Se terminó el tiempo"), "{error}");
    // Nothing was left to run: the attempt is already graded.
    assert_eq!(
        status(&db, DEADLINE + GRACE + 2).unwrap()["current"],
        Value::Null
    );
    let result = result(&db, id).unwrap();
    assert_eq!(
        (result["submitted_at"].as_i64(), result["auto"].as_bool()),
        (Some(DEADLINE), Some(true))
    );
    assert_eq!(result["graded_at"], DEADLINE + GRACE + 1);
    // Choices count, empty code is 0, and nothing is left to run.
    assert_eq!(answer(&db, id, 9001), ("graded".into(), Some(100)));
    assert_eq!(answer(&db, id, 9002), ("graded".into(), Some(0)));
    assert!(next(&db, id).unwrap().is_none());
    assert_eq!(result["outcome"]["state"], "failed");
    assert!(view(&db, id, DEADLINE + GRACE + 3).is_err());
}

#[test]
fn an_expired_attempt_closes_on_its_own_at_launch() {
    let db = db();
    let id = begin(&db, &sample(), START).unwrap();
    save(&db, id, 9002, "doble x = x + x", "", START + 60).unwrap();
    // The app was closed until the next day: the attempt counts as submitted at the deadline.
    let current = &status(&db, DEADLINE + 86_400).unwrap()["current"];
    assert_eq!(
        (current["attempt"].as_i64(), current["state"].as_str()),
        (Some(id), Some("grading"))
    );
    assert_eq!(current["submitted_at"], DEADLINE);
    assert_eq!(current["auto"], true);
    assert_eq!(
        current["progress"],
        json!({"total": 1, "done": 0, "failed": [], "errors": []})
    );
    // Another attempt can start while this one waits for its evaluator.
    begin(&db, &sample(), DEADLINE + 86_401).unwrap();
}

#[test]
fn grading_runs_code_and_keeps_evaluator_failures_pending() {
    let db = db();
    let id = begin(&db, &sample(), START).unwrap();
    save(&db, id, 9001, "Un tipo de dato", "", START + 1).unwrap();
    save(&db, id, 9003, "2:0", "", START + 2).unwrap();
    save(&db, id, 9002, "doble x = x * 2", "", START + 3).unwrap();
    save(
        &db,
        id,
        9004,
        "padre(X, Y) :- progenitor(X, Y).",
        "",
        START + 4,
    )
    .unwrap();
    save(&db, id, 9005, "object pepita {}", "", START + 5).unwrap();
    save(&db, id, 9006, "", "Ave con volar", START + 6).unwrap();
    // Saving does not grade.
    assert_eq!(answer(&db, id, 9001), ("pending".into(), None));
    assert!(
        next(&db, id).unwrap().is_none(),
        "no se corrige antes de entregar"
    );
    submit(&db, id, START + 100).unwrap();
    let result_at = |db: &Connection| result(db, id).unwrap();
    assert_eq!(result_at(&db)["submitted_at"], START + 100);
    assert_eq!(result_at(&db)["auto"], false);
    assert_eq!(answer(&db, id, 9001), ("graded".into(), Some(0)));
    // The multiple selection is right whatever the order of the marks.
    assert_eq!(answer(&db, id, 9003), ("graded".into(), Some(100)));
    assert_eq!(answer(&db, id, 9006), ("graded".into(), Some(0)));
    assert_eq!(result_at(&db)["outcome"]["state"], "grading");

    let job = next(&db, id).unwrap().unwrap();
    assert_eq!((job.item, job.language), (9002, "haskell"));
    let exercise = job.exercise();
    assert_eq!(exercise.request["test"], sample().parts[0].items[1].test);
    assert!(exercise.builtin && exercise.kind == "Problem");
    record(&db, id, 9002, passed(1, 1), START + 200).unwrap();
    assert_eq!(answer(&db, id, 9002), ("graded".into(), Some(200)));
    // Recording twice changes nothing.
    record(&db, id, 9002, passed(0, 1), START + 201).unwrap();
    assert_eq!(answer(&db, id, 9002), ("graded".into(), Some(200)));

    // The Prolog evaluator is down: the answer stays pending and Wollok goes on.
    let job = next(&db, id).unwrap().unwrap();
    assert_eq!((job.item, job.language), (9004, "prolog"));
    record(
        &db,
        id,
        9004,
        Err(Failure::Infra("Prolog caído".into())),
        START + 300,
    )
    .unwrap();
    assert_eq!(answer(&db, id, 9004), ("runner_error".into(), None));
    let job = next(&db, id).unwrap().unwrap();
    assert_eq!(job.item, 9005);
    // 2 of 3 tests: 2,50 × 2/3 = 1,666… truncated to 1,66.
    record(&db, id, 9005, passed(2, 3), START + 400).unwrap();
    assert_eq!(answer(&db, id, 9005), ("graded".into(), Some(166)));
    assert!(next(&db, id).unwrap().is_none());
    let current = &status(&db, START + 401).unwrap()["current"];
    assert_eq!(current["state"], "grading");
    assert_eq!(
        current["progress"],
        json!({"total": 3, "done": 2, "failed": ["prolog"], "errors": ["Prolog caído"]})
    );
    assert_eq!(result_at(&db)["outcome"]["state"], "grading");

    // «Preparar evaluador y reintentar».
    retry(&db, id).unwrap();
    assert_eq!(next(&db, id).unwrap().unwrap().item, 9004);
    // Code that does not end is 0, not an evaluator failure.
    record(
        &db,
        id,
        9004,
        Err(Failure::Submission("tiempo".into())),
        START + 500,
    )
    .unwrap();
    assert_eq!(answer(&db, id, 9004), ("graded".into(), Some(0)));
    assert_eq!(status(&db, START + 501).unwrap()["current"], Value::Null);
    let graded = result_at(&db);
    assert_eq!(graded["graded_at"], START + 500);
    // 0 + 2 | 1 + 0 | 1,66 + rubric pending.
    assert_eq!(graded["outcome"]["obtained"], 466);
    assert_eq!(graded["outcome"]["state"], "failed");
    assert_eq!(graded["parts"][1]["items"][1]["result"]["out"], "tiempo");
    assert_eq!(
        graded["parts"][0]["items"][1]["solution"],
        "doble :: Int -> Int\ndoble x = x * 2\n"
    );

    // The rubric: 1 point, one criterion of two.
    let error = assess(&db, id, 9005, &[true, true], START + 600).unwrap_err();
    assert!(error.contains("rúbrica"), "{error}");
    assert!(assess(&db, id, 9006, &[true], START + 600).is_err());
    let assessed = assess(&db, id, 9006, &[true, false], START + 600).unwrap();
    assert_eq!(assessed["outcome"]["self"], 50);
    assert_eq!(assessed["outcome"]["pending"], 0);
    assert_eq!(
        assessed["parts"][2]["items"][1]["marks"],
        json!([true, false])
    );
    let score: i64 = db
        .query_row("SELECT score FROM exam_attempts WHERE id=?", [id], |r| {
            r.get(0)
        })
        .unwrap();
    assert_eq!(score, 516);
    let history = &list(&db, START + 700).unwrap()["history"];
    assert_eq!(history.as_array().unwrap().len(), 1);
    assert_eq!(history[0]["outcome"]["obtained"], 516);
}

#[test]
fn the_review_comes_from_the_snapshot() {
    let db = db();
    let id = begin(&db, &sample(), START).unwrap();
    // The exam is not built in, and later versions of it would not change the attempt.
    assert!(exams().unwrap().iter().all(|e| e.id != 90));
    submit(&db, id, START + 10).unwrap();
    let result = result(&db, id).unwrap();
    assert_eq!(result["exam"]["name"], "Simulacro de prueba");
    assert_eq!(
        result["parts"][0]["items"][0]["choices"][1]["why"],
        "<p>Recibe una función: es una función.</p>\n"
    );
    assert_eq!(result["outcome"]["max"], 1000);
}

fn bare(language: &'static str, content: &str) -> Job {
    Job {
        item: 0,
        language,
        content: content.into(),
        stubs: String::new(),
        test: String::new(),
    }
}

#[test]
fn compiling_shows_errors_and_never_test_results() {
    let db = db();
    let id = begin(&db, &sample(), START).unwrap();
    let job = compile_job(&db, id, 9004, "padre(X,Y) :- progenitor(X,Y).", START + 1).unwrap();
    assert!(job.test.contains("compila") && !job.test.contains("homero"));
    assert!(compile_job(&db, id, 9001, "x", START + 1).is_err());
    let haskell = compile_job(&db, id, 9002, "doble = 1", START + 1).unwrap();
    assert_eq!(haskell.test, sample().parts[0].items[1].test);

    let content = "doble :: Int -> Int\ndoble x = x && True\n";
    let ok = |r: Value| compile_report(&bare("haskell", content), Ok(r)).unwrap();
    // Failing tests are not compile errors.
    let failing = json!({"status":"failed","out":"","tests":[{"status":"failed","result":"expected 4 but got 5"}]});
    assert_eq!(ok(failing), json!({"compiles": true, "out": ""}));
    // A type error in the answer, with its place in it.
    let own = "solucion.hs:25:11:\n    Couldn't match expected type ‘Int’ with actual type ‘Bool’\n    In the expression: x && True\n(deferred type error)";
    let deferred = json!({"status":"failed","out":"","tests":[
        {"status":"failed","result":own}, {"status":"failed","result":own}]});
    assert_eq!(
        ok(deferred),
        json!({"compiles": false, "out": "Línea 2, columna 11:\n    Couldn't match expected type ‘Int’ with actual type ‘Bool’\n    In the expression: x && True"})
    );
    // A type error where a test uses the answer: the test never shows.
    let test = "solucion.hs:31:15:\n    No instance for (Num Bool) arising from the literal ‘2’\n    In a stmt of a 'do' block: doble 2 `shouldBe` 4\n(deferred type error)";
    let report =
        ok(json!({"status":"failed","out":"","tests":[{"status":"failed","result":test}]}));
    assert_eq!(report["compiles"], true);
    assert!(
        report["out"].as_str().unwrap().contains("otro tipo"),
        "{report}"
    );
    assert!(!report.to_string().contains("shouldBe"), "{report}");
    // Errors that stop compiling keep only their first line when they are not in the answer.
    let scope = json!({"status":"errored","tests":[],
        "out":"solucion.hs:24:11:\n    Not in scope: ‘dobel’\n\nsolucion.hs:32:9:\n    Not in scope: ‘triple’\n    In a stmt of a 'do' block: triple 2 `shouldBe` 6"});
    assert_eq!(
        ok(scope),
        json!({"compiles": false, "out": "Línea 1, columna 11:\n    Not in scope: ‘dobel’\n\nNot in scope: ‘triple’"})
    );
    let prolog = |r: Value| compile_report(&bare("prolog", ""), Ok(r)).unwrap();
    let syntax = json!({"status":"errored","out":"ERROR: x.pl:3: Syntax error","tests":[{"status":"passed"}]});
    assert_eq!(prolog(syntax)["compiles"], false);
    let singleton = json!({"status":"passed","out":"Warning: Singleton variables: [X]","tests":[{"status":"passed"}]});
    assert_eq!(
        prolog(singleton),
        json!({"compiles": true, "out": "Warning: Singleton variables: [X]"})
    );
    let wollok =
        json!({"status":"errored","out":"La siguiente regla falló: Missing reference","tests":[]});
    assert_eq!(
        compile_report(&bare("wollok", ""), Ok(wollok)).unwrap()["compiles"],
        false
    );
    assert!(compile_report(&bare("wollok", ""), Err(Failure::Infra("caído".into()))).is_err());
    submit(&db, id, START + 2).unwrap();
    assert!(compile_job(&db, id, 9004, "x", START + 3).is_err());
}

#[test]
fn prolog_reports_only_failing_tests() {
    let test = "test(padre) :- padre(homero, bart).\ntest(hijos, set(H == [bart])) :- padre(homero, H).\ntest(nadie, fail) :- padre(bart, _).\n";
    assert_eq!(declared(test), ["padre", "hijos", "nadie"]);
    let out = "```\nWarning: x:2:\n\tPL-Unit: Test padre: Test succeeded with choicepoint\nERROR: x:3:\n\ttest hijos: wrong \"set\" answer:\nERROR:     Expected: [bart]\n.\n```";
    let failed = with_tests(
        "prolog",
        test,
        json!({"status": "failed", "tests": [], "out": out}),
    );
    let statuses: Vec<&str> = failed["tests"]
        .as_array()
        .unwrap()
        .iter()
        .map(|t| t["status"].as_str().unwrap())
        .collect();
    assert_eq!(statuses, ["passed", "failed", "passed"]);
    assert_eq!(failed["tests"][1]["result"], "wrong \"set\" answer:");
    let passed = with_tests(
        "prolog",
        test,
        json!({"status": "passed", "tests": [], "out": "```\n...\n```"}),
    );
    assert_eq!(passed["tests"].as_array().unwrap().len(), 3);
    // A failure without a list of tests is worth nothing.
    let unknown = with_tests(
        "prolog",
        test,
        json!({"status": "failed", "tests": [], "out": "boom"}),
    );
    assert_eq!(unknown["tests"], json!([]));
    // Other languages report their own tests.
    let haskell = json!({"status": "failed", "tests": [], "out": "\ttest x: failed"});
    assert_eq!(with_tests("haskell", test, haskell.clone()), haskell);
    rejected(
        |e| {
            e.parts[1].items[1].test =
                "test(padre) :- padre(homero, bart).\ntest(padre) :- true.\n".into()
        },
        "formato",
    );
}

#[test]
fn prolog_counts_tests_by_name_and_only_when_they_ran() {
    let test = "test(padre) :- padre(homero, bart).\ntest(hijos, forall(member(H, [bart, lisa]))) :- padre(homero, H).\n";
    assert_eq!(declared(test), ["padre", "hijos"]);
    // A forall test prints its bindings after the name.
    let out = "```\nERROR: x:2:\n\ttest hijos (forall bindings = [lisa]): failed\n.\n```";
    let r = with_tests(
        "prolog",
        test,
        json!({"status": "failed", "tests": [], "out": out}),
    );
    assert_eq!(
        r["tests"][1],
        json!({"title": "hijos", "status": "failed", "result": "failed"})
    );
    assert_eq!(r["tests"][0]["status"], "passed");
    // A load that stopped (`:- halt.`) ran no test: it is worth nothing.
    let halted = with_tests(
        "prolog",
        test,
        json!({"status": "passed", "tests": [], "out": "```\n\n```"}),
    );
    assert_eq!(halted["tests"], json!([]));
    // Tests plunit would not run or name cannot be counted.
    for bad in [
        "test(padre(homero)) :- padre(homero, bart).\n",
        "test(padre, blocked(todavia)) :- padre(homero, bart).\n",
        "test(padre, fixme(despues)) :- padre(homero, bart).\n",
    ] {
        rejected(|e| e.parts[1].items[1].test = bad.into(), "formato");
    }
}

#[test]
fn prolog_stubs_go_before_the_answer() {
    let db = db();
    let id = begin(&db, &sample(), START).unwrap();
    let job = compile_job(&db, id, 9004, "padre(X, Y) :- progenitor(X, Y", START + 1).unwrap();
    let request = job.exercise().request;
    assert_eq!(request["extra"], "");
    assert_eq!(
        request["test"],
        "progenitor(homero, bart).\n\ntest(compila) :- true.\n"
    );
    // Places are lines of the answer: the file has `:- begin_tests`, the 3 lines of the tests
    // and a blank line before it.
    let content = "\n\npadre(X, Y) :-\n  progenitor(X, Y\nhijo(X) :- y";
    let job = Job {
        content: content.into(),
        ..job
    };
    let out = "```\nERROR: solucion0261216-1-on781n:7:3: Syntax error: Operator expected\nERROR: solucion0261216-1-on781n:9:35: Syntax error: Operator expected\nERROR: solucion0261216-1-on781n:2: Unknown\n.\n\n```";
    let report = compile_report(
        &job,
        Ok(json!({"status": "errored", "tests": [], "out": out})),
    )
    .unwrap();
    assert_eq!(
        report,
        json!({"compiles": false, "out": "ERROR: línea 4, columna 3: Syntax error: Operator expected\nERROR: al final de tu respuesta: Syntax error: Operator expected\nERROR:  Unknown"})
    );
    // Other languages keep the stubs as given code.
    let wollok = compile_job(&db, id, 9005, "object pepita {}", START + 1).unwrap();
    assert_eq!(wollok.exercise().request["extra"], "\n");
}

#[test]
fn the_leak_check_reads_every_line_of_a_solution() {
    // A clause split over lines: its body has no definition marker.
    rejected(
        |e| {
            e.parts[1].items[1].solution =
                "padre(Padre, Hijo) :-\n    progenitor(Padre, Hijo).\n".into();
            e.parts[2].items[1].description += "\n`progenitor(Padre, Hijo).`";
        },
        "deja ver la solución de «Padre»: progenitor(Padre,Hijo).",
    );
    // Code given in the part's context can be repeated by an answer.
    let mut exam = sample();
    exam.parts[1].context = "```prolog\nprogenitor(Padre, Hijo).\n```".into();
    exam.parts[1].items[1].solution =
        "padre(Padre, Hijo) :-\n    progenitor(Padre, Hijo).\n".into();
    check(&exam).unwrap();
    // A solution with nothing of its own cannot be checked.
    rejected(
        |e| {
            e.parts[2].items[0].initial = e.parts[2].items[0].solution.clone();
        },
        "no tiene renglones propios",
    );
}

#[test]
fn grading_recovers_and_reports_what_closed_on_its_own() {
    let db = db();
    // Submitted exactly at 0:00 by the UI: automatic.
    let id = begin(&db, &sample(), START).unwrap();
    submit(&db, id, DEADLINE).unwrap();
    assert_eq!(result(&db, id).unwrap()["auto"], true);
    // An expired attempt with nothing to run closes and is graded at once: status names it.
    let other = begin(&db, &sample(), DEADLINE + 1).unwrap();
    let status_now = status(&db, DEADLINE + 1 + 150 * 60 + GRACE + 1).unwrap();
    assert_eq!(status_now["current"], Value::Null);
    assert_eq!(status_now["closed"], json!([other]));
    // A grade lost between two writes (older versions) is restored.
    db.execute(
        "UPDATE exam_attempts SET graded_at=NULL,score=NULL WHERE id=?",
        [other],
    )
    .unwrap();
    status(&db, DEADLINE + 1 + 150 * 60 + GRACE + 2).unwrap();
    let graded: Option<i64> = db
        .query_row(
            "SELECT graded_at FROM exam_attempts WHERE id=?",
            [other],
            |r| r.get(0),
        )
        .unwrap();
    assert!(graded.is_some());
}

/// A simulacro against the local evaluators: each solution, with its stubs, compiles and passes
/// every test, and the starting code does not pass. Returns what failed.
async fn live(exam: &Exam) -> Vec<String> {
    let evaluate = |job: &Job| {
        let exercise = job.exercise();
        let content = job.content.clone();
        async move { crate::runner::evaluate(&exercise, "test", &content, "", &[]).await }
    };
    let mut failures = vec![];
    let db = db();
    let id = begin(&db, exam, START).unwrap();
    for (item, part, it) in exam.items().filter(|(_, _, i)| i.kind() == Kind::Code) {
        let at = format!("{} {} «{}»", exam.id, item, it.name);
        let language = it.language(part).unwrap();
        let job = compile_job(&db, id, item, &it.solution, START + 1).unwrap();
        match compile_report(&job, evaluate(&job).await) {
            Ok(r) if r["compiles"] == true && r["out"] == "" => (),
            other => failures.push(format!("{at}: la solución no compila: {other:?}")),
        }
        let run = |content: &str| Job {
            item,
            language,
            content: content.into(),
            stubs: it.stubs.clone().unwrap_or_default(),
            test: it.test.clone(),
        };
        match evaluate(&run(&it.solution))
            .await
            .map(|r| with_tests(language, &it.test, r))
        {
            Ok(r)
                if r["status"] == "passed"
                    && r["tests"].as_array().is_some_and(|t| !t.is_empty()) => {}
            other => failures.push(format!("{at}: la solución no pasa: {other:?}")),
        }
        if let Ok(r) = evaluate(&run(&it.initial)).await {
            if r["status"] == "passed" {
                failures.push(format!("{at}: el código inicial ya pasa"));
            }
        }
    }
    failures
}

/// «Verificar que compila» on the local evaluators: broken code is reported, and wrong code that
/// compiles is not. Needs the runners up.
#[test]
#[ignore = "necesita los evaluadores locales"]
fn live_compile_check() {
    let db = db();
    let id = begin(&db, &sample(), START).unwrap();
    let cases = [
        (
            9002,
            "doble :: Int -> Int\ndoble x = x && True",
            false,
            "Línea 2",
        ),
        (9002, "doble x = x && True", true, "otro tipo"),
        (9002, "doble x = dobel x", false, "Línea 1"),
        (9002, "doble x = x * 3", true, ""),
        (
            9004,
            "padre(X, Y) :- progenitor(X, Y",
            false,
            "Syntax error",
        ),
        (9004, "padre(X, Y) :- progenitor(Y, X).", true, ""),
        (
            9005,
            "object pepita { method volar(km) { energia = 1 } }",
            false,
            "",
        ),
        (
            9005,
            "object pepita { method energia() = 0 method volar(km) {} }",
            true,
            "",
        ),
    ];
    tauri::async_runtime::block_on(async {
        for (item, content, compiles, says) in cases {
            let job = compile_job(&db, id, item, content, START + 1).unwrap();
            let evaluated =
                crate::runner::evaluate(&job.exercise(), "test", &job.content, "", &[]).await;
            let report = compile_report(&job, evaluated).unwrap();
            assert_eq!(report["compiles"], compiles, "{content}: {report}");
            assert!(
                report["out"].as_str().unwrap().contains(says),
                "{content}: {report}"
            );
            for secret in ["shouldBe", "homero", "assert", "describe"] {
                assert!(!report.to_string().contains(secret), "{content}: {report}");
            }
        }
    });
}

/// Grading answers that tripped the evaluators, on the local ones: printing in Wollok, a Wollok
/// answer without a method (each test fails on its own), a Prolog clause without its final
/// period after a correct one, and a Prolog answer that stops the load.
#[test]
#[ignore = "necesita los evaluadores locales"]
fn live_grading_edge_cases() {
    let cases = [
        (9905, "object pepita {\n  var energia = 100\n  method energia() = energia\n  method volar(km) {\n    console.println(\"volando\")\n    energia = energia - km\n  }\n}", 250),
        (9905, "object pepita {\n  var energia = 100\n  method energia() = energia\n}", 83),
        (9904, "abuelo(A, N) :- progenitor(A, P), progenitor(P, N).\nesPadre(X) :- progenitor(X, _)", 250),
        (9904, ":- halt.", 0),
    ];
    tauri::async_runtime::block_on(async {
        for (item, content, expected) in cases {
            let db = db();
            let id = begin(&db, &fixture(), START).unwrap();
            save(&db, id, item, content, "", START + 1).unwrap();
            submit(&db, id, START + 2).unwrap();
            while let Some(job) = next(&db, id).unwrap() {
                let evaluated =
                    crate::runner::evaluate(&job.exercise(), "test", &job.content, "", &[]).await;
                record(&db, id, job.item, evaluated, START + 3).unwrap();
            }
            let (state, earned): (String, Option<i64>) = db
                .query_row(
                    "SELECT state,earned FROM exam_answers WHERE attempt=? AND item=?",
                    params![id, item],
                    |r| Ok((r.get(0)?, r.get(1)?)),
                )
                .unwrap();
            assert_eq!(
                (state.as_str(), earned),
                ("graded", Some(expected)),
                "{content}"
            );
        }
    });
}

/// Every built-in simulacro against the local evaluators. Needs the runners up.
#[test]
#[ignore = "necesita los evaluadores locales"]
fn live_exam_solutions() {
    let failures: Vec<String> = tauri::async_runtime::block_on(async {
        let mut failures = vec![];
        for exam in exams().unwrap() {
            failures.extend(live(exam).await);
        }
        failures
    });
    assert!(failures.is_empty(), "{}", failures.join("\n"));
}

/// One simulacro file, before it is in the build: its rules, and with MIYUKI_CHECK_LIVE=1 its
/// solutions on the local evaluators.
#[test]
#[ignore = "MIYUKI_CHECK_EXAM=<ruta del simulacro> valida un simulacro"]
fn check_exam_file() {
    let path = std::path::PathBuf::from(std::env::var("MIYUKI_CHECK_EXAM").unwrap());
    let exam: Exam = serde_yaml::from_str(&std::fs::read_to_string(&path).unwrap()).unwrap();
    let guides: HashSet<i64> = content::books()
        .unwrap()
        .iter()
        .flat_map(|b| b.guides.iter().map(|g| g.id))
        .collect();
    validate(std::slice::from_ref(&exam), &guides).unwrap();
    if std::env::var("MIYUKI_CHECK_LIVE").is_ok_and(|v| v == "1") {
        let failures = tauri::async_runtime::block_on(live(&exam));
        assert!(failures.is_empty(), "{}", failures.join("\n"));
    }
    println!("OK {}", path.display());
}

/// One answer to one item of a simulacro file, graded as the app would after submitting (or, with
/// MIYUKI_MODE=compile, checked as «Verificar que compila»). For trying alternative solutions.
#[test]
#[ignore = "MIYUKI_CHECK_EXAM=<simulacro> MIYUKI_ITEM=<id> MIYUKI_ANSWER=<archivo> corrige una respuesta"]
fn try_exam_answer() {
    let var = |name: &str| std::env::var(name).unwrap();
    let exam: Exam =
        serde_yaml::from_str(&std::fs::read_to_string(var("MIYUKI_CHECK_EXAM")).unwrap()).unwrap();
    let item: i64 = var("MIYUKI_ITEM").parse().unwrap();
    let content = std::fs::read_to_string(var("MIYUKI_ANSWER")).unwrap();
    let db = db();
    let id = begin(&db, &exam, START).unwrap();
    let report = if std::env::var("MIYUKI_MODE").is_ok_and(|m| m == "compile") {
        let job = compile_job(&db, id, item, &content, START + 1).unwrap();
        let evaluated = tauri::async_runtime::block_on(crate::runner::evaluate(
            &job.exercise(),
            "test",
            &job.content,
            "",
            &[],
        ));
        compile_report(&job, evaluated).unwrap()
    } else {
        save(&db, id, item, &content, "", START + 1).unwrap();
        submit(&db, id, START + 2).unwrap();
        while let Some(job) = next(&db, id).unwrap() {
            let evaluated = tauri::async_runtime::block_on(crate::runner::evaluate(
                &job.exercise(),
                "test",
                &job.content,
                "",
                &[],
            ));
            record(&db, id, job.item, evaluated, START + 3).unwrap();
        }
        let result = result(&db, id).unwrap();
        let found = result["parts"]
            .as_array()
            .unwrap()
            .iter()
            .flat_map(|p| p["items"].as_array().unwrap().clone())
            .find(|i| i["id"] == item)
            .unwrap();
        json!({"item": item, "state": found["state"], "earned": found["earned"],
            "points": found["points"], "result": found["result"]})
    };
    println!("{}", serde_json::to_string_pretty(&report).unwrap());
}
