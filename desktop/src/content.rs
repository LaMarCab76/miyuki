// Built-in practice books. Each guide lives in a YAML file under desktop/content so it can be
// edited without touching SQL. The loader validates every book and writes it into the in-memory
// starter catalog. build.rs lists the files (see content/README.md for the format).
use regex::Regex;
use rusqlite::{params, Connection};
use serde::{Deserialize, Serialize};
use serde_json::json;
use std::collections::{HashMap, HashSet};
use std::sync::LazyLock;

use crate::{error, Result};

pub(crate) struct Source {
    pub dir: &'static str,
    pub book: &'static str,
    /// File name and text of each guide, sorted by file name.
    pub guides: &'static [(&'static str, &'static str)],
}
include!(concat!(env!("OUT_DIR"), "/books.rs"));

const HASKELL: i64 = 1;
const WOLLOK: i64 = 2;
const TEXT: i64 = 3;
const PROLOG: i64 = 4;

/// Guides of the retired «Final de Paradigmas» bank. While they exist they live in a temporary
/// chapter; once they are gone, every one of their exercises must have a destination (`legacy`).
const RETIRED_GUIDES: &[(i64, usize)] = &[(41, 11), (42, 12)];
/// The book whose exercises were retired: `legacy` only makes sense inside it.
const LEGACY_BOOK: i64 = 3;
fn retired_of(guide: i64, count: usize) -> impl Iterator<Item = i64> {
    (1..=count).map(move |n| exercise_id(guide, n))
}
fn retired_exercises() -> impl Iterator<Item = i64> {
    RETIRED_GUIDES
        .iter()
        .flat_map(|&(guide, count)| retired_of(guide, count))
}
/// While the old bank is still in the book its exercises can still change, so their progress is
/// copied to the new topics only once the bank is retired (end of phase 3 of the plan).
pub fn retired_bank_loaded() -> bool {
    books().is_ok_and(|books| {
        books
            .iter()
            .flat_map(|b| &b.guides)
            .any(|g| RETIRED_GUIDES.iter().any(|&(id, _)| id == g.id))
    })
}
/// Slug of every built-in guide. It tells built-in exercises apart from external catalogs.
pub const SLUG_PREFIX: &str = "miyuki-desktop/guia-";
/// Topics with too few real final questions: their Final is «estilo final», without a source.
const STYLE_FINAL: &[i64] = &[64, 74, 78];

