// Simulacros: a timed exam across the three paradigms, like the real final. Each one lives in
// content/simulacros/*.yml (build.rs embeds them). Choices are corrected in Rust when the exam is
// submitted; code runs on the local evaluators afterwards, one item at a time, and an item
// whose evaluator failed stays pending instead of being worth 0. An attempt keeps a snapshot of
// its exam, so the history can be reviewed after the content changes.
use crate::{
    catalog,
    content::{self, Choice, Paradigm},
    error,
    runner::Failure,
    Result,
};
use rusqlite::{params, Connection, OptionalExtension};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::collections::HashSet;
use std::sync::LazyLock;

/// Seconds after the deadline in which answers are still accepted: at 0:00 the UI flushes what
/// was pending and submits. Past it, the attempt is submitted on its own, at the deadline.
pub const GRACE: i64 = 30;
/// Every exam is worth 10 points, kept in hundredths.
const TOTAL: i64 = 1000;
/// The lowest and highest value of a part, in hundredths.
const PART: std::ops::RangeInclusive<i64> = 300..=400;
const PARADIGMS: [Paradigm; 3] = [Paradigm::Funcional, Paradigm::Logico, Paradigm::Objetos];

#[derive(Deserialize, Serialize, Clone)]
#[serde(deny_unknown_fields)]
pub struct Exam {
    pub id: i64,
    pub name: String,
    /// The real final it reproduces, e.g. «Final 17/02/2024».
    pub based_on: String,
    pub minutes: i64,
    /// Markdown shown before starting: what the exam is about.
    #[serde(default)]
    pub description: String,
    pub parts: Vec<Part>,
}
#[derive(Deserialize, Serialize, Clone)]
#[serde(deny_unknown_fields)]
pub struct Part {
    pub paradigm: Paradigm,
    pub title: String,
    /// Markdown with the code the part gives, shown above its items.
    #[serde(default)]
    pub context: String,
    pub items: Vec<Item>,
}
#[derive(Deserialize, Serialize, Clone)]
#[serde(deny_unknown_fields)]
pub struct Item {
    pub name: String,
    pub description: String,
    /// What is corrected on its own: the option, or the share of tests that pass.
    #[serde(default)]
    pub points: f64,
    /// What the student assesses in the review with the rubric.
    #[serde(default)]
    pub self_points: f64,
    #[serde(default)]
    pub choices: Vec<Choice>,
    #[serde(default)]
    pub answer: String,
    #[serde(default)]
    pub answers: Vec<String>,
    /// Code: by default the language of the part's paradigm.
    #[serde(default)]
    pub language: Option<String>,
    #[serde(default)]
    pub initial: String,
    /// The rest of the module, so the item compiles alone: the given code and stand-ins for
    /// whatever other items define. Never shown.
    #[serde(default)]
    pub stubs: Option<String>,
    #[serde(default)]
    pub test: String,
    #[serde(default)]
    pub solution: String,
    /// The criteria the student marks in the review, for `self_points`.
    #[serde(default)]
    pub rubric: Vec<String>,
    /// Model answer for what is self-assessed (a diagram, a justification).
    #[serde(default)]
    pub model: String,
    /// Shown in the review: why the right answer is right.
    #[serde(default)]
    pub explanation: String,
}
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Kind {
    Choice,
    Multiple,
    Code,
    /// Written during the exam as a note and assessed with the rubric.
    Open,
}
impl Kind {
    fn name(self) -> &'static str {
        match self {
            Kind::Choice => "choice",
            Kind::Multiple => "multiple",
            Kind::Code => "code",
            Kind::Open => "open",
        }
    }
}
fn cents(points: f64) -> i64 {
    (points * 100.0).round() as i64
}
impl Item {
    pub fn kind(&self) -> Kind {
        if !self.choices.is_empty() {
            if self.answers.is_empty() {
                Kind::Choice
            } else {
                Kind::Multiple
            }
        } else if self.stubs.is_some()
            || self.language.is_some()
            || !self.test.trim().is_empty()
            || !self.solution.trim().is_empty()
        {
            Kind::Code
        } else {
            Kind::Open
        }
    }
    pub fn points(&self) -> i64 {
        cents(self.points)
    }
    pub fn self_points(&self) -> i64 {
        cents(self.self_points)
    }
    fn options(&self) -> impl Iterator<Item = &str> {
        self.choices.iter().map(Choice::text)
    }
    /// The ascending positions of the correct options, as the UI sends a selection: «0:2».
    fn expected(&self) -> Vec<usize> {
        self.options()
            .enumerate()
            .filter(|(_, o)| self.answers.iter().any(|a| a == o))
            .map(|(i, _)| i)
            .collect()
    }
    pub fn language(&self, part: &Part) -> Result<&'static str> {
        match (self.language.as_deref(), part.paradigm) {
            (Some("haskell"), _) | (None, Paradigm::Funcional) => Ok("haskell"),
            (Some("prolog"), _) | (None, Paradigm::Logico) => Ok("prolog"),
            (Some("wollok"), _) | (None, Paradigm::Objetos) => Ok("wollok"),
            (Some(other), _) => Err(format!("{}: lenguaje desconocido «{other}»", self.name)),
            (None, Paradigm::Entre) => Err(format!("{}: falta language", self.name)),
        }
    }
}
impl Exam {
    /// Every item with its id (exam * 100 + position from 1) and its part.
    pub fn items(&self) -> impl Iterator<Item = (i64, &Part, &Item)> {
        self.parts
            .iter()
            .flat_map(|p| p.items.iter().map(move |i| (p, i)))
            .enumerate()
            .map(|(n, (p, i))| (self.id * 100 + n as i64 + 1, p, i))
    }
    fn item(&self, id: i64) -> Result<(&Part, &Item)> {
        self.items()
            .find(|(i, _, _)| *i == id)
            .map(|(_, p, i)| (p, i))
            .ok_or_else(|| "La consigna no es de este simulacro.".into())
    }
    fn languages(&self) -> Vec<&'static str> {
        let mut languages = vec![];
        for (_, part, item) in self.items() {
            if item.kind() == Kind::Code {
                if let Ok(language) = item.language(part) {
                    if !languages.contains(&language) {
                        languages.push(language);
                    }
                }
            }
        }
        languages
    }
}
fn paradigm_name(p: Paradigm) -> &'static str {
    match p {
        Paradigm::Funcional => "Funcional",
        Paradigm::Logico => "Lógico",
        Paradigm::Objetos => "Objetos",
        Paradigm::Entre => "Entre paradigmas",
    }
}
fn paradigm_key(p: Paradigm) -> Value {
    serde_json::to_value(p).unwrap_or(Value::Null)
}

