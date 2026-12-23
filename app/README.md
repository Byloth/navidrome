# App desktop per Navidrome (Windows e Linux)

Apre il proprio server [Navidrome](https://www.navidrome.org/) in una finestra e lo integra con il sistema e con Discord.

**[Scarica l'ultima versione](https://github.com/Byloth/navidrome/releases/latest)**

> **Non ufficiale**: non è affiliata al progetto Navidrome. Nome e logo appartengono al progetto originale.

- **Pagina del server**: si vede quella del server, quindi temi e aggiornamenti arrivano da lì. Funziona anche con un
  Navidrome non modificato.
- **Controlli multimediali**: schermata di blocco, riquadro del volume e tasti della tastiera.
- **Barra delle applicazioni** (Windows): precedente, play/pausa e successivo al centro dell'anteprima della finestra,
  cuoricino dei preferiti in fondo a destra.
- **Discord**: titolo, artista, album e avanzamento mentre si ascolta **da quest'app**. In pausa lo stato si toglie.
- **Barra del titolo**: nostra, nei colori della pagina. A sinistra il menu dell'app (ricarica, cambia server,
  informazioni), Indietro e Avanti; al centro il brano in corso; a destra riduci, ingrandisci e chiudi. La X chiude l'app
  (niente icona accanto all'orologio). Su Windows 11 non c'è il riquadro delle disposizioni sul pulsante "ingrandisci".
- **Avanti e indietro**: pulsanti nella barra, scorrimento orizzontale a due dita sul touchpad (verso destra Indietro, verso
  sinistra Avanti, con un cerchio che segue le dita), tasti laterali del mouse e Alt+frecce. Lo scorrimento verticale resta
  quello del motore web, con il suo effetto elastico.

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
| `src-tauri/src/main.rs` | finestra (barra del titolo + pagina del server), comandi |
| `ui/titlebar.*` | barra del titolo |
| `src-tauri/src/bridge.js` | nella pagina del server: racconta cosa suona, esegue i comandi |
| `src-tauri/src/media.rs` | controlli multimediali di Windows |
| `src-tauri/src/taskbar.rs` | pulsanti nell'anteprima sulla barra delle applicazioni |
| `src-tauri/src/discord.rs` | stato su Discord |
| `src-tauri/src/config.rs` | indirizzo del server, l'unica cosa salvata; `NAVIDROME_SERVER` in compilazione |

### Sicurezza e dati

- La pagina del server può usare **tre soli comandi** dell'app: "questo è il brano", "questa è la copertina" e "si può
  andare indietro/avanti, con questi colori". I comandi della finestra li ha solo la barra del titolo, che è una pagina
  dell'app.
- Nella finestra si naviga solo sul proprio server; gli altri collegamenti si aprono nel browser.
- L'app non vede né salva le credenziali: restano nella sessione della pagina. Il cuoricino dell'anteprima chiama le API
  del server dalla pagina stessa, con la sua sessione (senza cookie, così il server avvisa la pagina della modifica).
- A Discord vanno titolo, artista, album e tempi. La copertina viene dal
  [Cover Art Archive](https://coverartarchive.org/) tramite l'ID MusicBrainz dell'album, mai dal proprio server: il suo
  indirizzo conterrebbe le credenziali. Può quindi essere diversa da quella in libreria; se manca, resta l'icona.
- Lo stato passa dal canale locale di Discord: niente token né accesso all'account.

## Sviluppo

`cargo tauri dev` avvia l'app senza installarla. Su Linux i controlli multimediali sono quelli del motore web; i test si
lanciano con `cargo test` in `src-tauri/`.
