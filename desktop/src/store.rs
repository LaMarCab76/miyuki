use crate::{catalog, content, error, Result};
use rusqlite::{params, Connection, OptionalExtension};
use serde_json::{json, Map, Value};
use std::collections::{HashMap, HashSet};
use std::path::{Path, PathBuf};
use std::sync::LazyLock;
use std::time::{SystemTime, UNIX_EPOCH};

const ORG_EXTERNAL: &str = "organization";
const ORG_STARTER: &str = "starter-organization";
/// Path of the last external catalog. It stays after opening a built-in book, so the library
/// keeps offering it.
const CATALOG: &str = "catalog";
/// What opens at launch: `starter:{org}` or `external`.
const OPEN: &str = "open";
const EXTERNAL: &str = "external";

pub fn now() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_or(0, |d| d.as_secs() as i64)
}
fn first_org(db: &Connection) -> Result<i64> {
    db.query_row(
        "SELECT id FROM organizations WHERE book_id IS NOT NULL ORDER BY (name='base') DESC,id LIMIT 1",
        [],
        |r| r.get(0),
    )
    .map_err(error)
}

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
        // Additive tables: an older version of the app opens the same file and ignores them.
        user.execute_batch(
            "CREATE TABLE IF NOT EXISTS migrated(scope TEXT NOT NULL,legacy INTEGER NOT NULL,
                target INTEGER NOT NULL,at INTEGER NOT NULL,PRIMARY KEY(scope,legacy));",
        )
        .map_err(error)?;
        crate::exam::init(&user)?;
        let org = content::default_org()?;
        let catalog = catalog::open(None)?;
        let book = catalog::book(&catalog, org, true)?;
        let mut lab = Self {
            catalog,
            book,
            user,
            scope: format!("starter:{org}"),
            org,
            path: None,
            busy: false,
        };
        let open = lab.pref(OPEN)?;
        match open.as_deref() {
            Some(EXTERNAL) if lab.pref(CATALOG)?.is_some() => lab.reopen_external()?,
            // An older copy of the app went back to a built-in book and forgot the catalog: its
            // choice is the latest one.
            Some(EXTERNAL) => {
                if let Some(org) = lab.saved(ORG_STARTER)? {
                    let _ = lab.select(None, Some(org));
                }
            }
            Some(shelf) => {
                if let Some(org) = shelf.strip_prefix("starter:").and_then(|o| o.parse().ok()) {
                    let _ = lab.select(None, Some(org));
                }
            }
            // Before `open` existed, a remembered catalog meant it was the last one opened.
            None if lab.pref(CATALOG)?.is_some() => lab.reopen_external()?,
            None => {
                // Older versions stored the built-in organization under the external key.
                if let Some(org) = lab.saved(ORG_STARTER)? {
                    let _ = lab.select(None, Some(org));
                }
            }
        }
        Ok(lab)
    }
    /// Keeps the desktop usable if an external volume was disconnected: the default book stays
    /// open and `missing` tells the UI.
    fn reopen_external(&mut self) -> Result<()> {
        let Some(path) = self.pref(CATALOG)?.map(PathBuf::from) else {
            return Ok(());
        };
        if path.is_file() {
            let org = self.saved(ORG_EXTERNAL)?;
            let _ = self.select(Some(path), org);
        }
        Ok(())
    }
    /// The last book opened was the external catalog and its file is gone.
    fn missing(&self) -> Result<bool> {
        let external = match self.pref(OPEN)? {
            Some(open) => open == EXTERNAL,
            None => true,
        };
        Ok(self.path.is_none()
            && external
            && self
                .pref(CATALOG)?
                .is_some_and(|p| !Path::new(&p).is_file()))
    }
    pub fn pref(&self, key: &str) -> Result<Option<String>> {
        self.user
            .query_row("SELECT value FROM preferences WHERE key=?", [key], |r| {
                r.get(0)
            })
            .optional()
            .map_err(error)
    }
    fn saved(&self, key: &str) -> Result<Option<i64>> {
        Ok(self.pref(key)?.and_then(|s| s.parse().ok()))
    }
    pub fn select(&mut self, path: Option<PathBuf>, org: Option<i64>) -> Result<()> {
        if self.busy {
            return Err("Esperá a que termine la evaluación.".into());
        }
        let db = catalog::open(path.as_deref())?;
        let org = match org {
            Some(id) => id,
            None if path.is_none() => content::default_org()?,
            None => first_org(&db)?,
        };
        let book = catalog::book(&db, org, path.is_none())?;
        let path_string = path.as_deref().map(|p| p.to_string_lossy().into_owned());
        let tx = self.user.transaction().map_err(error)?;
        let set = |key: &str, value: &str| {
            tx.execute(
                "INSERT OR REPLACE INTO preferences VALUES (?,?)",
                params![key, value],
            )
            .map(|_| ())
            .map_err(error)
        };
        if let Some(s) = &path_string {
            set(CATALOG, s)?;
            set(OPEN, EXTERNAL)?;
            set(ORG_EXTERNAL, &org.to_string())?;
        } else {
            set(OPEN, &format!("starter:{org}"))?;
            set(ORG_STARTER, &org.to_string())?;
        }
        tx.commit().map_err(error)?;
        self.scope = format!("{}:{org}", path_string.as_deref().unwrap_or("starter"));
        self.org = org;
        self.book = book;
        self.catalog = db;
        self.path = path;
        Ok(())
    }
    /// Opens a shelf of the library: `starter:{org}` for a built-in book, `external` for the
    /// remembered catalog.
    pub fn open_book(&mut self, shelf: &str) -> Result<()> {
        if shelf == EXTERNAL {
            let path = self
                .pref(CATALOG)?
                .map(PathBuf::from)
                .filter(|p| p.is_file())
                .ok_or(
                    "El catálogo no está disponible. Reconectá el volumen o buscá otra copia.",
                )?;
            let org = self.saved(ORG_EXTERNAL)?;
            return self.select(Some(path), org);
        }
        let org = shelf
            .strip_prefix("starter:")
            .and_then(|o| o.parse::<i64>().ok())
            .filter(|org| content::books().is_ok_and(|b| b.iter().any(|b| b.book.id == *org)))
            .ok_or("Ese libro no existe.")?;
        self.select(None, Some(org))
    }
    pub fn check(&self, scope: &str, id: i64) -> Result<()> {
        if self.scope != scope || !self.book.exercises.iter().any(|e| e.id == id) {
            return Err("El ejercicio ya no pertenece al catálogo abierto.".into());
        }
        Ok(())
    }
    /// Remembers when a book was last practiced, to put it first in the library.
    pub fn touch(&self, scope: &str) -> Result<()> {
        self.user
            .execute(
                "INSERT OR REPLACE INTO preferences VALUES(?,?)",
                params![format!("activity:{scope}"), now().to_string()],
            )
            .map(|_| ())
            .map_err(error)
    }
    // A local draft left behind at migration time can be newer than the copied row.
    // Once the destination changes, the UI must give that work precedence.
    pub(crate) fn unchanged_copies(&self) -> Result<Map<String, Value>> {
        let mut stmt = self
            .user
            .prepare(
                "SELECT m.legacy, m.target FROM migrated m
                 JOIN progress src ON src.scope=m.scope AND src.id=m.legacy
                 JOIN progress dst ON dst.scope=m.scope AND dst.id=m.target
                 WHERE m.scope=? AND dst.draft IS src.draft AND dst.submitted IS src.submitted
                       AND dst.result IS src.result AND dst.passed=src.passed",
            )
            .map_err(error)?;
        let rows = stmt
            .query_map([&self.scope], |r| {
                Ok((r.get::<_, i64>(0)?.to_string(), json!(r.get::<_, i64>(1)?)))
            })
            .map_err(error)?;
        rows.collect::<rusqlite::Result<_>>().map_err(error)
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
        // The old catalog menu still lists every organization, the starter guide included (the
        // native UI test uses it); the library offers only the built-in books.
        let orgs = stmt
            .query_map([], |r| {
                Ok(json!({"id":r.get::<_,i64>(0)?,"name":r.get::<_,String>(1)?}))
            })
            .map_err(error)?
            .collect::<rusqlite::Result<Vec<_>>>()
            .map_err(error)?;
        // Retired exercise → its new place, for drafts the UI still keeps under the old id. Only
        // once the old bank is gone, like the migration.
        let moved: Map<String, Value> = if self.path.is_none() && !content::retired_bank_loaded() {
            content::meta()
                .moves
                .get(&self.org)
                .into_iter()
                .flatten()
                .map(|(old, new)| (old.to_string(), json!(new)))
                .collect()
        } else {
            Map::new()
        };
        let unchanged = if moved.is_empty() {
            Map::new()
        } else {
            self.unchanged_copies()?
        };
        Ok(
            json!({"scope":self.scope,"external":self.path.is_some(),"organizations":orgs,"book":self.book,"progress":progress,"failed":failed,"last":self.pref(&format!("last:{}",self.scope))?,"missing":self.missing()?,"moved":moved,"unchanged_copies":unchanged}),
        )
    }
    /// Every book the student can open: the built-in ones and the last external catalog. The
    /// first one is where to continue: the most recently practiced book that is started and
    /// incomplete or, if there is none, the first incomplete one. The rest keep their order.
    pub fn library(&self) -> Result<Value> {
        let builtin = catalog::open(None)?;
        let mut shelves = vec![];
        for loaded in content::books()? {
            let org = loaded.book.id;
            let book = catalog::book(&builtin, org, true)?;
            let shelf = format!("starter:{org}");
            shelves.push(self.shelf(&book, &shelf, json!({"shelf":shelf,"kind":"builtin"}))?);
        }
        if let Some(path) = self.pref(CATALOG)? {
            let file = Path::new(&path)
                .file_name()
                .map(|f| f.to_string_lossy().into_owned())
                .unwrap_or_else(|| path.clone());
            let base = json!({"shelf":EXTERNAL,"kind":"external","path":path,"file":file});
            let external = || -> Result<Value> {
                let at = PathBuf::from(&path);
                if !at.is_file() {
                    return Err("missing".into());
                }
                let db = catalog::open(Some(&at))?;
                let org = match self.saved(ORG_EXTERNAL)? {
                    Some(org) => org,
                    None => first_org(&db)?,
                };
                let book = catalog::book(&db, org, false)?;
                self.shelf(&book, &format!("{path}:{org}"), base.clone())
            };
            shelves.push(external().unwrap_or_else(|_| {
                let mut missing = base.clone();
                missing["available"] = json!(false);
                missing
            }));
        }
        let open = |s: &Value| s["available"] == true && s["complete"] == false;
        let first = shelves
            .iter()
            .enumerate()
            .filter(|(_, s)| open(s) && s["started"] == true)
            .max_by_key(|&(i, s)| (s["activity"].as_i64().unwrap_or(0), std::cmp::Reverse(i)))
            .map(|(i, _)| i)
            .or_else(|| shelves.iter().position(open));
        if let Some(i) = first {
            let mut shelf = shelves.remove(i);
            shelf["continue"] = json!(true);
            shelves.insert(0, shelf);
        }
        let current = if self.path.is_some() {
            EXTERNAL.to_string()
        } else {
            format!("starter:{}", self.org)
        };
        Ok(json!({"shelves":shelves,"current":current}))
    }
    fn shelf(&self, book: &catalog::Book, scope: &str, mut shelf: Value) -> Result<Value> {
        let ids: HashSet<i64> = book.exercises.iter().map(|e| e.id).collect();
        let mut stmt = self
            .user
            .prepare("SELECT id,passed FROM progress WHERE scope=?")
            .map_err(error)?;
        let rows = stmt
            .query_map([scope], |r| Ok((r.get::<_, i64>(0)?, r.get::<_, bool>(1)?)))
            .map_err(error)?
            .collect::<rusqlite::Result<Vec<_>>>()
            .map_err(error)?;
        // Rows of exercises that are no longer in the book do not count.
        let rows: Vec<_> = rows
            .into_iter()
            .filter(|(id, _)| ids.contains(id))
            .collect();
        let passed: HashSet<i64> = rows.iter().filter(|r| r.1).map(|r| r.0).collect();
        let last = self
            .saved(&format!("last:{scope}"))?
            .filter(|id| ids.contains(id));
        let total = book.exercises.len();
        // Like the practice screen: the first exercise still to solve, from the last one opened.
        let start = last
            .and_then(|l| book.exercises.iter().position(|e| e.id == l))
            .unwrap_or(0);
        let (before, after) = book.exercises.split_at(start);
        let next = after
            .iter()
            .chain(before)
            .find(|e| !passed.contains(&e.id))
            .map(|e| {
                let guide = book.guides.iter().find(|g| g.id == e.guide);
                json!({"id":e.id,"name":e.name,"guide":e.guide,"guide_name":guide.map(|g| g.name.as_str()),
                    "chapter":guide.map(|g| g.chapter.as_str()),"kind":e.kind,"level":e.level})
            });
        let values = json!({"org":book.org_id,"name":book.name,"description":book.description,
            "scope":scope,"total":total,"solved":passed.len(),"started":!rows.is_empty() || last.is_some(),
            "complete":total > 0 && passed.len() == total,"activity":self.saved(&format!("activity:{scope}"))?.unwrap_or(0),
            "available":true,"next":next});
        for (k, v) in values.as_object().into_iter().flatten() {
            shelf[k] = v.clone();
        }
        Ok(shelf)
    }
    /// Copies the progress of each retired exercise to its new place, once: a destination that
    /// already has progress keeps it, and a guide reset later is not undone. The old rows stay, so
    /// an older version of the app still sees them. Backs up the database before the first write.
    pub fn migrate(&self, backup_dir: &Path) -> Result<usize> {
        self.migrate_moves(&content::meta().moves, backup_dir)
    }
    /// `moves`: by built-in book, each retired exercise and its destination.
    pub fn migrate_moves(
        &self,
        moves: &HashMap<i64, Vec<(i64, i64)>>,
        backup_dir: &Path,
    ) -> Result<usize> {
        let mut pending = vec![];
        for (book, moves) in moves {
            let scope = format!("starter:{book}");
            let last = self.saved(&format!("last:{scope}"))?;
            for &(old, target) in moves {
                let (done, saved): (bool, bool) = self
                    .user
                    .query_row(
                        "SELECT EXISTS(SELECT 1 FROM migrated WHERE scope=?1 AND legacy=?2),
                                EXISTS(SELECT 1 FROM progress WHERE scope=?1 AND id=?2)",
                        params![scope, old],
                        |r| Ok((r.get(0)?, r.get(1)?)),
                    )
                    .map_err(error)?;
                if !done && (saved || last == Some(old)) {
                    pending.push((scope.clone(), old, target, saved, last == Some(old)));
                }
            }
        }
        if pending.is_empty() {
            return Ok(0);
        }
        std::fs::create_dir_all(backup_dir).map_err(error)?;
        let stamp = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .map_err(error)?
            .as_nanos();
        self.user
            .backup(
                "main",
                backup_dir.join(format!("antes-de-migrar-{stamp}.sqlite3")),
                None,
            )
            .map_err(error)?;
        let tx = self.user.unchecked_transaction().map_err(error)?;
        let mut copied = 0;
        for (scope, old, target, saved, last) in pending {
            // Only an exercise with progress counts as migrated: one that was only opened gets
            // its «Continuar» moved, and is copied if progress appears later.
            if saved {
                copied += tx
                    .execute(
                        "INSERT OR IGNORE INTO progress(scope,id,draft,submitted,result,passed)
                         SELECT scope,?3,draft,submitted,result,passed FROM progress WHERE scope=?1 AND id=?2",
                        params![scope, old, target],
                    )
                    .map_err(error)?;
                tx.execute(
                    "INSERT INTO migrated(scope,legacy,target,at) VALUES(?,?,?,?)",
                    params![scope, old, target, now()],
                )
                .map_err(error)?;
            }
            if last {
                tx.execute(
                    "INSERT OR REPLACE INTO preferences VALUES(?,?)",
                    params![format!("last:{scope}"), target.to_string()],
                )
                .map_err(error)?;
            }
        }
        tx.commit().map_err(error)?;
        Ok(copied)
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
