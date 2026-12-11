import { useState, type ReactNode } from 'react';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  TextField,
} from '@mui/material';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description?: ReactNode;
  confirmLabel?: string;
  destructive?: boolean;
  /** Show a comment box; "required" forces a non-empty comment. */
  comment?: 'optional' | 'required';
  busy?: boolean;
  onConfirm: (comment: string) => void;
  onClose: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  destructive,
  comment,
  busy,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  const [text, setText] = useState('');
  const [touched, setTouched] = useState(false);
  const missing = comment === 'required' && text.trim() === '';

  const close = () => {
    setText('');
    setTouched(false);
    onClose();
  };

  return (
    <Dialog open={open} onClose={close} maxWidth="xs" fullWidth aria-labelledby="confirm-title">
      <DialogTitle id="confirm-title">{title}</DialogTitle>
      <DialogContent>
        {description && <DialogContentText sx={{ mb: comment ? 2 : 0 }}>{description}</DialogContentText>}
        {comment && (
          <TextField
            label={comment === 'required' ? 'Comment (required)' : 'Comment (optional)'}
            multiline
            minRows={3}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onBlur={() => setTouched(true)}
            error={touched && missing}
            helperText={touched && missing ? 'Please explain your decision.' : ' '}
            autoFocus
          />
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={close}>Cancel</Button>
        <Button
          variant="contained"
          color={destructive ? 'error' : 'primary'}
          disabled={busy}
          onClick={() => {
            setTouched(true);
            if (!missing) {
              onConfirm(text.trim());
              setText('');
              setTouched(false);
            }
          }}
        >
          {confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
