// Contenuti musicali: griglia album, dettagli album/artista/playlist, azioni, cuore, qualità.
import { v, sp, tr, hover, hairline, ellipsis, overline, focusRing } from '../css'

/**
 * Barra azioni di album/playlist/artista: il primo bottone (Riproduci) diventa il grande play d'accento,
 * gli altri sono bottoni "ghost" neutri. Struttura reale: Toolbar > div > div(bottoni) + div(menu colonne).
 */
const musicActions = {
  boxSizing: 'border-box',
  alignItems: 'center',
  // il contenitore interno (senza name) è flex "space-between" allineato in alto: il ⋮ resterebbe più su del Play
  '& > div': { alignItems: 'center' },
  padding: `${sp(6)} 0 ${sp(4)} !important`,
  minHeight: 0,
  '& .MuiButton-root': { color: v('text-secondary'), padding: `0 ${sp(3)} 0 ${sp(2)}`, fontSize: v('text-sm') },
  '& .MuiButton-root .MuiButton-label': { gap: sp(1.5) },
  '& .MuiButton-textPrimary': { color: v('text-secondary') },
  '& .MuiIconButton-root': { color: v('text-secondary') },
  backgroundColor: 'transparent',
  [hover]: { '& .MuiButton-root:hover': { color: v('text'), backgroundColor: v('state-hover') } },
  // Il Play è un'ancora a sinistra; le azioni secondarie formano un blocco accanto che, se non ci sta,
  // va a capo allineato a sé stesso (mai un bottone orfano sotto il Play).
  '& > div > div:first-child': {
    position: 'relative',
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    alignContent: 'center',
    columnGap: sp(0.5),
    rowGap: sp(1),
    minHeight: 56,
  },
  '& > div > div:first-child:has(> button:first-child:not(:only-child))': {
    paddingLeft: `calc(56px + ${sp(4)})`,
    '@media (max-width:599.95px)': { paddingLeft: `calc(48px + ${sp(2)})` },
  },
  '& > div > div:first-child > button:first-child:not(:only-child)': {
    position: 'absolute',
    left: 0,
    top: 'calc(50% - 28px)',
    width: 56,
    height: 56,
    minWidth: 56,
    padding: 0,
    borderRadius: '50%',
    backgroundColor: v('accent'),
    color: `${v('on-accent')} !important`,
    boxShadow: `0 6px 20px ${v('accent-glow')}`,
    transition: tr('background-color, box-shadow', 'fast').concat(`, transform ${v('dur-base')} ${v('ease-spring')}`),
    '& .MuiButton-label > span': { display: 'none' }, // etichetta: resta l'aria-label
    '& svg': { fontSize: 30 },
    [hover]: {
      '&:hover': {
        backgroundColor: `${v('accent-hover')} !important`,
        transform: 'scale(1.04)',
        boxShadow: `0 8px 28px ${v('accent-glow')}`,
      },
    },
    '&:active': { backgroundColor: `${v('accent-active')} !important`, transform: 'scale(0.96)' },
    '@media (max-width:599.95px)': { width: 48, height: 48, minWidth: 48, top: 'calc(50% - 24px)', '& svg': { fontSize: 26 } },
  },
}

/** Card di intestazione (album, playlist): superficie con alone d'accento dall'angolo della copertina. */
const heroCard = {
  position: 'relative',
  padding: sp(6),
  borderRadius: v('radius-xl'),
  backgroundColor: v('surface-2'),
  backgroundImage: `radial-gradient(120% 140% at 0% 0%, ${v('accent-soft')} 0%, transparent 55%)`,
  boxShadow: hairline(),
  overflow: 'visible',
  '@media (max-width:599.95px)': { padding: sp(4), borderRadius: v('radius-lg') },
}

const heroCover = {
  borderRadius: v('radius-lg'),
  boxShadow: v('shadow-4'),
  overflow: 'hidden',
  backgroundColor: v('surface-3'),
}

const displayTitle = {
  fontSize: v('text-display'),
  fontWeight: v('weight-bold'),
  letterSpacing: v('tracking-tight'),
  lineHeight: v('leading-tight'),
  color: v('text'),
  overflowWrap: 'anywhere',
}

