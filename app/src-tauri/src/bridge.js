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
    },
  }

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

  const report = () => {
    const audio = getAudio()
    const item = audio?.currentSrc ? currentItem() : undefined
    if (!item?.name) {
      if (last !== 'null') invoke('player_state', { track: null })
      last = 'null'
      return
    }
    const song = item.song ?? {}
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
    }
    // mentre suona la posizione avanza da sola: si comunica solo se cambia qualcosa o dopo un salto
    const start = track.paused ? track.position : Date.now() / 1000 - track.position
    const signature = JSON.stringify({ ...track, position: 0 })
    if (signature === last && Math.abs(start - lastStart) < 1.5) return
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

  // gli eventi di <audio> non risalgono il DOM, ma si possono ascoltare in cattura
  for (const type of ['play', 'playing', 'pause', 'seeked', 'loadedmetadata', 'durationchange', 'ended', 'emptied']) {
    document.addEventListener(type, (e) => e.target === getAudio() && soon(), true)
  }
  // la coda e i metadati si aggiornano poco dopo gli eventi: un controllo al secondo li raccoglie
  setInterval(report, 1000)
})()
