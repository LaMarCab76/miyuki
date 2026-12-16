use ammonia::Builder;
use pulldown_cmark::{html, Options, Parser};
use rusqlite::{Connection, OpenFlags, Row};
use serde::Serialize;
use serde_json::{json, Value};
use std::path::Path;

use crate::content::{self, Level, Paradigm};
use crate::{error, Result};

pub fn open(path: Option<&Path>) -> Result<Connection> {
    let db = if let Some(path) = path {
        Connection::open_with_flags(path, OpenFlags::SQLITE_OPEN_READ_ONLY).map_err(error)?
    } else {
        let db = Connection::open_in_memory().map_err(error)?;
        db.execute_batch(include_str!("starter.sql"))
            .map_err(error)?;
        crate::content::load(&db)?;
        db
    };
    db.execute_batch("PRAGMA trusted_schema=OFF; PRAGMA query_only=ON;")
        .map_err(error)?;
    Ok(db)
}

fn string(r: &Row, col: &str) -> rusqlite::Result<String> {
    Ok(r.get::<_, Option<String>>(col)?.unwrap_or_default())
}
pub fn markdown(text: &str) -> String {
    let mut output = String::new();
    html::push_html(
        &mut output,
        Parser::new_ext(text, Options::ENABLE_TABLES | Options::ENABLE_STRIKETHROUGH),
    );
    // Content comes from an external catalog. Keep formatting without interactive web content.
    // Code blocks keep their language so the UI can highlight them.
    Builder::default()
        .url_schemes(["http", "https"].into_iter().collect())
        .add_allowed_classes(
            "code",
            &["language-haskell", "language-prolog", "language-wollok"],
        )
        .clean(&output)
        .to_string()
}

#[derive(Serialize)]
pub struct Entry {
    pub id: i64,
    pub guide: i64,
    pub name: String,
    pub language: String,
    /// Problem, Reading, Playground…
    pub kind: String,
    /// Built-in books only: Fácil, Parcial or Final, and the final it comes from.
    pub level: Option<Level>,
    pub source: &'static str,
}
#[derive(Serialize)]
pub struct Guide {
    pub chapter_id: Option<i64>,
    pub number: i64,
    pub id: i64,
    pub name: String,
    pub chapter: String,
    pub description: String,
    pub appendix: String,
    pub paradigm: Option<Paradigm>,
    pub modules: &'static str,
    pub frequency: &'static str,
    pub frequency_note: &'static str,
}
#[derive(Serialize)]
pub struct Chapter {
    pub id: i64,
    pub number: i64,
    pub name: String,
    pub description: String,
    pub paradigm: Option<Paradigm>,
}
#[derive(Serialize)]
pub struct Book {
    pub org_id: i64,
    pub name: String,
    pub description: String,
    pub chapters: Vec<Chapter>,
    pub guides: Vec<Guide>,
    pub exercises: Vec<Entry>,
}

