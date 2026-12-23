//! Pulsanti nell'anteprima sulla barra delle applicazioni di Windows: precedente / play-pausa / successivo al centro,
//! cuoricino dei preferiti in fondo a destra.
#![allow(unsafe_code)]
use crate::player::{Command, Track};
use std::{
    cell::{Cell, OnceCell},
    ffi::c_void,
};
use windows::{
    core::w,
    Win32::{
        Foundation::{HWND, LPARAM, LRESULT, WPARAM},
        System::{
            Com::{CoCreateInstance, CLSCTX_INPROC_SERVER},
            Registry::{RegGetValueW, HKEY_CURRENT_USER, RRF_RT_REG_DWORD},
        },
        UI::{
            Shell::{
                DefSubclassProc, ITaskbarList3, SetCurrentProcessExplicitAppUserModelID, SetWindowSubclass,
                TaskbarList, THBF_DISABLED, THBF_ENABLED, THBF_NOBACKGROUND, THBF_NONINTERACTIVE, THBN_CLICKED,
                THB_FLAGS, THB_ICON, THB_TOOLTIP, THUMBBUTTON,
            },
            WindowsAndMessaging::{
                CreateIconFromResourceEx, RegisterWindowMessageW, HICON, LR_DEFAULTCOLOR, WM_COMMAND, WM_SETTINGCHANGE,
            },
        },
    },
};

/// Lo stesso identificativo che l'installer mette nel collegamento: così Windows sa nome e icona dell'app.
pub fn set_app_id() {
    // SAFETY: stringa costante terminata da zero
    unsafe {
        let _ = SetCurrentProcessExplicitAppUserModelID(w!("dev.byloth.navidrome"));
    }
}

#[derive(Clone, Copy, PartialEq)]
enum Status {
    Empty,
    Paused,
    Playing,
}

struct Icons {
    previous: HICON,
    play: HICON,
    pause: HICON,
    next: HICON,
    love: HICON,
    loved: HICON,
}

struct Toolbar {
    hwnd: HWND,
    list: ITaskbarList3,
    /// [icone chiare, icone scure]
    icons: [Icons; 2],
    status: Cell<Status>,
    /// Il brano in corso è tra i preferiti? `None`: non si sa (pulsante spento).
    starred: Cell<Option<bool>>,
    /// Icona trasparente dei posti vuoti.
    blank: HICON,
    added: Cell<bool>,
    /// Messaggio con cui Windows avvisa che il pulsante dell'app esiste (anche dopo un riavvio di Explorer).
    button_created: u32,
    on_command: Box<dyn Fn(Command)>,
}

thread_local!(static TOOLBAR: OnceCell<&'static Toolbar> = const { OnceCell::new() });

/// Da chiamare una volta, dal thread principale.
pub fn init(hwnd: *mut c_void, on_command: impl Fn(Command) + 'static) {
    let hwnd = HWND(hwnd);
    // SAFETY: finestra nostra, thread della finestra; `Toolbar` vive quanto il processo (Box::leak)
    unsafe {
        let Ok(list) = CoCreateInstance::<_, ITaskbarList3>(&TaskbarList, None, CLSCTX_INPROC_SERVER) else { return };
        if list.HrInit().is_err() {
            return;
        }
        let toolbar: &'static Toolbar = Box::leak(Box::new(Toolbar {
            hwnd,
            list,
            icons: [
                Icons {
                    previous: icon(include_bytes!("../icons/thumb-prev-light.png")),
                    play: icon(include_bytes!("../icons/thumb-play-light.png")),
                    pause: icon(include_bytes!("../icons/thumb-pause-light.png")),
                    next: icon(include_bytes!("../icons/thumb-next-light.png")),
                    love: icon(include_bytes!("../icons/thumb-love-light.png")),
                    loved: icon(include_bytes!("../icons/thumb-loved-light.png")),
                },
                Icons {
                    previous: icon(include_bytes!("../icons/thumb-prev-dark.png")),
                    play: icon(include_bytes!("../icons/thumb-play-dark.png")),
                    pause: icon(include_bytes!("../icons/thumb-pause-dark.png")),
                    next: icon(include_bytes!("../icons/thumb-next-dark.png")),
                    love: icon(include_bytes!("../icons/thumb-love-dark.png")),
                    loved: icon(include_bytes!("../icons/thumb-loved-dark.png")),
                },
            ],
            status: Cell::new(Status::Empty),
            starred: Cell::new(None),
            blank: icon(include_bytes!("../icons/thumb-blank.png")),
            added: Cell::new(false),
            button_created: RegisterWindowMessageW(w!("TaskbarButtonCreated")),
            on_command: Box::new(on_command),
        }));
        let _ = SetWindowSubclass(hwnd, Some(subclass), 1, std::ptr::from_ref(toolbar) as usize);
        TOOLBAR.with(|t| t.set(toolbar).ok());
        toolbar.refresh(); // se il pulsante esiste già, il messaggio è passato prima di noi
    }
}

pub fn update(track: Option<&Track>) {
    let status = match track {
        None => Status::Empty,
        Some(t) if t.paused => Status::Paused,
        Some(_) => Status::Playing,
    };
    let starred = track.and_then(|t| t.starred);
    TOOLBAR.with(|t| {
        if let Some(toolbar) = t.get() {
            let changed = toolbar.status.replace(status) != status;
            if toolbar.starred.replace(starred) != starred || changed {
                toolbar.refresh();
            }
        }
    });
}

