// Struttura dell'app: canvas, app bar, sidebar, voci di menu.
import { v, sp, tr, hover, glass, overline, ellipsis } from '../css'

export default ({ cssVarsJss }) => ({
  RaLayout: {
    // Variabili CSS dal primo fotogramma (docs/02 §1.1): il foglio JSS del layout è sincrono,
    // lo stylesheet globale (:root) arriva un attimo dopo, con l'effetto di useCurrentTheme.
    root: { ...cssVarsJss, backgroundColor: v('bg'), minHeight: '100dvh' },
    appFrame: { '@media (min-width:0px)': { marginTop: v('size-appbar') } },
    // Stesse chiavi media di react-admin (up('xs'), down('sm')): MUI le fonde e i nostri valori vincono.
    // (RA mette paddingLeft 5 su up('xs') e padding 0 su down('sm'): docs/02 §4)
    content: {
      backgroundColor: v('bg'),
      minWidth: 0,
      padding: `${sp(6)} ${sp(8)} ${sp(8)}`,
      '@media (min-width:0px)': { paddingLeft: sp(8) },
      '@media (max-width:959.95px)': { padding: `${sp(4)} ${sp(4)} ${sp(6)}` },
      '@media (max-width:599.95px)': { padding: `${sp(2)} ${sp(3)} ${sp(6)}` },
    },
  },

  // App bar: vetro sopra il contenuto che scorre, hairline in basso.
  MuiAppBar: {
    root: { boxShadow: 'none' },
    colorSecondary: { ...glass, color: v('text'), borderBottom: `1px solid ${v('border-subtle')}` },
    colorPrimary: { ...glass, color: v('text'), borderBottom: `1px solid ${v('border-subtle')}` },
    colorDefault: { ...glass, color: v('text') },
  },
  MuiToolbar: {
    regular: { minHeight: v('size-appbar'), '@media (min-width:600px)': { minHeight: v('size-appbar') }, '@media (min-width:0px) and (orientation: landscape)': { minHeight: v('size-appbar') } },
    gutters: { paddingLeft: sp(2), paddingRight: sp(2), '@media (min-width:600px)': { paddingLeft: sp(2), paddingRight: sp(3) } },
  },
  RaAppBar: {
    toolbar: { gap: sp(1), paddingRight: sp(3) },
    menuButton: { marginLeft: 0, marginRight: sp(1) },
    title: {
      flex: 1,
      ...ellipsis,
      fontSize: v('text-lg'),
      fontWeight: v('weight-semibold'),
      letterSpacing: v('tracking-snug'),
      paddingLeft: sp(1),
    },
  },
  RaLoadingIndicator: { loader: { margin: sp(2) }, loadedIcon: {} },

  // Sidebar: stesso colore del canvas, separata da una hairline. Voci "a pillola".
  RaSidebar: {
    root: { height: 'auto' },
    drawerPaper: {
      backgroundColor: v('bg'),
      borderRight: `1px solid ${v('border-subtle')}`,
      // react-admin la rende alta quanto il contenuto: la allunghiamo fino in fondo per la hairline
      minHeight: `calc(100dvh - ${v('size-appbar')})`,
    },
    fixed: { backgroundColor: v('bg'), scrollbarWidth: 'thin' },
    paper: { backgroundColor: v('bg') },
  },
  RaMenuItemLink: {
    root: {
      position: 'relative',
      height: v('size-control'),
      minHeight: v('size-control'),
      margin: `2px ${sp(2)}`,
      paddingTop: 0,
      paddingBottom: 0,
      paddingLeft: sp(3),
      borderRadius: v('radius-md'),
      color: v('text-secondary'),
      fontSize: v('text-md'),
      fontWeight: v('weight-medium'),
      transition: tr('background-color, color'),
      '& .MuiListItemIcon-root': { color: v('text-muted'), opacity: 1, minWidth: 36, transition: tr('color') },
      '& .MuiListItemIcon-root svg': { fontSize: 20 },
      [hover]: {
        '&:hover': { backgroundColor: v('state-hover'), color: v('text') },
        '&:hover .MuiListItemIcon-root': { color: v('text-secondary') },
      },
      // Navidrome passa un activeClassName suo (senza name): la voce attiva si riconosce da aria-current.
      '&[aria-current="page"]': {
        backgroundColor: v('accent-soft'),
        color: v('accent-text'),
        fontWeight: v('weight-semibold'),
      },
      '&[aria-current="page"] .MuiListItemIcon-root': { color: v('accent') },
      // indicatore dentro la pillola: il MenuItem ha overflow hidden (ellissi) e taglierebbe quello esterno
      '&[aria-current="page"]::before': {
        content: '""',
        position: 'absolute',
        left: 0,
        top: 10,
        bottom: 10,
        width: 3,
        borderRadius: '0 3px 3px 0',
        backgroundColor: v('accent'),
      },
    },
    active: { color: v('accent-text') },
    icon: { minWidth: 36 },
  },
  NDSubMenu: {
    icon: { minWidth: 36, color: v('text-muted'), '& svg': { fontSize: 20 } },
    menuHeader: {
      height: v('size-control'),
      margin: `2px ${sp(2)}`, // stesso passo delle voci: i gruppi chiusi non lasciano buchi
      paddingLeft: sp(3),
      borderRadius: v('radius-md'),
      color: v('text-muted'),
      '& .MuiTypography-root': { ...overline, color: v('text-muted'), transition: tr('color') },
      [hover]: { '&:hover .MuiTypography-root': { color: v('text-secondary') } },
      // gruppo chiuso che contiene la vista corrente (patch): stesso aspetto della voce attiva
      position: 'relative',
      '&.Mui-selected, &.Mui-selected:hover': { backgroundColor: v('accent-soft') },
      '&.Mui-selected .MuiTypography-root': { color: v('accent-text') },
      '&.Mui-selected $icon, &.Mui-selected .MuiListItemIcon-root': { color: v('accent') },
      '&.Mui-selected::before': {
        content: '""',
        position: 'absolute',
        left: 0,
        top: 10,
        bottom: 10,
        width: 3,
        borderRadius: '0 3px 3px 0',
        backgroundColor: v('accent'),
      },
    },
    headerText: { ...ellipsis },
    actionIcon: { opacity: 0, transition: tr('opacity, background-color, color') },
    headerWrapper: {
      '&:hover $actionIcon, &:focus-within $actionIcon': { opacity: 1 },
    },
    // le voci di un gruppo rientrano di 32 px rispetto alle intestazioni (come Tokyo Night): gerarchia leggibile.
    // Nella sidebar compatta la container query in stylesheet.js le ricentra.
    sidebarIsOpen: { '& a': { paddingLeft: sp(8) } },
    sidebarIsClosed: { '& a': { paddingLeft: sp(8) } },
  },

  NDAppBar: {
    root: { borderRadius: v('radius-sm') },
    icon: { minWidth: 36 },
  },
})
