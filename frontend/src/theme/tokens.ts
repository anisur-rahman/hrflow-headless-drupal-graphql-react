/**
 * Design tokens. Navy / black / white / gray palette with one accent.
 * Every component reads colors from the MUI theme built from these tokens,
 * so light and dark mode stay consistent.
 */
export const tokens = {
  navy: { 900: '#0b1730', 800: '#0f1f3d', 700: '#16305c', 600: '#1f427d', 500: '#2b5aa6', 100: '#e3ebf8' },
  gray: {
    950: '#0b0d12',
    900: '#12151c',
    850: '#181c25',
    800: '#202532',
    700: '#353c4c',
    500: '#6b7385',
    300: '#c9ced8',
    200: '#e1e4ea',
    100: '#f1f3f6',
    50: '#f8f9fb',
  },
  success: '#1e7d4f',
  warning: '#9a5b00',
  error: '#b42318',
  info: '#2b5aa6',
  radius: 10,
  sidebarWidth: 264,
  sidebarCollapsedWidth: 76,
  font: '"Inter", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
} as const;

/** Categorical chart colors (validated for contrast on light and dark). */
export const chartColors = [
  '#2b5aa6',
  '#1e7d4f',
  '#c2410c',
  '#7c3aed',
  '#0e7490',
  '#be185d',
  '#4d7c0f',
  '#64748b',
];
