import { createTheme, type Theme } from '@mui/material/styles';
import { tokens } from './tokens';

export function buildTheme(mode: 'light' | 'dark'): Theme {
  const dark = mode === 'dark';
  return createTheme({
    palette: {
      mode,
      primary: { main: dark ? '#8fb3f0' : tokens.navy[800], contrastText: dark ? tokens.gray[950] : '#fff' },
      secondary: { main: dark ? tokens.gray[300] : tokens.gray[700] },
      success: { main: dark ? '#4ade80' : tokens.success },
      warning: { main: dark ? '#fbbf24' : tokens.warning },
      error: { main: dark ? '#f87171' : tokens.error },
      info: { main: dark ? '#93c5fd' : tokens.info },
      background: {
        default: dark ? tokens.gray[950] : tokens.gray[50],
        paper: dark ? tokens.gray[900] : '#ffffff',
      },
      text: {
        primary: dark ? '#f3f4f6' : tokens.gray[950],
        secondary: dark ? tokens.gray[300] : tokens.gray[700],
      },
      divider: dark ? tokens.gray[800] : tokens.gray[200],
    },
    shape: { borderRadius: tokens.radius },
    typography: {
      fontFamily: tokens.font,
      h1: { fontSize: '1.75rem', fontWeight: 700, letterSpacing: '-0.01em' },
      h2: { fontSize: '1.375rem', fontWeight: 650 },
      h3: { fontSize: '1.125rem', fontWeight: 600 },
      h4: { fontSize: '1rem', fontWeight: 600 },
      button: { textTransform: 'none', fontWeight: 600 },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          // Visible focus for keyboard users (WCAG 2.4.7 / 2.4.11).
          ':focus-visible': { outline: `3px solid ${dark ? '#8fb3f0' : tokens.navy[500]}`, outlineOffset: 2 },
          body: { WebkitFontSmoothing: 'antialiased' },
        },
      },
      MuiButton: { defaultProps: { disableElevation: true } },
      MuiPaper: {
        defaultProps: { elevation: 0 },
        styleOverrides: { root: { backgroundImage: 'none' } },
      },
      MuiCard: {
        defaultProps: { variant: 'outlined' },
      },
      MuiTextField: { defaultProps: { size: 'small', fullWidth: true } },
      MuiTableCell: {
        styleOverrides: {
          head: { fontWeight: 600, color: dark ? tokens.gray[300] : tokens.gray[700], whiteSpace: 'nowrap' },
        },
      },
      MuiChip: { styleOverrides: { root: { fontWeight: 600 } } },
      MuiTooltip: { defaultProps: { arrow: true } },
    },
  });
}
