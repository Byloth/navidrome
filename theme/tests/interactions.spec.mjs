// Il tema non deve rompere né nascondere nulla: flussi d'uso reali, cliccando come un utente.
import { test, expect, BASE, settle, CURRENT } from './fixtures.mjs'

/** Il centro dell'elemento è davvero cliccabile (non coperto da altro)? */
async function expectHittable(locator, label) {
  await expect(locator, label).toBeVisible()
  const ok = await locator.evaluate((el) => {
    const r = el.getBoundingClientRect()
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
    return !!hit && (el === hit || el.contains(hit))
  })
  expect(ok, `${label}: coperto da un altro elemento`).toBe(true)
}

test('riproduzione: play, pausa, avanzamento, coda, chiusura', async ({ page, ids }, info) => {
  await page.goto(`${BASE}/#/album/${ids.album}/show`)
  await settle(page)
  const play = page.locator('button[aria-label="Riproduci"]').first()
  await expectHittable(play, 'bottone Riproduci')
  await play.click()
  const audio = page.locator('audio.music-player-audio')
  await expect.poll(() => audio.evaluate((a) => !a.paused && a.currentTime > 0), { timeout: 15000 }).toBe(true)

  if (info.project.name === 'desktop') {
    const panel = page.locator('.music-player-panel')
    await expect(panel).toBeVisible()
    // il player non copre il contenuto: l'ultima riga della tabella resta raggiungibile
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    await page.waitForTimeout(400)
    await expectHittable(page.locator('.MuiTableBody-root .MuiTableRow-root').last(), 'ultima riga dei brani')
    // pausa e ripresa
    const pp = panel.locator('.play-btn')
    await expectHittable(pp, 'play/pausa del player')
    await pp.click()
    await expect.poll(() => audio.evaluate((a) => a.paused)).toBe(true)
    await pp.click()
    await expect.poll(() => audio.evaluate((a) => !a.paused)).toBe(true)
    // brano successivo
    await panel.locator('.next-audio').click()
    await expect(panel.locator('.songTitle')).not.toHaveText(/Give Life Back to Music/, { timeout: 10000 })
    // seek: clic a metà della barra
    const bar = panel.locator('.progress-bar .rc-slider')
    const box = await bar.boundingBox()
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
    await expect.poll(() => audio.evaluate((a) => a.currentTime / a.duration)).toBeGreaterThan(0.3)
    // coda: si apre, il brano corrente è evidenziato, si chiude
    await panel.locator('.audio-lists-btn').click()
    const queue = page.locator('.audio-lists-panel')
    await expect(queue).toHaveClass(/show/)
    await expect(queue.locator('.audio-item.playing')).toHaveCount(1)
    await expectHittable(queue.locator('.audio-lists-panel-header-close-btn'), 'chiudi coda')
    await queue.locator('.audio-lists-panel-header-close-btn').click()
    await expect(queue).not.toHaveClass(/show/)
    // chiusura del player
    await panel.locator('.destroy-btn').click()
    await expect(panel).toBeHidden()
  } else {
    // mobile: barra del player Byloth (docs/03 §13); il tocco apre lo schermo intero, ultima riga raggiungibile
    const bar = page.locator('.by-mp-mini')
    await expect(bar).toBeVisible()
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    await page.waitForTimeout(400)
    await expectHittable(page.locator('.MuiTableBody-root .MuiTableRow-root').last(), 'ultimo brano della lista')
    await expectHittable(bar.locator('.by-mp-pp'), 'play mobile (barra)')
    await bar.locator('.by-mp-pp').click()
    await expect.poll(() => audio.evaluate((a) => a.paused)).toBe(true)
    await bar.locator('.by-mp-pp').click()
    await expect.poll(() => audio.evaluate((a) => !a.paused)).toBe(true)
    await page.locator('.by-mp-mstrip').click()
    const full = page.locator('.by-mp-full')
    await expect(full).toHaveAttribute('aria-hidden', 'false')
    await page.waitForTimeout(900)
    // coda della libreria aperta dal nostro bottone, sopra il player
    await full.locator('button[aria-label="Coda"]').click()
    const queue = page.locator('.audio-lists-panel')
    await expect(queue).toHaveClass(/show/)
    await expectHittable(queue.locator('.audio-lists-panel-header-close-btn'), 'chiudi coda')
    await queue.locator('.audio-lists-panel-header-close-btn').click()
    await expect(queue).not.toHaveClass(/show/)
    await page.waitForTimeout(600) // il pannello della coda scende
    await expectHittable(full.locator('.by-mp-pp'), 'play mobile (schermo intero)')
    await full.locator('.by-mp-pp').click()
    await expect.poll(() => audio.evaluate((a) => a.paused)).toBe(true)
  }
  expect(page.errors).toEqual([])
})