#[derive(Deserialize, Serialize, Clone, Copy, PartialEq, Eq, Debug)]
#[serde(rename_all = "lowercase")]
pub enum Paradigm {
    Funcional,
    Logico,
    Objetos,
    Entre,
}
#[derive(Deserialize, Serialize, Clone, Copy, PartialEq, Eq, Debug)]
#[serde(rename_all = "lowercase")]
pub enum Level {
    Facil,
    Parcial,
    Final,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Book {
    /// Book and organization id. Chapters use id * 100 + position.
    pub id: i64,
    pub organization: String,
    pub name: String,
    pub description: String,
    pub chapters: Vec<Chapter>,
}
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Chapter {
    pub name: String,
    pub description: String,
    #[serde(default)]
    pub paradigm: Option<Paradigm>,
}
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Guide {
    pub id: i64,
    pub chapter: i64,
    pub name: String,
    pub description: String,
    /// A guide with a paradigm is a topic: a reading plus one Fácil, one Parcial and one Final.
    #[serde(default)]
    pub paradigm: Option<Paradigm>,
    #[serde(default)]
    pub modules: String,
    #[serde(default)]
    pub frequency: String,
    #[serde(default)]
    pub frequency_note: String,
    /// Markdown reading. It becomes exercise 1 and the exercises below are numbered from 2.
    #[serde(default)]
    pub theory: String,
    /// Markdown with the code every exercise of the guide needs. It is shown inside each
    /// exercise, so the student never has to go back to the guide to read it.
    #[serde(default)]
    pub context: String,
    pub exercises: Vec<Exercise>,
}
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Exercise {
    pub name: String,
    pub description: String,
    #[serde(default)]
    pub level: Option<Level>,
    /// The final this exercise comes from, e.g. «Final 03/08/2024 · C1c».
    #[serde(default)]
    pub source: String,
    /// Ids of retired exercises whose saved progress is copied here.
    #[serde(default)]
    pub legacy: Vec<i64>,
    #[serde(default)]
    pub hint: String,
    /// Shown once the exercise passes: the justification or the design discussion.
    #[serde(default)]
    pub explanation: String,
    /// Code this exercise needs, when it differs from the guide's `context`. A YAML anchor lets
    /// several exercises share it.
    #[serde(default)]
    pub context: Option<String>,
    /// Multiple choice: the options and the correct one (`answer`) or, for multiple selection,
    /// every correct one (`answers`). Evaluated without Docker.
    #[serde(default)]
    pub choices: Vec<Choice>,
    #[serde(default)]
    pub answer: String,
    #[serde(default)]
    pub answers: Vec<String>,
    /// Code: language (by default the guide's paradigm), starting code, code given by the
    /// statement, tests, a reference solution and Mulang expectations.
    #[serde(default)]
    pub language: Option<String>,
    #[serde(default)]
    pub initial: String,
    #[serde(default)]
    pub extra: String,
    #[serde(default)]
    pub test: String,
    #[serde(default)]
    pub solution: String,
    #[serde(default)]
    pub expectations: Vec<Expectation>,
}
#[derive(Deserialize, Serialize)]
#[serde(deny_unknown_fields)]
pub struct Expectation {
    pub binding: String,
    pub inspection: String,
}
/// An option is plain text, or text with `why`: the reasoning that leads to choosing it and
/// why it does not hold (or, for a correct option of a multiple selection, why it must be marked).
#[derive(Deserialize, Serialize, Clone)]
#[serde(untagged, deny_unknown_fields)]
pub enum Choice {
    Plain(String),
    Explained { option: String, why: String },
}
impl Choice {
    pub fn text(&self) -> &str {
        match self {
            Choice::Plain(text) | Choice::Explained { option: text, .. } => text,
        }
    }
    pub fn why(&self) -> &str {
        match self {
            Choice::Plain(_) => "",
            Choice::Explained { why, .. } => why,
        }
    }
}
impl Exercise {
    pub fn is_choice(&self) -> bool {
        !self.choices.is_empty()
    }
    pub fn is_multiple(&self) -> bool {
        !self.answers.is_empty()
    }
    pub fn options(&self) -> impl Iterator<Item = &str> {
        self.choices.iter().map(Choice::text)
    }
    /// The answer the evaluator expects: the option, or the ascending positions of every correct
    /// option joined by «:», as the desktop sends a multiple selection.
    pub fn expected(&self) -> String {
        if !self.is_multiple() {
            return self.answer.clone();
        }
        let mut positions: Vec<usize> = self
            .options()
            .enumerate()
            .filter(|(_, o)| self.answers.iter().any(|a| a == o))
            .map(|(i, _)| i)
            .collect();
        positions.sort_unstable();
        positions
            .iter()
            .map(usize::to_string)
            .collect::<Vec<_>>()
            .join(":")
    }
    /// Language of a code exercise.
    pub fn code_language(&self, guide: &Guide) -> Result<&'static str> {
        match self.language.as_deref() {
            Some("haskell") => Ok("haskell"),
            Some("prolog") => Ok("prolog"),
            Some("wollok") => Ok("wollok"),
            Some(other) => Err(format!("{}: lenguaje desconocido «{other}»", self.name)),
            None => match guide.paradigm {
                Some(Paradigm::Funcional) => Ok("haskell"),
                Some(Paradigm::Logico) => Ok("prolog"),
                Some(Paradigm::Objetos) | None => Ok("wollok"),
                Some(Paradigm::Entre) => Err(format!(
                    "{}: en «Entre paradigmas» el código necesita language",
                    self.name
                )),
            },
        }
    }
}
impl Guide {
    fn has_theory(&self) -> bool {
        !self.theory.trim().is_empty()
    }
    /// Id of each exercise of `exercises`, after the reading when there is one.
    pub fn numbered(&self) -> impl Iterator<Item = (i64, &Exercise)> {
        let first = if self.has_theory() { 2 } else { 1 };
        self.exercises
            .iter()
            .enumerate()
            .map(move |(i, e)| (exercise_id(self.id, first + i), e))
    }
    /// Every exercise id of the guide, the reading included.
    pub fn ids(&self) -> Vec<i64> {
        let reading = self.has_theory().then(|| exercise_id(self.id, 1));
        reading
            .into_iter()
            .chain(self.numbered().map(|(id, _)| id))
            .collect()
    }
}
pub fn exercise_id(guide: i64, number: usize) -> i64 {
    guide * 100 + number as i64
}
fn with_context(description: &str, context: &str) -> String {
    if context.trim().is_empty() {
        description.into()
    } else {
        format!(
            "{}\n\n#### Código del enunciado\n\n{}",
            description.trim_end(),
            context
        )
    }
}

