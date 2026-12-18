# 02 — Cosa si può personalizzare e come

Base: `01-inventario.md` (fatti dal sorgente v0.65.0). Qui c'è la **strategia** per ogni area della UI.

## 1. I tre canali a disposizione di un tema

| Canale | Cosa raggiunge | Quando si applica | Limiti |
|---|---|---|---|
| **A. `palette`/`typography`/`shape`/`props`** del tema MUI | tutti i componenti MUI, inclusi i colori calcolati da MUI (hover, disabilitati, testo su primario…) | subito, alla prima renderizzazione | valori reali (hex/rgba), niente `var()`: MUI ci fa calcoli sopra |
| **B. `overrides[Name]`** | fogli con `name`: `Mui*`, `Ra*`, `ND*` (tabella §5.1/§5.3 dell'inventario) | subito (JSS sincrono) | solo le chiavi esistenti; i fogli **senza name** (§5.2) restano fuori |
| **C. `player.stylesheet`** (CSS globale in `<head>`) | qualunque elemento, con selettori **stabili in produzione**: `Mui*`, `Mui-*` di stato, `.react-jinke-*`, `songTitle`/`songArtist`/`songAlbum`, id (`#react-admin-title`, `#context-menu`…), attributi (`aria-*`, `role`, `href`) e struttura del DOM | dopo il primo render (`useEffect`) | mai selettori `ND…`/`Ra…`/`makeStyles-…`: in produzione diventano `jss123` |

Regola del tema Byloth: **B dove esiste un name, C solo per ciò che B non raggiunge** (fogli senza name, player,
regole globali come focus, reduced motion, scrollbar, font, keyframes).

### 1.1 Variabili CSS dal primo fotogramma
Il canale C arriva dopo il primo render (`useEffect`), quindi le variabili `--by-*` definite lì mancherebbero per un
fotogramma. Le variabili vanno quindi **anche** sulle radici renderizzate in modo sincrono con JSS:
`overrides.RaLayout.root` (app) e `overrides.NDLogin.main` (login). I portali (menu, dialog, player) montano dopo,
quando `:root` ha già le variabili.

⚠ **Verificato sul campo**: `getStylesCreator` di MUI fonde gli override con `deepmerge(stylesEsistenti[chiave], override)`.
Se la chiave non esiste nel foglio originale, il risultato è un oggetto vuoto. Quindi **un override su una chiave
inesistente, compreso `@global`, viene scartato in silenzio**. Ogni override deve usare chiavi reali del foglio
(tabelle §5.1/§5.3 dell'inventario).

⚠ **Media query**: se il foglio originale ha già una chiave `@media (...)` (es. react-admin
`@media (max-width: 599.95px)`), l'override deve usare **la stessa stringa**. Così MUI la fonde e i nostri valori
vincono. Una chiave diversa (es. `959.95px`) crea una regola separata che può arrivare prima e perdere.

### 1.2 Font
Il tema importa i file `.woff2` (Vite li impacchetta con hash). Il canale C dichiara `@font-face` e la famiglia
`'Inter Byloth'`; `typography.fontFamily` la elenca per prima, con fallback di sistema.

## 2. Strategia per area

| Area | Componente / foglio | Canale | Note |
|---|---|---|---|
| Canvas, body | `useCurrentTheme` imposta `body.background` da `palette.background.default` | A | |
| App bar | `MuiAppBar`, `RaAppBar`, `NDAppBar` | B | colore da `palette.secondary` (default RA) → override esplicito; blur `glass` |
| Titolo pagina | `#react-admin-title` | C | |
| Sidebar | `RaSidebar` (paper), `RaMenuItemLink` (voci), `NDSubMenu` (gruppi) | B | voce attiva = `&[aria-current="page"]` (Menu.jsx usa un proprio `activeClassName`) |
| Sidebar: contenitore | `Menu.jsx` (senza name) | C | via `.MuiDrawer-paper` |
| User menu, Personal, Activity, Now playing | senza name | C | si agganciano a `MuiPopover-paper`, `MuiMenu-paper`, `MuiCard` interni |
| Liste (contenitore, toolbar, filtri, paginazione) | `RaList`, `RaListToolbar`, `RaFilter*`, `RaSearchInput`, `RaPaginationActions`, `RaTopToolbar` | B | `RaList` è condiviso con AlbumSongs/PlaylistSongs: va bene, è lo stesso linguaggio |
| Tabelle | `MuiTable*`, `RaDatagrid`, `RaDatagridHeaderCell` | B | righe "Disco N" e righe mancanti di `SongDatagrid` (senza name) → C con `.MuiTableRow-root` |
| Griglia album: tile, testi, link, play | `NDAlbumGridView` | B | |
| Griglia album: copertina | `AlbumGridView.jsx:97` + `Artwork` (senza name) | C | `.MuiGridListTile-root img`, contenitore come `:has(img)` del link |
| Dettaglio album | `NDAlbumDetails`, `NDAlbumShow` | B | |
| Bottoni azione album/artista/playlist | `RaButton` (bottoni), `AlbumActions` (senza name, toolbar) | B + C | il bottone Play è il primo `RaButton` della toolbar → C con `:first-child` dentro `NDAlbumShow.albumActions` (B) |
| Dettaglio artista | `NDDesktopArtistDetails`, `NDMobileArtistDetails`, `NDArtistShow` | B | |
| Dettaglio playlist | `NDPlaylistDetails`, `NDPlaylistShow` | B | |
| Cuore, qualità, tooltip | `NDLoveButton`, `NDQualityInfo`, `NDOverflowTooltip`, `MuiTooltip` | B | |
| Stelle | `MuiRating` | B | |
| Chip (generi) | `MuiChip`, `RaChipField` | B | |
| Menu contestuali / popover | `MuiMenu`, `MuiPopover`, `MuiMenuItem`, `MuiListItem` | B | animazione: `MuiGrow` usato da Popover → transform-origin calcolato da MUI (corretto); si aggiunge solo opacità/durata |
| Dialog | `MuiDialog`, `MuiDialogTitle/Content/Actions`, `MuiBackdrop` | B | |
| Snackbar | `MuiSnackbarContent`, `RaNotification`, `NDNotification` | B | |
| Form (personal, utenti, librerie…) | `MuiTextField`/`MuiFilledInput`/`MuiOutlinedInput`/`MuiInputLabel`/`MuiSelect`/`MuiSwitch`/`MuiCheckbox` | B | |
| Caricamento | `MuiLinearProgress`, `RaPlaceholder`, `MuiSkeleton` | B | |
| Login | `NDLogin` | B | colori fissi nel JSX (`#3f51b5` avatar) → sovrascritti con B |
| Player desktop/mobile, coda, testi | pacchetto `navidrome-music-player` | C | struttura in §4.2 dell'inventario; `player.theme: 'dark'` |
| Player: titolo/chip/cuore | `NDAudioPlayer`, `NDQualityInfo`, `NDLoveButton` | B | |
| Lightbox copertina | `ril__*` | C | |
| Focus, reduced motion, scrollbar, selezione testo | globale | C | |

## 3. Cosa NON si può fare con un tema (limiti accettati)

- **Struttura e testi**: nessun elemento nuovo, nessun riordino, nessuna etichetta ARIA in più. Per esempio:
  - i bottoni icona senza `aria-label` nel JSX restano senza;
  - la checkbox di selezione delle righe resta dov'è;
  - "Refresh Metadata" non è tradotto (lo è nel sorgente).
- **Icone**: le icone Material/react-icons sono nel JSX; si cambiano solo dimensione, colore, opacità e animazione.
  Niente FontAwesome nell'app reale.
- **Copertina come sfondo sfocato** della pagina album: servirebbe l'URL della copertina in CSS. Il tema non ce l'ha
  e il blur di un `<img>` esistente come sfondo non è ottenibile senza riordinare il DOM.
- **Colori fissi nel JSX** che non passano dal tema: GIF "in riproduzione" scelte da `palette.type`, colori del
  player pubblico `/share`. Altri si sovrascrivono:
  - colore del testo della griglia → B, `NDAlbumGridView.albumName`;
  - gradiente di `MobileArtistDetails` → B.
- **Titolo nell'app bar**: su desktop è un unico nodo di testo `Navidrome - <pagina>` (`common/Title.jsx`), quindi il
  prefisso non si può attenuare né nascondere con il CSS.
- **La pagina pubblica `/share`** non usa il tema (§0.8 dell'inventario).
- Nessun JavaScript eseguito dal tema.

## 4. Lezioni dalla prima revisione dell'utente (2026-12-08)

- **Padding del contenuto**: react-admin dà a `RaLayout.content` `paddingLeft: 5px` con la chiave
  `@media (min-width:0px)` (`up('xs')`). Un nostro `padding` senza quella chiave perde. Vanno replicate le stesse
  chiavi media di RA.
- **`overflow` che taglia ombre e bagliori**:
  - `.MuiGridList-root` ha `overflow: auto`, e taglia i riquadri di hover ai bordi della griglia;
  - `.MuiGridListTileBar-subtitle` e il link della copertina hanno `overflow: hidden`, e tagliano l'ombra del Play.
  - Regola: gli angoli arrotondati si mettono sul **contenitore della copertina**, non su un antenato dei bottoni.
- **Popover con Card dentro**: "In riproduzione" e "Attività" inseriscono una `MuiCard` nel Popover. Va resa
  trasparente, altrimenti appare un secondo fondo (`surface-2` su `surface-overlay`) e il padding cambia da pannello
  a pannello.
- **Margini dei form**: non azzerare `MuiFormControl.marginDense`. I campi outlined (sola lettura) portano la label
  sul bordo e senza margine toccano l'helper del campo sopra.
- **Sidebar**: l'apertura "istantanea" è un difetto di Navidrome, presente anche con Tokyo Night. Aprendo, React
  monta le voci e blocca il thread per ~110 ms, e la transizione da 140 ms finisce prima del primo fotogramma.
  Il tema la allunga a ~420 ms con un'easing molto lenta all'inizio (`cubic-bezier(0.7,0,0.2,1)`): restano 9–10 fotogrammi visibili anche quando il blocco arriva a ~150 ms.
- **Select con voce vuota** (`allowEmpty`): la voce `data-value=""` non ha testo. Il tema mostra "—".

## 5. Lezioni dalla seconda revisione (2026-12-08)

- **Suggerimenti dei filtri**: sono il Downshift di react-admin (`RaAutocompleteSuggestionList` /
  `RaAutocompleteSuggestionItem`), non l'Autocomplete di MUI. Hanno un `Paper` proprio, quadrato e `elevation1`, che
  va stilizzato a parte.
- **`emptyText` fisso**: "-- None --" (filtri di album e brani) e "-- All --" (File mancanti) sono scritti nel JSX.
  La voce vuota è sempre la **prima** dei suggerimenti (`useSuggestions` la mette in testa con `unshift`). Il tema
  ne cambia solo l'aspetto e un test ne verifica la posizione.
- **NowPlaying** usa `palette.text.disabled` per "utente (player)". La palette non va alzata, perché serve ai
  controlli disabilitati: si corregge quell'elemento.
- **Barra di selezione**: react-admin la mette nel flusso e la pagina si sposta. Il tema la rende fissa in basso e
  dà al contenuto un padding inferiore finché c'è una selezione (`:has(.Mui-checked)`).
- **Selettore Disposizione** (`AlbumViewToggler`): l'opzione attiva è `textPrimary` e l'altra `textSecondary`. Con
  primario e secondario dello stesso colore servono stili espliciti.
- **Avatar nelle tabelle**: il wrapper `Artwork` è `inline-flex` e si allinea alla linea di base, non al centro.
- **Animazione d'ingresso delle pagine**: con `fill-mode: both` resta un `transform` sul contenuto, che diventa
  contenitore di riferimento dei `position: fixed` (la barra di selezione finiva fuori schermo). Si usa `backwards`.
- **Pannello del player**: è sempre nel DOM, anche nascosto. Che il player sia attivo lo dice la coda:
  `body:has(.react-jinke-music-player-main .audio-item)`.
- **Durata dei Collapse**: `theme.transitions.getAutoHeightDuration` è sovrascrivibile dal tema.

## 6. Oltre il tema: la patch al menu (terza revisione)

L'utente ha chiesto gruppi Artisti/Tracce con apertura esclusiva: non si possono fare con un tema. Servono modifiche
al JSX del menu, in `patches/navidrome-v0.65.0-byloth.patch` (applicata da `apply.sh`):
- `ui/src/layout/libraryLists.jsx` (nuovo): le 7 viste di Artisti e Tracce (ordinamento e filtro in query string;
  Artisti sempre con `role: albumartist`).
- `ui/src/layout/Menu.jsx`: gruppi, stato `openGroup` / `activeGroup`, voci attive per percorso e parametri, divisori fissi.
- `ui/src/layout/PlaylistsSubMenu.jsx`: copertina della playlist come icona (classe fissa `byloth-sidebar-cover`).

Limite: il backend non ha il filtro "già ascoltati" per brani e artisti. "Riprodotti di recente" e "I più
riprodotti" sono ordinamenti per data e numero di ascolti, con i non ascoltati in fondo.

Altre scoperte di questa revisione:
- **Play/Pausa del player**: lo stato si riconosce dal tracciato dell'icona react-icons
  (`:has(path[d*='zm-16 328c'])` = Pausa). L'icona si sostituisce con un pseudo-elemento mascherato.
- **`scale` e `transform` inline**: la proprietà `scale` agisce prima del `transform` inline. Con
  `translateX(-50%)` l'origine visiva è il bordo sinistro del riquadro (`transform-origin: 0 50%`).
- **Celle con avatar**: la lista artisti impone `padding: 4px` con un foglio senza name, quindi servono `!important`
  e `height` del contenuto.

## 7. Quarta revisione

- **Baco del cambio tema** (Dark → Byloth): il menu del select "Tema" restava montato a metà chiusura, invisibile, e
  intercettava tutti i clic.
  - Causa: il tema fissava `props.MuiMenu.transitionDuration`, mentre gli altri temi usano "auto". Cambiando tema
    durante la chiusura, il `Grow` passava da "auto" a un numero a metà uscita e non completava mai.
  - Soluzione: nessuna durata fissa sui menu; la durata "auto" è già costante grazie a `getAutoHeightDuration`.
  - Lezione: **le props dei componenti con transizioni non devono cambiare tipo fra un tema e l'altro**.
- **Vista predefinita** (patch): valori in `localStorage.defaultView`.
  - Il formato degli album è invariato (`recentlyAdded`, `random`…).
  - Nuovi valori `artist:<vista>` e `song:<vista>`. I vecchi `artist` e `song` valgono "Tutti".
  - Restano `playlist` e `radio`.
  - Redirect in `AlbumList.jsx`, sulla stessa rotta di prima.
- **Icone di "Tutti"**: come Album (disco), l'icona della categoria (microfono, nota), vuota a riposo e piena se attiva.
  Stesso schema vuota/piena per le altre viste.
- **Rientro delle voci nella sidebar**: è continuo, non a soglia.
  - `padding-left: min(rientro, (100cqw − 2 × 8px − 20px) / 2)`: in compatta l'icona si centra nella pillola.
  - Il drawer è un container (`container-type: inline-size`), quindi `100cqw` segue la larghezza animata e le icone
    scorrono con la sidebar in entrambe le direzioni.
  - Con una `@container (max-width: 80px)` il ricentraggio scattava solo alla fine della chiusura.
- **Pannello Attività**: testo a 14 px come gli altri popup. L'intestazione Album usa `AlbumOutlined` (patch), come
  Artisti e Tracce.
- **Intestazione selezionata** (patch):
  - `SubMenu` riceve `selected`, applicato al `MenuItem` (classe stabile `Mui-selected`) solo a gruppo chiuso;
  - `Menu.jsx` calcola `groupHasActive`: per gli album rotta esatta `/album/<tipo>`, per Artisti e Tracce
    `isListActive`;
  - le icone delle intestazioni sono esplicite (vuota/piena) e non più `resource.icon`, che si accendeva su
    qualunque URL `/artist…`.

### Quinta segnalazione (2026-12-09)
- **Margini negativi in un elemento flex**: con `flex-basis: 100%` e `flex-grow: 0`, i margini negativi *spostano* il
  blocco senza allargarlo (a sinistra a filo, a destra un vuoto di 2× il margine). Per arrivare ai due bordi la base
  deve includerli: `flex: 0 0 calc(100% + 2 * margine)`. Caso: Info → Configurazione.
- **Player in caricamento**: il pacchetto sostituisce `.play-btn` con `span.loading-icon > span.loading > svg`
  (FaSpinner verde, rotazione `audioLoading` sullo span interno). Il tema gli dà lo stesso cerchio d'accento del Play,
  con lo span interno a dimensione naturale perché giri sul proprio centro.
- **Testarlo**: in Chromium le richieste media non passano da `page.route`; si ritarda `setAttribute('src')`
  sull'`<audio>` con uno script iniettato (dopo un `reload()`: un cambio di hash non crea un documento nuovo) e si
  preme "salta".
- **Spinner della barra in alto**: "Aggiorna" (react-admin `.app-loader`, `CircularProgress` 16 px + margini 16 px =
  scatola da 48) e l'anello di "Attività" (Navidrome, 24 px assoluto a `top/left: 10px`) sono tarati sul pulsante MUI
  da 48 px: col tema (40/36 px) risultavano sfasati di 4 px. Il primo prende la scatola del pulsante (20 px + 10 px),
  il secondo si centra con `inset: 0; margin: auto` (non `transform`, già usato dalla rotazione). Colore: accento.
  Test: per "Attività" un `EventSource` finto che invia `scanStatus` di continuo (con un solo evento l'app ricontrolla lo
  stato dal server e l'anello sparisce dopo ~1,5 s).
