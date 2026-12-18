// Test nati dalla terza revisione dell'utente (2026-12-08): avatar, sidebar a gruppi (patch), player.
import { test, expect, BASE, settle } from './fixtures.mjs'

const desktopOnly = (info) => test.skip(info.project.name === 'mobile', 'sidebar fissa / player desktop')

test('avatar: 8 px sopra e sotto, nessun taglio, artisti tondi e playlist quadrate, bordo fisso all\'hover', async ({ page }, info) => {
  desktopOnly(info)
  for (const [url, round] of [['/#/artist', true], ['/#/playlist', false]]) {
    await page.goto(BASE + url)
    await settle(page)
    const row = page.locator('.MuiTableBody-root .MuiTableRow-root').first()
    const m = async () => row.evaluate((r) => {
      const d = r.querySelector('td.column-id > div'), a = d.getBoundingClientRect(), rr = r.getBoundingClientRect()
      return { top: a.top - rr.top, bottom: rr.bottom - a.bottom - 1, radius: getComputedStyle(d).borderRadius, ring: getComputedStyle(d, '::after').boxShadow }
    })
    const before = await m()
    expect(Math.abs(before.top - before.bottom), url).toBeLessThanOrEqual(1)
    expect(before.top, url).toBeGreaterThanOrEqual(6)
    expect(before.radius, url).toBe(round ? '50%' : '6px')
    await row.hover()
    await page.waitForTimeout(300)
    expect((await m()).ring, `${url}: bordo invariato all'hover`).toBe(before.ring)
  }
})

test.describe('sidebar a gruppi (patch al menu)', () => {
  test.beforeEach(({}, info) => desktopOnly(info))
  const groups = (page) =>
    page.evaluate(() =>
      [...document.querySelectorAll('.MuiDrawer-paper .MuiCollapse-root, .MuiDrawer-paper .MuiCollapse-container')]
        .filter((c) => c.getBoundingClientRect().height > 0)
        .map((c) => c.previousElementSibling.textContent.trim()),
    )
  const head = (page, name) => page.locator('.MuiDrawer-paper .MuiMenuItem-root', { hasText: new RegExp(`^${name}$`) }).first()

  test('Album, Artisti e Tracce: 7 viste ciascuno, una sola voce attiva', async ({ page }) => {
    await page.goto(`${BASE}/#/album/all`)
    await settle(page)
    for (const g of ['Artisti', 'Tracce', 'Album']) {
      await head(page, g).click()
      await page.waitForTimeout(500)
      const n = await page.evaluate((name) => {
        const h = [...document.querySelectorAll('.MuiDrawer-paper .MuiMenuItem-root')].find((x) => x.textContent.trim() === name)
        return h.parentElement.nextElementSibling.querySelectorAll('a').length
      }, g)
      expect(n, g).toBe(7)
    }
    expect(await page.locator('.MuiDrawer-paper a[aria-current="page"]').count()).toBe(1)
  })

  test('apertura esclusiva e riapertura del gruppo della vista corrente', async ({ page }) => {
    await page.goto(`${BASE}/#/album/starred`)
    await settle(page)
    const url = page.url()
    expect(await groups(page)).toContain('Album')
    await head(page, 'Tracce').click()
    await page.waitForTimeout(500)
    expect(await groups(page)).toContain('Tracce')
    expect(await groups(page)).not.toContain('Album')
    expect(page.url(), 'aprire un gruppo non cambia la vista').toBe(url)
    await head(page, 'Tracce').click()
    await page.waitForTimeout(500)
    expect(await groups(page), 'chiudendo Tracce si riapre Album').toContain('Album')
    // dalla pagina Playlist: chiudere Tracce non apre nulla
    await page.goto(`${BASE}/#/playlist`)
    await settle(page)
    if (!(await groups(page)).includes('Tracce')) await head(page, 'Tracce').click()
    await page.waitForTimeout(500)
    await head(page, 'Tracce').click()
    await page.waitForTimeout(500)
    expect((await groups(page)).filter((g) => g !== 'Playlist')).toEqual([])
  })

  test('le viste di Artisti e Tracce caricano dati e restano attive', async ({ page }) => {
    for (const g of ['Artisti', 'Tracce']) {
      await page.goto(`${BASE}/#/album/all`)
      await settle(page)
      await head(page, g).click()
      await page.waitForTimeout(500)
      const links = await page.evaluate((name) => {
        const h = [...document.querySelectorAll('.MuiDrawer-paper .MuiMenuItem-root')].find((x) => x.textContent.trim() === name)
        return [...h.parentElement.nextElementSibling.querySelectorAll('a')].map((a) => a.getAttribute('href'))
      }, g)
      for (const href of links) {
        await page.goto(BASE + '/' + href)
        await settle(page, 300)
        await expect(page.locator('.MuiDrawer-paper a[aria-current="page"]'), href).toHaveCount(1)
        if (g === 'Artisti') expect(decodeURIComponent(page.url()), href).toContain('"role":"albumartist"')
        expect(page.errors, href).toEqual([])
      }
      // "Tutti" mostra righe
      await page.goto(BASE + '/' + links[0])
      await settle(page)
      expect(await page.locator('.MuiTableBody-root .MuiTableRow-root').count(), g).toBeGreaterThan(0)
    }
  })

  test('divisori fissi (anche compatta), copertine delle playlist, rientro, indicatore in compatta', async ({ page }) => {
    await page.goto(`${BASE}/#/album/all`)
    await settle(page)
    const read = () =>
      page.evaluate(() => {
        const root = document.querySelector('.MuiDrawer-paper > div > div')
        const kids = [...root.children]
        const idx = (t) => kids.findIndex((k) => k.textContent.trim().startsWith(t))
        const hr = kids.map((k, i) => (k.tagName === 'HR' ? i : -1)).filter((i) => i >= 0)
        return { hr, tracce: idx('Tracce'), radio: idx('Radio'), playlist: idx('Playlist') }
      })
    const open = await read()
    // subito dopo Tracce (o dopo il suo gruppo aperto): divisore prima di Radio
    expect(open.hr.some((i) => i > open.tracce && i < open.radio)).toBe(true)
    expect(open.hr.some((i) => i > open.radio && i < open.playlist)).toBe(true)
    // indentazione: figlio rientrato rispetto all'intestazione
    const indent = await page.evaluate(() => {
      const h = [...document.querySelectorAll('.MuiDrawer-paper .MuiMenuItem-root')].find((x) => x.textContent.trim() === 'Album')
      const child = h.parentElement.nextElementSibling.querySelector('a')
      return child.querySelector('svg').getBoundingClientRect().left - h.querySelector('svg').getBoundingClientRect().left
    })
    expect(indent).toBeGreaterThanOrEqual(16) // Tokyo Night: 16 px
    // copertine nelle playlist
    const covers = await page.locator('.MuiDrawer-paper .byloth-sidebar-cover').count()
    const pls = await page.evaluate(() => {
      const h = [...document.querySelectorAll('.MuiDrawer-paper .MuiMenuItem-root')].find((x) => /^Playlist/.test(x.textContent.trim()))
      return h.parentElement.nextElementSibling?.querySelectorAll('a').length || 0
    })
    expect(covers).toBe(pls)
    // compatta: due divisori ancora visibili e indicatore della voce attiva presente
    await page.locator('header button').first().click()
    await page.waitForTimeout(700)
    const closed = await page.evaluate(() => {
      const hrs = [...document.querySelectorAll('.MuiDrawer-paper hr')].filter((h) => h.getBoundingClientRect().width > 0)
      const a = document.querySelector('.MuiDrawer-paper a[aria-current="page"]')
      const ind = getComputedStyle(a, '::before')
      return { hrs: hrs.length, indicator: ind.content !== 'none' && ind.display !== 'none' && parseFloat(ind.width) > 0 }
    })
    expect(closed.hrs).toBeGreaterThanOrEqual(2)
    expect(closed.indicator).toBe(true)
    await page.locator('header button').first().click()
  })
})

