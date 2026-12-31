use std::{env, fs, path::PathBuf};

fn main() {
    let dir = PathBuf::from("src/db");
    println!("cargo:rerun-if-changed={}", dir.display());
    let mut files: Vec<_> = fs::read_dir(&dir)
        .expect("cannot read migrations directory")
        .map(|entry| entry.expect("invalid directory entry").path())
        .filter(|path| path.extension().is_some_and(|ext| ext == "sql"))
        .collect();
    files.sort();
    let mut generated = String::from("const MIGRATIONS: &[(&str, &str)] = &[\n");
    for path in files {
        let name = path
            .file_name()
            .unwrap()
            .to_str()
            .expect("invalid migration name");
        let full_path = path.canonicalize().expect("cannot resolve migration path");
        generated.push_str(&format!(
            "({name:?}, include_str!({:?})),\n",
            full_path.to_str().unwrap()
        ));
    }
    generated.push_str("];\n");
    fs::write(
        PathBuf::from(env::var_os("OUT_DIR").unwrap()).join("migrations.rs"),
        generated,
    )
    .expect("cannot generate migration list");
    tauri_build::build()
}
