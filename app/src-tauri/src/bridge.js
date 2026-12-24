// Ponte tra la pagina di Navidrome e l'app: racconta cosa suona ed esegue i comandi che arrivano da Windows.
// Non richiede un Navidrome modificato: usa l'elemento <audio>, la Media Session e lo stato che la UI salva da sé.
(() => {
  if (window.top !== window || !/^https?:$/.test(location.protocol) || location.hostname === 'tauri.localhost') return

  const invoke = (cmd, args) => window.__TAURI_INTERNALS__.invoke(cmd, args).catch(() => {})
  const getAudio = () => document.querySelector('audio.music-player-audio')

  // I comandi del player (precedente, successivo…) sono quelli che la pagina stessa registra per il sistema operativo
  const handlers = {}
  if ('mediaSession' in navigator) {
    const original = MediaSession.prototype.setActionHandler
    MediaSession.prototype.setActionHandler = function (action, handler) {
      handlers[action] = handler
      return original.call(this, action, handler)
    }
  }

  window.__navidromeApp = {
    command(name, value) {
      const audio = getAudio()
      if (!audio) return
      const run = (action, details) => handlers[action]?.({ action, ...details })
      // "play" e "pause" della libreria sono entrambi un interruttore: conta lo stato vero
      if (name === 'toggle') run(audio.paused ? 'play' : 'pause')
      else if (name === 'play' && audio.paused) run('play')
      else if (name === 'pause' && !audio.paused) run('pause')
      else if (name === 'previous') run('previoustrack')
      else if (name === 'next') run('nexttrack')
      else if (name === 'seek') audio.currentTime = value
      else if (name === 'skip') audio.currentTime = Math.max(0, audio.currentTime + value)
      else if (name === 'love') toggleLove()
    },
  }

  // ── Preferiti del brano in corso (cuoricino nell'anteprima di Windows) ──
  // Con le API del server, come farebbe qualunque client: il server avvisa poi la pagina, che aggiorna il suo cuoricino.
  const love = { id: null, starred: null }
  // la UI vive in <base>/app/: le API stanno in <base>/api e <base>/rest (base vuota, salvo ND_BASEURL)
  const base = location.pathname.replace(/\/app(\/.*)?$/, '')
  // Senza cookie: il server riconosce la pagina da un cookie e non avvisa chi ha fatto la modifica. Così la richiesta
  // non sembra della pagina, e la pagina aggiorna il suo cuoricino.
  const plainFetch = window.fetch.bind(window)
  const api = (path) =>
    plainFetch(`${base}/${path}`, {
      credentials: 'omit',
      headers: { 'x-nd-authorization': `Bearer ${localStorage.getItem('token')}` },
    })
  const subsonic = (method, id) => {
    const q = new URLSearchParams({
      u: localStorage.getItem('username') ?? '',
      t: localStorage.getItem('subsonic-token') ?? '',
      s: localStorage.getItem('subsonic-salt') ?? '',
      v: '1.16.1',
      c: 'NavidromeApp',
      f: 'json',
      id,
    })
    return plainFetch(`${base}/rest/${method}?${q}`, { credentials: 'omit' })
  }
  const loadLove = async (id) => {
    try {
      const song = await (await api(`api/song/${encodeURIComponent(id)}`)).json()
      if (love.id === id) love.starred = !!song.starred
    } catch {
      if (love.id === id) love.starred = null
    }
    report(true)
  }
  const toggleLove = async () => {
    const { id, starred } = love
    if (!id || starred === null) return
    love.starred = !starred // subito, come il cuoricino della pagina
    report(true)
    try {
      const res = await (await subsonic(starred ? 'unstar' : 'star', id)).json()
      if (res['subsonic-response']?.status !== 'ok') throw new Error()
    } catch {
      if (love.id === id) love.starred = starred
      report(true)
    }
  }
  // Cuoricino della pagina: il server non avvisa chi ha fatto la modifica (la pagina, e quindi anche noi), perciò
  // si guardano le sue richieste di star/unstar.
  window.fetch = function (input, init) {
    const result = plainFetch(input, init)
    try {
      const url = new URL(typeof input === 'string' ? input : input.url, location.href)
      if (/\/rest\/(un)?star(\.view)?$/.test(url.pathname) && love.id && url.searchParams.getAll('id').includes(love.id)) {
        result.then(() => loadLove(love.id), () => {})
      }
    } catch {
      // indirizzo non leggibile: non ci riguarda
    }
    return result
  }
  // stelline messe o tolte altrove (telefono, un'altra pagina): il server lo dice a tutte le pagine aperte
  const listenLove = () => {
    const token = localStorage.getItem('token')
    if (!token || typeof EventSource === 'undefined') return setTimeout(listenLove, 5000)
    const events = new EventSource(`${base}/api/events?jwt=${token}`)
    events.addEventListener('refreshResource', (e) => {
      try {
        const data = JSON.parse(e.data)
        const ids = Object.values(data).flat()
        if (love.id && (ids.includes(love.id) || ids.includes('*'))) loadLove(love.id)
      } catch {
        // evento non leggibile
      }
    })
    events.onerror = () => {
      events.close()
      setTimeout(listenLove, 5000)
    }
  }
  listenLove()

  /**
   * Il brano in corso. La coda salvata da Navidrome ha album e ID MusicBrainz, che la Media Session non riporta; la
   * Media Session però è aggiornata subito, mentre la coda salvata può essere indietro di un secondo.
   */
  const currentItem = () => {
    const meta = navigator.mediaSession?.metadata
    let queue = []
    let index = 0
    try {
      ;({ queue = [], savedPlayIndex: index = 0 } = JSON.parse(localStorage.getItem('state')).player)
    } catch {
      // stato non ancora salvato
    }
    // sul primo brano la libreria del player lascia la Media Session vuota
    if (!meta?.title) return queue[index]
    const same = (item) => item?.name === meta.title && (item.singer || '') === meta.artist
    return same(queue[index]) ? queue[index] : (queue.find(same) ?? { name: meta.title, singer: meta.artist })
  }

  let last = ''
  let lastStart = 0
  let coverOf = ''

  const report = (force = false) => {
    const audio = getAudio()
    const item = audio?.currentSrc ? currentItem() : undefined
    if (!item?.name) {
      if (last !== 'null') invoke('player_state', { track: null })
      last = 'null'
      return
    }
    const song = item.song ?? {}
    const id = item.isRadio ? null : (item.trackId ?? null)
    if (id !== love.id) {
      love.id = id
      love.starred = null
      if (id) loadLove(id)
    }
    const duration = item.isRadio ? 0 : Number.isFinite(audio.duration) ? audio.duration : (item.duration ?? 0)
    const track = {
      key: item.trackId ?? `${item.name}\n${item.singer}`,
      title: item.name,
      artist: item.singer || '',
      album: song.album ?? '',
      duration,
      position: audio.currentTime,
      paused: audio.paused,
      mbzAlbumId: song.mbzAlbumId ?? null,
      mbzReleaseGroupId: song.mbzReleaseGroupId ?? null,
      starred: love.starred,
    }
    // mentre suona la posizione avanza da sola: si comunica solo se cambia qualcosa o dopo un salto
    const start = track.paused ? track.position : Date.now() / 1000 - track.position
    const signature = JSON.stringify({ ...track, position: 0 })
    if (!force && signature === last && Math.abs(start - lastStart) < 1.5) return
    last = signature
    lastStart = start
    invoke('player_state', { track })
    const cover = item.cover ?? navigator.mediaSession?.metadata?.artwork?.[0]?.src
    if (cover && coverOf !== track.key) {
      coverOf = track.key
      sendCover(track.key, cover)
    }
  }

  const sendCover = async (key, src) => {
    try {
      const bitmap = await createImageBitmap(await (await fetch(src)).blob())
      const canvas = document.createElement('canvas')
      canvas.width = bitmap.width
      canvas.height = bitmap.height
      canvas.getContext('2d').drawImage(bitmap, 0, 0)
      const data = canvas.toDataURL('image/jpeg', 0.9).split(',')[1]
      if (coverOf === key) invoke('player_cover', { key, data })
    } catch {
      coverOf = '' // si riprova al prossimo evento
    }
  }

  let timer = 0
  const soon = () => {
    clearTimeout(timer)
    timer = setTimeout(report, 120)
  }
  // WebKitGTK (Linux): dopo un salto, riprendendo dalla pausa il brano riparte da zero. Si rimette dov'era.
  if (navigator.userAgent.includes('Linux')) {
    let resume = null
    const on = (type, handler) =>
      document.addEventListener(type, (e) => e.target === getAudio() && handler(e.target), true)
    on('pause', (audio) => (resume = { src: audio.currentSrc, time: audio.currentTime }))
    on('seeking', (audio) => audio.paused && resume && (resume.time = audio.currentTime)) // salto durante la pausa
    on('timeupdate', (audio) => {
      if (!resume || audio.paused) return
      const { src, time } = resume
      resume = null
      if (audio.currentSrc === src && audio.currentTime < time - 0.5) audio.currentTime = time
    })
  }

  // WebKitGTK (Linux) non usa i tasti laterali del mouse per andare avanti e indietro: li gestiamo noi.
  // Su Windows lo fa già il motore web.
  if (navigator.userAgent.includes('Linux')) {
    document.addEventListener('mouseup', (e) => {
      if (e.button !== 3 && e.button !== 4) return
      e.preventDefault()
      history.go(e.button === 3 ? -1 : 1)
    })
  }

  // ── Barra del titolo dell'app: si può andare indietro o avanti? Di che colore è la barra in alto della pagina? ──
  // Con la Navigation API (motore di Windows) lo dice il browser; altrimenti (WebKitGTK) si contano i passi.
  const nav = window.navigation?.canGoBack !== undefined ? window.navigation : null
  const steps = (() => {
    if (nav) return null
    const KEY = '__navidromeAppSteps'
    let max = Number(sessionStorage.getItem(KEY) || 0)
    const index = () => history.state?.__appStep ?? 0
    const mark = (n) => ({ ...(history.state ?? {}), __appStep: n })
    const push = history.pushState
    history.pushState = function (state, ...rest) {
      const n = index() + 1
      max = n
      sessionStorage.setItem(KEY, String(max))
      const result = push.call(this, { ...(state ?? {}), __appStep: n }, ...rest)
      current = n
      return result
    }
    const replace = history.replaceState
    history.replaceState = function (state, ...rest) {
      return replace.call(this, { ...(state ?? {}), __appStep: index() }, ...rest)
    }
    if (history.state?.__appStep === undefined) replace.call(history, mark(0), '')
    // un cambio della sola àncora (location.hash = …) crea un passo nuovo senza pushState: arriva senza numero
    let current = index()
    const seen = () => {
      if (history.state?.__appStep === undefined) {
        max = current + 1
        sessionStorage.setItem(KEY, String(max))
        replace.call(history, mark(max), '')
      }
      current = index()
    }
    window.addEventListener('popstate', seen)
    window.addEventListener('hashchange', seen)
    return {
      back: () => (seen(), index() > 0),
      forward: () => index() < max,
    }
  })()
  const canGo = () =>
    nav ? { back: nav.canGoBack, forward: nav.canGoForward } : { back: steps.back(), forward: steps.forward() }

  // colori: quelli calcolati, resi opachi sopra lo sfondo della pagina (la barra di Byloth è di vetro)
  const parseColor = (c) => {
    const n = c.match(/[\d.]+/g)?.map(Number) ?? []
    if (c.startsWith('color(srgb')) return [n[0] * 255, n[1] * 255, n[2] * 255, n[3] ?? 1]
    if (c.startsWith('rgb')) return [n[0], n[1], n[2], n[3] ?? 1]
    return null
  }
  const over = (top, base) => {
    const a = parseColor(top)
    const b = parseColor(base) ?? [11, 16, 24, 1]
    if (!a) return null
    const mix = a.slice(0, 3).map((v, i) => Math.round(v * a[3] + b[i] * (1 - a[3])))
    return mix
  }
  const css = (rgb) => `rgb(${rgb.join(' ')})`
  const pageColors = () => {
    const header = document.querySelector('header.MuiAppBar-root')
    if (!header) return null
    const root = getComputedStyle(document.documentElement)
    const body = getComputedStyle(document.body).backgroundColor
    const bar = over(getComputedStyle(header).backgroundColor, body)
    const text = parseColor(getComputedStyle(header).color)
    if (!bar || !text) return null
    const token = (name) => root.getPropertyValue(name).trim()
    const light = (0.2126 * bar[0] + 0.7152 * bar[1] + 0.0722 * bar[2]) / 255 > 0.5
    return {
      bar: css(bar),
      text: css(text.slice(0, 3)),
      'text-secondary': token('--by-text-secondary') || css(text.slice(0, 3)),
      'text-muted': token('--by-text-muted') || `rgb(${text.slice(0, 3).join(' ')} / 0.7)`,
      accent: token('--by-accent') || css(text.slice(0, 3)),
      'on-accent': token('--by-on-accent') || css(bar),
      scheme: light ? 'light' : 'dark',
    }
  }
  let lastPage = ''
  const reportPage = () => {
    addNoBounce()
    const page = { ...canGo(), colors: pageColors() }
    const signature = JSON.stringify(page)
    if (signature === lastPage) return
    lastPage = signature
    invoke('page_state', { page })
  }
  nav?.addEventListener('currententrychange', () => setTimeout(reportPage, 0))
  window.addEventListener('popstate', () => setTimeout(reportPage, 0))
  window.addEventListener('hashchange', () => setTimeout(reportPage, 0))

  // ── Gesto a due dita sul touchpad: verso destra Indietro, verso sinistra Avanti ──
  // Si guarda solo lo scorrimento orizzontale, e solo se sotto il puntatore non c'è qualcosa che scorre di lato.
  // Stesse soglie di Chrome, perché il gesto si senta uguale nel browser e nell'app
  // (chromium content/browser/renderer_host/overscroll_configuration.cc e overscroll_controller.cc):
  // la freccia compare dopo 60 px di scorrimento; si cambia pagina oltre il 30% del lato più lungo dello schermo.
  const START = 60
  const complete = () => 0.3 * Math.max(screen.width, screen.height)
  const progress = () => Math.max(0, swipe.sum - START) / Math.max(1, complete() - START)
  // arrivati in fondo si cambia pagina al rilascio; se il touchpad continua a mandare eventi (inerzia), poco dopo
  const READY_HOLD = 300
  const swipe = { dir: 0, sum: 0, timer: 0, ready: 0, cooldown: 0, host: null, dot: null }
  const indicator = () => {
    if (swipe.host?.isConnected) return swipe
    const host = document.createElement('div')
    host.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2147483647'
    const shadow = host.attachShadow({ mode: 'closed' })
    shadow.innerHTML = `<style>
      .dot{position:absolute;top:50%;width:44px;height:44px;margin-top:-22px;border-radius:50%;display:grid;place-items:center;
        background:var(--by-glass-overlay,rgb(30 41 61 / .88));color:var(--by-text-secondary,#aeb8cc);
        backdrop-filter:blur(20px) saturate(1.4);-webkit-backdrop-filter:blur(20px) saturate(1.4);
        box-shadow:0 4px 8px rgb(0 0 0 / .3),0 16px 40px rgb(0 0 0 / .4),inset 0 0 0 1px rgb(238 242 248 / .1);
        opacity:0;transition:background-color 140ms cubic-bezier(.2,0,0,1),color 140ms cubic-bezier(.2,0,0,1)}
      .dot.ready{background:var(--by-accent,#5aa9ff);color:var(--by-on-accent,#041224)}
      .dot.out{transition:transform 200ms cubic-bezier(.2,0,0,1),opacity 200ms cubic-bezier(.2,0,0,1),background-color 140ms,color 140ms}
      svg{width:22px;height:22px;fill:currentColor}
    </style><div class="dot"><svg viewBox="0 0 24 24"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg></div>`
    document.documentElement.append(host)
    swipe.host = host
    swipe.dot = shadow.querySelector('.dot')
    return swipe
  }
  const draw = (p, out = false) => {
    const { dot } = indicator()
    const back = swipe.dir < 0
    const x = -52 + Math.min(p, 1) * 76 // entra dal bordo e si ferma lì
    dot.classList.toggle('out', out)
    dot.classList.toggle('ready', p >= 1)
    dot.style.left = back ? '0' : 'auto'
    dot.style.right = back ? 'auto' : '0'
    const scale = p >= 1 ? 1.06 : 0.8 + 0.2 * Math.min(p, 1)
    // la freccia ruota fino a puntare nella direzione in cui si andrà
    const turn = (back ? -90 : 90) * (1 - Math.min(p, 1)) + (back ? 0 : 180)
    dot.style.transform = `translateX(${back ? x : -x}px) scale(${scale})`
    dot.style.opacity = String(Math.min(1, p * 4))
    dot.firstElementChild.style.transform = `rotate(${turn}deg)`
  }
  const scrollsSideways = (el, dx) => {
    for (; el && el !== document.documentElement; el = el.parentElement) {
      if (el.scrollWidth <= el.clientWidth + 1) continue
      const ox = getComputedStyle(el).overflowX
      if (ox !== 'auto' && ox !== 'scroll') continue
      if (dx < 0 ? el.scrollLeft > 0 : el.scrollLeft + el.clientWidth < el.scrollWidth - 1) return true
    }
    return false
  }
  const finish = () => {
    const p = progress()
    clearTimeout(swipe.timer)
    clearTimeout(swipe.ready)
    swipe.ready = 0
    const dir = swipe.dir
    swipe.dir = 0
    swipe.sum = 0
    if (p >= 1) {
      swipe.cooldown = Date.now() + 500 // l'inerzia del touchpad non deve far partire un secondo gesto
      history.go(dir < 0 ? -1 : 1)
    }
    if (swipe.dot) {
      swipe.dot.classList.add('out')
      swipe.dot.style.opacity = '0'
    }
  }
  // Niente effetto elastico, né in orizzontale né in verticale (decisione utente 2026-12-23). Su Windows lo spegne
  // l'opzione del motore web (main.rs); questa regola copre la pagina negli altri motori. Solo html e body: su ogni
  // elemento fermerebbe lo scorrimento dove il puntatore è sopra un riquadro che taglia il contenuto (le copertine).
  const noBounce = document.createElement('style')
  noBounce.textContent = 'html, body { overscroll-behavior: none !important; }'
  // lo script parte prima che la pagina esista: la regola si aggiunge appena c'è dove metterla
  const addNoBounce = () => {
    const target = document.head ?? document.documentElement
    if (target && !noBounce.isConnected) target.append(noBounce)
  }
  addNoBounce()
  document.addEventListener('DOMContentLoaded', addNoBounce)

  // Un gesto è una raffica di eventi "wheel". Il motore web (Chromium) lascia bloccare lo scorrimento solo dal primo
  // evento della raffica: se quello passa, la pagina scorre (con l'effetto elastico ai bordi) fino alla fine del gesto.
  // Perciò si decide subito, al primo evento: se si può andare in quella direzione il gesto è nostro e la pagina resta
  // ferma; se no (niente pagina prima o dopo, o sotto il puntatore c'è qualcosa che scorre di lato) resta della pagina.
  let burst = { mine: false, last: 0, size: 0 }
  const onWheel = (e) => {
    if (e.ctrlKey || e.deltaMode !== 0) return
    const now = e.timeStamp
    const size = Math.hypot(e.deltaX, e.deltaY)
    // Dopo un gesto il touchpad continua a mandare eventi per inerzia, sempre più piccoli: se le dita ripartono prima che
    // si esaurisca, non c'è nessuna pausa e il nuovo gesto sembrerebbe la coda del vecchio. Lo riconosce il salto: un
    // evento molto più grande del precedente, a gesto concluso, è un gesto nuovo.
    const restart = !swipe.dir && Date.now() >= swipe.cooldown && burst.size < 3 && size > burst.size * 2 + 2
    const fresh = now - burst.last > 200 || restart
    burst.last = now
    burst.size = size
    if (fresh) {
      burst.mine = false
      const dx = e.deltaX
      if (Date.now() < swipe.cooldown || dx === 0 || Math.abs(dx) <= Math.abs(e.deltaY)) return
      const dir = dx < 0 ? -1 : 1 // dita verso destra → contenuto a sinistra → Indietro
      const go = canGo()
      if (dir < 0 ? !go.back : !go.forward) return
      if (scrollsSideways(e.target, dx)) return
      burst.mine = true
      swipe.dir = dir
      swipe.sum = 0
    }
    if (!burst.mine) return
    e.preventDefault()
    if (!swipe.dir) return // gesto già concluso (navigazione fatta): il resto dell'inerzia si ignora
    swipe.sum = Math.max(0, swipe.sum + e.deltaX * swipe.dir)
    const p = progress()
    draw(p)
    clearTimeout(swipe.timer)
    swipe.timer = setTimeout(finish, 200) // rilascio: la pausa che separa due raffiche
    if (p >= 1 && !swipe.ready) swipe.ready = setTimeout(() => progress() >= 1 && finish(), READY_HOLD)
    if (p < 1 && swipe.ready) {
      clearTimeout(swipe.ready) // tornati indietro con le dita: si annulla
      swipe.ready = 0
    }
  }
  window.addEventListener('wheel', onWheel, { passive: false })

  // gli eventi di <audio> non risalgono il DOM, ma si possono ascoltare in cattura
  for (const type of ['play', 'playing', 'pause', 'seeked', 'loadedmetadata', 'durationchange', 'ended', 'emptied']) {
    document.addEventListener(type, (e) => e.target === getAudio() && soon(), true)
  }
  // la coda e i metadati si aggiornano poco dopo gli eventi: un controllo al secondo li raccoglie
  setInterval(() => {
    report()
    reportPage()
  }, 1000)
})()
