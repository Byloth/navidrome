// Login una volta sola: salva token e preferenze in .auth/state.json (riusato da tutti i test).
import { chromium } from '@playwright/test'
import fs from 'node:fs'
import { newContext, login, serverConfig } from '../tools/lib.mjs'

export default async function globalSetup() {
  fs.mkdirSync('.auth', { recursive: true })
  const browser = await chromium.launch()
  const ctx = await newContext(browser, 'desktop', process.env.THEME || 'BylothTheme')
  const page = await ctx.newPage()
  await login(page)
  await ctx.storageState({ path: '.auth/state.json' })
  fs.writeFileSync('.auth/app-config.json', JSON.stringify(await serverConfig()))
  await browser.close()
}