pub struct Loaded {
    pub book: Book,
    pub guides: Vec<Guide>,
}
static BOOKS: LazyLock<std::result::Result<Vec<Loaded>, String>> = LazyLock::new(parse);
/// Every built-in book, parsed and validated once.
pub fn books() -> Result<&'static [Loaded]> {
    BOOKS.as_ref().map(Vec::as_slice).map_err(Clone::clone)
}
/// The book that opens when nothing was opened before: the first one.
pub fn default_org() -> Result<i64> {
    books()?
        .first()
        .map(|b| b.book.id)
        .ok_or_else(|| "No hay libros incluidos.".into())
}
/// Every built-in guide, across books.
#[cfg(test)]
pub fn guides() -> Result<Vec<&'static Guide>> {
    Ok(books()?.iter().flat_map(|b| &b.guides).collect())
}

fn parse() -> Result<Vec<Loaded>> {
    let mut books = vec![];
    for source in SOURCES {
        let at = |file: &str, e: String| format!("{}/{file}: {e}", source.dir);
        reserved(source.book).map_err(|e| at("libro.yml", e))?;
        let book: Book =
            serde_yaml::from_str(source.book).map_err(|e| at("libro.yml", e.to_string()))?;
        let mut guides = vec![];
        for (file, text) in source.guides {
            reserved(text).map_err(|e| at(file, e))?;
            guides.push(serde_yaml::from_str(text).map_err(|e| at(file, e.to_string()))?);
        }
        books.push(Loaded { book, guides });
    }
    validate(&books)?;
    Ok(books)
}

/// Finals reserved for the simulacros: no practice material may cite or reuse them.
static RESERVED: LazyLock<Vec<(Regex, String)>> = LazyLock::new(|| {
    const MONTHS: [&str; 12] = [
        "enero",
        "febrero",
        "marzo",
        "abril",
        "mayo",
        "junio",
        "julio",
        "agosto",
        "septiembre",
        "octubre",
        "noviembre",
        "diciembre",
    ];
    let mut patterns = vec![
        (
            r"podr[ií]anAyudar".to_string(),
            "la consigna podrianAyudar (22/02/2025 C)".to_string(),
        ),
        (
            r"(?i)(?:^|\D)22\s*/\s*0?2\s*/\s*(?:2025|25)\s*(?:[·,\-–—]\s*)?(?:parte\s+)?c(?:\d|\b)"
                .to_string(),
            "la parte C del 22/02/2025 (podrianAyudar)".to_string(),
        ),
    ];
    for (d, m, y) in [
        (16, 12, 2023),
        (17, 2, 2024),
        (14, 12, 2019),
        (10, 2, 2018),
        (23, 2, 2019),
    ] {
        let label = format!("el final del {d:02}/{m:02}/{y}");
        let yy = y % 100;
        let month = MONTHS[m - 1];
        let abbr = if m == 9 { "sept?" } else { &month[..3] };
        // The same separator twice; spaces only around «/», so «23 - 2 - 19» in code is not a date.
        for sep in ["/", ".", "-", "_", "–", "—"] {
            let s = if sep == "/" {
                r"\s*/\s*".to_string()
            } else {
                regex::escape(sep)
            };
            patterns.push((
                format!(r"(?:^|\D)0?{d}{s}0?{m}{s}(?:{y}|{yy})(?:\D|$)"),
                label.clone(),
            ));
            patterns.push((
                format!(r"(?:^|\D){y}{s}0?{m}{s}0?{d}(?:\D|$)"),
                label.clone(),
            ));
        }
        patterns.push((format!(r"(?:^|\D){y}{m:02}{d:02}(?:\D|$)"), label.clone()));
        patterns.push((format!(r"(?:^|\D){d:02}{m:02}{y}(?:\D|$)"), label.clone()));
        patterns.push((
            format!(
                r"(?i)(?:^|\D)0?{d}\s+(?:de\s+)?(?:{month}|{abbr}\.?)(?:\s+(?:de|del)|,)?\s+(?:{y}|'?{yy})(?:\D|$)"
            ),
            label.clone(),
        ));
    }
    patterns
        .into_iter()
        .map(|(p, label)| (Regex::new(&p).unwrap(), label))
        .collect()
});
fn reserved(text: &str) -> Result<()> {
    match RESERVED.iter().find(|(r, _)| r.is_match(text)) {
        Some((_, what)) => Err(format!(
            "cita {what}, que está reservado para los simulacros"
        )),
        None => Ok(()),
    }
}