static EXAMS: LazyLock<std::result::Result<Vec<Exam>, String>> = LazyLock::new(|| {
    #[cfg_attr(not(feature = "ui-test"), allow(unused_mut))]
    let mut exams = content::EXAMS
        .iter()
        // MIYUKI_UI_FIXTURE_ONLY=1 leaves the interface tests with only the test simulacro.
        .filter(|_| {
            !(cfg!(feature = "ui-test") && std::env::var_os("MIYUKI_UI_FIXTURE_ONLY").is_some())
        })
        .map(|(file, text)| {
            serde_yaml::from_str(text).map_err(|e| format!("simulacros/{file}: {e}"))
        })
        .collect::<Result<Vec<Exam>>>()?;
    // The interface tests also get a one-minute simulacro, to see it submit on its own.
    #[cfg(feature = "ui-test")]
    exams.push(fixture());
    let guides: HashSet<i64> = content::books()?
        .iter()
        .flat_map(|b| b.guides.iter().map(|g| g.id))
        .collect();
    validate(&exams, &guides)?;
    Ok(exams)
});
/// A short simulacro for the interface tests and the preview: one item of each kind per part.
#[cfg(any(test, feature = "ui-test"))]
pub fn fixture() -> Exam {
    serde_yaml::from_str(include_str!("../tests/simulacro-prueba.yml"))
        .expect("tests/simulacro-prueba.yml")
}
/// Every built-in simulacro, parsed and validated once.
pub fn exams() -> Result<&'static [Exam]> {
    EXAMS.as_ref().map(Vec::as_slice).map_err(Clone::clone)
}
fn exam(id: i64) -> Result<&'static Exam> {
    exams()?
        .iter()
        .find(|e| e.id == id)
        .ok_or_else(|| "Simulacro inexistente.".into())
}

/// The load-time rules of content/README.md for simulacros.
pub fn validate(exams: &[Exam], guides: &HashSet<i64>) -> Result<()> {
    let mut ids = HashSet::new();
    for exam in exams {
        let at = |m: String| format!("Simulacro {} «{}»: {m}", exam.id, exam.name);
        // Item ids are exam * 100 + position, like exercises: they must not meet a guide's.
        if !(2..=999).contains(&exam.id) || guides.contains(&exam.id) || !ids.insert(exam.id) {
            return Err(at(
                "id repetido, de una guía o fuera de rango (2 a 999)".into()
            ));
        }
        if exam.minutes <= 0 || exam.based_on.trim().is_empty() {
            return Err(at("faltan minutes o based_on".into()));
        }
        let paradigms: Vec<_> = exam.parts.iter().map(|p| p.paradigm).collect();
        if paradigms.len() != 3 || PARADIGMS.iter().any(|p| !paradigms.contains(p)) {
            return Err(at(
                "lleva tres partes: funcional, logico y objetos, una de cada una".into(),
            ));
        }
        if exam.items().count() > 99 {
            return Err(at("más de 99 consignas".into()));
        }
        for (id, part, item) in exam.items() {
            check_item(part, item).map_err(|m| at(format!("{} ({id}): {m}", item.name)))?;
        }
        let mut total = 0;
        for part in &exam.parts {
            let value: i64 = part
                .items
                .iter()
                .map(|i| i.points() + i.self_points())
                .sum();
            if !PART.contains(&value) {
                return Err(at(format!(
                    "{}: la parte vale {}, y cada parte vale entre 3 y 4 puntos",
                    part.title,
                    show(value)
                )));
            }
            total += value;
        }
        if total != TOTAL {
            return Err(at(format!(
                "vale {}, y un simulacro vale 10 puntos",
                show(total)
            )));
        }
        leaks(exam).map_err(at)?;
    }
    Ok(())
}
fn check_item(part: &Part, item: &Item) -> Result<()> {
    let fail = |m: &str| Err(m.to_string());
    if item.name.trim().is_empty() || item.description.trim().is_empty() {
        return fail("falta name o description");
    }
    for value in [item.points, item.self_points] {
        if !(0.0..=10.0).contains(&value)
            || ((value * 100.0) - (value * 100.0).round()).abs() > 1e-6
        {
            return fail("los puntos van de 0 a 10, con hasta dos decimales");
        }
    }
    if item.points() + item.self_points() == 0 {
        return fail("una consigna vale algo: points o self_points");
    }
    match (item.self_points() > 0, item.rubric.len()) {
        (true, 2..=4) if item.rubric.iter().all(|c| !c.trim().is_empty()) => (),
        (true, _) => return fail("lo autoevaluado lleva una rubric de 2 a 4 criterios"),
        (false, 0) => (),
        (false, _) => return fail("rubric es solo para self_points"),
    }
    let kind = item.kind();
    let code = [&item.initial, &item.test, &item.solution]
        .iter()
        .any(|s| !s.trim().is_empty())
        || item.stubs.is_some()
        || item.language.is_some();
    match kind {
        Kind::Choice | Kind::Multiple => {
            if code {
                return fail("una pregunta de opción no lleva código");
            }
            let mut seen = HashSet::new();
            if item.choices.len() < 2 || !item.options().all(|o| seen.insert(o)) {
                return fail("hacen falta al menos dos opciones distintas");
            }
            if kind == Kind::Choice {
                if !seen.contains(item.answer.as_str()) {
                    return fail("la respuesta no está entre las opciones");
                }
                // The review explains the reasoning behind every wrong option.
                if item
                    .choices
                    .iter()
                    .any(|c| c.text() != item.answer && c.why().trim().is_empty())
                {
                    return fail("cada opción incorrecta lleva why");
                }
            } else {
                let mut marked = HashSet::new();
                if !item.answer.is_empty()
                    || !item
                        .answers
                        .iter()
                        .all(|a| seen.contains(a.as_str()) && marked.insert(a))
                {
                    return fail("answers: cada respuesta es una opción distinta (sin answer)");
                }
                if item.choices.iter().any(|c| c.why().trim().is_empty()) {
                    return fail("en una multiselección cada opción lleva why");
                }
            }
        }
        Kind::Code => {
            if !item.answer.is_empty() || !item.answers.is_empty() {
                return fail("answer y answers son solo para preguntas de opción");
            }
            if item.test.trim().is_empty() || item.solution.trim().is_empty() {
                return fail("faltan pruebas o solución");
            }
            if item.stubs.is_none() {
                return fail("el código lleva stubs (aunque sea vacío) para compilar solo");
            }
            if item.points() == 0 {
                return fail("el código se corrige con sus pruebas: points > 0");
            }
            let shaped = match item.language(part)? {
                "haskell" => item.test.contains("it \"") && item.test.contains("describe"),
                // Its tests are counted by name: one `test(nombre…)` per line, without repeats,
                // and none that plunit would skip.
                "prolog" => {
                    let names = declared(&item.test);
                    let unique: HashSet<_> = names.iter().collect();
                    !names.is_empty()
                        && unique.len() == names.len()
                        && names.len() == item.test.matches("test(").count()
                        && !["blocked(", "fixme("].iter().any(|o| item.test.contains(o))
                }
                _ => item.test.contains("test \""),
            };
            if !shaped {
                return fail("las pruebas no tienen el formato de su lenguaje");
            }
        }
        Kind::Open => {
            if !item.answer.is_empty() || !item.answers.is_empty() {
                return fail("answer y answers son solo para preguntas de opción");
            }
            if item.points() > 0 || item.model.trim().is_empty() {
                return fail("una consigna abierta es autoevaluada: points 0 y un model");
            }
        }
    }
    Ok(())
}
/// A line of code without any whitespace, to compare it however it is indented or spaced.
fn compact(line: &str) -> String {
    line.chars().filter(|c| !c.is_whitespace()).collect()
}
/// The lines of a solution worth comparing: not comments, braces or block openers (which name
/// what the statement already names), nor Haskell signatures (the statement gives the types).
fn telling(solution: &str) -> Vec<String> {
    solution
        .lines()
        .map(compact)
        .filter(|l| {
            l.chars().count() >= 8
                && !["--", "%", "//"].iter().any(|c| l.starts_with(c))
                && !l.ends_with('{')
                && !(l.contains("::") && !l.contains('='))
        })
        .collect()
}
/// No item shows, while the exam runs, what a code item asks to write: the solution only appears
/// in the review. A solution line that repeats code the item gives (its starting code, or its
/// part's context) is not part of the answer; every other line is checked.
fn leaks(exam: &Exam) -> Result<()> {
    let mut visible: Vec<(String, String)> =
        vec![("la presentación".into(), exam.description.clone())];
    for part in &exam.parts {
        visible.push((part.title.clone(), part.context.clone()));
        for item in &part.items {
            let mut text = format!("{}\n{}", item.description, item.initial);
            for option in item.options() {
                text = format!("{text}\n{option}");
            }
            visible.push((item.name.clone(), text));
        }
    }
    let visible: Vec<(String, Vec<String>)> = visible
        .into_iter()
        .map(|(place, text)| (place, text.lines().map(compact).collect()))
        .collect();
    for (_, part, item) in exam.items().filter(|(_, _, i)| i.kind() == Kind::Code) {
        let given: Vec<String> = format!("{}\n{}", item.initial, part.context)
            .lines()
            .map(compact)
            .collect();
        let own: Vec<String> = telling(&item.solution)
            .into_iter()
            .filter(|line| !given.iter().any(|g| g.contains(line.as_str())))
            .collect();
        if own.is_empty() {
            return Err(format!(
                "«{}»: la solución no tiene renglones propios (de 8 caracteres o más, sin contar espacios) para comprobar que no se filtre",
                item.name
            ));
        }
        for line in own {
            for (place, lines) in &visible {
                if lines.iter().any(|l| l.contains(line.as_str())) {
                    return Err(format!(
                        "«{place}» deja ver la solución de «{}»: {line}",
                        item.name
                    ));
                }
            }
        }
    }
    Ok(())
}

