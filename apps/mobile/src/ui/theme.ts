export const theme = {
  colors: {
    // Apple VisionOS / iOS Dark System Palette
    background: '#08090d',
    backgroundSecondary: '#12141c',
    surface: 'rgba(255, 255, 255, 0.06)',
    surfaceHover: 'rgba(255, 255, 255, 0.10)',
    surfaceSubtle: 'rgba(255, 255, 255, 0.03)',
    
    // Spatial Glass Tokens
    glass: 'rgba(22, 27, 44, 0.72)',
    glassElevated: 'rgba(28, 35, 58, 0.85)',
    glassBorder: 'rgba(255, 255, 255, 0.12)',
    glassBorderHighlight: 'rgba(255, 255, 255, 0.28)',
    
    // Apple iOS System Accents
    accent: '#0A84FF',          // Apple System Blue (Dark)
    accentHover: '#0071E3',
    accentMuted: 'rgba(10, 132, 255, 0.15)',
    accentGlow: 'rgba(10, 132, 255, 0.35)',
    
    navGreen: '#30D158',        // Apple Navigation Green (turn banner)
    navGreenGlow: 'rgba(48, 209, 88, 0.35)',
    
    text: '#FFFFFF',
    textSecondary: 'rgba(255, 255, 255, 0.65)',
    textMuted: 'rgba(255, 255, 255, 0.40)',
    
    error: '#FF453A',           // Apple System Red
    warning: '#FF9F0A',         // Apple System Orange
    success: '#30D158',         // Apple System Green
    
    cardBorder: 'rgba(255, 255, 255, 0.10)',
    sheetHandle: 'rgba(255, 255, 255, 0.25)',
  },
  gradients: {
    background: ['#07080c', '#0f1322', '#090b14'] as const,
    glass: ['rgba(255, 255, 255, 0.09)', 'rgba(255, 255, 255, 0.03)'] as const,
    glassElevated: ['rgba(255, 255, 255, 0.14)', 'rgba(255, 255, 255, 0.05)'] as const,
    accent: ['#0A84FF', '#0066CC'] as const,
    navGreen: ['#30D158', '#248A3D'] as const,
    turnHeader: ['rgba(20, 32, 24, 0.90)', 'rgba(14, 24, 18, 0.85)'] as const,
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 14,
    lg: 20,
    xl: 28,
    xxl: 36,
  },
  radius: {
    sm: 10,
    md: 16,
    lg: 24,
    xl: 32,
    pill: 999,
  },
  shadow: {
    glass: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.35,
      shadowRadius: 24,
      elevation: 6,
    },
    glassElevated: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 16 },
      shadowOpacity: 0.50,
      shadowRadius: 36,
      elevation: 12,
    },
    accentGlow: {
      shadowColor: '#0A84FF',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.35,
      shadowRadius: 16,
      elevation: 8,
    },
  },
  typography: {
    largeTitle: { fontSize: 34, fontWeight: '800' as const, letterSpacing: 0.37 },
    title: { fontSize: 24, fontWeight: '700' as const, letterSpacing: 0.35 },
    headline: { fontSize: 18, fontWeight: '600' as const, letterSpacing: -0.4 },
    body: { fontSize: 16, fontWeight: '400' as const, lineHeight: 22 },
    callout: { fontSize: 14, fontWeight: '500' as const },
    subheadline: { fontSize: 13, fontWeight: '500' as const, color: 'rgba(255,255,255,0.65)' },
    caption: { fontSize: 11, fontWeight: '600' as const, letterSpacing: 0.5, textTransform: 'uppercase' as const },
    distanceHero: { fontSize: 44, fontWeight: '800' as const, letterSpacing: -1 },
  },
} as const;

export const highContrastTheme = {
  ...theme,
  colors: {
    ...theme.colors,
    background: '#000000',
    backgroundSecondary: '#111111',
    surface: '#000000',
    surfaceSubtle: '#111111',
    glass: '#000000',
    glassElevated: '#111111',
    glassBorder: '#ffffff',
    glassBorderHighlight: '#ffff00',
    accent: '#ffff00',
    accentMuted: '#222200',
    accentGlow: 'rgba(255, 255, 0, 0.45)',
    navGreen: '#00ff66',
    navGreenGlow: 'rgba(0, 255, 102, 0.45)',
    text: '#ffffff',
    textSecondary: '#eeeeee',
    textMuted: '#cccccc',
    cardBorder: '#ffffff',
    sheetHandle: '#ffffff',
  },
  gradients: {
    ...theme.gradients,
    background: ['#000000', '#0a0a0a', '#000000'] as const,
    glass: ['#111111', '#111111'] as const,
    glassElevated: ['#1a1a1a', '#1a1a1a'] as const,
    accent: ['#ffff00', '#ffff00'] as const,
    navGreen: ['#00ff66', '#00cc55'] as const,
    turnHeader: ['#002200', '#001100'] as const,
  },
} as const;

export type Theme = typeof theme;