fn validate(books: &[Loaded]) -> Result<()> {
    let mut book_ids = HashSet::new();
    let mut guide_ids = HashSet::new();
    let mut legacy = HashMap::new();
    for loaded in books {
        let book = &loaded.book;
        // Book and organization 1 belong to the starter guide of starter.sql.
        if book.id < 2 || !book_ids.insert(book.id) {
            return Err(format!("{}: id de libro repetido o reservado", book.name));
        }
        for g in &loaded.guides {
            let at = |m: String| format!("Guía {} «{}»: {m}", g.id, g.name);
            // Guide 1 belongs to starter.sql, and exercise ids are guide * 100 + number.
            if !(2..=999).contains(&g.id) || !guide_ids.insert(g.id) {
                return Err(at("id repetido o fuera de rango (2 a 999)".into()));
            }
            let Some(chapter) = usize::try_from(g.chapter)
                .ok()
                .and_then(|c| c.checked_sub(1))
                .and_then(|c| book.chapters.get(c))
            else {
                return Err(at("capítulo inexistente".into()));
            };
            if g.ids().len() > 99 {
                return Err(at("más de 99 ejercicios".into()));
            }
            if let Some(paradigm) = g.paradigm {
                let levels: Vec<_> = g.exercises.iter().map(|e| e.level).collect();
                if !g.has_theory()
                    || levels != [Some(Level::Facil), Some(Level::Parcial), Some(Level::Final)]
                {
                    return Err(at(
                        "un tema lleva theory y tres ejercicios: facil, parcial y final, en ese orden"
                            .into(),
                    ));
                }
                if chapter.paradigm.is_some_and(|p| p != paradigm) {
                    return Err(at("su paradigma no es el de su capítulo".into()));
                }
            } else if chapter.paradigm.is_some() {
                // Only the old bank lives outside the topic rules, in a chapter without paradigm.
                return Err(at(
                    "en un capítulo de paradigma la guía lleva paradigm".into()
                ));
            }
            for (id, e) in g.numbered() {
                exercise(g, id, e).map_err(at)?;
                for &old in &e.legacy {
                    if book.id != LEGACY_BOOK || !retired_exercises().any(|r| r == old) {
                        return Err(at(format!(
                            "{}: legacy {old} no es un ejercicio retirado de este libro",
                            e.name
                        )));
                    }
                    if let Some(other) = legacy.insert(old, id) {
                        return Err(at(format!("legacy {old} ya tiene destino en {other}")));
                    }
                }
            }
        }
    }
    // Each retired guide, once gone, leaves every one of its exercises a destination.
    for &(guide, count) in RETIRED_GUIDES {
        if guide_ids.contains(&guide) {
            continue;
        }
        if let Some(missing) = retired_of(guide, count).find(|id| !legacy.contains_key(id)) {
            return Err(format!(
                "El ejercicio retirado {missing} no tiene destino: falta en algún legacy."
            ));
        }
    }
    Ok(())
}
fn exercise(g: &Guide, id: i64, e: &Exercise) -> Result<()> {
    let fail = |m: &str| Err(format!("{} ({id}): {m}", e.name));
    if e.level == Some(Level::Final) && e.source.trim().is_empty() && !STYLE_FINAL.contains(&g.id) {
        return fail("todo Final necesita source (el final del que sale)");
    }
    if e.is_choice() {
        let has_code = [&e.initial, &e.extra, &e.test, &e.solution]
            .iter()
            .any(|s| !s.trim().is_empty());
        if e.language.is_some() || has_code || !e.expectations.is_empty() {
            return fail("una pregunta de opción no lleva language, código ni expectations");
        }
        let mut seen = HashSet::new();
        if !e.options().all(|o| seen.insert(o)) {
            return fail("hay opciones repetidas");
        }
        match (e.answer.is_empty(), e.answers.is_empty()) {
            (false, true) if seen.contains(e.answer.as_str()) => Ok(()),
            (false, true) => fail("la respuesta no está entre las opciones"),
            (true, false) => {
                let mut marked = HashSet::new();
                if e.answers
                    .iter()
                    .all(|a| seen.contains(a.as_str()) && marked.insert(a))
                {
                    Ok(())
                } else {
                    fail("cada respuesta tiene que ser una opción distinta")
                }
            }
            _ => fail("usá answer (opción simple) o answers (multiselección), no los dos"),
        }
    } else {
        if !e.answer.is_empty() || !e.answers.is_empty() {
            return fail("answer y answers son solo para preguntas de opción");
        }
        if e.test.trim().is_empty() || e.solution.trim().is_empty() {
            return fail("faltan pruebas o solución");
        }
        if e.expectations
            .iter()
            .any(|x| x.inspection.starts_with("Except:"))
        {
            return fail("Except: no hace falta: las inspecciones automáticas no cuentan");
        }
        let shaped = match e.code_language(g)? {
            "haskell" => e.test.contains("it \"") && e.test.contains("describe"),
            "prolog" => e.test.contains("test("),
            _ => e.test.contains("test \""),
        };
        if shaped {
            Ok(())
        } else {
            fail("las pruebas no tienen el formato de su lenguaje (ver content/README.md)")
        }
    }
}

