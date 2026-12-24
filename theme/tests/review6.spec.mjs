// Test nati dalla sesta segnalazione dell'utente (2026-12-23): riordino della coda trascinando, clic destro sulle righe,
// pulsanti del player premuti uno alla volta.
import { test, expect, BASE, settle } from './fixtures.mjs'

const names = (page) => page.$$eval('.audio-item .player-name', (els) => els.map((e) => e.textContent.trim()))

async function playAlbum(page, ids) {
  await page.goto(`${BASE}/#/album/${ids.album}/show`)
  await settle(page)
  await page.locator('button[aria-label="Riproduci"]').first().click()
  await page.waitForTimeout(1500)
}

/** Trascina col mouse, a piccoli passi, la riga `from` della coda fin sopra la riga `to`. */
async function dragQueueItem(page, from, to) {
  const items = page.locator('.audio-item')
  const a = await items.nth(from).boundingBox()
  const b = await items.nth(to).boundingBox()
  await page.mouse.move(a.x + 80, a.y + a.height / 2)
  await page.mouse.down()
  for (let i = 1; i <= 15; i++) {
    await page.mouse.move(a.x + 80, a.y + a.height / 2 + ((b.y - a.y) * i) / 15)
    await page.waitForTimeout(30)
  }
  await page.mouse.up()
  await page.waitForTimeout(700)
}

test('coda: un brano trascinato si inserisce dove lo si lascia, anche se la coda è cambiata prima di aprirla', async ({ page, ids }, info) => {
  test.skip(info.project.name === 'mobile', 'trascinamento col mouse')
  await playAlbum(page, ids) // la coda cambia a pannello chiuso: è il caso in cui la libreria perdeva il riordino
  await page.locator('.audio-lists-btn').first().click()
  await page.waitForTimeout(800)
  const before = await names(page)
  await dragQueueItem(page, 3, 0)
  const after = await names(page)
  expect(after.slice(0, 5)).toEqual([before[3], before[0], before[1], before[2], before[4]])
  // l'ordine nuovo è quello che la pagina ricorda (stato salvato)
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('state')).player.queue.map((q) => q.name))
  expect(saved.slice(0, 2)).toEqual(after.slice(0, 2))
  // un clic senza trascinare fa ancora partire il brano
  await page.locator('.audio-item').nth(5).click()
  await expect(page.locator('.audio-item.playing .player-name')).toHaveText(after[5])
})

