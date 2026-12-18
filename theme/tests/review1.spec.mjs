// Test nati dalla prima revisione dell'utente (2026-12-08): ognuno avrebbe trovato un difetto segnalato.
import { test, expect, BASE, settle } from './fixtures.mjs'

/** Riquadro "visivo" di un elemento compresa l'ombra/bagliore, e antenati che lo tagliano. */
const clippedBy = (locator) =>
  locator.evaluate((el) => {
    const r = el.getBoundingClientRect()
    // estensione dell'ombra: somma di offset + blur + spread dei box-shadow non inset
    let ext = 0
    for (const sh of getComputedStyle(el).boxShadow.split(/,(?![^(]*\))/)) {
      if (/inset/.test(sh) || sh.trim() === 'none') continue
      const nums = (sh.replace(/rgba?\([^)]*\)|color\([^)]*\)|#[0-9a-f]+/gi, '').match(/-?[\d.]+px/g) || []).map(parseFloat)
      const [x = 0, y = 0, blur = 0, spread = 0] = nums
      ext = Math.max(ext, Math.abs(x) + blur + spread, Math.abs(y) + blur + spread)
    }
    const box = { l: r.left - ext, t: r.top - ext, r: r.right + ext, b: r.bottom + ext }
    const out = []
    for (let a = el.parentElement; a && a !== document.documentElement; a = a.parentElement) {
      const s = getComputedStyle(a)
      if (s.overflowX === 'visible' && s.overflowY === 'visible') continue
      const q = a.getBoundingClientRect()
      const cut = []
      if (s.overflowX !== 'visible' && (box.l < q.left - 0.5 || box.r > q.right + 0.5)) cut.push('x')
      if (s.overflowY !== 'visible' && (box.t < q.top - 0.5 || box.b > q.bottom + 0.5)) cut.push('y')
      if (cut.length) out.push(`${a.tagName}.${a.className.toString().split(' ').find((c) => c.startsWith('Mui')) || a.className.toString().slice(0, 30)} (${cut.join('')})`)
    }
    return out
  })

test.describe('tagli e allineamenti', () => {
  test('griglia: riquadro di hover e Play non tagliati (prima e ultima colonna)', async ({ page }, info) => {
    const touch = info.project.name === 'mobile' // su touch i bottoni sono sempre visibili, niente hover
    await page.goto(`${BASE}/#/album/all`)
    await settle(page)
    const tiles = page.locator('.MuiGridListTile-root')
    const perRow = await page.evaluate(() => {
      const t = [...document.querySelectorAll('.MuiGridListTile-root')]
      return t.filter((x) => Math.abs(x.getBoundingClientRect().top - t[0].getBoundingClientRect().top) < 2).length
    })
    for (const i of [0, perRow - 1]) {
      const tile = tiles.nth(i)
      if (!touch) {
        await tile.locator('a').first().hover()
        await page.waitForTimeout(400)
        expect(await clippedBy(tile.locator('.MuiGridListTile-tile > div').first()), `tile ${i}: riquadro`).toEqual([])
      }
      expect(await clippedBy(tile.locator('.MuiGridListTileBar-root button').first()), `tile ${i}: Play`).toEqual([])
    }
  })

  test('dettaglio album: bagliore del Play non tagliato, contenuto con il padding dei token', async ({ page, ids }) => {
    await page.goto(`${BASE}/#/album/${ids.album}/show`)
    await settle(page)
    expect(await clippedBy(page.locator('button[aria-label="Riproduci"]').first())).toEqual([])
    const pad = await page.evaluate(() => parseFloat(getComputedStyle(document.getElementById('main-content')).paddingLeft))
    expect(pad).toBeGreaterThanOrEqual(12)
  })

  test('toolbar: bottoni sulla stessa riga allineati al centro (⋮ compreso)', async ({ page, ids }) => {
    for (const url of [`/#/album/${ids.album}/show`, '/#/album/all', '/#/artist', '/#/song', '/#/playlist']) {
      await page.goto(BASE + url)
      await settle(page)
      const rows = await page.evaluate(() =>
        [...document.querySelectorAll('#main-content .MuiToolbar-root')].map((tb) => {
          const bs = [...tb.querySelectorAll('button')].filter((b) => b.offsetParent && b.closest('.MuiToolbar-root') === tb)
          return bs.map((b) => {
            const r = b.getBoundingClientRect()
            return { c: r.top + r.height / 2, t: r.top, b: r.bottom, h: r.height, l: b.getAttribute('aria-label') || b.textContent.trim().slice(0, 15) }
          })
        }),
      )
      for (const row of rows) {
        // raggruppa per riga visiva (sovrapposizione verticale) e confronta i centri
        for (const a of row) for (const b of row) {
          const overlap = Math.min(a.b, b.b) - Math.max(a.t, b.t)
          // il Play grande (56 px) è l'ancora di un blocco che può andare su due righe: si confrontano bottoni simili
          if (overlap > 20 && Math.abs(a.h - b.h) < 12) expect.soft(Math.abs(a.c - b.c), `${url}: "${a.l}" vs "${b.l}"`).toBeLessThanOrEqual(2)
        }
      }
    }
  })
})

