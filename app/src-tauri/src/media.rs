//! Controlli multimediali di Windows (schermata di blocco, riquadro del volume, tasti della tastiera).
//! Sono nostri e non del motore web, che li mostrerebbe senza il nome dell'app. Si usa solo dal thread principale.
use crate::player::{Command, Track};
use souvlaki::{
    MediaControlEvent, MediaControls, MediaMetadata, MediaPlayback, MediaPosition, PlatformConfig, SeekDirection,
};
use std::{cell::RefCell, ffi::c_void, path::Path, time::Duration};

thread_local!(static CONTROLS: RefCell<Option<MediaControls>> = const { RefCell::new(None) });

pub fn init(hwnd: *mut c_void, on_command: impl Fn(Command) + Send + 'static) {
    let config = PlatformConfig { dbus_name: "navidrome", display_name: "Navidrome", hwnd: Some(hwnd) };
    let Ok(mut controls) = MediaControls::new(config) else { return };
    let attached = controls.attach(move |event| {
        let command = match event {
            MediaControlEvent::Play => Command::Play,
            MediaControlEvent::Pause | MediaControlEvent::Stop => Command::Pause,
            MediaControlEvent::Toggle => Command::Toggle,
            MediaControlEvent::Next => Command::Next,
            MediaControlEvent::Previous => Command::Previous,
            MediaControlEvent::SetPosition(MediaPosition(p)) => Command::Seek(p.as_secs_f64()),
            MediaControlEvent::Seek(SeekDirection::Forward) => Command::Skip(10.0),
            MediaControlEvent::Seek(SeekDirection::Backward) => Command::Skip(-10.0),
            _ => return,
        };
        on_command(command);
    });
    if attached.is_ok() {
        CONTROLS.set(Some(controls));
    }
}

/// `cover` è sempre presente (l'icona, se manca): altrimenti resterebbe quella del brano precedente.
pub fn metadata(track: &Track, cover: &Path) {
    with(|c| {
        let url = format!("file://{}", cover.display());
        let _ = c.set_metadata(MediaMetadata {
            title: Some(&track.title),
            artist: Some(&track.artist),
            album: Some(&track.album),
            cover_url: Some(&url),
            duration: seconds(track.duration),
        });
    });
}

pub fn playback(track: Option<&Track>) {
    with(|c| {
        let _ = c.set_playback(match track {
            None => MediaPlayback::Stopped,
            Some(t) => {
                let progress = seconds(t.position).map(MediaPosition);
                if t.paused {
                    MediaPlayback::Paused { progress }
                } else {
                    MediaPlayback::Playing { progress }
                }
            }
        });
    });
}

fn seconds(s: f64) -> Option<Duration> {
    Duration::try_from_secs_f64(s).ok()
}

fn with(f: impl FnOnce(&mut MediaControls)) {
    CONTROLS.with_borrow_mut(|c| c.as_mut().map(f));
}