test('preferito dal dettaglio album (e ritorno allo stato iniziale)', async ({ page, ids }) => {
  await page.goto(`${BASE}/#/album/${ids.albumLong}/show`)
  await settle(page)
  const love = page.locator('[aria-label="love"]').first()
  await expectHittable(love, 'cuore album')
  const before = await love.evaluate((el) => el.querySelector('path').getAttribute('d'))
  await love.click()
  await expect.poll(() => love.evaluate((el) => el.querySelector('path').getAttribute('d'))).not.toBe(before)
  await love.click()
  await expect.poll(() => love.evaluate((el) => el.querySelector('path').getAttribute('d'))).toBe(before)
})

test('griglia: hover mostra le azioni, menu contestuale nasce dall\'ancora', async ({ page }, info) => {
  test.skip(info.project.name === 'mobile', 'hover solo su desktop')
  await page.goto(`${BASE}/#/album/all`)
  await settle(page)
  const tile = page.locator('.MuiGridListTile-root').nth(1)
  await tile.locator('a').first().hover()
  const playBtn = tile.locator('.MuiGridListTileBar-root button').first()
  await expect.poll(() => playBtn.evaluate((el) => +getComputedStyle(el).opacity)).toBeGreaterThan(0.99)
  await expectHittable(playBtn, 'play sulla copertina')
  const more = tile.locator('.MuiGridListTileBar-actionIcon button').last()
  await more.click()
  const paper = page.locator('.MuiPopover-paper:visible, .MuiMenu-paper:visible').last()
  await expect(paper).toBeVisible()
  // transform-origin coerente con la posizione dell'ancora (il menu "esce" dal bottone)
  const [a, p, origin] = await Promise.all([more.boundingBox(), paper.boundingBox(), paper.evaluate((el) => el.style.transformOrigin)])
  expect(origin, 'MUI deve impostare transform-origin inline').not.toBe('')
  const [ox, oy] = origin.split(' ').map((v) => parseFloat(v))
  const ax = a.x + a.width / 2 - p.x
  expect(Math.abs(ox - ax), 'origin X vicino all\'ancora').toBeLessThan(a.width + 8)
  expect(oy, 'origin Y dentro o al bordo del menu').toBeLessThanOrEqual(p.height + 1)
  await page.keyboard.press('Escape')
  await expect(paper).toBeHidden()
})

test('ricerca negli album filtra la griglia', async ({ page }) => {
  await page.goto(`${BASE}/#/album/all`)
  await settle(page)
  const search = page.locator('input#search, input[name="q"]').first()
  await expectHittable(search, 'campo di ricerca')
  await search.fill('Meteora')
  await expect(page.locator('.MuiGridListTile-root')).toHaveCount(1, { timeout: 10000 })
  await expect(page.locator('.MuiGridListTile-root')).toContainText('Meteora')
})

test('menu utente e dialog "Informazioni"', async ({ page }) => {
  await page.goto(`${BASE}/#/album/all`)
  await settle(page)
  await page.locator('header button[aria-label="Impostazioni"]').click()
  const menu = page.getByRole('menu')
  await expect(menu).toBeVisible()
  await menu.getByRole('menuitem', { name: /^Info/ }).click()
  const dialog = page.locator('.MuiDialog-paper')
  await expect(dialog).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
})

test('cambio tema dalle impostazioni personali e ritorno', async ({ page }) => {
  await page.goto(`${BASE}/#/personal`)
  await settle(page)
  const bg = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor)
  const bylothBg = await bg()
  const select = page.locator('#mui-component-select-theme')
  await select.click()
  await page.locator('li[role="option"]', { hasText: 'Tokyo Night' }).first().click()
  await expect.poll(bg).not.toBe(bylothBg)
  await select.click()
  await page.locator('li[role="option"]', { hasText: new RegExp(`^${CURRENT.name}$`) }).first().click()
  await expect.poll(bg).toBe(bylothBg)
})
