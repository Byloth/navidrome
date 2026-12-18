/**
 * Byloth — design token.
 *
 * UNICA fonte di verità del tema: è l'unico file in cui compaiono valori letterali (colori, misure, durate).
 * Tutto il resto usa le variabili CSS generate da qui, tramite l'helper `v('nome')` → `var(--by-nome)`.
 *
 * Tre livelli:
 *   1. primitivi   — scale di colore grezze (ink = neutri bluastri, accenti, stati);
 *   2. semantici   — ruoli (sfondo, superficie, testo, accento, bordo, focus…) che puntano ai primitivi;
 *   3. scale       — spaziature, raggi, tipografia, ombre, movimento, z-index.
 *
 * Nuovo accento → aggiungere una scala in `accents`. Tema chiaro → aggiungere `light` in `modes`.
 */

/* ───────────────────────── 1. Primitivi ───────────────────────── */

/** Scale neutre (950 = più scuro, 0 = bianco). Stessa luminanza tono per tono: cambiano solo la tinta, i contrasti
 *  verificati valgono per tutte. Nel CSS la scala scelta si chiama sempre --by-ink-*. */
export const neutrals = {
  // bluastro (Byloth)
  ink: {
    950: '#070A10', 900: '#0B1018', 850: '#0F1520', 800: '#131A27', 750: '#182132', 700: '#1E293D',
    650: '#243049', 600: '#2A3650', 500: '#3B4964', 400: '#64728F', 300: '#8592AD', 200: '#AEB8CC',
    100: '#D6DCE8', 50: '#EEF2F8', 25: '#F6F8FB', 0: '#FFFFFF',
  },
  // grigio-verde (Frangag): stessa luminanza di ink, tinta verde muschio
  moss: {
    950: '#060C09', 900: '#0A120E', 850: '#0D1812', 800: '#111C17', 750: '#15241D', 700: '#1A2C23',
    650: '#1F352A', 600: '#243B2F', 500: '#354F42', 400: '#5C786A', 300: '#769988', 200: '#A3BEB0',
    100: '#CFDFD7', 50: '#EAF4EF', 25: '#F4F9F7', 0: '#FFFFFF',
  },
}
export const ink = neutrals.ink // compatibilità

/** Scale d'accento (50 = più chiaro). La 400 è il "colore del marchio" in modalità scura. */
export const accents = {
  blue: {
    50: '#EAF4FF',
    100: '#D3E8FF',
    200: '#B5D8FF',
    300: '#8CC4FF',
    400: '#5AA9FF',
    500: '#3B8EF0',
    600: '#2672D6',
    700: '#1D5AAE',
    800: '#173F7A',
    900: '#0F284D',
    on: '#041224', // testo/icone sopra l'accento pieno in modalità scura (7,7:1 sul 400)
  },
  green: {
    50: '#E7FAF0',
    100: '#C9F3DD',
    200: '#9DE9C2',
    300: '#68DCA2',
    400: '#34C985',
    500: '#1FAE6D',
    600: '#137F4F', // pieno nei temi chiari: bianco sopra ≥ 4,5:1
    700: '#0F6A41',
    800: '#0C5133',
    900: '#083A24',
    on: '#03140C',
  },
}

export const status = {
  success: '#3DD68C',
  warning: '#F5B94A',
  danger: '#FF6B7A',
  info: '#5AA9FF',
}

/* ───────────────────────── 2. Semantici ───────────────────────── */

/**
 * Ruoli per modalità. I valori sono riferimenti `ink.NNN` / `accent.NNN` / `status.x` oppure
 * mix con alpha (`mix(ref, percentuale)`), risolti sia in CSS (`color-mix`) sia in hex per MUI.
 */
const mix = (ref, pct) => ({ mix: ref, pct })

