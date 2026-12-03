use crate::{catalog, content, error, Result};
use rusqlite::{params, Connection, OptionalExtension};
use serde_json::{json, Value};
use std::path::{Path, PathBuf};
use std::sync::LazyLock;

const ORG_EXTERNAL: &str = "organization";
const ORG_STARTER: &str = "starter-organization";

pub struct Lab {
    pub user: Connection,
    pub catalog: Connection,
    pub scope: String,
    pub org: i64,
    pub path: Option<PathBuf>,
    pub book: catalog::Book,
    pub busy: bool,
}
impl Lab {
    pub fn new(user: Connection) -> Result<Self> {
        let version: i64 = user
            .pragma_query_value(None, "user_version", |row| row.get(0))
            .map_err(error)?;
        match version {
            0 => user.execute_batch("BEGIN;
                CREATE TABLE preferences(key TEXT PRIMARY KEY,value TEXT NOT NULL);
                CREATE TABLE progress(scope TEXT NOT NULL,id INTEGER NOT NULL,draft TEXT,submitted TEXT,
                    result TEXT,passed INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(scope,id));
                PRAGMA user_version=1; COMMIT;").map_err(error)?,
            1 => (),
            _ => return Err(format!("Versión de progreso incompatible: {version}")),
        }
        let org = content::ORG_ID;
        let catalog = catalog::open(None)?;
        let book = catalog::book(&catalog, org)?;
        let mut lab = Self {
            catalog,
            book,
            user,
            scope: format!("starter:{org}"),
            org,
            path: None,
            busy: false,
        };
        let saved =
            |key| -> Result<Option<i64>> { Ok(lab.pref(key)?.and_then(|s| s.parse().ok())) };
        match lab.pref("catalog")? {
            // Keep the desktop usable if an external volume was disconnected.
            Some(path) => {
                let org = saved(ORG_EXTERNAL)?;
                let path = PathBuf::from(path);
                if path.is_file() {
                    let _ = lab.select(Some(path), org);
                }
            }
            None => {
                // Older versions stored the built-in organization under the external key.
                if let Some(org) = saved(ORG_STARTER)? {
                    let _ = lab.select(None, Some(org));
                }
            }
        }
        Ok(lab)
    }
    pub fn pref(&self, key: &str) -> Result<Option<String>> {
        self.user
            .query_row("SELECT value FROM preferences WHERE key=?", [key], |r| {
                r.get(0)
            })
            .optional()
            .map_err(error)
    }
    pub fn select(&mut self, path: Option<PathBuf>, org: Option<i64>) -> Result<()> {
        if self.busy {
            return Err("Esperá a que termine la evaluación.".into());
        }
        let db = catalog::open(path.as_deref())?;
        let org=match org {Some(id)=>id,None if path.is_none()=>content::ORG_ID,None=>db.query_row("SELECT id FROM organizations WHERE book_id IS NOT NULL ORDER BY (name='base') DESC,id LIMIT 1",[],|r|r.get(0)).map_err(error)?};
        let book = catalog::book(&db, org)?;
        let path_string = path.as_deref().map(|p| p.to_string_lossy().into_owned());
        let tx = self.user.transaction().map_err(error)?;
        if let Some(s) = &path_string {
            tx.execute(
                "INSERT OR REPLACE INTO preferences VALUES ('catalog',?)",
                [s],
            )
            .map_err(error)?;
        } else {
            tx.execute("DELETE FROM preferences WHERE key='catalog'", [])
                .map_err(error)?;
        }
        tx.execute(
            "INSERT OR REPLACE INTO preferences VALUES (?,?)",
            params![
                if path.is_some() {
                    ORG_EXTERNAL
                } else {
                    ORG_STARTER
                },
                org.to_string()
            ],
        )
        .map_err(error)?;
        tx.commit().map_err(error)?;
        self.scope = format!("{}:{org}", path_string.as_deref().unwrap_or("starter"));
        self.org = org;
        self.book = book;
        self.catalog = db;
        self.path = path;
        Ok(())
    }
    pub fn check(&self, scope: &str, id: i64) -> Result<()> {
        if self.scope != scope || !self.book.exercises.iter().any(|e| e.id == id) {
            return Err("El ejercicio ya no pertenece al catálogo abierto.".into());
        }
        Ok(())
    }
    pub fn overview(&self) -> Result<Value> {
        let mut stmt = self
            .user
            .prepare("SELECT id,passed FROM progress WHERE scope=?")
            .map_err(error)?;
        let progress = stmt
            .query_map([&self.scope], |r| {
                Ok((r.get::<_, i64>(0)?, r.get::<_, bool>(1)?))
            })
            .map_err(error)?
            .collect::<rusqlite::Result<std::collections::BTreeMap<_, _>>>()
            .map_err(error)?;
        // Answered but not passed yet: the last submission was wrong.
        let mut stmt = self
            .user
            .prepare(
                "SELECT id FROM progress WHERE scope=? AND passed=0 AND result IS NOT NULL
                 AND json_extract(result,'$.status') IN ('failed','errored')",
            )
            .map_err(error)?;
        let failed = stmt
            .query_map([&self.scope], |r| r.get::<_, i64>(0))
            .map_err(error)?
            .collect::<rusqlite::Result<Vec<_>>>()
            .map_err(error)?;
        let mut stmt = self
            .catalog
            .prepare("SELECT id,name FROM organizations WHERE book_id IS NOT NULL ORDER BY id")
            .map_err(error)?;
        let orgs = stmt
            .query_map([], |r| {
                Ok(json!({"id":r.get::<_,i64>(0)?,"name":r.get::<_,String>(1)?}))
            })
            .map_err(error)?
            .collect::<rusqlite::Result<Vec<_>>>()
            .map_err(error)?;
        Ok(
            json!({"scope":self.scope,"external":self.path.is_some(),"organizations":orgs,"book":self.book,"progress":progress,"failed":failed,"last":self.pref(&format!("last:{}",self.scope))?,"missing":self.path.is_none()&&self.pref("catalog")?.is_some()}),
        )
    }
    pub fn draft(&self, id: i64) -> Result<Option<String>> {
        self.user
            .query_row(
                "SELECT draft FROM progress WHERE scope=? AND id=?",
                params![self.scope, id],
                |r| r.get::<_, Option<String>>(0),
            )
            .optional()
            .map(|o| o.flatten())
            .map_err(error)
    }
    pub fn save(&self, id: i64, text: &str) -> Result<()> {
        self.user.execute("INSERT INTO progress(scope,id,draft) VALUES(?,?,?) ON CONFLICT(scope,id) DO UPDATE SET draft=excluded.draft",params![self.scope,id,text]).map_err(error)?;
        Ok(())
    }
    pub fn record(&self, id: i64, content: &str, result: &Value) -> Result<()> {
        self.user.execute("INSERT INTO progress(scope,id,submitted,result,passed) VALUES(?,?,?,?,?) ON CONFLICT(scope,id) DO UPDATE SET submitted=excluded.submitted,result=excluded.result,passed=max(passed,excluded.passed)",params![self.scope,id,content,result.to_string(),result["status"]=="passed"]).map_err(error)?;
        Ok(())
    }
    pub fn resolve(&self, id: i64, text: &str, stack: &mut Vec<i64>) -> Result<String> {
        static REF: LazyLock<regex::Regex> = LazyLock::new(|| {
            regex::Regex::new(r"(?:/\*|\{-)\.\.\.(?:previous(?:Content|Solution)|(?:content|solution)\[(-?\d+)\])\.\.\.(?:\*/|-\})").unwrap()
        });
        if !REF.is_match(text) {
            return Ok(text.into());
        }
        if stack.contains(&id) || stack.len() > 32 {
            return Err("Referencia circular en el catálogo.".into());
        }
        stack.push(id);
        let (guide, number) = self
            .catalog
            .query_row(
                "SELECT guide_id,number FROM exercises WHERE id=?",
                [id],
                |r| Ok((r.get::<_, i64>(0)?, r.get::<_, i64>(1)?)),
            )
            .map_err(error)?;
        let mut out = String::new();
        let mut start = 0;
        for caps in REF.captures_iter(text) {
            let m = caps.get(0).unwrap();
            out.push_str(&text[start..m.start()]);
            let index = caps
                .get(1)
                .map(|v| v.as_str().parse::<i64>())
                .transpose()
                .map_err(error)?
                .unwrap_or(-1);
            let target = if index > 0 {
                index
            } else {
                number.checked_add(index).ok_or("Referencia inválida")?
            };
            let (other,default)=self.catalog.query_row("SELECT id,coalesce(default_content,'') FROM exercises WHERE guide_id=? AND number=?",params![guide,target],|r|Ok((r.get::<_,i64>(0)?,r.get::<_,String>(1)?))).map_err(error)?;
            let submitted: Option<String> = self
                .user
                .query_row(
                    "SELECT submitted FROM progress WHERE scope=? AND id=?",
                    params![self.scope, other],
                    |r| r.get::<_, Option<String>>(0),
                )
                .optional()
                .map_err(error)?
                .flatten();
            out.push_str(&match submitted {
                Some(s) => s,
                None => self.resolve(other, &default, stack)?,
            });
            start = m.end();
        }
        out.push_str(&text[start..]);
        stack.pop();
        Ok(out)
    }
    pub fn import(&mut self, entries: &Value, backup: &Path) -> Result<Value> {
        if self.path.is_none() {
            return Err("Primero abrí el catálogo original de Electron.".into());
        }
        let map = entries
            .as_object()
            .ok_or("Se esperaba un objeto JSON con las claves exportadas de Electron.")?;
        self.user.backup("main", backup, None).map_err(error)?;
        let tx = self.user.transaction().map_err(error)?;
        let prefix = format!("/organization/{}/user/<incognito>/exercise/", self.org);
        let mut imported = 0;
        let mut skipped = 0;
        for (k, v) in map {
            let Some(id) = k
                .strip_prefix(&prefix)
                .and_then(|s| s.strip_suffix("/submission"))
                .and_then(|s| s.parse::<i64>().ok())
            else {
                skipped += 1;
                continue;
            };
            if !self.book.exercises.iter().any(|e| e.id == id) {
                skipped += 1;
                continue;
            }
            let parsed;
            if let Some(s) = v.as_str() {
                parsed = serde_json::from_str::<Value>(s).unwrap_or(Value::Null)
            } else {
                parsed = v.clone()
            }
            let sub = &parsed["submission"];
            let result = &parsed["result"];
            let content = if let Some(text) = sub["solution"]["content"]
                .as_str()
                .or(sub["solution[content]"].as_str())
            {
                Some(text.to_owned())
            } else {
                let ex = catalog::exercise(&self.catalog, id)?;
                legacy_files(sub, &ex.comment_type)
            };
            let Some(content) = content else {
                skipped += 1;
                continue;
            };
            let Some(status) = result["status"].as_str() else {
                skipped += 1;
                continue;
            };
            let legacy = ammonia::clean_text(status);
            let result = json!({"status":legacy,"detail":catalog::markdown(result["html"].as_str().unwrap_or("")),"tests":[]});
            let count=tx.execute("INSERT OR IGNORE INTO progress(scope,id,draft,submitted,result,passed) VALUES(?,?,?,?,?,?)",params![self.scope,id,content,content,result.to_string(),status=="passed"]).map_err(error)?;
            imported += count;
            skipped += 1 - count;
        }
        tx.commit().map_err(error)?;
        Ok(json!({"imported":imported,"skipped":skipped,"backup":backup}))
    }
}

fn legacy_files(submission: &Value, comment_type: &str) -> Option<String> {
    let (open, close) = match comment_type {
        "haskell" => ("{-", "-}"),
        "ruby" => ("#", "#"),
        _ => ("/*", "*/"),
    };
    let mut sections = vec![];
    let nested = submission["solution"]["content"].as_object();
    for (key, value) in nested.or_else(|| submission.as_object())? {
        let name = if nested.is_some() {
            key.as_str()
        } else if let Some(name) = key
            .strip_prefix("solution[content[")
            .and_then(|s| s.strip_suffix("]]"))
        {
            name
        } else {
            continue;
        };
        if name.is_empty() || name.contains(['#', '<', '>', '\n', '\r']) {
            return None;
        }
        sections.push(format!(
            "{open}<{name}#{close}{}{open}#{name}>{close}",
            value.as_str()?
        ));
    }
    (!sections.is_empty()).then(|| sections.join("\n"))
}
