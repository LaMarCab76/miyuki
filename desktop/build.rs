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
fn main() {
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
