// Piccoli helper per scrivere stili JSS/CSS usando solo i token.
import { v } from './tokens'

export { v, sp } from './tokens'

/** transizione su più proprietà: tr('color, background-color', 'fast') */
export const tr = (props, dur = 'fast', ease = 'standard') =>
  props
    .split(',')
    .map((p) => `${p.trim()} ${v(`dur-${dur}`)} ${v(`ease-${ease}`)}`)
    .join(', ')

/** Anello di focus da tastiera (WCAG 2.4.7 / 2.4.11): contorno, non ombra, così regge l'alto contrasto. */
export const focusRing = {
  outline: `2px solid ${v('focus-ring')}`,
  outlineOffset: 2,
}

/** Stesso anello, ma interno: per elementi con antenati `overflow: hidden` che taglierebbero l'esterno. */
export const focusRingInset = {
  outline: `2px solid ${v('focus-ring')}`,
  outlineOffset: -2,
}

/** Hover solo dove esiste un puntatore vero: su touch l'hover "resta appiccicato" dopo il tap. */
export const hover = '@media (hover: hover)'

/** Testo su una riga con ellissi. */
export const ellipsis = { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }

/** Overline: piccole maiuscole spaziate (intestazioni di tabella, sezioni di menu). */
export const overline = {
  fontSize: v('text-2xs'),
  fontWeight: v('weight-semibold'),
  textTransform: 'uppercase',
  letterSpacing: v('tracking-wide'),
  lineHeight: 1.2,
}

/** Hairline interna (bordo che non sposta il layout). */
export const hairline = (role = 'border-subtle') => `inset 0 0 0 1px ${v(role)}`

/** Superficie "vetro" (app bar, player): fondo traslucido + blur dello sfondo. */
export const glass = {
  backgroundColor: v('glass'),
  backdropFilter: 'saturate(1.4) blur(16px)',
  WebkitBackdropFilter: 'saturate(1.4) blur(16px)',
}
