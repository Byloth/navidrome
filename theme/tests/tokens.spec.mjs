// Token: contrasti WCAG e "nessun valore magico" fuori da tokens.js.
import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'
import { modes, resolve, primitive } from '../src/byloth/tokens.js'
import { THEMES } from './fixtures.mjs'

const lum = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }
// i ruoli "mix" sono rgba: per il contrasto li componiamo sulla superficie
const over = (rgba, bg) => {
  const m = rgba.match(/rgba\((\d+), (\d+), (\d+), ([\d.]+)\)/)
  if (!m) return rgba
  const [r, g, b, a] = m.slice(1).map(Number)
  const [br, bgc, bb] = [1, 3, 5].map((i) => parseInt(bg.slice(i, i + 2), 16))
  const mix = (f, s) => Math.round(f * a + s * (1 - a)).toString(16).padStart(2, '0')
  return `#${mix(r, br)}${mix(g, bgc)}${mix(b, bb)}`
}

const SURFACES = ['bg', 'surface-1', 'surface-2', 'surface-3', 'surface-overlay']
// Tutti i temi della famiglia (modalità × accento × neutri)
for (const [key, t] of Object.entries(THEMES)) {
  test.describe(`contrasti · ${t.name}`, () => {
    const r = (role) => resolve(role, t)
    for (const bg of SURFACES) {
      test(`testo su ${bg}`, () => {
        for (const [role, min] of [['text', 7], ['text-secondary', 4.5], ['text-muted', 4.5], ['accent-text', 4.5]])
          expect(ratio(r(role), r(bg)), `${role} su ${bg}`).toBeGreaterThanOrEqual(min)
      })
      test(`componenti su ${bg} (≥ 3:1)`, () => {
        for (const role of ['accent', 'focus-ring', 'border-strong'])
          expect(ratio(r(role), r(bg)), `${role} su ${bg}`).toBeGreaterThanOrEqual(3)
      })
    }
    test('testo su accento, selezione, tooltip, snackbar', () => {
      expect(ratio(r('on-accent'), r('accent'))).toBeGreaterThanOrEqual(4.5)
      expect(ratio(r('on-accent'), r('accent-hover'))).toBeGreaterThanOrEqual(4.5)
      expect(ratio(r('accent-text'), over(r('accent-soft'), r('surface-2')))).toBeGreaterThanOrEqual(4.5)
      expect(ratio(r('text'), over(r('state-selected'), r('surface-2')))).toBeGreaterThanOrEqual(7)
      expect(ratio(r('tooltip-text'), r('tooltip-bg'))).toBeGreaterThanOrEqual(7)
      expect(ratio(r('snackbar-action'), r('tooltip-bg'))).toBeGreaterThanOrEqual(4.5)
    })
    test('vetro dei popup: testo secondario ≥ 4,5:1 anche sul fondo peggiore', () => {
      // sotto un popup può esserci una copertina di qualunque colore: bianco puro per i temi scuri, nero per i chiari
      const worst = t.mode === 'dark' ? '#FFFFFF' : '#000000'
      const glass = over(r('glass-overlay'), worst)
      expect(ratio(r('text-secondary'), glass)).toBeGreaterThanOrEqual(4.5)
      expect(ratio(r('text'), glass)).toBeGreaterThanOrEqual(7)
    })
  })
}

test('nessun colore o durata letterale fuori da tokens.js', () => {
  const dir = path.resolve('src/byloth')
  const files = []
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) =>
    e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.js') && files.push(path.join(d, e.name)))
  walk(dir)
  const bad = []
  for (const f of files) {
    if (f.endsWith('tokens.js')) continue
    fs.readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
      const code = line.replace(/\/\/.*$/, '').replace(/\/\*.*?\*\//g, '')
        .replace(/MATERIAL_ICON\('[^']*'\)/g, '') // tracciati SVG delle icone: "2s" lì non è una durata
      if (/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(|\b\d+m?s\b(?!\w)/.test(code)) bad.push(`${path.basename(f)}:${i + 1}: ${line.trim()}`)
    })
  }
  expect(bad).toEqual([])
})