export const modes = {
  dark: {
    // superfici, dal fondo verso l'alto
    'bg': 'ink.900', // canvas dell'app
    'bg-sunken': 'ink.950', // pozzetti (input, slider vuoto)
    'surface-1': 'ink.850', // barre (app bar, sidebar, player)
    'surface-2': 'ink.800', // card, pannelli, tabelle
    'surface-3': 'ink.750', // hover di card/righe
    'surface-overlay': 'ink.700', // menu, popover, dialog, tooltip
    'surface-raised': 'ink.650', // elementi in rilievo dentro un overlay

    // testo e icone
    'text': 'ink.50',
    'text-secondary': 'ink.200',
    'text-muted': 'ink.300',
    'text-disabled': 'ink.500',

    // bordi e separatori
    'border-subtle': mix('ink.50', 6), // hairline tra superfici
    'border': mix('ink.50', 10),
    'border-strong': 'ink.400', // contorni di controlli (≥ 3:1, WCAG 1.4.11)

    // accento
    'accent': 'accent.400',
    'accent-hover': 'accent.300',
    'accent-active': 'accent.500',
    'accent-text': 'accent.300', // link e testo d'accento (≥ 7:1 su tutte le superfici)
    'on-accent': 'accent.on',
    'accent-soft': mix('accent.400', 14), // fondo di elementi selezionati
    'accent-soft-hover': mix('accent.400', 20),
    'accent-glow': mix('accent.400', 35),

    // stati d'interazione su elementi neutri (velo sopra la superficie)
    'state-hover': mix('ink.50', 6),
    'state-active': mix('ink.50', 10),
    'state-selected': mix('accent.400', 14),

    'focus-ring': 'accent.300',
    'scrim': mix('ink.950', 72), // velo dietro dialog/drawer
    'glass': mix('ink.850', 78), // barre traslucide con blur
    // popup di vetro: 88% è il minimo per tenere il testo secondario ≥ 4,5:1 anche sopra una copertina bianca
    'glass-overlay': mix('ink.700', 88),
    'glass-dialog': mix('ink.700', 94),

    // ruoli "invertiti" e di servizio (prima erano colori grezzi sparsi)
    'tooltip-bg': 'ink.100', // tooltip, snackbar, suggerimenti: chiari sul tema scuro
    'tooltip-text': 'ink.900',
    'snackbar-action': 'accent.700',
    'scrollbar': 'ink.500',
    'scrollbar-hover': 'ink.400',
    'text-shadow': 'ink.950',
    'switch-thumb': 'ink.200',
    'switch-track': 'ink.500',

    'success': 'status.success',
    'warning': 'status.warning',
    'danger': 'status.danger',
    'info': 'status.info',
  },

  light: {
    'bg': 'ink.25',
    'bg-sunken': 'ink.0',
    'surface-1': 'ink.0',
    'surface-2': 'ink.0',
    'surface-3': 'ink.50',
    'surface-overlay': 'ink.0',
    'surface-raised': 'ink.50',

    'text': 'ink.900',
    'text-secondary': 'ink.650',
    'text-muted': 'ink.500', // ≥ 4,5:1 anche su surface-3 (ink.400 non basta)
    'text-disabled': 'ink.300',

    'border-subtle': mix('ink.900', 8),
    'border': mix('ink.900', 12),
    'border-strong': 'ink.400',

    'accent': 'accent.600', // il 400 su bianco non regge l'AA
    'accent-hover': 'accent.700',
    'accent-active': 'accent.800',
    'accent-text': 'accent.700',
    'on-accent': 'ink.0',
    'accent-soft': mix('accent.600', 10),
    'accent-soft-hover': mix('accent.600', 16),
    'accent-glow': mix('accent.600', 30),

    'state-hover': mix('ink.900', 5),
    'state-active': mix('ink.900', 9),
    'state-selected': mix('accent.600', 10),

    'focus-ring': 'accent.600',
    'scrim': mix('ink.900', 40),
    'glass': mix('ink.0', 80),
    'glass-overlay': mix('ink.0', 88),
    'glass-dialog': mix('ink.0', 94),

    'tooltip-bg': 'ink.900', // scuri sul tema chiaro
    'tooltip-text': 'ink.50',
    'snackbar-action': 'accent.300',
    'scrollbar': 'ink.200',
    'scrollbar-hover': 'ink.300',
    'text-shadow': 'ink.0',
    'switch-thumb': 'ink.0',
    'switch-track': 'ink.200',

    'success': 'status.success',
    'warning': 'status.warning',
    'danger': 'status.danger',
    'info': 'status.info',
  },
}

