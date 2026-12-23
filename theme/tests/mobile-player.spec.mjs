// Player mobile Byloth (patch: ui/src/audioplayer/MobilePlayer.jsx; docs/03 §Player mobile).
// Isola unica barra ↔ schermo intero, gesti progressivi, swipe con anteprima, cuori per brano, fine brano animato.
import { test, expect, BASE, settle, THEME } from './fixtures.mjs'

const mobileOnly = (info) => test.skip(info.project.name !== 'mobile', 'player mobile')

const mini = '.by-mp-mini'
const nowTitle = (page) => page.locator('.by-mp-ii[data-d="0"] .by-mp-t').textContent()
const playing = (page) => page.evaluate(() => document.querySelector('audio.music-player-audio')?.title || '')
const state = (page) =>
  page.evaluate(() => {
    const full = document.querySelector('.by-mp-full')
    const a = document.querySelector('audio.music-player-audio')
    return { open: full.getAttribute('aria-hidden') === 'false', t: a.currentTime, paused: a.paused }
  })

async function start(page, ids) {
  await page.goto(BASE + `/#/album/${ids.album}/show`)
  await settle(page)
  await page.locator('button[aria-label="Riproduci"]').first().click()
  await expect(page.locator(mini)).toBeVisible()
  await page.waitForFunction(() => (document.querySelector('audio.music-player-audio')?.currentTime || 0) > 0.3, null, { timeout: 20_000 })
  await page.waitForTimeout(400)
}

/** Trascinamento a velocità controllata (eventi pointer reali). */
async function drag(page, [x0, y0], [x1, y1], ms, hold = 0) {
  await page.mouse.move(x0, y0)
  await page.mouse.down()
  const n = Math.max(2, Math.round(ms / 16))
  for (let i = 1; i <= n; i++) {
    await page.mouse.move(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n)
    await page.waitForTimeout(16)
  }
  if (hold) await page.waitForTimeout(hold)
}
const release = async (page) => {
  await page.mouse.up()
  await page.waitForTimeout(900)
}

test('barra ridotta al posto del disco della libreria', async ({ page, ids }, info) => {
  mobileOnly(info)
  await start(page, ids)
  await expect(page.locator('.react-jinke-music-player .music-player-controller')).toBeHidden()
  await expect(page.locator('.react-jinke-music-player-mobile')).toBeHidden()
  const box = await page.locator(mini).boundingBox()
  expect(box.x).toBeCloseTo(8, 0)
  expect(box.height).toBeCloseTo(64, 0)
  expect(844 - (box.y + box.height)).toBeCloseTo(8, 0)
  // la pagina sotto resta cliccabile fuori dall'isola
  const hit = await page.evaluate(() => document.elementFromPoint(195, 300)?.closest('.by-mp'))
  expect(hit).toBeNull()
  expect(page.errors).toEqual([])
})

test('apertura progressiva: sotto soglia torna, sopra apre, colpo rapido chiude, tasto indietro chiude', async ({ page, ids }, info) => {
  mobileOnly(info)
  await start(page, ids)
  await drag(page, [150, 800], [150, 800 - 140], 600, 150)
  expect((await state(page)).open).toBe(false)
  await release(page)
  expect((await state(page)).open).toBe(false)
  await drag(page, [150, 800], [150, 800 - 420], 600, 100)
  await release(page)
  expect((await state(page)).open).toBe(true)
  await drag(page, [200, 40], [200, 180], 60) // colpo rapido: corto rispetto alla soglia (35%), ma veloce
  await release(page)
  expect((await state(page)).open).toBe(false)
  await page.locator('.by-mp-mstrip').click()
  await page.waitForTimeout(900)
  expect((await state(page)).open).toBe(true)
  await page.goBack()
  await page.waitForTimeout(900)
  expect((await state(page)).open).toBe(false)
  expect(page.url()).toContain(`/album/${ids.album}/show`)
  expect(page.errors).toEqual([])
})

test('swipe con anteprima: annullato non cambia brano, confermato passa a quello mostrato', async ({ page, ids }, info) => {
  mobileOnly(info)
  await start(page, ids)
  await page.locator('.by-mp-mstrip').click()
  await page.waitForTimeout(900)
  const before = await nowTitle(page)
  const t0 = (await state(page)).t
  await drag(page, [300, 330], [230, 330], 600, 400)
  await release(page)
  expect(await nowTitle(page)).toBe(before)
  expect((await state(page)).t).toBeGreaterThan(t0 + 0.8) // il brano ha continuato a suonare
  const preview = await page.locator('.by-mp-ii[data-d="1"] .by-mp-t').textContent()
  await drag(page, [330, 330], [100, 330], 500, 100)
  await release(page)
  expect(await nowTitle(page)).toBe(preview)
  await expect.poll(() => playing(page), { timeout: 10_000 }).toContain(preview)
  expect(page.errors).toEqual([])
})

test('cuoricino del brano corrente: segna e toglie il preferito sul server', async ({ page, ids }, info) => {
  mobileOnly(info)
  await start(page, ids)
  const btn = page.locator('.by-mp-ms[data-d="0"] .by-mp-lv')
  const before = (await btn.getAttribute('aria-pressed')) === 'true'
  await btn.click()
  await expect(btn).toHaveAttribute('aria-pressed', String(!before))
  await btn.click()
  await expect(btn).toHaveAttribute('aria-pressed', String(before))
  expect(page.errors).toEqual([])
})

