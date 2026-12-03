import type { TextStyle } from 'react-native';

/**
 * Palette de la maquette BCA SEO : bleu « royal », vert, blanc,
 * fond blanc bleuté qui vire au vert pâle sur l'accueil.
 */
export const brand = {
  accent: '#4144E7',
  accentPressed: '#3235C7',
  accentSoft: '#E1E2FC',
  accentPale: '#F1F2FE',
  ink: '#101828',
  text: '#4B5565',
  muted: '#8A94A6',
  placeholder: '#98A2B3',
  line: '#E3E7EE',
  track: '#E6E9EF',
  bgTop: '#F8F9FF',
  bgBottom: '#ECFBF1',
  green: '#12804F',
  greenSoft: '#EAF8EF',
  greenLine: '#B9E3C8',
  errorSoft: '#FFF1EC',
  error: '#C4320A',
} as const;

/** Couleurs des écrans de l'application (mêmes teintes que la maquette). */
export const colors = {
  blue: brand.accent,
  blueDark: brand.accentPressed,
  blueSoft: brand.accentPale,
  blueLine: brand.accentSoft,
  green: brand.green,
  greenDark: '#0C6440',
  greenSoft: brand.greenSoft,
  greenLine: brand.greenLine,
  white: '#FFFFFF',
  ink: brand.ink,
  text: brand.text,
  /** Texte secondaire : reste lisible (contraste ≥ 4,5:1 sur blanc). */
  muted: '#667085',
  placeholder: brand.placeholder,
  line: brand.line,
  /** Fond des pages, sous les cartes blanches. */
  page: '#F6F7FC',
  surface: '#F2F4F8',
  danger: brand.error,
  dangerSoft: brand.errorSoft,
  dangerLine: '#F7CDBE',
  warning: '#8A5A00',
  warningSoft: '#FFF3D6',
} as const;

/** Noms des polices chargées dans app/_layout.tsx. */
export const fonts = {
  regular: 'Outfit_400Regular',
  medium: 'Outfit_500Medium',
  semibold: 'Outfit_600SemiBold',
  bold: 'Outfit_700Bold',
  extrabold: 'Outfit_800ExtraBold',
} as const;

export const radius = { sm: 8, md: 12, lg: 18, pill: 999 } as const;

/** Échelle d'espacement sur une base de 4 px. */
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

/** Ombres douces des cartes et boutons (même rendu sur web, iOS et Android). */
export const shadow = {
  card: '0px 6px 20px rgba(16, 24, 40, 0.05)',
  raised: '0px 10px 28px rgba(65, 68, 231, 0.10)',
} as const;

export const MAX_WIDTH = 880;

// Avec une police personnalisée, la graisse vient du nom de la police et non de fontWeight.
export const type = {
  display: { fontFamily: fonts.bold, fontSize: 26, lineHeight: 32, color: colors.ink, letterSpacing: -0.3 },
  title: { fontFamily: fonts.semibold, fontSize: 21, lineHeight: 28, color: colors.ink, letterSpacing: -0.2 },
  heading: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 22, color: colors.ink },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, color: colors.ink },
  small: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: colors.muted },
  label: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 18, color: colors.ink },
} satisfies Record<string, TextStyle>;
