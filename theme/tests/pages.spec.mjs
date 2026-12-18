// Ogni pagina: si carica senza errori, nessuno sforamento orizzontale, contenuto visibile, contrasti OK (axe).
import AxeBuilder from '@axe-core/playwright'
import fs from 'node:fs'
import { test, expect, BASE, settle, ROUTES } from './fixtures.mjs'

// Regole axe la cui violazione dipende dal TEMA (colori, focus). Le altre (etichette ARIA, struttura)
// dipendono dal JSX di Navidrome: vengono registrate in test-results/axe-navidrome.json, non bloccano.
const THEME_RULES = ['color-contrast', 'target-size', 'link-in-text-block', 'focus-order-semantics', 'scrollable-region-focusable']

test.describe('pagine', () => {
  test('tutte le route', async ({ page, ids }, info) => {
    const report = {}
    for (const [name, url] of ROUTES(ids)) {
      await test.step(name, async () => {
        await page.goto(BASE + url)
        await settle(page, 400)
        await expect(page.locator('#main-content')).toBeVisible()
        const { sw, cw } = await page.evaluate(() => ({
          sw: document.documentElement.scrollWidth,
          cw: document.documentElement.clientWidth,
        }))
        expect.soft(sw, `${name}: sforamento orizzontale`).toBeLessThanOrEqual(cw)
        const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
        const serious = axe.violations.filter((v) => ['serious', 'critical'].includes(v.impact))
        const mine = serious.filter((v) => THEME_RULES.includes(v.id))
        report[name] = serious.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, theme: THEME_RULES.includes(v.id),
          sample: v.nodes.slice(0, 3).map((n) => ({ target: n.target.join(' '), summary: n.failureSummary?.split('\n').slice(0, 3).join(' ') })) }))
        expect.soft(mine.map((v) => `${v.id} ×${v.nodes.length}: ${v.nodes[0]?.target}`), `${name}: violazioni axe imputabili al tema`).toEqual([])
      })
    }
    expect(page.errors, 'errori JavaScript in pagina').toEqual([])
    fs.mkdirSync('test-results', { recursive: true })
    fs.writeFileSync(`test-results/axe-${info.project.name}.json`, JSON.stringify(report, null, 2))
  })
})
