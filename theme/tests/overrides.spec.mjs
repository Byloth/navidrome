// Ogni override del tema deve colpire una chiave reale (altrimenti MUI lo scarta in silenzio: docs/02 §1.1).
import { test, expect, BASE, settle, ROUTES } from './fixtures.mjs'

test('nessun override su chiavi inesistenti', async ({ page, ids }, info) => {
  test.skip(info.project.name === 'mobile', 'basta un progetto')
  const warnings = new Set()
  page.on('console', (m) => {
    const t = m.text()
    if (m.type() === 'warning' && process.env.DUMP) console.log('WARN', t.slice(0, 160).replace(/\n/g, ' '))
    if (/override a style that does not exist/.test(t)) warnings.add(t.split('\n').slice(1).join(' ').trim())
  })
  for (const [, url] of ROUTES(ids)) {
    await page.goto(BASE + url)
    await settle(page, 200)
  }
  // pezzi che compaiono solo con interazione
  await page.goto(`${BASE}/#/album/${ids.album}/show`)
  await settle(page)
  await page.locator('button[aria-label="Riproduci"]').first().click()
  await page.waitForSelector('.music-player-panel')
  await page.locator('header button[aria-label="Impostazioni"]').click()
  await page.getByRole('menu').getByRole('menuitem', { name: /^Info/ }).click()
  await page.waitForTimeout(800)
  expect([...warnings].sort()).toEqual([])
})
