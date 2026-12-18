// Test nati dalla seconda revisione dell'utente (2026-12-08).
import { test, expect, BASE, settle } from './fixtures.mjs'
import { resolve, primitive } from '../src/byloth/tokens.js'

const visiblePopover = (page) =>
  page.evaluateHandle(() => [...document.querySelectorAll('.MuiPopover-root')].find((p) => getComputedStyle(p).visibility !== 'hidden'))

test('Disposizione: controllo segmentato con stato attivo riconoscibile', async ({ page }, info) => {
  await page.goto(`${BASE}/#/album/all`)
  await settle(page)
  if (info.project.name !== 'mobile') await page.locator('#main-content .MuiToolbar-root button[aria-label="more"]').first().click()
  const group = page.locator('[role="group"][aria-label="text primary button group"]:visible').first()
  await expect(group).toBeVisible()
  await page.waitForTimeout(500) // fine dell'animazione di apertura del menu
  const st = await group.evaluate((g) => [...g.querySelectorAll('.MuiButtonGroup-grouped')].map((b) => ({
    on: b.matches('.MuiButton-textPrimary, .MuiIconButton-colorPrimary'), bg: getComputedStyle(b).backgroundColor, h: b.getBoundingClientRect().height,
  })))
  const on = st.find((s) => s.on), off = st.find((s) => !s.on)
  expect(on.bg).not.toBe(off.bg)
  expect(off.bg).toMatch(/rgba\(0, 0, 0, 0\)|transparent/)
  for (const s of st) expect(s.h).toBe(30)
})

test('Attività: testo dei pannelli, non 16 px né grassetto', async ({ page }) => {
  await page.goto(`${BASE}/#/album/all`)
  await settle(page)
  await page.locator('header button[title="Attività"], header button[aria-label="Attività"]').first().click()
  await page.waitForTimeout(700)
  const fonts = await (await visiblePopover(page)).evaluate((pop) =>
    [...pop.querySelectorAll('.MuiCardContent-root span')].filter((e) => e.childElementCount === 0 && e.textContent.trim())
      .map((e) => ({ fs: parseFloat(getComputedStyle(e).fontSize), fw: +getComputedStyle(e).fontWeight })))
  expect(fonts.length).toBeGreaterThan(3)
  for (const f of fonts) {
    expect(f.fs).toBeLessThanOrEqual(14)
    expect(f.fw).toBeLessThanOrEqual(500)
  }
})

test('popup di vetro: stesso sfondo e blur ovunque (menu, select, suggerimenti, pannelli)', async ({ page }) => {
  const read = async () =>
    page.evaluate(() => {
      const el = document.querySelector('[role=listbox][id^=downshift] .MuiPaper-root') ||
        [...document.querySelectorAll('.MuiPopover-root')].find((p) => getComputedStyle(p).visibility !== 'hidden')?.querySelector('.MuiPopover-paper')
      const s = getComputedStyle(el)
      return { bg: s.backgroundColor, blur: s.backdropFilter }
    })
  const seen = {}
  await page.goto(`${BASE}/#/album/all`)
  await settle(page)
  await page.locator('.add-filter:visible').first().click()
  await page.waitForTimeout(500)
  seen['aggiungi filtro'] = await read()
  await page.locator('[data-key="genre_id"]').click()
  await page.waitForTimeout(800)
  await page.locator('#genre_id').click()
  await page.waitForTimeout(800)
  seen['suggerimenti genere'] = await read()
  await page.goto(`${BASE}/#/artist`)
  await settle(page)
  await page.locator('#main-content [aria-haspopup="listbox"]').first().dispatchEvent('mousedown', { button: 0 })
  await page.waitForTimeout(600)
  seen['select ruolo'] = await read()
  await page.keyboard.press('Escape')
  await page.locator('header button[aria-label="Impostazioni"]').click()
  await page.waitForTimeout(600)
  seen['menu utente'] = await read()
  const bgs = new Set(Object.values(seen).map((x) => x.bg))
  expect([...bgs], JSON.stringify(seen)).toHaveLength(1)
  for (const [k, x] of Object.entries(seen)) expect(x.blur, k).toContain('blur')
})

test('vetro: testo secondario ≥ 4,5:1 anche sopra una copertina bianca', () => {
  const lum = (r, g, b) => [r, g, b].map((c) => c / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0)
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
  const [r, g, b, a] = resolve('glass-overlay').match(/[\d.]+/g).map(Number)
  const over = [r, g, b].map((c) => c * a + 255 * (1 - a))
  const L1 = lum(...hex(primitive('ink.200'))), L2 = lum(...over)
  expect((Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05)).toBeGreaterThanOrEqual(4.5)
})

