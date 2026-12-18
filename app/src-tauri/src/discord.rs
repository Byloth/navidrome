//! Stato su Discord, tramite il canale locale del client desktop: nessun token, nessun accesso all'account.
//! In pausa lo stato si toglie. Tutto avviene in un thread a parte: se Discord è chiuso, l'app non se ne accorge.
use crate::player::Track;
use discord_rich_presence::{
    activity::{Activity, ActivityType, Assets, Timestamps},
    DiscordIpc, DiscordIpcClient,
};
use std::{
    collections::HashMap,
    sync::mpsc::{self, Receiver, RecvTimeoutError, Sender},
    thread,
    time::{Duration, Instant, SystemTime, UNIX_EPOCH},
};

/// Applicazione Discord "Byloth's Music". È un identificativo pubblico, non un segreto.
const APP_ID: &str = "1580959091625431284";
/// Ogni quanto si ritenta se Discord è chiuso, e si ripete lo stato (così ricompare se Discord viene riavviato).
const REFRESH: Duration = Duration::from_secs(15);
/// Discord limita gli aggiornamenti: quelli ravvicinati (salti, cambi di brano rapidi) si accorpano.
const SETTLE: Duration = Duration::from_millis(1200);

#[derive(Clone)]
pub struct Presence(Sender<Option<Track>>);

impl Presence {
    pub fn start() -> Self {
        let (tx, rx) = mpsc::channel();
        thread::Builder::new().name("discord".into()).spawn(move || run(&rx)).expect("thread di Discord");
        Self(tx)
    }

    pub fn update(&self, track: Option<&Track>) {
        let _ = self.0.send(track.filter(|t| !t.paused).cloned());
    }
}

/// Un brano in riproduzione e l'istante in cui lo abbiamo saputo (per calcolare l'inizio).
type Playing = Option<(Track, SystemTime)>;

fn run(rx: &Receiver<Option<Track>>) {
    let mut client: Option<DiscordIpcClient> = None;
    let mut covers = Covers::default();
    let mut current: Playing = None;
    loop {
        match rx.recv_timeout(REFRESH) {
            Ok(track) => {
                current = track.map(|t| (t, SystemTime::now()));
                // tra un brano e l'altro il player passa per una pausa di un istante: si aspetta che si assesti,
                // altrimenti lo stato sparirebbe e riapparirebbe a ogni cambio
                let until = Instant::now() + SETTLE;
                while let Ok(t) = rx.recv_timeout(until.saturating_duration_since(Instant::now())) {
                    current = t.map(|t| (t, SystemTime::now()));
                }
            }
            Err(RecvTimeoutError::Timeout) if current.is_none() => continue,
            Err(RecvTimeoutError::Timeout) => {}
            Err(RecvTimeoutError::Disconnected) => return,
        }
        if client.is_none() {
            if current.is_none() {
                continue;
            }
            let mut c = DiscordIpcClient::new(APP_ID);
            if c.connect().is_ok() {
                client = Some(c);
            }
        }
        if let Some(c) = client.as_mut() {
            if publish(c, current.as_ref(), &mut covers).is_err() {
                client = None; // Discord chiuso: si riprova al prossimo giro
            }
        }
    }
}

fn publish(
    client: &mut DiscordIpcClient,
    playing: Option<&(Track, SystemTime)>,
    covers: &mut Covers,
) -> Result<(), discord_rich_presence::error::Error> {
    match playing {
        None => client.clear_activity()?,
        Some((track, seen)) => {
            let cover = covers.url(track);
            let (title, artist, album) = (fit(&track.title), fit(&track.artist), fit(&track.album));
            let mut activity = Activity::new().activity_type(ActivityType::Listening).details(title);
            if !track.artist.is_empty() {
                activity = activity.state(artist);
            }
            let mut assets = Assets::new();
            if !track.album.is_empty() {
                assets = assets.large_text(album);
            }
            if let Some(url) = cover {
                assets = assets.large_image(url);
            }
            activity = activity.assets(assets);
            let seen = seen.duration_since(UNIX_EPOCH).unwrap_or_default().as_secs_f64();
            let start = seen - track.position;
            let mut times = Timestamps::new().start(millis(start));
            if track.duration > 0.0 {
                times = times.end(millis(start + track.duration));
            }
            client.set_activity(activity.timestamps(times))?;
        }
    }
    client.recv().map(|_| ())
}

#[allow(clippy::cast_possible_truncation)]
fn millis(seconds: f64) -> i64 {
    (seconds * 1000.0) as i64
}

/// Discord accetta testi da 2 a 128 caratteri.
fn fit(text: &str) -> String {
    let text = text.trim();
    match text.chars().count() {
        0 | 1 => format!("{text}\u{200b}\u{200b}"),
        2..=128 => text.to_owned(),
        _ => text.chars().take(127).chain(['…']).collect(),
    }
}

/// Copertine dal Cover Art Archive, che è pubblico: gli indirizzi del proprio server conterrebbero le credenziali.
#[derive(Default)]
struct Covers(HashMap<String, Option<String>>);

impl Covers {
    fn url(&mut self, track: &Track) -> Option<String> {
        let candidates = [("release", &track.mbz_album_id), ("release-group", &track.mbz_release_group_id)];
        for (kind, id) in candidates {
            let Some(id) = id.as_deref().filter(|id| is_mbid(id)) else { continue };
            let url = format!("https://coverartarchive.org/{kind}/{id}/front-500");
            let found = if let Some(known) = self.0.get(&url) {
                known.clone()
            } else {
                // errore di rete: non si ricorda, si riprova al prossimo giro
                let Ok(exists) = exists(&url) else { continue };
                let found = exists.then(|| url.clone());
                self.0.insert(url, found.clone());
                found
            };
            if found.is_some() {
                return found;
            }
        }
        None
    }
}

fn is_mbid(id: &str) -> bool {
    id.len() == 36 && id.bytes().all(|b| b.is_ascii_hexdigit() || b == b'-')
}

/// L'archivio risponde con un rinvio all'immagine se c'è, con 404 se manca.
fn exists(url: &str) -> Result<bool, ureq::Error> {
    let response = agent().head(url).call()?;
    Ok(response.status().is_success() || response.status().is_redirection())
}

pub fn agent() -> ureq::Agent {
    let tls = ureq::tls::TlsConfig::builder().provider(ureq::tls::TlsProvider::NativeTls).build();
    ureq::Agent::config_builder()
        .tls_config(tls)
        .timeout_global(Some(Duration::from_secs(6)))
        .max_redirects(0)
        .max_redirects_will_error(false)
        .http_status_as_error(false)
        .user_agent("navidrome-app")
        .build()
        .into()
}

#[cfg(test)]
mod tests {
    use super::{fit, is_mbid};

    #[test]
    fn testi() {
        assert_eq!(fit("Closer"), "Closer");
        assert_eq!(fit("X").chars().count(), 3);
        assert_eq!(fit(&"à".repeat(300)).chars().count(), 128);
    }

    #[test]
    fn identificativi() {
        assert!(is_mbid("26d64e29-553f-47b2-9cf5-4f8163485d5e"));
        assert!(!is_mbid("../../../etc/passwd/aaaaaaaaaaaaaaaaa"));
    }
}
