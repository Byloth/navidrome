# Temi "Byloth" e "Frangag" per Navidrome

Famiglia di quattro temi per la web UI di [Navidrome](https://github.com/navidrome/navidrome) 0.65:
**Byloth - Dark**, **Byloth - Light** (accento azzurro), **Frangag - Dark** e **Frangag - Light** (accento verde).
Sono **temi nativi**: file in `ui/src/themes/` registrati in `themes/index.js`, compilati nella UI di Navidrome.
In più, una piccola patch al menu laterale (vedi sotto).

Licenza: **GPL-3.0** (come Navidrome, di cui la patch è un'opera derivata). Il font Inter è distribuito con la sua
licenza OFL (`src/byloth/fonts/OFL-Inter.txt`).

## Cosa c'è qui

| Percorso | Contenuto |
|---|---|
| `src/byloth/tokens.js` | **unica fonte di verità**: colori, spaziature, raggi, tipografia, ombre, movimento, z-index → variabili CSS `--by-*` |
| `src/byloth/createTheme.js` | `createBylothTheme({ mode, accent, neutral, name })` → oggetto tema per Navidrome |
| `src/byloth/overrides/*.js` | override MUI/react-admin/Navidrome per area: `base`, `layout`, `lists`, `overlays`, `music`, `player` |
| `src/byloth/stylesheet.js` | CSS globale (variabili, font, focus, movimento ridotto, player, parti senza `name`) |
| `src/byloth/fonts/` | Inter variabile (latin + latin-ext, OFL), servito da Navidrome stesso |
| `src/*Theme.js` | i quattro temi, una riga ciascuno: `createBylothTheme({ mode, accent, neutral, name })` |
| `patches/` | patch ai sorgenti di Navidrome (menu laterale, vista predefinita) |
| `apply.sh` | copia il tema nei sorgenti di Navidrome e lo registra in `themes/index.js` (idempotente) |
| `docs/01-inventario.md` | cosa c'è in Navidrome: pagine, componenti, fogli di stile, player, stati |
| `docs/02-personalizzazione.md` | cosa si può cambiare e come (3 canali), limiti |
| `docs/03-design-system.md` | regole del design: colore, tipografia, spaziature, stati, movimento, accessibilità |
| `mockups/` | maquette HTML statiche del kit di componenti (`kit.html`, con selettore di tema) |
| `tests/` | test E2E Playwright (vedi sotto) |
| `tools/` | `shoot.mjs` (screenshot di tutte le pagine), `build-css.mjs` (token → CSS delle maquette), `pw.sh` (Playwright in Docker) |

## Uso

```sh
git clone --branch v0.65.0 https://github.com/navidrome/navidrome.git
./apply.sh path/navidrome            # copia i temi, li registra e applica la patch (idempotente)
cd path/navidrome && docker buildx build --load -t navidrome-byloth:0.65.0 .
```

L'immagine risultante sostituisce `navidrome/navidrome` nel proprio compose. Il tema predefinito si sceglie con
`ND_DEFAULTTHEME` (es. `Byloth - Dark`); ogni utente lo cambia da **Impostazioni personali → Tema** (la scelta resta
nel browser). Gli altri temi di Navidrome restano intatti.

Per lo sviluppo: il dev server Vite di Navidrome (`ui/`, `npm start`) con ricarica a caldo; dopo ogni modifica in
`src/` basta rilanciare `./apply.sh`.

## Patch a Navidrome (dalla terza revisione)

Non tutto si può fare con un tema. Il menu laterale a gruppi (Album, Artisti e Tracce espandibili in modo
esclusivo, divisori fissi, copertine delle playlist) è una **piccola patch al JSX** di Navidrome:
`patches/navidrome-v0.65.0-byloth.patch` (tutte le parti marcate `[Byloth patch]`):
- menu: gruppi Album/Artisti/Tracce, divisori fissi, copertine delle playlist (`layout/`);
- impostazioni personali: vista predefinita a due livelli (categoria e vista; `personal/`, redirect in `album/AlbumList.jsx`);
- traduzione dell'etichetta "Elenco predefinito" (`ui/src/i18n/en.json`, `resources/i18n/it.json`);
- **player mobile "a isola"** (`ui/src/audioplayer/MobilePlayer.jsx`, `mobilePlayerColors.js`, innesto in `Player.jsx`,
  etichette `player.*`): sostituisce il disco ridotto della libreria con i temi Byloth, vedi `docs/03` §13.

- `apply.sh` la applica dopo aver copiato il tema; se è già applicata non fa nulla.
- **A ogni aggiornamento di Navidrome**:
  1. checkout del nuovo tag;
  2. `./apply.sh`. Se la patch non si applica più, `git apply` si ferma: si riporta a mano sul nuovo `Menu.jsx`
     (`git apply --3way`) e si rigenera con `git diff -- ui/src/layout ui/src/personal ui/src/album ui/src/audioplayer ui/src/i18n resources/i18n > patches/…`
     (prima `git add -N` dei file nuovi: `ui/src/layout/libraryLists.jsx`, `ui/src/audioplayer/MobilePlayer.jsx`,
     `ui/src/audioplayer/mobilePlayerColors.js`);
  3. si lanciano i test: `review3.spec.mjs` verifica il menu, `mobile-player.spec.mjs` il player mobile.
- Si verificano anche i test di Navidrome: `npx vitest run src/layout src/themes src/audioplayer` dentro `ui/`.

## Temi disponibili

**Byloth - Dark** (predefinito), **Byloth - Light**, **Frangag - Dark** e **Frangag - Light**. Ogni file in `src/`
è una riga:
`createBylothTheme({ mode, accent, neutral, name })`.

## Nuovo tema (altro accento o chiaro)

1. Se serve, una scala d'accento in `tokens.js → accents` (`50…900` + `on`), ed eventualmente una scala neutra in
   `neutrals` (stessa luminanza di `ink`, cambia la tinta).
2. Un file in `src/` con `createBylothTheme({ mode: 'dark' | 'light', accent, neutral, name })`.
3. Aggiungerlo all'elenco in `apply.sh` (file:chiave) e a `THEMES` in `tests/fixtures.mjs`: i test di contrasto lo
   coprono subito. Le baseline visive si creano con `THEME=<chiave> … --update-snapshots`.

## Test

Servono un'istanza Navidrome di sviluppo con una libreria (almeno un album con copertina e una playlist) e Docker.
URL, credenziali e album di riferimento si impostano in `tools/local.env` (vedi `tools/local.env.example`).
Le baseline della regressione visiva dipendono dalla libreria: si creano in locale e non sono versionate.

```sh
tools/pw.sh npx playwright test                      # tutto, desktop + mobile, sul dev server (Byloth - Dark)
THEME=BylothLightTheme tools/pw.sh npx playwright test   # stessa suite su un altro tema
ND_URL=http://localhost:4533/app tools/pw.sh npx playwright test --grep-invert "tokens|overrides"   # contro un'immagine compilata
tools/pw.sh npx playwright test tests/visual.spec.mjs --update-snapshots   # crea/aggiorna le baseline
```

| File | Verifica |
|---|---|
| `tokens.spec.mjs` | contrasti WCAG AA di ogni ruolo su ogni superficie; nessun colore/durata letterale fuori da `tokens.js` |
| `pages.spec.mjs` | tutte le 16 route: nessun errore JS, nessuno sforamento orizzontale (390 px), axe-core senza violazioni imputabili al tema |
| `interactions.spec.mjs` | play/pausa/seek/successivo/coda/chiusura, preferiti, hover e menu contestuale (origin dall'ancora), ricerca, menu utente e dialog, cambio tema |
| `style.spec.mjs` | font caricato, variabili presenti dal primo fotogramma, colori dei token applicati, anello di focus da tastiera, movimento ridotto |
| `overrides.spec.mjs` | nessun override su chiavi inesistenti (MUI li scarterebbe in silenzio) |
| `visual.spec.mjs` | regressione visiva su 5 pagine × 2 formati |
| `review4.spec.mjs` | quarta revisione: cambio tema avanti e indietro senza popup "fantasma" che bloccano i clic, icone di "Tutti" per categoria (vuote/piene), vista predefinita a due livelli e apertura sulla vista scelta |
| `review5.spec.mjs` | quinta segnalazione: tabella di Info → Configurazione a filo dei bordi, spinner del player e della barra in alto (Aggiorna, Attività) centrati e nel colore del tema, nessun verde del pacchetto nel player |
| `mobile-player.spec.mjs` | player mobile a isola: barra al posto del disco, apertura progressiva (soglia, colpo rapido, tasto indietro), swipe con anteprima (annullato/confermato), cuoricino, fine brano animato, nessun salto dello sfondo, axe, tema non Byloth; desktop: barra di avanzamento animata |
| `review3.spec.mjs` | terza revisione: avatar (8 px sopra/sotto, forme, bordo fisso), sidebar a gruppi (7 viste, esclusività e riapertura, viste che caricano, divisori anche in compatta, copertine playlist, rientro, indicatore in compatta), player (Play/Pausa Material, niente verde, pallino fermo) |
| `review2.spec.mjs` | seconda revisione: controllo segmentato Disposizione, pannello Attività, popup di vetro uniformi (+ contrasto AA sul vetro), avatar centrati, select vuoti con etichetta sollevata, liste vuote centrate, barra di selezione flottante senza spostamenti, "utente (player)" leggibile, "—" al posto di "-- None --", sidebar compatta centrata, sezione "Libreria", gruppi con la stessa durata |
| `review1.spec.mjs` | i 13 punti della prima revisione: tagli di ombre/bagliori, allineamento dei bottoni nelle toolbar, popup uniformi (sfondo, padding, voci da 36 px), voce vuota "—" nei select, form senza sovrapposizioni né sforamenti, sidebar animata (solo build di produzione), label del login centrata |

Report HTML: `test-report/index.html`. Riepilogo axe delle violazioni che dipendono da Navidrome, non dal tema:
`test-results/axe-*.json`.

## Aggiornare Navidrome

1. checkout del nuovo tag nei sorgenti di Navidrome;
2. `./apply.sh`;
3. test (`tools/pw.sh npx playwright test`);
4. build dell'immagine.

Se una nuova versione cambia nomi o struttura, lo segnalano i test, in particolare `overrides.spec.mjs` e `pages.spec.mjs`.