test.describe('popup uniformi', () => {
  const open = {
    'aggiungi filtro': async (p) => p.locator('.add-filter:visible').first().click(),
    'select ruolo': async (p) =>
      p.locator('#main-content [aria-haspopup="listbox"]').first().dispatchEvent('mousedown', { button: 0 }),
    'in riproduzione': async (p) => p.locator('header button[aria-label="In riproduzione"]').click(),
    'attività': async (p) => p.locator('header button[title="Attività"], header button[aria-label="Attività"]').first().click(),
    'menu utente': async (p) => p.locator('header button[aria-label="Impostazioni"]').click(),
  }
  test('stesso sfondo, nessuna superficie annidata, voci da 36 px', async ({ page }) => {
    const seen = {}
    for (const [name, act] of Object.entries(open)) {
      await page.goto(`${BASE}/#/artist`)
      await settle(page)
      await act(page)
      await page.waitForTimeout(700)
      seen[name] = await page.evaluate(() => {
        const pop = [...document.querySelectorAll('.MuiPopover-root')].find((p) => getComputedStyle(p).visibility !== 'hidden')
        const paper = pop.querySelector('.MuiPopover-paper')
        // sfondi non trasparenti dentro il paper (Card annidate ecc.)
        const nested = [...paper.querySelectorAll(':scope > *, :scope > * > *')].filter((e) => {
          const bg = getComputedStyle(e).backgroundColor
          return !/rgba\(0, 0, 0, 0\)|transparent/.test(bg) && !e.matches('li, .MuiListItem-root, hr, .MuiDivider-root')
        }).map((e) => e.className.toString().split(' ').find((c) => c.startsWith('Mui')))
        const items = [...paper.querySelectorAll('li.MuiMenuItem-root, a.MuiMenuItem-root')].map((i) => Math.round(i.getBoundingClientRect().height))
        // pannelli di contenuto (non l'intestazione col nome utente, che sta dentro la lista del menu)
        const content = paper.querySelector(':scope > .MuiCard-root .MuiCardContent-root')
        return { bg: getComputedStyle(paper).backgroundColor, nested, items, pad: content ? getComputedStyle(content).paddingLeft : null }
      })
      await page.keyboard.press('Escape')
    }
    const bgs = new Set(Object.values(seen).map((s) => s.bg))
    expect([...bgs], JSON.stringify(seen)).toHaveLength(1)
    for (const [name, s] of Object.entries(seen)) {
      expect.soft(s.nested, `${name}: superfici annidate`).toEqual([])
      for (const h of s.items) expect.soft(h, `${name}: altezza voce`).toBe(36)
      if (s.pad) expect.soft(['16px', '6px'], `${name}: padding pannello`).toContain(s.pad)
    }
  })

  test('voce vuota dei select: "—" e altezza standard', async ({ page }) => {
    await page.goto(`${BASE}/#/artist`)
    await settle(page)
    await page.locator('#main-content [aria-haspopup="listbox"]').first().dispatchEvent('mousedown', { button: 0 })
    await page.waitForTimeout(600)
    const empty = page.locator('.MuiPopover-root li[data-value=""]:visible').first()
    await expect(empty).toBeVisible()
    expect(await empty.evaluate((e) => getComputedStyle(e, '::before').content)).toBe('"—"')
    expect(Math.round((await empty.boundingBox()).height)).toBe(36)
  })
})

