// CSS globale del tema (canale C, docs/02): iniettato da useCurrentTheme in <head> come
// <style id="nd-player-style-override">. Selettori SOLO stabili in produzione: Mui*, .react-jinke-*,
// id, attributi, struttura. Mai classi ND…/Ra…/makeStyles (in produzione diventano jss123).
import { v, cssVariables } from './tokens'
import { fontFaces } from './fonts'

// Prefisso con specificità sufficiente a battere il CSS del pacchetto del player.
const P = '.react-jinke-music-player-main'
const PANEL = `${P} .music-player-panel .panel-content`
const T = (props, dur = 'fast', ease = 'standard') =>
  props
    .split(',')
    .map((p) => `${p.trim()} ${v(`dur-${dur}`)} ${v(`ease-${ease}`)}`)
    .join(', ')

// Icone Material di Play/Pausa (le stesse dei bottoni Play dell'app), usate come maschera CSS nel player
const MATERIAL_ICON = (d) => `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><path d='${d}'/></svg>")`
const ICON_PLAY = MATERIAL_ICON('M8 5v14l11-7z')
const ICON_PAUSE = MATERIAL_ICON('M6 19h4V5H6v14zm8-14v14h4V5h-4z')
// drag_indicator di Material: maniglia del riordino della coda
const ICON_DRAG = MATERIAL_ICON('M11 18c0 1.1-.9 2-2 2s-2-.9-2-2 .9-2 2-2 2 .9 2 2zm-2-8c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0-6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm6 4c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z')
// tracciati react-icons del pacchetto del player: distinguono lo stato del bottone (FaPauseCircle vs FaPlayCircle)
const PAUSE_SHOWN = `:has(path[d*='zm-16 328c'])`