test.describe('player', () => {
  test.beforeEach(({}, info) => desktopOnly(info))
  test('Play/Pausa con icona Material su cerchio d\'accento; niente verde all\'hover; pallino fermo', async ({ page, ids }) => {
    await page.goto(`${BASE}/#/album/${ids.album}/show`)
    await settle(page)
    await page.locator('button[aria-label="Riproduci"]').first().click()
    const btn = page.locator('.music-player-panel .play-btn')
    await expect(btn).toBeVisible()
    await page.waitForTimeout(1500)
    const icon = () => btn.evaluate((b) => getComputedStyle(b, '::after').maskImage || getComputedStyle(b, '::after').webkitMaskImage)
    const bg = await btn.evaluate((b) => getComputedStyle(b).backgroundColor)
    expect(bg).not.toMatch(/rgba\(0, 0, 0, 0\)/)
    const playing = await icon()
    expect(playing).toContain('M6 19h4V5H6v14z') // pausa mostrata durante la riproduzione
    await btn.click()
    await page.waitForTimeout(400)
    expect(await icon()).toContain('M8 5v14l11-7z')
    // nessun verde del pacchetto in hover su nessun bottone del player
    const greens = []
    for (const sel of ['.prev-audio', '.next-audio', '.loop-btn', '.lyric-btn', '.audio-lists-btn', '.destroy-btn', '.sounds-icon', 'li.item button']) {
      const el = page.locator(`.music-player-panel ${sel}`).first()
      if (!(await el.count())) continue
      await el.hover()
      await page.waitForTimeout(250)
      const cols = await el.evaluate((e) => [e, ...e.querySelectorAll('*')].map((x) => getComputedStyle(x).color))
      if (cols.some((c) => c === 'rgb(49, 194, 124)')) greens.push(sel)
    }
    expect(greens).toEqual([])
    // pallino: a metà della comparsa il suo centro visibile coincide con quello a fine animazione
    const handle = page.locator('.music-player-panel .progress-bar .rc-slider-handle')
    const bar = page.locator('.music-player-panel .progress-bar .rc-slider')
    await bar.hover()
    await page.waitForTimeout(400)
    const full = await handle.evaluate((h) => { const r = h.getBoundingClientRect(); return r.left + r.width / 2 })
    await page.mouse.move(0, 0)
    await page.waitForTimeout(60)
    const mid = await handle.evaluate((h) => { const r = h.getBoundingClientRect(); return r.width > 0.5 ? r.left + r.width / 2 : null })
    if (mid !== null) expect(Math.abs(mid - full)).toBeLessThanOrEqual(0.5)
  })
})