/// Hundredths as the UI shows them: «2,37».
pub fn show(c: i64) -> String {
    format!(
        "{}{},{:02}",
        if c < 0 { "-" } else { "" },
        c.abs() / 100,
        c.abs() % 100
    )
}
/// A maximum: «3» or «3,50».
fn show_max(c: i64) -> String {
    if c % 100 == 0 {
        (c / 100).to_string()
    } else {
        show(c)
    }
}

/// What an item contributes to the grade, in hundredths. `earned` is None while its code was not
/// run; `self_score` is None while its rubric was not marked.
pub struct Score {
    pub paradigm: Paradigm,
    pub points: i64,
    pub self_points: i64,
    pub earned: Option<i64>,
    pub self_score: Option<i64>,
}
/// The grade: approved with 60 % of the total and half of each paradigm. While rubrics are
/// pending, what they could add only matters if it could still change the verdict: a fail that
/// holds even with every pending point, or a pass that holds with none, is definitive.
pub fn outcome(scores: &[Score]) -> Value {
    let max = |p: Option<Paradigm>| -> i64 {
        scores
            .iter()
            .filter(|s| p.is_none_or(|p| s.paradigm == p))
            .map(|s| s.points + s.self_points)
            .sum()
    };
    let obtained = |p: Option<Paradigm>| -> i64 {
        scores
            .iter()
            .filter(|s| p.is_none_or(|p| s.paradigm == p))
            .map(|s| s.earned.unwrap_or(0) + s.self_score.unwrap_or(0))
            .sum()
    };
    let pending = |p: Option<Paradigm>| -> i64 {
        scores
            .iter()
            .filter(|s| p.is_none_or(|p| s.paradigm == p) && s.self_score.is_none())
            .map(|s| s.self_points)
            .sum()
    };
    let paradigms: Vec<Paradigm> = PARADIGMS
        .into_iter()
        .filter(|p| scores.iter().any(|s| s.paradigm == *p))
        .collect();
    // Which rules fail with `extra` added to what was obtained (0 or every pending point).
    let failing = |with_pending: bool| -> Vec<String> {
        let add = |p| if with_pending { pending(p) } else { 0 };
        let mut reasons = vec![];
        for &p in &paradigms {
            let (got, top) = (obtained(Some(p)) + add(Some(p)), max(Some(p)));
            if 2 * got < top {
                reasons.push(format!(
                    "{} {}/{}: menos de la mitad",
                    paradigm_name(p),
                    show(obtained(Some(p))),
                    show_max(top)
                ));
            }
        }
        let (got, top) = (obtained(None) + add(None), max(None));
        if 100 * got < 60 * top {
            reasons.push(format!(
                "Total {}/{}: menos del 60 %",
                show(obtained(None)),
                show_max(top)
            ));
        }
        reasons
    };
    let grading = scores.iter().any(|s| s.earned.is_none());
    let (state, definitive, reasons) = if grading {
        ("grading", false, vec![])
    } else {
        let now = failing(false);
        let best = failing(true);
        if now.is_empty() {
            ("passed", true, now)
        } else if !best.is_empty() {
            ("failed", true, best)
        } else {
            ("provisional", false, now)
        }
    };
    let parts: Vec<Value> = paradigms
        .iter()
        .map(|&p| {
            json!({"paradigm": paradigm_key(p), "name": paradigm_name(p), "max": max(Some(p)),
                "obtained": obtained(Some(p)), "pending": pending(Some(p))})
        })
        .collect();
    let auto: i64 = scores.iter().map(|s| s.earned.unwrap_or(0)).sum();
    json!({
        "state": state,
        "definitive": definitive,
        "reasons": reasons,
        "max": max(None),
        "obtained": obtained(None),
        "auto": auto,
        "self": obtained(None) - auto,
        "self_max": scores.iter().map(|s| s.self_points).sum::<i64>(),
        "pending": pending(None),
        "parts": parts,
    })
}

pub fn init(db: &Connection) -> Result<()> {
    // Additive tables: an older version of the app opens the same file and ignores them. Only
    // one attempt can be open at a time.
    db.execute_batch(
        "CREATE TABLE IF NOT EXISTS exam_attempts(id INTEGER PRIMARY KEY,exam INTEGER NOT NULL,
            snapshot TEXT NOT NULL,started_at INTEGER NOT NULL,deadline INTEGER NOT NULL,
            submitted_at INTEGER,auto INTEGER NOT NULL DEFAULT 0,graded_at INTEGER,score INTEGER);
        CREATE UNIQUE INDEX IF NOT EXISTS exam_one_open ON exam_attempts((1)) WHERE submitted_at IS NULL;
        CREATE TABLE IF NOT EXISTS exam_answers(attempt INTEGER NOT NULL,item INTEGER NOT NULL,
            content TEXT NOT NULL DEFAULT '',note TEXT NOT NULL DEFAULT '',saved_at INTEGER,
            state TEXT NOT NULL DEFAULT 'pending',result TEXT,earned INTEGER,rubric TEXT,
            self_score INTEGER,PRIMARY KEY(attempt,item));",
    )
    .map_err(error)
}

