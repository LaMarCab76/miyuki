// Built-in practice books. Each guide lives in a YAML file under desktop/content so it can be
// edited without touching SQL. The loader writes it into the in-memory starter catalog.
use rusqlite::{params, Connection};
use serde::Deserialize;
use serde_json::json;

use crate::{error, Result};

/// The recuperatorio book opens by default. Its organization keeps the original id so saved
/// progress stays attached.
pub const ORG_ID: i64 = 2;
const WOLLOK: i64 = 2;
const TEXT: i64 = 3;

pub struct Source {
    /// Book and organization id. Chapters use id * 100 + position.
    pub id: i64,
    pub organization: &'static str,
    book: &'static str,
    pub guides: &'static [&'static str],
}
pub const BOOKS: &[Source] = &[
    Source {
        id: ORG_ID,
        organization: "Objetos · recuperatorio",
        book: include_str!("../content/recuperatorio/libro.yml"),
        guides: &[
            include_str!("../content/recuperatorio/01-recu-barbie-teoria.yml"),
            include_str!("../content/recuperatorio/02-recu-barbie-codigo.yml"),
            include_str!("../content/recuperatorio/03-cambio-de-comportamiento.yml"),
            include_str!("../content/recuperatorio/04-herencia-y-super.yml"),
            include_str!("../content/recuperatorio/05-excepciones.yml"),
            include_str!("../content/recuperatorio/06-colecciones.yml"),
            include_str!("../content/recuperatorio/07-composite-y-polimorfismo.yml"),
            include_str!("../content/recuperatorio/08-parciales-integradores.yml"),
        ],
    },
    Source {
        id: 3,
        organization: "Final · todos los paradigmas",
        book: include_str!("../content/final/libro.yml"),
        guides: &[
            include_str!("../content/final/09-final-objetos.yml"),
            include_str!("../content/final/10-final-paradigmas.yml"),
        ],
    },
];

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Book {
    name: String,
    description: String,
    chapters: Vec<Chapter>,
}
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Chapter {
    name: String,
    description: String,
}
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Guide {
    pub id: i64,
    pub chapter: i64,
    pub name: String,
    pub description: String,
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
    pub hint: String,
    /// Shown once the exercise passes: the justification or the design discussion.
    #[serde(default)]
    pub explanation: String,
    /// Code this exercise needs, when it differs from the guide's `context`. A YAML anchor lets
    /// several exercises share it.
    #[serde(default)]
    pub context: Option<String>,
    /// Multiple choice: the options and the correct one, evaluated without Docker.
    #[serde(default)]
    pub choices: Vec<Choice>,
    #[serde(default)]
    pub answer: String,
    /// Wollok: starting code, code given by the statement, tests and a reference solution.
    #[serde(default)]
    pub initial: String,
    #[serde(default)]
    pub extra: String,
    #[serde(default)]
    pub test: String,
    #[serde(default)]
    pub solution: String,
}
/// An option is plain text, or text with `why`: the reasoning that leads to choosing it and
/// why it does not hold. It is shown when a student picks that wrong option.
#[derive(Deserialize)]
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
    pub fn options(&self) -> impl Iterator<Item = &str> {
        self.choices.iter().map(Choice::text)
    }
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

impl Source {
    pub fn guides(&self) -> Result<Vec<Guide>> {
        self.guides
            .iter()
            .map(|g| serde_yaml::from_str(g).map_err(error))
            .collect()
    }
}
/// Every built-in guide, across books.
#[cfg(test)]
pub fn guides() -> Result<Vec<Guide>> {
    let mut all = vec![];
    for source in BOOKS {
        all.extend(source.guides()?);
    }
    Ok(all)
}
pub fn exercise_id(guide: i64, number: usize) -> i64 {
    guide * 100 + number as i64
}

