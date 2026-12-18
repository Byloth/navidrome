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
- **player mobile "a isola"** (`ui/src/audioplayer/MobilePlayer.jsx`, `mobilePlayerColors.js`, innesto in `Player.jsx`,
  etichette `player.*`): sostituisce il disco ridotto della libreria con i temi Byloth, vedi [`theme/docs/03-design-system.md`](../theme/docs/03-design-system.md) §13.

- `../apply.sh` la applica dopo aver copiato il tema; se è già applicata non fa nulla.
- **A ogni aggiornamento di Navidrome**:
  1. checkout del nuovo tag;
  2. `../apply.sh`. Se la patch non si applica più, `git apply` si ferma: si riporta a mano sul nuovo `Menu.jsx`
     (`git apply --3way`) e si rigenera con `git diff -- ui/src/layout ui/src/personal ui/src/album ui/src/audioplayer ui/src/i18n resources/i18n > patches/…`
     (prima `git add -N` dei file nuovi: `ui/src/layout/libraryLists.jsx`, `ui/src/layout/DownloadAppItem*.jsx`, `ui/src/audioplayer/MobilePlayer.jsx`,
     `ui/src/audioplayer/mobilePlayerColors.js`);
  3. si lanciano i test: `review3.spec.mjs` verifica il menu, `mobile-player.spec.mjs` il player mobile.
- Si verificano anche i test di Navidrome: `npx vitest run src/layout src/themes src/audioplayer` dentro `ui/`.

Licenza: GPL-3.0, come Navidrome, di cui la patch è un'opera derivata.
