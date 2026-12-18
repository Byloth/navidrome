// Test nati dalla quinta segnalazione dell'utente (2026-12-09): scrollbar di Info → Configurazione, spinner del player.
import { test, expect, BASE, settle } from './fixtures.mjs'
import { api } from '../tools/lib.mjs'
import { resolve } from '../src/byloth/tokens.js'
import { CURRENT } from './fixtures.mjs'

const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return `rgb(${n >> 16}, ${(n >> 8) & 255}, ${n & 255})` }
const GREEN = 'rgb(49, 194, 124)' // #31c27c del pacchetto del player

test('Info → Configurazione: la tabella (e la sua scrollbar) arriva al bordo destro come a quello sinistro', async ({ page }) => {
  await page.goto(`${BASE}/#/album`)
  await settle(page)
  await page.locator('header button[aria-haspopup]').last().click()
  await page.getByRole('menuitem', { name: 'Info' }).click()
  await page.getByRole('tab', { name: /Configurazione/ }).click()
  const box = page.locator('.MuiDialog-paper div:has(> .MuiButton-outlined) > .MuiTableContainer-root')
  await expect(box).toBeVisible()
  await page.waitForTimeout(400) // il dialog si allarga con una transizione
  const g = await box.evaluate((el) => {
    const panel = el.parentElement.parentElement.getBoundingClientRect() // riquadro che contiene i tab
    const r = el.getBoundingClientRect()
    return { left: r.left - panel.left, right: panel.right - r.right, scrolls: el.scrollHeight > el.clientHeight }
  })
  expect(g.scrolls).toBe(true)
  expect(Math.abs(g.left - g.right), JSON.stringify(g)).toBeLessThanOrEqual(1)
})

test('in caricamento il Play resta un cerchio d\'accento con lo spinner nel colore del tema (niente verde)', async ({ page, ids }, info) => {
  test.skip(info.project.name === 'mobile', 'player desktop')
  // Come nella segnalazione: si salta un brano e la nuova sorgente non è ancora pronta → spinner al posto del Play.
  // Per tenerlo visibile si ritarda l'assegnazione della sorgente all'<audio> (React usa setAttribute).
  await page.addInitScript(() => {
    const sa = Element.prototype.setAttribute
    Element.prototype.setAttribute = function (k, v) {
      if (this instanceof HTMLMediaElement && k === 'src') { setTimeout(() => sa.call(this, k, v), 6000); return }
      return sa.call(this, k, v)
    }
  })
  await page.goto(`${BASE}/#/album/${ids.album}/show`)
  await page.reload() // la fixture ha già caricato la pagina: serve un documento nuovo per lo script iniettato
  await settle(page)
  await page.locator('button[aria-label="Riproduci"]').first().click()
  await page.waitForTimeout(1500)
  await page.locator('.music-player-panel .next-audio').click()
  const li = page.locator('.music-player-panel .loading-icon')
  await expect(li).toBeVisible({ timeout: 10000 })
  const s = await li.evaluate((e) => {
    const c = getComputedStyle(e), svg = getComputedStyle(e.querySelector('svg')), spin = e.querySelector('.loading')
    const a = e.getBoundingClientRect(), b = spin.getBoundingClientRect()
    return {
      w: a.width, h: a.height, radius: c.borderTopLeftRadius, bg: c.backgroundColor, color: svg.color,
      anim: getComputedStyle(spin).animationName, origin: getComputedStyle(spin).transformOrigin,
      // lo spinner gira sul proprio centro, che coincide col centro del cerchio
      dx: Math.abs((a.left + a.width / 2) - (b.left + b.width / 2)), dy: Math.abs((a.top + a.height / 2) - (b.top + b.height / 2)),
    }
  })
  expect(s.w).toBe(40); expect(s.h).toBe(40); expect(s.radius).toBe('50%')
  expect(s.bg).toBe(rgb(resolve('accent', CURRENT)))
  expect(s.color).toBe(rgb(resolve('on-accent', CURRENT)))
  expect(s.color).not.toBe(GREEN)
  expect(s.anim).toBe('audioLoading')
  expect(s.dx).toBeLessThanOrEqual(1.5); expect(s.dy).toBeLessThanOrEqual(1.5)
  await li.hover()
  expect(await li.evaluate((e) => getComputedStyle(e.querySelector('svg')).color)).not.toBe(GREEN)
  await page.locator('.music-player-panel .player-content').screenshot({ path: `shots/tmp/spinner-${CURRENT.name.replace(/ /g, '')}.png` })
})

test('nessun elemento visibile del player usa il verde del pacchetto (desktop, coda aperta)', async ({ page, ids }, info) => {
  test.skip(info.project.name === 'mobile', 'player desktop')
  await page.goto(`${BASE}/#/album/${ids.album}/show`)
  await settle(page)
  await page.locator('button[aria-label="Riproduci"]').first().click()
  await expect(page.locator('.music-player-panel .play-btn')).toBeVisible({ timeout: 15000 })
  await page.locator('.music-player-panel .audio-lists-btn').click()
  await page.waitForTimeout(600)
  const green = await page.evaluate((G) => [...document.querySelectorAll('.react-jinke-music-player-main *')]
    .filter((e) => e.getClientRects().length && [getComputedStyle(e).color, getComputedStyle(e).backgroundColor].includes(G))
    .map((e) => e.tagName + '.' + e.getAttribute('class')), GREEN)
  expect(green).toEqual([])
})

