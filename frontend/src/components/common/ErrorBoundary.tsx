import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Alert, AlertTitle, Box, Button } from '@mui/material';

interface State {
  error: Error | null;
}

/** Catches render errors so one broken widget cannot blank the whole app. */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unhandled UI error', error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return (
        <Box sx={{ p: 3 }}>
          <Alert
            severity="error"
            action={
              <Button color="inherit" onClick={() => this.setState({ error: null })}>
                Try again
              </Button>
            }
          >
            <AlertTitle>Something went wrong</AlertTitle>
            This part of the page failed to load. Try again or reload the page.
          </Alert>
        </Box>
      );
    }
    return this.props.children;
  }
}
