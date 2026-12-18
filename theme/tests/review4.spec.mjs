// Test nati dalla quarta revisione dell'utente (2026-12-09).
import { test, expect, BASE, settle } from './fixtures.mjs'

const pickTheme = async (page, name) => {
  await page.locator('#mui-component-select-theme').click()
  await page.locator('li[role="option"]', { hasText: new RegExp(`^${name}$`) }).first().click()
  await page.waitForTimeout(900)
}
const blockers = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('.MuiPopover-root, .MuiModal-root')]
      .filter((e) => getComputedStyle(e).visibility !== 'hidden' && e.getBoundingClientRect().width > 0).length,
  )

test('cambio tema avanti e indietro: nessun popup fantasma, l\'app resta cliccabile', async ({ page }) => {
  await page.goto(`${BASE}/#/personal`)
  await settle(page)
  for (const t of ['Dark', 'Byloth - Dark', 'Light', 'Byloth - Light', 'Frangag - Dark', 'Tokyo Night', 'Frangag - Light', 'Byloth - Dark']) {
    await pickTheme(page, t)
    expect(await blockers(page), `dopo ${t}`).toBe(0)
  }
  // un clic qualsiasi funziona ancora (apre il select)
  await page.locator('#mui-component-select-theme').click()
  await expect(page.locator('li[role="option"]').first()).toBeVisible()
  await page.keyboard.press('Escape')
})

test('"Tutti": icona della categoria, piena quando attiva', async ({ page }, info) => {
  test.skip(info.project.name === 'mobile', 'sidebar fissa')
  const MIC_FULL = 'M12 14c1.66 0 2.99-1.34 2.99-3L15 5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z'
  await page.goto(`${BASE}/#/album/all`)
  await settle(page)
  await page.locator('.MuiDrawer-paper .MuiMenuItem-root', { hasText: /^Artisti$/ }).first().click()
  await page.waitForTimeout(500)
  const tutti = page.locator('.MuiDrawer-paper a[href*="artist?sort=name"]').first()
  const d0 = await tutti.locator('svg path').first().getAttribute('d')
  expect(d0).not.toContain(MIC_FULL) // vuota a riposo
  await tutti.click()
  await settle(page)
  const d1 = await page.locator('.MuiDrawer-paper a[aria-current="page"] svg path').first().getAttribute('d')
  expect(d1).toContain(MIC_FULL) // piena quando attiva
})