const PREVIOUS: u32 = 1;
const TOGGLE: u32 = 2;
const NEXT: u32 = 3;
const LOVE: u32 = 4;
const SPACERS: [u32; 3] = [11, 12, 13];

impl Toolbar {
    /// I pulsanti si aggiungono una volta sola per ogni pulsante della barra; poi si possono solo aggiornare.
    fn refresh(&self) {
        let icons = &self.icons[usize::from(light_taskbar())];
        let status = self.status.get();
        let (toggle_icon, toggle_tip) =
            if status == Status::Playing { (icons.pause, "Pausa") } else { (icons.play, "Riproduci") };
        let enabled = status != Status::Empty;
        let starred = self.starred.get().filter(|_| enabled);
        let (love_icon, love_tip) = match starred {
            Some(true) => (icons.loved, "Rimuovi dai preferiti"),
            _ => (icons.love, "Aggiungi ai preferiti"),
        };
        // Windows mette i pulsanti in fila, centrati sotto l'anteprima, e non permette di spostarli. Con sette posti
        // (il massimo) e tre posti vuoti, play/pausa resta esattamente al centro e il cuoricino va in fondo a destra:
        // [vuoto] [vuoto] [precedente] [play/pausa] [successivo] [vuoto] [cuoricino]
        let buttons = [
            spacer(SPACERS[0], self.blank),
            spacer(SPACERS[1], self.blank),
            button(PREVIOUS, icons.previous, "Precedente", enabled),
            button(TOGGLE, toggle_icon, toggle_tip, enabled),
            button(NEXT, icons.next, "Successivo", enabled),
            spacer(SPACERS[2], self.blank),
            button(LOVE, love_icon, love_tip, starred.is_some()),
        ];
        // SAFETY: interfaccia COM e finestra valide, stesso thread
        unsafe {
            if self.added.get() {
                let _ = self.list.ThumbBarUpdateButtons(self.hwnd, &buttons);
            } else {
                self.added.set(self.list.ThumbBarAddButtons(self.hwnd, &buttons).is_ok());
            }
        }
    }
}

fn button(id: u32, icon: HICON, tip: &str, enabled: bool) -> THUMBBUTTON {
    let mut b = THUMBBUTTON {
        dwMask: THB_ICON | THB_TOOLTIP | THB_FLAGS,
        iId: id,
        hIcon: icon,
        dwFlags: if enabled { THBF_ENABLED } else { THBF_DISABLED },
        ..Default::default()
    };
    // l'ultimo elemento resta zero: fine della stringa
    for (to, from) in b.szTip.iter_mut().take(259).zip(tip.encode_utf16()) {
        *to = from;
    }
    b
}

/// Posto vuoto: niente sfondo al passaggio del mouse, non cliccabile.
fn spacer(id: u32, icon: HICON) -> THUMBBUTTON {
    THUMBBUTTON {
        dwMask: THB_ICON | THB_FLAGS,
        iId: id,
        hIcon: icon,
        dwFlags: THBF_DISABLED | THBF_NOBACKGROUND | THBF_NONINTERACTIVE,
        ..Default::default()
    }
}

/// # Safety
/// Solo da chiamare con un PNG valido.
unsafe fn icon(png: &[u8]) -> HICON {
    // 0x0003_0000: versione del formato icona richiesta dall'API
    unsafe { CreateIconFromResourceEx(png, true, 0x0003_0000, 32, 32, LR_DEFAULTCOLOR) }.unwrap_or_default()
}

/// La barra delle applicazioni è chiara? (impostazione di Windows, separata dal tema delle app)
fn light_taskbar() -> bool {
    let mut value = 0u32;
    let mut size = 4u32;
    // SAFETY: buffer da 4 byte per un DWORD
    let read = unsafe {
        RegGetValueW(
            HKEY_CURRENT_USER,
            w!("Software\\Microsoft\\Windows\\CurrentVersion\\Themes\\Personalize"),
            w!("SystemUsesLightTheme"),
            RRF_RT_REG_DWORD,
            None,
            Some((&raw mut value).cast()),
            Some(&raw mut size),
        )
    };
    read.is_ok() && value == 1
}

unsafe extern "system" fn subclass(hwnd: HWND, msg: u32, w: WPARAM, l: LPARAM, _id: usize, data: usize) -> LRESULT {
    // SAFETY: `data` è il `Toolbar` statico passato a SetWindowSubclass
    let toolbar = unsafe { &*(data as *const Toolbar) };
    if msg == toolbar.button_created {
        toolbar.added.set(false);
        toolbar.refresh();
    } else if msg == WM_SETTINGCHANGE {
        toolbar.refresh(); // tema chiaro/scuro cambiato
    } else if msg == WM_COMMAND && (w.0 >> 16) & 0xffff == THBN_CLICKED as usize {
        let command = match u32::try_from(w.0 & 0xffff) {
            Ok(PREVIOUS) => Some(Command::Previous),
            Ok(TOGGLE) => Some(Command::Toggle),
            Ok(NEXT) => Some(Command::Next),
            Ok(LOVE) => Some(Command::Love),
            _ => None,
        };
        if let Some(command) = command {
            (toolbar.on_command)(command);
            return LRESULT(0);
        }
    }
    // SAFETY: inoltro standard alla procedura precedente
    unsafe { DefSubclassProc(hwnd, msg, w, l) }
}
