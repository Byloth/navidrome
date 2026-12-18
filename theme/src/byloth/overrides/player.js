// Parti React del player (titolo, qualità) e pagina di login.
// Il DOM del player vero e proprio (navidrome-music-player) si stilizza in stylesheet.js.
import { v, sp, tr, ellipsis, hairline, glass } from '../css'

export default ({ cssVarsJss }) => ({
  NDAudioPlayer: {
    audioTitle: {
      color: v('text'),
      textDecoration: 'none',
      fontSize: v('text-md'),
      lineHeight: v('leading-snug'),
      borderRadius: v('radius-xs'),
      '&:hover .songTitle': { textDecoration: 'underline', textUnderlineOffset: '3px' },
    },
    songTitle: { ...ellipsis, fontWeight: v('weight-semibold'), color: v('text') },
    songInfo: {
      ...ellipsis,
      marginTop: 2,
      fontSize: v('text-xs'),
      color: v('text-secondary'),
      fontWeight: v('weight-regular'),
    },
    songAlbum: { fontStyle: 'normal', fontSize: v('text-xs') },
    qualityInfo: { marginLeft: sp(2), transition: tr('opacity', 'base') },
  },

  NDLogin: {
    main: {
      ...cssVarsJss, // come RaLayout.root: variabili disponibili dal primo fotogramma
      position: 'relative',
      justifyContent: 'center',
      backgroundColor: v('bg'),
      // l'immagine di sfondo di Navidrome resta nitida (richiesta utente): solo una vignettatura leggera
      // ai bordi; il vetro sfocato è la card del form
      '&::before': {
        content: '""',
        position: 'absolute',
        inset: 0,
        background: `radial-gradient(120% 90% at 50% 50%, transparent 40%, ${v('scrim')} 100%)`,
        pointerEvents: 'none',
      },
    },
    card: {
      position: 'relative',
      boxSizing: 'border-box',
      width: 380,
      maxWidth: `calc(100vw - ${sp(8)})`,
      minWidth: 0,
      marginTop: 0,
      padding: `${sp(8)} ${sp(6)} ${sp(6)}`,
      borderRadius: v('radius-xl'),
      // vetro come tutti i popup: semitrasparente e sfocato sopra la foto
      backgroundColor: v('glass-overlay'),
      backdropFilter: 'blur(24px) saturate(1.4)',
      WebkitBackdropFilter: 'blur(24px) saturate(1.4)',
      boxShadow: `${v('shadow-4')}, ${hairline('border')}`,
      animation: `by-enter-up ${v('dur-slower')} ${v('ease-enter')} both`,
    },
    avatar: { margin: 0, marginTop: 0, marginBottom: sp(4), display: 'flex', justifyContent: 'center' },
    icon: { width: 64, height: 64, filter: `drop-shadow(0 6px 18px ${v('accent-glow')})` },
    systemName: {
      marginTop: 0,
      marginBottom: sp(1),
      fontSize: v('text-2xl'),
      fontWeight: v('weight-bold'),
      letterSpacing: v('tracking-tight'),
      color: v('text'),
      textAlign: 'center',
    },
    systemNameLink: { color: v('text'), textDecoration: 'none' },
    welcome: { color: v('text-secondary'), textAlign: 'center', marginTop: sp(2), fontSize: v('text-sm') },
    message: { color: v('text-muted'), textAlign: 'center' },
    form: { padding: `${sp(4)} 0 0` },
    // TextField "standard" (scelto dal JSX) reso come campo pieno, coerente con il resto dell'app
    input: {
      marginTop: sp(4),
      '& .MuiInputLabel-formControl': { zIndex: 1, pointerEvents: 'none', transform: `translate(${sp(3)}, calc(20px + (44px - 14px) / 2)) scale(1)` /* margine 20 + campo 44, label 14: centrata */, color: v('text-muted') },
      '& .MuiInputLabel-shrink': { transform: 'translate(0, -2px) scale(0.8)', color: v('text-secondary'), fontWeight: v('weight-semibold') },
      '& .MuiInputLabel-shrink.Mui-focused': { color: v('accent-text') },
      '& .MuiInput-root': {
        marginTop: 20,
        height: 44,
        padding: `0 ${sp(3)}`,
        borderRadius: v('radius-md'),
        backgroundColor: v('bg-sunken'),
        boxShadow: hairline('border-strong'),
        transition: tr('box-shadow'),
        '&:before, &:after': { display: 'none' },
        '&:hover': { boxShadow: `inset 0 0 0 1px ${v('text-muted')}` },
        '&.Mui-focused': { boxShadow: `inset 0 0 0 2px ${v('accent')}` },
        '&.Mui-error': { boxShadow: `inset 0 0 0 2px ${v('danger')}` },
      },
    },
    actions: { padding: `${sp(6)} 0 0` },
    button: {
      height: 44,
      borderRadius: v('radius-pill'),
      fontSize: v('text-md'),
      fontWeight: v('weight-semibold'),
      boxShadow: 'none',
    },
  },
})
