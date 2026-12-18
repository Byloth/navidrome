//! Pulsanti precedente / play-pausa / successivo nell'anteprima sulla barra delle applicazioni di Windows.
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
                TaskbarList, THBF_DISABLED, THBF_ENABLED, THBN_CLICKED, THB_FLAGS, THB_ICON, THB_TOOLTIP, THUMBBUTTON,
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
}

struct Toolbar {
    hwnd: HWND,
    list: ITaskbarList3,
    /// [icone chiare, icone scure]
    icons: [Icons; 2],
    status: Cell<Status>,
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
                },
                Icons {
                    previous: icon(include_bytes!("../icons/thumb-prev-dark.png")),
                    play: icon(include_bytes!("../icons/thumb-play-dark.png")),
                    pause: icon(include_bytes!("../icons/thumb-pause-dark.png")),
                    next: icon(include_bytes!("../icons/thumb-next-dark.png")),
                },
            ],
            status: Cell::new(Status::Empty),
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
    TOOLBAR.with(|t| {
        if let Some(toolbar) = t.get() {
            if toolbar.status.replace(status) != status {
                toolbar.refresh();
            }
        }
    });
}

const PREVIOUS: u32 = 1;
const TOGGLE: u32 = 2;
const NEXT: u32 = 3;

impl Toolbar {
    /// I pulsanti si aggiungono una volta sola per ogni pulsante della barra; poi si possono solo aggiornare.
    fn refresh(&self) {
        let icons = &self.icons[usize::from(light_taskbar())];
        let status = self.status.get();
        let (toggle_icon, toggle_tip) =
            if status == Status::Playing { (icons.pause, "Pausa") } else { (icons.play, "Riproduci") };
        let enabled = status != Status::Empty;
        let buttons = [
            button(PREVIOUS, icons.previous, "Precedente", enabled),
            button(TOGGLE, toggle_icon, toggle_tip, enabled),
            button(NEXT, icons.next, "Successivo", enabled),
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