export default () => ({
  // ── Griglia album ──
  NDAlbumGridView: {
    // MUI: i tile hanno overflow hidden e la GridList overflow auto → taglierebbero il riquadro di hover
    root: {
      margin: 0,
      '& .MuiGridList-root': { overflow: 'visible' },
      '& .MuiGridListTile-tile': { overflow: 'visible' },
    },
    albumContainer: {
      position: 'relative',
      padding: sp(2),
      margin: `calc(-1 * ${sp(2)})`,
      borderRadius: v('radius-lg'),
      transition: tr('background-color', 'base'),
      [hover]: { '&:hover': { backgroundColor: v('surface-2') } },
      '&:focus-within': { backgroundColor: v('surface-2') },
    },
    // Il link NON è arrotondato e non taglia nulla: angoli, ombra, hairline e sfumatura stanno sul contenitore
    // della copertina (stylesheet.js, foglio senza name). Così le ombre dei bottoni non vengono tagliate.
    link: {
      // niente raggio qui (il test dei temi di Navidrome vorrebbe allora overflow:hidden): l'anello di focus
      // lo disegna il contenitore della copertina
      '&:focus-visible': { outline: 'none' },
      '&:hover $tileBar, &:focus-within $tileBar': { opacity: 1, pointerEvents: 'auto' },
      '&:hover $albumPlayButton, &:focus-within $albumPlayButton': { opacity: 1, transform: 'scale(1)' },
    },
    // Barra in sovrimpressione: Play a sinistra, pillola vetro (♥ ⋮) a destra
    tileBar: {
      height: 'auto',
      padding: sp(2),
      background: 'transparent',
      overflow: 'visible',
      opacity: 0,
      transition: tr('opacity'),
      '& .MuiGridListTileBar-titleWrap, & .MuiGridListTileBar-subtitle': { margin: 0, overflow: 'visible' },
      '& .MuiGridListTileBar-actionIcon': { display: 'flex' },
    },
    tileBarMobile: {
      height: 'auto',
      padding: sp(1.5),
      background: 'transparent',
      overflow: 'visible',
      '& $albumPlayButton': { opacity: 1, transform: 'none', width: 36, height: 36, '& svg': { fontSize: 22 } },
      '& .MuiGridListTileBar-titleWrap, & .MuiGridListTileBar-subtitle': { margin: 0, overflow: 'visible' },
      '& .MuiGridListTileBar-actionIcon > span .MuiIconButton-root': { width: 28, height: 28 },
    },
    albumPlayButton: {
      width: 40,
      height: 40,
      padding: 0,
      color: `${v('on-accent')} !important`,
      backgroundColor: v('accent'),
      boxShadow: v('shadow-2'),
      opacity: 0,
      transform: 'scale(0.8)',
      transformOrigin: 'center',
      transition: `opacity ${v('dur-fast')} ${v('ease-standard')}, transform ${v('dur-base')} ${v('ease-spring')}, background-color ${v('dur-fast')} ${v('ease-standard')}`,
      '& svg': { fontSize: 24 },
      [hover]: { '&:hover': { backgroundColor: `${v('accent-hover')} !important` } },
      // su touch non c'è hover: il bottone resta sempre visibile, più piccolo
      '@media (hover: none)': { opacity: 1, transform: 'none', width: 36, height: 36, '& svg': { fontSize: 22 } },
    },
    albumLink: { marginTop: sp(3), borderRadius: v('radius-xs'), '&:focus-visible': focusRing },
    albumName: {
      ...ellipsis,
      fontSize: v('text-md'),
      fontWeight: v('weight-semibold'),
      lineHeight: '24px', // bersaglio ≥ 24 px (WCAG 2.5.8) per il link del titolo
      color: v('text'),
    },
    albumVersion: { ...ellipsis, fontSize: v('text-xs'), fontWeight: v('weight-medium'), color: v('text-muted') },
    albumSubtitle: {
      ...ellipsis,
      display: 'block',
      fontSize: v('text-sm'),
      lineHeight: '24px', // bersaglio ≥ 24 px (WCAG 2.5.8) per il link dell'artista
      color: v('text-secondary'),
      // link inline (più artisti restano su una riga con l'ellissi), area cliccabile alta 24 px col padding
      '& a': { color: 'inherit', display: 'inline', padding: '4px 0', lineHeight: '16px' },
      '& > *': { display: 'inline' },
      '& a:hover': { color: v('text'), textDecoration: 'underline', textUnderlineOffset: '3px' },
    },
    albumArtistName: { fontSize: v('text-sm') },
    missingAlbum: { opacity: 0.4 },
  },

  // ── Dettaglio album ──
  NDAlbumDetails: {
    root: {
      ...heroCard,
      '@media (min-width:600px)': { padding: sp(8), minWidth: 0 },
      '@media (max-width:599.95px)': { padding: sp(4), minWidth: 0, borderRadius: v('radius-lg') },
    },
    cardContents: { alignItems: 'flex-end', gap: sp(8), '@media (max-width:599.95px)': { gap: sp(4), alignItems: 'center' } },
    coverParent: {
      ...heroCover,
      '@media (min-width:1280px)': { width: 232, height: 232, minWidth: 232 },
    },
    cover: { objectFit: 'cover', transition: tr('transform, opacity', 'slow'), [hover]: { '&:hover': { transform: 'scale(1.03)' } } },
    details: { minWidth: 0 },
    content: { padding: '0 !important' },
    recordName: {
      ...displayTitle,
      display: 'flex',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: sp(2),
      marginBottom: sp(1),
      '@media (max-width:599.95px)': { fontSize: v('text-2xl') },
    },
    recordArtist: {
      fontSize: v('text-lg'),
      fontWeight: v('weight-semibold'),
      color: v('text-secondary'),
      lineHeight: v('leading-snug'),
      '& a': { color: v('accent-text'), fontWeight: v('weight-semibold') },
      '& a:hover': { textDecoration: 'underline', textUnderlineOffset: '3px' },
      '&:empty': { display: 'none' },
    },
    recordMeta: {
      marginTop: sp(2),
      fontSize: v('text-sm'),
      fontWeight: v('weight-medium'),
      color: v('text-muted'),
      fontVariantNumeric: 'tabular-nums',
    },
    loveButton: { top: 0, left: 0 },
    genreList: { marginTop: sp(4), '& .MuiChip-root': { margin: `0 ${sp(2)} ${sp(2)} 0` } },
    externalLinks: { marginTop: sp(2), '& .MuiIconButton-root': { color: v('text-muted') } },
    notes: { marginTop: sp(4), color: v('text-secondary'), fontSize: v('text-sm'), lineHeight: v('leading-normal') },
  },
  NDAlbumShow: { albumActions: musicActions },
  NDPlaylistShow: { playlistActions: musicActions },
  NDArtistShow: {
    actions: musicActions,
    actionsContainer: { paddingTop: sp(2), paddingLeft: 0, '@media (max-width:599.95px)': { padding: 0 } },
  },

  // ── Dettaglio playlist ──
  NDPlaylistDetails: {
    root: { ...heroCard, '@media (min-width:600px)': { padding: sp(8) } },
    cardContents: { alignItems: 'flex-end', gap: sp(8), '@media (max-width:599.95px)': { gap: sp(4) } },
    coverParent: heroCover,
    cover: { objectFit: 'cover' },
    content: { padding: '0 !important' },
    title: { ...displayTitle, '@media (max-width:599.95px)': { fontSize: v('text-2xl') } },
    titleRow: { display: 'flex', alignItems: 'center', gap: sp(2) },
    details: { marginTop: sp(2), fontSize: v('text-sm'), color: v('text-muted'), fontWeight: v('weight-medium') },
    stats: { color: v('text-muted') },
    loveButton: { top: 0 },
  },

  // ── Dettaglio artista ──
  NDDesktopArtistDetails: {
    // struttura: div.root > Card.artistDetail (la card vera) > Card.artistImage + div.details
    root: { padding: 0 },
    artistDetail: {
      ...heroCard,
      padding: sp(8),
      gap: sp(8),
      alignItems: 'center',
      minHeight: 0,
    },
    artistImage: {
      width: 192,
      minWidth: 192,
      height: 192,
      minHeight: 192,
      borderRadius: '50%',
      backgroundColor: v('surface-3'),
      boxShadow: v('shadow-4'),
      overflow: 'hidden',
    },
    cover: { width: '100%', height: '100%', borderRadius: '50%', transition: tr('transform', 'slow'), [hover]: { '&:hover': { transform: 'scale(1.03)' } } },
    content: { padding: '0 !important' },
    artistName: { ...displayTitle, display: 'flex', alignItems: 'center', gap: sp(2) },
    biography: { marginTop: sp(3), minHeight: 0, color: v('text-secondary'), fontSize: v('text-sm'), lineHeight: v('leading-normal') },
    rating: { marginTop: sp(1) },
    loveButton: { top: 0, left: 0 },
    button: { marginLeft: 0, marginTop: sp(2), '& .MuiIconButton-root': { color: v('text-muted') } },
  },
  NDMobileArtistDetails: {
    root: { borderRadius: v('radius-lg'), overflow: 'hidden' },
    bgContainer: { width: '100%', backgroundImage: `linear-gradient(to bottom, transparent 0%, ${v('bg')} 100%) !important` },
    artistName: { ...displayTitle, fontSize: v('text-2xl'), textShadow: v('shadow-2') },
    biography: { color: v('text-secondary'), '& p': { width: `calc(100vw - 2 * ${sp(6)})` } },
  },
  NDCollapsibleComment: {
    // il JSX usa una Typography "h6" per il commento: lo riportiamo a testo descrittivo
    commentBlock: {
      marginTop: sp(3),
      color: v('text-secondary'),
      '& .MuiTypography-root': { fontSize: v('text-md'), fontWeight: v('weight-regular'), lineHeight: v('leading-normal'), letterSpacing: 0, color: 'inherit' },
    },
  },

  // ── Piccoli elementi condivisi ──
  NDLoveButton: {
    love: {
      color: v('text-muted'),
      transition: `color ${v('dur-fast')} ${v('ease-standard')}, transform ${v('dur-base')} ${v('ease-spring')}`,
      '&:active': { transform: 'scale(1.2)' },
      // pieno = preferito: l'icona piena lo distingue anche senza colore
      '&.MuiIconButton-colorPrimary': { color: v('accent') },
    },
  },
  NDQualityInfo: {
    chip: {
      height: 20,
      borderRadius: v('radius-sm'),
      backgroundColor: 'transparent',
      boxShadow: hairline('border'),
      color: v('text-muted'),
      fontSize: v('text-2xs'),
      fontWeight: v('weight-semibold'),
      letterSpacing: '0.04em',
      '& .MuiChip-label': { padding: `0 ${sp(1.5)}` },
    },
  },
  // tooltip dei titoli troncati: stesso aspetto di MuiTooltip (overlays.js)
  NDOverflowTooltip: {
    tooltip: { backgroundColor: v('tooltip-bg'), color: v('tooltip-text'), fontSize: v('text-xs'), fontWeight: v('weight-medium'), borderRadius: v('radius-sm'), boxShadow: v('shadow-2') },
  },
  RaChipField: { chip: { margin: `0 ${sp(2)} ${sp(2)} 0` } },
  RaSingleFieldList: { root: { gap: 0, marginTop: 0, marginBottom: 0 } },

  // Liste semplici (mobile)
  RaSimpleList: {
    link: { color: 'inherit' },
    tertiary: { color: v('text-muted'), fontVariantNumeric: 'tabular-nums', opacity: 1 },
  },
  RaSongSimpleList: {
    listItem: { borderRadius: v('radius-md'), padding: `${sp(2)} ${sp(2)}` },
    title: { ...ellipsis, color: v('text'), fontWeight: v('weight-medium') },
    secondary: { color: v('text-muted') },
    artist: { color: v('text-secondary') },
    timeStamp: { color: v('text-muted'), fontVariantNumeric: 'tabular-nums' },
    rightIcon: { color: v('text-muted') },
  },
  RaArtistSimpleList: {
    listItem: { borderRadius: v('radius-md') },
    title: { ...ellipsis, color: v('text'), fontWeight: v('weight-medium') },
    rightIcon: { color: v('text-muted') },
  },
  MuiGridListTileBar: {
    root: { fontFamily: 'inherit' },
    title: { ...overline },
  },
})
