// "Scarica l'app" nel menu utente (patch: layout/DownloadAppItem.jsx)
import { test, expect, BASE, settle } from './fixtures.mjs'

const openMenu = async (page) => {
  await page.goto(`${BASE}/#/album`)
  await settle(page)
  await page.locator('header button[aria-haspopup="true"]').last().click()
  await expect(page.locator('#menu-appbar')).toBeVisible()
}
// la traduzione arriva dal server: in sviluppo può essere ancora quella inglese
const item = (page) => page.locator('#menu-appbar a[download]')

test('desktop: porta all\'installer del sistema in uso e sta allineato alle altre voci', async ({ page }, info) => {
  test.skip(info.project.name === 'mobile')
  await openMenu(page)
  await expect(item(page)).toHaveText(/Scarica l'app|Download the app/)
  await expect(item(page)).toHaveAttribute('href', /\.(exe|AppImage|deb)$/)
  const left = (loc) => loc.locator('svg').evaluate((s) => Math.round(s.getBoundingClientRect().left))
  expect(await left(item(page))).toBe(await left(page.getByRole('menuitem', { name: 'Info' })))
  await page.locator('#menu-appbar .MuiPaper-root').first().screenshot({ path: 'shots/tmp/menu-scarica-app.png' })
  expect(page.errors).toEqual([])
})

test('dentro l\'app e sui telefoni la voce non c\'è', async ({ page }, info) => {
  if (info.project.name !== 'mobile') await page.addInitScript(() => { window.__navidromeApp = {} })
  else await page.addInitScript(() => Object.defineProperty(navigator, 'userAgent', { get: () => 'Mozilla/5.0 (Linux; Android 15; Pixel 9) Mobile Safari/537.36' }))
  await openMenu(page)
  await expect(item(page)).toHaveCount(0)
})
