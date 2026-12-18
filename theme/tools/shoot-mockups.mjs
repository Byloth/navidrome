// Screenshot delle maquette (file://). node tools/shoot-mockups.mjs [outDir]
import { chromium } from '@playwright/test'
import fs from 'node:fs'
const out = process.argv[2] || 'shots/mockups'
fs.mkdirSync(out, { recursive: true })
const b = await chromium.launch()
for (const [f, vp] of [['album-grid', [1440, 900]], ['album-show', [1440, 900]], ['kit', [1440, 1100]], ['album-grid', [1280, 800]]]) {
  const p = await b.newPage({ viewport: { width: vp[0], height: vp[1] } })
  await p.goto(`file:///t/mockups/${f}.html`)
  await p.evaluate(() => document.fonts.ready)
  await p.waitForTimeout(300)
  await p.screenshot({ path: `${out}/${f}-${vp[0]}.png` })
  await p.close()
}
await b.close()
console.log(out)