test('avatar degli artisti centrati in verticale nella riga', async ({ page }, info) => {
  await page.goto(`${BASE}/#/artist`)
  await settle(page)
  const d = await page.evaluate((mobile) => {
    const rows = [...document.querySelectorAll(mobile ? '#main-content .MuiListItem-root' : '.MuiTableBody-root .MuiTableRow-root')].slice(0, 5)
    return rows.map((r) => {
      const a = (r.querySelector('td.column-id > div, .MuiListItemAvatar-root > div') || r.querySelector('img')).getBoundingClientRect()
      const box = (mobile ? r : r.querySelector('td.column-id')).getBoundingClientRect()
      return Math.abs(a.top + a.height / 2 - (box.top + box.height / 2))
    })
  }, info.project.name === 'mobile')
  for (const x of d) expect(x).toBeLessThanOrEqual(1)
})

test('select vuoti: etichetta sollevata, nessuna sovrapposizione con "—"', async ({ page }) => {
  await page.goto(`${BASE}/#/player`)
  await settle(page)
  await page.locator('#main-content .MuiTableBody-root .MuiTableRow-root, #main-content .MuiList-root a').first().click()
  await page.waitForTimeout(1200)
  const bad = await page.evaluate(() =>
    [...document.querySelectorAll('#main-content .MuiFormControl-root')].filter((fc) => fc.querySelector('.MuiSelect-select > span:only-child'))
      .map((fc) => {
        const l = fc.querySelector('label').getBoundingClientRect(), v = fc.querySelector('.MuiSelect-select > span').getBoundingClientRect()
        return { n: fc.querySelector('label').textContent, overlap: Math.min(l.bottom, v.bottom) - Math.max(l.top, v.top) }
      }).filter((x) => x.overlap > 0))
  expect(bad).toEqual([])
})

test('liste vuote centrate nell\'area visibile, liste piene dall\'alto', async ({ page }) => {
  for (const url of ['/#/missing', '/#/plugin']) {
    await page.goto(BASE + url)
    await settle(page)
    const off = await page.evaluate(() => {
      const icon = document.querySelector('.list-page > div:first-child > svg')
      if (!icon) return null
      const blk = icon.parentElement.getBoundingClientRect()
      const top = document.querySelector('header').getBoundingClientRect().bottom
      const area = (top + innerHeight) / 2
      return Math.abs(blk.top + blk.height / 2 - area)
    })
    if (off !== null) expect(off, url).toBeLessThanOrEqual(60)
  }
  await page.goto(`${BASE}/#/album/all`)
  await settle(page)
  const t = await page.evaluate(() => document.querySelector('.list-page').getBoundingClientRect().top - document.querySelector('header').getBoundingClientRect().bottom)
  expect(t).toBeLessThan(48)
})

test('selezione: nessuno spostamento, barra flottante dentro lo schermo, ultima riga raggiungibile', async ({ page, ids }, info) => {
  test.skip(info.project.name === 'mobile', 'su mobile Navidrome usa liste senza selezione')
  for (const url of ['/#/song', `/#/album/${ids.album}/show`]) {
    await page.goto(BASE + url)
    await settle(page)
    const rows = page.locator('.MuiTableBody-root .MuiTableRow-root')
    const before = (await rows.nth(0).boundingBox()).y
    await rows.nth(1).locator('input[type=checkbox]').check()
    await page.waitForTimeout(500)
    expect((await rows.nth(0).boundingBox()).y, `${url}: spostamento`).toBe(before)
    const bar = page.locator('[data-test="bulk-actions-toolbar"]')
    const b = await bar.boundingBox()
    const vp = page.viewportSize()
    expect(b.x).toBeGreaterThanOrEqual(0)
    expect(b.x + b.width).toBeLessThanOrEqual(vp.width)
    expect(b.y + b.height).toBeLessThanOrEqual(vp.height)
    // l'ultima riga, portata in fondo, resta cliccabile (non coperta dalla barra)
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    await page.waitForTimeout(300)
    const last = rows.last()
    const covered = await last.evaluate((el) => {
      const r = el.getBoundingClientRect()
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
      return !(hit && el.contains(hit))
    })
    expect(covered, `${url}: ultima riga coperta`).toBe(false)
    await rows.nth(1).locator('input[type=checkbox]').uncheck()
  }
})

