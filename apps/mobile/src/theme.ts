/** Minimal design tokens for app chrome (distinct from wallpaper tokens). */
export const theme = {
  colors: {
    bg: '#0e0e12',
    surface: '#1a1a22',
    text: '#f4f1ea',
    muted: '#9a96a6',
    accent: '#c8a96a',
    danger: '#e2603f',
    border: '#2c2c38',
  },
  space: (n: number) => n * 8,
  radius: 14,
} as const;
