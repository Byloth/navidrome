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

use discord::Presence;
#[cfg(windows)]
use player::Command;
use player::Track;
use serde::{Deserialize, Serialize};
use std::{fs, sync::Mutex};
use tauri::{
    ipc::CapabilityBuilder,
    webview::{NewWindowResponse, WebviewBuilder},
    window::WindowBuilder,
    AppHandle, Emitter, LogicalPosition, LogicalSize, Manager, Url, WebviewUrl, WindowEvent,
};
use tauri_plugin_opener::OpenerExt;
use tauri_plugin_window_state::StateFlags;

/// La finestra e le sue due viste.
const MAIN: &str = "main";
const TITLEBAR: &str = "titlebar";
const PAGE: &str = "page";
/// Altezza della barra del titolo, in pixel logici (come in titlebar.css).
const BAR_HEIGHT: f64 = 40.0;

struct State {
    presence: Presence,
    track: Mutex<Option<Track>>,
    /// Copertina del brano in corso: chiave del brano e file.
    #[cfg_attr(not(windows), allow(dead_code))]
    cover: Mutex<Option<(String, std::path::PathBuf)>>,
    /// Ultimo stato della pagina (Indietro/Avanti, colori), per la barra quando si apre dopo la pagina.
    page: Mutex<Option<PageState>>,
}

/// Dove si trova la pagina e com'è colorata la sua barra in alto: la barra del titolo si intona.
#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct PageState {
    back: bool,
    forward: bool,
    /// Colori CSS letti dalla pagina (sfondo e testi della sua barra, accento).
    colors: Option<std::collections::HashMap<String, String>>,
}

/// Cosa mostra la barra del titolo del brano in corso.
#[derive(Debug, Clone, Serialize)]
struct NowPlaying {
    title: String,
    artist: String,
    paused: bool,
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
        .manage(State {
            presence: Presence::start(),
            track: Mutex::default(),
            cover: Mutex::default(),
            page: Mutex::default(),
        })
        .invoke_handler(tauri::generate_handler![
            save_server,
            player_state,
            player_cover,
            page_state,
            titlebar_ready,
            titlebar_action,
            titlebar_menu
        ])
        .on_menu_event(|app, event| {
            let _ = titlebar_action(app.clone(), event.id().0.clone());
        })
        // la X chiude l'app (decisione utente 2026-12-23: niente icona nell'area di notifica)
        .setup(|app| Ok(open_window(app.handle())?))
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

    // Finestra senza la cornice di sistema: la barra del titolo è nostra (decisione utente 2026-12-23), con Indietro,
    // Avanti e il brano in corso. Sono due viste nella stessa finestra: la barra (pagina locale, con i permessi per
    // ridurre, ingrandire e chiudere) e sotto la pagina del server, che resta isolata come prima.
    let mut window = WindowBuilder::new(app, MAIN)
        .title("Navidrome")
        .inner_size(1280.0, 800.0)
        .min_inner_size(380.0, 560.0)
        .decorations(false)
        .shadow(true)
        .background_color(BACKGROUND);
    // la finestra "nuda" non prende da sola l'icona dell'app: sulla barra delle applicazioni comparirebbe un foglio
    if let Some(icon) = app.default_window_icon() {
        window = window.icon(icon.clone())?;
    }
    let window = window.build()?;
    let size = window.inner_size()?.to_logical::<f64>(window.scale_factor()?);

    let bar = with_browser_args(
        WebviewBuilder::new(TITLEBAR, WebviewUrl::App("titlebar.html".into())).background_color(BACKGROUND),
    );
    window.add_child(bar, LogicalPosition::new(0.0, 0.0), LogicalSize::new(size.width, BAR_HEIGHT))?;