struct Attempt {
    id: i64,
    exam: Exam,
    started_at: i64,
    deadline: i64,
    submitted_at: Option<i64>,
    auto: bool,
    graded_at: Option<i64>,
}
fn attempt(db: &Connection, id: i64) -> Result<Attempt> {
    let row = db
        .query_row(
            "SELECT snapshot,started_at,deadline,submitted_at,auto,graded_at FROM exam_attempts WHERE id=?",
            [id],
            |r| {
                Ok((
                    r.get::<_, String>(0)?,
                    r.get(1)?,
                    r.get(2)?,
                    r.get(3)?,
                    r.get(4)?,
                    r.get(5)?,
                ))
            },
        )
        .optional()
        .map_err(error)?
        .ok_or("Ese intento de simulacro no existe.")?;
    let (snapshot, started_at, deadline, submitted_at, auto, graded_at) = row;
    Ok(Attempt {
        id,
        exam: serde_json::from_str(&snapshot).map_err(error)?,
        started_at,
        deadline,
        submitted_at,
        auto,
        graded_at,
    })
}
struct Answer {
    content: String,
    note: String,
    saved_at: Option<i64>,
    state: String,
    result: Value,
    earned: Option<i64>,
    marks: Value,
    self_score: Option<i64>,
}
fn answers(db: &Connection, attempt: i64) -> Result<std::collections::HashMap<i64, Answer>> {
    let mut stmt = db
        .prepare("SELECT item,content,note,saved_at,state,result,earned,rubric,self_score FROM exam_answers WHERE attempt=?")
        .map_err(error)?;
    let rows = stmt
        .query_map([attempt], |r| {
            let json = |v: Option<String>| {
                v.and_then(|s| serde_json::from_str(&s).ok())
                    .unwrap_or(Value::Null)
            };
            Ok((
                r.get(0)?,
                Answer {
                    content: r.get(1)?,
                    note: r.get(2)?,
                    saved_at: r.get(3)?,
                    state: r.get(4)?,
                    result: json(r.get(5)?),
                    earned: r.get(6)?,
                    marks: json(r.get(7)?),
                    self_score: r.get(8)?,
                },
            ))
        })
        .map_err(error)?;
    rows.collect::<rusqlite::Result<_>>().map_err(error)
}
fn scores(a: &Attempt, answers: &std::collections::HashMap<i64, Answer>) -> Vec<Score> {
    a.exam
        .items()
        .map(|(id, part, item)| {
            let answer = answers.get(&id);
            Score {
                paradigm: part.paradigm,
                points: item.points(),
                self_points: item.self_points(),
                // Before submitting nothing is graded; afterwards a missing row is an empty answer.
                earned: answer
                    .filter(|a| a.state == "graded")
                    .map(|a| a.earned.unwrap_or(0)),
                self_score: if item.self_points() > 0 {
                    answer.and_then(|a| a.self_score)
                } else {
                    Some(0)
                },
            }
        })
        .collect()
}

/// Starts an attempt: its exam is copied, so later versions of the content do not change it.
pub fn start(db: &Connection, exam_id: i64, now: i64) -> Result<i64> {
    begin(db, exam(exam_id)?, now)
}
pub(crate) fn begin(db: &Connection, exam: &Exam, now: i64) -> Result<i64> {
    close_expired(db, now)?;
    let snapshot = serde_json::to_string(exam).map_err(error)?;
    db.execute(
        "INSERT INTO exam_attempts(exam,snapshot,started_at,deadline) VALUES(?,?,?,?)",
        params![exam.id, snapshot, now, now + exam.minutes * 60],
    )
    .map_err(|e| {
        if e.to_string().contains("UNIQUE") {
            "Ya hay un simulacro abierto: terminalo o abandonalo antes de empezar otro.".into()
        } else {
            error(e)
        }
    })?;
    Ok(db.last_insert_rowid())
}
/// Submits, at their deadline, the attempts whose time and grace ran out.
pub fn close_expired(db: &Connection, now: i64) -> Result<Vec<i64>> {
    let expired: Vec<(i64, i64)> = {
        let mut stmt = db
            .prepare("SELECT id,deadline FROM exam_attempts WHERE submitted_at IS NULL AND ? > deadline + ?")
            .map_err(error)?;
        let rows = stmt
            .query_map(params![now, GRACE], |r| Ok((r.get(0)?, r.get(1)?)))
            .map_err(error)?;
        rows.collect::<rusqlite::Result<_>>().map_err(error)?
    };
    for &(id, deadline) in &expired {
        submit_at(db, id, deadline, true, now)?;
    }
    Ok(expired.into_iter().map(|(id, _)| id).collect())
}
/// The student submits. Late but within the grace, the attempt counts as submitted at the
/// deadline.
pub fn submit(db: &Connection, id: i64, now: i64) -> Result<()> {
    close_expired(db, now)?;
    let a = attempt(db, id)?;
    if a.submitted_at.is_some() {
        return Ok(());
    }
    // At 0:00 the UI submits on its own: from the deadline on, the submission is automatic.
    submit_at(db, id, now.min(a.deadline), now >= a.deadline, now)
}
fn submit_at(db: &Connection, id: i64, at: i64, auto: bool, now: i64) -> Result<()> {
    let a = attempt(db, id)?;
    let tx = db.unchecked_transaction().map_err(error)?;
    let changed = tx
        .execute(
            "UPDATE exam_attempts SET submitted_at=?,auto=? WHERE id=? AND submitted_at IS NULL",
            params![at, auto, id],
        )
        .map_err(error)?;
    if changed == 0 {
        return Ok(());
    }
    // Options are corrected now, in Rust. Code waits for the evaluators, unless it is empty.
    for (item_id, _, item) in a.exam.items() {
        tx.execute(
            "INSERT OR IGNORE INTO exam_answers(attempt,item) VALUES(?,?)",
            params![id, item_id],
        )
        .map_err(error)?;
        let content: String = tx
            .query_row(
                "SELECT content FROM exam_answers WHERE attempt=? AND item=?",
                params![id, item_id],
                |r| r.get(0),
            )
            .map_err(error)?;
        let right = match item.kind() {
            Kind::Choice => Some(content == item.answer),
            Kind::Multiple => Some(positions(&content).as_deref() == Some(&item.expected()[..])),
            _ => None,
        };
        let graded = match (item.kind(), right) {
            (_, Some(right)) => {
                let status = if right { "passed" } else { "failed" };
                Some((
                    if right { item.points() } else { 0 },
                    json!({ "status": status }),
                ))
            }
            (Kind::Open, _) => Some((0, json!({"status": "self"}))),
            (Kind::Code, _) if content.trim().is_empty() => Some((0, json!({"status": "empty"}))),
            _ => None,
        };
        if let Some((earned, result)) = graded {
            tx.execute(
                "UPDATE exam_answers SET state='graded',earned=?,result=? WHERE attempt=? AND item=?",
                params![earned, result.to_string(), id, item_id],
            )
            .map_err(error)?;
        }
    }
    finish(&tx, id, now)?;
    tx.commit().map_err(error)
}
/// The positions of a multiple selection: «0:2».
fn positions(content: &str) -> Option<Vec<usize>> {
    let mut positions = content
        .split(':')
        .filter(|s| !s.trim().is_empty())
        .map(|s| s.trim().parse().ok())
        .collect::<Option<Vec<usize>>>()?;
    positions.sort_unstable();
    positions.dedup();
    Some(positions)
}
/// Once every answer is graded, the attempt gets its date and score. The score changes again
/// with each rubric. It is idempotent.
pub fn finish(db: &Connection, id: i64, now: i64) -> Result<()> {
    let a = attempt(db, id)?;
    if a.submitted_at.is_none() {
        return Ok(());
    }
    let answers = answers(db, id)?;
    let outcome = outcome(&scores(&a, &answers));
    if outcome["state"] == "grading" {
        return Ok(());
    }
    db.execute(
        "UPDATE exam_attempts SET graded_at=COALESCE(graded_at,?),score=? WHERE id=?",
        params![now, outcome["obtained"].as_i64(), id],
    )
    .map_err(error)?;
    Ok(())
}

