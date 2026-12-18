# Navidrome, a modo mio

Personalizzazioni per [Navidrome](https://www.navidrome.org/), il server musicale self-hosted.

> **Progetto non ufficiale.** Non è affiliato al progetto Navidrome né approvato dai suoi autori. Nome e logo
> appartengono al [progetto originale](https://github.com/navidrome/navidrome).

| Cartella | Contenuto |
|---|---|
| [`theme/`](theme/README.md) | quattro temi per la web UI: Byloth e Frangag, chiari e scuri. Con design system, maquette e test |
| [`patches/`](patches/README.md) | modifiche ai sorgenti di Navidrome 0.65: menu laterale a gruppi, player mobile |
| [`app/`](app/README.md) | app desktop per Windows e Linux: Navidrome in una finestra, controlli multimediali di sistema, stato su Discord |

Temi e patch si applicano insieme ai sorgenti di Navidrome:

```sh
git clone --branch v0.65.0 https://github.com/navidrome/navidrome.git
./apply.sh path/navidrome
cd path/navidrome && docker buildx build --load -t navidrome-byloth:0.65.0 .
```

L'app desktop è indipendente: funziona con qualsiasi server Navidrome.

## Licenza

[GPL-3.0](LICENSE), come Navidrome. Il font Inter è distribuito con licenza OFL (`theme/src/byloth/fonts/OFL-Inter.txt`).
