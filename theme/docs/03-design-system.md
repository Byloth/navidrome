# 03 — Design system "Byloth"

Questo documento descrive le **regole**. I **valori** stanno solo in `src/byloth/tokens.js`, che genera le variabili
CSS `--by-*`. Se una regola e un valore non coincidono, vale il file dei token e va corretto questo documento.

## 1. Principi

1. **La musica è il contenuto.** Le copertine sono l'unico elemento a colori pieni. L'interfaccia intorno resta
   neutra (inchiostro bluastro). L'accento azzurro si usa solo per ciò che è *attivo, selezionato o primario*.
2. **Interattivo ≠ statico, sempre.** Tutto ciò che si clicca ha almeno due di questi segnali:
   - cursore `pointer`;
   - stato hover visibile (velo o colore);
   - focus da tastiera con anello azzurro;
   - feedback alla pressione (`scale(0.97)` o velo più scuro).

   Il testo statico non cambia mai all'hover. I link nel testo sono `--by-accent-text`, i bottoni hanno forma
   (pillola o cerchio).
3. **Una sola azione primaria per schermata**: il grande bottone Play pieno. Le altre azioni sono "ghost" (testo e
   icona, velo all'hover). Il flusso naturale (album → play → coda/player) è guidato dalla gerarchia, non da blocchi:
   le azioni secondarie restano tutte disponibili.
4. **Profondità con le superfici, non con le ombre.** Cinque gradini di superficie (`bg` → `surface-1/2/3` →
   `surface-overlay`) con hairline `border-subtle`. Le ombre servono solo agli elementi che galleggiano (menu,
   dialog, player, copertine in hover).
5. **Movimento che spiega.** Ogni animazione nasce dal punto da cui è stata generata (`transform-origin`), dura
   poco e si spegne con `prefers-reduced-motion`.

## 2. Colore (dark, accento blu)

| Ruolo | Uso |
|---|---|
| `bg` | canvas dell'app, sotto tutto |
| `surface-1` | app bar, sidebar, player (in versione `glass` con blur) |
| `surface-2` | card, pannelli, tabelle, dettagli album |
| `surface-3` | hover di card e righe |
| `surface-overlay` | menu, popover, dialog, tooltip |
| `text` / `text-secondary` / `text-muted` | titoli e corpo / metadati / informazioni terziarie (tutti ≥ 4,5:1 su ogni superficie) |
| `border-subtle` / `border` / `border-strong` | hairline / separatori / contorni di controlli (≥ 3:1) |
| `accent` | riempimento del primario, slider, indicatori attivi |
| `accent-text` | link e testo d'accento (≥ 7:1) |
| `accent-soft` | fondo di voci selezionate (menu attivo, chip selezionati, righe selezionate) |
| `state-hover` / `state-active` | velo neutro su hover e pressione |
| `focus-ring` | anello di focus da tastiera |

Contrasti verificati da `tools/contrast.mjs` (eseguito dai test).

## 3. Tipografia

- **Inter** variabile (assi `wght` e `opsz`), ospitata dal tema: nessuna richiesta a terzi. Sottoinsiemi
  latin + latin-ext.
- `font-feature-settings: 'cv11', 'ss01'` per la "a" a un piano e numeri più leggibili. I numeri in colonna
  (durate, contatori, tempo del player) usano `tabular-nums`.
- Gerarchia:

| Livello | Dimensione | Peso | Uso |
|---|---|---|---|
| display | `clamp(26–44px)` | 700, tracking −0,02em | titolo album/artista/playlist |
| h6 / titolo pagina | 18 | 600 | app bar, titoli di dialog |
| corpo | 14 | 400/500 | tabelle, menu, form |
| card title | 14 | 600 | titolo album in griglia |
| card subtitle | 13 | 400, `text-secondary` | artista in griglia |
| meta | 12–13 | 500, `text-muted` | anno, numero brani, durate |
| overline | 11 | 600, maiuscolo, tracking 0,06em | intestazioni di tabella, sezioni del menu |

- I bottoni **non** sono in maiuscolo: maiuscole solo per le overline.

## 4. Spaziatura e dimensioni

- Griglia da **4 px**. Si usano solo i gradini `space-*`: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64.
- Ritmo:
  - 8 tra icona e testo;
  - 12 tra elementi affini;
  - 16–24 tra gruppi;
  - 32+ tra sezioni.
- Controlli:
  - altezza 40 px (32 in versione compatta);
  - sul touch il bersaglio è almeno 44 px (WCAG 2.5.8 chiede ≥ 24; noi 40 su desktop e 44 su touch).
- Raggi:
  - 6 per chip e badge piccoli;
  - 10 per bottoni rettangolari, input, voci di menu;
  - 14 per card e pannelli;
  - 20 per dialog;
  - pillola per bottoni testuali e chip;
  - cerchio per i bottoni icona.
- Le copertine hanno raggio 10 in griglia e 14 in pagina, sempre con hairline interna
  (`box-shadow: inset 0 0 0 1px`) perché le copertine scure non si "perdano" sul fondo.

## 5. Stati interattivi

| Stato | Elemento neutro | Elemento d'accento (primario) |
|---|---|---|
| riposo | trasparente | `accent` pieno, testo `on-accent` |
| hover (solo `@media (hover:hover)`) | velo `state-hover` | `accent-hover` + ombra lieve |
| focus da tastiera (`:focus-visible`) | anello 2 px `focus-ring` con 2 px di stacco | idem |
| pressione (`:active`) | velo `state-active`, `scale(0.97)` | `accent-active`, `scale(0.97)` |
| selezionato | `accent-soft` + testo `accent-text` | — |
| disabilitato | opacità 0,38, nessun hover, cursore `default` | idem |

- Il focus **non** compare al clic con il mouse (solo `:focus-visible`).
- Il ripple di MUI resta, ma attenuato (opacità 0,12) perché coerente con lo stato `active`.

## 6. Movimento

| Elemento | Entrata | Uscita | Origin |
|---|---|---|---|
| menu / popover | fade + `scale(0.96→1)`, `dur-base`, `ease-enter` | fade, `dur-fast`, `ease-exit` | lato dell'ancora (calcolato da MUI Popover → `transform-origin` inline, va rispettato) |
| dialog | fade + `scale(0.98→1)` + `translateY(8px→0)`, `dur-slow` | fade, `dur-fast` | centro |
| tooltip | fade + `translateY(4px→0)`, `dur-fast` | fade | lato del bersaglio (MUI lo imposta per placement) |
| card album hover | `translateY(-2px)`, ombra 2→3, `dur-base` | inverso | — |
| bottone play sulla card | fade + `scale(0.8→1)`, `ease-spring` | fade | centro del bottone |
| voci di menu/righe | colore di fondo, `dur-fast` | — | — |
| cambio pagina | contenuto `opacity 0→1` + `translateY(4px→0)`, `dur-base` | — | — |
| cuore "preferito" | `scale(1→1.25→1)`, `ease-spring` | — | centro |

- Si animano solo `opacity` e `transform` (più colori e ombre su elementi piccoli): niente animazioni di layout.
- Con `prefers-reduced-motion: reduce` tutte le durate vanno a ~0 e spariscono le traslazioni; restano i cambi di
  colore.

## 7. Accessibilità (WCAG 2.2 AA, nei limiti del tema)

- Contrasti:
  - testo ≥ 4,5:1, testo grande ≥ 3:1;
  - componenti e focus ≥ 3:1;
  - verifica automatica sui token e axe-core sulle pagine.
- Il focus si vede sempre: anello 2 px + 2 px di stacco, mai coperto (`scroll-padding` sotto app bar e player).
- Bersagli ≥ 24×24 px ovunque, 44×44 sul touch.
- Nessuna informazione affidata al solo colore (le voci attive hanno anche peso e forma).
- Reduced motion (§6).
- Il tema rispetta lo zoom del browser: unità rem per il testo dove MUI lo consente.
- Limiti: etichette ARIA, ordine del DOM e testi dipendono dal JSX di Navidrome, non dal tema. Quello che non si può
  correggere è elencato in `02-personalizzazione.md`.

## 8. Responsive

- Breakpoint MUI (`sm` 600, `md` 960, `lg` 1280).
- Sotto `sm` Navidrome cambia componenti (liste semplici, player mobile, sidebar a scomparsa): il tema li cura a parte.
- Sotto `sm`:
  - margini laterali 16;
  - bersagli 44;
  - titolo display ridotto dal `clamp`;
  - nessun overflow orizzontale a 360–390 px.

## 9. Decisioni prese sul campo (verificate con screenshot e test)

- **Barra azioni di album/playlist**:
  - il Play è un cerchio d'accento da 56 px (48 su mobile), ancorato a sinistra;
  - le azioni secondarie formano un blocco accanto, in testo 13 px;
  - se non ci stanno vanno a capo allineate a loro stesse, mai un bottone orfano sotto il Play.
- **Pagina artista**: "Brani più ascoltati" resta un'azione secondaria. Non è un "riproduci tutto": il primario
  pieno sarebbe una promessa falsa.
- **Selezione multipla**: react-admin sovrappone la barra alla toolbar (−64 px). Le nostre toolbar sono più alte,
  quindi la barra si inserisce tra toolbar e tabella (altezza 56, bordo d'accento). Le righe selezionate prendono il
  fondo `state-selected` (via `:has(.Mui-checked)`, perché la riga di Navidrome non riceve `selected`).
- **Copertina nel player**:
  - quadrata e ferma: il "disco che gira" distrae ed è poco leggibile;
  - la maniglia dello slider compare solo all'hover (proprietà `scale`, perché `transform` è scritto inline da rc-slider);
  - binario tenue, traccia chiara che diventa d'accento all'hover.
- **Griglia** (scelta dell'utente):
  - all'hover compare una sfumatura scura dal basso della copertina;
  - Play d'accento in basso a sinistra;
  - cuore e ⋮ uniti in **una pillola vetro** in basso a destra, con 4 px tra le icone;
  - su touch tutto sempre visibile e più piccolo;
  - angoli e ombra sono sul contenitore della copertina, così le ombre dei bottoni non vengono tagliate.
- **Popup** (menu, popover, pannelli in alto a destra, select): un solo aspetto.
  - Superficie `surface-overlay`, raggio 14, padding di lista 6 px, voci da 36 px.
  - Le checkbox dentro i menu sono compatte.
  - I pannelli di contenuto hanno padding 16 px.
- **Form**: ritmo verticale fisso, 12 px sopra ogni campo e 4 px sotto. L'helper non tocca mai la label del campo
  successivo.
- **Voce vuota nei select**: "—" in `text-muted`, alta come le altre voci.
- **Sidebar**: apertura e chiusura in ~320 ms con easing `in-out`.
- **Testi dei link nelle card**: alti 24 px tramite padding (WCAG 2.5.8 target size). Se gli artisti sono più di uno
  restano su una riga con l'ellissi.
- **Login**: il campo "standard" del JSX è reso come campo pieno, uguale ai form dell'app. L'immagine di sfondo
  di Navidrome resta, velata e sfocata.
- **Menu utente**: il nome dell'utente diventa un'overline. Tutte le voci hanno icona da 20 px e la stessa
  spaziatura, anche quelle che Navidrome costruisce in modi diversi (link, dialog, logout).

## 10. Seconda revisione: regole aggiunte

- **Popup di vetro**: tutti i popup (menu, select, suggerimenti, pannelli, coda) usano `glass-overlay`, cioè
  `ink.700` all'88% con `blur(20px) saturate(1.4)`.
  - 88% è il minimo per cui il testo secondario resta ≥ 4,5:1 anche sopra una copertina bianca.
  - I dialog usano lo stesso vetro, un po' più opaco.
  - I tooltip restano chiari e pieni.
- **Controllo segmentato** (Griglia/Tabella): pillola con fondo `surface-2`. L'opzione attiva ha `surface-raised`,
  testo pieno e ombra lieve; l'altra è neutra.
- **Avatar**: anello di stacco di 2 px del colore della superficie, hairline e ombra. All'hover della riga l'anello
  passa all'accento tenue. Sempre centrato in verticale.
- **Stati vuoti**: il blocco vuoto (icona, testo, azione) sta al centro dell'area visibile. Le liste piene partono
  dall'alto.
- **Barra di selezione**: pillola di vetro fissa in basso, centrata, sopra il player.
  - Entra con fade e slide dal basso.
  - Il contenuto riceve spazio in fondo, così non copre mai nulla in modo definitivo.
- **Select vuoti**: "—" attenuato e label sempre sollevata.
- **Sidebar a sezioni**: ALBUM (gruppo espandibile), LIBRERIA (Artisti, Tracce, Radio, Condivisioni), PLAYLIST.
  - "Libreria" è un'etichetta visiva del tema, testo fisso in italiano: Navidrome non ha quel gruppo.
  - Nella sidebar compatta l'etichetta diventa una linea sottile e le icone sono centrate nella loro pillola, con una
    container query sulla larghezza del drawer.
- **Gruppi espandibili**: tutti si aprono con la stessa durata (`dur-slow`). MUI la calcolerebbe dall'altezza, e un
  gruppo con una sola voce sembrava aprirsi di scatto.
- **Scrollbar**: dimensione standard del sistema, solo ricolorate.
- **Login**: la card è un popup di vetro (stesso vetro dei menu). La foto di sfondo di Navidrome resta nitida, con una
  vignettatura leggera ai bordi.
- **Play del player**: stesso effetto del Play della pagina album, cioè bagliore `0 6px 20px accent-glow`, hover
  `scale(1.04)` con bagliore più ampio e pressione `scale(0.96)`. Nessun effetto nuovo.

## 11. Terza revisione

- **Sidebar a gruppi** (patch al menu, vedi README):
  - **Album, Artisti e Tracce** sono gruppi espandibili con le stesse 7 viste (Tutti, Casuali, Preferiti, Più votati,
    Aggiunti di recente, Riprodotti di recente, I più riprodotti);
  - apertura esclusiva: aprire un gruppo chiude gli altri senza cambiare pagina;
  - chiudere un gruppo riapre quello della pagina corrente, se esiste;
  - divisore fisso dopo Tracce e prima delle Playlist, anche da compatta;
  - le voci dei gruppi rientrano di 20 px rispetto alle intestazioni, che hanno lo stesso passo verticale delle voci;
  - l'indicatore azzurro della voce attiva c'è anche da compatta;
  - ogni playlist ha a sinistra la sua copertina (il mosaico di Navidrome) da 20 px.
- **Avatar nelle tabelle**: 40 px in righe da 56 (8 px sopra e sotto). Artisti tondi, playlist quadrate con
  `radius-sm`. Un solo bordo hairline sopra l'immagine e nessun cambio all'hover.
- **Play/Pausa del player**: cerchio d'accento da 40 px (64 su mobile) con le icone Material `PlayArrow`/`Pause`,
  le stesse degli altri Play, ed effetto identico al Play della pagina album.
- **Player**: nessun verde. All'hover le icone diventano bianche come nel resto dell'app; gli stati attivi sono
  azzurri.
- **Pallino della barra di avanzamento**: compare e scompare sul posto (`transform-origin: 0 50%`, vedi docs/02).
- **Intestazione di un gruppo chiuso che contiene la voce selezionata** (es. Album chiuso mentre si è in
  Album → Preferiti): icona **piena** (disco, microfono, nota) e aspetto "selezionato", cioè fondo `accent-soft`,
  testo `accent-text` e indicatore azzurro.
  - Il criterio è la **voce selezionata**, non l'URL: il dettaglio di un album non accende "Album", e un ordinamento
    manuale di Tracce senza voce corrispondente non accende "Tracce".
  - A gruppo aperto l'intestazione è normale, perché la selezione si vede sulla voce.

## 12. Famiglia di temi

| Tema | Chiave | Modalità | Accento | Neutri |
|---|---|---|---|---|
| Byloth - Dark | `BylothTheme` (storica: la preferenza salvata resta valida) | dark | blu | `ink`, bluastri |
| Byloth - Light | `BylothLightTheme` | light | blu | `ink` |
| Frangag - Dark | `FrangagDarkTheme` | dark | verde smeraldo | `moss`, grigio-verde |
| Frangag - Light | `FrangagLightTheme` | light | verde smeraldo | `moss` |

- **Neutri `moss`**: stessa luminanza di `ink` tono per tono (generati convertendo la tinta da ~220° a ~150° a pari
  luminanza relativa), quindi i contrasti verificati restano validi.
- **Verde**: scala smeraldo. Il 400 (#34C985) è il riempimento nei temi scuri; il 600 (#137F4F), scurito, è il
  riempimento nei chiari, con testo bianco ≥ 4,5:1.
- **Modalità chiara**: stessi ruoli con valori ribaltati.
  - Canvas `ink.25`, superfici bianche, hover `ink.50`.
  - Testo `ink.900`/`650`/`500`.
  - Accento 600 per i riempimenti e 700 per i testi, con testo bianco sopra.
  - Veli scuri al posto di quelli chiari, vetro bianco all'88%, ombre leggere blu-grigie.
- **Ruoli aggiunti per i temi chiari**: `tooltip-bg`/`tooltip-text` (invertiti), `snackbar-action`,
  `scrollbar`, `text-shadow`, `switch-*`. Nessun colore grezzo resta fuori da `tokens.js`.
- **Player**: usa sempre le classi "dark" del pacchetto (già sovrascritte); i colori arrivano dai token in tutte le
  modalità.

## 13. Player mobile (patch, dal 2026-12-13)

Sugli schermi in cui la libreria del player usa la sua interfaccia mobile (`max-width: 768px`, verticale) e con un
tema Byloth, il disco girevole trascinabile della libreria è sostituito da un player nostro
(`ui/src/audioplayer/MobilePlayer.jsx` nella patch, stili in `stylesheet.js` §9). La libreria resta il motore:
audio, coda, scrobble, MediaSession, scorciatoie, pannello della coda e testi. Maquette approvata:
`mockups/player-mobile.html`.

- **Isola unica**: un solo riquadro di vetro (`glass-overlay` + blur) passa con continuità dalla barra (8 px dai lati e
  dal fondo, 64 px, `radius-lg`) allo schermo intero. La forma è un `clip-path` interpolato, che ritaglia anche i
  clic: fuori dall'isola la pagina resta cliccabile.
  - Il contenuto della barra sale col bordo e sfuma.
  - Il contenuto del player scorre col bordo, ritagliato dall'isola.
  - La copertina vola dalla miniatura alla grande, ancorata al bordo superiore.
- **Barra ridotta**: copertina 44, titolo e artista, cuoricino, Play/Pausa (cerchio d'accento da 40), linea
  d'avanzamento da 2 px in alto. Tocco o Invio aprono il player.
- **Gesti**: seguono il dito (Pointer Events; durante il gesto solo trasformazioni e opacità).
  - L'asse si decide dopo 8 px.
  - Al rilascio il gesto si completa se supera il **35%** del percorso o con un colpo rapido oltre **0,5 px/ms**,
    altrimenti torna indietro con una molla (rigidità 380, smorzamento 0,8: un piccolo rimbalzo).
  - Verticale: dalla barra o, a schermo intero, dalla copertina, dal titolo e dall'intestazione.
  - Orizzontale: anteprima del brano vicino. Il brano attuale continua a suonare finché il cambio non è confermato.
  - Inizio e fine coda: resistenza ×0,25.
- **Nastro dei brani**:
  - copertine su 5 posti (±2): quella che entra dal bordo è già pronta;
  - titolo e cuoricino su 3 posti, a tutta larghezza, in modo che escano dal bordo vero dello schermo;
  - ogni brano ha il suo cuoricino;
  - gli elementi si riusano per brano (chiave = brano): niente immagini ricaricate al cambio.
- **Vicini**: in ordine ±1; "ripeti la coda" con giro; in casuale il successivo è estratto in anticipo, quindi
  l'anteprima è il brano che partirà (anche a fine brano), e il precedente viene da una cronologia locale.
- **Cambi decisi altrove** (fine brano, MediaSession, coda): il nuovo brano entra come vicino e scorre come uno swipe.
  Una coda ricaricata con lo stesso brano non scorre.
- **Sfondo**: gradiente radiale centrato sotto la copertina, con i due colori dominanti della copertina (k-means su
  24×24), limitati finché `text-secondary` resta a 4,5:1 (AA).
  - Durante lo swipe: dissolvenza incrociata proporzionale.
  - Senza anteprima: 450 ms.
  - A cambio confermato lo scambio avviene in un colpo solo, senza fotogrammi intermedi.
- **Barra di avanzamento**: segue il tempo a ogni fotogramma. Nei salti (tocco, cambio di brano) scorre in
  **200 ms** (`dur-base`, ease-out); trascinando segue il dito.
  - Riportato su desktop: transizione su traccia e maniglia di `rc-slider`, disattivata durante il trascinamento.
- **Schermo intero**:
  - intestazione: riduci, "In riproduzione da" con link all'album;
  - copertina;
  - titolo e cuoricino;
  - avanzamento e tempi;
  - controlli: modalità (ciclo della libreria), ⏮ (oltre 3 s ricomincia il brano), Play/Pausa da 64, ⏭, coda;
  - sotto: testi e salva coda.
- **Sistema**:
  - il tasto indietro chiude: voce di cronologia con lo stesso URL, perché l'hash di react-admin non va toccato;
  - Esc chiude;
  - il fuoco va su "riduci" all'apertura;
  - con "riduci movimento" le molle diventano transizioni di 160 ms e i salti della barra sono istantanei.
- Con gli altri temi di Navidrome resta il player originale della libreria.
- **Test**: `tests/mobile-player.spec.mjs` copre gesti, anteprima, cuoricino, fine brano, assenza di salti dello sfondo,
  axe, il tema non Byloth e la barra desktop animata.

## 14. Sesta revisione (2026-12-23)

- **Pulsanti del player premuti uno alla volta**: precedente, play e successivo stanno in un unico gruppo della libreria;
  l'effetto "premuto" (`scale(0.94)`) vale per il singolo pulsante, mai per il gruppo.
- **Coda riordinabile** (patch `queueSortable.js`): al passaggio del mouse, al posto dell'icona di stato compare la maniglia
  `drag_indicator` (60%); mentre si trascina, il posto d'arrivo è un segnaposto `accent-soft` con contorno `accent-soft-hover`
  e la riga trascinata è sollevata (`surface-raised`, `shadow-3`). Le altre righe non reagiscono al puntatore finché si trascina.
  Animazione di riordino 180 ms; con "riduci movimento" nessuna transizione.
- **Clic destro** (patch `rightClickMenu.js`): stesso menu dei tre puntini, nel punto del clic. Come i menu del sistema si
  apre sotto e a destra del puntatore, verso l'alto se il clic è sotto il 55% della finestra e verso sinistra se mancano 280 px.
  Restano al browser: campi di testo, testo selezionato, Maiusc+clic destro, tocco lungo.
- Test: `tests/review6.spec.mjs`.
- **Coda condivisa con l'account** (patch `sharedQueue.js`): nessun elemento visivo nuovo; alla riapertura il player è in
  pausa sul brano e al punto salvati.

## 15. App desktop: barra del titolo e gesto (2026-12-23)

Maquette approvata: artefatto "App desktop: barra del titolo e gesti" (copia locale `mockups/app-titlebar.dc.html`).
- Barra alta 40 px, colori presi dalla barra in alto della pagina (opaca anche se quella è di vetro); finestra non attiva →
  testi spenti, come le barre di sistema.
- Sinistra: icona dell'app (menu nativo del sistema), separatore, Indietro/Avanti 32×32 (spenti al 38% quando non si può).
- Centro della finestra: brano in corso in una pillola `state-hover`, con barre animate (ferme in pausa, nessuna animazione
  con "riduci movimento"); sotto i 720 px resta solo il titolo, sotto i 520 px sparisce.
- Destra: riduci, ingrandisci/ripristina, chiudi 46×40, chiudi rosso `#c42b1c` al passaggio (convenzione di Windows).
- Gesto a due dita, con le soglie di Chrome perché si senta uguale nel browser e nell'app: il cerchio compare dopo 60 px di
  scorrimento orizzontale ed è pieno al 30% del lato più lungo dello schermo; poi diventa d'accento e lasciando (o restando
  oltre la soglia per 300 ms) si cambia pagina. Cerchio di 44 px, vetro sfocato (`blur(20px) saturate(1.4)`) finché non è
  pronto; entra dal bordo e si ferma lì; la freccia ruota fino a puntare dove si andrà.
  Gesti di seguito: dopo un cambio di pagina il touchpad continua a mandare eventi per inerzia, sempre più piccoli; un
  evento molto più grande del precedente (oltre il doppio + 2 px, dopo 500 ms di attesa) apre un gesto nuovo anche senza
  pausa, così due gesti consecutivi non richiedono di muovere il mouse in mezzo.
- Nessun effetto elastico negli scorrimenti dell'app, né orizzontale né verticale (decisione utente 2026-12-23).
