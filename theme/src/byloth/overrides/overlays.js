// Elementi che galleggiano: menu, popover, tooltip, dialog, snackbar, backdrop.
// Movimento: MUI Popover/Menu usano Grow e calcolano da soli il transform-origin sul lato dell'ancora
// (lo scrivono inline): noi non lo tocchiamo, cambiamo solo superficie, ombra e durate (vedi createTheme).
import { v, sp, tr, hover, hairline, overline, ellipsis } from '../css'

// Tutti i popup: vetro (docs/03 §10). Il blur rende leggibile ciò che sta sotto senza disturbare.
const glassBlur = { backdropFilter: 'blur(20px) saturate(1.4)', WebkitBackdropFilter: 'blur(20px) saturate(1.4)' }
const overlaySurface = {
  backgroundColor: v('glass-overlay'),
  ...glassBlur,
  backgroundImage: 'none',
  boxShadow: `${v('shadow-3')}, ${hairline('border')}`,
  color: v('text'),
}

export default () => ({
  MuiPopover: {
    paper: { ...overlaySurface, borderRadius: v('radius-lg') },
  },
  MuiMenu: {
    paper: { ...overlaySurface, borderRadius: v('radius-lg'), minWidth: 200 },
    list: { padding: sp(1.5) },
  },
  MuiList: {
    padding: { paddingTop: sp(1), paddingBottom: sp(1) },
  },
  MuiListSubheader: {
    root: { ...overline, color: v('text-muted'), lineHeight: '36px', backgroundColor: 'transparent' },
    sticky: { backgroundColor: 'transparent' },
  },
  // Suggerimenti dei filtri (Downshift di react-admin): stesso popup di vetro dei menu
  RaAutocompleteSuggestionList: {
    suggestionsContainer: { zIndex: 1400 },
    suggestionsPaper: { ...overlaySurface, borderRadius: v('radius-lg'), padding: sp(1.5), marginTop: `${sp(1)} !important` },
  },
  RaAutocompleteSuggestionItem: {
    root: { fontWeight: v('weight-medium') },
    selected: { fontWeight: v('weight-semibold'), color: v('accent-text') },
    suggestion: { minHeight: 0, fontFamily: 'inherit' },
    suggestionText: { fontWeight: 'inherit' },
    highlightedSuggestionText: { fontWeight: v('weight-bold'), color: v('text') },
  },
  MuiMenuItem: {
    root: {
      minHeight: 36,
      paddingTop: sp(1.5),
      paddingBottom: sp(1.5),
      paddingLeft: sp(3),
      paddingRight: sp(3),
      borderRadius: v('radius-sm'),
      gap: sp(3),
      fontSize: v('text-md'),
      fontWeight: v('weight-medium'),
      color: v('text-secondary'),
      ...ellipsis,
      '@media (min-width:600px)': { minHeight: 36 },
      '&.Mui-selected': { backgroundColor: v('accent-soft'), color: v('accent-text') },
      '&.Mui-selected:hover': { backgroundColor: v('accent-soft-hover') },
    },
    gutters: { paddingLeft: sp(3), paddingRight: sp(3) },
  },
  MuiListItem: {
    root: {
      '&.Mui-focusVisible': { backgroundColor: v('state-active') },
      '&.Mui-selected, &.Mui-selected:hover': { backgroundColor: v('accent-soft') },
    },
    button: {
      transition: tr('background-color, color'),
      [hover]: { '&:hover': { backgroundColor: v('state-hover'), color: v('text') } },
    },
  },
  MuiListItemIcon: {
    root: { minWidth: 0, color: 'inherit', opacity: 0.8, '& svg': { fontSize: v('size-icon-sm') } },
  },
  MuiListItemText: {
    primary: { fontSize: v('text-md'), fontWeight: v('weight-medium') },
    secondary: { fontSize: v('text-sm'), color: v('text-muted') },
  },

  MuiTooltip: {
    tooltip: {
      padding: `${sp(1.5)} ${sp(3)}`,
      borderRadius: v('radius-sm'),
      backgroundColor: v('tooltip-bg'),
      color: v('tooltip-text'),
      fontSize: v('text-xs'),
      fontWeight: v('weight-medium'),
      lineHeight: v('leading-snug'),
      boxShadow: v('shadow-2'),
    },
    arrow: { color: v('tooltip-bg') },
    tooltipPlacementBottom: { margin: `${sp(2)} 0 !important` },
    tooltipPlacementTop: { margin: `${sp(2)} 0 !important` },
    tooltipPlacementLeft: { margin: `0 ${sp(2)} !important` },
    tooltipPlacementRight: { margin: `0 ${sp(2)} !important` },
  },

  MuiBackdrop: {
    root: {
      backgroundColor: v('scrim'),
      backdropFilter: 'blur(4px)',
      WebkitBackdropFilter: 'blur(4px)',
    },
    invisible: { backgroundColor: 'transparent', backdropFilter: 'none', WebkitBackdropFilter: 'none' },
  },
  MuiDialog: {
    paper: { ...overlaySurface, backgroundColor: v('glass-dialog'), boxShadow: `${v('shadow-4')}, ${hairline('border')}`, borderRadius: v('radius-xl') },
    paperWidthSm: { maxWidth: 560 },
    paperFullScreen: { borderRadius: 0 },
  },
  MuiDialogTitle: {
    root: {
      padding: `${sp(6)} ${sp(6)} ${sp(2)}`,
      '& .MuiTypography-root': { fontSize: v('text-xl'), fontWeight: v('weight-semibold'), letterSpacing: v('tracking-snug') },
    },
  },
  MuiDialogContent: {
    root: { padding: `${sp(2)} ${sp(6)}`, color: v('text-secondary') },
    dividers: { borderColor: v('border-subtle') },
  },
  MuiDialogContentText: { root: { color: v('text-secondary') } },
  MuiDialogActions: {
    root: { padding: `${sp(4)} ${sp(6)} ${sp(6)}`, gap: sp(2) },
    spacing: { '& > :not(:first-child)': { marginLeft: 0 } },
  },

  MuiSnackbarContent: {
    root: {
      padding: `${sp(2)} ${sp(2)} ${sp(2)} ${sp(4)}`,
      borderRadius: v('radius-md'),
      backgroundColor: v('tooltip-bg'),
      color: v('tooltip-text'),
      fontWeight: v('weight-medium'),
      boxShadow: v('shadow-3'),
      '& .MuiButton-root': { color: v('snackbar-action') },
    },
    message: { padding: `${sp(2)} 0` },
  },

  RaNotification: {
    success: { backgroundColor: v('tooltip-bg'), color: v('tooltip-text'), boxShadow: `inset 4px 0 0 ${v('success')}, ${v('shadow-3')}` },
    error: { backgroundColor: v('tooltip-bg'), color: v('tooltip-text'), boxShadow: `inset 4px 0 0 ${v('danger')}, ${v('shadow-3')}` },
    warning: { backgroundColor: v('tooltip-bg'), color: v('tooltip-text'), boxShadow: `inset 4px 0 0 ${v('warning')}, ${v('shadow-3')}` },
    undo: { color: v('snackbar-action') },
  },
  NDNotification: { undo: { color: v('snackbar-action') } },
})
