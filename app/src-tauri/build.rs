fn main() {
    // Facoltativa: NAVIDROME_SERVER=https://music.esempio.it → l'app si apre già su quel server, senza chiederlo
    println!("cargo:rerun-if-env-changed=NAVIDROME_SERVER");
    if let Ok(server) = std::env::var("NAVIDROME_SERVER") {
        assert!(
            server.is_empty() || server.starts_with("https://") || server.starts_with("http://"),
            "NAVIDROME_SERVER deve cominciare con https:// o http:// (ora è \"{server}\")"
        );
    }

    // Solo questi comandi esistono, e ognuno va permesso esplicitamente (capabilities/ e src/main.rs)
    tauri_build::try_build(tauri_build::Attributes::new().app_manifest(tauri_build::AppManifest::new().commands(&[
        "save_server",
        "player_state",
        "player_cover",
        "page_state",
        "titlebar_ready",
        "titlebar_action",
        "titlebar_menu",
    ])))
    .expect("build di Tauri non riuscita");
}
