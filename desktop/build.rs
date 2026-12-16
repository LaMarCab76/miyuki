use std::{fs, path::Path};

fn copy(source: impl AsRef<Path>, destination: &Path) {
    let source = source.as_ref();
    println!("cargo:rerun-if-changed={}", source.display());
    fs::copy(source, destination.join(source.file_name().unwrap()))
        .expect("copiar recurso del escritorio");
}
fn copy_directory(source: &Path, destination: &Path) {
    println!("cargo:rerun-if-changed={}", source.display());
    fs::create_dir_all(destination).unwrap();
    for entry in fs::read_dir(source).unwrap() {
        let path = entry.unwrap().path();
        if path.is_dir() {
            copy_directory(&path, &destination.join(path.file_name().unwrap()));
        } else {
            copy(path, destination);
        }
    }
}
/// Lists every built-in book (a folder of `content` with a `libro.yml`) and its guides, so a new
/// YAML file is embedded without registering it in the code. Books are sorted by folder name and
/// guides by file name.
fn books() {
    let root = Path::new(&std::env::var("CARGO_MANIFEST_DIR").unwrap()).join("content");
    println!("cargo:rerun-if-changed={}", root.display());
    let sorted = |dir: &Path| {
        let mut entries: Vec<_> = fs::read_dir(dir)
            .unwrap()
            .map(|e| e.unwrap().path())
            .collect();
        entries.sort();
        entries
    };
    let name = |path: &Path| path.file_name().unwrap().to_str().unwrap().to_owned();
    let mut out = String::from("pub(crate) const SOURCES: &[Source] = &[\n");
    for dir in sorted(&root) {
        let book = dir.join("libro.yml");
        if !dir.is_dir() || !book.is_file() {
            continue;
        }
        println!("cargo:rerun-if-changed={}", dir.display());
        out += &format!(
            "    Source {{ dir: {:?}, book: include_str!({:?}), guides: &[\n",
            name(&dir),
            book.to_str().unwrap()
        );
        for file in sorted(&dir) {
            let file_name = name(&file);
            // Hidden files (AppleDouble «._x.yml», editor locks) are not guides.
            if file_name.starts_with('.') || !file.is_file() {
                continue;
            }
            assert!(
                !file_name.ends_with(".yaml"),
                "{}: las guías usan la extensión .yml",
                file.display()
            );
            if file_name.ends_with(".yml") && file_name != "libro.yml" {
                out += &format!(
                    "        ({:?}, include_str!({:?})),\n",
                    file_name,
                    file.to_str().unwrap()
                );
            }
        }
        out += "    ] },\n";
    }
    out += "];\n";
    // Simulacros: one YAML per exam, outside every book.
    let exams = root.join("simulacros");
    out += "pub(crate) const EXAMS: &[(&str, &str)] = &[\n";
    if exams.is_dir() {
        println!("cargo:rerun-if-changed={}", exams.display());
        for file in sorted(&exams) {
            let file_name = name(&file);
            if file_name.starts_with('.') || !file.is_file() {
                continue;
            }
            assert!(
                file_name.ends_with(".yml"),
                "{}: los simulacros usan la extensión .yml",
                file.display()
            );
            out += &format!(
                "    ({:?}, include_str!({:?})),\n",
                file_name,
                file.to_str().unwrap()
            );
        }
    }
    out += "];\n";
    let generated = Path::new(&std::env::var("OUT_DIR").unwrap()).join("books.rs");
    fs::write(generated, out).expect("generar la lista de libros");
}
fn main() {
    books();
    let output = Path::new("target/web");
    // Only this build script owns target/web. Remove assets retired from the UI.
    if output.exists() {
        fs::remove_dir_all(output).unwrap();
    }
    copy_directory(Path::new("ui"), output);
    copy("../vendor/javascripts/codemirror.min.js", output);
    copy(
        "../vendor/stylesheets/codemirror/codemirror.min.css",
        output,
    );
    for file in [
        "haskell.min.js",
        "wollok.js",
        "prolog.js",
        "shell.min.js",
        "xml.min.js",
        "javascript.min.js",
        "css.min.js",
        "htmlmixed.min.js",
    ] {
        copy(
            Path::new("../vendor/javascripts/codemirror-modes").join(file),
            output,
        );
    }
    tauri_build::build();
    // Tauri embeds the Common Controls manifest in application binaries.
    // The native WebView test has a separate entry point and needs the same DLL version.
    if std::env::var("CARGO_CFG_TARGET_OS").as_deref() == Ok("windows")
        && std::env::var_os("CARGO_FEATURE_UI_TEST").is_some()
    {
        let resource =
            std::path::PathBuf::from(std::env::var_os("OUT_DIR").unwrap()).join("resource.lib");
        println!("cargo:rustc-link-arg-tests={}", resource.display());
    }
}