/* ───────────────────────── 3. Scale ───────────────────────── */

/** Griglia da 4 px. Indici semantici: space-1 = 4 px … space-12 = 64 px. */
export const space = { 0: 0, 0.5: 2, 1: 4, 1.5: 6, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 8: 32, 10: 40, 12: 48, 16: 64 }

export const radius = { xs: 4, sm: 6, md: 10, lg: 14, xl: 20, pill: 999 }

export const font = {
  family: `'Inter Byloth', 'Inter', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif`,
  familyMono: `ui-monospace, 'SF Mono', 'Cascadia Mono', 'Roboto Mono', Menlo, monospace`,
  // scala tipografica (px); i titoli grandi sono fluidi con clamp()
  size: { '2xs': 11, 'xs': 12, 'sm': 13, 'md': 14, 'lg': 16, 'xl': 18, '2xl': 22, '3xl': 28, '4xl': 36 },
  display: 'clamp(26px, 1.4rem + 1.6vw, 44px)', // titolo album/artista
  weight: { regular: 400, medium: 500, semibold: 600, bold: 700 },
  leading: { tight: 1.15, snug: 1.3, normal: 1.5 },
  tracking: { tight: '-0.02em', snug: '-0.01em', normal: '0', wide: '0.06em' },
}

/** Ombre composte (contatto stretto + diffusa), per modalità: scure e dense sul fondo scuro, leggere sul chiaro. */
export const shadows = {
  dark: {
    1: '0 1px 2px rgb(0 0 0 / 0.35)',
    2: '0 2px 4px rgb(0 0 0 / 0.30), 0 6px 16px rgb(0 0 0 / 0.28)',
    3: '0 4px 8px rgb(0 0 0 / 0.30), 0 16px 40px rgb(0 0 0 / 0.40)',
    4: '0 8px 16px rgb(0 0 0 / 0.35), 0 28px 64px rgb(0 0 0 / 0.50)',
  },
  light: {
    1: '0 1px 2px rgb(16 24 40 / 0.08)',
    2: '0 1px 3px rgb(16 24 40 / 0.08), 0 6px 16px rgb(16 24 40 / 0.08)',
    3: '0 2px 6px rgb(16 24 40 / 0.08), 0 16px 40px rgb(16 24 40 / 0.14)',
    4: '0 4px 12px rgb(16 24 40 / 0.10), 0 28px 64px rgb(16 24 40 / 0.20)',
  },
}
export const shadow = shadows.dark // compatibilità

export const motion = {
  dur: { none: '1ms', instant: '80ms', fast: '140ms', base: '200ms', slow: '280ms', drawer: '420ms', slower: '400ms' },
  ease: {
    standard: 'cubic-bezier(0.2, 0, 0, 1)', // movimenti in-pagina
    enter: 'cubic-bezier(0.05, 0.7, 0.1, 1)', // elementi che entrano (decelerano)
    exit: 'cubic-bezier(0.3, 0, 0.8, 0.15)', // elementi che escono (accelerano)
    spring: 'cubic-bezier(0.34, 1.4, 0.64, 1)', // piccolo rimbalzo per feedback (cuore, play)
    'in-out': 'cubic-bezier(0.7, 0, 0.2, 1)', // lento all'inizio: regge i fotogrammi persi (sidebar, docs/02 §4)
  },
}

export const size = {
  appbar: 56,
  sidebar: 248,
  'sidebar-closed': 64,
  player: 80,
  control: 40, // altezza di bottoni/campi
  'control-sm': 32,
  touch: 44, // bersaglio minimo su touch
  icon: 22,
  'icon-sm': 18,
}

export const z = { base: 0, raised: 1, sticky: 10, appbar: 1100, drawer: 1200, player: 1250, modal: 1300, popover: 1400, toast: 1500, tooltip: 1600 }

export const breakpoints = { xs: 0, sm: 600, md: 960, lg: 1280, xl: 1920 }

