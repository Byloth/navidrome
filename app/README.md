# App desktop per Navidrome (Windows e Linux)

Apre il proprio server [Navidrome](https://www.navidrome.org/) in una finestra e lo integra con il sistema e con Discord.

**[Scarica l'ultima versione](https://github.com/Byloth/navidrome/releases/latest)**

> **Non ufficiale**: non è affiliata al progetto Navidrome. Nome e logo appartengono al progetto originale.

- **Pagina del server**: si vede quella del server, quindi temi e aggiornamenti arrivano da lì. Funziona anche con un
  Navidrome non modificato.
- **Controlli multimediali**: schermata di blocco, riquadro del volume e tasti della tastiera.
- **Barra delle applicazioni** (Windows): precedente, play/pausa e successivo nell'anteprima della finestra.
- **Discord**: titolo, artista, album e avanzamento mentre si ascolta **da quest'app**. In pausa lo stato si toglie.
- **Area di notifica**: la X riduce l'app accanto all'orologio e la musica continua. "Esci" è nel menu dell'icona.

## Compilare su Windows

In PowerShell. Gli strumenti si installano **una volta sola** (Visual Studio Build Tools occupa qualche GB):

```powershell
winget install --id Git.Git -e
winget install --id Rustlang.Rustup -e
winget install --id Microsoft.VisualStudio.2022.BuildTools -e --override "--wait --passive --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended"
```

Poi si apre una **nuova** finestra di PowerShell, perché trovi i programmi appena installati:

```powershell
rustup default stable-msvc
cargo install tauri-cli --version "^2" --locked
git clone https://github.com/Byloth/navidrome.git
cd navidrome\app
cargo tauri build
```

L'installer è in `src-tauri\target\release\bundle\nsis\`. Non è firmato: al primo avvio Windows mostra "PC protetto da
Windows"; si prosegue con **Ulteriori informazioni → Esegui comunque**.

### Con l'indirizzo del server già dentro

Di base l'app chiede l'indirizzo al primo avvio. Se durante la compilazione c'è la variabile `NAVIDROME_SERVER`, si apre
direttamente su quel server:

```powershell
$env:NAVIDROME_SERVER = "https://music.esempio.it"
cargo tauri build
```

Dall'icona accanto all'orologio, "Cambia server" permette comunque di sceglierne un altro.

Per aggiornare: `git pull`, di nuovo `cargo tauri build` e si lancia il nuovo installer sopra il vecchio.

Il codice va tenuto su un disco di Windows, non aperto da `\\wsl$`: lì la compilazione è lentissima o fallisce.

**Installare, non lanciare l'eseguibile sciolto**: nome e icona nei controlli multimediali vengono dal collegamento nel
menu Start, che crea l'installer.

## Compilare su Linux

Servono Rust, `libwebkit2gtk-4.1-dev`, `libayatana-appindicator3-dev`, `librsvg2-dev` e `patchelf`; poi gli stessi
`cargo install tauri-cli` e `cargo tauri build`. Gli installer pubblicati li prepara GitHub a ogni tag `app-v…`
(`.github/workflows/app.yml`).

## Com'è fatta

| File | Cosa fa |
|---|---|
| `ui/` | pagina iniziale: chiede l'indirizzo del server |
| `src-tauri/src/main.rs` | finestra, area di notifica, comandi dalla pagina |
| `src-tauri/src/bridge.js` | nella pagina del server: racconta cosa suona, esegue i comandi |
| `src-tauri/src/media.rs` | controlli multimediali di Windows |
| `src-tauri/src/taskbar.rs` | pulsanti nell'anteprima sulla barra delle applicazioni |
| `src-tauri/src/discord.rs` | stato su Discord |
| `src-tauri/src/config.rs` | indirizzo del server, l'unica cosa salvata; `NAVIDROME_SERVER` in compilazione |

### Sicurezza e dati

- La pagina del server può usare **due soli comandi** dell'app: "questo è il brano" e "questa è la copertina".
- Nella finestra si naviga solo sul proprio server; gli altri collegamenti si aprono nel browser.
- L'app non vede né salva le credenziali: restano nella sessione della pagina.
- A Discord vanno titolo, artista, album e tempi. La copertina viene dal
  [Cover Art Archive](https://coverartarchive.org/) tramite l'ID MusicBrainz dell'album, mai dal proprio server: il suo
  indirizzo conterrebbe le credenziali. Può quindi essere diversa da quella in libreria; se manca, resta l'icona.
- Lo stato passa dal canale locale di Discord: niente token né accesso all'account.

## Sviluppo

`cargo tauri dev` avvia l'app senza installarla. Su Linux i controlli multimediali sono quelli del motore web; i test si
lanciano con `cargo test` in `src-tauri/`.