test('player: premendo "successivo" si abbassa solo quel pulsante', async ({ page, ids }, info) => {
  test.skip(info.project.name === 'mobile', 'player desktop')
  await playAlbum(page, ids)
  const next = await page.locator('.react-jinke-music-player-main .next-audio').first().boundingBox()
  await page.mouse.move(next.x + next.width / 2, next.y + next.height / 2)
  await page.mouse.down()
  await page.waitForTimeout(400)
  const t = await page.$$eval(
    '.music-player-panel .player-content > .group:first-child, .music-player-panel .prev-audio, .music-player-panel .play-btn, .music-player-panel .next-audio',
    (els) => els.map((e) => getComputedStyle(e).transform),
  )
  await page.mouse.up()
  expect(t.slice(0, 3)).toEqual(['none', 'none', 'none'])
  expect(t[3]).toMatch(/^matrix\(0\.9/)
})

test('clic destro su una riga = menu dei tre puntini, aperto nel punto del clic', async ({ page, ids }, info) => {
  test.skip(info.project.name === 'mobile', 'clic destro col mouse')
  await page.goto(`${BASE}/#/album/${ids.album}/show`)
  await settle(page)
  const row = await page.locator('tbody tr').nth(1).boundingBox()
  const at = { x: row.x + 400, y: row.y + row.height / 2 }
  const nowPlaying = () => page.evaluate(() => ({ title: document.querySelector('.react-jinke-music-player-main .audio-title')?.textContent ?? '', paused: document.querySelector('audio')?.paused ?? true }))
  const start = await nowPlaying()
  await page.mouse.click(at.x, at.y, { button: 'right' })
  const menu = page.locator('.MuiPopover-paper:visible').last()
  await expect(menu).toContainText('Aggiungi alla coda')
  const m = await menu.boundingBox()
  expect(Math.abs(m.x - at.x)).toBeLessThanOrEqual(2)
  // sotto il punto se c'è spazio, sopra se il clic è in basso: in ogni caso un angolo del menu è sul punto
  expect(Math.min(Math.abs(m.y - at.y), Math.abs(m.y + m.height - at.y))).toBeLessThanOrEqual(2)
  await page.keyboard.press('Escape')
  // la riga non è partita: il clic destro non è un clic
  await page.waitForTimeout(500)
  expect(await nowPlaying()).toEqual(start)

  // anche sulle copertine della griglia degli album
  await page.goto(`${BASE}/#/album/all`)
  await settle(page)
  const tile = await page.locator('.MuiGridListTile-root').nth(2).boundingBox()
  await page.mouse.click(tile.x + 60, tile.y + 60, { button: 'right' })
  const m2 = await page.locator('.MuiPopover-paper:visible').last().boundingBox()
  expect(Math.abs(m2.x - (tile.x + 60))).toBeLessThanOrEqual(2)
  expect(page.url()).toContain('/album/all') // non ha aperto l'album
})

test('clic destro su un campo di testo: resta il menu del browser', async ({ page }, info) => {
  test.skip(info.project.name === 'mobile', 'clic destro col mouse')
  await page.goto(`${BASE}/#/album/all`)
  await settle(page)
  const prevented = await page.evaluate(() => {
    const input = document.querySelector('input')
    const e = new MouseEvent('contextmenu', { bubbles: true, cancelable: true })
    input.dispatchEvent(e)
    return e.defaultPrevented
  })
  expect(prevented).toBe(false)
})

// ── Coda condivisa con l'account (patch sharedQueue.js, decisione utente 2026-12-23) ──
const audioState = (p) =>
  p.evaluate(() => {
    const a = document.querySelector('audio')
    const q = JSON.parse(localStorage.getItem('state')).player?.queue ?? []
    return { pos: Math.round(a?.currentTime ?? -1), paused: a?.paused, n: q.length, title: document.querySelector('.react-jinke-music-player-main .audio-title')?.textContent ?? '' }
  })

test('coda condivisa: un altro browser riparte dalla stessa coda, in pausa, dal punto in cui si era', async ({ page, ids, browser }, info) => {
  test.skip(info.project.name === 'mobile', 'basta un progetto: è logica, non layout')
  await page.context().unroute('**/api/queue') // qui la coda del server serve vera (fixtures.mjs la finge per gli altri)
  await playAlbum(page, ids)
  const next = page.locator('.react-jinke-music-player-main .next-audio').first()
  await next.click()
  await page.waitForTimeout(800)
  await next.click()
  await page.waitForTimeout(2500)
  await page.evaluate(() => {
    const a = document.querySelector('audio')
    a.currentTime = 95
    a.pause()
  })
  await page.waitForTimeout(2000)
  const a = await audioState(page)

  // conta gli avvii del brano: all'apertura non ce ne deve essere nessuno, nemmeno per un istante
  const countPlays = () =>
    (window.__plays = 0) || document.addEventListener('play', () => window.__plays++, true)
  await page.addInitScript(countPlays)
  // stesso browser, riaperto: riparte dal punto (prima tornava a zero)
  await page.reload()
  await settle(page)
  await page.waitForTimeout(3000)
  const again = await audioState(page)
  expect(again.title).toBe(a.title)
  expect(again.paused).toBe(true)
  expect(Math.abs(again.pos - 95)).toBeLessThanOrEqual(2)
  expect(await page.evaluate(() => window.__plays)).toBe(0)

  // un altro browser, senza una coda sua
  const config = await page.evaluate(() => window.__APP_CONFIG__)
  const ctx = await browser.newContext({ storageState: '.auth/state.json', viewport: { width: 1440, height: 900 }, locale: 'it-IT' })
  await ctx.addInitScript((cfg) => {
    window.__APP_CONFIG__ = cfg
    if (sessionStorage.getItem('fresh')) return
    sessionStorage.setItem('fresh', '1')
    const s = JSON.parse(localStorage.getItem('state') || '{}')
    delete s.player
    localStorage.setItem('state', JSON.stringify(s))
    localStorage.removeItem('byloth-queue')
  }, config)
  await ctx.addInitScript(countPlays)
  const other = await ctx.newPage()
  await other.goto(`${BASE}/#/album/all`)
  await settle(other)
  await other.waitForTimeout(4000)
  const b = await audioState(other)
  expect(b.n).toBe(a.n)
  expect(b.title).toBe(a.title)
  expect(b.paused).toBe(true)
  expect(Math.abs(b.pos - 95)).toBeLessThanOrEqual(2)
  expect(await other.evaluate(() => window.__plays)).toBe(0)
  // Play: riprende da lì
  await other.locator('.react-jinke-music-player-main .play-btn').first().click()
  await other.waitForTimeout(2000)
  const c = await audioState(other)
  expect(c.paused).toBe(false)
  expect(await other.evaluate(() => window.__plays)).toBeGreaterThan(0) // il contatore funziona
  expect(c.pos).toBeGreaterThanOrEqual(95)
  await ctx.close()
})
