export const colors = {
  light: {
    primary: '#FF6B9D',
    secondary: '#C44569',
    tertiary: '#A8E6CF',
    background: '#FFFFFF',
    surface: '#F5F5F5',
    surfaceElevated: '#FFFFFF',
    text: '#1A1A1A',
    textSecondary: '#666666',
    textTertiary: '#999999',
    border: '#E0E0E0',
    error: '#FF5252',
    success: '#4CAF50',
    warning: '#FFC107',
    info: '#2196F3',

    // Cycle-specific colors
    period: '#FF6B9D',
    fertile: '#A8E6CF',
    ovulation: '#FFD700',
    predicted: '#E8E8E8',

    // Flow levels
    flowSpotting: '#FFCCE0',
    flowLight: '#FF99C2',
    flowMedium: '#FF6B9D',
    flowHeavy: '#C44569',

    // Mood colors
    moodHappy: '#FFD700',
    moodSad: '#6495ED',
    moodAnxious: '#FF6347',
    moodCalm: '#A8E6CF',
    moodEnergetic: '#FFA500',
    moodStressed: '#DC143C',
  },
  dark: {
    primary: '#FF6B9D',
    secondary: '#E35D83',
    tertiary: '#8FD9B6',
    background: '#121212',
    surface: '#1E1E1E',
    surfaceElevated: '#2A2A2A',
    text: '#FFFFFF',
    textSecondary: '#B3B3B3',
    textTertiary: '#808080',
    border: '#333333',
    error: '#FF5252',
    success: '#4CAF50',
    warning: '#FFC107',
    info: '#2196F3',

    // Cycle-specific colors
    period: '#FF6B9D',
    fertile: '#8FD9B6',
    ovulation: '#FFD700',
    predicted: '#333333',

    // Flow levels
    flowSpotting: '#4D2633',
    flowLight: '#663344',
    flowMedium: '#FF6B9D',
    flowHeavy: '#C44569',

    // Mood colors
    moodHappy: '#FFD700',
    moodSad: '#6495ED',
    moodAnxious: '#FF6347',
    moodCalm: '#8FD9B6',
    moodEnergetic: '#FFA500',
    moodStressed: '#DC143C',
  },
};

export type ColorScheme = keyof typeof colors;
export type ColorName = keyof typeof colors.light;