test('vista predefinita a due livelli: la scelta apre la vista giusta', async ({ page }) => {
  const choose = async (id, name) => {
    await page.locator(`#mui-component-select-${id}`).click()
    await page.locator('li[role="option"]', { hasText: new RegExp(`^${name}$`) }).first().click()
    await page.waitForTimeout(400)
  }
  const cases = [
    ['Artisti', 'Casuali', /#\/artist\?sort=random/],
    ['Tracce', 'Preferiti', /#\/song\?sort=starred_at/],
    ['Album', 'Casuali', /#\/album\/random/],
    ['Radio', null, /#\/radio/],
  ]
  for (const [cat, list, url] of cases) {
    await page.goto(`${BASE}/#/personal`)
    await settle(page)
    await choose('defaultView', cat)
    const second = page.locator('[id^="mui-component-select-defaultViewList_"]')
    if (list) {
      await expect(second).toHaveCount(1)
      await second.click()
      await page.locator('li[role="option"]', { hasText: new RegExp(`^${list}$`) }).first().click()
      await page.waitForTimeout(300)
      // i due campi uno sotto l'altro
      const [a, b] = await Promise.all([page.locator('#mui-component-select-defaultView').boundingBox(), second.boundingBox()])
      expect(b.y).toBeGreaterThan(a.y + a.height)
    } else {
      await expect(second).toHaveCount(0)
    }
    await page.goto(`${BASE}/#/`)
    await settle(page, 600)
    expect(decodeURIComponent(page.url()), cat).toMatch(url)
  }
  expect(page.errors).toEqual([])
  // ripristino del valore predefinito per gli altri test
  await page.evaluate(() => localStorage.removeItem('defaultView'))
})

test('sidebar: le icone dei gruppi seguono la chiusura fotogramma per fotogramma', async ({ page }, info) => {
  test.skip(info.project.name === 'mobile', 'sidebar fissa')
  await page.goto(`${BASE}/#/album/all`)
  await settle(page)
  const frames = await page.evaluate(async () => {
    const p = document.querySelector('.MuiDrawer-paper')
    const icon = () => document.querySelector('.MuiDrawer-paper :is(.MuiCollapse-root, .MuiCollapse-container) .MuiMenuItem-root svg')
    document.querySelector('header button').click()
    const out = []
    for (let i = 0; i < 40; i++) {
      out.push({ drawer: p.getBoundingClientRect().right, icon: icon().getBoundingClientRect().right })
      await new Promise((r) => requestAnimationFrame(r))
    }
    return out
  })
  // a ogni fotogramma l'icona sta dentro la sidebar (prima restava ferma e veniva tagliata fino alla fine)
  for (const f of frames) expect(f.icon).toBeLessThanOrEqual(f.drawer - 4)
  await page.locator('header button').first().click()
})

test('pannello Attività: testo a 14 px come gli altri popup', async ({ page }) => {
  await page.goto(`${BASE}/#/album/all`)
  await settle(page)
  await page.locator('header button[title="Attività"], header button[aria-label="Attività"]').first().click()
  await page.waitForTimeout(700)
  const sizes = await page.evaluate(() => {
    const pop = [...document.querySelectorAll('.MuiPopover-root')].find((p) => getComputedStyle(p).visibility !== 'hidden')
    return [...new Set([...pop.querySelectorAll('.MuiCardContent-root span')].filter((e) => e.childElementCount === 0 && e.textContent.trim()).map((e) => getComputedStyle(e).fontSize))]
  })
  expect(sizes).toEqual(['14px'])
})

test('intestazione Album: disco "vuoto" come Artisti e Tracce', async ({ page }, info) => {
  test.skip(info.project.name === 'mobile', 'sidebar fissa')
  await page.goto(`${BASE}/#/playlist`)
  await settle(page)
  const header = page.locator('.MuiDrawer-paper .MuiMenuItem-root', { hasText: /^Album$/ }).first()
  if ((await page.locator('.MuiDrawer-paper a[href*="album/all"]').count()) > 0) await header.click() // chiude il gruppo: si vede l'icona
  await page.waitForTimeout(500)
  const d = await header.locator('svg path').first().getAttribute('d')
  // AlbumOutlined ha il cerchio interno "vuoto" (sottotracciato con m-8 …); Album pieno no
  expect(d).toContain('c-4.41 0-8-3.59-8-8')
})

test('gruppo chiuso con dentro la vista corrente: icona piena e intestazione selezionata', async ({ page }, info) => {
  test.skip(info.project.name === 'mobile', 'sidebar fissa')
  const FILLED = { Album: 'zm0 14.5c-2.49', Artisti: 'M12 14c1.66 0 2.99-1.34', Tracce: 'M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z' }
  const head = (name) => page.locator('.MuiDrawer-paper .MuiMenuItem-root', { hasText: new RegExp(`^${name}$`) }).first()
  const state = (name) => head(name).evaluate((h) => ({
    selected: h.classList.contains('Mui-selected'),
    indicator: getComputedStyle(h, '::before').content !== 'none',
    d: h.querySelector('svg path').getAttribute('d'),
  }))
  for (const [group, url, other] of [['Album', '/#/album/starred', 'Artisti'], ['Tracce', '/#/song?sort=random&order=ASC&filter={}', 'Album'], ['Artisti', '/#/artist?sort=random&order=ASC&filter=%7B%22role%22%3A%22albumartist%22%7D', 'Tracce']]) {
    await page.goto(BASE + url)
    await settle(page)
    expect((await state(group)).selected, `${group} aperto: intestazione normale`).toBe(false)
    await head(group).click() // chiude il gruppo della vista corrente
    await page.waitForTimeout(500)
    const s = await state(group)
    expect(s.selected, `${group} chiuso: selezionato`).toBe(true)
    expect(s.indicator, `${group}: indicatore`).toBe(true)
    expect(s.d, `${group}: icona piena`).toContain(FILLED[group])
    const o = await state(other)
    expect(o.selected, `${other}: non selezionato`).toBe(false)
  }
  // in una pagina fuori dai gruppi nessuna intestazione è selezionata
  await page.goto(`${BASE}/#/playlist`)
  await settle(page)
  for (const g of ['Album', 'Artisti', 'Tracce']) expect((await state(g)).selected, g).toBe(false)
})


test('famiglia di temi: i 4 temi Byloth/Frangag sono nel selettore con i nomi giusti', async ({ page }) => {
  await page.goto(`${BASE}/#/personal`)
  await settle(page)
  await page.locator('#mui-component-select-theme').click()
  const names = await page.locator('li[role="option"]').allTextContents()
  await page.keyboard.press('Escape')
  for (const n of ['Byloth - Dark', 'Byloth - Light', 'Frangag - Dark', 'Frangag - Light']) expect(names).toContain(n)
  expect(names).not.toContain('Byloth')
})
