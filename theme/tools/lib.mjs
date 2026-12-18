// Utility condivise da shoot.mjs e dai test E2E.
export const BASE = process.env.ND_URL || 'http://localhost:5533'
export const USER = process.env.ND_USER || 'admin'
export const PASS = process.env.ND_PASS || 'admin'

export const VIEWPORTS = {
  desktop: { width: 1440, height: 900 },
  laptop: { width: 1280, height: 800 },
  tablet: { width: 900, height: 1100 },
  mobile: { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
}

/**
 * Il dev server Vite non riceve la configurazione dal server (in produzione la scrive il Go in index.html).
 * La leggiamo dal Navidrome locale (porta 4533) e la iniettiamo prima del caricamento della pagina,
 * insieme al tema scelto: così il dev server si comporta come la produzione.
 */
export async function serverConfig() {
  const html = await (await fetch(process.env.ND_PROD_URL || 'http://localhost:4533/app/')).text()
  const m = html.match(/__APP_CONFIG__ = (".*?")\n/s) || html.match(/__APP_CONFIG__ = (".*")/)
  return JSON.parse(m[1]) // stringa JSON, come la vuole config.js
}

export async function newContext(browser, vpName, theme, extra = {}) {
  const vp = VIEWPORTS[vpName]
  const ctx = await browser.newContext({ viewport: vp, ...vp, locale: 'it-IT', ...extra })
  const appConfig = await serverConfig()
  await ctx.addInitScript(
    ([cfg, th]) => {
      window.__APP_CONFIG__ = cfg
      if (th) {
        const s = JSON.parse(localStorage.getItem('state') || '{}')
        if (s.theme !== th) localStorage.setItem('state', JSON.stringify({ ...s, theme: th }))
      }
    },
    [appConfig, theme],
  )
  return ctx
}

/** Login dalla pagina di login reale. */
export async function login(page) {
  await page.goto(`${BASE}/#/login`)
  await page.locator('input[name="username"]').fill(USER)
  await page.locator('input[name="password"]').fill(PASS)
  await page.locator('button[type="submit"]').click()
  await page.waitForFunction(() => !!localStorage.getItem('token'), null, { timeout: 20000 })
  // App.jsx scarica la lingua di default (config.defaultLanguage) solo all'avvio e solo se autenticati:
  // dopo il primo login serve un ricaricamento, come succede all'utente reale alla visita successiva.
  await page.waitForTimeout(500)
  await page.reload()
  await page.waitForFunction(() => !!localStorage.getItem('locale'), null, { timeout: 10000 }).catch(() => {})
  await page.reload()
  await settle(page)
}

/** Imposta il tema (chiave di themes/index.js, es. 'TokyoNightTheme') e ricarica. */
export async function setTheme(page, key) {
  await page.evaluate((k) => {
    const s = JSON.parse(localStorage.getItem('state') || '{}')
    s.theme = k
    localStorage.setItem('state', JSON.stringify(s))
  }, key)
  await page.reload()
  await settle(page)
}

/** Chiamata all'API REST interna di Navidrome con il token della sessione. */
export async function api(page, path) {
  return page.evaluate(async (p) => {
    const r = await fetch(p, {
      headers: { 'x-nd-authorization': `Bearer ${localStorage.getItem('token')}` },
    })
    return r.json()
  }, path)
}

/** Attende che la pagina sia "ferma": rete quieta, immagini caricate, animazioni finite. */
export async function settle(page, ms = 600) {
  // niente 'networkidle': lo stream SSE /api/events resta sempre aperto
  await page.waitForLoadState('load').catch(() => {})
  await page
    .waitForFunction(() => !document.querySelector('.MuiLinearProgress-root, [role="progressbar"]'), null, { timeout: 8000 })
    .catch(() => {})
  await page
    .waitForFunction(() => [...document.images].every((i) => i.complete), null, { timeout: 8000 })
    .catch(() => {})
  await page.waitForTimeout(ms)
}
