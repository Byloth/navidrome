// Screenshot di tutte le pagine/stati della UI.
// Uso: node tools/shoot.mjs <ThemeKey> [outDir] [--only nome1,nome2] [--vp desktop,mobile]
import { chromium } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'
import { BASE, newContext, login, api, settle } from './lib.mjs'

const args = process.argv.slice(2)
const flag = (n) => {
  const i = args.indexOf(n)
  return i >= 0 ? args.splice(i, 2)[1] : null
}
const only = flag('--only')?.split(',')
const vps = (flag('--vp') || 'desktop,mobile').split(',')
const theme = args[0] || 'TokyoNightTheme'
const out = args[1] || `shots/${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}-${theme}`
fs.mkdirSync(out, { recursive: true })

const scenes = (ids) => [
  { name: 'login', url: '/#/login', noAuth: true },
  { name: 'album-grid', url: '/#/album/all' },
  { name: 'album-recent', url: '/#/album/recentlyAdded' },
  { name: 'album-show', url: `/#/album/${ids.album}/show` },
  { name: 'album-show-long', url: `/#/album/${ids.albumLong}/show` },
  { name: 'artist-list', url: '/#/artist' },
  { name: 'artist-show', url: `/#/artist/${ids.artist}/show` },
  { name: 'song-list', url: '/#/song' },
  { name: 'playlist-list', url: '/#/playlist' },
  { name: 'playlist-show', url: `/#/playlist/${ids.playlist}/show` },
  { name: 'radio-list', url: '/#/radio' },
  { name: 'personal', url: '/#/personal' },
  { name: 'user-list', url: '/#/user' },
  { name: 'library-list', url: '/#/library' },
  { name: 'player-list', url: '/#/player' },
  { name: 'missing', url: '/#/missing' },
  {
    name: 'album-hover',
    url: '/#/album/all',
    act: async (p) => {
      await p.locator('.MuiGridListTile-root').first().hover()
    },
    desktopOnly: true,
  },
  {
    name: 'album-context-menu',
    url: `/#/album/${ids.album}/show`,
    act: async (p) => {
      await p.locator('[aria-label="more"]').first().click()
    },
    desktopOnly: true,
  },
  {
    name: 'user-menu',
    url: '/#/album/all',
    act: async (p) => {
      await p.locator('header button[aria-label]').last().click()
    },
  },
  {
    name: 'player-bar',
    url: `/#/album/${ids.album}/show`,
    act: async (p) => {
      await p.locator('button[aria-label="Riproduci"]').first().click()
      await p.waitForSelector('.music-player-panel, .react-jinke-music-player-mobile', { timeout: 10000 })
      await p.waitForTimeout(1500)
    },
  },
  {
    name: 'queue',
    url: `/#/album/${ids.album}/show`,
    act: async (p) => {
      await p.locator('button[aria-label="Riproduci"]').first().click()
      await p.waitForSelector('.music-player-panel', { timeout: 10000 })
      await p.locator('.music-player-panel .audio-lists-btn').click()
      await p.waitForTimeout(900)
    },
    desktopOnly: true,
  },
  {
    name: 'song-context-menu',
    url: `/#/album/${ids.album}/show`,
    act: async (p) => {
      const row = p.locator('.MuiTableBody-root .MuiTableRow-root').nth(2)
      await row.hover()
      await row.locator('button').last().click({ force: true })
    },
  },
  {
    name: 'bulk-selection',
    url: `/#/album/${ids.album}/show`,
    act: async (p) => {
      const rows = p.locator('.MuiTableBody-root .MuiTableRow-root')
      await rows.nth(1).locator('input[type=checkbox]').check()
      await rows.nth(3).locator('input[type=checkbox]').check()
    },
  },
  {
    name: 'add-to-playlist',
    url: `/#/album/${ids.album}/show`,
    act: async (p) => {
      await p.locator('button[aria-label="Aggiungi alla playlist"]:visible').first().click()
    },
  },
  {
    name: 'album-info',
    url: `/#/album/${ids.album}/show`,
    act: async (p) => {
      await p.locator('#main-content [aria-label="more"]').first().click().catch(() => {})
      const info = p.getByRole('menuitem', { name: /^Info/ })
      if (await info.count()) await info.click()
    },
    desktopOnly: true,
  },
  {
    name: 'activity',
    url: '/#/album/all',
    act: async (p) => {
      await p.locator('header button[title="Attività"], header button[aria-label="Attività"]').first().click()
    },
  },
  {
    name: 'now-playing',
    url: '/#/album/all',
    act: async (p) => {
      await p.locator('header button[aria-label="In riproduzione"]').click()
    },
  },
  {
    name: 'album-table',
    url: '/#/album/all',
    act: async (p) => {
      await p.locator('button[aria-label*="abella"], button[title*="abella"]').first().click().catch(() => {})
      await p.waitForTimeout(800)
    },
  },
  {
    name: 'sidebar-open',
    url: '/#/album/all',
    act: async (p) => {
      await p.locator('header button').first().click()
      await p.waitForTimeout(500)
    },
    mobileOnly: true,
  },
  {
    name: 'sidebar-closed',
    url: '/#/album/all',
    act: async (p) => {
      await p.locator('header button').first().click()
      await p.waitForTimeout(500)
    },
    desktopOnly: true,
  },
  {
    name: 'filter-menu',
    url: '/#/artist',
    act: async (p) => {
      await p.locator('.add-filter').first().click()
    },
  },
  {
    name: 'role-select',
    url: '/#/artist',
    act: async (p) => {
      await p.locator('#main-content [role=button][aria-haspopup]').first().click()
    },
  },
  {
    name: 'user-edit',
    url: '/#/user',
    act: async (p) => {
      await p.locator('#main-content .MuiTableBody-root .MuiTableRow-root, #main-content .MuiList-root a').first().click()
      await p.waitForTimeout(1200)
    },
  },
  {
    name: 'library-edit',
    url: '/#/library',
    act: async (p) => {
      await p.locator('#main-content .MuiTableBody-root .MuiTableRow-root, #main-content .MuiList-root a').first().click()
      await p.waitForTimeout(1200)
    },
  },
  {
    name: 'about-config',
    url: '/#/album/all',
    act: async (p) => {
      await p.locator('header button[aria-label="Impostazioni"]').click()
      await p.getByRole('menuitem', { name: /^Info/ }).click()
      await p.waitForTimeout(500)
      await p.getByRole('tab').nth(1).click().catch(() => {})
      await p.waitForTimeout(500)
    },
  },
  {
    name: 'layout-menu',
    url: '/#/album/all',
    act: async (p) => {
      await p.locator('#main-content .MuiToolbar-root button[aria-label="more"]').first().click()
    },
    desktopOnly: true,
  },
  {
    name: 'genre-suggestions',
    url: '/#/album/all',
    act: async (p) => {
      await p.locator('.add-filter:visible').first().click()
      await p.locator('[data-key="genre_id"]').click()
      await p.waitForTimeout(800)
      await p.locator('#genre_id').click()
      await p.waitForTimeout(800)
    },
  },
  {
    name: 'player-edit',
    url: '/#/player',
    act: async (p) => {
      await p.locator('#main-content .MuiTableBody-root .MuiTableRow-root, #main-content .MuiList-root a').first().click()
      await p.waitForTimeout(1200)
    },
  },
  {
    name: 'song-bulk',
    url: '/#/song',
    act: async (p) => {
      const rows = p.locator('.MuiTableBody-root .MuiTableRow-root')
      await rows.nth(1).locator('input[type=checkbox]').check()
      await rows.nth(2).locator('input[type=checkbox]').check()
      await p.waitForTimeout(500)
    },
    desktopOnly: true,
  },
  {
    name: 'now-playing-active',
    url: `/#/album/${ids.album}/show`,
    act: async (p) => {
      await p.locator('button[aria-label="Riproduci"]').first().click()
      await p.waitForTimeout(2500)
      await p.locator('header button[aria-label="In riproduzione"]').click()
      await p.waitForTimeout(800)
    },
  },
  {
    name: 'help-dialog',
    url: '/#/album/all',
    act: async (p) => {
      await p.keyboard.press('Shift+?')
    },
    desktopOnly: true,
  },
]

