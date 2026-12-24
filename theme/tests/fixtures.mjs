// Fixture comuni: pagina autenticata con configurazione del server e tema forzato.
import { test as base, expect } from '@playwright/test'
import fs from 'node:fs'
import { BASE, settle, api } from '../tools/lib.mjs'

export const THEME = process.env.THEME || 'BylothTheme'
/** Famiglia di temi: chiave → nome mostrato e parametri (gli stessi di src/*Theme.js). */
export const THEMES = {
  BylothTheme: { name: 'Byloth - Dark', mode: 'dark', accent: 'blue', neutral: 'ink' },
  BylothLightTheme: { name: 'Byloth - Light', mode: 'light', accent: 'blue', neutral: 'ink' },
  FrangagDarkTheme: { name: 'Frangag - Dark', mode: 'dark', accent: 'green', neutral: 'moss' },
  FrangagLightTheme: { name: 'Frangag - Light', mode: 'light', accent: 'green', neutral: 'moss' },
}
export const CURRENT = THEMES[THEME] || THEMES.BylothTheme
const appConfig = () => JSON.parse(fs.readFileSync('.auth/app-config.json', 'utf8'))

export const test = base.extend({
  storageState: async ({}, use) => use('.auth/state.json'),
  context: async ({ context }, use) => {
    await context.addInitScript(
      ([cfg, th]) => {
        window.__APP_CONFIG__ = cfg
        const s = JSON.parse(localStorage.getItem('state') || '{}')
        if (s.theme !== th) localStorage.setItem('state', JSON.stringify({ ...s, theme: th }))
        // Coda condivisa (patch sharedQueue.js): ogni test parte dalla coda sua, non da quella salvata sul server dai test
        // precedenti. Una "ultima modifica" locale nel futuro fa vincere sempre la coda del browser.
        const q = JSON.parse(localStorage.getItem('byloth-queue') || '{}')
        localStorage.setItem('byloth-queue', JSON.stringify({ ...q, at: 4102444800000 }))
      },
      [appConfig(), THEME],
    )
    // Coda condivisa: i test girano in parallelo e salverebbero le loro code sul server, l'uno sopra l'altro. Qui la coda
    // del server è finta (vuota, salvataggi ignorati); il test della coda condivisa la riattiva per sé.
    await context.route('**/api/queue', (route) =>
      route.request().method() === 'GET' ? route.fulfill({ json: {} }) : route.fulfill({ status: 204 }),
    )
    await use(context)
  },
  page: async ({ page }, use) => {
    const errors = []
    page.on('pageerror', (e) => {
      // il dev server serve index.html con i segnaposto Go ({{ .AppConfig }}): errore atteso solo in sviluppo
      if (!/Unexpected token '\{'/.test(e.message)) errors.push(e.message)
    })
    page.errors = errors
    await use(page)
  },
  ids: async ({ page }, use) => {
    await page.goto(BASE + '/#/album/all')
    await settle(page, 200)
    const albums = await api(page, '/api/album?_start=0&_end=500&_sort=name&_order=ASC')
    // album di riferimento per i test (con copertina e brani): ND_TEST_ALBUM, altrimenti il primo
    const ram = albums.find((a) => a.name === process.env.ND_TEST_ALBUM) || albums[0]
    const longest = [...albums].sort((a, b) => b.name.length - a.name.length)[0]
    const pls = await api(page, '/api/playlist?_start=0&_end=5')
    await use({ album: ram.id, artist: ram.albumArtistId, albumLong: longest.id, playlist: pls[0]?.id })
  },
})

export { expect, BASE, settle }

/** Tutte le route principali dell'app (docs/01-inventario.md §1). */
export const ROUTES = (ids) => [
  ['album-tutti', '/#/album/all'],
  ['album-recenti', '/#/album/recentlyAdded'],
  ['album-preferiti', '/#/album/starred'],
  ['album-dettaglio', `/#/album/${ids.album}/show`],
  ['album-titolo-lungo', `/#/album/${ids.albumLong}/show`],
  ['artisti', '/#/artist'],
  ['artista-dettaglio', `/#/artist/${ids.artist}/show`],
  ['brani', '/#/song'],
  ['playlist', '/#/playlist'],
  ...(ids.playlist ? [['playlist-dettaglio', `/#/playlist/${ids.playlist}/show`]] : []),
  ['radio', '/#/radio'],
  ['condivisioni', '/#/share'],
  ['impostazioni', '/#/personal'],
  ['utenti', '/#/user'],
  ['librerie', '/#/library'],
  ['player', '/#/player'],
  ['mancanti', '/#/missing'],
]
