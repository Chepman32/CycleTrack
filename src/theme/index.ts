import { useColorScheme } from 'react-native';
import { colors, ColorScheme, ColorName } from './colors';
import { useStore } from '../store';

export { colors };

export const useTheme = () => {
  const systemColorScheme = useColorScheme();
  const themeMode = useStore((state) => state.theme);

  const colorScheme: ColorScheme =
    themeMode === 'auto'
      ? (systemColorScheme as ColorScheme) || 'light'
      : themeMode;

  return {
    colors: colors[colorScheme],
    colorScheme,
    isDark: colorScheme === 'dark',
  };
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const borderRadius = {
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  full: 9999,
};

export const typography = {
  sizes: {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 18,
    xl: 20,
    xxl: 24,
    xxxl: 32,
  },
  weights: {
    regular: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
  },
  lineHeights: {
    tight: 1.2,
    normal: 1.5,
    relaxed: 1.75,
  },
};

export const shadows = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
  },
  xl: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
  },
};

export const animations = {
  spring: {
    stiffness: 240,
    damping: 18,
    mass: 1,
  },
  springBouncy: {
    stiffness: 180,
    damping: 14,
    mass: 1,
  },
  timing: {
    duration: 260,
  },
  timingFast: {
    duration: 150,
  },
  timingSlow: {
    duration: 400,
  },
};