test('fine brano: il successivo entra scorrendo, la barra torna all\'inizio', async ({ page, ids }, info) => {
  mobileOnly(info)
  await start(page, ids)
  const next = await page.locator('.by-mp-ms[data-d="1"] .by-mp-t').textContent()
  const xs = []
  await page.evaluate(() => {
    const a = document.querySelector('audio.music-player-audio')
    a.currentTime = a.duration - 0.6
    window.__xs = []
    const loop = () => {
      const el = document.querySelector('.by-mp-ms[data-d="0"]')
      if (el) window.__xs.push(Math.round(el.getBoundingClientRect().left))
      if (window.__xs.length < 240) requestAnimationFrame(loop)
    }
    requestAnimationFrame(loop)
  })
  await expect.poll(() => page.locator('.by-mp-ms[data-d="0"] .by-mp-t').textContent(), { timeout: 15_000 }).toBe(next)
  xs.push(...(await page.evaluate(() => window.__xs)))
  expect(Math.min(...xs)).toBeLessThan(-50) // il brano uscente è scivolato a sinistra
  expect(page.errors).toEqual([])
})

test('nessun salto dello sfondo al cambio con ⏭ (dissolvenza incrociata)', async ({ page, ids }, info) => {
  mobileOnly(info)
  await start(page, ids)
  await page.locator('.by-mp-mstrip').click()
  await page.waitForTimeout(900)
  const r = await page.evaluate(async () => {
    const A = document.querySelector('.by-mp-grad')
    const B = document.querySelector('.by-mp-grad-b')
    const fr = []
    let go = true
    const loop = () => {
      fr.push({ a: A.style.background, ao: +getComputedStyle(A).opacity, b: B.style.background, bo: +getComputedStyle(B).opacity })
      if (go) requestAnimationFrame(loop)
    }
    requestAnimationFrame(loop)
    document.querySelector('.by-mp-ctrl button[aria-label="Traccia successiva"]').click()
    await new Promise((res) => setTimeout(res, 1600))
    go = false
    const vis = (f) => (f.ao >= f.bo ? f.a : f.b)
    const bad = []
    for (let i = 1; i < fr.length; i++) if (vis(fr[i - 1]) !== vis(fr[i]) && Math.abs(fr[i].ao - fr[i - 1].ao) > 0.3) bad.push(i)
    return bad
  })
  expect(r).toEqual([])
})

test('schermo intero accessibile e senza sforamenti', async ({ page, ids }, info) => {
  mobileOnly(info)
  await start(page, ids)
  await page.locator('.by-mp-mstrip').click()
  await page.waitForTimeout(900)
  const AxeBuilder = (await import('@axe-core/playwright')).default
  const res = await new AxeBuilder({ page }).include('.by-mp-full').analyze()
  expect(res.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([])
  const over = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)
  expect(over).toBe(false)
  await page.screenshot({ path: `shots/player-mobile/app-${THEME}-full.png` })
  await page.locator('.by-mp-close').click()
  await page.waitForTimeout(900)
  await page.screenshot({ path: `shots/player-mobile/app-${THEME}-mini.png` })
})

test('con un tema non Byloth resta il player originale', async ({ browser, ids }, info) => {
  mobileOnly(info)
  const { newContext } = await import('../tools/lib.mjs')
  const ctx = await newContext(browser, 'mobile', 'DarkTheme', { storageState: '.auth/state.json' })
  // senza la coda condivisa del server (patch sharedQueue.js): con una coda già presente all'apertura, il player
  // originale su telefono si apre a schermo intero e coprirebbe la pagina (comportamento di Navidrome, non del tema)
  await ctx.addInitScript(() => localStorage.setItem('byloth-queue', JSON.stringify({ at: 4102444800000 })))
  const p = await ctx.newPage()
  await p.goto(BASE + `/#/album/${ids.album}/show`)
  await settle(p)
  await p.locator('button[aria-label="Riproduci"]').first().click()
  await p.waitForTimeout(1500)
  await expect(p.locator('.by-mp')).toHaveCount(0)
  await expect(p.locator('.react-jinke-music-player-mobile, .react-jinke-music-player .music-player-controller').first()).toBeVisible()
  await ctx.close()
})

// Riportato anche su desktop: la barra di avanzamento scorre nei salti (dur-base = 200 ms), trascinando segue il dito.
test.describe('desktop', () => {
  test.beforeEach(({}, info) => test.skip(info.project.name === 'mobile', 'player desktop'))
  test('barra di avanzamento: un clic più avanti fa scorrere il cursore, non saltare', async ({ page, ids }) => {
    await page.goto(BASE + `/#/album/${ids.album}/show`)
    await settle(page)
    await page.locator('button[aria-label="Riproduci"]').first().click()
    await page.waitForFunction(() => (document.querySelector('audio.music-player-audio')?.currentTime || 0) > 0.3, null, { timeout: 20_000 })
    const rail = page.locator('.music-player-panel .progress-bar .rc-slider')
    const box = await rail.boundingBox()
    await page.evaluate(() => {
      const h = document.querySelector('.music-player-panel .progress-bar .rc-slider-handle')
      window.__xs = []
      const loop = () => { window.__xs.push(h.getBoundingClientRect().left); if (window.__xs.length < 30) requestAnimationFrame(loop) }
      requestAnimationFrame(loop)
    })
    await page.mouse.click(box.x + box.width * 0.7, box.y + box.height / 2)
    await page.waitForTimeout(700)
    const xs = await page.evaluate(() => window.__xs)
    const end = xs[xs.length - 1]
    const start = xs[0]
    const mid = xs.filter((x) => x > start + 5 && x < end - 5)
    expect(end - start).toBeGreaterThan(box.width * 0.5)
    expect(mid.length).toBeGreaterThanOrEqual(3) // fotogrammi intermedi = animazione
  })
})