/// `builtin` attaches what the YAML books know and the Mumuki schema has no column for. It is
/// false for external catalogs, whose ids can collide with the built-in ones.
pub fn book(db: &Connection, org: i64, builtin: bool) -> Result<Book> {
    let empty = content::Meta::default();
    let meta = if builtin { content::meta() } else { &empty };
    let (book, name,description) = db
        .query_row(
            "SELECT b.id,b.name,coalesce(b.description,'') FROM organizations o JOIN books b ON b.id=o.book_id WHERE o.id=?1",
            [org],
            |r| Ok((r.get::<_, i64>(0)?, r.get(1)?,r.get::<_,String>(2)?)),
        )
        .map_err(error)?;
    let mut stmt = db
        .prepare(
            "SELECT c.id,c.number,t.name,coalesce(t.description,'')
        FROM chapters c JOIN topics t ON t.id=c.topic_id WHERE c.book_id=? ORDER BY c.number,c.id",
        )
        .map_err(error)?;
    let chapters = stmt
        .query_map([book], |r| {
            Ok(Chapter {
                id: r.get(0)?,
                number: r.get(1)?,
                name: r.get(2)?,
                description: markdown(&r.get::<_, String>(3)?),
                paradigm: None,
            })
        })
        .map_err(error)?
        .collect::<rusqlite::Result<Vec<_>>>()
        .map_err(error)?;
    let mut chapters = chapters;
    for c in &mut chapters {
        c.paradigm = meta.chapters.get(&c.id).copied();
    }
    let mut stmt = db
        .prepare(
            "SELECT id,name,chapter,description,appendix,chapter_id,lesson_order FROM (
           SELECT g.id,g.name,t.name AS chapter,g.description,t.appendix,0 AS complement,
                  c.number AS chapter_order,l.number AS lesson_order,c.id AS chapter_id
           FROM chapters c JOIN topics t ON t.id=c.topic_id
           JOIN lessons l ON l.topic_id=t.id JOIN guides g ON g.id=l.guide_id
           WHERE c.book_id=?1
           UNION ALL
           SELECT g.id,g.name,'Apéndices',g.description,'',1,0,k.id,NULL
           FROM complements k JOIN guides g ON g.id=k.guide_id WHERE k.book_id=?1
        ) ORDER BY complement,chapter_order,lesson_order,id",
        )
        .map_err(error)?;
    let mut guides = stmt
        .query_map([book], |r| {
            Ok(Guide {
                id: r.get(0)?,
                name: r.get(1)?,
                chapter: r.get(2)?,
                description: r.get::<_, Option<String>>(3)?.unwrap_or_default(),
                chapter_id: r.get(5)?,
                number: r.get(6)?,
                appendix: r.get::<_, Option<String>>(4)?.unwrap_or_default(),
                paradigm: None,
                modules: "",
                frequency: "",
                frequency_note: "",
            })
        })
        .map_err(error)?
        .collect::<rusqlite::Result<Vec<_>>>()
        .map_err(error)?;
    let mut stmt=db.prepare("SELECT e.id,e.name,l.name,e.type FROM exercises e JOIN languages l ON l.id=e.language_id WHERE e.guide_id=? ORDER BY e.number,e.id").map_err(error)?;
    let mut exercises = vec![];
    for g in &mut guides {
        g.description = markdown(&g.description);
        g.appendix = markdown(&g.appendix);
        if let Some(m) = meta.guides.get(&g.id) {
            (g.paradigm, g.modules, g.frequency, g.frequency_note) =
                (m.paradigm, m.modules, m.frequency, m.frequency_note);
        }
        let rows = stmt
            .query_map([g.id], |r| {
                let id = r.get(0)?;
                let m = meta.exercises.get(&id);
                Ok(Entry {
                    id,
                    name: r.get(1)?,
                    guide: g.id,
                    language: r.get(2)?,
                    kind: r.get(3)?,
                    level: m.and_then(|m| m.level),
                    source: m.map_or("", |m| m.source),
                })
            })
            .map_err(error)?;
        exercises.extend(rows.collect::<rusqlite::Result<Vec<_>>>().map_err(error)?);
    }
    Ok(Book {
        org_id: org,
        description: markdown(&description),
        chapters,
        name,
        guides,
        exercises,
    })
}

