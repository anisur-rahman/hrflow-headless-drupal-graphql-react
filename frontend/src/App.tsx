import { useMemo } from 'react';
import { ApolloProvider } from '@apollo/client';
import { RouterProvider } from 'react-router';
import { CssBaseline, ThemeProvider, useMediaQuery } from '@mui/material';
import { apolloClient } from '@/services/apolloClient';
import { AuthProvider } from '@/features/auth/AuthContext';
import { Toaster } from '@/components/common/Toaster';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { buildTheme } from '@/theme/theme';
import { useUiStore } from '@/stores/uiStore';
import { router } from '@/routes/router';

export default function App() {
  const colorMode = useUiStore((s) => s.colorMode);
  const prefersDark = useMediaQuery('(prefers-color-scheme: dark)');
  const mode = colorMode === 'system' ? (prefersDark ? 'dark' : 'light') : colorMode;
  const theme = useMemo(() => buildTheme(mode), [mode]);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline enableColorScheme />
      <ErrorBoundary>
        <ApolloProvider client={apolloClient}>
          <AuthProvider>
            <RouterProvider router={router} />
            <Toaster />
          </AuthProvider>
        </ApolloProvider>
      </ErrorBoundary>
    </ThemeProvider>
  );
}