    let (nav, popup) = (app.clone(), app.clone());
    let page = WebviewBuilder::new(PAGE, start)
        .background_color(BACKGROUND)
        .initialization_script(include_str!("bridge.js"))
        // Su Windows la finestra intercetta il trascinamento (per i file lasciati sopra di lei) e la pagina non riceve
        // più il drag and drop HTML: servirebbe, per esempio, a riordinare i brani di una playlist.
        .disable_drag_drop_handler()
        .on_document_title_changed(|webview, title| {
            let _ = webview.window().set_title(if title.is_empty() { "Navidrome" } else { &title });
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
    window.add_child(
        with_browser_args(page),
        LogicalPosition::new(0.0, BAR_HEIGHT),
        LogicalSize::new(size.width, (size.height - BAR_HEIGHT).max(0.0)),
    )?;

    // le due viste seguono la finestra: la barra resta alta BAR_HEIGHT, la pagina prende il resto
    let resized = window.clone();
    window.on_window_event(move |event| {
        if matches!(event, WindowEvent::Resized(_) | WindowEvent::ScaleFactorChanged { .. }) {
            layout(&resized);
        }
    });

    #[cfg(windows)]
    {
        let hwnd = window.hwnd()?.0;
        let (a, b) = (app.clone(), app.clone());
        media::init(hwnd, move |c| send(&a, c));
        taskbar::init(hwnd, move |c| send(&b, c));
    }
    Ok(())
}

const BACKGROUND: tauri::window::Color = tauri::window::Color(11, 16, 24, 255);

/// Le opzioni del motore web devono essere le stesse per tutte le viste: su Windows condividono lo stesso motore.
fn with_browser_args(builder: WebviewBuilder<tauri::Wry>) -> WebviewBuilder<tauri::Wry> {
    // Le prime tre sono quelle predefinite di Tauri, che altrimenti andrebbero perse. HardwareMediaKeyHandling spegne
    // i controlli multimediali del motore web, che farebbero doppione coi nostri; ElasticOverscroll l'effetto elastico degli
    // scorrimenti (decisione utente 2026-12-23). L'ultima opzione serve ai comandi
    // che arrivano da fuori (tastiera, schermata di blocco): per il browser non sono un clic sulla pagina.
    #[cfg(windows)]
    let builder = builder.additional_browser_args(
        "--disable-features=msWebOOUI,msPdfOOUI,msSmartScreenProtection,HardwareMediaKeyHandling,ElasticOverscroll \
         --autoplay-policy=no-user-gesture-required",
    );
    builder
}

fn layout(window: &tauri::Window) {
    let (Ok(size), Ok(scale)) = (window.inner_size(), window.scale_factor()) else { return };
    let size = size.to_logical::<f64>(scale);
    if let Some(bar) = window.app_handle().get_webview(TITLEBAR) {
        let _ = bar.set_size(LogicalSize::new(size.width, BAR_HEIGHT));
    }
    if let Some(page) = window.app_handle().get_webview(PAGE) {
        let _ = page.set_position(LogicalPosition::new(0.0, BAR_HEIGHT));
        let _ = page.set_size(LogicalSize::new(size.width, (size.height - BAR_HEIGHT).max(0.0)));
    }
}

/// La pagina del server può solo raccontare cosa suona e dove si trova: nient'altro dell'app le è accessibile.
fn allow_server(app: &AppHandle, server: &Url) -> tauri::Result<()> {
    app.add_capability(
        CapabilityBuilder::new("server")
            .local(false)
            .remote(format!("{}/*", server.origin().ascii_serialization()))
            .webview(PAGE)
            .permission("allow-player-state")
            .permission("allow-player-cover")
            .permission("allow-page-state"),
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

/// Esegue un comando nella pagina (dai controlli di Windows).
#[cfg(windows)]
fn send(app: &AppHandle, command: Command) {
    if let Some(page) = app.get_webview(PAGE) {
        let _ = page.eval(command.script());
    }
}

fn show(app: &AppHandle) {
    if let Some(window) = app.get_window(MAIN) {
        let _ = window.show();
        let _ = window.unminimize();
        let _ = window.set_focus();
    }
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
    config::save(&app, &config::Config { server: Some(server.clone()) })
        .map_err(|e| format!("Non riesco a salvare l'indirizzo ({e})."))?;
    allow_server(&app, &server).map_err(|e| e.to_string())?;
    let page = app.get_webview(PAGE).ok_or("Finestra non trovata.")?;
    page.navigate(server).map_err(|e| e.to_string())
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
    let _ = app.emit_to(TITLEBAR, "now-playing", now_playing(track.as_ref()));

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

fn now_playing(track: Option<&Track>) -> Option<NowPlaying> {
    track.map(|t| NowPlaying { title: t.title.clone(), artist: t.artist.clone(), paused: t.paused })
}

/// Dalla pagina del server: si può andare indietro o avanti? E i colori della sua barra.
#[tauri::command]
fn page_state(app: AppHandle, state: tauri::State<'_, State>, page: PageState) {
    let _ = app.emit_to(TITLEBAR, "page", &page);
    *state.page.lock().unwrap() = Some(page);
}

/// La barra del titolo si è aperta: le si manda quanto è già noto.
#[tauri::command]
fn titlebar_ready(state: tauri::State<'_, State>) -> (Option<PageState>, Option<NowPlaying>) {
    (state.page.lock().unwrap().clone(), now_playing(state.track.lock().unwrap().as_ref()))
}

/// Pulsanti e menu della barra del titolo.
#[tauri::command]
fn titlebar_action(app: AppHandle, action: String) -> Result<(), String> {
    let page = app.get_webview(PAGE).ok_or("Pagina non trovata.")?;
    match action.as_str() {
        "back" => page.eval("history.back()").map_err(|e| e.to_string()),
        "forward" => page.eval("history.forward()").map_err(|e| e.to_string()),
        "reload" => match config::load(&app).server {
            Some(server) => page.navigate(server),
            None => page.reload(),
        }
        .map_err(|e| e.to_string()),
        "server" => {
            config::save(&app, &config::Config::default()).map_err(|e| e.to_string())?;
            app.restart()
        }
        "about" => {
            let _ = app.opener().open_url("https://github.com/Byloth/navidrome", None::<&str>);
            Ok(())
        }
        _ => Err("Azione sconosciuta.".into()),
    }
}

/// Menu dell'app, aperto dalla barra del titolo sotto la sua icona (coordinate della barra, che sta in alto a sinistra).
#[tauri::command]
fn titlebar_menu(app: AppHandle, x: f64, y: f64) -> Result<(), String> {
    use tauri::menu::{Menu, MenuItem, PredefinedMenuItem};
    let item = |id: &str, text: &str, accel: Option<&str>| MenuItem::with_id(&app, id, text, true, accel);
    let version = app.package_info().version.to_string();
    let menu = Menu::with_items(
        &app,
        &[
            &item("reload", "Ricarica la pagina", Some("F5")).map_err(|e| e.to_string())?,
            &item("server", "Cambia server…", None).map_err(|e| e.to_string())?,
            &PredefinedMenuItem::separator(&app).map_err(|e| e.to_string())?,
            &item("about", &format!("Informazioni · v{version}"), None).map_err(|e| e.to_string())?,
        ],
    )
    .map_err(|e| e.to_string())?;
    let window = app.get_window(MAIN).ok_or("Finestra non trovata.")?;
    window.popup_menu_at(&menu, LogicalPosition::new(x, y)).map_err(|e| e.to_string())
}
