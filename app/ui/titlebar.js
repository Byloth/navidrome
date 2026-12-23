// Barra del titolo: pulsanti della finestra, Indietro/Avanti, menu dell'app e brano in corso.
const { invoke } = window.__TAURI_INTERNALS__
const { getCurrentWindow } = window.__TAURI__.window
const { listen } = window.__TAURI__.event
const win = getCurrentWindow()
const $ = (id) => document.getElementById(id)

$('min').addEventListener('click', () => win.minimize())
$('max').addEventListener('click', () => win.toggleMaximize())
$('close').addEventListener('click', () => win.close())
$('back').addEventListener('click', () => invoke('titlebar_action', { action: 'back' }))
$('forward').addEventListener('click', () => invoke('titlebar_action', { action: 'forward' }))

// Menu dell'app: quello del sistema, aperto sotto l'icona (un menu disegnato qui verrebbe tagliato dall'altezza della barra)
const appButton = $('app')
appButton.addEventListener('click', async () => {
  const r = appButton.getBoundingClientRect()
  appButton.setAttribute('aria-expanded', 'true')
  try {
    await invoke('titlebar_menu', { x: r.left, y: r.bottom + 4 })
  } finally {
    appButton.setAttribute('aria-expanded', 'false')
  }
})

const syncMaximized = async () => document.body.classList.toggle('maximized', await win.isMaximized())
win.onResized(syncMaximized)
syncMaximized()
win.onFocusChanged(({ payload: focused }) => document.body.classList.toggle('blurred', !focused))

// colori della barra in alto della pagina: solo valori che il CSS riconosce come colori
const COLORS = ['bar', 'text', 'text-secondary', 'text-muted', 'accent', 'on-accent']
const applyPage = (page) => {
  if (!page) return
  $('back').disabled = !page.back
  $('forward').disabled = !page.forward
  for (const name of COLORS) {
    const value = page.colors?.[name]
    if (value && CSS.supports('color', value)) document.documentElement.style.setProperty(`--${name}`, value)
  }
  const bar = page.colors?.bar
  if (bar) document.documentElement.style.colorScheme = page.colors.scheme === 'light' ? 'light' : 'dark'
}

const applyTrack = (track) => {
  const np = $('np')
  np.hidden = !track
  if (!track) return
  $('np-title').textContent = track.title
  $('np-artist').textContent = track.artist
  np.classList.toggle('paused', track.paused)
  np.title = `${track.title} · ${track.artist}${track.paused ? ' (in pausa)' : ''}`
}

listen('page', (e) => applyPage(e.payload))
listen('now-playing', (e) => applyTrack(e.payload))
invoke('titlebar_ready').then(([page, track]) => {
  applyPage(page)
  applyTrack(track)
})
