// Liste, tabelle, toolbar, filtri, paginazione, selezione multipla, campi di form.
import { v, sp, tr, hover, overline, hairline, focusRing } from '../css'

export default () => ({
  RaList: {
    root: {},
    main: {},
    content: {
      backgroundColor: 'transparent',
      boxShadow: 'none',
      overflow: 'visible',
      // su schermi stretti le tabelle larghe scorrono dentro la loro card, la pagina no
      // solo dove c'è una tabella (la griglia album deve poter mostrare le ombre fino al bordo)
      '@media (max-width:959.95px)': { '&:has(.MuiTable-root)': { overflowX: 'auto', overflowY: 'hidden', borderRadius: v('radius-lg') } },
      // il layout di react-admin è "min-width: fit-content": serve un tetto esplicito. PlaylistList usa 100vw
      // (pensando a un contenuto senza margini); noi togliamo i margini laterali del contenuto su xs.
      '@media (max-width:599.95px)': { maxWidth: `calc(100vw - 2 * ${sp(3)}) !important` },
    },
    actions: { backgroundColor: 'transparent' },
    noResults: { padding: sp(6), color: v('text-muted') },
    // react-admin sovrappone la barra di selezione alla toolbar (margine −64 px). Le nostre toolbar sono più
    // alte e verrebbero coperte a metà: la barra di selezione si inserisce invece tra toolbar e tabella.
    bulkActionsDisplayed: { marginTop: 0 },
  },
  RaListToolbar: {
    toolbar: {
      alignItems: 'center',
      minHeight: 0,
      padding: `0 0 ${sp(5)} !important`,
      backgroundColor: 'transparent',
      gap: sp(3),
      flexWrap: 'wrap',
      // react-admin su xs dà alla toolbar il colore "paper": qui resta trasparente come su desktop.
      // Su schermi stretti i filtri vanno su più righe: i bottoni restano allineati alla prima.
      '@media (max-width:959.95px)': { backgroundColor: 'transparent', alignItems: 'flex-start' },
    },
    actions: {
      alignItems: 'center',
      gap: sp(1),
      paddingTop: 0,
      minHeight: 0,
      marginLeft: 'auto',
      '@media (max-width:599.95px)': { backgroundColor: 'transparent', padding: 0 },
    },
  },
  RaTopToolbar: {
    root: {
      alignItems: 'center',
      gap: sp(1),
      paddingTop: 0,
      paddingBottom: 0,
      minHeight: 0,
      backgroundColor: 'transparent',
      // react-admin dà fondo "paper" e padding su xs: stessa chiave media → MUI fonde e i nostri valori vincono
      '@media (max-width:599.95px)': { backgroundColor: 'transparent', padding: 0 },
      '@media (max-width:959.95px)': { backgroundColor: 'transparent', padding: 0 },
    },
  },
  RaFilter: { form: { alignItems: 'center' } },
  RaFilterForm: {
    form: { alignItems: 'center', gap: sp(3), marginTop: 0, minHeight: 0, flex: '1 1 160px', minWidth: 0 },
    // il "clearFix" di RA, con gap e wrap, crea una riga vuota da 12 px: la ricerca scende sotto i bottoni accanto
    clearFix: { display: 'none' },
  },
  RaSearchInput: { input: { marginTop: 0, width: 280, maxWidth: '100%', '@media (max-width:599.95px)': { width: '100%', minWidth: 0 } } },
  RaFilterFormInput: {
    // nei filtri niente margini da form né spazio per l'helper: il campo sta in riga con i bottoni
    body: { alignItems: 'center', minWidth: 0, flex: '1 1 auto', '& .MuiFormControl-root': { marginTop: 0, marginBottom: 0 }, '& .MuiFormHelperText-root': { display: 'none' } }, hideButton: { marginBottom: 0 }, spacer: { width: sp(1) },
  },

  // ── Campi: "filled" scuro, contorno chiaro (≥ 3:1), focus con bordo d'accento ──
  // ritmo verticale dei form: mai azzerarlo (le label outlined stanno sul bordo e toccherebbero l'helper sopra)
  // interruttori e checkbox con etichetta (impostazioni, form admin): righe da 40 px con respiro fra loro
  MuiFormControlLabel: {
    root: { minHeight: v('size-control'), marginTop: sp(1), marginBottom: sp(1), gap: sp(1) },
    label: { fontSize: v('text-md'), color: v('text') },
  },
  MuiFormControl: {
    marginDense: { marginTop: sp(4), marginBottom: sp(1) },
    marginNormal: { marginTop: sp(4), marginBottom: sp(2) },
  },
  MuiInputLabel: {
    root: { color: v('text-secondary'), fontSize: v('text-md'), '&.Mui-focused': { color: v('accent-text') } },
    filled: { transform: `translate(${sp(3)}, 14px) scale(1)`, '&$shrink': { transform: `translate(${sp(3)}, 6px) scale(0.78)` } },
    marginDense: {},
  },
  MuiFilledInput: {
    root: {
      borderRadius: v('radius-md'),
      backgroundColor: v('bg-sunken'),
      boxShadow: hairline('border-strong'),
      transition: tr('box-shadow, background-color'),
      [hover]: { '&:hover': { backgroundColor: v('bg-sunken'), boxShadow: `inset 0 0 0 1px ${v('text-muted')}` } },
      '&.Mui-focused': { backgroundColor: v('bg-sunken'), boxShadow: `inset 0 0 0 2px ${v('accent')}` },
      '&.Mui-error': { boxShadow: `inset 0 0 0 2px ${v('danger')}` },
      '&.Mui-disabled': { backgroundColor: 'transparent', boxShadow: hairline('border') },
    },
    underline: { '&:before, &:after': { display: 'none' } },
    input: { padding: `22px ${sp(3)} 8px` },
    inputMarginDense: { paddingTop: 20, paddingBottom: 6 },
    inputHiddenLabel: { paddingTop: 10, paddingBottom: 10 },
    adornedStart: { paddingLeft: sp(3) },
    adornedEnd: { paddingRight: sp(2) },
  },
  MuiOutlinedInput: {
    root: {
      borderRadius: v('radius-md'),
      backgroundColor: v('bg-sunken'),
      '& $notchedOutline': { borderColor: v('border-strong'), transition: tr('border-color') },
      [hover]: { '&:hover $notchedOutline': { borderColor: v('text-muted') } },
      '&.Mui-focused $notchedOutline': { borderColor: v('accent'), borderWidth: 2 },
    },
    input: { padding: `10px ${sp(3)}` },
  },
  MuiInput: {
    root: { color: v('text') },
    underline: {
      '&:before': { borderBottomColor: v('border-strong') },
      '&:hover:not(.Mui-disabled):before': { borderBottomColor: v('text-muted') },
      '&:after': { borderBottomColor: v('accent') },
    },
  },
  MuiInputBase: {
    root: { fontSize: v('text-md'), color: v('text') },
    input: { '&::placeholder': { color: v('text-muted'), opacity: 1 } },
  },
  MuiInputAdornment: { root: { color: v('text-muted') } },
  MuiFormLabel: { root: { color: v('text-secondary'), '&.Mui-focused': { color: v('accent-text') } } },
  MuiFormHelperText: { root: { color: v('text-muted'), marginTop: sp(1.5) }, contained: { marginLeft: sp(3) } },
  MuiSelect: { icon: { color: v('text-muted') }, select: { '&:focus': { backgroundColor: 'transparent' } } },
  MuiAutocomplete: {
    paper: { backgroundColor: v('surface-overlay'), borderRadius: v('radius-lg'), boxShadow: `${v('shadow-3')}, ${hairline('border')}` },
    option: { borderRadius: v('radius-sm'), margin: `0 ${sp(1.5)}`, '&[data-focus="true"]': { backgroundColor: v('state-hover') } },
    tag: { margin: 2 },
  },

  // ── Tabelle ──
  MuiTable: { root: { borderCollapse: 'separate', borderSpacing: 0 } },
  MuiTableHead: { root: {} },
  MuiTableRow: {
    root: {
      transition: tr('background-color'),
      '&.Mui-selected, &.Mui-selected:hover': { backgroundColor: v('state-selected') },
    },
    hover: { [hover]: { '&:hover': { backgroundColor: `${v('surface-3')} !important` } } },
    head: { height: 44 },
  },
  MuiTableCell: {
    root: {
      height: 52,
      padding: `0 ${sp(3)}`,
      borderBottom: `1px solid ${v('border-subtle')}`,
      fontSize: v('text-md'),
      color: v('text-secondary'),
      fontVariantNumeric: 'tabular-nums',
    },
    head: {
      ...overline,
      height: 44,
      color: v('text-muted'),
      backgroundColor: 'transparent',
      whiteSpace: 'nowrap',
    },
    sizeSmall: { height: 44, padding: `0 ${sp(3)}` },
    paddingCheckbox: { width: 52, padding: `0 ${sp(1)} 0 ${sp(3)}` },
    body: { color: v('text-secondary') },
  },
  MuiTableSortLabel: {
    root: {
      color: 'inherit',
      borderRadius: v('radius-xs'),
      transition: tr('color'),
      '&:hover': { color: v('text') },
      '&:focus-visible': focusRing,
      '&$active': { color: v('text') },
    },
    icon: { fontSize: 16, marginLeft: sp(1) },
  },
  RaDatagrid: {
    table: { backgroundColor: v('surface-2'), borderRadius: v('radius-lg'), boxShadow: hairline(), overflow: 'hidden' },
    thead: {},
    headerRow: {},
    headerCell: {
      ...overline,
      color: v('text-muted'),
      backgroundColor: v('surface-2'),
      position: 'sticky',
      top: 0,
      '&:first-child': { borderTopLeftRadius: v('radius-lg') },
      '&:last-child': { borderTopRightRadius: v('radius-lg') },
    },
    row: {},
    clickableRow: { cursor: 'pointer' },
    rowCell: {},
    tbody: { '& > tr:last-child > td': { borderBottom: 0 } },
  },
  RaDatagridHeaderCell: { icon: { color: 'inherit' }, active: { color: v('text') } },
  RaPlaceholder: { root: { backgroundColor: v('state-active'), borderRadius: v('radius-xs') } },
  RaEmpty: {
    message: { color: v('text-muted'), opacity: 1, margin: `${sp(12)} ${sp(4)} ${sp(4)}` },
    icon: { color: v('text-disabled'), width: 96, height: 96 },
    toolbar: { marginTop: sp(4) },
  },

  // ── Selezione multipla: pillola di vetro fissa in basso (docs/03 §10). Niente spostamento del layout:
  // il padding in fondo al contenuto lo aggiunge stylesheet.js finché c'è una selezione.
  RaBulkActionsToolbar: {
    toolbar: {
      position: 'fixed',
      left: '50%',
      bottom: sp(4),
      zIndex: 1240,
      width: 'max-content',
      maxWidth: `calc(100vw - 2 * ${sp(4)})`,
      height: 56,
      minHeight: 56,
      margin: 0,
      padding: `0 ${sp(2)} 0 ${sp(2)}`,
      gap: sp(2),
      overflow: 'hidden',
      borderRadius: v('radius-pill'),
      color: v('text'),
      backgroundColor: v('glass-overlay'),
      backdropFilter: 'blur(20px) saturate(1.4)',
      WebkitBackdropFilter: 'blur(20px) saturate(1.4)',
      boxShadow: `${v('shadow-4')}, ${hairline('border')}`,
      transform: 'translateX(-50%)',
      transformOrigin: '50% 100%',
      opacity: 1,
      visibility: 'visible',
      transition: `opacity ${v('dur-base')} ${v('ease-enter')}, transform ${v('dur-base')} ${v('ease-enter')}, visibility ${v('dur-none')}`,
      '@media (max-width:599.95px)': { padding: `0 ${sp(1)}`, gap: 0 },
    },
    collapsed: {
      height: 56,
      minHeight: 56,
      opacity: 0,
      visibility: 'hidden',
      pointerEvents: 'none',
      transform: `translate(-50%, ${sp(4)}) scale(0.98)`,
      transition: `opacity ${v('dur-fast')} ${v('ease-exit')}, transform ${v('dur-fast')} ${v('ease-exit')}, visibility ${v('dur-none')} ${v('dur-fast')}`,
    },
    title: { color: v('accent-text'), fontWeight: v('weight-semibold'), whiteSpace: 'nowrap', marginRight: sp(2) },
    icon: { marginLeft: 0, marginRight: sp(1), color: v('text-secondary') },
    topToolbar: { paddingTop: 0, paddingBottom: 0, minHeight: 0, gap: sp(0.5), flexWrap: 'nowrap' },
    buttons: { gap: sp(0.5) },
  },

  // ── Paginazione ──
  RaPaginationActions: {
    actions: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: sp(1), marginLeft: sp(3), '@media (max-width:599.95px)': { marginLeft: 0 } },
    button: { minWidth: 36, height: 36, padding: 0, borderRadius: v('radius-md'), color: v('text-secondary') },
    currentPageButton: { minWidth: 36, height: 36, padding: 0, borderRadius: v('radius-md'), backgroundColor: v('accent-soft'), color: v('accent-text'), fontWeight: v('weight-semibold') },
    hellip: { color: v('text-muted') },
  },
  MuiTablePagination: {
    root: { color: v('text-muted'), borderBottom: 0, maxWidth: '100%' },
    toolbar: { minHeight: 56, paddingLeft: 0, flexWrap: 'wrap', justifyContent: 'flex-end', rowGap: sp(2), columnGap: sp(2) },
    spacer: { '@media (max-width:599.95px)': { display: 'none' } },
    selectRoot: { marginRight: sp(2), marginLeft: sp(1) },
    caption: { fontSize: v('text-sm') },
    select: { borderRadius: v('radius-sm') },
  },

  // ── Form di modifica (utenti, librerie, player, personal) ──
  RaToolbar: {
    toolbar: { backgroundColor: 'transparent', padding: `${sp(4)} ${sp(6)}`, gap: sp(2) },
    desktopToolbar: { marginTop: 0 },
  },
  RaEdit: { card: { overflow: 'visible' }, main: { gap: sp(4) } },
  RaCreate: { card: { overflow: 'visible' } },
  RaShow: { card: { overflow: 'visible' } },
  RaCardContentInner: { root: { padding: `${sp(6)} ${sp(6)} 0`, '&:first-child': { paddingTop: sp(6) } } },
  RaButton: {
    button: {},
    label: { paddingLeft: 0 },
    smallIcon: { fontSize: v('size-icon-sm') },
  },
  RaSaveButton: { button: {}, leftIcon: { marginRight: sp(2) } },
  RaDeleteWithConfirmButton: {
    deleteButton: { color: v('danger'), [hover]: { '&:hover': { backgroundColor: v('state-hover'), color: v('danger') } } },
  },
  RaLink: {
    link: {
      color: v('accent-text'),
      textDecoration: 'none',
      borderRadius: 2,
      transition: tr('color'),
      '&:hover': { textDecoration: 'underline', textUnderlineOffset: '3px' },
    },
  },
  MuiLink: {
    root: { color: v('accent-text') },
    underlineHover: { textUnderlineOffset: '3px' },
  },

  MuiTabs: { indicator: { height: 3, borderRadius: '3px 3px 0 0', backgroundColor: v('accent') } },
  MuiTab: {
    root: { textTransform: 'none', fontWeight: v('weight-medium'), minHeight: 44, '@media (min-width:600px)': { minWidth: 0, padding: `0 ${sp(4)}` } },
    textColorInherit: { opacity: 1, color: v('text-muted'), '&.Mui-selected': { color: v('text') } },
  },
  MuiExpansionPanel: { root: { backgroundColor: v('surface-2'), '&:before': { display: 'none' } } },
  MuiAccordion: { root: { backgroundColor: v('surface-2'), '&:before': { display: 'none' } } },
})