/* ───────────────────────── Risoluzione ───────────────────────── */

const hexToRgb = (h) => {
  const n = parseInt(h.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

/** Primitivo da riferimento 'ink.900' / 'accent.400' / 'status.danger'. */
export function primitive(ref, accent = 'blue', neutral = 'ink') {
  const [group, key] = ref.split('.')
  const table = { ink: neutrals[neutral], accent: accents[accent], status }[group]
  const val = table?.[key]
  if (!val) throw new Error(`Token sconosciuto: ${ref}`)
  return val
}

const primitiveVar = (ref) => {
  const [group, key] = ref.split('.')
  return `var(--by-${group}-${key})`
}

/** Valore reale (hex o rgba) di un ruolo semantico: serve a MUI, che fa calcoli sui colori. */
export function resolve(role, { mode = 'dark', accent = 'blue', neutral = 'ink' } = {}) {
  const def = modes[mode][role]
  if (def === undefined) throw new Error(`Ruolo sconosciuto: ${role}`)
  if (typeof def === 'string') return primitive(def, accent, neutral)
  const [r, g, b] = hexToRgb(primitive(def.mix, accent, neutral))
  return `rgba(${r}, ${g}, ${b}, ${def.pct / 100})`
}

/** Helper per il resto del tema: v('accent') → 'var(--by-accent)'. */
export const v = (name) => `var(--by-${name})`

const px = (n) => (typeof n === 'number' && n !== 0 ? `${n}px` : `${n}`)

/** Blocco di dichiarazioni CSS custom properties per modalità/accento, ordinato per categoria. */
export function cssVariables({ mode = 'dark', accent = 'blue', neutral = 'ink' } = {}) {
  const out = []
  const section = (title) => out.push(`\n  /* ${title} */`)
  const decl = (k, val) => out.push(`  --by-${k}: ${val};`)

  section(`primitivi · neutri (${neutral})`)
  for (const [k, val] of Object.entries(neutrals[neutral])) decl(`ink-${k}`, val)
  section(`primitivi · accento (${accent})`)
  for (const [k, val] of Object.entries(accents[accent])) decl(`accent-${k}`, val)
  section('primitivi · stati')
  for (const [k, val] of Object.entries(status)) decl(`status-${k}`, val)

  section(`semantici (${mode})`)
  for (const [role, def] of Object.entries(modes[mode])) {
    decl(
      role,
      typeof def === 'string'
        ? primitiveVar(def)
        : `color-mix(in srgb, ${primitiveVar(def.mix)} ${def.pct}%, transparent)`,
    )
  }

  section('spaziature')
  for (const [k, val] of Object.entries(space)) decl(`space-${String(k).replace('.', '_')}`, px(val))
  section('raggi')
  for (const [k, val] of Object.entries(radius)) decl(`radius-${k}`, px(val))
  section('tipografia')
  decl('font', font.family)
  decl('font-mono', font.familyMono)
  for (const [k, val] of Object.entries(font.size)) decl(`text-${k}`, px(val))
  decl('text-display', font.display)
  for (const [k, val] of Object.entries(font.weight)) decl(`weight-${k}`, val)
  for (const [k, val] of Object.entries(font.leading)) decl(`leading-${k}`, val)
  for (const [k, val] of Object.entries(font.tracking)) decl(`tracking-${k}`, val)
  section('ombre')
  for (const [k, val] of Object.entries(shadows[mode])) decl(`shadow-${k}`, val)
  section('movimento')
  for (const [k, val] of Object.entries(motion.dur)) decl(`dur-${k}`, val)
  for (const [k, val] of Object.entries(motion.ease)) decl(`ease-${k}`, val)
  section('dimensioni')
  for (const [k, val] of Object.entries(size)) decl(`size-${k}`, px(val))
  section('livelli')
  for (const [k, val] of Object.entries(z)) decl(`z-${k}`, val)

  return out.join('\n')
}

/** Shortcut per le spaziature: sp(4) → 'var(--by-space-4)' (= 16 px). */
export const sp = (n) => v(`space-${String(n).replace('.', '_')}`)
