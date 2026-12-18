fn main() {
    // Solo questi comandi esistono, e ognuno va permesso esplicitamente (capabilities/ e src/main.rs)
    tauri_build::try_build(tauri_build::Attributes::new().app_manifest(tauri_build::AppManifest::new().commands(&[
        "save_server",
        "player_state",
        "player_cover",
    ])))
    .expect("build di Tauri non riuscita");
}
