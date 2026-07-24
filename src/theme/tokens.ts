export const colors = {
  brand: '#7A1F2B',
  brandDark: '#56131D',
  gold: '#C9973E',
  goldSoft: '#F3E3BF',
  canvas: '#F7F3EC',
  surface: '#FFFCF7',
  raised: '#FFFFFF',
  muted: '#EFE7DB',
  text: '#241B18',
  textSecondary: '#6B5C56',
  inverse: '#FFFFFF',
  border: '#DED4C7',
  success: '#3B7A57',
  error: '#B3261E',
  overlay: 'rgba(36, 27, 24, 0.48)',
  shadow: 'rgba(36, 27, 24, 0.14)',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const radii = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 22,
  round: 999,
} as const;

export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semiBold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;

export const typeScale = {
  display: { fontFamily: fonts.bold, fontSize: 32, lineHeight: 40, letterSpacing: -0.5 },
  heading1: { fontFamily: fonts.bold, fontSize: 24, lineHeight: 32, letterSpacing: -0.2 },
  heading2: { fontFamily: fonts.semiBold, fontSize: 20, lineHeight: 28 },
  title: { fontFamily: fonts.semiBold, fontSize: 16, lineHeight: 24 },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22 },
  bodyMedium: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 22 },
  label: { fontFamily: fonts.semiBold, fontSize: 13, lineHeight: 18, letterSpacing: 0.1 },
  caption: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 16, letterSpacing: 0.1 },
} as const;

export const shadow = {
  shadowColor: colors.shadow,
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 1,
  shadowRadius: 12,
  elevation: 4,
} as const;