// Mumuki stores plain configuration as JSON or ActiveRecord YAML. Drop the Rails hash marker
// while leaving code, strings and arbitrary user submissions alone.
fn settings(raw: String, default: Value) -> Result<Value> {
    if raw.trim().is_empty() {
        return Ok(default);
    }
    let clean = raw.replace("!ruby/hash:ActiveSupport::HashWithIndifferentAccess", "");
    serde_yaml::from_str(&clean).map_err(error)
}
fn merge(base: &mut Value, overlay: Value) {
    if let (Some(b), Some(o)) = (base.as_object_mut(), overlay.as_object()) {
        for (k, v) in o {
            merge(b.entry(k.clone()).or_insert(Value::Null), v.clone());
        }
    } else {
        *base = overlay;
    }
}
#[derive(Serialize)]
pub struct Exercise {
    pub name: String,
    pub description: String,
    pub hint: String,
    pub corollary: String,
    pub kind: String,
    pub language: String,
    pub extension: String,
    pub comment_type: String,
    pub editor: i64,
    pub layout: i64,
    pub number: i64,
    pub visible_extra: Option<String>,
    pub initial: String,
    pub choices: Vec<String>,
    pub queriable: bool,
    /// False when the exercise is corrected without Docker, so the UI hides the runner controls.
    pub evaluator: bool,
    /// For each choice, why it is wrong. Revealed only in the result of a wrong answer.
    #[serde(skip)]
    pub why: Vec<String>,
    #[serde(skip)]
    pub request: Value,
    #[serde(skip)]
    pub manual: bool,
    /// Comes from a built-in book: only its declared expectations count, not the evaluator's
    /// automatic smells.
    #[serde(skip)]
    pub builtin: bool,
}
pub fn exercise(db: &Connection, id: i64) -> Result<Exercise> {
    let mut stmt=db.prepare("SELECT e.*,l.name language,l.extension,l.comment_type,l.queriable,g.extra guide_extra,g.settings guide_settings,g.expectations guide_expectations,g.custom_expectations guide_custom,g.slug guide_slug FROM exercises e JOIN guides g ON g.id=e.guide_id JOIN languages l ON l.id=e.language_id WHERE e.id=?").map_err(error)?;
    let mut rows = stmt.query([id]).map_err(error)?;
    let r = rows.next().map_err(error)?.ok_or("Ejercicio inexistente")?;
    let s = |c| string(r, c).map_err(error);
    let mut config = settings(s("guide_settings")?, json!({}))?;
    merge(&mut config, settings(s("settings")?, json!({}))?);
    let mut expectations = vec![];
    for key in ["expectations", "guide_expectations"] {
        if let Value::Array(a) = settings(s(key)?, json!([]))? {
            expectations.extend(a)
        }
    }
    let choices = settings(s("choices")?, json!([]))?;
    let (choices, why) = choices
        .as_array()
        .into_iter()
        .flatten()
        .filter_map(|c| {
            let value = c["value"].as_str()?;
            Some((
                value.to_string(),
                c["why"].as_str().unwrap_or("").to_string(),
            ))
        })
        .unzip();
    let extra = format!("{}\n{}", s("guide_extra")?, s("extra")?);
    let mut exercise = Exercise {
        name: s("name")?,
        description: markdown(&s("description")?),
        hint: markdown(&s("hint")?),
        corollary: markdown(&s("corollary")?),
        kind: s("type")?,
        language: s("language")?,
        extension: s("extension")?,
        comment_type: s("comment_type")?,
        number: r.get("number").map_err(error)?,
        layout: r.get("layout").map_err(error)?,
        visible_extra: r
            .get::<_, bool>("extra_visible")
            .map_err(error)?
            .then(|| extra.clone()),
        editor: r.get("editor").map_err(error)?,
        initial: s("default_content")?,
        choices,
        queriable: r.get("queriable").map_err(error)?,
        evaluator: true,
        why,
        manual: r.get("manual_evaluation").map_err(error)?,
        builtin: s("guide_slug")?.starts_with(content::SLUG_PREFIX),
        request: json!({"test":s("test")?,"extra":format!("{}\n",extra.trim()),"locale":s("locale")?,"settings":config,"expectations":expectations,"custom_expectations":format!("{}\n{}",s("custom_expectations")?,s("guide_custom")?),"goal":settings(s("goal")?,Value::Null)?}),
    };
    exercise.evaluator = !exercise.manual
        && exercise.kind != "Reading"
        && crate::runner::local_choice(&exercise).is_none();
    Ok(exercise)
}
