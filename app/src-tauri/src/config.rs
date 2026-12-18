//! Configurazione: solo l'indirizzo del server. Le credenziali restano nella sessione della pagina.
use serde::{Deserialize, Serialize};
use std::{fs, io, path::PathBuf};
use tauri::{AppHandle, Manager, Url};

#[derive(Debug, Default, Serialize, Deserialize)]
pub struct Config {
    pub server: Option<Url>,
}

fn path(app: &AppHandle) -> Option<PathBuf> {
    Some(app.path().app_config_dir().ok()?.join("config.json"))
}

/// Indirizzo deciso quando l'app è stata compilata, con la variabile d'ambiente `NAVIDROME_SERVER` (vedi build.rs).
fn preset() -> Option<Url> {
    option_env!("NAVIDROME_SERVER").and_then(parse_server)
}

/// Senza configurazione vale l'indirizzo deciso in compilazione, se c'è. Con "Cambia server" la configurazione esiste
/// ma è vuota: in quel caso si chiede sempre.
pub fn load(app: &AppHandle) -> Config {
    path(app)
        .and_then(|p| fs::read(p).ok())
        .and_then(|b| serde_json::from_slice(&b).ok())
        .unwrap_or_else(|| Config { server: preset() })
}

pub fn save(app: &AppHandle, config: &Config) -> io::Result<()> {
    let path = path(app).ok_or(io::ErrorKind::NotFound)?;
    if let Some(dir) = path.parent() {
        fs::create_dir_all(dir)?;
    }
    fs::write(path, serde_json::to_vec_pretty(config)?)
}

/// `music.esempio.it` → `https://music.esempio.it/` (senza schema si assume https).
pub fn parse_server(input: &str) -> Option<Url> {
    let input = input.trim();
    let full = if input.contains("://") { input.to_owned() } else { format!("https://{input}") };
    let mut url = Url::parse(&full).ok()?;
    if !matches!(url.scheme(), "http" | "https") || url.host_str().is_none() || !url.username().is_empty() {
        return None;
    }
    // incollato dalla barra degli indirizzi: via /app e ciò che segue, resta l'eventuale percorso base
    url.set_fragment(None);
    url.set_query(None);
    let base = url.path().split("/app").next().unwrap_or("").trim_end_matches('/').to_owned();
    url.set_path(&format!("{base}/"));
    Some(url)
}

#[cfg(test)]
mod tests {
    use super::parse_server;

    #[test]
    fn indirizzi() {
        let p = |s| parse_server(s).map(|u| u.to_string());
        assert_eq!(p("music.esempio.it").as_deref(), Some("https://music.esempio.it/"));
        assert_eq!(p(" http://192.168.1.5:4533 ").as_deref(), Some("http://192.168.1.5:4533/"));
        assert_eq!(p("https://esempio.it/musica/app/#/album/all").as_deref(), Some("https://esempio.it/musica/"));
        assert_eq!(p("https://tizio:segreto@esempio.it"), None);
        assert_eq!(p("file:///etc/passwd"), None);
        assert_eq!(p(""), None);
    }
}