test.describe('form', () => {
  const noOverlap = async (page, label) => {
    const hits = await page.evaluate(() => {
      const ctrls = [...document.querySelectorAll('#main-content .MuiFormControl-root')].filter((c) => c.offsetParent)
      const parts = ctrls.flatMap((c, i) =>
        [...c.querySelectorAll(':scope > label, :scope > .MuiInputBase-root, :scope > .MuiFormHelperText-root')]
          .filter((e) => e.getBoundingClientRect().height > 0 && e.textContent.trim().replace(/​/g, '') !== '' || e.classList.contains('MuiInputBase-root'))
          .map((e) => ({ i, r: e.getBoundingClientRect(), n: (c.querySelector('label')?.textContent || '?').trim() })),
      )
      const out = []
      for (const a of parts) for (const b of parts) {
        if (a.i >= b.i) continue
        const ox = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left)
        const oy = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top)
        if (ox > 0 && oy > -2) out.push(`${a.n} ↔ ${b.n} (${oy.toFixed(1)} px)`)
      }
      return out
    })
    expect(hits, `${label}: campi che si toccano o sovrappongono`).toEqual([])
    const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }))
    expect(sw, `${label}: sforamento orizzontale`).toBeLessThanOrEqual(cw)
  }
  for (const [label, url] of [['utente', '/#/user'], ['libreria', '/#/library'], ['player', '/#/player'], ['transcodifica', '/#/transcoding']]) {
    test(`form ${label}: nessuna sovrapposizione fra campi diversi`, async ({ page }) => {
      await page.goto(BASE + url)
      await settle(page)
      await page.locator('#main-content .MuiTableBody-root .MuiTableRow-root, #main-content .MuiList-root a').first().click()
      await page.waitForTimeout(1200)
      await noOverlap(page, label)
    })
  }
  test('impostazioni personali', async ({ page }) => {
    await page.goto(`${BASE}/#/personal`)
    await settle(page)
    await noOverlap(page, 'personal')
  })
})

test('sidebar: apertura e chiusura animate (≥ 3 fotogrammi intermedi)', async ({ page }, info) => {
  test.skip(info.project.name === 'mobile', 'drawer temporaneo su mobile')
  // React in modalità sviluppo è molto più lento (il blocco all'apertura dura il doppio): misura sensata solo
  // sulla build di produzione (ND_URL=…/app)
  test.skip(!BASE.includes('/app'), 'solo contro la build di produzione')
  await page.goto(`${BASE}/#/album/all`)
  await settle(page)
  const run = () =>
    page.evaluate(async () => {
      const p = document.querySelector('.MuiDrawer-paper')
      document.querySelector('header button').click()
      const w = []
      for (let i = 0; i < 30; i++) {
        w.push(Math.round(p.getBoundingClientRect().width))
        await new Promise((r) => requestAnimationFrame(r))
      }
      return w
    })
  const mid = (w) => new Set(w.filter((x) => x > 56 && x < 239)).size
  const close = await run()
  await page.waitForTimeout(800)
  const openW = await run()
  expect(mid(close), `chiusura: ${close}`).toBeGreaterThanOrEqual(3)
  expect(mid(openW), `apertura: ${openW}`).toBeGreaterThanOrEqual(3)
})

test('login: etichetta del campo vuoto centrata', async ({ browser }, info) => {
  const { newContext } = await import('../tools/lib.mjs')
  const ctx = await newContext(browser, info.project.name === 'mobile' ? 'mobile' : 'desktop', 'BylothTheme')
  const p = await ctx.newPage()
  await p.goto(`${BASE}/#/login`)
  await settle(p)
  const d = await p.evaluate(() =>
    [...document.querySelectorAll('.MuiFormControl-root')].map((fc) => {
      const l = fc.querySelector('label')
      if (!l || l.className.includes('shrink')) return 0
      const a = l.getBoundingClientRect(), b = fc.querySelector('.MuiInputBase-root').getBoundingClientRect()
      return Math.abs(a.top + a.height / 2 - (b.top + b.height / 2))
    }),
  )
  for (const x of d) expect(x).toBeLessThanOrEqual(1)
  await ctx.close()
})
