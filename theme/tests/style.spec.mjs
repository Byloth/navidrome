// Il tema applica davvero i token: colori, focus, movimento, font.
import { test, expect, BASE, settle, CURRENT } from './fixtures.mjs'
import { accents } from '../src/byloth/tokens.js'

/** Valore calcolato di una variabile applicata a una proprietà (stesso formato di getComputedStyle). */
const tokenAs = (page, prop, varName) =>
  page.evaluate(([p, n]) => {
    const d = document.createElement('div')
    d.style.setProperty(p, `var(--by-${n})`)
    document.body.appendChild(d)
    const out = getComputedStyle(d).getPropertyValue(p)
    d.remove()
    return out
  }, [prop, varName])

test('font Inter del tema caricato e in uso', async ({ page }) => {
  await page.goto(`${BASE}/#/album/all`)
  await settle(page)
  await page.evaluate(() => document.fonts.ready)
  expect(await page.evaluate(() => document.fonts.check('600 14px "Inter Byloth"'))).toBe(true)
  expect(await page.evaluate(() => getComputedStyle(document.body).fontFamily)).toContain('Inter Byloth')
})

test('variabili CSS presenti sia nel JSS sincrono sia nel foglio globale', async ({ page }) => {
  await page.goto(`${BASE}/#/album/all`)
  await settle(page)
  const res = await page.evaluate(() => {
    let jss = false
    for (const sh of document.styleSheets) {
      if (sh.ownerNode?.id === 'nd-player-style-override') continue
      try { for (const r of sh.cssRules) if (r.cssText.includes('--by-accent-400')) jss = true } catch (e) {}
    }
    return {
      jss,
      global: !!document.getElementById('nd-player-style-override')?.textContent.includes('--by-accent:'),
      value: getComputedStyle(document.documentElement).getPropertyValue('--by-accent-400').trim(),
    }
  })
  expect(res).toEqual({ jss: true, global: true, value: accents[CURRENT.accent][400] })
})

test('voce attiva della sidebar: fondo e testo d\'accento', async ({ page }, info) => {
  test.skip(info.project.name === 'mobile', 'sidebar a scomparsa su mobile')
  await page.goto(`${BASE}/#/album/all`)
  await settle(page)
  const active = page.locator('.MuiDrawer-paper a[aria-current="page"]').first()
  await expect(active).toBeVisible()
  const css = await active.evaluate((el) => ({ bg: getComputedStyle(el).backgroundColor, color: getComputedStyle(el).color }))
  expect(css.bg).toBe(await tokenAs(page, 'background-color', 'accent-soft'))
  expect(css.color).toBe(await tokenAs(page, 'color', 'accent-text'))
  // hover su una voce non attiva → velo neutro
  const other = page.locator('.MuiDrawer-paper a:not([aria-current="page"])').first()
  await other.hover()
  await expect.poll(() => other.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(await tokenAs(page, 'background-color', 'state-hover'))
})

test('bottone Riproduci: accento pieno, cerchio, etichetta accessibile', async ({ page, ids }) => {
  await page.goto(`${BASE}/#/album/${ids.album}/show`)
  await settle(page)
  const play = page.locator('button[aria-label="Riproduci"]').first()
  const css = await play.evaluate((el) => {
    const s = getComputedStyle(el)
    const r = el.getBoundingClientRect()
    return { bg: s.backgroundColor, radius: s.borderRadius, w: Math.round(r.width), h: Math.round(r.height) }
  })
  expect(css.bg).toBe(await tokenAs(page, 'background-color', 'accent'))
  expect(css.w).toBe(css.h)
  expect(css.w).toBeGreaterThanOrEqual(44)
})

test('focus da tastiera: anello visibile con il colore del token', async ({ page }, info) => {
  test.skip(info.project.name === 'mobile', 'tastiera fisica solo su desktop')
  await page.goto(`${BASE}/#/album/all`)
  await settle(page)
  const ring = await tokenAs(page, 'outline-color', 'focus-ring')
  const seen = []
  for (let i = 0; i < 14; i++) {
    await page.keyboard.press('Tab')
    const f = await page.evaluate(() => {
      const el = document.activeElement
      if (!el || el === document.body) return null
      const s = getComputedStyle(el)
      const r = el.getBoundingClientRect()
      return { tag: el.tagName, label: el.getAttribute('aria-label') || el.textContent.trim().slice(0, 24), style: s.outlineStyle, color: s.outlineColor, width: s.outlineWidth, visible: r.width > 0 && r.height > 0 }
    })
    if (!f || f.tag === 'INPUT') continue // i campi hanno il loro bordo di focus
    seen.push(f)
  }
  expect(seen.length).toBeGreaterThan(5)
  for (const f of seen) {
    expect.soft(f.visible, `${f.label}: elemento a fuoco invisibile`).toBe(true)
    expect.soft([f.style, f.color, f.width], `${f.label}: anello di focus`).toEqual(['solid', ring, '2px'])
  }
})

test.describe('movimento ridotto', () => {
  test('niente transizioni né animazioni', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto(`${BASE}/#/album/all`)
    await settle(page)
    const d = await page.evaluate(() => {
      const b = document.querySelector('.MuiButtonBase-root')
      const m = document.querySelector('#main-content > *')
      return { tr: getComputedStyle(b).transitionDuration, an: getComputedStyle(m).animationDuration }
    })
    for (const x of d.tr.split(',')) expect(parseFloat(x)).toBeLessThanOrEqual(0.001)
    expect(parseFloat(d.an)).toBeLessThanOrEqual(0.001)
  })
})