/// What the Mumuki schema has no column for: it is attached to the built-in book in Rust.
pub struct GuideMeta {
    pub paradigm: Option<Paradigm>,
    pub modules: &'static str,
    pub frequency: &'static str,
    pub frequency_note: &'static str,
}
pub struct ExerciseMeta {
    pub level: Option<Level>,
    pub source: &'static str,
}
#[derive(Default)]
pub struct Meta {
    pub chapters: HashMap<i64, Paradigm>,
    pub guides: HashMap<i64, GuideMeta>,
    pub exercises: HashMap<i64, ExerciseMeta>,
    /// Retired exercise → its destination, by book.
    pub moves: HashMap<i64, Vec<(i64, i64)>>,
}
static META: LazyLock<Meta> = LazyLock::new(|| {
    let mut meta = Meta::default();
    for loaded in books().unwrap_or_default() {
        let book = &loaded.book;
        for (i, c) in book.chapters.iter().enumerate() {
            if let Some(p) = c.paradigm {
                meta.chapters.insert(book.id * 100 + i as i64 + 1, p);
            }
        }
        for g in &loaded.guides {
            meta.guides.insert(
                g.id,
                GuideMeta {
                    paradigm: g.paradigm,
                    modules: &g.modules,
                    frequency: &g.frequency,
                    frequency_note: &g.frequency_note,
                },
            );
            for (id, e) in g.numbered() {
                meta.exercises.insert(
                    id,
                    ExerciseMeta {
                        level: e.level,
                        source: &e.source,
                    },
                );
                let moves = meta.moves.entry(book.id).or_default();
                moves.extend(e.legacy.iter().map(|&old| (old, id)));
            }
        }
    }
    meta
});
pub fn meta() -> &'static Meta {
    &META
}

