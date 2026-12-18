// Regressione visiva: confronto con gli screenshot approvati (tests/visual.spec.mjs-snapshots/).
// Dopo una modifica voluta: tools/pw.sh npx playwright test tests/visual.spec.mjs --update-snapshots
import { test, expect, BASE, settle, THEME } from './fixtures.mjs'

const shot = async (page, name) => {
  await page.evaluate(() => document.fonts.ready)
  await page.mouse.move(0, 0)
  await page.waitForTimeout(300)
  // baseline per tema (i temi Byloth/Frangag hanno ognuno le sue)
  await expect(page).toHaveScreenshot(`${THEME === 'BylothTheme' ? '' : THEME + '-'}${name}.png`, {
    // contatore "in riproduzione" e stato del server cambiano da un'esecuzione all'altra
    mask: [page.locator('.MuiBadge-badge'), page.locator('header .MuiLinearProgress-root')],
    animations: 'disabled',
    caret: 'hide',
  })
}

test.describe('regressione visiva', () => {
  test('griglia album', async ({ page }) => {
    await page.goto(`${BASE}/#/album/all`)
    await settle(page)
    await shot(page, 'album-grid')
  })
  test('dettaglio album', async ({ page, ids }) => {
    await page.goto(`${BASE}/#/album/${ids.album}/show`)
    await settle(page)
    await shot(page, 'album-show')
  })
  test('dettaglio artista', async ({ page, ids }) => {
    await page.goto(`${BASE}/#/artist/${ids.artist}/show`)
    await settle(page)
    await shot(page, 'artist-show')
  })
  test('lista brani', async ({ page }) => {
    await page.goto(`${BASE}/#/song`)
    await settle(page)
    await shot(page, 'song-list')
  })
  test('impostazioni', async ({ page }) => {
    await page.goto(`${BASE}/#/personal`)
    await settle(page)
    await shot(page, 'personal')
  })
})
