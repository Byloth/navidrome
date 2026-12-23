# Patch a Navidrome 0.65

Non tutto si può fare con un tema. Il menu laterale a gruppi (Album, Artisti e Tracce espandibili in modo
esclusivo, divisori fissi, copertine delle playlist) è una **piccola patch al JSX** di Navidrome:
`navidrome-v0.65.0-byloth.patch` (tutte le parti marcate `[Byloth patch]`):
- menu: gruppi Album/Artisti/Tracce, divisori fissi, copertine delle playlist (`layout/`);
- impostazioni personali: vista predefinita a due livelli (categoria e vista; `personal/`, redirect in `album/AlbumList.jsx`);
- traduzione dell'etichetta "Elenco predefinito" (`ui/src/i18n/en.json`, `resources/i18n/it.json`);
- **"Scarica l'app"** nel menu utente (`layout/DownloadAppItem.jsx`): l'installer dell'[app desktop](../app/README.md) per
  il sistema in uso; non compare sui telefoni né dentro l'app. Di base porta alle release pubbliche. Per offrire installer
  propri, per esempio con l'indirizzo del server già dentro: metterli in `ui/public/` e indicarli in `ui/.env.local` con
  `VITE_APP_DOWNLOAD_WINDOWS` e `VITE_APP_DOWNLOAD_LINUX` prima di compilare;
- **coda riordinabile** (`ui/src/audioplayer/queueSortable.js`, innesto in `Player.jsx`): il riordino trascinando della libreria
  si riaggancia a ogni apertura del pannello (a volte restava spento) e usa gli eventi del mouse invece del drag and drop
  nativo; il brano si inserisce dove lo si lascia, invece di scambiarsi con un altro;
- **coda condivisa con l'account** (`ui/src/audioplayer/sharedQueue.js`, azione `restoreQueue`, metodi `*PlayQueue` del
  data provider): coda, brano e punto del brano salvati con l'API nativa `/api/queue` (la stessa coda di
  `getPlayQueue`/`savePlayQueue` delle app Subsonic); all'avvio vince la più recente tra server e browser e si riparte in
  pausa dal punto salvato; i brani che non esistono più li toglie il server. Con i temi non Byloth, su telefono, il
  player originale di Navidrome si apre a schermo intero quando all'apertura c'è già una coda (succedeva già con quella
  salvata nel browser). Nei test ogni pagina parte dalla coda sua (`tests/fixtures.mjs`, `tests/global-setup.mjs`);
- **clic destro sulle righe** (`ui/src/common/rightClickMenu.js`, `ContextMenus.jsx`, `SongContextMenu.jsx`): apre il menu dei
  tre puntini della riga nel punto del clic; nei campi di testo, con del testo selezionato o con Maiusc resta il menu del browser;
- **player mobile "a isola"** (`ui/src/audioplayer/MobilePlayer.jsx`, `mobilePlayerColors.js`, innesto in `Player.jsx`,
  etichette `player.*`): sostituisce il disco ridotto della libreria con i temi Byloth, vedi [`theme/docs/03-design-system.md`](../theme/docs/03-design-system.md) §13.

- `../apply.sh` la applica dopo aver copiato il tema; se è già applicata non fa nulla.
- **A ogni aggiornamento di Navidrome**:
  1. checkout del nuovo tag;
  2. `../apply.sh`. Se la patch non si applica più, `git apply` si ferma: si riporta a mano sul nuovo `Menu.jsx`
     (`git apply --3way`) e si rigenera con `git diff -- ui/src/layout ui/src/personal ui/src/album ui/src/audioplayer ui/src/common ui/src/actions ui/src/reducers ui/src/dataProvider ui/src/i18n resources/i18n > patches/…`
     (prima `git add -N` dei file nuovi: `ui/src/layout/libraryLists.jsx`, `ui/src/layout/DownloadAppItem*.jsx`, `ui/src/audioplayer/MobilePlayer.jsx`,
     `ui/src/audioplayer/mobilePlayerColors.js`, `ui/src/audioplayer/queueSortable.js`, `ui/src/common/rightClickMenu.js`, `ui/src/audioplayer/sharedQueue.js`);
  3. si lanciano i test: `review3.spec.mjs` verifica il menu, `mobile-player.spec.mjs` il player mobile, `review6.spec.mjs` coda (riordino e coda condivisa), clic destro e pulsanti del player.
- Si verificano anche i test di Navidrome: `npx vitest run src/layout src/themes src/audioplayer src/common` dentro `ui/`.

Licenza: GPL-3.0, come Navidrome, di cui la patch è un'opera derivata.