/// What to show while an attempt is open or being graded: the clock or the grading progress.
pub fn status(db: &Connection, now: i64) -> Result<Value> {
    let closed = close_expired(db, now)?;
    // An attempt whose answers are all graded gets its grade, even if the app closed between
    // the two writes in an older version.
    let unfinished: Vec<i64> = {
        let mut stmt = db
            .prepare(
                "SELECT id FROM exam_attempts WHERE submitted_at IS NOT NULL AND graded_at IS NULL",
            )
            .map_err(error)?;
        let rows = stmt.query_map([], |r| r.get(0)).map_err(error)?;
        rows.collect::<rusqlite::Result<_>>().map_err(error)?
    };
    for id in unfinished {
        finish(db, id, now)?;
    }
    let current: Option<i64> = db
        .query_row(
            "SELECT id FROM exam_attempts WHERE submitted_at IS NULL OR graded_at IS NULL ORDER BY id DESC LIMIT 1",
            [],
            |r| r.get(0),
        )
        .optional()
        .map_err(error)?;
    // `closed`: the attempts this call submitted on their own, so the UI can say so even when
    // nothing was left to grade.
    let Some(id) = current else {
        return Ok(json!({"current": null, "now": now, "closed": closed}));
    };
    Ok(json!({"current": summary(db, id, now)?, "now": now, "closed": closed}))
}
fn summary(db: &Connection, id: i64, now: i64) -> Result<Value> {
    let a = attempt(db, id)?;
    let answers = answers(db, id)?;
    let mut code = 0;
    let mut done = 0;
    let mut failed = vec![];
    let mut errors = vec![];
    for (item_id, part, item) in a.exam.items() {
        let Some(answer) = answers.get(&item_id) else {
            continue;
        };
        if item.kind() != Kind::Code || answer.content.trim().is_empty() {
            continue;
        }
        code += 1;
        match answer.state.as_str() {
            "graded" => done += 1,
            "runner_error" => {
                let language = item.language(part).unwrap_or("");
                if !failed.contains(&language) {
                    failed.push(language);
                }
                if let Some(e) = answer.result["error"].as_str() {
                    if !errors.iter().any(|x: &String| x == e) {
                        errors.push(e.to_string());
                    }
                }
            }
            _ => (),
        }
    }
    let answered: Vec<i64> = a
        .exam
        .items()
        .filter(|(i, _, _)| {
            answers
                .get(i)
                .is_some_and(|x| !x.content.trim().is_empty() || !x.note.trim().is_empty())
        })
        .map(|(i, _, _)| i)
        .collect();
    let state = match (a.submitted_at, a.graded_at) {
        (None, _) => "in_progress",
        (Some(_), None) => "grading",
        (Some(_), Some(_)) => "graded",
    };
    Ok(json!({
        "attempt": a.id,
        "exam": {"id": a.exam.id, "name": a.exam.name, "based_on": a.exam.based_on, "minutes": a.exam.minutes},
        "state": state,
        "now": now,
        "started_at": a.started_at,
        "deadline": a.deadline,
        "grace": GRACE,
        "submitted_at": a.submitted_at,
        "auto": a.auto,
        "items": a.exam.items().count(),
        "answered": answered,
        "progress": {"total": code, "done": done, "failed": failed, "errors": errors},
    }))
}

/// The exam as the student sees it while it runs: no answers, keys, tests or solutions.
pub fn view(db: &Connection, id: i64, now: i64) -> Result<Value> {
    close_expired(db, now)?;
    let a = attempt(db, id)?;
    if a.submitted_at.is_some() {
        return Err("El simulacro ya se entregó.".into());
    }
    let answers = answers(db, id)?;
    let mut number = 0;
    let parts: Vec<Value> = a
        .exam
        .parts
        .iter()
        .map(|part| {
            let items: Vec<Value> = part
                .items
                .iter()
                .map(|item| {
                    number += 1;
                    let item_id = a.exam.id * 100 + number;
                    let saved = answers.get(&item_id);
                    json!({
                        "id": item_id,
                        "number": number,
                        "name": item.name,
                        "description": catalog::markdown(&item.description),
                        "kind": item.kind().name(),
                        "language": (item.kind() == Kind::Code).then(|| item.language(part).ok()).flatten(),
                        "initial": item.initial,
                        "choices": item.options().collect::<Vec<_>>(),
                        "points": item.points(),
                        "self_points": item.self_points(),
                        "note": item.self_points() > 0,
                        "saved": saved.map(|s| json!({"content": s.content, "note": s.note, "saved_at": s.saved_at})),
                    })
                })
                .collect();
            json!({
                "paradigm": paradigm_key(part.paradigm),
                "title": part.title,
                "context": catalog::markdown(&part.context),
                "max": part.items.iter().map(|i| i.points() + i.self_points()).sum::<i64>(),
                "items": items,
            })
        })
        .collect();
    Ok(json!({
        "attempt": a.id,
        "exam": {"id": a.exam.id, "name": a.exam.name, "based_on": a.exam.based_on, "minutes": a.exam.minutes,
            "description": catalog::markdown(&a.exam.description)},
        "now": now,
        "started_at": a.started_at,
        "deadline": a.deadline,
        "grace": GRACE,
        "parts": parts,
    }))
}
fn open(db: &Connection, id: i64, now: i64) -> Result<Attempt> {
    let a = attempt(db, id)?;
    if a.submitted_at.is_some() {
        return Err("El simulacro ya se entregó.".into());
    }
    if now > a.deadline + GRACE {
        close_expired(db, now)?;
        return Err("Se terminó el tiempo: el simulacro se entregó solo.".into());
    }
    Ok(a)
}
/// Saves an answer (and its note) without correcting it. Accepted until the grace runs out.
pub fn save(
    db: &Connection,
    id: i64,
    item: i64,
    content: &str,
    note: &str,
    now: i64,
) -> Result<()> {
    let a = open(db, id, now)?;
    a.exam.item(item)?;
    db.execute(
        "INSERT INTO exam_answers(attempt,item,content,note,saved_at) VALUES(?,?,?,?,?)
         ON CONFLICT(attempt,item) DO UPDATE SET content=excluded.content,note=excluded.note,saved_at=excluded.saved_at",
        params![id, item, content, note, now],
    )
    .map_err(error)?;
    Ok(())
}
/// Abandoning deletes the attempt and its answers: it leaves no history.
pub fn abandon(db: &Connection, id: i64) -> Result<()> {
    let tx = db.unchecked_transaction().map_err(error)?;
    let deleted = tx
        .execute(
            "DELETE FROM exam_attempts WHERE id=? AND submitted_at IS NULL",
            [id],
        )
        .map_err(error)?;
    if deleted == 0 {
        return Err("Solo se puede abandonar un simulacro en curso.".into());
    }
    tx.execute("DELETE FROM exam_answers WHERE attempt=?", [id])
        .map_err(error)?;
    tx.commit().map_err(error)
}

