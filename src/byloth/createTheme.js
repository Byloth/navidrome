/**
 * createBylothTheme({ mode, accent, neutral, name }) → oggetto tema per Navidrome.
 *   mode: 'dark' | 'light' · accent: 'blue' | 'green' · neutral: 'ink' (bluastro) | 'moss' (grigio-verde)
 *
 * Il tema è "dati + CSS": nessun JavaScript viene eseguito oltre alla costruzione di questo oggetto.
 * Per un nuovo tema basta un file da una riga, es.:
 *   export default createBylothTheme({ mode: 'dark', accent: 'blue', name: 'Byloth' })
 */
import { cssVariables, resolve, font, motion, radius } from './tokens'
import { createStylesheet } from './stylesheet'
import base from './overrides/base'
import layout from './overrides/layout'
import lists from './overrides/lists'
import overlays from './overrides/overlays'
import music from './overrides/music'
import player from './overrides/player'

const ms = (d) => parseInt(d, 10)

/** Le stesse variabili del foglio globale, come oggetto JSS (per l'iniezione sincrona). */
const cssVarsAsJss = (opts) =>
  Object.fromEntries(
    [...cssVariables(opts).matchAll(/^\s*(--by-[^:]+):\s*(.+);$/gm)].map((m) => [m[1], m[2]]),
  )

/** Unione profonda di più mappe di override (stesso componente definito in più file). */
const mergeOverrides = (...parts) => {
  const out = {}
  for (const part of parts) {
    for (const [component, rules] of Object.entries(part)) {
      out[component] = { ...(out[component] || {}), ...rules }
    }
  }
  return out
}

export function createBylothTheme({ mode = 'dark', accent = 'blue', neutral = 'ink', name = 'Byloth - Dark' } = {}) {
  const opts = { mode, accent, neutral }
  const r = (role) => resolve(role, opts)

  const ctx = { cssVarsJss: cssVarsAsJss(opts) }

  return {
    themeName: name,
    byloth: true, // la patch a Navidrome attiva il player mobile Byloth solo con questi temi (audioplayer/Player.jsx)
    palette: {
      type: mode,
      // MUI fa calcoli sui colori (contrasti, alpha): qui servono valori reali, dagli stessi token.
      primary: { light: r('accent-hover'), main: r('accent'), dark: r('accent-active'), contrastText: r('on-accent') },
      secondary: { light: r('accent-hover'), main: r('accent'), dark: r('accent-active'), contrastText: r('on-accent') },
      error: { main: r('danger') },
      warning: { main: r('warning') },
      success: { main: r('success') },
      info: { main: r('info') },
      background: { default: r('bg'), paper: r('surface-2') },
      text: {
        primary: r('text'),
        secondary: r('text-secondary'),
        disabled: r('text-disabled'),
        hint: r('text-muted'),
      },
      divider: r('border-subtle'),
      action: {
        active: r('text-secondary'),
        hover: r('state-hover'),
        hoverOpacity: 0.06,
        selected: r('state-selected'),
        selectedOpacity: 0.14,
        disabled: r('text-disabled'),
        disabledBackground: r('state-hover'),
        focus: r('state-active'),
      },
    },
    shape: { borderRadius: radius.md },
    typography: {
      fontFamily: font.family,
      fontSize: font.size.md,
      htmlFontSize: 16,
      fontWeightLight: font.weight.regular,
      fontWeightRegular: font.weight.regular,
      fontWeightMedium: font.weight.medium,
      fontWeightBold: font.weight.bold,
      h1: { fontWeight: font.weight.bold, letterSpacing: font.tracking.tight },
      h2: { fontWeight: font.weight.bold, letterSpacing: font.tracking.tight },
      h3: { fontWeight: font.weight.bold, letterSpacing: font.tracking.tight },
      h4: { fontWeight: font.weight.bold, letterSpacing: font.tracking.tight },
      h5: { fontWeight: font.weight.bold, letterSpacing: font.tracking.tight },
      h6: { fontSize: font.size.xl, fontWeight: font.weight.semibold, letterSpacing: font.tracking.snug },
      subtitle1: { fontWeight: font.weight.medium },
      subtitle2: { fontWeight: font.weight.semibold },
      body1: { fontSize: font.size.md, lineHeight: font.leading.normal },
      body2: { fontSize: font.size.md, lineHeight: font.leading.normal },
      button: { textTransform: 'none', fontWeight: font.weight.medium, letterSpacing: 0 },
      caption: { fontSize: font.size.xs },
      overline: { fontSize: font.size['2xs'], fontWeight: font.weight.semibold, letterSpacing: font.tracking.wide },
    },
    // Durate ed easing dei componenti MUI (Grow di menu/popover, Fade dei dialog, Collapse…)
    transitions: {
      easing: {
        easeInOut: motion.ease.standard,
        easeOut: motion.ease.enter,
        easeIn: motion.ease.exit,
        sharp: motion.ease.standard,
      },
      duration: {
        shortest: ms(motion.dur.instant),
        shorter: ms(motion.dur.fast),
        short: ms(motion.dur.base),
        standard: ms(motion.dur.base),
        complex: ms(motion.dur.slow),
        enteringScreen: ms(motion.dur.base),
        leavingScreen: ms(motion.dur.fast),
      },
      // Collapse "auto" (gruppi della sidebar): MUI calcola la durata dall'altezza, così un gruppo con una voce
      // (Playlist) si apriva di scatto e uno lungo (Album) lentamente. Durata unica per tutti.
      getAutoHeightDuration: () => ms(motion.dur.slow),
    },
    sidebar: { width: 240, closedWidth: 55 }, // = larghezze fisse di layout/Menu.jsx
    props: {
      MuiButtonBase: { disableRipple: false },
      MuiTooltip: { enterDelay: 400, enterNextDelay: 150 },
      // Menu e popover: durata "auto" di MUI, che con getAutoHeightDuration (sopra) è costante.
      // NON impostare transitionDuration fisso qui: cambiando tema mentre il menu del select si chiude, il Grow
      // passava da "auto" a un numero a metà uscita e non finiva mai → popover invisibile che blocca i clic.
      MuiMenu: { elevation: 8 },
    },
    overrides: mergeOverrides(base(ctx), layout(ctx), lists(ctx), overlays(ctx), music(ctx), player(ctx)),
    player: {
      // sempre le classi "dark" del pacchetto: sono quelle già sovrascritte dal tema; i colori li danno i token
      // (le regole .light-theme del pacchetto sono più specifiche e scavalcherebbero le nostre)
      theme: 'dark',
      stylesheet: createStylesheet(opts),
    },
  }
}