const browser = await chromium.launch()
const errors = []
for (const vpName of vps) {
  const ctx = await newContext(browser, vpName, theme)
  const page = await ctx.newPage()
  page.on('pageerror', (e) => errors.push(`[${vpName}] ${e.message}`))
  await login(page)
  const albums = await api(page, '/api/album?_start=0&_end=500&_sort=name&_order=ASC')
  const longest = [...albums].sort((a, b) => b.name.length - a.name.length)[0]
  const withCover = albums.find((a) => a.name === process.env.ND_TEST_ALBUM) || albums[0]
  const pls = await api(page, '/api/playlist?_start=0&_end=5')
  const ids = { album: withCover.id, albumLong: longest.id, artist: withCover.albumArtistId || withCover.artistId, playlist: pls[0]?.id }
  for (const s of scenes(ids)) {
    if (only && !only.includes(s.name)) continue
    if (s.desktopOnly && vpName === 'mobile') continue
    if (s.mobileOnly && vpName !== 'mobile') continue
    try {
      if (s.noAuth) {
        const c2 = await newContext(browser, vpName, theme)
        const p2 = await c2.newPage()
        await p2.goto(BASE + '/#/login')
        await settle(p2)
        await p2.screenshot({ path: path.join(out, `${vpName}-${s.name}.png`) })
        await c2.close()
        continue
      }
      await page.goto(BASE + s.url)
      await settle(page)
      if (s.act) {
        await s.act(page)
        await settle(page, 500)
      }
      await page.screenshot({ path: path.join(out, `${vpName}-${s.name}.png`) })
      await page.keyboard.press('Escape').catch(() => {})
    } catch (e) {
      errors.push(`[${vpName}] ${s.name}: ${e.message.split('\n')[0]}`)
    }
  }
  await ctx.close()
}
await browser.close()
fs.writeFileSync(path.join(out, 'errors.txt'), errors.join('\n'))
console.log(`${out}\n${errors.length} errori${errors.length ? ':\n' + errors.join('\n') : ''}`)