/// A code answer to run on an evaluator.
pub struct Job {
    pub item: i64,
    pub language: &'static str,
    pub content: String,
    stubs: String,
    test: String,
}
impl Job {
    /// The Prolog evaluator writes the tests, then the answer, then `extra`: stubs after the
    /// answer would be swallowed by a clause missing its final period. They go before it, with
    /// the tests (all of it is the test unit's module anyway).
    fn test_text(&self) -> String {
        if self.language == "prolog" && !self.stubs.trim().is_empty() {
            format!("{}\n\n{}\n", self.stubs.trim_end(), self.test.trim_end())
        } else {
            self.test.clone()
        }
    }
    fn extra(&self) -> String {
        if self.language == "prolog" {
            String::new()
        } else {
            format!("{}\n", self.stubs.trim())
        }
    }
    /// The item as the runner expects an exercise: its tests, and the stubs as given code.
    pub fn exercise(&self) -> catalog::Exercise {
        let (extension, comment_type) = match self.language {
            "haskell" => ("hs", "haskell"),
            "prolog" => ("pl", "cpp"),
            _ => ("wlk", "cpp"),
        };
        catalog::Exercise {
            name: String::new(),
            description: String::new(),
            hint: String::new(),
            corollary: String::new(),
            kind: "Problem".into(),
            language: self.language.into(),
            extension: extension.into(),
            comment_type: comment_type.into(),
            editor: 0,
            layout: 0,
            number: 0,
            visible_extra: None,
            initial: String::new(),
            choices: vec![],
            queriable: false,
            evaluator: true,
            why: vec![],
            request: json!({"test": self.test_text(), "extra": self.extra(), "locale": "es",
                "settings": {}, "expectations": [], "custom_expectations": "\n", "goal": null}),
            manual: false,
            builtin: true,
        }
    }
}
/// Answers whose evaluator failed go back to the queue, for «Preparar evaluador y reintentar».
pub fn retry(db: &Connection, id: i64) -> Result<()> {
    db.execute(
        "UPDATE exam_answers SET state='pending',result=NULL WHERE attempt=? AND state='runner_error'",
        [id],
    )
    .map_err(error)?;
    Ok(())
}
/// The next code answer to run, in exam order.
pub fn next(db: &Connection, id: i64) -> Result<Option<Job>> {
    let a = attempt(db, id)?;
    if a.submitted_at.is_none() {
        return Ok(None);
    }
    let answers = answers(db, id)?;
    for (item_id, part, item) in a.exam.items() {
        let Some(answer) = answers.get(&item_id) else {
            continue;
        };
        if answer.state == "pending" && item.kind() == Kind::Code {
            return Ok(Some(Job {
                item: item_id,
                language: item.language(part)?,
                content: answer.content.clone(),
                stubs: item.stubs.clone().unwrap_or_default(),
                test: item.test.clone(),
            }));
        }
    }
    Ok(None)
}
/// Code is worth its points times the share of tests that pass, truncated to hundredths. Code
/// that ran no test (it does not compile, or it never ends) is worth 0. An evaluator that failed
/// leaves the answer pending.
pub fn record(
    db: &Connection,
    id: i64,
    item: i64,
    outcome: std::result::Result<Value, Failure>,
    now: i64,
) -> Result<()> {
    let a = attempt(db, id)?;
    let (part, it) = a.exam.item(item)?;
    let (state, earned, result) = match outcome {
        Ok(result) => {
            let result = with_tests(it.language(part)?, &it.test, result);
            let tests = result["tests"].as_array().cloned().unwrap_or_default();
            let passed = tests.iter().filter(|t| t["status"] == "passed").count() as i64;
            let earned = if tests.is_empty() {
                0
            } else {
                it.points() * passed / tests.len() as i64
            };
            ("graded", Some(earned), result)
        }
        Err(Failure::Submission(out)) => (
            "graded",
            Some(0),
            json!({"status":"aborted","tests":[],"out":out}),
        ),
        Err(Failure::Infra(e)) => ("runner_error", None, json!({ "error": e })),
    };
    // The answer and the attempt's grade are written together.
    let tx = db.unchecked_transaction().map_err(error)?;
    tx.execute(
        "UPDATE exam_answers SET state=?,earned=?,result=? WHERE attempt=? AND item=? AND state='pending'",
        params![state, earned, result.to_string(), id, item],
    )
    .map_err(error)?;
    finish(&tx, id, now)?;
    tx.commit().map_err(error)
}

static TEST_NAME: LazyLock<regex::Regex> =
    LazyLock::new(|| regex::Regex::new(r"(?m)^test\(\s*([a-z][A-Za-z0-9_]*)\s*[,)]").unwrap());
/// The names of the Prolog tests, one `test(nombre…)` per line.
fn declared(test: &str) -> Vec<String> {
    TEST_NAME
        .captures_iter(test)
        .map(|c| c[1].to_string())
        .collect()
}
/// The Prolog evaluator lists only the tests that fail, in its output («\ttest nombre: failed»):
/// the rest of the declared tests passed. Without a list, a run that failed is worth nothing.
pub fn with_tests(language: &str, test: &str, mut result: Value) -> Value {
    if language != "prolog" || result["tests"].as_array().is_some_and(|t| !t.is_empty()) {
        return result;
    }
    let out = result["out"].as_str().unwrap_or("").to_string();
    // «\ttest hijos (forall bindings = [lisa]): failed»: the name is the leading atom.
    let failures: Vec<(&str, &str)> = out
        .lines()
        .filter_map(|l| l.strip_prefix("\ttest "))
        .filter_map(|l| {
            let end = l
                .find(|c: char| !(c.is_ascii_alphanumeric() || c == '_'))
                .unwrap_or(l.len());
            let reason = l[end..].split_once(": ").map_or("", |(_, r)| r);
            (end > 0).then(|| (&l[..end], reason))
        })
        .collect();
    // plunit leaves a trace when it runs: a dot per test, its warnings or its failures. Without
    // one (the load stopped), no test ran.
    let ran = !failures.is_empty()
        || out.contains("PL-Unit:")
        || out.lines().any(|l| {
            let l = l.trim();
            !l.is_empty() && l.bytes().all(|b| b == b'.')
        });
    if !ran
        || failures.is_empty() && !matches!(result["status"].as_str(), Some("passed" | "errored"))
    {
        return result;
    }
    let tests: Vec<Value> = declared(test)
        .into_iter()
        .map(|name| match failures.iter().find(|(n, _)| *n == name) {
            Some((_, reason)) => json!({"title": name, "status": "failed", "result": reason}),
            None => json!({"title": name, "status": "passed", "result": ""}),
        })
        .collect();
    result["tests"] = json!(tests);
    result
}

