import { Alert, Snackbar } from '@mui/material';
import { useToastStore } from '@/stores/toastStore';

/** Renders the most recent toast. Uses role=status/alert via MUI Alert. */
export function Toaster() {
  const { toasts, dismiss } = useToastStore();
  const current = toasts[toasts.length - 1];
  return (
    <Snackbar
      key={current?.id}
      open={!!current}
      autoHideDuration={current?.severity === 'error' ? 8000 : 4000}
      onClose={(_, reason) => reason !== 'clickaway' && current && dismiss(current.id)}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
    >
      {current ? (
        <Alert
          severity={current.severity}
          variant="filled"
          onClose={() => dismiss(current.id)}
          sx={{ minWidth: 280 }}
        >
          {current.message}
        </Alert>
      ) : undefined}
    </Snackbar>
  );
}
