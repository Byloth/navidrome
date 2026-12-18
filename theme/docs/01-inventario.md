# 01 — Inventario tecnico della web UI di Navidrome v0.65.0

Fonte: `ui/src` dei sorgenti di Navidrome v0.65.0 (React 17, react-admin 3.19,
Material-UI v4.12, `@material-ui/lab` 4.0.0-alpha.61, player `navidrome-music-player` 4.25.6).
Tutti i percorsi sotto sono relativi a `ui/src/` salvo dove indicato. Solo fatti verificati nel codice.

Convenzioni:
- **ND-name** = nome passato a `makeStyles(..., { name: 'ND…' })`: è la chiave usabile in `theme.overrides`.
- "senza name" = `makeStyles` anonimo: **non** raggiungibile via `theme.overrides`, solo via CSS globale
  (`player.stylesheet`) con selettori strutturali/`Mui*`.

---

## 0. Fatti trasversali importanti per chi scrive un tema

1. **Nomi di classe in produzione.** `@material-ui/styles/createGenerateClassName` genera nomi leggibili
   (`.MuiButton-root`) **solo** per fogli il cui `name` inizia con `Mui`. Tutti gli altri (`ND…`, `Ra…`, anonimi)
   in produzione diventano `jss<N>` (`productionPrefix = 'jss'`); in sviluppo `<Name>-<chiave>-<N>` oppure
   `makeStyles-<chiave>-<N>`. Quindi nel CSS globale sono stabili solo: classi `Mui*`, classi `Mui-*` di stato
   (`Mui-checked`, `Mui-disabled`, `Mui-error`, `Mui-focused`, `Mui-focusVisible`, `Mui-required`, `Mui-expanded`,
   `Mui-selected`), classi non-JSS scritte a mano (player `.react-jinke-music-player-*`, `songTitle`,
   `songArtist`, `songAlbum`, `item`, lightbox `ril__*`), id (`#react-admin-title`, `#menu-appbar`,
   `#context-menu`, `#now-playing-title`, `#search`) e attributi (`aria-current="page"`, `aria-label`, ecc.).
   Eccezione: se un foglio `Mui*` è sotto un `ThemeProvider` annidato MUI aggiunge un contatore (`MuiX-root-N`).
2. **`theme.overrides[Name]`** si applica a ogni `makeStyles`/`withStyles` con quel `name` (anche quelli di
   react-admin `Ra…` e di MUI `Mui…`). Chiavi inesistenti vengono ignorate senza errori.
3. **Nomi condivisi**: alcuni componenti Navidrome riusano nomi di react-admin, quindi un override colpisce
   entrambi: `RaList` (anche `album/AlbumSongs.jsx` e `playlist/PlaylistSongs.jsx`), `RaSimpleList`
   (`common/SimpleList.jsx`), `RaLink` (`common/Linkify.jsx`), `RaDeleteWithConfirmButton`
   (`library/DeleteLibraryButton.jsx`, `user/DeleteUserButton.jsx`, `missing/DeleteMissingFilesButton.jsx`).
4. **Nessun `CssBaseline`** viene renderizzato (grep in `src/` fuori da `themes/`, in `ra-ui-materialui/lib`,
   `react-admin/lib`, `ra-core/lib`: zero occorrenze). Gli override `MuiCssBaseline` presenti in
   `themes/nautiline.js` e `themes/nutball.js` non hanno quindi effetto pratico. Font e stili globali si
   iniettano solo tramite `player.stylesheet` (o `index.css`, che non fa parte del tema).
5. **AppBar**: `AppBar` di react-admin ha `color` di default `'secondary'` (`ra-ui-materialui/lib/layout/AppBar.js:95`),
   quindi senza override lo sfondo è `palette.secondary.main` (classe `MuiAppBar-colorSecondary`).
6. **`useCurrentTheme`** aggiunge sempre a ogni tema `props.MuiUseMediaQuery = { noSsr: true }`,
   `props.MuiPopover = { disableScrollLock: true }`, `props.MuiSwitch = { color: 'primary' }` (gli `props` del
   tema vengono fusi, non sostituiti).
7. **Tre ThemeProvider distinti**: il Layout (react-admin `Layout` con `theme={useCurrentTheme()}`), il Login
   (`LoginWithTheme`, `ThemeProvider` + `createMuiTheme(theme)`) e il Player (`audioplayer/Player.jsx`,
   `ThemeProvider` + `createMuiTheme(theme)`). Il `<Player />` è figlio di `<RAAdmin>` e react-admin lo monta nella
   fase "registration" di `CoreAdminRouter` (fuori dal Layout). Il DOM del player è un `createPortal` su
   `document.body`.
8. **Share player** (`share/SharePlayer.jsx`, link pubblici `/share/...`): `App.jsx` restituisce direttamente
   `<SharePlayer />` quando `config.enableSharing && shareInfo`; **non** passa da `useCurrentTheme`, quindi
   **né `theme` MUI né `player.stylesheet`** vengono applicati. Usa `theme: 'auto'` del player e
   `mobileMediaQuery: ''` (layout mobile sempre).

---

## 1. Route e pagine

### 1.1 Montaggio (`App.jsx`, `routes.jsx`)

- Router: `createHashHistory()` → URL del tipo `#/album/...`.
- `<RAAdmin>` con `layout={Layout}` (`layout/Layout.jsx`), `loginPage={Login}` (`layout/Login.jsx`),
  `logoutButton={Logout}` (`layout/Logout.jsx`), `customRoutes` da `routes.jsx`.
- `AppWithHotkeys` avvolge tutto in `<HotKeys keyMap>` (react-hotkeys) e `<DndProvider backend={HTML5Backend}>`
  (react-dnd: trascinamento di album/brani/artisti/dischi verso le playlist della sidebar).
- Custom route: **`/personal`** → `personal/Personal.jsx` (con layout).
- Risorse senza UI (solo dati): `translation`, `genre`, `tag`, `playlistTrack`, `keepalive`, `insights`, `config`;
  `transcoding` senza view per i non-admin.

### 1.2 Risorse (`<Resource>` in `App.jsx`)

| Risorsa | Visibilità | Views (componente) | `options` | Icona menu |
|---|---|---|---|---|
| `album` | tutti | list `album/AlbumList.jsx`, show `album/AlbumShow.jsx` | `subMenu: 'albumList'` | (voci in `albumLists.jsx`) |
| `artist` | tutti | list `artist/ArtistList.jsx`, show `artist/ArtistShow.jsx` | — | `MicNoneOutlined` / attiva `Mic` |
| `song` | tutti | list `song/SongList.jsx` | — | `MusicNoteOutlined` / `MusicNote` |
| `radio` | tutti (admin: + create/edit) | list `radio/RadioList.jsx`, create `RadioCreate.jsx`, edit `RadioEdit.jsx` | — | `RadioOutlined` / `Radio` |
| `share` | se `config.enableSharing` | list `share/ShareList.jsx`, edit `share/ShareEdit.jsx` | — | `ShareOutlined` / `Share` |
| `playlist` | tutti | list `PlaylistList.jsx`, create `PlaylistCreate.jsx`, edit `PlaylistEdit.jsx`, show `PlaylistShow.jsx` | `subMenu: 'playlist'` | `QueueMusicOutlined` / `QueueMusic` |
| `user` | tutti (menu utente) | list `user/UserList.jsx`, edit `UserEdit.jsx`, create `UserCreate.jsx` | `subMenu: 'settings'` | `MdSupervisorAccount` (admin) / `MdPerson` (utente) assegnata in `AppBar.jsx` |
| `player` | tutti | list `player/PlayerList.jsx`, edit `PlayerEdit.jsx`, create `PlayerCreate.jsx` | `subMenu: 'settings'`, label `resources.player.menuName` | `BsFillMusicPlayerFill` (react-icons/bs) |
| `transcoding` | admin | list `TranscodingList.jsx`; se `enableTranscodingConfig`: edit/create; altrimenti show `TranscodingShow.jsx` | `subMenu: 'settings'` | `MdTransform` |
| `library` | admin | list `library/LibraryList.jsx`, edit `LibraryEdit.jsx`, create `LibraryCreate.jsx` | `subMenu: 'settings'` | `MdLibraryMusic` |
| `missing` | admin | list `missing/MissingFilesList.jsx` | `subMenu: 'settings'` | `GrDocumentMissing` |
| `plugin` | admin e `config.pluginsEnabled` | list `plugin/PluginList.jsx`, show `plugin/PluginShow.jsx` | `subMenu: 'settings'` | `VscExtensions` |

Le icone "outlined/filled" usano `layout/DynamicMenuIcon.jsx`: icona piena se `location.pathname` inizia con
`/<path>` (attributi `data-testid="icon"` / `"activeIcon"`).

### 1.3 Album

- **`/album`** e **`/album/<tipo>`** → `album/AlbumList.jsx` (con `withWidth()`). Se manca la query string
  reindirizza a `/album/<tipo>?<params>` (default: vista salvata in Personal, altrimenti `recentlyAdded`).
- Liste predefinite (`album/albumLists.jsx`, chiave → icona → parametri):
  - `all` → `AlbumOutlined`/`Album` → `sort=name&order=ASC`
  - `random` → `Shuffle` → `sort=random`
  - `starred` (se `enableFavourites`) → `FavoriteBorder`/`Favorite` → `filter={"starred":true}`
  - `topRated` (se `enableStarRating`) → `StarBorder`/`Star` → `filter={"has_rating":true}`
  - `recentlyAdded` → `LibraryAddOutlined`/`LibraryAdd`
  - `recentlyPlayed` → `VideoLibraryOutlined`/`VideoLibrary`
  - `mostPlayed` → `Repeat`
- Titolo: `Title` (`common/Title.jsx`): desktop (`md+`) "Navidrome - Album - <lista>", mobile solo testo.
- Filtri (`AlbumFilter`, `Filter variant="outlined"`): `SearchInput` sempre visibile (id `search`), artista
  (Autocomplete), generi (AutocompleteArray, chip alti 24px), etichetta, grouping, mood, media, releaseType,
  `NullableBooleanInput` compilation/played, `NumberInput` year, starred (label = icona `Favorite`),
  missing (solo admin).