fn execute(db: &Connection, sql: &str, p: &[&dyn rusqlite::ToSql]) -> Result<()> {
    db.execute(sql, p).map(|_| ()).map_err(error)
}
pub fn load(db: &Connection) -> Result<()> {
    let run = |sql: &str, p: &[&dyn rusqlite::ToSql]| execute(db, sql, p);
    run(
        "INSERT INTO languages(id,name,extension,queriable) VALUES(?1,'wollok','wlk',1),(?2,'text','txt',0)",
        params![WOLLOK, TEXT],
    )?;
    for source in BOOKS {
        load_book(db, source)?;
    }
    Ok(())
}
fn load_book(db: &Connection, source: &Source) -> Result<()> {
    let run = |sql: &str, p: &[&dyn rusqlite::ToSql]| execute(db, sql, p);
    let book: Book = serde_yaml::from_str(source.book).map_err(error)?;
    run(
        "INSERT INTO books(id,name,description,locale) VALUES(?,?,?,'es')",
        params![source.id, book.name, book.description],
    )?;
    run(
        "INSERT INTO organizations(id,name,book_id) VALUES(?,?,?)",
        params![source.id, source.organization, source.id],
    )?;
    let topic_of = |chapter: i64| source.id * 100 + chapter;
    for (i, c) in book.chapters.iter().enumerate() {
        let id = topic_of(i as i64 + 1);
        run(
            "INSERT INTO topics(id,name,description,locale) VALUES(?,?,?,'es')",
            params![id, c.name, c.description],
        )?;
        run(
            "INSERT INTO chapters(id,number,book_id,topic_id) VALUES(?,?,?,?)",
            params![id, i + 1, source.id, id],
        )?;
    }
    for g in source.guides()? {
        if g.chapter < 1 || g.chapter as usize > book.chapters.len() {
            return Err(format!("{}: capítulo inexistente", g.name));
        }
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
                format!("miyuki/objetos-{}", g.id)
            ],
        )?;
        run(
            "INSERT INTO lessons(id,number,topic_id,guide_id) VALUES(?,?,?,?)",
            params![g.id, lesson, topic, g.id],
        )?;
        for (i, e) in g.exercises.iter().enumerate() {
            let number = i + 1;
            let id = exercise_id(g.id, number);
            let description =
                with_context(&e.description, e.context.as_deref().unwrap_or(&g.context));
            if e.is_choice() {
                if !e.options().any(|c| c == e.answer) {
                    return Err(format!(
                        "{}: la respuesta no está entre las opciones",
                        e.name
                    ));
                }
                let choices: Vec<_> = e
                    .choices
                    .iter()
                    .map(|c| json!({"value": c.text(), "why": c.why()}))
                    .collect();
                let rule = serde_yaml::to_string(&json!({ "equal": e.answer })).map_err(error)?;
                run(
                    "INSERT INTO exercises(id,number,bibliotheca_id,name,description,hint,corollary,test,choices,editor,guide_id,language_id,locale)
                     VALUES(?,?,?,?,?,?,?,?,?,3,?,?,'es')",
                    params![id, number, id, e.name, description, e.hint, e.explanation, rule,
                        serde_json::to_string(&choices).map_err(error)?, g.id, TEXT],
                )?;
            } else {
                if e.test.trim().is_empty() || e.solution.trim().is_empty() {
                    return Err(format!("{}: faltan pruebas o solución", e.name));
                }
                let corollary = format!(
                    "{}\n\n#### Una solución posible\n\n```wollok\n{}```\n",
                    e.explanation.trim_end(),
                    e.solution
                );
                run(
                    "INSERT INTO exercises(id,number,bibliotheca_id,name,description,hint,corollary,default_content,extra,extra_visible,test,teacher_info,editor,layout,guide_id,language_id,locale)
                     VALUES(?,?,?,?,?,?,?,?,?,?,?,?,0,0,?,?,'es')",
                    params![id, number, id, e.name, description, e.hint, corollary, e.initial,
                        e.extra, !e.extra.trim().is_empty(), e.test, e.solution, g.id, WOLLOK],
                )?;
            }
        }
    }
    Ok(())
}