/// «Verificar que compila»: the item alone, with its stubs and a trivial test, so no result of
/// the real tests shows. Haskell is the exception: its evaluator defers type errors until the
/// code runs, so the real tests run and only those deferred errors are reported.
pub fn compile_job(db: &Connection, id: i64, item: i64, content: &str, now: i64) -> Result<Job> {
    let a = open(db, id, now)?;
    let (part, it) = a.exam.item(item)?;
    if it.kind() != Kind::Code {
        return Err("Esta consigna no es de código.".into());
    }
    let language = it.language(part)?;
    let test = match language {
        "haskell" => it.test.clone(),
        "prolog" => "test(compila) :- true.\n".into(),
        _ => "describe \"compila\" {\n  test \"compila\" { assert.that(true) }\n}\n".into(),
    };
    Ok(Job {
        item,
        language,
        content: content.into(),
        stubs: it.stubs.clone().unwrap_or_default(),
        test,
    })
}
/// Lines of the Haskell evaluator's file before the answer: its line 24 is the answer's line 1.
/// The tests come after the answer and the stubs.
const HASKELL_HEADER: usize = 23;
static GHC_AT: LazyLock<regex::Regex> =
    LazyLock::new(|| regex::Regex::new(r"solucion\.hs:(\d+):(\d+):").unwrap());
static GHC_LINE: LazyLock<regex::Regex> =
    LazyLock::new(|| regex::Regex::new(r"\(line (\d+)\)").unwrap());
static PROLOG_AT: LazyLock<regex::Regex> =
    LazyLock::new(|| regex::Regex::new(r"solucion[^:\s]*:(\d+)(?::(\d+))?:").unwrap());
/// The Prolog evaluator's output with places in the answer: its file is `:- begin_tests`, the
/// tests (with the stubs), a blank line and the answer (without its leading blank lines). Its
/// Markdown fences and progress dots go away.
fn prolog_messages(out: &str, content: &str, test: &str) -> String {
    let lead = content[..content.len() - content.trim_start().len()]
        .matches('\n')
        .count();
    let lines = content.trim().lines().count();
    let offset = test.lines().count() + 2;
    let text = PROLOG_AT.replace_all(out, |c: &regex::Captures| {
        let line = c[1].parse::<usize>().unwrap_or(0);
        let column = c
            .get(2)
            .map_or(String::new(), |m| format!(", columna {}", m.as_str()));
        match line.checked_sub(offset) {
            Some(l) if (1..=lines).contains(&l) => format!("línea {}{column}:", l + lead),
            Some(l) if l > lines => "al final de tu respuesta:".to_string(),
            _ => String::new(),
        }
    });
    text.lines()
        .filter(|l| {
            let t = l.trim();
            !t.starts_with("```") && !(!t.is_empty() && t.bytes().all(|b| b == b'.'))
        })
        .collect::<Vec<_>>()
        .join("\n")
        .trim()
        .to_string()
}
/// GHC messages with their place in the answer. A message about the hidden code (the tests, the
/// stubs) keeps only its first line, so it never shows a test: `own` says whether every message
/// was about the answer.
fn ghc_messages(text: &str, content: &str) -> (Vec<String>, bool) {
    let lines = content.lines().count();
    let mut starts: Vec<(usize, Option<usize>, String)> = GHC_AT
        .captures_iter(text)
        .map(|c| {
            let whole = c.get(0).unwrap();
            let line = c[1]
                .parse::<usize>()
                .unwrap_or(0)
                .checked_sub(HASKELL_HEADER);
            let own = line.filter(|l| (1..=lines).contains(l));
            (
                whole.start(),
                own,
                format!("Línea {}, columna {}:", own.unwrap_or(0), &c[2]),
            )
        })
        .collect();
    if starts.is_empty() {
        let text = text.trim();
        return (
            if text.is_empty() {
                vec![]
            } else {
                vec![text.to_string()]
            },
            true,
        );
    }
    starts.push((text.len(), None, String::new()));
    let mut messages: Vec<String> = vec![];
    let mut own = true;
    for pair in starts.windows(2) {
        let (start, place, ref label) = pair[0];
        let body = GHC_AT.replace(&text[start..pair[1].0], "");
        let message = match place {
            Some(_) => {
                // GHC also cites places inside its text: «Perhaps you meant ‘doble’ (line 25)».
                let body = GHC_LINE.replace_all(&body, |c: &regex::Captures| {
                    match c[1]
                        .parse::<usize>()
                        .ok()
                        .and_then(|l| l.checked_sub(HASKELL_HEADER))
                    {
                        Some(l) if (1..=lines).contains(&l) => format!("(línea {l})"),
                        _ => String::new(),
                    }
                });
                format!("{label}\n{}", body.trim_matches('\n').trim_end())
            }
            None => {
                own = false;
                body.lines()
                    .map(str::trim)
                    .find(|l| !l.is_empty())
                    .unwrap_or("")
                    .to_string()
            }
        };
        if !message.is_empty() && !messages.contains(&message) {
            messages.push(message);
        }
    }
    (messages, own)
}
/// What «Verificar que compila» shows: errors in the answer, never a test or its result.
pub fn compile_report(job: &Job, outcome: std::result::Result<Value, Failure>) -> Result<Value> {
    let (language, content) = (job.language, job.content.as_str());
    let result = match outcome {
        Ok(result) => result,
        Err(Failure::Infra(e)) => return Err(e),
        // It compiled: what does not end is for the tests to judge.
        Err(Failure::Submission(_)) => return Ok(json!({"compiles": true, "out": ""})),
    };
    let out = result["out"].as_str().unwrap_or("").trim().to_string();
    let tests = result["tests"].as_array().cloned().unwrap_or_default();
    if language == "haskell" {
        if tests.is_empty() && result["status"] != "passed" {
            let (messages, _) = ghc_messages(&out, content);
            return Ok(json!({"compiles": false, "out": messages.join("\n\n")}));
        }
        // Type errors wait until a test runs the code: only those in the answer are shown.
        let mut messages: Vec<String> = vec![];
        let mut elsewhere = false;
        for t in &tests {
            let message = t["result"].as_str().unwrap_or("");
            if let Some(message) = message.strip_suffix("(deferred type error)") {
                let (found, own) = ghc_messages(message, content);
                if own {
                    for m in found {
                        if !messages.contains(&m) {
                            messages.push(m);
                        }
                    }
                } else {
                    elsewhere = true;
                }
            }
        }
        if !messages.is_empty() {
            return Ok(json!({"compiles": false, "out": messages.join("\n\n")}));
        }
        let warning = if elsewhere {
            "Compila, pero alguna prueba usa tus definiciones con otro tipo: revisá los tipos que pide la consigna."
        } else {
            ""
        };
        return Ok(json!({"compiles": true, "out": warning}));
    }
    if language == "prolog" {
        let messages = prolog_messages(&out, content, &job.test_text());
        if out.contains("ERROR:") || tests.is_empty() && result["status"] != "passed" {
            return Ok(json!({"compiles": false, "out": messages}));
        }
        // Warnings (a singleton variable) do not keep code from loading.
        let warnings = if out.contains("Warning:") {
            messages
        } else {
            String::new()
        };
        return Ok(json!({"compiles": true, "out": warnings}));
    }
    if tests.is_empty() && result["status"] != "passed" {
        return Ok(json!({"compiles": false, "out": out}));
    }
    Ok(json!({"compiles": true, "out": ""}))
}