export const createStylesheet = ({ mode, accent, neutral }) => `
/* ═══ Byloth — CSS globale ═══ */

/* 1. Variabili (anche nel JSS di MuiButtonBase: vedi docs/02 §1.1) */
:root {${cssVariables({ mode, accent, neutral })}
}

/* 2. Font */
${fontFaces}

/* 3. Base */
html {
  color-scheme: ${mode};
  scroll-padding-top: calc(${v('size-appbar')} + ${v('space-4')});
  scroll-padding-bottom: calc(${v('size-player')} + ${v('space-4')});
  -webkit-tap-highlight-color: transparent;
}
body {
  font-family: ${v('font')};
  font-feature-settings: 'cv11', 'ss01';
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
  color: ${v('text')};
}
::selection { background: ${v('accent-soft-hover')}; color: ${v('text')}; }

/* scrollbar di dimensione standard (richiesta utente), solo ricolorate col tema */
* { scrollbar-width: auto; scrollbar-color: ${v('scrollbar')} transparent; }
::-webkit-scrollbar { width: 14px; height: 14px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb {
  background: ${v('scrollbar')}; border-radius: ${v('radius-pill')};
  border: 3px solid transparent; background-clip: padding-box;
}
::-webkit-scrollbar-thumb:hover { background-color: ${v('scrollbar-hover')}; }

/* 4. Focus da tastiera: un solo linguaggio ovunque (WCAG 2.4.7) */
:where(a, [role='button'], [role='link'], [role='menuitem'], [role='option'], [role='tab'], [tabindex]):focus-visible {
  outline: 2px solid ${v('focus-ring')};
  outline-offset: 2px;
}
:where(.MuiInputBase-input, .MuiTableRow-root):focus-visible { outline: none; }
.MuiTableRow-root:focus-visible { box-shadow: inset 0 0 0 2px ${v('focus-ring')}; }
/* il bottone "salta al contenuto" di react-admin: visibile solo da tastiera */
.MuiButton-contained[href='#main-content'],
#main-content:focus { outline: none; }

/* 5. Movimento: ingresso del contenuto a ogni cambio pagina */
@keyframes by-enter { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
@keyframes by-enter-up { from { opacity: 0; transform: translateY(12px) scale(0.98); } to { opacity: 1; transform: none; } }
@keyframes by-fade { from { opacity: 0; } to { opacity: 1; } }
@keyframes by-pop { 0% { transform: scale(1); } 40% { transform: scale(1.25); } 100% { transform: scale(1); } }
#main-content > * { animation: by-enter ${v('dur-slow')} ${v('ease-enter')} backwards; } /* backwards: finita l'animazione non resta alcun transform (che renderebbe il contenuto contenitore dei position:fixed, es. la barra di selezione) */

/* ── Griglia album: contenitore copertina (foglio senza name) ── */
.MuiGridListTile-tile > div > a:first-child > div:first-child {
  position: relative; border-radius: ${v('radius-md')}; overflow: hidden;
  background-color: ${v('surface-3')}; /* base mentre arriva l'immagine */
  box-shadow: ${v('shadow-2')};
  transform: translateZ(0); /* angoli puliti durante la transizione */
  transition: ${T('transform, box-shadow', 'base')};
}
/* hairline interna (copertine scure sul fondo scuro) e sfumatura dal basso per leggere i bottoni */
.MuiGridListTile-tile > div > a:first-child > div:first-child::after,
.MuiGridListTile-tile > div > a:first-child > div:first-child::before {
  content: ''; position: absolute; pointer-events: none; z-index: 1; border-radius: inherit;
}
.MuiGridListTile-tile > div > a:first-child > div:first-child::after { inset: 0; box-shadow: inset 0 0 0 1px ${v('border-subtle')}; }
.MuiGridListTile-tile > div > a:first-child > div:first-child::before {
  inset: 45% 0 0; border-radius: 0;
  background: linear-gradient(to top, ${v('scrim')}, transparent);
  opacity: 0; transition: ${T('opacity', 'base')};
}
.MuiGridListTile-tile > div > a:first-child:is(:hover, :focus-within) > div:first-child::before { opacity: 1; }
@media (hover: hover) {
  .MuiGridListTile-tile > div:hover > a:first-child > div:first-child { transform: translateY(-2px); box-shadow: ${v('shadow-3')}; }
}
@media (hover: none) {
  .MuiGridListTile-tile > div > a:first-child > div:first-child::before { opacity: 1; inset: 60% 0 0; }
}
.MuiGridListTile-tile > div > a:first-child:focus-visible > div:first-child { outline: 2px solid ${v('focus-ring')}; outline-offset: 3px; }
.MuiGridListTileBar-root { z-index: 2; }
/* pillola vetro con ♥ e ⋮ (span del menu contestuale, senza name) */
.MuiGridListTileBar-actionIcon > span {
  display: inline-flex; align-items: center; gap: ${v('space-1')}; padding: 2px;
  border-radius: ${v('radius-pill')};
  background-color: ${v('glass')};
  backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
  box-shadow: ${v('shadow-1')}, inset 0 0 0 1px ${v('border-subtle')};
}
.MuiGridListTileBar-actionIcon > span .MuiIconButton-root {
  width: 32px; height: 32px; padding: 0; margin: 0;
  color: ${v('text')} !important; background: transparent;
}
.MuiGridListTileBar-actionIcon > span .MuiIconButton-root:hover { background-color: ${v('state-active')}; }
.MuiGridListTileBar-actionIcon > span .MuiIconButton-root svg { font-size: ${v('size-icon-sm')}; }

/* Menu, popover, tooltip: superficie e angoli coerenti anche dove il foglio non ha name */
/* Spinner della barra in alto: centrati sul loro pulsante e nel colore d'accento (come lo spinner del player).
   - "Aggiorna" (react-admin, .app-loader): sostituisce il pulsante da 40 px con una scatola da 48 (16 px + margini 16)
     → stessa scatola del pulsante (20 px + margini 10), quindi stesso centro e niente spostamenti dei vicini.
   - "Attività" (Navidrome): anello da 24 px in posizione assoluta a top/left 10 px, misurato su un pulsante da 48
     → centrato con inset/margin (niente transform: la rotazione dello spinner usa già transform). */
header .app-loader {
  width: 20px !important; height: 20px !important; margin: 10px !important; color: ${v('accent')} !important;
}
header div:has(> .MuiIconButton-root) > .MuiCircularProgress-root {
  inset: 0; margin: auto; color: ${v('accent')}; pointer-events: none;
}
#context-menu .MuiPaper-root, #menu-appbar .MuiPaper-root { min-width: 220px; }

/* Menu utente (UserMenu, senza name): voci tutte allineate, intestazione col nome come overline */
#menu-appbar .MuiList-root > .MuiCard-root {
  background: transparent; box-shadow: none; border-radius: ${v('radius-sm')}; overflow: visible;
  margin: 0 0 ${v('space-1_5')};
}
#menu-appbar .MuiList-root > .MuiCard-root > .MuiCardContent-root { padding: ${v('space-2')} ${v('space-3')} !important; }
#menu-appbar .MuiList-root > .MuiCard-root .MuiTypography-root {
  font-size: ${v('text-2xs')}; font-weight: ${v('weight-semibold')}; text-transform: uppercase;
  letter-spacing: ${v('tracking-wide')}; color: ${v('text-muted')};
}
#menu-appbar .MuiMenuItem-root {
  margin: 0; height: 36px; min-height: 36px;
  padding: 0 ${v('space-3')}; border-radius: ${v('radius-sm')};
}
#menu-appbar .MuiMenuItem-root::before { display: none; }
#menu-appbar .MuiListItemIcon-root { min-width: 20px; width: 20px; flex: none; justify-content: center; }
#menu-appbar .MuiListItemIcon-root svg { font-size: ${v('size-icon-sm')}; }
.MuiMenu-list .MuiDivider-root { margin: ${v('space-1_5')} calc(-1 * ${v('space-1_5')}); }

/* ── Popup: un solo aspetto ──
   "In riproduzione" e "Attività" mettono una Card dentro il Popover: niente secondo fondo, stesso padding */
.MuiPopover-paper > .MuiCard-root { background: transparent; box-shadow: none; border-radius: 0; }
/* (NowPlayingPanel forza 8 px con !important: serve !important con specificità maggiore) */
.MuiPopover-paper > .MuiCard-root .MuiCardContent-root,
.MuiPopover-paper > .MuiCard-root .MuiCardContent-root:last-child { padding: ${v('space-4')} !important; }
/* pannelli che contengono una lista: stesso padding dei menu */
.MuiPopover-paper > .MuiCard-root .MuiCardContent-root:has(> .MuiList-root),
.MuiPopover-paper > .MuiCard-root .MuiCardContent-root:has(> .MuiList-root):last-child { padding: ${v('space-1_5')} !important; }
.MuiPopover-paper > .MuiCard-root .MuiDivider-root { margin: ${v('space-1')} 0; }
#now-playing-title { color: ${v('text-secondary')}; }

/* About → Configurazione: bottoni di esportazione in riga, distanziati, dentro i margini del dialog */
.MuiDialog-paper div:has(> .MuiButton-outlined + .MuiButton-outlined + .MuiTableContainer-root) {
  display: flex; flex-wrap: wrap; align-items: center; gap: ${v('space-2')};
  padding: ${v('space-3')} ${v('space-6')} 0;
}
.MuiDialog-paper div:has(> .MuiButton-outlined + .MuiButton-outlined + .MuiTableContainer-root) > .MuiButton-outlined { margin: 0; }
.MuiDialog-paper div:has(> .MuiButton-outlined + .MuiButton-outlined + .MuiTableContainer-root) > .MuiTableContainer-root {
  /* a filo dei due bordi: la base deve includere i due margini negativi, altrimenti il blocco (che non cresce)
     viene solo spostato a sinistra e a destra resta un vuoto di 2 × 24 px prima della scrollbar */
  flex: 0 0 calc(100% + 2 * ${v('space-6')}); margin: ${v('space-2')} calc(-1 * ${v('space-6')}) 0; width: auto;
}

/* Form: react-admin riserva 20 px a ogni helper anche vuoto (uno span con uno spazio a larghezza zero), gonfiando il ritmo in modo
   irregolare. Gli helper vuoti spariscono; quelli veri hanno respiro sotto (docs/03 §9, "Form"). */
.MuiFormHelperText-root:has(> span:only-child) { display: none; }
.MuiFormHelperText-root { margin-bottom: ${v('space-1')}; }

/* Form di modifica su schermi stretti: Navidrome ha campi e riquadri a larghezza fissa che sforano
   (difetto presente anche con gli altri temi). Classi stabili di react-admin: .edit-page / .create-page */
@media (max-width: 599.95px) {
  /* il layout di react-admin è "min-width: fit-content": serve un tetto assoluto (schermo − margini) */
  :is(.edit-page, .create-page, .show-page) { max-width: calc(100vw - 2 * ${v('space-3')}); min-width: 0; }
  :is(.edit-page, .create-page, .show-page) :is(.MuiCard-root, form, .MuiBox-root, .MuiCardContent-root) { max-width: 100%; min-width: 0; box-sizing: border-box; }
  :is(.edit-page, .create-page, .show-page) .MuiBox-root { flex-wrap: wrap; }
  :is(.edit-page, .create-page, .show-page) :is(.MuiFormControl-root, .MuiTextField-root, .MuiInputBase-root) { max-width: 100%; min-width: 0; }
}

/* ═══ Seconda revisione (docs/03 §10) ═══ */

/* 1. Selettore "Disposizione" (AlbumViewToggler, senza name): controllo segmentato.
   Navidrome marca l'opzione attiva come textPrimary e l'altra come textSecondary. */
[role='group'][aria-label='text primary button group'] {
  display: inline-flex; width: auto; gap: 2px; padding: 3px;
  border-radius: ${v('radius-pill')}; background-color: ${v('surface-2')};
  box-shadow: inset 0 0 0 1px ${v('border-subtle')};
}
.MuiMenu-paper [role='group'][aria-label='text primary button group'] { margin: 0 ${v('space-3')} ${v('space-2')}; background-color: ${v('state-hover')}; }
/* desktop: Button con etichetta; mobile: IconButton. Attivo = *Primary, inattivo = *Secondary */
[role='group'][aria-label='text primary button group'] > .MuiButtonGroup-grouped {
  height: 30px !important; min-width: 30px; margin: 0; padding: 0 ${v('space-3')} !important;
  border: 0 !important; border-radius: ${v('radius-pill')} !important;
  font-size: ${v('text-sm')}; color: ${v('text-secondary')} !important; background-color: transparent;
}
[role='group'][aria-label='text primary button group'] > .MuiIconButton-root { padding: 0 ${v('space-2')} !important; }
[role='group'][aria-label='text primary button group'] > .MuiButtonGroup-grouped:is(.MuiButton-textPrimary, .MuiIconButton-colorPrimary) {
  background-color: ${v('surface-raised')}; color: ${v('text')} !important; box-shadow: ${v('shadow-1')};
}
[role='group'][aria-label='text primary button group'] > .MuiButtonGroup-grouped:is(.MuiButton-textSecondary, .MuiIconButton-colorSecondary):hover {
  background-color: ${v('state-hover')}; color: ${v('text')} !important;
}
[role='group'][aria-label='text primary button group'] .MuiButton-label > span { padding: 0; }
/* titolo "Disposizione" nel menu ⋮ e titolo "Colonne da mostrare": overline come le sezioni dei menu */
.MuiMenu-paper .MuiMenu-list > div > p.MuiTypography-root,
.MuiMenu-paper .MuiMenu-list > p.MuiTypography-root {
  margin: ${v('space-2')} ${v('space-3')} ${v('space-2')};
  font-size: ${v('text-2xs')}; font-weight: ${v('weight-semibold')}; text-transform: uppercase;
  letter-spacing: ${v('tracking-wide')}; color: ${v('text-muted')};
}

/* 2. Pannello "Attività": testo come gli altri pannelli (14 px, non 16), etichetta attenuata, valore tabulare */
.MuiPopover-paper > .MuiCard-root .MuiCardContent-root > .MuiBox-root {
  font-size: ${v('text-md')}; line-height: ${v('leading-snug')}; gap: ${v('space-3')}; margin-top: ${v('space-2')};
}
.MuiPopover-paper > .MuiCard-root .MuiCardContent-root > .MuiBox-root > :first-child { color: ${v('text-secondary')}; }
.MuiPopover-paper > .MuiCard-root .MuiCardContent-root > .MuiBox-root > :last-child {
  color: ${v('text')}; font-variant-numeric: tabular-nums; text-align: right;
}

/* 4. Avatar nelle tabelle (artisti tondi, playlist quadrate come le copertine) e nelle liste mobile.
   40 px in righe da 56: 8 px sopra e sotto. Un solo bordo a filo dell'immagine, nessun cambio all'hover.
   Il wrapper Artwork è inline-flex: lo rendiamo flex per toglierlo dalla linea di base (era 3 px più su). */
/* !important: la lista artisti impone 4 px di padding con un foglio senza name */
.MuiTableCell-root.column-id:has(> div > img) { height: 40px; padding-top: ${v('space-2')} !important; padding-bottom: ${v('space-2')} !important; }
.MuiTableCell-root.column-id > div:has(> img),
.MuiListItemAvatar-root > div:has(> img) {
  display: flex !important; vertical-align: middle;
  width: 40px !important; height: 40px !important; min-width: 40px; overflow: hidden;
  border-radius: ${v('radius-sm')};
  box-shadow: inset 0 0 0 1px ${v('border')}, ${v('shadow-1')};
  position: relative;
}
/* il bordo va SOPRA l'immagine (inset su un pseudo-elemento), così non resta un pixel di stacco */
.MuiTableCell-root.column-id > div:has(> img)::after,
.MuiListItemAvatar-root > div:has(> img)::after {
  content: ''; position: absolute; inset: 0; border-radius: inherit; pointer-events: none;
  box-shadow: inset 0 0 0 1px ${v('border')};
}
.MuiTableCell-root.column-id > div:has(> img) > img,
.MuiListItemAvatar-root > div:has(> img) > img { width: 100% !important; height: 100% !important; object-fit: cover; }
/* artisti: cerchio (la riga artista ha la colonna con il numero di album) */
.MuiTableRow-root:has(td.column-albumCount) td.column-id > div:has(> img),
.MuiListItemAvatar-root > div:has(> img) { border-radius: 50%; }
.MuiListItemAvatar-root { display: flex; align-items: center; margin-right: ${v('space-3')}; }

/* 4b. Intestazione del disco negli album multi-disco ("Disco 1"): miniatura come gli avatar delle liste — 40 px, 8 px sopra
   e sotto (riga da 56), angoli radius-sm, filo interno sopra l'immagine. Navidrome la disegna a 48 px a filo della riga.
   L'<img> non ha contenitore: il filo è un outline con offset negativo (segue gli angoli arrotondati). */
.MuiTableCell-root[colspan]:has(> h6 > img) { padding-top: ${v('space-2')} !important; padding-bottom: ${v('space-2')} !important; }
.MuiTableCell-root[colspan] > h6:has(> img) { gap: ${v('space-3')}; }
.MuiTableCell-root[colspan] > h6 > img {
  width: 40px !important; height: 40px !important; margin: 0 !important;
  border-radius: ${v('radius-sm')} !important;
  outline: 1px solid ${v('border')}; outline-offset: -1px; box-shadow: ${v('shadow-1')};
}

/* 6. Select vuoti ("—"): l'etichetta resta sollevata, il bordo passa sotto come una tacca */
.MuiFormControl-root:has(.MuiSelect-select > span:only-child) > .MuiInputLabel-outlined:not(.MuiInputLabel-shrink) {
  transform: translate(14px, -6px) scale(0.75);
  padding: 0 ${v('space-1')}; margin-left: calc(-1 * ${v('space-1')});
  background-color: ${v('surface-2')};
}
.MuiFormControl-root:has(.MuiSelect-select > span:only-child) > .MuiInputLabel-filled:not(.MuiInputLabel-shrink) {
  transform: translate(${v('space-3')}, 6px) scale(0.78);
}

/* 7. Liste vuote: il blocco vuoto al centro dell'area visibile (le liste piene restano invariate) */
#main-content:has(> .list-page > div:first-child > svg:first-child) {
  min-height: calc(100dvh - ${v('size-appbar')});
  box-sizing: border-box;
}
.list-page:has(> div:first-child > svg:first-child) {
  flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center;
}

/* Sidebar: copertina della playlist al posto dell'icona (patch al menu): miniatura allineata alle icone */
.byloth-sidebar-cover {
  width: 20px; height: 20px; flex: none; border-radius: ${v('radius-xs')};
  box-shadow: inset 0 0 0 1px ${v('border-subtle')}; background-color: ${v('surface-3')};
}

/* Sidebar compatta: icone centrate nel loro riquadro. Container query sulla larghezza del drawer, così
   l'adattamento segue anche l'animazione di apertura/chiusura. */
.MuiDrawer-paper { container-type: inline-size; container-name: by-sidebar; }
/* Rientro continuo: min(rientro normale, centratura nella pillola). La centratura dipende dalla larghezza del
   drawer (100cqw), che si anima: le icone scorrono INSIEME alla sidebar in apertura e in chiusura.
   (Con una soglia "≤ 80 px" il ricentraggio scattava solo a fine chiusura: icone in ritardo.)
   pillola = drawer − 2 × 8 px di margine; icona 20 px → centrata con padding (pillola − 20) / 2. */
.MuiDrawer-paper .MuiMenuItem-root { --by-item-pad: ${v('space-3')}; }
.MuiDrawer-paper :is(.MuiCollapse-root, .MuiCollapse-container) .MuiMenuItem-root { --by-item-pad: ${v('space-8')}; }
.MuiDrawer-paper .MuiMenuItem-root {
  padding-left: min(var(--by-item-pad), calc((100cqw - 2 * ${v('space-2')} - 20px) / 2)) !important;
  /* niente transizione sul padding (Navidrome ne mette una sua): lo guida già la larghezza animata */
  transition-property: background-color, color !important;
}

/* 8. Barra di selezione flottante: sopra il player se c'è; il contenuto riceve spazio in fondo così niente
   resta coperto */
/* il pannello del player è sempre nel DOM: c'è davvero solo se la coda ha brani */
body:has(.react-jinke-music-player-main .audio-item) [data-test='bulk-actions-toolbar'] { bottom: calc(${v('size-player')} + ${v('space-4')}); }
#main-content:has(.MuiTableBody-root .MuiCheckbox-root.Mui-checked) { padding-bottom: calc(56px + 2 * ${v('space-4')}); }

/* 10. "utente (player)" nel pannello In riproduzione: Navidrome usa il colore "disabilitato" (2:1) */
.MuiPopover-paper .MuiListItem-root p.MuiTypography-root:last-child { color: ${v('text-muted')}; }

/* 11. "-- None --" / "-- All --" dei filtri (testo fisso nel JSX): la voce vuota è sempre la prima dei
   suggerimenti (react-admin la mette in testa). Ne mostriamo un "—" come negli altri select. */
[role='listbox'][id^='downshift'] > .MuiPaper-root > .MuiMenuItem-root:first-child > div { font-size: 0; }
[role='listbox'][id^='downshift'] > .MuiPaper-root > .MuiMenuItem-root:first-child > div::before {
  content: '—'; font-size: ${v('text-md')}; color: ${v('text-muted')};
}

/* checkbox nei menu (colonne da mostrare): compatte, voci alte come le altre (36 px) */
.MuiMenu-paper .MuiMenuItem-root .MuiCheckbox-root { padding: ${v('space-1')}; margin: 0 ${v('space-1')} 0 calc(-1 * ${v('space-1')}); }
.MuiMenu-paper .MuiMenuItem-root .MuiCheckbox-root svg { font-size: 20px; }
/* voce vuota dei select (allowEmpty): un trattino attenuato al posto del nulla */
.MuiMenu-list li[data-value='']::before,
.MuiSelect-select > span:only-child::before { content: '—'; color: ${v('text-muted')}; }
.MuiMenu-list li[data-value=''] { min-height: 36px; }

/* Tooltip: entrano dal lato del bersaglio (MUI imposta già transform-origin per placement) */
.MuiTooltip-popper { pointer-events: none; }

.MuiTableCell-root.column-title { color: ${v('text')}; font-weight: ${v('weight-medium')}; }
.MuiTableCell-root.column-trackNumber, .MuiTableCell-root.column-duration,
.MuiTableCell-root.column-playCount, .MuiTableCell-root.column-year { color: ${v('text-muted')}; }

.MuiTableBody-root .MuiTableRow-root:has(.MuiCheckbox-root.Mui-checked) { background-color: ${v('state-selected')}; }
.MuiTableBody-root .MuiTableRow-root:has(.MuiCheckbox-root.Mui-checked):hover { background-color: ${v('accent-soft-hover')} !important; }

/* Righe "Disco N" nelle tabelle brani (foglio senza name): come intestazioni di sezione */
.MuiTableRow-root td[colspan] { color: ${v('text')}; font-weight: ${v('weight-semibold')}; }

/* ⋮ "colonne da mostrare" (ToggleFieldsMenu, senza name): Navidrome lo alza di 0,5em → disallineato in
   ogni toolbar. Lo riportiamo in riga con gli altri bottoni. */
.MuiToolbar-root div:has(> .MuiIconButton-root[aria-label='more']) { top: 0 !important; }

/* Sidebar: transizione lunga e lenta all'inizio. All'apertura Navidrome blocca il thread ~110 ms (montaggio
   delle voci): con 140 ms l'animazione finiva prima del primo fotogramma (docs/02 §4). */
.MuiDrawer-docked > .MuiDrawer-paper,
.MuiDrawer-docked > .MuiDrawer-paper > div > div {
  transition: width ${v('dur-drawer')} ${v('ease-in-out')} !important;
}

/* Liste a scomparsa del menu laterale: niente sfondo grigio di default */
.MuiDrawer-paper .MuiCollapse-container,
.MuiDrawer-paper .MuiCollapse-root { background: transparent; }

/* Pannello "Info" e About: tabelle compatte, etichette attenuate */
.MuiDialog-paper .MuiTableCell-root { height: 40px; }
.MuiDialog-paper .MuiTableCell-root:first-child { color: ${v('text-muted')}; }

/* Lightbox copertine */
.ril__outer { background-color: ${v('scrim')} !important; backdrop-filter: blur(12px); }
.ril__toolbar { background-color: transparent !important; }

/* ═══ 6. Player (navidrome-music-player) ═══ */
${P} { font-family: ${v('font')}; }
${P} .music-player-panel {
  height: ${v('size-player')};
  background-color: ${v('glass')};
  backdrop-filter: saturate(1.4) blur(20px);
  -webkit-backdrop-filter: saturate(1.4) blur(20px);
  border-top: 1px solid ${v('border-subtle')};
  box-shadow: none;
  color: ${v('text')};
  z-index: ${v('z-player')};
}
${PANEL} { padding: 0 ${v('space-6')}; gap: ${v('space-2')}; }

/* copertina: quadrata e ferma (il disco che gira è un vezzo che distrae) */
${PANEL} .img-content {
  width: 52px; height: 52px; flex: none;
  border-radius: ${v('radius-sm')};
  background-size: cover !important;
  box-shadow: ${v('shadow-2')}, inset 0 0 0 1px ${v('border-subtle')};
  transition: ${T('transform', 'base')};
}
${PANEL} .img-content:hover { transform: scale(1.05); }
${PANEL} .img-rotate { animation: none !important; }

/* titolo + barra di avanzamento */
${PANEL} .progress-bar-content { padding: 0 ${v('space-4')}; min-width: 0; }
${PANEL} .progress-bar-content .audio-title { display: flex; align-items: center; min-width: 0; }
${PANEL} .progress-bar-content .audio-main { margin-top: ${v('space-1')}; align-items: center; }
${PANEL} .progress-bar-content .audio-main .current-time,
${PANEL} .progress-bar-content .audio-main .duration {
  flex: 0 0 auto; min-width: 40px;
  font-size: ${v('text-2xs')}; font-weight: ${v('weight-medium')};
  font-variant-numeric: tabular-nums; color: ${v('text-muted')};
}
${PANEL} .progress-bar-content .audio-main .current-time { text-align: right; }
${PANEL} .progress-bar-content .progress-bar { margin: 0 ${v('space-3')}; }

/* slider (avanzamento e volume): binario tenue, traccia chiara, maniglia che compare all'hover */
${P} .rc-slider { padding: 6px 0; cursor: pointer; }
/* il pacchetto forza il binario bianco con !important in tema scuro: serve !important anche qui */
${P} .rc-slider-rail { background-color: ${v('state-active')} !important; height: 4px; }
${PANEL} .rc-slider-track { background-color: ${v('text-secondary')}; height: 4px; transition: ${T('background-color')}; }
${PANEL} .rc-slider-handle {
  width: 12px; height: 12px; margin-top: -4px;
  border: 0; background-color: ${v('text')};
  box-shadow: ${v('shadow-1')};
  /* rc-slider scrive transform inline (translateX -50%): usiamo la proprietà indipendente 'scale', che agisce
     attorno all'origine del riquadro NON traslato. Il centro visibile è il bordo sinistro di quel riquadro:
     l'origine va lì, altrimenti il pallino compare/scompare spostato in avanti di mezza larghezza. */
  scale: 0;
  transform-origin: 0 50%;
  transition: ${T('scale, box-shadow')};
}
${PANEL} .rc-slider:hover .rc-slider-track, ${PANEL} .rc-slider-track:active { background-color: ${v('accent')}; }
${PANEL} .rc-slider:hover .rc-slider-handle,
${PANEL} .rc-slider-handle:focus-visible,
${PANEL} .rc-slider-handle-dragging { scale: 1; }
${PANEL} .rc-slider-handle:active { box-shadow: 0 0 0 6px ${v('accent-soft')}; }
${PANEL} .rc-slider-handle:focus-visible { outline: 2px solid ${v('focus-ring')}; outline-offset: 2px; }
${PANEL} .progress-bar .progress-load-bar { background-color: ${v('state-hover')}; top: 6px; }

/* controlli */
${PANEL} .player-content { padding-left: ${v('space-4')}; flex-basis: auto; gap: ${v('space-1')}; }
${PANEL} .player-content > .group,
${PANEL} .player-content > li.item {
  flex: none; margin: 0; min-width: 40px; height: 40px;
  display: inline-flex; align-items: center; justify-content: center;
  border-radius: 50%; color: ${v('text-secondary')};
  transition: ${T('background-color, color, transform')};
}
${PANEL} .player-content > .group:hover { background-color: ${v('state-hover')}; color: ${v('text')}; }
/* premuto: solo il pulsante sotto il dito. Il primo gruppo contiene precedente/play/successivo: non si rimpicciolisce
   tutto insieme (ogni pulsante ha il suo :active qui sotto) */
${PANEL} .player-content > .group:not(:first-child):active { background-color: ${v('state-active')}; transform: scale(0.94); }
${PANEL} .player-content > .group:first-child { border-radius: ${v('radius-pill')}; gap: ${v('space-1')}; padding: 0; }
${PANEL} .player-content > .group:first-child:hover { background: transparent; }
${PANEL} .player-content > .group:first-child .group {
  width: 40px; height: 40px; align-items: center; justify-content: center; border-radius: 50%;
  color: ${v('text-secondary')}; transition: ${T('background-color, color, transform')};
}
${PANEL} .player-content > .group:first-child .group:hover { background-color: ${v('state-hover')}; color: ${v('text')}; }
${PANEL} .player-content > .group:first-child .group:not(.play-btn):active { background-color: ${v('state-active')}; transform: scale(0.94); }
${PANEL} .player-content svg { font-size: 22px; }
${PANEL} .player-content .prev-audio svg,
${PANEL} .player-content .next-audio svg { font-size: 26px; }
/* play/pausa: l'icona è già un cerchio pieno → la coloriamo d'accento e la ingrandiamo */
${PANEL} .player-content .play-btn { padding: 0 !important; }
/* Play/Pausa: cerchio d'accento con l'icona Material degli altri Play (non l'icona FontAwesome ingrandita).
   Stesso effetto del grande Play della pagina album: bagliore, hover ingrandito, pressione. */
${PANEL} .player-content .play-btn {
  position: relative; width: 40px !important; height: 40px !important; margin: 0 ${v('space-1')};
  border-radius: 50% !important; background-color: ${v('accent')} !important;
  box-shadow: 0 6px 20px ${v('accent-glow')};
  transition: background-color ${v('dur-fast')} ${v('ease-standard')}, box-shadow ${v('dur-fast')} ${v('ease-standard')}, transform ${v('dur-base')} ${v('ease-spring')};
}
${PANEL} .player-content .play-btn svg,
.react-jinke-music-player-mobile-toggle .play-btn svg { visibility: hidden; }
${PANEL} .player-content .play-btn::after,
.react-jinke-music-player-mobile-toggle .play-btn::after {
  content: ''; position: absolute; inset: 0; margin: auto; width: 24px; height: 24px;
  background-color: ${v('on-accent')};
  -webkit-mask: ${ICON_PLAY} center / contain no-repeat; mask: ${ICON_PLAY} center / contain no-repeat;
}
${PANEL} .player-content .play-btn${PAUSE_SHOWN}::after,
.react-jinke-music-player-mobile-toggle .play-btn${PAUSE_SHOWN}::after {
  -webkit-mask-image: ${ICON_PAUSE}; mask-image: ${ICON_PAUSE};
}
${PANEL} .player-content .play-btn:hover { background-color: ${v('accent-hover')} !important; transform: scale(1.04); box-shadow: 0 8px 28px ${v('accent-glow')}; }
${PANEL} .player-content .play-btn:active { background-color: ${v('accent-active')} !important; transform: scale(0.96); }
/* In caricamento (es. dopo uno "salta"): il pacchetto sostituisce il Play con uno spinner verde. Resta lo stesso cerchio
   d'accento del Play, nella stessa posizione: cambia solo l'icona, che gira sul proprio centro. */
${PANEL} .player-content .loading-icon,
.react-jinke-music-player-mobile-toggle .loading-icon {
  display: inline-flex !important; align-items: center; justify-content: center; padding: 0 !important;
  border-radius: 50% !important; background-color: ${v('accent')} !important; box-shadow: 0 6px 20px ${v('accent-glow')};
  cursor: progress;
}
${PANEL} .player-content .loading-icon { width: 40px !important; height: 40px !important; margin: 0 ${v('space-1')}; }
.react-jinke-music-player-mobile-toggle .loading-icon { width: 64px; height: 64px; margin: 0 ${v('space-6')}; }
${PANEL} .player-content .loading-icon:hover { background-color: ${v('accent')} !important; }
:is(${PANEL} .player-content, .react-jinke-music-player-mobile-toggle) .loading-icon .loading {
  width: auto !important; height: auto !important; padding: 0; background: none !important;
  transform-origin: 50% 50%; line-height: 0;
}
:is(${PANEL} .player-content, .react-jinke-music-player-mobile-toggle) .loading-icon svg {
  color: ${v('on-accent')} !important; font-size: 18px !important; display: block;
}
.react-jinke-music-player-mobile-toggle .loading-icon svg { font-size: 26px !important; }
/* spinner altrove nel player (coda): colore del tema, non il verde del pacchetto */
${P} .loading svg { color: ${v('accent')}; }
${PANEL} .player-content .loop-btn.active,
${PANEL} .player-content .lyric-btn-active,
${PANEL} .player-content .lyric-btn-active svg { color: ${v('accent')} !important; }
${PANEL} .player-content .audio-lists-btn { background: transparent; box-shadow: none; height: 40px; min-width: 40px; width: auto; padding: 0 ${v('space-2')}; border-radius: ${v('radius-pill')}; gap: ${v('space-1')}; }
${PANEL} .player-content .audio-lists-btn .audio-lists-num { font-size: ${v('text-xs')}; font-weight: ${v('weight-semibold')}; font-variant-numeric: tabular-nums; margin-left: 2px; }
${PANEL} .player-content .play-sounds { border-radius: ${v('radius-pill')}; width: auto; padding: 0 ${v('space-2')}; gap: ${v('space-2')}; }
${PANEL} .player-content .play-sounds:hover { background: transparent; }
${PANEL} .player-content .play-sounds .sounds-icon { margin-right: 0; }
${PANEL} .player-content .play-sounds .sound-operation { flex: none; width: 96px; }
${PANEL} .player-content .destroy-btn svg { font-size: 22px; }
${PANEL} .player-content li.item { list-style: none; border-radius: ${v('radius-pill')}; width: auto; }
${PANEL} .player-content li.item .MuiIconButton-root { width: 40px; height: 40px; }

/* niente verde del pacchetto all'hover/pressione: le icone ereditano il colore del bottone
   (testo pieno all'hover, come tutte le icone dell'app); gli stati attivi restano d'accento */
${P} svg:hover, ${P} svg:active { color: inherit; }
${PANEL} .player-content .audio-lists-btn > .group:hover,
${PANEL} .player-content .audio-lists-btn > .group:hover > svg { color: ${v('text')}; }
${PANEL} .player-content .audio-lists-btn:hover { background-color: ${v('state-hover')}; color: ${v('text')}; }
.react-jinke-music-player-mobile-operation .item:hover, .react-jinke-music-player-mobile-header-right:hover { color: ${v('text')}; }

/* suggerimento "modalità di riproduzione" */
${P} .play-mode-title {
  background: ${v('tooltip-bg')}; color: ${v('tooltip-text')};
  border-radius: ${v('radius-sm')}; padding: 6px 10px;
  font-size: ${v('text-xs')}; font-weight: ${v('weight-medium')};
  box-shadow: ${v('shadow-2')};
}

/* coda: pannello che nasce dal bottone della coda (angolo in basso a destra) */
${P} .audio-lists-panel {
  bottom: calc(${v('size-player')} + ${v('space-2')});
  right: ${v('space-4')};
  width: 440px; height: 460px;
  border-radius: ${v('radius-lg')};
  background-color: ${v('glass-overlay')};
  backdrop-filter: blur(20px) saturate(1.4); -webkit-backdrop-filter: blur(20px) saturate(1.4);
  color: ${v('text')};
  box-shadow: ${v('shadow-4')}, inset 0 0 0 1px ${v('border')};
  transform-origin: calc(100% - 96px) 100%;
}
${P} .audio-lists-panel.show { animation-duration: ${v('dur-slow')}; animation-timing-function: ${v('ease-enter')}; }
${P} .audio-lists-panel.hide { animation-duration: ${v('dur-base')}; animation-timing-function: ${v('ease-exit')}; }
${P} .audio-lists-panel-header { border-bottom: 1px solid ${v('border-subtle')}; box-shadow: none; text-shadow: none; }
${P} .audio-lists-panel-header-title { height: 56px; padding: 0 ${v('space-4')} 0 ${v('space-5')}; font-size: ${v('text-lg')}; font-weight: ${v('weight-semibold')}; }
${P} .audio-lists-panel-header-num { color: ${v('text-muted')}; font-weight: ${v('weight-medium')}; font-variant-numeric: tabular-nums; }
${P} .audio-lists-panel-header-line { background: ${v('border')}; height: 20px; margin: 0 ${v('space-2')}; }
${P} .audio-lists-panel-header-close-btn,
${P} .audio-lists-panel-header-delete-btn {
  width: 36px; height: 36px; align-items: center; justify-content: center; border-radius: 50%;
  color: ${v('text-secondary')}; transition: ${T('background-color, color')};
}
${P} .audio-lists-panel-header-close-btn:hover,
${P} .audio-lists-panel-header-delete-btn:hover { background: ${v('state-hover')}; color: ${v('text')}; }
${P} .audio-lists-panel-header-close-btn:hover svg { animation: none !important; }
${P} .audio-lists-panel svg { font-size: 20px; }
${P} .audio-lists-panel-content { height: calc(100% - 57px); padding: ${v('space-1_5')}; }
${P} .audio-lists-panel-content .audio-item {
  line-height: 1.3; min-height: 44px; padding: 0 ${v('space-3')};
  border-radius: ${v('radius-sm')}; border: 0;
  color: ${v('text-secondary')}; font-size: ${v('text-md')};
  transition: ${T('background-color, color')};
}
${P} .audio-lists-panel-content .audio-item:nth-child(odd) { background-color: transparent; }
${P} .audio-lists-panel-content .audio-item:hover,
${P} .audio-lists-panel-content .audio-item:active { background-color: ${v('state-hover')}; color: ${v('text')}; }
${P} .audio-lists-panel-content .audio-item:hover .group:not([class='.player-delete']) svg { color: inherit; }
${P} .audio-lists-panel-content .audio-item.playing { background-color: ${v('accent-soft')}; color: ${v('accent-text')}; }
${P} .audio-lists-panel-content .audio-item.playing svg,
${P} .audio-lists-panel-content .audio-item.playing .player-singer { color: ${v('accent-text')} !important; }
${P} .audio-lists-panel-content .audio-item .player-name { padding: 0 ${v('space-3')} 0 ${v('space-1')}; font-weight: ${v('weight-medium')}; }
${P} .audio-lists-panel-content .audio-item .player-singer { width: 120px; font-size: ${v('text-xs')}; color: ${v('text-muted')}; text-align: right; }
${P} .audio-lists-panel-content .audio-item .player-delete { opacity: 0; transition: ${T('opacity')}; }
${P} .audio-lists-panel-content .audio-item:hover .player-delete,
${P} .audio-lists-panel-content .audio-item:focus-within .player-delete { opacity: 1; }
${P} .audio-lists-panel-content .audio-item .player-delete:hover svg { animation: none; color: ${v('danger')}; }
${P} .audio-lists-panel-content .no-data { color: ${v('text-muted')}; }
${P} .audio-lists-panel-sortable-highlight-bg { background-color: ${v('accent-soft-hover')} !important; }
/* riordino trascinando (SortableJS in modalità "fallback", patch queueSortable.js): maniglia al passaggio del mouse nel
   posto dell'icona di stato, segnaposto d'accento dove il brano cadrà, copia sollevata che segue il puntatore */
${P} .audio-lists-panel-content .audio-item:not(.playing) .player-status { position: relative; }
${P} .audio-lists-panel-content .audio-item:not(.playing) .player-status::before {
  content: ''; position: absolute; inset: 0; margin: auto; width: 18px; height: 18px;
  background-color: currentColor; opacity: 0; transition: ${T('opacity')};
  -webkit-mask: ${ICON_DRAG} center / contain no-repeat; mask: ${ICON_DRAG} center / contain no-repeat;
}
${P} .audio-lists-panel-content .audio-item:not(.playing):hover .player-status::before { opacity: 0.6; }
${P} .audio-lists-panel-content .audio-item.by-queue-ghost {
  background-color: ${v('accent-soft')} !important; color: transparent !important;
  box-shadow: inset 0 0 0 1px ${v('accent-soft-hover')};
}
${P} .audio-lists-panel-content .audio-item.by-queue-ghost > * { visibility: hidden; }
${P} .audio-lists-panel-content .audio-item.by-queue-fallback {
  opacity: 1 !important; cursor: grabbing;
  background-color: ${v('surface-raised')} !important; color: ${v('text')} !important;
  box-shadow: ${v('shadow-3')}, inset 0 0 0 1px ${v('border')};
}
${P} .audio-lists-panel-content .audio-item.by-queue-fallback .player-delete { opacity: 0; }
/* mentre si trascina, le altre righe non reagiscono al passaggio del puntatore */
${P} .audio-lists-panel-content-wrap:has(.by-queue-ghost) .audio-item:not(.playing):not(.by-queue-fallback):hover { background-color: transparent; color: ${v('text-secondary')}; }
${P} .audio-lists-panel-content-wrap:has(.by-queue-ghost) .audio-item:hover .player-delete,
${P} .audio-lists-panel-content-wrap:has(.by-queue-ghost) .audio-item:hover .player-status::before { opacity: 0; }
${P} .audio-lists-panel-content-wrap:has(.by-queue-ghost),
${P} .audio-lists-panel-content-wrap:has(.by-queue-ghost) * { cursor: grabbing !important; }
@media (prefers-reduced-motion: reduce) {
  ${P} .audio-lists-panel-content .audio-item { transition: none; }
}

/* testi sincronizzati */
${P} .music-player-lyric {
  color: ${v('accent-text')};
  font-weight: ${v('weight-bold')};
  letter-spacing: ${v('tracking-snug')};
  text-shadow: 0 2px 12px ${v('text-shadow')};
}

/* ═══ 7. Player mobile (schermo intero) ═══ */
.react-jinke-music-player-mobile {
  background: radial-gradient(120% 70% at 50% 0%, ${v('accent-soft')} 0%, transparent 60%), ${v('bg')} !important;
  color: ${v('text')};
  padding: ${v('space-4')} ${v('space-6')} calc(${v('space-6')} + env(safe-area-inset-bottom));
}
.react-jinke-music-player-mobile-header { padding-top: env(safe-area-inset-top); }
.react-jinke-music-player-mobile-header-title { font-size: ${v('text-md')}; }
.react-jinke-music-player-mobile-header-right { color: ${v('text-secondary')}; }
.react-jinke-music-player-mobile-cover {
  width: min(78vw, 360px) !important; height: auto !important; aspect-ratio: 1;
  border: 0 !important; border-radius: ${v('radius-xl')} !important;
  box-shadow: ${v('shadow-4')};
  overflow: hidden; margin: ${v('space-8')} auto ${v('space-6')} !important;
}
.react-jinke-music-player-mobile-cover .cover { width: 100%; height: 100%; object-fit: cover; animation: none !important; border-radius: 0 !important; }
.react-jinke-music-player-mobile-progress .current-time,
.react-jinke-music-player-mobile-progress .duration { color: ${v('text-muted')}; font-variant-numeric: tabular-nums; font-size: ${v('text-xs')}; }
.react-jinke-music-player-mobile-progress .rc-slider-track { background-color: ${v('text')}; }
.react-jinke-music-player-mobile-progress .rc-slider-handle { background-color: ${v('text')}; border: 0; width: 16px; height: 16px; margin-top: -6px; box-shadow: ${v('shadow-1')}; }
.react-jinke-music-player-mobile-toggle .group { color: ${v('text')}; }
.react-jinke-music-player-mobile-toggle .play-btn {
  position: relative; width: 64px; height: 64px; padding: 0 !important; margin: 0 ${v('space-6')};
  display: inline-flex; align-items: center; justify-content: center;
  border-radius: 50%; background-color: ${v('accent')}; box-shadow: 0 6px 20px ${v('accent-glow')};
  transition: background-color ${v('dur-fast')} ${v('ease-standard')}, transform ${v('dur-base')} ${v('ease-spring')};
}
.react-jinke-music-player-mobile-toggle .play-btn:active { background-color: ${v('accent-active')}; transform: scale(0.96); }
.react-jinke-music-player-mobile-toggle .play-btn::after { width: 36px; height: 36px; }
.react-jinke-music-player-mobile-toggle .prev-audio svg,
.react-jinke-music-player-mobile-toggle .next-audio svg { font-size: 40px !important; }
.react-jinke-music-player-mobile-operation .item { color: ${v('text-secondary')}; }
.react-jinke-music-player-mobile-operation .item .active,
.react-jinke-music-player-mobile-operation .loop-btn.active { color: ${v('accent')}; }
.audio-lists-panel-mobile { border-radius: ${v('radius-xl')} ${v('radius-xl')} 0 0 !important; right: 0 !important; width: 100% !important; bottom: 0 !important; height: 85vh !important; }
.audio-lists-panel-mobile .audio-item:not(.audio-lists-panel-sortable-highlight-bg) { background-color: transparent !important; }
.audio-lists-panel-mobile .audio-item.playing:not(.audio-lists-panel-sortable-highlight-bg) { background-color: ${v('accent-soft')} !important; }

/* mini player tondo (modalità ridotta su schermi stretti) */
.react-jinke-music-player .music-player-controller {
  background-color: ${v('surface-overlay')} !important; color: ${v('accent')} !important;
  box-shadow: ${v('shadow-3')}, inset 0 0 0 1px ${v('border')};
}
.react-jinke-music-player .audio-circle-process-bar circle.stroke { stroke: ${v('accent')} !important; }
.react-jinke-music-player .audio-circle-process-bar circle.bg { stroke: ${v('state-active')} !important; }

/* ═══ 9. Player mobile Byloth (patch: ui/src/audioplayer/MobilePlayer.jsx; docs/03 §Player mobile) ═══
   Un'unica isola di vetro: da barra in fondo (8 px dai lati, 64 px) a schermo intero. La forma la disegna il JS con
   clip-path (che ritaglia anche i clic); qui solo l'aspetto. La UI mobile della libreria resta montata ma nascosta. */
body.by-mp-on .react-jinke-music-player-mobile,
body.by-mp-on .react-jinke-music-player { display: none !important; }
body.by-mp-on .audio-lists-panel, body.by-mp-on .music-player-lyric { z-index: calc(${v('z-player')} + 10) !important; }
body.by-mp-on #main-content { padding-bottom: calc(${v('space-6')} + env(safe-area-inset-bottom)); }
.by-mp {
  position: fixed; inset: 0; z-index: ${v('z-player')};
  clip-path: inset(calc(100% - 72px - env(safe-area-inset-bottom)) 8px calc(8px + env(safe-area-inset-bottom)) 8px round 14px);
  background-color: ${v('glass-overlay')};
  backdrop-filter: saturate(1.4) blur(24px); -webkit-backdrop-filter: saturate(1.4) blur(24px);
  color: ${v('text')}; font-family: ${v('font')};
  -webkit-tap-highlight-color: transparent;
}
.by-mp, .by-mp *, .by-mp *::before, .by-mp *::after { box-sizing: border-box; }
.by-mp button { font: inherit; color: inherit; background: none; border: 0; padding: 0; cursor: pointer; }
.by-mp :focus-visible { outline: 2px solid ${v('focus-ring')}; outline-offset: 2px; }
.by-mp .MuiSvgIcon-root { font-size: 24px; display: block; }
.by-mp-grads { position: absolute; inset: 0; pointer-events: none; opacity: 0; }
.by-mp-grad { position: absolute; inset: 0; }
.by-mp-grad-b { opacity: 0; }
.by-mp-bi { width: 44px; height: 44px; flex: none; border-radius: 50%; display: grid; place-items: center; color: ${v('text-secondary')}; }
.by-mp-bi:active { background-color: ${v('state-active')}; }
.by-mp-bi.on { color: ${v('accent')}; }
.by-mp-bi:disabled { opacity: .38; cursor: default; }
.by-mp-bi svg { width: 24px; height: 24px; }
.by-mp-pp {
  width: 40px; height: 40px; flex: none; border-radius: 50%; display: grid; place-items: center;
  background-color: ${v('accent')} !important; color: ${v('on-accent')} !important;
  transition: background-color ${v('dur-fast')} ${v('ease-standard')}, transform ${v('dur-base')} ${v('ease-spring')};
}
.by-mp-pp:active { background-color: ${v('accent-active')} !important; transform: scale(0.96); }
.by-mp-t { font-weight: ${v('weight-semibold')}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.by-mp-s { font-size: ${v('text-sm')}; color: ${v('text-secondary')}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.by-mp-titles { flex: 1; min-width: 0; }
.by-mp img { user-select: none; -webkit-user-drag: none; }

/* barra ridotta */
.by-mp-mini {
  position: absolute; left: 8px; right: 8px; bottom: calc(8px + env(safe-area-inset-bottom)); height: 64px;
  display: flex; align-items: center; gap: 2px; padding: 0 8px 0 10px; overflow: hidden;
  border-radius: ${v('radius-lg')}; border: 1px solid ${v('border-subtle')};
  touch-action: none; user-select: none; -webkit-user-select: none; will-change: transform, opacity;
}
.by-mp-mline { position: absolute; left: 0; right: 0; top: 0; height: 2px; background-color: ${v('border-subtle')}; }
.by-mp-mline i { display: block; height: 100%; width: 100%; background-color: ${v('accent')}; transform-origin: 0 0; transform: scaleX(0); }
.by-mp-mstrip { position: relative; flex: 1; min-width: 0; height: 100%; overflow: hidden; border-radius: ${v('radius-sm')}; }
.by-mp-ms { position: absolute; inset: 0; display: flex; align-items: center; gap: ${v('space-3')}; will-change: transform; }
.by-mp-ms img { width: 44px; height: 44px; flex: none; border-radius: ${v('radius-sm')}; box-shadow: ${v('shadow-1')}; object-fit: cover; }
.by-mp-ms .by-mp-lv { margin-left: -4px; }
.by-mp-lv:empty { width: 0; }

/* schermo intero */
.by-mp-full {
  position: absolute; inset: 0; display: flex; flex-direction: column; overflow: hidden;
  padding: env(safe-area-inset-top) ${v('space-6')} calc(${v('space-5')} + env(safe-area-inset-bottom));
  visibility: hidden; opacity: 0; will-change: transform, opacity;
}
.by-mp-head { display: flex; align-items: center; height: 60px; margin: 0 -12px; touch-action: none; user-select: none; -webkit-user-select: none; }
.by-mp-head .by-mp-bi { color: ${v('text')}; }
.by-mp-from { flex: 1; min-width: 0; text-align: center; }
.by-mp-from small { display: block; font-size: ${v('text-xs')}; color: ${v('text-secondary')}; }
.by-mp-from a, .by-mp-from span { display: block; font-size: ${v('text-sm')}; font-weight: ${v('weight-semibold')}; color: ${v('text')}; text-decoration: none; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.by-mp-stage { position: relative; height: var(--by-mp-wc); margin: clamp(8px, 3vh, 28px) calc(-1 * ${v('space-6')}) 0; touch-action: none; user-select: none; -webkit-user-select: none; flex: none; }
.by-mp-fc {
  position: absolute; top: 0; left: calc(50% - var(--by-mp-wc) / 2); width: var(--by-mp-wc); height: var(--by-mp-wc);
  border-radius: ${v('radius-xl')}; box-shadow: ${v('shadow-4')}; object-fit: cover; will-change: transform; pointer-events: none;
}
.by-mp-istrip { position: relative; height: 56px; flex: none; margin: clamp(16px, 3.5vh, 32px) calc(-1 * ${v('space-6')}) 0; overflow: hidden; touch-action: none; user-select: none; -webkit-user-select: none; }
.by-mp-ii { position: absolute; inset: 0; display: flex; align-items: center; gap: ${v('space-2')}; padding: 0 12px 0 ${v('space-6')}; will-change: transform; }
.by-mp-ii .by-mp-t { font-size: ${v('text-xl')}; line-height: 1.3; }
.by-mp-ii .by-mp-s { font-size: ${v('text-md')}; }
.by-mp-prog { margin-top: 14px; flex: none; }
.by-mp-radio { visibility: hidden; }
.by-mp-rail { position: relative; height: 24px; touch-action: none; cursor: pointer; }
.by-mp-rail::before { content: ''; position: absolute; left: 0; right: 0; top: 10px; height: 4px; border-radius: 2px; background-color: ${v('state-active')}; }
.by-mp-rail i { position: absolute; left: 0; top: 10px; height: 4px; width: 100%; border-radius: 2px; background-color: ${v('text')}; transform-origin: 0 0; transform: scaleX(0); }
.by-mp-rail b { position: absolute; top: 4px; left: -8px; width: 16px; height: 16px; border-radius: 50%; background-color: ${v('text')}; box-shadow: ${v('shadow-1')}; }
.by-mp-times { display: flex; justify-content: space-between; font-size: ${v('text-xs')}; color: ${v('text-secondary')}; font-variant-numeric: tabular-nums; }
.by-mp-ctrl { display: flex; align-items: center; justify-content: space-between; margin-top: clamp(6px, 2vh, 18px); flex: none; }
.by-mp-big { width: 56px; height: 56px; color: ${v('text')}; }
.by-mp-big svg { width: 36px; height: 36px; }
.by-mp-pp-big { width: 64px; height: 64px; box-shadow: 0 6px 20px ${v('accent-glow')}; }
.by-mp-pp-big svg { width: 34px; height: 34px; }
.by-mp-ops { display: flex; justify-content: space-around; margin-top: auto; padding-top: ${v('space-3')}; }
.by-mp-fly {
  position: absolute; left: 0; top: 0; display: none; transform-origin: 0 0; pointer-events: none;
  object-fit: cover; box-shadow: ${v('shadow-3')}; will-change: transform;
}

/* barra di avanzamento del player desktop: nei salti (clic, cambio di brano) scorre in dur-base; trascinando segue il dito */
${PANEL} .progress-bar .rc-slider-track { transition: ${T('background-color')}, width ${v('dur-base')} ${v('ease-enter')}; }
${PANEL} .progress-bar .rc-slider-handle { transition: ${T('scale, box-shadow')}, left ${v('dur-base')} ${v('ease-enter')}; }
${PANEL} .progress-bar .rc-slider:has(.rc-slider-handle-dragging) .rc-slider-track { transition: ${T('background-color')}; }
${PANEL} .progress-bar .rc-slider:has(.rc-slider-handle-dragging) .rc-slider-handle { transition: ${T('scale, box-shadow')}; }

/* ═══ 8. Movimento ridotto (WCAG 2.3.3): niente traslazioni né scale, solo colori ═══ */
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: ${v('dur-none')} !important;
    animation-iteration-count: 1 !important;
    transition-duration: ${v('dur-none')} !important;
    scroll-behavior: auto !important;
  }
}
`
