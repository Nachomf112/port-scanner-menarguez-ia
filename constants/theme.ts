export const colors = {
  background: '#000000',
  surface: 'rgba(20, 20, 20, 0.8)',
  surfaceLight: 'rgba(30, 30, 30, 0.9)',
  primary: '#00ff41',
  primaryDark: '#00cc34',
  accent: '#00ff41',
  text: '#ffffff',
  textSecondary: '#a0a0a0',
  border: 'rgba(0, 255, 65, 0.3)',
  error: '#ff3b30',
  warning: '#ff9500',
  success: '#00ff41',
  overlay: 'rgba(0, 0, 0, 0.85)',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

export const borderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
};

export const typography = {
  sizes: {
    xxl: 32,
    xl: 24,
    lg: 20,
    md: 16,
    sm: 14,
    xs: 12,
  },
  title: {
    fontFamily: 'monospace',
    fontSize: 24,
    fontWeight: 'bold' as const,
    color: colors.primary,
  },
  heading: {
    fontFamily: 'monospace',
    fontSize: 18,
    fontWeight: 'bold' as const,
    color: colors.text,
  },
  body: {
    fontSize: 14,
    color: colors.text,
  },
  caption: {
    fontSize: 12,
    color: colors.textSecondary,
  },
};