// Spinner della barra in alto (segnalazione successiva): centrati sul pulsante, colore d'accento, niente spostamenti.
const headerGeom = (page) => page.evaluate(() => {
  const c = (e) => { const b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 } }
  const hdr = document.querySelector('header')
  return {
    buttons: Object.fromEntries([...hdr.querySelectorAll('.MuiIconButton-root')].map((b) => [b.getAttribute('aria-label'), c(b)])),
    // posizioni dei pulsanti a destra di "Aggiorna" (le etichette cambiano con lo stato: si confrontano per posizione)
    right: [...hdr.querySelectorAll('.MuiIconButton-root:not([aria-label="Aggiorna"])')].slice(1).map((b) => c(b).x),
    spinners: [...hdr.querySelectorAll('.MuiCircularProgress-root')].map((s) => ({ ...c(s), color: getComputedStyle(s).color, loader: s.classList.contains('app-loader') })),
  }
})

test('barra in alto: lo spinner di "Aggiorna" prende il posto del pulsante, centrato e color accento', async ({ page }) => {
  await page.goto(`${BASE}/#/album`)
  await settle(page)
  const idle = await headerGeom(page)
  await page.route(/\/api\/album/, async (r) => { await new Promise((ok) => setTimeout(ok, 4000)); await r.continue().catch(() => {}) })
  await page.locator('header button[aria-label="Aggiorna"]').click()
  await expect(page.locator('header .app-loader')).toBeVisible()
  const g = await headerGeom(page)
  const sp = g.spinners.find((s) => s.loader)
  expect(Math.abs(sp.x - idle.buttons['Aggiorna'].x)).toBeLessThanOrEqual(1)
  expect(Math.abs(sp.y - idle.buttons['Aggiorna'].y)).toBeLessThanOrEqual(1)
  expect(sp.color).toBe(rgb(resolve('accent', CURRENT)))
  expect(g.right.length).toBeGreaterThan(0)
  g.right.forEach((x, i) => expect(x, `pulsante ${i}`).toBeCloseTo(idle.right[i], 0)) // nessuno spostamento dei vicini
})

test('barra in alto: l\'anello di "Attività" durante una scansione è centrato sull\'icona e color accento', async ({ page }) => {
  // stato "scansione in corso" simulato: un EventSource finto che invia aggiornamenti scanStatus continui, come
  // una scansione vera (con un solo evento l'app ricontrolla lo stato dal server e l'anello sparisce dopo ~1,5 s)
  await page.addInitScript(() => {
    window.EventSource = class extends EventTarget {
      constructor(url) {
        super(); this.url = url; this.readyState = 1
        let n = 0
        this.timer = setInterval(() => this.dispatchEvent(new MessageEvent('scanStatus', {
          data: JSON.stringify({ scanning: true, count: 10 + n++, folderCount: 2, error: '', scanType: 'quick', elapsedTime: 1000 }),
        })), 250)
      }
      close() { clearInterval(this.timer) }
    }
  })
  await page.goto(`${BASE}/#/album`)
  await page.reload() // documento nuovo, perché lo script iniettato agisca
  await settle(page)
  const ring = page.locator('header .MuiCircularProgress-root:not(.app-loader)')
  await expect(ring).toBeVisible({ timeout: 5000 })
  // l'anello e il suo pulsante stanno nello stesso contenitore (l'etichetta del pulsante cambia con lo stato)
  const g = await ring.evaluate((r) => {
    const c = (e) => { const b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 } }
    return { ring: c(r), button: c(r.parentElement.querySelector('.MuiIconButton-root')), color: getComputedStyle(r).color }
  })
  expect(Math.abs(g.ring.x - g.button.x), JSON.stringify(g)).toBeLessThanOrEqual(1)
  expect(Math.abs(g.ring.y - g.button.y), JSON.stringify(g)).toBeLessThanOrEqual(1)
  expect(g.color).toBe(rgb(resolve('accent', CURRENT)))
})

test('album multi-disco: la miniatura del disco ha respiro (40 px, 8 px sopra e sotto) come gli avatar', async ({ page }) => {
  await page.goto(`${BASE}/#/album`)
  await settle(page)
  const list = await api(page, '/api/album?_start=0&_end=2000&_sort=name&_order=ASC')
  const multi = list.find((a) => a.maxDiscNumber > 1 || (a.discs && Object.keys(a.discs).length > 1))
  test.skip(!multi, 'nessun album multi-disco nella libreria di prova')
  await page.goto(`${BASE}/#/album/${multi.id}/show`)
  await settle(page)
  const cell = page.locator('td[colspan]:has(> h6 > img)').first()
  await expect(cell).toBeVisible()
  const g = await cell.evaluate((td) => {
    const img = td.querySelector('img'), a = td.getBoundingClientRect(), b = img.getBoundingClientRect()
    return { w: b.width, h: b.height, top: b.top - a.top, bottom: a.bottom - b.bottom, radius: getComputedStyle(img).borderTopLeftRadius }
  })
  expect(g.w).toBe(40); expect(g.h).toBe(40)
  expect(g.top).toBeGreaterThanOrEqual(7); expect(g.bottom).toBeGreaterThanOrEqual(7)
  expect(parseFloat(g.radius)).toBeGreaterThan(0)
})
