// Componenti MUI di base: bottoni, superfici, chip, controlli di form, progress.
import { v, sp, tr, focusRing, hover, hairline } from '../css'

export default () => ({
  MuiButtonBase: {
    root: {
      '&.Mui-focusVisible': focusRing,
    },
  },

  MuiTouchRipple: {
    // Il ripple resta (feedback alla pressione) ma tenue: lo stato :active fa il resto.
    child: { backgroundColor: 'currentColor', opacity: 0.12 },
    rippleVisible: { opacity: 0.12 },
  },

  MuiButton: {
    root: {
      height: v('size-control'),
      minWidth: 0,
      padding: `0 ${sp(4)}`,
      borderRadius: v('radius-pill'),
      color: v('text-secondary'),
      fontSize: v('text-md'),
      fontWeight: v('weight-medium'),
      letterSpacing: v('tracking-normal'),
      textTransform: 'none',
      lineHeight: 1,
      whiteSpace: 'nowrap',
      transition: tr('background-color, color, box-shadow, transform'),
      [hover]: {
        '&:hover': { backgroundColor: v('state-hover'), color: v('text') },
      },
      '&:active': { backgroundColor: v('state-active'), transform: 'scale(0.97)' },
      '&.Mui-disabled': { color: v('text-disabled') },
    },
    label: { gap: sp(2) },
    text: { padding: `0 ${sp(4)} 0 ${sp(3)}` },
    textSizeSmall: { height: v('size-control-sm'), padding: `0 ${sp(3)}`, fontSize: v('text-sm') },
    sizeSmall: { height: v('size-control-sm'), fontSize: v('text-sm') },
    textPrimary: {
      color: v('accent-text'),
      [hover]: { '&:hover': { backgroundColor: v('accent-soft'), color: v('accent-text') } },
    },
    outlined: {
      padding: `0 ${sp(4)}`,
      border: 0,
      boxShadow: hairline('border-strong'),
      '&.Mui-disabled': { border: 0, boxShadow: hairline('border') },
    },
    outlinedPrimary: {
      border: 0,
      color: v('accent-text'),
      boxShadow: `inset 0 0 0 1px ${v('accent')}`,
      [hover]: { '&:hover': { border: 0, backgroundColor: v('accent-soft') } },
    },
    contained: {
      padding: `0 ${sp(5)}`,
      boxShadow: 'none',
      backgroundColor: v('surface-raised'),
      color: v('text'),
      [hover]: { '&:hover': { boxShadow: 'none', backgroundColor: v('surface-overlay') } },
      '&:active': { boxShadow: 'none' },
      '&.Mui-disabled': { backgroundColor: v('state-hover'), color: v('text-disabled') },
    },
    containedPrimary: {
      backgroundColor: v('accent'),
      color: v('on-accent'),
      fontWeight: v('weight-semibold'),
      [hover]: {
        '&:hover': { backgroundColor: v('accent-hover'), color: v('on-accent'), boxShadow: `0 4px 16px ${v('accent-glow')}` },
      },
      '&:active': { backgroundColor: v('accent-active') },
    },
    containedSecondary: {
      backgroundColor: v('accent'),
      color: v('on-accent'),
      [hover]: { '&:hover': { backgroundColor: v('accent-hover') } },
    },
    startIcon: { marginLeft: 0, marginRight: 0 },
    endIcon: { marginLeft: 0, marginRight: 0 },
    iconSizeMedium: { '& > *:first-child': { fontSize: v('size-icon-sm') } },
    iconSizeSmall: { '& > *:first-child': { fontSize: v('size-icon-sm') } },
  },

  MuiIconButton: {
    root: {
      padding: sp(2),
      color: v('text-secondary'),
      transition: tr('background-color, color, transform'),
      [hover]: { '&:hover': { backgroundColor: v('state-hover'), color: v('text') } },
      '&:active': { backgroundColor: v('state-active'), transform: 'scale(0.94)' },
      '&.Mui-disabled': { color: v('text-disabled') },
    },
    sizeSmall: { padding: sp(1.5) },
    colorPrimary: {
      color: v('accent'),
      [hover]: { '&:hover': { backgroundColor: v('accent-soft'), color: v('accent-hover') } },
    },
    colorSecondary: {
      color: v('accent'),
      [hover]: { '&:hover': { backgroundColor: v('accent-soft') } },
    },
  },

  MuiSvgIcon: {
    fontSizeSmall: { fontSize: v('size-icon-sm') },
  },

  MuiPaper: {
    root: { backgroundColor: v('surface-2'), color: v('text') },
    rounded: { borderRadius: v('radius-lg') },
    elevation1: { boxShadow: hairline() },
    elevation2: { boxShadow: hairline() },
    elevation4: { boxShadow: hairline() },
    elevation8: { boxShadow: `${v('shadow-3')}, ${hairline('border')}` },
    elevation16: { boxShadow: `${v('shadow-4')}, ${hairline('border')}` },
    elevation24: { boxShadow: `${v('shadow-4')}, ${hairline('border')}` },
  },

  MuiCard: { root: { borderRadius: v('radius-lg'), overflow: 'hidden' } },
  MuiCardContent: { root: { padding: sp(6), '&:last-child': { paddingBottom: sp(6) } } },

  MuiDivider: { root: { backgroundColor: v('border-subtle') } },

  MuiChip: {
    root: {
      height: 28,
      borderRadius: v('radius-pill'),
      backgroundColor: v('state-hover'),
      boxShadow: hairline('border'),
      color: v('text-secondary'),
      fontSize: v('text-xs'),
      fontWeight: v('weight-medium'),
      transition: tr('background-color, color, box-shadow'),
    },
    label: { paddingLeft: sp(3), paddingRight: sp(3) },
    sizeSmall: { height: 22 },
    labelSmall: { paddingLeft: sp(2), paddingRight: sp(2) },
    clickable: {
      [hover]: { '&:hover': { backgroundColor: v('state-active'), color: v('text') } },
      '&:focus': { backgroundColor: v('state-active') },
      '&:active': { boxShadow: hairline('border-strong') },
    },
    outlined: {
      backgroundColor: 'transparent',
      border: 0,
      boxShadow: hairline('border'),
    },
    deleteIcon: { color: v('text-muted'), '&:hover': { color: v('text') } },
  },

  MuiAvatar: {
    colorDefault: { backgroundColor: v('surface-raised'), color: v('text-secondary') },
    rounded: { borderRadius: v('radius-sm') },
  },

  MuiBadge: {
    badge: {
      height: 18,
      minWidth: 18,
      padding: `0 ${sp(1)}`,
      fontSize: v('text-2xs'),
      fontWeight: v('weight-bold'),
      fontVariantNumeric: 'tabular-nums',
      boxShadow: `0 0 0 2px ${v('surface-1')}`,
    },
    colorPrimary: { backgroundColor: v('accent'), color: v('on-accent') },
    colorSecondary: { backgroundColor: v('accent'), color: v('on-accent') },
  },

  MuiLinearProgress: {
    root: { height: 3, borderRadius: v('radius-pill') },
    colorPrimary: { backgroundColor: v('accent-soft') },
    barColorPrimary: { backgroundColor: v('accent') },
    colorSecondary: { backgroundColor: v('accent-soft') },
    barColorSecondary: { backgroundColor: v('accent') },
  },
  MuiCircularProgress: { colorPrimary: { color: v('accent') }, colorSecondary: { color: v('accent') } },

  MuiRating: {
    root: { color: v('accent'), gap: 2 },
    iconEmpty: { color: v('text-disabled') },
    iconHover: { color: v('accent-hover') },
    label: { transition: tr('transform', 'fast', 'spring'), [hover]: { '&:hover': { transform: 'scale(1.15)' } } },
  },

  MuiCheckbox: {
    root: { color: v('border-strong') },
    colorPrimary: { '&.Mui-checked': { color: v('accent') } },
    colorSecondary: { '&.Mui-checked': { color: v('accent') }, [hover]: { '&.Mui-checked:hover': { backgroundColor: v('accent-soft') } } },
  },
  MuiRadio: {
    root: { color: v('border-strong') },
    colorSecondary: { '&.Mui-checked': { color: v('accent') } },
    colorPrimary: { '&.Mui-checked': { color: v('accent') } },
  },
  MuiSwitch: {
    root: { width: 52, height: 32, padding: sp(1.5) },
    switchBase: {
      padding: sp(2),
      color: v('switch-thumb'),
      '&.Mui-checked': { transform: 'translateX(20px)' },
      '&.Mui-checked + $track': { opacity: 1 },
    },
    thumb: { width: 16, height: 16, boxShadow: v('shadow-1') },
    track: { borderRadius: v('radius-pill'), backgroundColor: v('switch-track'), opacity: 1 },
    colorPrimary: {
      '&.Mui-checked': { color: v('on-accent') },
      '&.Mui-checked + $track': { backgroundColor: v('accent'), opacity: 1 },
    },
  },
  MuiSlider: {
    root: { color: v('accent'), height: 4 },
    rail: { height: 4, borderRadius: 2, backgroundColor: v('state-active'), opacity: 1 },
    track: { height: 4, borderRadius: 2 },
    thumb: { width: 14, height: 14, marginTop: -5, '&:hover, &.Mui-focusVisible': { boxShadow: `0 0 0 6px ${v('accent-soft')}` } },
  },
})