test('In riproduzione: "utente (player)" leggibile (≥ 4,5:1)', async ({ page, ids }, info) => {
  test.skip(info.project.name === 'mobile', 'su mobile il player a schermo intero copre l\'app bar')
  await page.goto(`${BASE}/#/album/${ids.album}/show`)
  await settle(page)
  await page.locator('button[aria-label="Riproduci"]').first().click()
  await page.waitForTimeout(2500)
  await page.locator('header button[aria-label="In riproduzione"]').click()
  await page.waitForTimeout(800)
  const color = await (await visiblePopover(page)).evaluate((pop) => getComputedStyle(pop.querySelector('.MuiListItem-root p.MuiTypography-root:last-child')).color)
  const probe = await page.evaluate(() => { const d = document.createElement('div'); d.style.color = 'var(--by-text-muted)'; document.body.append(d); const c = getComputedStyle(d).color; d.remove(); return c })
  expect(color).toBe(probe) // text-muted: ≥ 4,66:1 su tutte le superfici (tokens.spec)
})

test('filtri: la prima voce dei suggerimenti è quella vuota e mostra "—"', async ({ page }) => {
  for (const [url, keys] of [['/#/album/all', ['artist_id', 'genre_id', 'recordlabel', 'grouping', 'mood', 'media', 'releasetype']], ['/#/song', ['genre_id', 'grouping', 'mood']]]) {
    for (const key of keys) {
      await page.goto(BASE + url)
      await settle(page)
      await page.locator('.add-filter:visible').first().click()
      const item = page.locator(`[data-key="${key}"]`)
      if (!(await item.count())) continue
      await item.click()
      await page.waitForTimeout(800)
      await page.locator(`#${key}`).click()
      await page.waitForTimeout(900)
      const first = page.locator('[role=listbox][id^=downshift] .MuiMenuItem-root').first()
      if (!(await first.count())) continue
      expect(await first.textContent(), `${url} ${key}`).toMatch(/^-- (None|All) --$/)
      expect(await first.locator('div').evaluate((d) => getComputedStyle(d, '::before').content), `${url} ${key}`).toBe('"—"')
    }
  }
})

test('sidebar compatta: icone centrate nella loro pillola', async ({ page }, info) => {
  test.skip(info.project.name === 'mobile', 'su mobile la sidebar è un cassetto a tutta larghezza')
  await page.goto(`${BASE}/#/album/all`)
  await settle(page)
  await page.locator('header button').first().click()
  await page.waitForTimeout(800)
  const off = await page.evaluate(() => [...document.querySelectorAll('.MuiDrawer-paper .MuiMenuItem-root')].filter((i) => i.offsetParent).map((i) => {
    const ic = i.querySelector('svg').getBoundingClientRect(), r = i.getBoundingClientRect()
    return Math.abs(ic.left + ic.width / 2 - (r.left + r.width / 2))
  }))
  for (const x of off) expect(x).toBeLessThanOrEqual(1)
  await page.locator('header button').first().click()
})

test.describe('sidebar: sezioni', () => {
  test.beforeEach(({}, info) => test.skip(info.project.name === 'mobile', 'misure sulla sidebar fissa'))
  // (l'etichetta "Libreria" è stata tolta nella terza revisione: Artisti e Tracce sono diventati gruppi)
  test('Album e Playlist si aprono con la stessa durata', async ({ page }) => {
    test.skip(!BASE.includes('/app'), 'solo contro la build di produzione (in sviluppo React è troppo lento)')
    await page.goto(`${BASE}/#/album/all`)
    await settle(page)
    const frames = await page.evaluate(async () => {
      const out = {}
      for (const name of ['Album', 'Playlist']) {
        const h = [...document.querySelectorAll('.MuiDrawer-paper .MuiMenuItem-root')].find((x) => x.textContent.trim().toLowerCase() === name.toLowerCase())
        h.click()
        await new Promise((r) => setTimeout(r, 600))
        const t0 = performance.now()
        h.click()
        let end = 0, last = -1
        for (let i = 0; i < 60; i++) {
          const c = h.parentElement.nextElementSibling
          const ht = c ? c.getBoundingClientRect().height : 0
          if (ht !== last) { end = performance.now() - t0; last = ht }
          await new Promise((r) => requestAnimationFrame(r))
        }
        out[name] = end
      }
      return out
    })
    expect(Math.abs(frames.Album - frames.Playlist), JSON.stringify(frames)).toBeLessThan(80)
  })
})
