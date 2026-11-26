// Built-in practice book. Each guide lives in a YAML file under desktop/content so it can be
// edited without touching SQL. The loader writes it into the in-memory starter catalog.
use rusqlite::{params, Connection};
use serde::Deserialize;
use serde_json::json;

use crate::{error, Result};

pub const BOOK_ID: i64 = 2;
pub const ORG_ID: i64 = 2;
const WOLLOK: i64 = 2;
const TEXT: i64 = 3;

const BOOK: &str = include_str!("../content/libro.yml");
pub const GUIDES: &[&str] = &[
    include_str!("../content/01-recu-barbie-teoria.yml"),
    include_str!("../content/02-recu-barbie-codigo.yml"),
    include_str!("../content/03-cambio-de-comportamiento.yml"),
    include_str!("../content/04-herencia-y-super.yml"),
    include_str!("../content/05-excepciones.yml"),
    include_str!("../content/06-colecciones.yml"),
    include_str!("../content/07-composite-y-polimorfismo.yml"),
    include_str!("../content/08-parciales-integradores.yml"),
    include_str!("../content/09-final-objetos.yml"),
    include_str!("../content/10-final-paradigmas.yml"),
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
    /// Multiple choice: the options and the correct one, evaluated without Docker.
    #[serde(default)]
    pub choices: Vec<String>,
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
impl Exercise {
    pub fn is_choice(&self) -> bool {
        !self.choices.is_empty()
    }
}

pub fn guides() -> Result<Vec<Guide>> {
    GUIDES
        .iter()
        .map(|g| serde_yaml::from_str(g).map_err(error))
        .collect()
}
pub fn exercise_id(guide: i64, number: usize) -> i64 {
    guide * 100 + number as i64
}

pub fn load(db: &Connection) -> Result<()> {
    let book: Book = serde_yaml::from_str(BOOK).map_err(error)?;
    let run = |sql: &str, p: &[&dyn rusqlite::ToSql]| db.execute(sql, p).map(|_| ()).map_err(error);
    run(
        "INSERT INTO languages(id,name,extension,queriable) VALUES(?1,'wollok','wlk',1),(?2,'text','txt',0)",
        params![WOLLOK, TEXT],
    )?;
    run(
        "INSERT INTO books(id,name,description,locale) VALUES(?,?,?,'es')",
        params![BOOK_ID, book.name, book.description],
    )?;
    run(
        "INSERT INTO organizations(id,name,book_id) VALUES(?,'Objetos · recuperatorio y final',?)",
        params![ORG_ID, BOOK_ID],
    )?;
    for (i, c) in book.chapters.iter().enumerate() {
        let id = 100 + i as i64;
        run(
            "INSERT INTO topics(id,name,description,locale) VALUES(?,?,?,'es')",
            params![id, c.name, c.description],
        )?;
        run(
            "INSERT INTO chapters(id,number,book_id,topic_id) VALUES(?,?,?,?)",
            params![id, i + 1, BOOK_ID, id],
        )?;
    }
    for g in guides()? {
        if g.chapter < 1 || g.chapter as usize > book.chapters.len() {
            return Err(format!("{}: capítulo inexistente", g.name));
        }
        let topic = 99 + g.chapter;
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
                g.description,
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
            if e.is_choice() {
                if !e.choices.contains(&e.answer) {
                    return Err(format!(
                        "{}: la respuesta no está entre las opciones",
                        e.name
                    ));
                }
                let choices: Vec<_> = e.choices.iter().map(|c| json!({"value": c})).collect();
                let rule = serde_yaml::to_string(&json!({ "equal": e.answer })).map_err(error)?;
                run(
                    "INSERT INTO exercises(id,number,bibliotheca_id,name,description,hint,corollary,test,choices,editor,guide_id,language_id,locale)
                     VALUES(?,?,?,?,?,?,?,?,?,3,?,?,'es')",
                    params![id, number, id, e.name, e.description, e.hint, e.explanation, rule,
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
                    params![id, number, id, e.name, e.description, e.hint, corollary, e.initial,
                        e.extra, !e.extra.trim().is_empty(), e.test, e.solution, g.id, WOLLOK],
                )?;
            }
        }
    }
    Ok(())
}