fn execute(db: &Connection, sql: &str, p: &[&dyn rusqlite::ToSql]) -> Result<()> {
    db.execute(sql, p).map(|_| ()).map_err(error)
}
pub fn load(db: &Connection) -> Result<()> {
    // Haskell (1) also comes from starter.sql, without its comment syntax.
    execute(
        db,
        "INSERT OR REPLACE INTO languages(id,name,extension,queriable,comment_type)
         VALUES(?1,'haskell','hs',1,'haskell'),(?2,'wollok','wlk',1,'cpp'),(?3,'text','txt',0,'cpp'),(?4,'prolog','pl',1,'cpp')",
        params![HASKELL, WOLLOK, TEXT, PROLOG],
    )?;
    for loaded in books()? {
        load_book(db, loaded)?;
    }
    Ok(())
}
fn load_book(db: &Connection, loaded: &Loaded) -> Result<()> {
    let run = |sql: &str, p: &[&dyn rusqlite::ToSql]| execute(db, sql, p);
    let book = &loaded.book;
    run(
        "INSERT INTO books(id,name,description,locale) VALUES(?,?,?,'es')",
        params![book.id, book.name, book.description],
    )?;
    run(
        "INSERT INTO organizations(id,name,book_id) VALUES(?,?,?)",
        params![book.id, book.organization, book.id],
    )?;
    let topic_of = |chapter: i64| book.id * 100 + chapter;
    for (i, c) in book.chapters.iter().enumerate() {
        let id = topic_of(i as i64 + 1);
        run(
            "INSERT INTO topics(id,name,description,locale) VALUES(?,?,?,'es')",
            params![id, c.name, c.description],
        )?;
        run(
            "INSERT INTO chapters(id,number,book_id,topic_id) VALUES(?,?,?,?)",
            params![id, i + 1, book.id, id],
        )?;
    }
    for g in &loaded.guides {
        let topic = topic_of(g.chapter);
        let lesson: i64 = db
            .query_row(
                "SELECT count(*)+1 FROM lessons WHERE topic_id=?",
                [topic],
                |r| r.get(0),
            )
            .map_err(error)?;
        run(
            "INSERT INTO guides(id,name,description,slug,locale) VALUES(?,?,?,?,'es')",
            params![
                g.id,
                g.name,
                with_context(&g.description, &g.context),
                format!("{SLUG_PREFIX}{}", g.id)
            ],
        )?;
        run(
            "INSERT INTO lessons(id,number,topic_id,guide_id) VALUES(?,?,?,?)",
            params![g.id, lesson, topic, g.id],
        )?;
        if g.has_theory() {
            let id = exercise_id(g.id, 1);
            run(
                "INSERT INTO exercises(id,number,bibliotheca_id,name,description,type,guide_id,language_id,locale)
                 VALUES(?,1,?,'Teoría',?,'Reading',?,?,'es')",
                params![id, id, g.theory, g.id, TEXT],
            )?;
        }
        for (id, e) in g.numbered() {
            let number = id - g.id * 100;
            let description =
                with_context(&e.description, e.context.as_deref().unwrap_or(&g.context));
            if e.is_choice() {
                let choices: Vec<_> = e
                    .choices
                    .iter()
                    .map(|c| json!({"value": c.text(), "why": c.why()}))
                    .collect();
                let rule =
                    serde_yaml::to_string(&json!({ "equal": e.expected() })).map_err(error)?;
                let editor = if e.is_multiple() { 4 } else { 3 };
                run(
                    "INSERT INTO exercises(id,number,bibliotheca_id,name,description,hint,corollary,test,choices,editor,guide_id,language_id,locale)
                     VALUES(?,?,?,?,?,?,?,?,?,?,?,?,'es')",
                    params![id, number, id, e.name, description, e.hint, e.explanation, rule,
                        serde_json::to_string(&choices).map_err(error)?, editor, g.id, TEXT],
                )?;
            } else {
                let language = e.code_language(g)?;
                let corollary = format!(
                    "{}\n\n#### Una solución posible\n\n```{language}\n{}\n```\n",
                    e.explanation.trim_end(),
                    e.solution.trim_end()
                );
                let language_id = match language {
                    "haskell" => HASKELL,
                    "prolog" => PROLOG,
                    _ => WOLLOK,
                };
                let expectations = if e.expectations.is_empty() {
                    None
                } else {
                    Some(serde_json::to_string(&e.expectations).map_err(error)?)
                };
                run(
                    "INSERT INTO exercises(id,number,bibliotheca_id,name,description,hint,corollary,default_content,extra,extra_visible,test,expectations,teacher_info,editor,layout,guide_id,language_id,locale)
                     VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,0,0,?,?,'es')",
                    params![id, number, id, e.name, description, e.hint, corollary, e.initial,
                        e.extra, !e.extra.trim().is_empty(), e.test, expectations, e.solution, g.id, language_id],
                )?;
            }
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    const BOOK: &str = "id: 3\norganization: o\nname: n\ndescription: d\nchapters:\n  - { name: F, description: d, paradigm: funcional }\n  - { name: B, description: d }\n";
    /// The old bank is still there, so retired exercises need no destination yet.
    const BANK: &str = "id: 41\nchapter: 2\nname: Banco\ndescription: d\nexercises: []\n";
    const BANK_42: &str = "id: 42\nchapter: 2\nname: Banco\ndescription: d\nexercises: []\n";
    fn check(guides: &[&str]) -> Result<()> {
        check_alone(&[guides, &[BANK, BANK_42]].concat())
    }
    fn check_alone(guides: &[&str]) -> Result<()> {
        let book = serde_yaml::from_str(BOOK).unwrap();
        let guides = guides
            .iter()
            .map(|g| serde_yaml::from_str(g).map_err(|e| e.to_string()))
            .collect::<Result<Vec<_>>>()?;
        validate(&[Loaded { book, guides }])
    }
    /// A valid topic: theory, then Fácil, Parcial and Final.
    fn topic(id: i64, extra: &str) -> String {
        format!(
            r##"id: {id}
chapter: 1
paradigm: funcional
name: Tema
description: d
theory: "Idea"
exercises:
  - name: Fácil
    level: facil
    description: d
    choices: ["a", {{ option: "b", why: "w" }}]
    answer: "a"
  - name: Parcial
    level: parcial
    description: d
    test: "describe \"x\" $ do\n  it \"y\" $ f `shouldBe` 1"
    solution: "f = 1"
  - name: Final
    level: final
    source: "Final 03/08/2024 · A2a"
    description: d
    choices: [{{ option: "a", why: "w" }}, {{ option: "b", why: "w" }}]
    answers: ["a"]
{extra}"##
        )
    }
    #[test]
    fn a_topic_is_reading_easy_partial_final() {
        check(&[&topic(57, "")]).unwrap();
        let g: Guide = serde_yaml::from_str(&topic(57, "")).unwrap();
        assert_eq!(g.ids(), [5701, 5702, 5703, 5704]);
        assert_eq!(g.exercises[2].expected(), "0");
        // Without theory the exercises are numbered from 1, as in the older books.
        let swapped = topic(57, "").replace("level: facil", "level: parcial");
        assert!(check(&[&swapped])
            .unwrap_err()
            .contains("facil, parcial y final"));
        let no_theory = topic(57, "").replace("theory: \"Idea\"\n", "");
        assert!(check(&[&no_theory]).is_err());
        let wrong_chapter = topic(57, "").replace("paradigm: funcional", "paradigm: logico");
        assert!(check(&[&wrong_chapter]).unwrap_err().contains("capítulo"));
    }
    #[test]
    fn exercises_follow_the_rules() {
        let cases = [
            ("    source: \"Final 03/08/2024 · A2a\"\n", "", "source"),
            (
                "answers: [\"a\"]",
                "answers: [\"a\", \"a\"]",
                "opción distinta",
            ),
            ("answers: [\"a\"]", "answers: [\"z\"]", "opción distinta"),
            (
                "answers: [\"a\"]",
                "answers: [\"a\"]\n    answer: \"a\"",
                "no los dos",
            ),
            ("choices: [\"a\", {", "choices: [\"b\", {", "repetidas"),
            ("it \\\"y\\\"", "test \\\"y\\\"", "formato"),
            (
                "solution: \"f = 1\"",
                "solution: \"f = 1\"\n    answer: \"a\"",
                "solo para preguntas",
            ),
            (
                "    answer: \"a\"\n  - name: Parcial",
                "    answer: \"a\"\n    language: haskell\n  - name: Parcial",
                "no lleva language",
            ),
            (
                "solution: \"f = 1\"",
                "solution: \"f = 1\"\n    language: cobol",
                "desconocido",
            ),
        ];
        for (from, to, error) in cases {
            let yaml = topic(57, "").replacen(from, to, 1);
            assert_ne!(yaml, topic(57, ""), "{from}");
            let got = check(&[&yaml]).unwrap_err();
            assert!(got.contains(error), "{from} → {got}");
        }
        // «Estilo final» topics may omit the source.
        let style = topic(64, "").replacen("    source: \"Final 03/08/2024 · A2a\"\n", "", 1);
        check(&[&style]).unwrap();
    }
    #[test]
    fn guides_fit_their_chapter_and_grade_only_what_they_declare() {
        // A guide in a paradigm chapter is a topic.
        let loose = "id: 58\nchapter: 1\nname: Suelta\ndescription: d\nexercises: []\n";
        assert!(check(&[loose]).unwrap_err().contains("lleva paradigm"));
        let except = topic(57, "").replacen(
            "solution: \"f = 1\"",
            "solution: \"f = 1\"\n    expectations: [{ binding: f, inspection: \"Except:HasTooShortIdentifiers\" }]",
            1,
        );
        assert!(check(&[&except]).unwrap_err().contains("Except:"));
    }
    #[test]
    fn guide_ids_and_legacy_are_unique() {
        assert!(check(&[&topic(57, ""), &topic(57, "")])
            .unwrap_err()
            .contains("repetido"));
        assert!(
            check(&[&topic(1, "")]).is_err(),
            "la guía 1 es de starter.sql"
        );
        let legacy = |id: i64, old: i64| {
            topic(id, "").replacen(
                "level: final",
                &format!("level: final\n    legacy: [{old}]"),
                1,
            )
        };
        check(&[&legacy(57, 4101)]).unwrap();
        assert!(check(&[&legacy(57, 4101), &legacy(58, 4101)])
            .unwrap_err()
            .contains("ya tiene destino"));
        assert!(check(&[&legacy(57, 9999)])
            .unwrap_err()
            .contains("no es un ejercicio retirado"));
        // Without the old bank, every retired exercise needs a destination.
        assert!(check_alone(&[&legacy(57, 4101)])
            .unwrap_err()
            .contains("4102"));
        // Each retired guide on its own: with 42 still there, only 41 needs every destination.
        let error = check_alone(&[&legacy(57, 4101), BANK_42]).unwrap_err();
        assert!(error.contains("4102"), "{error}");
        let error = check_alone(&[&legacy(57, 4201), BANK]).unwrap_err();
        assert!(error.contains("4202"), "{error}");
    }
    /// For content authors: validates one guide file against its book's `libro.yml`, read from
    /// disk at run time, so it needs no rebuild after editing the YAML. While the old bank is
    /// still in the book, it stands in for it so that `legacy` needs no complete set yet.
    #[test]
    #[ignore = "MIYUKI_CHECK_GUIDE=<ruta de la guía> valida un archivo de contenido"]
    fn check_guide_file() {
        let path = std::path::PathBuf::from(std::env::var("MIYUKI_CHECK_GUIDE").unwrap());
        let text = std::fs::read_to_string(&path).unwrap();
        let book_text = std::fs::read_to_string(path.with_file_name("libro.yml")).unwrap();
        reserved(&text).unwrap();
        let mut book: Book = serde_yaml::from_str(&book_text).unwrap();
        let mut guides = vec![serde_yaml::from_str::<Guide>(&text).unwrap()];
        // One file alone cannot place every retired exercise: stand-in bank guides, in a chapter
        // without paradigm, leave that whole-book check to the content tests.
        book.chapters
            .push(serde_yaml::from_str("name: Banco\ndescription: d\n").unwrap());
        let chapter = book.chapters.len();
        for (id, _) in RETIRED_GUIDES {
            let bank = format!(
                "id: {id}\nchapter: {chapter}\nname: Banco\ndescription: d\nexercises: []\n"
            );
            guides.push(serde_yaml::from_str(&bank).unwrap());
        }
        validate(&[Loaded { book, guides }]).unwrap();
        println!("OK {}", path.display());
    }
    #[test]
    fn reserved_finals_are_rejected_in_any_spelling() {
        for text in [
            "Final 16/12/2023",
            "final del 17-02-24",
            "14.12.2019",
            "Final 10/2/18",
            "el 23 de febrero de 2019",
            "final_2024_02_17.pdf",
            "podrianAyudar problema",
            "Final 2024-2-17 · A2",
            "Final 20240217",
            "16 de diciembre 2023",
            "16 dic 2023",
            "17 de febrero, 2024",
            "16–12–2023",
            "10 feb. 2018",
            "Final 22/02/2025 · C1",
            "22/02/2025, parte C",
        ] {
            assert!(reserved(text).is_err(), "{text}");
        }
        for text in [
            "Final 24/02/2024",
            "03/08/2024",
            "116/12/2023",
            "16/12/20234",
            "podrían ayudar",
            "x = 23 - 2 - 19",
            "f x = 10 - 2 - 18",
            "16 . 12 . 23",
            "Final 22/02/2025 · A1a",
            "Final 22/02/2025 · B1",
        ] {
            assert!(reserved(text).is_ok(), "{text}");
        }
    }
}