- Toolbar (`album/AlbumListActions.jsx`): bottone filtri + `ToggleFieldsMenu` (≥ `sm`) oppure solo
  `AlbumViewToggler` (xs). `AlbumViewToggler` = `ButtonGroup variant="text"` con due `Button` react-admin
  (`ViewModule` = griglia, `ViewHeadline` = tabella; colore `primary` per la vista attiva, `secondary` per l'altra).
- **Variante griglia** `album/AlbumGridView.jsx` (`state.albumView.grid === true`):
  - `GridList` (`cellHeight='auto'`, `spacing=20`), colonne per larghezza: xs 2, sm 3, md 4, lg 6, xl 9.
  - Tile: `div.albumContainer` → `Link.link` con `Cover` (div quadrato `coverContainer` + `Artwork`) e
    `GridListTileBar` (overlay con `PlayButton` come `subtitle` e `AlbumContextMenu color="white"` come
    `actionIcon`) → `Link.albumLink` con nome (`Typography.albumName` dentro `OverflowTooltip`) ed eventuale
    `albumversion` (`Typography.albumVersion`) → sottotitolo = `ArtistLinkField` oppure, in pagina artista,
    `AlbumDatesField` (classe `albumSubtitle`).
  - Desktop (`md+`): overlay `tileBar` con `opacity: 0` e `pointerEvents: none`, visibile su
    `.link:hover`/`:focus-within`. Mobile: `tileBarMobile` sempre visibile.
  - Album mancante (`record.missing`): classe `missingAlbum` (`opacity: .3`), niente PlayButton.
  - Caricamento: `Loading` di react-admin (`RaLoading`) finché mancano dati o durante il re-roll di `random`.
  - Riferimento a `classes.gridListTile` su `GridListTile`: chiave **non definita** nel makeStyles (className `undefined`).
- **Variante tabella** `album/AlbumTableView.jsx`: `Datagrid` RA con riga trascinabile; colonne
  name, artist, songCount, playCount, year (`RangeField`), mood, duration, size, rating, createdAt
  (`createdAt`, `size` spente di default; molte solo `md+`), `AlbumContextMenu` a fine riga (visibile
  all'hover su desktop). Su **xs** usa `SimpleList` (`common/SimpleList.jsx`, primary = nome, secondary =
  artista + rating, tertiary = anni, `rightIcon` = `AlbumContextMenu`).
- `<ExpandInfoDialog content={<AlbumInfo />} />` montato in fondo alla lista (aperto da "Info" del menu contestuale).
- Paginazione: `common/Pagination.jsx` (wrapper di RA `Pagination`); album per pagina da
  `common/useAlbumsPerPage.jsx` (xs/sm/md 12, lg 18, opzioni `[3,6,12]×4`…); per `random` la paginazione è
  nascosta durante il re-roll.
- **`/album/:id/show`** → `album/AlbumShow.jsx`: `AlbumDetails` (Card) + `ReferenceManyField` su `song` con
  `AlbumSongs` (`perPage=0`, nessuna paginazione) e `AlbumActions` come toolbar.
  - `album/AlbumDetails.jsx` (ND `NDAlbumDetails`): Card → copertina (`Artwork fit="contain"`, clic = lightbox)
    → `CardContent` con titolo `Typography h5` (lg) / `h6` + `LoveButton color="primary"`, `albumversion`,
    `ArtistLinkField`, riga meta (date, n. brani, durata, dimensione separati da " · "), `RatingField`
    (se `enableStarRating`), generi come chip (`ArrayField`/`SingleFieldList`/`ChipField`, solo `lg+`; altrimenti
    testo), link esterni (`AlbumExternalLinks`, non su xs), note (`Collapse` 2.75em, solo `lg+`) e
    `CollapsibleComment`. Sotto `lg` commento e note vanno fuori dal blocco dettagli.
    Dimensioni copertina: xs 8em, sm 10em, lg 15em.
  - `album/AlbumActions.jsx` (`TopToolbar`): bottoni RA con label: Riproduci tutto (`PlayArrow`), Casuale
    (`Shuffle`), Riproduci dopo (`RiPlayList2Fill`), Aggiungi in coda (`RiPlayListAddFill`), Aggiungi a playlist
    (`PlaylistAdd`), Condividi (`Share`, se sharing), Scarica (`CloudDownloadOutlined`, con dimensione su `md+`),
    `RefreshMetadataButton` (admin); a destra `ToggleFieldsMenu resource="albumSong"` (≥ sm).
    Tutti disabilitati se `record.missing`.
  - `album/AlbumSongs.jsx`: `ListToolbar` + Card con `BulkActionsToolbar` (`SongBulkActions`) e `SongDatagrid`
    (clic riga = riproduce da quel brano; `showDiscSubtitles`). Colonne attivabili: trackNumber (#), title
    (`SongTitleField`), artist, composer, duration, year, playCount, playDate, quality (`QualityInfo` chip),
    size, channels, bpm, genre, mood, rating; ultima colonna `SongContextMenu` (header = icona
    `FavoriteBorder`). `ExpandInfoDialog` con `SongInfo`.

### 1.4 Artisti

- **`/artist`** → `artist/ArtistList.jsx`: filtri `SearchInput` + `SelectInput role` (sempre visibili, default
  `albumartist`) + starred + missing (admin). Desktop: `Datagrid` (righe trascinabili, padding verticale 4px) con
  `ArtworkAvatar` (55×55 circolare), name, albumCount, songCount, size, playCount, rating (visibile in hover o se
  valorizzato), `ArtistContextMenu` (header = `FavoriteBorder`). **xs**: `artist/ArtistSimpleList.jsx`
  (ND `RaArtistSimpleList`). Toolbar `artist/ArtistListActions.jsx`.
- **`/artist/:id/show`** → `artist/ArtistShow.jsx` (ND `NDArtistShow`): dettagli + `ArtistActions` + griglia album
  (`AlbumGridView` dentro `ReferenceManyField`, ordinati per anno; paginazione RA solo oltre 90 album).
  - **≥ sm**: `artist/DesktopArtistDetails.jsx` (ND `NDDesktopArtistDetails`): Card `artistDetail` → Card
    `artistImage` (immagine 12rem, `borderRadius: 6em`, clic = lightbox; `ImageUploadOverlay`) → `CardContent`
    con nome (`Typography`), `LoveButton`, `RatingField`, biografia (`Collapse`), link esterni
    (`ArtistExternalLinks`: Last.fm `ImLastfm2`, MusicBrainz icona custom `icons/MusicBrainz.jsx`).
    Monta anche `ExpandInfoDialog content={<AlbumInfo/>}`.
  - **xs**: `artist/MobileArtistDetails.jsx` (ND `NDMobileArtistDetails`): `root` con sfondo = immagine artista
    (`background: url(img)`), sopra `bgContainer` alto 15rem con gradiente scuro fisso
    `linear-gradient(to bottom, rgba(52 52 52 / 72%), rgba(21 21 21))` e `backdropFilter: blur(1px)`; avatar 7rem
    tondo; biografia su una riga (`nowrap`) che si espande al clic.
  - `artist/ArtistActions.jsx` (senza name): bottoni Top songs (`PlayArrow`), Shuffle, Radio (`IoIosRadio`),
    Share, Download; durante il caricamento l'icona diventa `CircularProgress size=20`. Su xs `size="small"`.

### 1.5 Brani

- **`/song`** → `song/SongList.jsx`: filtri ricerca (`title`), generi, grouping, mood (AutocompleteArray),
  starred, missing (admin). Bulk actions `SongBulkActions`. Desktop: `SongDatagrid` con `SongTitleField`
  (icona GIF "in riproduzione"), album, artist, composer, albumArtist, trackNumber, playCount, playDate, year,
  quality, channels, duration, rating, bpm, genre, mood, comment, path, `SongContextMenu`. **xs**:
  `common/SongSimpleList.jsx` (ND `RaSongSimpleList`, 50 per pagina invece di 15). `ExpandInfoDialog` con `SongInfo`.

### 1.6 Playlist

- **`/playlist`** → `playlist/PlaylistList.jsx`: filtri ricerca `q`, proprietario, `NullableBooleanInput`;
  `Datagrid rowClick="show"` (selezionabili solo le proprie) con `ArtworkAvatar variant="square"`, name,
  ownerName, songCount, duration, updatedAt, public (`ToggleField` = `Switch`), comment, sync (auto-import),
  `EditButton` (solo se scrivibile). Bulk (non xs): `ChangePublicStatusButton` ×2 (`LockOpen`/`Lock`) +
  `BulkDeleteButton`. Nessuna variante SimpleList (su xs alcune colonne spariscono).
- **`/playlist/create`**, **`/playlist/:id`** (edit) → `PlaylistCreate.jsx`, `PlaylistEdit.jsx` (form RA).
- **`/playlist/:id/show`** → `playlist/PlaylistShow.jsx` (ND `NDPlaylistShow`): `PlaylistDetails`
  (ND `NDPlaylistDetails`: copertina quadrata + `ImageUploadOverlay`, titolo `h5`/`h6` con `OverflowTooltip`,
  `LoveButton`, statistiche, `CollapsibleComment`, lightbox) + `PlaylistSongs` (ND **`RaList`**,
  `react-drag-listview` per riordinare le righe `tr` se la playlist è modificabile; paginazione 100/250/500).
  `PlaylistActions` (senza name): Play, Shuffle, Play next, Add to queue, Share, Download, Export (+ menu).
  Bulk: `PlaylistSongBulkActions` (Remove = `MdOutlinePlaylistRemove`).
- `playlist/styles.js` definisce un `useStyles` (chiavi `container`, `albumCover`, `albumDetails`, `albumTitle`)
  **non importato da nessun file** (codice morto).

### 1.7 Radio, Share, Utenti, Player, Transcoding, Librerie, Mancanti, Plugin

| Route | Componente | Contenuto | Variante xs |
|---|---|---|---|
| `/radio` | `radio/RadioList.jsx` | Datagrid: cover (`Artwork` 40×40 se immagine caricata, altrimenti `Avatar` con `internet-radio-icon.svg`), name, homePageUrl, streamUrl, updatedAt, createdAt, `EditButton` (admin). Clic riga = riproduce la radio | `SimpleList` RA con `StreamField` come icona |
| `/radio/create`, `/radio/:id` | `RadioCreate.jsx`, `RadioEdit.jsx` | `SimpleForm` (name, streamUrl, homePageUrl); edit con copertina caricabile (`coverParent`, `cover`, `coverLoading`, `placeholder`) | — |
| `/share` | `share/ShareList.jsx` | Datagrid: link, description, contents, format, downloadable, expiresAt, lastVisitedAt, visitCount, username | `SimpleList` RA |
| `/share/:id` | `share/ShareEdit.jsx` | `SimpleForm` con campi read-only (`ReadOnlyFields`) e editabili | — |
| `/user` | `user/UserList.jsx` | Datagrid: userName, name, isAdmin, lastLoginAt, lastAccessAt, updatedAt | `SimpleList` RA |
| `/user/:id`, `/user/create` | `UserEdit.jsx`, `UserCreate.jsx` | `SimpleForm` (userName, name, email, changePassword, currentPassword/password, isAdmin, librerie `LibrarySelectionField`/`SelectLibraryInput`, scrobbleFilter, date read-only); toolbar con `DeleteUserButton` | — |
| `/player` | `player/PlayerList.jsx` | Datagrid: name, userName, transcodingId, maxBitRate, lastSeen, hasApiKey (`FaKey`) | `common/SimpleList` |
| `/player/:id` | `PlayerEdit.jsx` | `SimpleForm` + `ApiKeyInput` (font monospace, icone `MdContentCopy`/`MdDelete`/`MdRefresh`) | — |
| `/transcoding` | `TranscodingList.jsx` (+ `TranscodingShow`/`Edit`/`Create`, `TranscodingNote`) | name, targetFormat, defaultBitRate, command | `common/SimpleList` |
| `/library` | `library/LibraryList.jsx` | Datagrid: name, path, totali, lastScanAt, defaultNewUsers; bulk `LibraryListBulkActions` | `SimpleList` RA |
| `/library/:id`, `/library/create` | `LibraryEdit.jsx`, `LibraryCreate.jsx` | form con `PIDInput`, statistiche read-only, `LibraryScanButton` (`GiMagnifyingGlass`/`VscSync`), `DeleteLibraryButton` | — |
| `/missing` | `missing/MissingFilesList.jsx` | Datagrid: libraryName, path, size, updatedAt; filtro libreria; bulk `DeleteMissingFilesButton` | — |
| `/plugin` | `plugin/PluginList.jsx` | Datagrid: name, version, description, updatedAt, `ToggleEnabledSwitch`, chip d'errore (`MdError`); `empty={<PluginEmpty/>}` (RA `Empty`) | `common/SimpleList` |
| `/plugin/:id/show` | `plugin/PluginShow.jsx` | Card: `StatusCard`, `InfoCard`, `ManifestSection` (`Accordion`), `ConfigCard` (`SchemaConfigEditor`, JSON Forms con `OutlinedRenderers`), `UsersPermissionCard`, `LibraryPermissionCard`, `ErrorSection`; `Alert` di `@material-ui/lab`; `Loading` RA durante il caricamento | — |

### 1.8 Impostazioni personali (`/personal`)

`personal/Personal.jsx`: `Card` (classe `root` senza name, `marginTop: 1em`) + `Title` + `SimpleForm`
(`toolbar={null}`, `variant="outlined"`) con:
`SelectTheme` (`SelectInput source="theme"`: voce "Auto" + una voce per ogni chiave di `themes/index.js` con
`name = themeName` + voce finale "Create your own" che apre la documentazione), `SelectLanguage`,
`SelectDateFormat`, `SelectDefaultView`, `ReplayGainToggle` (`SelectInput` + `NumberInput preAmp`, se
`enableReplayGain`), `NotificationsToggle`, `LastfmScrobbleToggle` (se `lastFMEnabled`, mostra `LinearProgress`
durante il controllo), `ListenBrainzScrobbleToggle` (se `listenBrainzEnabled`, apre `ListenBrainzTokenDialog`).
`HelpMsg` = didascalia con icona `HelpOutline`.

### 1.9 Login (`layout/Login.jsx`, ND `NDLogin`)

- `LoginWithTheme` → `ThemeProvider(createMuiTheme(useCurrentTheme()))` → `Login`.
- `FormLogin`: `div.main` (100vh, `background: url(config.loginBackgroundURL)` cover) → `Card.card`
  (minWidth 300, marginTop 6em) → `div.avatar` con `img.icon` (logo `icons/android-icon-192x192.png`, 6.3em,
  margin-top -3em) → `div.systemName` con link `a.systemNameLink` "Navidrome" (colore fisso `#3f51b5`) →
  `div.welcome` (`config.welcomeMessage` come HTML) → `div.form` con due `div.input` (`TextField` MUI
  username/password) → `CardActions.actions` con `Button.button` (contained, primary, fullWidth,
  `CircularProgress` 25 durante il login). `Notification` propria in fondo.
- `FormSignUp` (primo avvio, crea admin): stessa struttura con due `div.welcome` (welcome1/welcome2), campo
  confirmPassword e `InsightsNotice` (`div.message`).

### 1.10 Pagine generiche react-admin

- 404 / route non trovata: `NotFound` RA (`RaNotFound`: `container`, `icon`, `message`, `toolbar`).
- Errore applicativo: `Error` RA (`RaError`).
- Caricamento pagina: `Loading` RA (`RaLoading`: `container`, `icon`, `message`), `LinearProgress` RA
  (`RaLinearProgress`).
- Lista vuota senza filtri: `Empty` RA (`RaEmpty`: `message`, `icon`, `toolbar`); con filtri attivi e zero
  risultati: testo nella classe `noResults` di `RaList`.

---

## 2. Layout

### 2.1 `layout/Layout.jsx`

`RALayout` (react-admin, foglio `RaLayout`: `root`, `appFrame`, `contentWithSidebar`, `content`) con
`menu={Menu}`, `appBar={AppBar}`, `notification={Notification}`, `theme={useCurrentTheme()}`.
makeStyles **senza name**: `root: { paddingBottom: 80px se la coda non è vuota, altrimenti 0 }` (spazio per il
player). Hotkey `TOGGLE_MENU` (`m`) → `toggleSidebar()`. `useSearchRefocus()` rimette il focus su
`[class*="RaSearchInput"] input` (funziona solo in sviluppo: in produzione la classe è `jss…`).

### 2.2 AppBar (`layout/AppBar.jsx`, ND `NDAppBar`)

- `RAAppBar` con `container={Fragment}` (quindi **senza** `HideOnScroll`) e `userMenu={<CustomUserMenu/>}`.
- Struttura RA (`ra-ui-materialui/lib/layout/AppBar.js`): `MuiAppBar` (color `secondary`) → `MuiToolbar`
  (`variant` `regular` su xs, `dense` altrimenti; classe `RaAppBar-toolbar`) → `SidebarToggleButton`
  (`IconButton` con icona menu, classi `RaSidebarToggleButton-menuButtonIconClosed/Open`) →
  `Typography h6 #react-admin-title` (classe `RaAppBar-title`; il titolo di pagina vi viene portalato) →
  `LoadingIndicator` (`RaLoadingIndicator`: `CircularProgress` durante le richieste, altrimenti bottone refresh)
  → user menu.
- **Non esiste una ricerca globale nell'AppBar**: la ricerca è il `SearchInput` dei filtri di ogni lista.
- `CustomUserMenu` contiene, in ordine:
  1. `NowPlayingPanel` (se `devActivityPanel` && admin && `enableNowPlaying`);
  2. `ActivityPanel` (se `devActivityPanel` && admin);
  3. `UserMenu` (Navidrome, `layout/UserMenu.jsx`) con: `PersonalMenu` (`/personal`, icona `MdTune`),
     `DialogMenuItem` Quick Connect (se `enableQuickConnect`, icona `MdPhonelink`), `Divider`, link utente
     (lista utenti per admin / proprio profilo per utente, se `enableUserEditing`), una voce per ogni risorsa con
     `subMenu: 'settings'` (player, transcoding, library, missing, plugin; icona della risorsa o `ViewList`),
     `Divider`, `DialogMenuItem` About (`MdInfo`) → `AboutDialog`; poi `Logout` (se auth interna o
     `extAuthLogoutURL`).
  4. `<Dialogs />` (dialog globali, vedi §3).
- Classi NDAppBar: `root` (colore `text.secondary`, applicata alle voci `MenuItem`/`MenuItemLink` del menu utente),
  `active` (`text.primary`, passata come `activeClassName`), `icon` (`minWidth: spacing(5)` sul `ListItemIcon`).

### 2.3 UserMenu (`layout/UserMenu.jsx`, makeStyles **senza name**)

`div.user` → `Tooltip` (label `menu.settings`) → `IconButton.button` con `Avatar.avatar` (32×32, se
`identity.avatar`) o icona `AccountCircle` → `Popover #menu-appbar` (ancorato in basso a destra) → `MenuList`:
`Card.username` (elevation 0) con `CardContent.usernameWrap` e `Typography variant="button"` (nome utente),
`Divider`, voci figlie, logout. Chiavi: `user`, `button`, `avatar`, `username`, `usernameWrap`.
Il `UserMenu` di react-admin (`RaUserMenu`) **non** è usato.

### 2.4 Sidebar / Menu

- Contenitore: `Sidebar` RA (`RaSidebar`: `root`, `docked`, `paper`, `paperAnchor*`, `modal`, `fixed`,
  `drawerPaper`): xs → `Drawer variant="temporary"`; sm → `permanent` con `div.fixed`; md+ → `permanent`.
  Larghezze RA: aperta `theme.sidebar.width` o 240, chiusa `theme.sidebar.closedWidth` o 55.
- `layout/Menu.jsx` (makeStyles **senza name**: `root`, `open` (240), `closed` (55), `active`
  (`text.primary`, bold)). Ordine:
  1. `LibrarySelector` (solo se sidebar aperta e l'utente ha più di una libreria);
  2. `SubMenu` "menu.albumList" (icona `Album`, `ExpandMore` quando aperto) con una `MenuItemLink` per ogni
     voce di `albumLists` (`/album/<tipo>`, `exact`);
  3. una `MenuItemLink` per ogni risorsa senza `subMenu` (artist, song, radio, share) con `resource.icon`;
  4. se `config.devSidebarPlaylists` e sidebar aperta: `Divider` + `PlaylistsSubMenu`; altrimenti voce "Playlist".
- `layout/SubMenu.jsx` (ND `NDSubMenu`): header = `div.headerWrapper` → `MenuItem.menuHeader` →
  `ListItemIcon.icon` + `Typography.headerText color="textSecondary"` + `IconButton` azione secondaria
  (preferiti) + `IconButton` azione (`ArrowRightOutlined` o `BiListUl`); su desktop le azioni hanno
  `actionIcon` (`opacity: 0`, visibili in hover di `headerWrapper`). Sidebar chiusa → header dentro `Tooltip`
  (placement right). Figli in `Collapse` → `List` con `sidebarIsOpen` (`& a { paddingLeft: spacing(4) }`) o
  `sidebarIsClosed` (`spacing(2)`).
- `layout/PlaylistsSubMenu.jsx`: due `SubMenu` — "menu.playlists" (icona `QueueMusic`, azione `BiListUl` →
  `/playlist`, azione secondaria `Favorite`/`FavoriteBorder` "solo preferite" se `enableFavourites`) e
  "menu.sharedPlaylists" (`QueueMusicOutlined`, solo se ci sono playlist altrui). Ogni playlist è una
  `MenuItemLink` (`/playlist/:id/show`) con `Typography variant="inherit" noWrap` in `OverflowTooltip`
  (placement right); è un drop target react-dnd.
- `MenuItemLink` di react-admin (`RaMenuItemLink`: `root`, `active`, `icon`): **Menu.jsx e AppBar.jsx passano
  `activeClassName` proprio, che sovrascrive quello RA** (in `MenuItemLink.js` `...rest` viene dopo
  `activeClassName: classes.active`). Quindi `RaMenuItemLink.active` vale solo per `PersonalMenu` e per le voci
  playlist; per le altre voci serve il selettore `&[aria-current="page"]` (impostato da `NavLink`), come fanno i
  temi esistenti. A sidebar chiusa ogni `MenuItemLink` è avvolta in `Tooltip` (placement right).

### 2.5 LibrarySelector (`common/LibrarySelector.jsx`, **senza name**)

`div.root` → `Chip.chip` (icona `LibraryMusic`, `deleteIcon` `ExpandLess`/`ExpandMore`, radius `spacing(1)`,
alto `spacing(4.8)`, minWidth 210) → `Popper.popper` (zIndex 1300) → `ClickAwayListener` → `Paper.paper` con
`Checkbox.masterCheckbox` "tutte" in `headerContainer` e un `Checkbox` per libreria. Nascosto se 0 o 1 libreria.

### 2.6 Notification (`layout/Notification.jsx`, ND `NDNotification`)

`Notification` RA (`RaNotification`: `success`, `error`, `warning`, `undo`, `multiLine`) con
`anchorOrigin = { vertical: 'top', horizontal: 'center' }` (snackbar in alto al centro) e `classes.undo` = ND
`undo` (`color: inherit`). Componente MUI sottostante: `Snackbar` + `SnackbarContent`.

### 2.7 ActivityPanel (`layout/ActivityPanel.jsx`, **senza name**)

Admin. `div.wrapper` (colore errore/avviso se server giù o versione cambiata) → `Tooltip` → `IconButton.button`
con icona `FiActivity` (o `BiError` se server giù), `CircularProgress.progress` (24px, `primary.light`) sovrapposto
durante la scansione → `Popover` → `Card.card` → `CardContent.cardContent` (stato server, conteggi scansione,
tempo, errori `BiMessageError` in `.error`) → `CardActions` con `IconButton` quick scan (`VscSync`) e full scan
(`GiMagnifyingGlass`) in `Tooltip`. Chiavi: `wrapper`, `progress`, `button`, `counterStatus`, `error`, `card`,
`cardContent`.

### 2.8 NowPlayingPanel (`layout/NowPlayingPanel.jsx`, **senza name**)

Admin + `enableNowPlaying`. `Tooltip` → `IconButton.button` → `Badge.badge` (conteggio, `& .MuiBadge-badge`)
con icona `FaRegCirclePlay` → `Popover` (`aria-labelledby="now-playing-title"`) → `Card.card` →
`CardContent.cardContent` → `Typography#now-playing-title` → `List.list` di `ListItem.listItem`:
`avatarContainer` (copertina `Avatar.avatar`, `stateOverlay` scuro `rgba(0,0,0,.45)` con icona `FaPause`
`stateIcon` se in pausa), `entryContent` (`trackTitle`, `trackDetail`, `artistLink`), `progressRow`
(`progressTime` + `LinearProgress.progressBar`, `& .MuiLinearProgress-bar`), `userInfo`.

---

## 3. Dialog, popup, menu contestuali, popover, tooltip, snackbar

### 3.1 Dialog globali (`dialogs/Dialogs.jsx`, montati dentro `CustomUserMenu`)

Tutti usano `@material-ui/core/Dialog` (`MuiDialog`, `MuiDialogTitle`, `MuiDialogContent`, `MuiDialogActions`,
`MuiBackdrop`, `MuiPaper`). Stato di apertura in Redux (`reducers/dialogReducer.js`).

| Dialog | File | Apertura | Contenuto | Props |
|---|---|---|---|---|
| Aggiungi a playlist | `AddToPlaylistDialog.jsx` (classi senza name `dialogPaper`, `dialogContent`) | `openAddToPlaylist` da menu contestuali, `AlbumActions`, `PlaylistActions`, bulk `AddToPlaylistButton`, drag | `DialogTitle` + `SelectPlaylistInput` + `Cancel`/`Add` | `fullWidth`, `maxWidth="sm"` |
| ↳ Brano duplicato | `DuplicateSongDialog.jsx` | dall'AddToPlaylist se il brano è già presente | testo + `Cancel`/`Skip`/`Add` | — |
| Salva coda | `SaveQueueDialog.jsx` | bottone `RiSaveLine` nella toolbar del player | `TextField` nome + `Cancel`/`Save` (`CircularProgress` 20 come `startIcon`) | `sm` |
| Download | `DownloadMenuDialog.jsx` | voce "Scarica" di menu/toolbar | `SimpleForm` con `BooleanInput` formato originale + `SelectInput` formato/bitrate (`useTranscodingOptions.jsx`) | `sm` |
| Condividi | `ShareDialog.jsx` | voce "Condividi" | `SimpleForm`: `TextInput` descrizione, `BooleanInput` scaricabile, formato originale / transcodifica; poi copia URL (o `prompt`) + notify | `sm` |
| Scorciatoie | `HelpDialog.jsx` | hotkey `shift+?` | `Dialog` con `DialogTitle`/`DialogContent` custom e `Table` delle hotkey (tasti come `Chip`) | — |

### 3.2 Altri dialog

| Dialog | File | Apertura |
|---|---|---|
| About | `dialogs/AboutDialog.jsx` (classi senza name: `configNameColumn`, `envVarColumn`, `copyButton`, `devSectionHeader`, `configContainer`, `tableContainer`, `devFlagsTitle`, `expandableDialog`) | voce "About" del menu utente. `Tabs` (About / Config, quest'ultima solo admin con `devUIShowConfig`), `Table` di info e link, bottone copia (`FileCopy`). `maxWidth` `sm`, `lg` sulla tab Config |
| Quick Connect | `dialogs/QuickConnectDialog.jsx` | voce menu utente se `enableQuickConnect`; `TextField` codice, Continue/Approve/Back; `maxWidth="xs"` |
| Info estese | `dialogs/ExpandInfoDialog.jsx` | voce "Info" di `AlbumContextMenu`/`SongContextMenu` (`openExtendedInfoDialog`). Montato in `AlbumList`, `DesktopArtistDetails` (contenuto `AlbumInfo`), `AlbumSongs`, `PlaylistSongs`, `SongList` (contenuto `SongInfo`). `maxWidth="md"`; contenuto = `InfoTable` (`container`, `cell`, `label`, senza name) |
| Token ListenBrainz | `dialogs/ListenBrainzTokenDialog.jsx` | toggle in Personal; `LinearProgress` durante la verifica; `maxWidth="md"` |
| Conferme RA | `Confirm` (`RaConfirm`: `confirmPrimary`, `confirmWarning`, `iconPaddingStyle`) | bottoni di cancellazione con conferma (utenti, librerie, file mancanti, bulk delete) |

`dialogs/DialogTitle.jsx`: `withStyles` **senza name** (chiavi `root`, `closeButton`; `closeButton` colore
`palette.grey[500]`, icona `Close`), `Typography variant="h5"`. `dialogs/DialogContent.jsx`: `withStyles`
**senza name** (chiave `root`). Usati da About e Help.

### 3.3 Menu contestuali

- `common/ContextMenus.jsx` → `AlbumContextMenu` / `ArtistContextMenu` (makeStyles **senza name**: `noWrap`,
  `menu` (colore da prop `color`)). Struttura: `span.noWrap` → `LoveButton` (visibile se `showLove` e preferiti
  attivi) → `IconButton` piccolo con `MoreVert` (o `MdQuestionMark` se mancante: apre direttamente Info) →
  `Menu #context-menu` (`keepMounted`) con `MenuItem`: Riproduci tutto, Riproduci dopo, Aggiungi in coda,
  Casuale, Aggiungi a playlist, Condividi, Scarica (con dimensione), Aggiorna metadati (admin), Info (no per
  artisti). Usati: tile griglia (bianco, nell'overlay), tabella album, `SimpleList` album, lista artisti,
  righe "disco" di `SongDatagrid` (`hideShare`, `hideInfo`, senza cuore).
- `common/SongContextMenu.jsx` (makeStyles **senza name**: `noWrap`): `LoveButton` + `MoreVert` + `Menu` con:
  Play now, Play next, Add to queue, Instant mix (se `enableExternalServices`), Add to playlist,
  "Mostra nella playlist" (apre un **secondo `Menu`** annidato con le playlist che contengono il brano),
  Share, Download, Info.
- `common/ToggleFieldsMenu.jsx` (**senza name**: `menuIcon`, `menu`, `columns`, `title`): `IconButton` `MoreVert`
  → `Menu` con `topbarComponent` opzionale (`AlbumViewToggler`), titolo e `MenuItem` + `Checkbox` per ogni
  colonna attivabile.
- Visibilità in hover: nelle righe di `Datagrid` (album, artisti, radio, brani) menu contestuale e rating hanno
  `visibility: hidden` su desktop e diventano visibili con `.row:hover` (chiavi `row`/`contextMenu`/`ratingField`);
  su mobile sempre visibili. `RatingField` resta visibile se ha un valore (classe `show`).

### 3.4 Popover / Popper

- `Popover #menu-appbar` (UserMenu), `Popover` ActivityPanel, `Popover` NowPlayingPanel, `Popper` del
  LibrarySelector, `Menu` (= `Popover`) di menu contestuali, ToggleFieldsMenu e `SelectInput`.
- I suggerimenti degli `Autocomplete*Input` di RA usano `RaAutocompleteSuggestionList` / `RaAutocompleteSuggestionItem`.

### 3.5 Tooltip

- MUI `Tooltip` (`MuiTooltip`): UserMenu, ActivityPanel, NowPlayingPanel, SubMenu a sidebar chiusa,
  `MenuItemLink` a sidebar chiusa, link esterni album/artista, PluginList.
- `common/OverflowTooltip.jsx` (ND `NDOverflowTooltip`, chiave `tooltip`): `Tooltip` attivo solo se il testo è
  troncato; sfondo `alpha(grey[700], .92)` (dark) / `alpha(grey[300], .92)` (light), `typography.body2`,
  `maxWidth: 300`, transizione 0. Usato per nomi album in griglia, titolo playlist, voci playlist in sidebar.
- Attributi `title` nativi: `LoveButton` (data preferito), `RatingField` (data voto), bottoni del player.

### 3.6 Lightbox copertine

`react-image-lightbox` (CSS `react-image-lightbox/style.css`, classi `ril__*`, portale su `body`), opzioni
`imagePadding: 50`, `animationDuration: 200`. Si apre al clic su: copertina in `AlbumDetails`, immagine in
`DesktopArtistDetails`/`MobileArtistDetails`, copertina in `PlaylistDetails`, mini-copertina del disco nelle righe
"Disco N" di `SongDatagrid` (immagine 48×48, radius 4px).

### 3.7 Snackbar

Unica: `Notification` (§2.6). Anche la `Login` ne monta una propria. Messaggi tipici: aggiunta a playlist,
errori HTTP, condivisione copiata, ecc.

### 3.8 Altri overlay

- `common/ImageUploadOverlay.jsx` (**senza name**: `coverOverlay`, `overlayButton`, `overlayIcon`): barra in basso a
  destra della copertina (sfondo `rgba(0,0,0,.5)`, `opacity: 0`, visibile con `*:hover > &`), icone
  `PhotoCamera`/`Delete` bianche. Su playlist (se scrivibile), artista e radio (se `enableArtworkUpload`).
- Overlay del tile album (`GridListTileBar`, §1.3).

---

## 4. Player

### 4.1 Componenti Navidrome

- `audioplayer/Player.jsx`: monta `ReactJkMusicPlayer` (default export di `navidrome-music-player`) e importa
  `navidrome-music-player/assets/index.css`. Avvolto in `ThemeProvider(createMuiTheme(theme))`.
  Opzioni fisse: `theme: theme.player?.theme || 'dark'`, `mode: 'full'`, `bounds: 'body'`,
  `showDestroy: true`, `showDownload: false`, `showLyric: true`, `showReload: false`, `showThemeSwitch: false`,
  `glassBg: false`, `toggleMode: !isDesktop` (isDesktop = `(min-width:810px)`), `restartCurrentOnPrev`,
  `quietUpdate`, `defaultPosition {top:300,left:120}`, `volumeFade 200/200`, `sortableOptions {delay:200,
  delayOnTouchOnly:true}`, `renderAudioTitle` → `AudioTitle`, `extendsContent` → `PlayerToolbar`,
  `locale` da `audioplayer/locale.js`, `className={classes.player}` (ND `NDAudioPlayer`, chiave `player`).
  Clic sulla copertina (`onCoverClick`) → `#/album/<albumId>/show`.
  Visibile solo se autenticato e coda non vuota (`player.display` = `block`/`none`).
- `audioplayer/styles.js` (ND **`NDAudioPlayer`**): chiavi `audioTitle` (link titolo, colore
  `palette.primary.dark`, no underline), `songTitle` (bold; in hover rende visibile `$qualityInfo`), `songInfo`
  (block, `marginTop 2px`), `songAlbum` (corsivo, `smaller`), `qualityInfo` (chip qualità, `opacity: 0`,
  transizione 500ms), `player` (regole su classi del pacchetto: nasconde `.sound-operation` sotto 810px; con
  `prefers-reduced-motion` toglie l'animazione di `.img-rotate`; `.progress-bar-content` in colonna;
  `.play-mode-title` senza pointer-events; se `enableCoverAnimation` è false: copertina desktop non ruota e non è
  tonda, copertina mobile quadrata 85%/max 600px; copertina `background-size: contain`; nasconde
  `.react-jinke-music-player-mobile-singer` e `-switch`; per le radio nasconde `section.audio-main` e
  `.react-jinke-music-player-mobile-progress`).
- `audioplayer/AudioTitle.jsx`: `Link.audioTitle` (verso album, playlist o radio; trascinabile) →
  `span` → `span.songTitle` + classe globale **`songTitle`** (titolo + eventuale sottotitolo) e, su desktop,
  `QualityInfo` (chip `MuiChip` outlined, ND `NDQualityInfo`, `transform: scale(.8)`, testo es. "FLAC" o
  "FLAC → OPUS 128") → desktop: `span.songInfo` con `span.songArtist` - `span.songAlbum` - anno; mobile: due
  righe (`songInfo` artista; `songInfo songAlbum` album - anno). Le classi `songArtist`/`songAlbum`/`songTitle`
  sono **stringhe fisse** (stabili anche in produzione).
- `audioplayer/PlayerToolbar.jsx` (makeStyles **senza name**: `toolbar`, `mobileListItem`, `button`,
  `mobileButton`, `mobileIcon`): `li.item` con `IconButton` "Salva coda" (`RiSaveLine`) e `LoveButton` (cuore,
  ND `NDLoveButton`); desktop: un unico `li` flex (bottoni 2.5rem); mobile: due `li.item` separati (24px).
  Hotkey `l` = toggle preferito.
- Hotkeys (`hotkeys.js`, `audioplayer/keyHandlers.jsx`): `space` play/pausa, `←`/`→` brano precedente/successivo,
  `shift+c` vai al brano corrente, `=`/`-` volume, `l` preferito, `m` sidebar, `shift+?` aiuto.
- Testi (lyrics): `reducers/playerReducer.js` converte `lyrics` strutturati in LRC (`lyric`), mostrati dal player
  nell'overlay `.music-player-lyric` attivato dal bottone `.lyric-btn`.
- `share/SharePlayer.jsx` + `share/VolumeControl.jsx` (entrambi senza name): player pubblico delle condivisioni
  (vedi §0.8); `VolumeControl` ha colori fissi `#31c27c`, `#e9e9e9`, `#444` e icone `GoMute`/`GoUnmute`.

### 4.2 Struttura DOM del pacchetto (`node_modules/navidrome-music-player/lib/index.js`)

Portale su `document.body`:

```
div.react-jinke-music-player-main.(light-theme|dark-theme).<NDAudioPlayer-player>   tabIndex=-1
├─ [mobile, toggle] PlayerMobile (vedi sotto)
├─ [mini / non toggle] div.react-jinke-music-player            (controller tondo, trascinabile)
│   └─ div.music-player
│       ├─ svg.audio-circle-process-bar (circle.bg, circle.stroke)
│       ├─ div.scale.music-player-controller(.music-player-playing)
│       │    span.controller-title + div.music-player-controller-setting
│       └─ span.group.destroy-btn
├─ [desktop, toggle] div.music-player-panel.translate          (barra fissa in basso, 80px)
│   └─ section.panel-content
│       ├─ div.img-content.img-rotate(.img-rotate-pause)(.img-rotate-reset)   background-image = cover
│       ├─ div.progress-bar-content
│       │   ├─ span.audio-title  → AudioTitle (Navidrome)
│       │   └─ section.audio-main → span.current-time · div.progress-bar (rc-slider) · span.duration
│       └─ div.player-content
│           ├─ span.group > span.group.prev-audio · span.group.play-btn | span.group.loading-icon · span.group.next-audio
│           ├─ [extendsContent] li.item … (PlayerToolbar Navidrome)
│           ├─ span.group.play-sounds > span.sounds-icon + div.rc-slider.sound-operation
│           ├─ span.group.loop-btn          (modalità di riproduzione)
│           ├─ span.group.lyric-btn(.lyric-btn-active)
│           ├─ span.group.audio-lists-btn > span.audio-lists-icon + span.audio-lists-num
│           ├─ [toggleMode] span.group.hide-panel
│           └─ span.group.destroy-btn
├─ div.audio-lists-panel.(show|hide)(.audio-lists-panel-mobile)   (pannello coda)
│   ├─ div.audio-lists-panel-header
│   │   └─ h2.audio-lists-panel-header-title (+ span.audio-lists-panel-header-num)
│   │       span.audio-lists-panel-header-actions > span.audio-lists-panel-header-delete-btn,
│   │       span.audio-lists-panel-header-line, span.audio-lists-panel-header-close-btn
│   └─ div.audio-lists-panel-content(.no-content)
│       └─ ul.audio-lists-panel-content-wrap
│           └─ li.audio-item(.playing)(.pause)(.remove)
│               span.group.player-status > span.player-icons · span.group.player-name ·
│               span.group.player-singer · span.group.player-delete
│         [vuota] div.no-data
├─ [desktop] div.play-mode-title(.play-mode-title-visible)
├─ [lyric] div.music-player-lyric        (draggable)
└─ audio.music-player-audio
```

PlayerMobile (`lib/components/PlayerMobile.js`, prefisso `react-jinke-music-player-mobile`), schermo intero:

```
div.react-jinke-music-player-mobile.(default-bg|glass-bg)
├─ div.…-play-model-tip(.show) > span.…-play-model-tip-title + span.…-play-model-tip-text
├─ div.…-header.group > div.…-header-title (AudioTitle mobile) + div.…-header-right (chiudi)
├─ div.…-singer.text-center.group > span.…-singer-name        (nascosto da NDAudioPlayer)
├─ div.…-switch.text-center.group                              (nascosto da NDAudioPlayer)
├─ div.…-cover.text-center > img.cover(.img-rotate-pause)(.img-rotate-reset)
├─ div.…-progress.group > span.current-time · div.…-progress-bar · span.duration.text-right
├─ div.…-toggle.text-center.group > span.group.prev-audio · span.group.play-btn|loading-icon · span.group.next-audio
└─ div.…-operation.group > ul.items > li.item (loop-btn, lyric-btn) + extendsContent (li.item) + li.item (coda)
```

Il layout mobile si attiva con `matchMedia(mobileMediaQuery)`, default
`(max-width: 768px) and (orientation : portrait)` (`lib/config/mediaQuery.js`), più il controllo
`is-mobile`. Navidrome usa `toggleMode` solo sotto 810px.

### 4.3 CSS del pacchetto (`assets/index.css`, 36,9 KB minificato) — valori di default rilevanti

- `.react-jinke-music-player-main { font-family: inherit; touch-action: none }`; scrollbar 8px, thumb `#31c27c`.
- `.music-player-panel`: `position: fixed; bottom: 0; height: 80px; width: 100%; z-index: 99;
  background-color: rgba(0,0,0,.75); color: #fff; box-shadow: 0 0 3px #403f3f`.
- `.panel-content`: flex centrato, `padding: 0 30px`; `.img-content` 50×50 (40×40 sotto 767px), `border-radius: 50%`.
- `.progress-bar` flex 1, `margin: 2px 20px 0`; `.player-content` `flex-basis: 15%; padding-left: 5%`.
- `.audio-lists-panel`: `position: fixed; bottom: 80px; right: 33px; height: 410px; width: 480px;
  background-color: rgba(0,0,0,.75); border-radius: 4px 4px 0 0; transform: scale(0)` (animazioni show/hide);
  voci `.audio-item` `line-height: 40px; padding: 3px 20px; font-size: 14px`.
- `.music-player-lyric`: `position: fixed; bottom: 100px; font-size: 36px` (16px mobile), `color: #31c27c`, z-index 998.
- `.react-jinke-music-player .music-player-controller`: tondo 80px (60px mobile), sfondo `#e6e6e6`, colore `#31c27c`.
- `.react-jinke-music-player-mobile`: `position: fixed; inset 0; padding: 20px; background-color: rgba(0,0,0,.75);
  color: #fff; z-index: 999`; `-cover` 300px tonda con bordo `5px solid rgba(0,0,0,.2)` (230px sotto 320px).
- Varianti `.light-theme` per quasi tutti i blocchi (49 selettori). Media query: `max-width:767px` (15),
  `min-width:768px` (1), `max-width:320px` (4).
- Slider: `rc-slider` (`.rc-slider`, `-rail`, `-track`, `-handle`, `-handle-dragging`, `-dot`, `-mark*`,
  `-tooltip*`), switch `rc-switch`. `index.css` di Navidrome forza `.rc-slider { z-index: 78 }`.
- Variabili sorgente (`lib/styles/vars.less`): primary `#31c27c`, panel height 80px, progress 5px, lists panel
  480×410, lyric 36px/16px, z-index mini/full 999, lyric 998/999, mode tip 1000, progress-load-bar 77.

### 4.4 Icone del player (`lib/components/Icon.js`, `@react-icons/all-files`)

`FaPlayCircle`/`FaPauseCircle` (play/pausa animati), `MdSkipPrevious`, `MdSkipNext`, `FaSpinner` (loading),
`FaHeadphones`, `GoUnmute`/`GoMute` (volume), `MdRepeat`, `MdRepeatOne`, `TiArrowShuffle`, `RiPlayList2Fill`
(modalità), `FaBook` (lyrics), `MdViewHeadline`/`MdLibraryMusic` (coda), `FiChevronsDown` (riduci), `MdClose`,
`RiDeleteBinLine`, `FaRegMinusSquare`, `FaSyncAlt` (reload), `TiDownload`. Sono SVG con `fill: currentColor`:
si colorano via CSS `color` (i temi usano `.react-jinke-music-player-main svg:hover { color: … }`).

### 4.5 Selettori usati dagli stylesheet dei temi esistenti (esempi verificati)

`dark.css.js`, `tokyoNight.css.js`: `.react-jinke-music-player-main svg:active, … svg:hover`,
`.music-player-panel .panel-content .rc-slider-handle` / `.rc-slider-track`,
`.react-jinke-music-player-main ::-webkit-scrollbar-thumb`, `.rc-slider-handle:active`,
`.audio-item.playing svg`, `.audio-item.playing .player-singer`, `.loading svg`, `.rc-slider-rail, .rc-slider-track`,
`.sound-operation > div:nth-child(4)`, `.music-player-panel`, `.audio-lists-panel`,
`.audio-lists-panel-content .audio-item.playing`, `… .audio-item:hover .group:not([class=".player-delete"]) svg`.

---

## 5. Tabella completa di `makeStyles` / `withStyles`

86 chiamate in `src/` (esclusi test e `themes/`). Colonna "name": `—` = **nessun name → non overridabile via
`theme.overrides`**.

### 5.1 Con name (overridabili)

| name | file | chiavi |
|---|---|---|
| `NDAlbumDetails` | `album/AlbumDetails.jsx:40` | root, cardContents, details, content, coverParent, noCoverAnimation, cover, loveButton, notes, recordName, recordArtist, recordMeta, genreList, externalLinks |
| `NDAlbumGridView` | `album/AlbumGridView.jsx:27` | root, tileBar, tileBarMobile, albumArtistName, albumName, missingAlbum, albumVersion, albumSubtitle, link, albumLink, albumContainer, albumPlayButton |
| `NDAlbumShow` | `album/AlbumShow.jsx:15` | albumActions |
| `RaList` ⚠ condiviso con RA | `album/AlbumSongs.jsx:36` | root, main, content, bulkActionsDisplayed, actions, noResults, columnIcon, toolbar, row, contextMenu, ratingField |
| `RaList` ⚠ condiviso con RA | `playlist/PlaylistSongs.jsx:37` | root, main, content, bulkActionsDisplayed, actions, noResults, toolbar, row, contextMenu, ratingField (usa anche `classes.draggable`, non definita) |
| `NDArtistShow` | `artist/ArtistShow.jsx:25` | actions, actionsContainer |
| `RaArtistSimpleList` | `artist/ArtistSimpleList.jsx:14` | listItem, title, rightIcon |
| `NDDesktopArtistDetails` | `artist/DesktopArtistDetails.jsx:16` | root, details, biography, content, cover, artistImage, artistDetail, button, loveButton, rating, artistName |
| `NDMobileArtistDetails` | `artist/MobileArtistDetails.jsx:12` | root, bgContainer, link, details, biography, cover, artistImage, loveButton, rating, artistName |
| `NDAudioPlayer` | `audioplayer/styles.js:3` | audioTitle, songTitle, songInfo, songAlbum, qualityInfo, player |
| `NDCollapsibleComment` | `common/CollapsibleComment.jsx:7` | commentBlock, pointerCursor |
| `RaLink` ⚠ condiviso con RA | `common/Linkify.jsx:6` | link |
| `NDLoveButton` | `common/LoveButton.jsx:15` | love |
| `NDOverflowTooltip` | `common/OverflowTooltip.jsx:7` | tooltip |
| `NDQualityInfo` | `common/QualityInfo.jsx:12` | chip |
| `NDReadOnlyField` | `common/ReadOnlyFields.jsx:16` | inputRoot, notchedOutline |
| `RaSimpleList` ⚠ condiviso con RA | `common/SimpleList.jsx:14` | link, tertiary |
| `RaSongSimpleList` | `common/SongSimpleList.jsx:15` | link, listItem, title, secondary, artist, timeStamp, rightIcon |
| `NDAppBar` | `layout/AppBar.jsx:26` | root, active, icon |
| `NDLogin` | `layout/Login.jsx:29` | main, card, avatar, icon, systemName, welcome, form, input, actions, button, systemNameLink, message |
| `NDNotification` | `layout/Notification.jsx:6` | undo |
| `NDSubMenu` | `layout/SubMenu.jsx:15` | icon, sidebarIsOpen, sidebarIsClosed, actionIcon, menuHeader, headerText, headerWrapper |
| `RaDeleteWithConfirmButton` ⚠ condiviso | `library/DeleteLibraryButton.jsx:14` | deleteButton |
| `RaDeleteWithConfirmButton` ⚠ condiviso | `missing/DeleteMissingFilesButton.jsx:14` | deleteButton |
| `RaDeleteWithConfirmButton` ⚠ condiviso | `user/DeleteUserButton.jsx:13` | deleteButton |
| `NDPlaylistDetails` | `playlist/PlaylistDetails.jsx:19` | root, cardContents, details, content, coverParent, cover, title, titleRow, loveButton, stats |
| `NDPlaylistShow` | `playlist/PlaylistShow.jsx:23` | playlistActions |
| `NDOutlinedRenderers` | `plugin/OutlinedRenderers.jsx:32` | control |
| `NDSchemaConfigEditor` | `plugin/SchemaConfigEditor.jsx:67` | root, errorContainer, errorMessage, errorDetails |
| `NDPluginShow` | `plugin/styles.js:3` | root, section, sectionTitle, manifestBox, saveButton, infoGrid, infoLabel, pathField, fieldHelp, permissionsContainer, permissionChip, tooltipContent, configTable, configTableInput, configActionIconButton |

### 5.2 Senza name (NON overridabili via `theme.overrides`)

| file | API | chiavi | cosa stilizza |
|---|---|---|---|
| `album/AlbumActions.jsx:32` | makeStyles | toolbar | contenitore bottoni pagina album |
| `album/AlbumGridView.jsx:97` | makeStyles | coverContainer, cover | box quadrato e `img` copertina in griglia |
| `album/AlbumInfo.jsx:27` | makeStyles | value | valori nel dialog Info |
| `album/AlbumList.jsx:52` | makeStyles | chip | chip dei filtri Autocomplete |
| `album/AlbumListActions.jsx:20` | makeStyles | title, buttonGroup, leftButton, rightButton | toggle griglia/tabella |
| `album/AlbumTableView.jsx:30` | makeStyles | columnIcon, row, missingRow, tableCell, contextMenu, ratingField | tabella album |
| `artist/ArtistActions.jsx:31` | makeStyles | toolbar, button, radioIcon | bottoni pagina artista |
| `artist/ArtistExternalLink.jsx:11` | makeStyles | linkBar | link Last.fm/MusicBrainz artista |
| `artist/ArtistList.jsx:39` | makeStyles | contextHeader, row, missingRow, contextMenu, ratingField | tabella artisti |
| `audioplayer/PlayerToolbar.jsx:13` | makeStyles | toolbar, mobileListItem, button, mobileButton, mobileIcon | bottoni extra del player |
| `common/Artwork.jsx:13` | makeStyles | root, fill, img, imgVisible, imgInstant | ogni copertina (fade-in, placeholder ThumbHash) |
| `common/ArtworkAvatar.jsx:7` | makeStyles | avatar, square, circular | avatar 55px in tabelle |
| `common/ContextMenus.jsx:35` | makeStyles | noWrap, menu | menu contestuali album/artista |
| `common/ImageUploadOverlay.jsx:10` | makeStyles | coverOverlay, overlayButton, overlayIcon | overlay upload immagini |
| `common/InfoTable.jsx:7` | makeStyles | container, cell, label | tabella del dialog Info |
| `common/LibrarySelector.jsx:21` | makeStyles | root, chip, popper, paper, headerContainer, masterCheckbox | selettore librerie in sidebar |
| `common/QuickFilter.jsx:6` | makeStyles | chip | (componente definito, non usato nel sorgente) |
| `common/RatingField.jsx:13` | makeStyles | rating, show, hide | stelle (`MuiRating`) |
| `common/RefreshMetadataButton.jsx:9` | makeStyles | wrapper, button | bottone aggiorna metadati |
| `common/SelectLibraryInput.jsx:17` | makeStyles | root, headerContainer, masterCheckbox, libraryList, listItem, emptyMessage | scelta librerie in form utente |
| `common/SizeField.jsx:7` | makeStyles | root | campo dimensione |
| `common/SongBulkActions.jsx:12` | makeStyles | button | bottoni bulk brani (colore `white` fisso) |
| `common/SongContextMenu.jsx:31` | makeStyles | noWrap | menu contestuale brano |
| `common/SongDatagrid.jsx:34` | makeStyles | subtitle, discIcon, discCoverArt, row, missingRow, headerStyle, contextMenu | tabelle brani, righe "Disco N" |
| `common/SongInfo.jsx:31` | makeStyles | gain, value | dialog Info brano |
| `common/SongTitleField.jsx:12` | makeStyles | icon, text, subtitle | titolo + GIF "in riproduzione" |
| `common/ToggleFieldsMenu.jsx:13` | makeStyles | menuIcon, menu, columns, title | menu colonne |
| `dialogs/AboutDialog.jsx:29` | makeStyles | configNameColumn, envVarColumn, copyButton, devSectionHeader, configContainer, tableContainer, devFlagsTitle, expandableDialog | About |
| `dialogs/AddToPlaylistDialog.jsx:26` | makeStyles | dialogPaper, dialogContent | Aggiungi a playlist |
| `dialogs/DialogContent.jsx:4` | withStyles | root | contenuto di About/Help |
| `dialogs/DialogTitle.jsx:21` | withStyles | root, closeButton | titolo di About/Help |
| `dialogs/SelectPlaylistInput.jsx:22` | makeStyles | root, searchField, playlistList, listItem, createIcon, selectedPlaylistsContainer, selectedPlaylist, removeButton, emptyMessage | lista playlist nel dialog |
| `layout/ActivityPanel.jsx:28` | makeStyles | wrapper, progress, button, counterStatus, error, card, cardContent | pannello attività |
| `layout/Layout.jsx:12` | makeStyles | root | padding per il player |
| `layout/Menu.jsx:15` | makeStyles | root, open, closed, active | sidebar |
| `layout/NowPlayingPanel.jsx:28` | makeStyles | button, list, card, cardContent, listItem, avatarContainer, avatar, stateOverlay, stateIcon, entryContent, trackTitle, trackDetail, artistLink, progressRow, progressTime, progressBar, userInfo, badge | pannello "in ascolto" |
| `layout/PersonalMenu.jsx:6` | makeStyles | menuItem | voce Personal |
| `layout/UserMenu.jsx:29` | makeStyles | user, button, avatar, username, usernameWrap | menu utente |
| `library/LibraryCreate.jsx:19` | makeStyles | spaced | form libreria |
| `library/LibraryEdit.jsx:31` | makeStyles | toolbar | form libreria |
| `library/PIDInput.jsx:19` | makeStyles | help | campo PID |
| `personal/Personal.jsx:14` | makeStyles | root | card Personal |
| `player/PlayerEdit.jsx:21` | makeStyles | toolbar | form player |
| `playlist/PlaylistActions.jsx:34` | makeStyles | toolbar | bottoni pagina playlist |
| `playlist/PlaylistList.jsx:37` | makeStyles | button, content, name | lista playlist |
| `playlist/styles.js:3` | makeStyles | container, albumCover, albumDetails, albumTitle | **non importato** |
| `plugin/PluginList.jsx:26` | makeStyles | errorIcon, errorChip | lista plugin |
| `plugin/ToggleEnabledSwitch.jsx:15` | makeStyles | enabledSwitch, errorSwitch | switch plugin |
| `radio/RadioEdit.jsx:21` | makeStyles | coverParent, cover, coverLoading, placeholder | form radio |
| `radio/RadioList.jsx:31` | makeStyles | row, contextMenu | lista radio |
| `radio/RadioList.jsx:85` | makeStyles | cover | copertina radio 40px |
| `radio/StreamField.jsx:10` | makeStyles | button | campo stream |
| `share/SharePlayer.jsx:13` | makeStyles | player | player pubblico |
| `share/VolumeControl.jsx:12` | makeStyles | row, side, button, mute, level, slider, rail, track, thumb | volume player pubblico |
| `song/SongList.jsx:42` | makeStyles | contextHeader, row, contextMenu, ratingField, chip | lista brani |
| `user/UserEdit.jsx:28` | makeStyles | toolbar | form utente |

### 5.3 Fogli react-admin (`ra-ui-materialui/lib`) rilevanti — tutti overridabili

| name | chiavi (classi) |
|---|---|
| `RaLayout` | root, appFrame, contentWithSidebar, content |
| `RaAppBar` | toolbar, menuButton, menuButtonIconClosed, menuButtonIconOpen, title |
| `RaSidebar` | root, docked, paper, paperAnchorLeft/Right/Top/Bottom, paperAnchorDockedLeft/Top/Right/Bottom, modal, fixed, drawerPaper |
| `RaSidebarToggleButton` | menuButtonIconClosed, menuButtonIconOpen |
| `RaMenu` | main, open, closed (non usato: Navidrome ha un Menu proprio) |
| `RaMenuItemLink` | root, active, icon |
| `RaUserMenu` | user, userButton, avatar (non usato) |
| `RaLoadingIndicator` | loader, loadedIcon |
| `RaNotification` | success, error, warning, undo, multiLine |
| `RaTopToolbar` | root |
| `RaList` | root, main, content, bulkActionsDisplayed, actions, noResults |
| `RaListToolbar` | toolbar, actions |
| `RaBulkActionsToolbar` | toolbar, topToolbar, buttons, collapsed, title, icon |
| `RaDatagrid` | table, thead, tbody, headerRow, headerCell, checkbox, row, clickableRow, rowEven, rowOdd, rowCell, expandHeader, expandIconCell, expandIcon, expanded, expandedPanel |
| `RaDatagridHeaderCell` | icon, active |
| `RaPaginationActions` | actions, button, currentPageButton, hellip |
| `RaFilter` / `RaFilterForm` / `RaFilterFormInput` / `RaFilterButton` | button, form / form, clearFix / body, spacer, hideButton / root |
| `RaSearchInput` | input |
| `RaSimpleList` | tertiary (+ `link` dal foglio Navidrome omonimo) |
| `RaSingleFieldList` / `RaChipField` | root, link / chip |
| `RaEmpty` | message, icon, toolbar |
| `RaLoading` / `RaLinearProgress` | container, icon, message / root |
| `RaEdit` / `RaShow` / `RaCreate` | root, main, noActions, card |
| `RaToolbar` | toolbar, desktopToolbar, mobileToolbar, defaultToolbar, spacer |
| `RaButton` | button, label, labelRightIcon, smallIcon, mediumIcon, largeIcon |
| `RaSaveButton` | button, leftIcon, icon |
| `RaConfirm` | confirmPrimary, confirmWarning, iconPaddingStyle |
| `RaDeleteWithConfirmButton` | deleteButton |
| `RaLink` | link |
| `RaLogout` | menuItem, icon |
| `RaNotFound` / `RaError` | container, icon, message, toolbar / container, title, icon, panel, panelSumary, panelDetails, toolbar, advice |
| `RaCardContentInner` | root |

Altri nomi RA esistenti: `RaAutocompleteArrayInput`, `RaAutocompleteInput`, `RaAutocompleteSuggestionItem`,
`RaAutocompleteSuggestionList`, `RaBooleanField`, `RaBulkDeleteWithConfirmButton`, `RaBulkDeleteWithUndoButton`,
`RaBulkUpdateWithConfirmButton`, `RaBulkUpdateWithUndoButton`, `RaCardActions`, `RaCheckboxGroupInput(Item)`,
`RaCreateButton`, `RaDeleteWithUndoButton`, `RaFileField/Input/InputPreview`, `RaFilterListItem`, `RaFormInput`,
`RaImageField/Input`, `RaLabeled`, `RaLinkOrNot`, `RaLogin`, `RaLoginForm`, `RaNullableBooleanInput`,
`RaPlaceholder` (righe "scheletro" di `DatagridLoading`), `RaRadioButtonGroupInput`, `RaReferenceArrayField`,
`RaReferenceField`, `RaResettableTextField`, `RaSelectArrayInput`, `RaSelectInput`, `RaSimpleFormIterator`,
`RaSimpleListLoading`, `RaSkipToContentButton`, `RaTabbedForm`, `RaTabbedShowLayout`, `RaTranslatable*`.

### 5.4 Override nei temi esistenti che puntano a chiavi/nomi inesistenti (inerti)

- `NDPlaylistDetails.container` (in `tokyoNight.js`, `tokyoNightLight.js`, `dracula.js`, `solarizedDark.js`,
  `solarizedLight.js`, `nord.js`, `spotify.js`, `ligera.js`, `SquiddiesGlass.js`): la chiave reale è `root`.
- `NDArtistPage` (`extradark.js`): nessun makeStyles con questo nome.
- `RaToolBar` (`nord.js`): il nome reale è `RaToolbar`.
- `MuiCssBaseline` (`nautiline.js`, `nutball.js`): `CssBaseline` non renderizzato (§0.4).

---

## 6. Struttura dei temi e registrazione

### 6.1 Forma dell'oggetto tema

Ogni tema è un modulo `themes/<nome>.js` che esporta un oggetto passato a `createMuiTheme` (MUI v4). Chiavi
usate dai temi esistenti:

- `themeName` (stringa, **obbligatoria**): nome mostrato in Personal e usato per `ND_DEFAULTTHEME`
  (`config.defaultTheme` confrontato con `themes[k].themeName`).
- `palette`: `type` (`'dark'`/`'light'`; decide anche le GIF "in riproduzione" e alcuni colori fissi),
  `primary`, `secondary`, `error`, `background.default`/`paper`, a volte `text`.
- `typography` (opzionale): `fontFamily`, `h6` (titolo AppBar), ecc. (es. `SquiddiesGlass.js`, `spotify.js`,
  `ligera.js`, `amusic.js`, `nutball.js`, `nautiline.js`).
- `shape` (solo `nautiline.js`), `props` (fusi con quelli forzati da `useCurrentTheme`).
- `overrides`: mappa `NomeFoglio → { chiave: stile JSS }` per `Mui*`, `Ra*`, `ND*`. Sintassi JSS
  (`'&:hover'`, `'& $altraChiave'`, `'@global'`, `'@media …'`, `!important`).
- `player.theme`: `'dark'` | `'light'` (classe `.dark-theme`/`.light-theme` sul player; default `'dark'`).
- `player.stylesheet`: stringa CSS (di solito in `themes/<nome>.css.js`, esportata come default).
- Variabili locali comuni: un oggetto `musicListActions` con `'@global'` su
  `button:first-child:not(:only-child)` per trasformare il primo bottone (Play) delle toolbar album/playlist in
  un cerchio grande, applicato a `NDAlbumShow.albumActions` e `NDPlaylistShow.playlistActions`
  (tokyoNight, nord, dracula, solarized*, spotify, ligera, SquiddiesGlass, nautiline, nutball).

Esempio `themes/tokyoNight.js` (palette `type: 'dark'`, primary `#7aa2f7`, secondary `#bb9af7`, error `#f7768e`,
background `#1a1b26`/`#24283b`): override di `MuiPaper`, `MuiAppBar.positionFixed`, `MuiDrawer`, `MuiButton`,
`MuiIconButton`, `MuiChip`, `MuiFormGroup`, `MuiFormLabel`, `MuiFormHelperText`, `MuiToolbar`, `MuiOutlinedInput`,
`MuiFilledInput`, `MuiTableRow`, `MuiTableHead`, `MuiTableCell`, `NDAlbumGridView`, `NDPlaylistDetails`,
`NDAlbumDetails`, `NDCollapsibleComment`, `NDAlbumShow`, `NDPlaylistShow`, `NDAudioPlayer`, `NDLogin`,
`NDMobileArtistDetails`, `RaLayout`, `RaList`, `RaListToolbar`, `RaSidebar`, `RaMenuItemLink`, `RaLink`,
`RaButton`, `RaPaginationActions`; `player: { theme: 'dark', stylesheet }` (stylesheet di 143 righe in
`tokyoNight.css.js`).

Override usati da altri temi (unione, oltre a quelli sopra): `MuiAutocomplete`, `MuiAvatar`, `MuiBackdrop`,
`MuiBottomNavigation(Action)`, `MuiButtonGroup`, `MuiCard`, `MuiCardContent`, `MuiCardMedia`, `MuiCheckbox`,
`MuiCircularProgress`, `MuiDialog`, `MuiDialogContent`, `MuiDivider`, `MuiFab`, `MuiGridList`, `MuiGridListTile`,
`MuiGridListTileBar`, `MuiInput`, `MuiInputAdornment`, `MuiInputBase`, `MuiLinearProgress`, `MuiList`,
`MuiListItem`, `MuiListItemIcon`, `MuiListItemText`, `MuiMenu`, `MuiMenuItem`, `MuiPopover`, `MuiRating`,
`MuiSelect`, `MuiSlider`, `MuiSnackbarContent`, `MuiSvgIcon`, `MuiSwitch`, `MuiTab`, `MuiTableBody`,
`MuiTablePagination`, `MuiTableSortLabel`, `MuiTabs`, `MuiTooltip`, `MuiTypography`, `NDAppBar`, `NDArtistShow`,
`NDDesktopArtistDetails`, `NDNotification`, `NDSubMenu`, `RaAutocompleteArrayInput`, `RaAutocompleteSuggestionList`,
`RaBulkActionsToolbar`, `RaBulkDeleteWithConfirmButton`, `RaBulkDeleteWithUndoButton`, `RaConfirm`, `RaDatagrid`,
`RaDatagridHeaderCell`, `RaDeleteWithConfirmButton`, `RaDeleteWithUndoButton`, `RaEmpty`, `RaFilter`,
`RaFilterButton`, `RaFilterFormInput`, `RaLoading`, `RaLogout`, `RaSearchInput`, `RaSingleFieldList`,
`RaTopToolbar`, `RaToolbar`.

Temi più estesi (righe): `nautiline.js` 903, `nutball.js` 684 (+ css 380), `SquiddiesGlass.js` 608 (+175),
`ligera.js` 495, `spotify.js` 433, `nord.js` 426 (+168), `dracula.js` 387 (+181), `tokyoNight.js` 372 (+143).

### 6.2 Registrazione e caricamento

- `themes/index.js`: importa ogni tema e lo esporta in un oggetto `{ LightTheme, DarkTheme, AmusicTheme, …,
  TokyoNightTheme }` (commento: "New themes should be added here, in alphabetic order"). **La chiave
  dell'oggetto è l'id persistito**; per aggiungere un tema: creare `themes/<x>.js` (+ `<x>.css.js`), importarlo e
  aggiungerlo a questo oggetto. `themes/README.md` rimanda a
  `https://www.navidrome.org/docs/developers/creating-themes/`.
- `themes/theme.test.js` (vitest) verifica per **tutti** i temi: `NDPlaylistDetails.details.minWidth` non
  definito; `NDAlbumGridView.albumContainer['& img'].borderRadius` non definito; se
  `NDAlbumGridView.link.borderRadius` è impostato allora `link.overflow === 'hidden'`.
- Stato: `reducers/themeReducer.js` — stato iniziale = `AUTO_THEME_ID` (`'AUTO_THEME_ID'`) se
  `config.defaultTheme === 'Auto'`, altrimenti la chiave il cui `themeName === config.defaultTheme`, altrimenti
  `'DarkTheme'`. Azione `CHANGE_THEME` (`actions/themes.js`, `changeTheme(id)`). Persistito in localStorage da
  `store/createAdminStore.js` (`theme: state.theme`). `config.defaultTheme` di sviluppo = `'Dark'`; in produzione
  arriva da `window.__APP_CONFIG__` (es. `ND_DEFAULTTHEME`).
- `themes/useCurrentTheme.js`: se lo stato è `AUTO_THEME_ID` → `LightTheme`/`DarkTheme` secondo
  `(prefers-color-scheme: light)`; altrimenti tema per chiave, poi per `themeName === config.defaultTheme`,
  poi `DarkTheme`. In `useEffect`: crea/aggiorna/rimuove `<style id="nd-player-style-override">` in `<head>`
  con `theme.player.stylesheet` (quindi **il CSS è globale** e iniettato dopo i fogli JSS presenti al momento);
  imposta `document.body.style.backgroundColor` = `palette.background.default` (o `#303030`/`#fafafa`).
  Restituisce il tema con i `props` forzati (§0.6). È chiamato da `Layout`, `LoginWithTheme`, `Player`,
  `useChangeThemeColor`.
- `useChangeThemeColor.jsx` (chiamato in `Admin`): imposta `<meta name="theme-color">` a
  `palette.primary.light || palette.primary.main || '#ffffff'`.
- Selettore utente: `personal/SelectTheme.jsx` (§1.8). Nessun aggiornamento a caldo diverso dal dispatch Redux.

---

## 7. Stati notevoli

### 7.1 Caricamento

- Liste RA: `DatagridLoading` con righe placeholder (`RaPlaceholder`) mentre `loaded` è falso;
  `SimpleListLoading` (`RaSimpleListLoading`) per le SimpleList RA.
- Griglia album: `Loading` RA a pagina intera (`RaLoading`).
- AppBar: `LoadingIndicator` (`RaLoadingIndicator`) = `CircularProgress` durante le fetch.
- Copertine (`common/Artwork.jsx`): placeholder `ThumbHashCanvas` (canvas sfocato da `record.thumbHash`) poi
  `img` con fade-in di 150 ms (`img` → `imgVisible`), nessun fade se già in cache (`imgInstant`), nessuna
  transizione con `prefers-reduced-motion: reduce`. Copertina dettagli album/playlist: `transition: opacity .3s`.
- Bottoni con attesa: `ArtistActions` (`CircularProgress` 20), `SaveQueueDialog` (20), Login (25),
  `ActivityPanel` (24, durante la scansione), `LinearProgress` in `LastfmScrobbleToggle` e
  `ListenBrainzTokenDialog`, `NowPlayingPanel` (`LinearProgress` come barra di avanzamento).
- Player: `span.group.loading-icon` con `FaSpinner` al posto di play; `--` al posto dei tempi.

### 7.2 Vuoto ed errori

- Lista vuota senza filtri: `Empty` RA (icona grande della risorsa + messaggio + eventuale "Crea").
  `PluginList` usa un `PluginEmpty` che avvolge `Empty`.
- Nessun risultato coi filtri: testo in `RaList.noResults` (in `AlbumSongs`/`PlaylistSongs` `padding: 20`).
- Coda player vuota: player nascosto (`display: none`); pannello coda vuoto → `div.no-data`, classe `.no-content`.
- Elementi "missing": riga/tile a `opacity: .3` (`missingRow`, `missingAlbum`), azioni disabilitate, icona
  `MdQuestionMark` al posto di `MoreVert`.
- Errori: notifiche (`Notification`), `RaError` per crash, `ActivityPanel` rosso (`palette.error.main`) se il server
  non risponde, arancione (`palette.warning.main`) se la versione è cambiata. Plugin: `Alert` lab, chip
  d'errore, `ErrorSection`, colori fissi `rgba(244,67,54,…)` in `SchemaConfigEditor`.

### 7.3 Selezione multipla (bulk)

`BulkActionsToolbar` RA (`RaBulkActionsToolbar`, toolbar colorata che compare sopra la tabella; in
`AlbumSongs`/`PlaylistSongs` il contenuto scorre su con `bulkActionsDisplayed` = `marginTop: -spacing(8)`).
Contenuti: `common/SongBulkActions.jsx` (Play now, Play next, Add to queue con `BatchPlayButton`, Share,
Add to playlist; classe `button` con colore `white` fisso), `PlaylistSongBulkActions` (Remove),
`PlaylistListBulkActions` (pubblica/privata + delete), `LibraryListBulkActions`, bulk delete di Missing e Radio
(admin). Checkbox di riga = `MuiCheckbox` (`RaDatagrid.checkbox`); in `SongDatagrid` le righe mancanti non
sono selezionabili.

### 7.4 Hover

- Tile album (desktop): `GridListTileBar` con gradiente nero `rgba(0,0,0,.7)→.4→0` e `PlayButton`
  (`IconButton` + `PlayArrow`, ND `albumPlayButton` `color: white`) + menu contestuale bianco, visibili su hover
  del link copertina.
- Righe tabella: compaiono menu contestuale e rating (§3.3); `MuiTableRow` `hover` sulle righe disco.
- Header SubMenu: compaiono le icone azione (`actionIcon`).
- Titolo nel player: hover su `songTitle` → chip qualità visibile.
- Copertine con upload: overlay `coverOverlay`.

### 7.5 Preferiti e rating

- `common/LoveButton.jsx` (ND `NDLoveButton`, chiave `love`): `IconButton` small con `Favorite` (pieno) /
  `FavoriteBorder`; colore da prop `color` (default `inherit`; `primary` in dettagli album/playlist; `white` nei
  tile); `visibility` hidden se `visible===false`, visible se preferito, altrimenti inherit (quindi segue
  l'hover della riga). Nascosto del tutto se `!config.enableFavourites`.
- `common/RatingField.jsx`: `Rating` di `@material-ui/lab` (`MuiRating`, icona vuota `StarBorder`); classi
  senza name `rating` (colore da prop), `show` (`visibility: visible !important` se voto > 0), `hide`.
- Indicatore brano in riproduzione: `SongTitleField` mostra `icons/playing-dark.gif`/`playing-light.gif` o
  `paused-dark.png`/`paused-light.png` scelti da `palette.type` (immagini raster: non ricolorabili via CSS
  `color`).

### 7.6 Responsive

- Breakpoint MUI (default v4: xs 0, sm 600, md 960, lg 1280, xl 1920). Occorrenze in `src/` (fuori dai temi):
  `down('xs')` 31, `up('sm')` 16, `up('md')` 10, `up('lg')` 8, `down('sm')` 2; `withWidth()` in `AlbumList`,
  `AlbumGridView`, `AlbumDetails`, `ArtistList`, `ArtistShow`.
- Soglie in pixel: player desktop/mobile `(min-width:810px)` in `Player.jsx`, `AudioTitle.jsx`,
  `PlayerToolbar.jsx`, `styles.js` (`max-width:810px`); `SharePlayer` `min-width: 768px`; pacchetto player
  767/768/320px; temi esistenti `max-width: 720px` per il bottone Play grande.
- Varianti mobile principali (xs): `SimpleList` al posto di `Datagrid` (album tabella, artisti `ArtistSimpleList`,
  brani `SongSimpleList`, radio, share, utenti, player, transcoding, librerie, plugin); `MobileArtistDetails`
  (< sm); `AlbumDetails` con copertina 8em, data abbreviata con "♫"/"○", senza durata/dimensione/link esterni;
  `AlbumViewToggler` al posto di `ToggleFieldsMenu`; sidebar `Drawer temporary`; AppBar `Toolbar regular`;
  `Title` senza prefisso "Navidrome" sotto `md`; colonne di tabella ridotte sotto `md`; menu contestuali
  sempre visibili sotto `md`; overlay dei tile sempre visibile sotto `md`; `GenreList` e note solo `lg+`.

---

## 8. Icone

- **`@material-ui/icons` 4.11** (import per file, es. `@material-ui/icons/PlayArrow`): FavoriteBorder (8 file),
  Favorite (7), Share (6), PlayArrow (6), Shuffle (5), Delete (4), CheckBox/CheckBoxOutlineBlank (4),
  Star/StarBorder (3), QueueMusic (3), MoreVert (3), CloudDownloadOutlined (3), Album (3), ViewList (2),
  QueueMusicOutlined (2), PlaylistAdd (2), e una volta: ViewModule, ViewHeadline, VideoLibrary(Outlined), ShareOutlined,
  Repeat, Radio(Outlined), PhotoCamera, MusicNote(Outlined), Mic, MicNoneOutlined, LibraryAdd(Outlined), HelpOutline,
  FileCopy, ExpandMore, CloudDownload, Close, ArrowRightOutlined, AlbumOutlined, Add, AccountCircle; import
  aggregati `{ ExpandMore, ExpandLess, LibraryMusic }` (LibrarySelector) e `{ LockOpen, Lock }` (playlist).
  Sono `MuiSvgIcon` (`.MuiSvgIcon-root`, `fill: currentColor`, dimensioni via `fontSize`).
- **`react-icons` 5.5** (SVG `currentColor`, **senza** classi `Mui*`; dimensione via prop `size` o `font-size`):
  - `md`: `MdInfo`, `MdPerson`, `MdPhonelink`, `MdSupervisorAccount` (AppBar), `MdTune` (PersonalMenu),
    `MdQuestionMark` (menu contestuali), `MdLibraryMusic` (library), `MdTransform` (transcoding), `MdRefresh`
    (RefreshMetadataButton, ApiKeyInput, PluginList), `MdContentCopy`, `MdDelete` (ApiKeyInput), `MdError`
    (PluginList), `MdExpandMore` (ManifestSection), `MdSave` (PluginShow), `MdOutlinePlaylistRemove`
    (PlaylistSongBulkActions);
  - `ri`: `RiPlayList2Fill`, `RiPlayListAddFill` (AlbumActions, PlaylistActions, SongBulkActions),
    `RiSaveLine` (PlayerToolbar);
  - `bi`: `BiListUl` (PlaylistsSubMenu), `BiError`, `BiMessageError` (ActivityPanel);
  - `fi`: `FiActivity`; `vsc`: `VscSync` (ActivityPanel, LibraryScanButton), `VscExtensions` (plugin);
    `gi`: `GiMagnifyingGlass`; `fa`: `FaKey` (player); `fa6`: `FaRegCirclePlay`, `FaPause` (NowPlayingPanel);
    `io`: `IoIosRadio` (ArtistActions); `im`: `ImLastfm2` (link esterni); `go`: `GoMute`, `GoUnmute`
    (VolumeControl); `bs`: `BsFillMusicPlayerFill` (player); `gr`: `GrDocumentMissing` (missing).
- **Player**: `@react-icons/all-files` (§4.4), separato da `react-icons`.
- **Custom** (`icons/`): `MusicBrainz.jsx` (SVG, usato in `AlbumExternalLinks` e `ArtistExternalLink`);
  `Playlist.jsx`, `SmartPlaylist.jsx` (non importati); raster `android-icon-192x192.png` (logo login),
  `playing-dark.gif`, `playing-light.gif`, `paused-dark.png`, `paused-light.png` (SongTitleField).
  `public/internet-radio-icon.svg` = placeholder radio (`RADIO_PLACEHOLDER_IMAGE`).

---

## 9. Font e CSS globali

- `index.jsx` importa `./index.css` e, tramite `Player.jsx`, `navidrome-music-player/assets/index.css`;
  `AlbumDetails.jsx`, `SongDatagrid.jsx`, `PlaylistDetails.jsx` importano `react-image-lightbox/style.css`.
- `src/index.css`:
  - `body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen', 'Ubuntu',
    'Cantarell', 'Fira Sans', 'Droid Sans', 'Helvetica Neue', sans-serif; -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale }`
  - `code { font-family: source-code-pro, Menlo, Monaco, Consolas, 'Courier New', monospace }`
  - `.rc-slider { z-index: 78 }`
- La tipografia dei componenti MUI usa `theme.typography.fontFamily` (default MUI v4:
  `"Roboto", "Helvetica", "Arial", sans-serif`); **Roboto non viene caricato** (nessun `<link>` a font in
  `index.html`, nessun `@fontsource`), quindi senza tema si usa il fallback di sistema.
- `ui/index.html`: nessun font esterno; `<meta name="theme-color" content="#ffffff">` (aggiornato a runtime),
  `mask-icon` colore `#5b5fd5`, `msapplication-TileColor` `#da532c`; `window.__APP_CONFIG__` e
  `window.__SHARE_INFO__` iniettati dal server; `#root`.
- Font locali: `ui/public/fonts/Unbounded-Variable.woff2` (unico), usato solo da `themes/nautiline.js` tramite
  `@font-face` dentro `player.stylesheet` (URL relativo `fonts/Unbounded-Variable.woff2`) e dentro
  `overrides.MuiCssBaseline` (inerte, §0.4). È il precedente esistente per caricare un font da un tema.
- Font monospace inline: `ApiKeyInput` (`fontFamily: 'monospace'`), `TranscodingNote` (`Box fontFamily="Monospace"`),
  `AboutDialog`, `plugin/styles.js`, `SchemaConfigEditor`.
- Colori fissi fuori dai temi (non derivati dal tema): `AlbumGridView` (`#eee`/`black` per il nome, `#c5c5c5`/
  `#696969` per i sottotitoli secondo `palette.type`, gradiente overlay nero, play/menu `white`), Login
  `#3f51b5` (systemName, welcome), `MobileArtistDetails` gradiente `rgba(52 52 52/72%)→rgba(21 21 21)`,
  `SongSimpleList.timeStamp` `#fff`, `SongBulkActions.button` `white`, `PlaylistList` `white`,
  `ImageUploadOverlay` `rgba(0,0,0,.5)`/`#fff`, `SongDatagrid` ombra thead `rgba(0,0,0,.15)`, `NowPlayingPanel`
  overlay `rgba(0,0,0,.45)`/`rgba(255,255,255,.85)`, `VolumeControl` `#31c27c`/`#e9e9e9`/`#444`, plugin vari.
- z-index notevoli: player panel 99, `.rc-slider` 78, lyric 998, mobile/mini 999, mode tip 1000, Popper librerie
  1300 (= Modal MUI), `MobileArtistDetails.biography` 1, `AlbumSongs.actions` 2.
