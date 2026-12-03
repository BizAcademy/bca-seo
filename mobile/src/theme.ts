import { Platform, type TextStyle } from 'react-native';

/** Identité BCA SEO : bleu, vert, blanc. */
export const colors = {
  blue: '#0B4F8C',
  blueDark: '#083B69',
  blueSoft: '#E9F1F9',
  green: '#12804F',
  greenDark: '#0C6440',
  greenSoft: '#E5F3EB',
  white: '#FFFFFF',
  ink: '#0F1B2B',
  muted: '#5B6878',
  line: '#DCE3EB',
  surface: '#F4F7FA',
  danger: '#B42318',
  dangerSoft: '#FDECEA',
  warning: '#8A5A00',
  warningSoft: '#FFF3D6',
} as const;

export const radius = { sm: 4, md: 6, lg: 10 } as const;

/** Échelle d'espacement sur une base de 4 px. */
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const MAX_WIDTH = 880;

const family = Platform.select({ web: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif' });

export const type = {
  display: { fontFamily: family, fontSize: 26, lineHeight: 32, fontWeight: '700', color: colors.ink, letterSpacing: -0.3 },
  title: { fontFamily: family, fontSize: 20, lineHeight: 26, fontWeight: '700', color: colors.ink },
  heading: { fontFamily: family, fontSize: 16, lineHeight: 22, fontWeight: '700', color: colors.ink },
  body: { fontFamily: family, fontSize: 15, lineHeight: 22, color: colors.ink },
  small: { fontFamily: family, fontSize: 13, lineHeight: 18, color: colors.muted },
  label: { fontFamily: family, fontSize: 13, lineHeight: 18, fontWeight: '600', color: colors.ink },
} satisfies Record<string, TextStyle>;
