//! Il brano in riproduzione, come lo racconta la pagina (bridge.js).
use serde::Deserialize;

#[derive(Debug, Clone, PartialEq, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Track {
    /// Identifica il brano: serve ad abbinare la copertina, che arriva dopo.
    pub key: String,
    pub title: String,
    pub artist: String,
    pub album: String,
    /// Secondi; 0 per le radio.
    pub duration: f64,
    pub position: f64,
    pub paused: bool,
    pub mbz_album_id: Option<String>,
    pub mbz_release_group_id: Option<String>,
    /// Tra i preferiti? `None` se non si può dire (radio, server che non risponde).
    #[serde(default)]
    pub starred: Option<bool>,
}

#[derive(Debug, Clone, Copy)]
#[cfg_attr(not(windows), allow(dead_code))] // alcuni arrivano solo dai controlli di Windows
pub enum Command {
    Play,
    Pause,
    Toggle,
    Previous,
    Next,
    /// Posizione assoluta, in secondi.
    Seek(f64),
    /// Spostamento relativo, in secondi.
    Skip(f64),
    /// Aggiunge o toglie il brano in corso dai preferiti.
    Love,
}

#[cfg_attr(not(windows), allow(dead_code))] // i comandi arrivano solo dai controlli di Windows
impl Command {
    /// La chiamata da eseguire nella pagina.
    pub fn script(self) -> String {
        let args = match self {
            Self::Play => "'play'".into(),
            Self::Pause => "'pause'".into(),
            Self::Toggle => "'toggle'".into(),
            Self::Previous => "'previous'".into(),
            Self::Next => "'next'".into(),
            Self::Seek(s) => format!("'seek', {s}"),
            Self::Skip(s) => format!("'skip', {s}"),
            Self::Love => "'love'".into(),
        };
        format!("window.__navidromeApp?.command({args})")
    }
}
