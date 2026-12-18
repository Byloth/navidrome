//! Navidrome in una finestra, con i controlli multimediali di sistema e lo stato su Discord.
//! La pagina è quella del server; `bridge.js` racconta cosa suona e riceve i comandi.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod config;
mod discord;
#[cfg(windows)]
mod media;
mod player;
#[cfg(windows)]
mod taskbar;

use config::Config;
use discord::Presence;
use player::{Command, Track};
use std::{fs, sync::Mutex};
use tauri::{
    ipc::CapabilityBuilder,
    menu::{Menu, MenuItem, PredefinedMenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    webview::NewWindowResponse,
    AppHandle, Manager, Url, WebviewUrl, WebviewWindowBuilder, WindowEvent,
};
use tauri_plugin_opener::OpenerExt;
use tauri_plugin_window_state::StateFlags;

const MAIN: &str = "main";

struct State {
    presence: Presence,
    track: Mutex<Option<Track>>,
    /// Copertina del brano in corso: chiave del brano e file.
    #[cfg_attr(not(windows), allow(dead_code))]
    cover: Mutex<Option<(String, std::path::PathBuf)>>,
}

fn main() {
    #[cfg(windows)]
    taskbar::set_app_id();

    tauri::Builder::default()
        // per primo: un secondo avvio riporta in vista la finestra già aperta
        .plugin(tauri_plugin_single_instance::init(|app, _, _| show(app)))
        .plugin(tauri_plugin_opener::init())
        .plugin(
            tauri_plugin_window_state::Builder::new()
                .with_state_flags(StateFlags::SIZE | StateFlags::POSITION | StateFlags::MAXIMIZED)
                .build(),
        )
        .manage(State { presence: Presence::start(), track: Mutex::default(), cover: Mutex::default() })
        .invoke_handler(tauri::generate_handler![save_server, player_state, player_cover])
        .on_window_event(|window, event| {
            // la X riduce nell'area di notifica: la musica continua. "Esci" è nel menu dell'icona
            if let WindowEvent::CloseRequested { api, .. } = event {
                api.prevent_close();
                let _ = window.hide();
            }
        })
        .setup(|app| {
            let app = app.handle();
            open_window(app)?;
            tray(app)?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("avvio dell'app");
}

fn open_window(app: &AppHandle) -> tauri::Result<()> {
    let server = config::load(app).server;
    let start = match &server {
        Some(url) => {
            allow_server(app, url)?;
            WebviewUrl::External(url.clone())
        }
        None => WebviewUrl::App("index.html".into()),
    };

    let (nav, popup) = (app.clone(), app.clone());
    let builder = WebviewWindowBuilder::new(app, MAIN, start)
        .title("Navidrome")
        .inner_size(1280.0, 800.0)
        .min_inner_size(380.0, 560.0)
        .background_color(tauri::window::Color(11, 16, 24, 255))
        .initialization_script(include_str!("bridge.js"))
        .on_document_title_changed(|window, title| {
            let _ = window.set_title(if title.is_empty() { "Navidrome" } else { &title });
        })
        // nella finestra resta solo il proprio server; tutto il resto si apre nel browser
        .on_navigation(move |url| {
            let inside = is_local(url) || config::load(&nav).server.is_some_and(|s| s.origin() == url.origin());
            if !inside {
                open_external(&nav, url);
            }
            inside
        })
        .on_new_window(move |url, _| {
            open_external(&popup, &url);
            NewWindowResponse::Deny
        });

    // Le prime tre sono quelle predefinite di Tauri, che altrimenti andrebbero perse. HardwareMediaKeyHandling spegne
    // i controlli multimediali del motore web, che farebbero doppione coi nostri. L'ultima opzione serve ai comandi
    // che arrivano da fuori (tastiera, schermata di blocco): per il browser non sono un clic sulla pagina.
    #[cfg(windows)]
    let builder = builder.additional_browser_args(
        "--disable-features=msWebOOUI,msPdfOOUI,msSmartScreenProtection,HardwareMediaKeyHandling \
         --autoplay-policy=no-user-gesture-required",
    );
    let window = builder.build()?;

    #[cfg(windows)]
    {
        let hwnd = window.hwnd()?.0;
        let (a, b) = (app.clone(), app.clone());
        media::init(hwnd, move |c| send(&a, c));
        taskbar::init(hwnd, move |c| send(&b, c));
    }
    let _ = window;
    Ok(())
}

/// La pagina del server può solo raccontare cosa suona: nient'altro dell'app le è accessibile.
fn allow_server(app: &AppHandle, server: &Url) -> tauri::Result<()> {
    app.add_capability(
        CapabilityBuilder::new("server")
            .local(false)
            .remote(format!("{}/*", server.origin().ascii_serialization()))
            .window(MAIN)
            .permission("allow-player-state")
            .permission("allow-player-cover"),
    )
}

fn is_local(url: &Url) -> bool {
    url.scheme() == "tauri" || url.host_str() == Some("tauri.localhost") || url.as_str() == "about:blank"
}

fn open_external(app: &AppHandle, url: &Url) {
    if matches!(url.scheme(), "http" | "https" | "mailto") {
        let _ = app.opener().open_url(url.as_str(), None::<&str>);
    }
}

fn send(app: &AppHandle, command: Command) {
    if let Some(window) = app.get_webview_window(MAIN) {
        let _ = window.eval(command.script());
    }
}

fn show(app: &AppHandle) {
    if let Some(window) = app.get_webview_window(MAIN) {
        let _ = window.show();
        let _ = window.unminimize();
        let _ = window.set_focus();
    }
}

fn tray(app: &AppHandle) -> tauri::Result<()> {
    let item = |id: &str, text: &str| MenuItem::with_id(app, id, text, true, None::<&str>);
    let separator = || PredefinedMenuItem::separator(app);
    let menu = Menu::with_items(
        app,
        &[
            &item("open", "Apri Navidrome")?,
            &separator()?,
            &item("toggle", "Riproduci / Pausa")?,
            &item("previous", "Precedente")?,
            &item("next", "Successivo")?,
            &separator()?,
            &item("reload", "Ricarica la pagina")?,
            &item("server", "Cambia server…")?,
            &separator()?,
            &item("quit", "Esci")?,
        ],
    )?;
    let mut builder = TrayIconBuilder::with_id("tray")
        .tooltip("Navidrome")
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| match event.id().as_ref() {
            "open" => show(app),
            "toggle" => send(app, Command::Toggle),
            "previous" => send(app, Command::Previous),
            "next" => send(app, Command::Next),
            "reload" => {
                if let Some(window) = app.get_webview_window(MAIN) {
                    let _ = match config::load(app).server {
                        Some(server) => window.navigate(server),
                        None => window.reload(),
                    };
                }
            }
            "server" => {
                if config::save(app, &Config::default()).is_ok() {
                    app.restart();
                }
            }
            "quit" => app.exit(0),
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = event {
                show(tray.app_handle());
            }
        });
    if let Some(icon) = app.default_window_icon() {
        builder = builder.icon(icon.clone());
    }
    builder.build(app)?;
    Ok(())
}

/// Dalla pagina iniziale: controlla che l'indirizzo sia davvero un Navidrome, lo ricorda e lo apre.
#[tauri::command]
async fn save_server(app: AppHandle, address: String) -> Result<(), String> {
    let server = config::parse_server(&address).ok_or("L'indirizzo non è valido.")?;
    let page = server.join("app/").map_err(|_| "L'indirizzo non è valido.")?;
    let body = tauri::async_runtime::spawn_blocking(move || {
        discord::agent().get(page.as_str()).call()?.body_mut().read_to_string()
    })
    .await
    .map_err(|e| e.to_string())?
    .map_err(|e| format!("Il server non risponde ({e})."))?;
    if !body.contains("__APP_CONFIG__") {
        return Err("A questo indirizzo non c'è un server Navidrome.".into());
    }
    config::save(&app, &Config { server: Some(server.clone()) })
        .map_err(|e| format!("Non riesco a salvare l'indirizzo ({e})."))?;
    allow_server(&app, &server).map_err(|e| e.to_string())?;
    let window = app.get_webview_window(MAIN).ok_or("Finestra non trovata.")?;
    window.navigate(server).map_err(|e| e.to_string())
}

/// Cosa sta suonando (`None`: niente). Chiamato a ogni play, pausa, salto o cambio di brano.
#[tauri::command]
fn player_state(app: AppHandle, state: tauri::State<'_, State>, track: Option<Track>) {
    let mut current = state.track.lock().unwrap();
    if *current == track {
        return;
    }
    state.presence.update(track.as_ref());
    current.clone_from(&track);
    drop(current);

    #[cfg(windows)]
    {
        let handle = app.clone();
        let _ = app.run_on_main_thread(move || {
            if let Some(t) = &track {
                media::metadata(t, &cover_path(&handle, &t.key));
            }
            media::playback(track.as_ref());
            taskbar::update(track.as_ref());
        });
    }
    #[cfg(not(windows))]
    let _ = app;
}

/// La copertina del brano (JPEG in base64), per i controlli di Windows.
#[tauri::command]
fn player_cover(app: AppHandle, state: tauri::State<'_, State>, key: String, data: &str) -> Result<(), String> {
    use base64::Engine;
    let bytes = base64::engine::general_purpose::STANDARD.decode(data).map_err(|e| e.to_string())?;
    if !bytes.starts_with(&[0xff, 0xd8]) {
        return Err("non è un JPEG".into());
    }
    let dir = app.path().app_cache_dir().map_err(|e| e.to_string())?.join("covers");
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let mut cover = state.cover.lock().unwrap();
    // due file alternati: Windows può tenere aperto quello in uso
    let name = if cover.as_ref().is_some_and(|(_, p)| p.ends_with("a.jpg")) { "b.jpg" } else { "a.jpg" };
    let path = dir.join(name);
    fs::write(&path, bytes).map_err(|e| e.to_string())?;
    *cover = Some((key, path));
    drop(cover);

    #[cfg(windows)]
    {
        let track = state.track.lock().unwrap().clone();
        let handle = app.clone();
        let _ = app.run_on_main_thread(move || {
            if let Some(t) = &track {
                media::metadata(t, &cover_path(&handle, &t.key));
            }
        });
    }
    Ok(())
}

/// Il file della copertina, se è quella del brano in corso; altrimenti l'icona dell'app.
#[cfg(windows)]
fn cover_path(app: &AppHandle, key: &str) -> std::path::PathBuf {
    if let Some((k, path)) = app.state::<State>().cover.lock().unwrap().as_ref() {
        if k == key {
            return path.clone();
        }
    }
    let fallback = app.path().app_cache_dir().unwrap_or_default().join("icon.png");
    if !fallback.exists() {
        if let Some(dir) = fallback.parent() {
            let _ = fs::create_dir_all(dir);
        }
        let _ = fs::write(&fallback, include_bytes!("../icons/128x128@2x.png"));
    }
    fallback
}