/// The rubric of a self-assessed item: its points times the share of criteria marked.
pub fn assess(db: &Connection, id: i64, item: i64, marks: &[bool], now: i64) -> Result<Value> {
    let a = attempt(db, id)?;
    if a.submitted_at.is_none() {
        return Err("La autoevaluación es después de entregar.".into());
    }
    let (_, it) = a.exam.item(item)?;
    if it.self_points() == 0 || marks.len() != it.rubric.len() {
        return Err("Esta consigna no tiene esa rúbrica.".into());
    }
    let marked = marks.iter().filter(|m| **m).count() as i64;
    let score = it.self_points() * marked / marks.len() as i64;
    db.execute(
        "INSERT INTO exam_answers(attempt,item) VALUES(?,?) ON CONFLICT DO NOTHING",
        params![id, item],
    )
    .map_err(error)?;
    db.execute(
        "UPDATE exam_answers SET rubric=?,self_score=? WHERE attempt=? AND item=?",
        params![json!(marks).to_string(), score, id, item],
    )
    .map_err(error)?;
    let a = attempt(db, id)?;
    if a.graded_at.is_some() {
        db.execute(
            "UPDATE exam_attempts SET score=? WHERE id=?",
            params![
                outcome(&scores(&a, &answers(db, id)?))["obtained"].as_i64(),
                id
            ],
        )
        .map_err(error)?;
    } else {
        finish(db, id, now)?;
    }
    result(db, id)
}

/// The review: every item with its key, the answer, its tests or why, and the grade. It comes
/// from the attempt's snapshot.
pub fn result(db: &Connection, id: i64) -> Result<Value> {
    let a = attempt(db, id)?;
    if a.submitted_at.is_none() {
        return Err("El simulacro todavía no se entregó.".into());
    }
    let answers = answers(db, id)?;
    let mut items = vec![];
    let mut number = 0;
    for part in &a.exam.parts {
        let mut list = vec![];
        for item in &part.items {
            number += 1;
            let item_id = a.exam.id * 100 + number;
            let answer = answers.get(&item_id);
            let kind = item.kind();
            list.push(json!({
                "id": item_id,
                "number": number,
                "name": item.name,
                "description": catalog::markdown(&item.description),
                "kind": kind.name(),
                "language": (kind == Kind::Code).then(|| item.language(part).ok()).flatten(),
                "choices": item.choices.iter().map(|c| json!({"option": c.text(), "why": catalog::markdown(c.why())})).collect::<Vec<_>>(),
                "answer": item.answer,
                "answers": item.answers,
                "expected": item.expected(),
                "solution": item.solution,
                "explanation": catalog::markdown(&item.explanation),
                "model": catalog::markdown(&item.model),
                "rubric": item.rubric,
                "points": item.points(),
                "self_points": item.self_points(),
                "content": answer.map(|x| x.content.clone()).unwrap_or_default(),
                "note": answer.map(|x| x.note.clone()).unwrap_or_default(),
                "state": answer.map_or("graded".to_string(), |x| x.state.clone()),
                "result": answer.map_or(Value::Null, |x| x.result.clone()),
                "earned": answer.and_then(|x| x.earned),
                "marks": answer.map_or(Value::Null, |x| x.marks.clone()),
                "self_score": answer.and_then(|x| x.self_score),
            }));
        }
        items.push(json!({
            "paradigm": paradigm_key(part.paradigm),
            "title": part.title,
            "context": catalog::markdown(&part.context),
            "max": part.items.iter().map(|i| i.points() + i.self_points()).sum::<i64>(),
            "items": list,
        }));
    }
    Ok(json!({
        "attempt": a.id,
        "exam": {"id": a.exam.id, "name": a.exam.name, "based_on": a.exam.based_on, "minutes": a.exam.minutes},
        "started_at": a.started_at,
        "deadline": a.deadline,
        "submitted_at": a.submitted_at,
        "auto": a.auto,
        "graded_at": a.graded_at,
        "outcome": outcome(&scores(&a, &answers)),
        "parts": items,
    }))
}

/// The simulacros to choose from, and the history of submitted attempts.
/// What the UI shows to choose a simulacro.
pub fn card(exam: &Exam) -> Value {
    let parts: Vec<Value> = exam
        .parts
        .iter()
        .map(|p| {
            json!({"paradigm": paradigm_key(p.paradigm), "title": p.title, "items": p.items.len(),
                "max": p.items.iter().map(|i| i.points() + i.self_points()).sum::<i64>(),
                "self_points": p.items.iter().map(Item::self_points).sum::<i64>()})
        })
        .collect();
    json!({
        "id": exam.id,
        "name": exam.name,
        "based_on": exam.based_on,
        "minutes": exam.minutes,
        "description": catalog::markdown(&exam.description),
        "items": exam.items().count(),
        "self_points": exam.items().map(|(_, _, i)| i.self_points()).sum::<i64>(),
        "languages": exam.languages(),
        "parts": parts,
    })
}
pub fn list(db: &Connection, now: i64) -> Result<Value> {
    close_expired(db, now)?;
    let exams: Vec<Value> = exams()?.iter().map(card).collect();
    let ids: Vec<i64> = {
        let mut stmt = db
            .prepare("SELECT id FROM exam_attempts WHERE submitted_at IS NOT NULL ORDER BY submitted_at DESC,id DESC")
            .map_err(error)?;
        let rows = stmt.query_map([], |r| r.get(0)).map_err(error)?;
        rows.collect::<rusqlite::Result<_>>().map_err(error)?
    };
    let mut history = vec![];
    for id in ids {
        let a = attempt(db, id)?;
        let answers = answers(db, id)?;
        let outcome = outcome(&scores(&a, &answers));
        history.push(json!({
            "attempt": id,
            "exam": a.exam.id,
            "name": a.exam.name,
            "based_on": a.exam.based_on,
            "started_at": a.started_at,
            "submitted_at": a.submitted_at,
            "auto": a.auto,
            "graded_at": a.graded_at,
            "outcome": outcome,
        }));
    }
    Ok(json!({"exams": exams, "history": history, "now": now}))
}

#[cfg(test)]
mod tests;
