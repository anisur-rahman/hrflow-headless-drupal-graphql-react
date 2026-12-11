import { useId, useRef, useState } from 'react';
import { Box, Button, LinearProgress, Stack, Typography } from '@mui/material';
import { Paperclip, Upload, X } from 'lucide-react';
import { uploadFile, validateFile, ALLOWED_EXTENSIONS, type UploadedFile } from '@/services/upload';
import { formatBytes } from '@/utils/format';

interface FileUploadProps {
  label: string;
  value?: UploadedFile | null;
  onChange: (file: UploadedFile | null) => void;
  error?: string;
  required?: boolean;
}

/**
 * Accessible single-file upload. Files go straight to Drupal private
 * storage; only the returned file id is kept in form state.
 */
export function FileUpload({ label, value, onChange, error, required }: FileUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const message = localError ?? error;

  const handle = async (file: File | undefined) => {
    if (!file) return;
    const problem = validateFile(file);
    if (problem) {
      setLocalError(problem);
      return;
    }
    setLocalError(null);
    setBusy(true);
    try {
      onChange(await uploadFile(file));
    } catch (e) {
      setLocalError(e instanceof Error ? e.message : 'Upload failed.');
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <Box
      sx={{
        border: 1,
        borderStyle: 'dashed',
        borderColor: message ? 'error.main' : 'divider',
        borderRadius: 2,
        p: 2,
      }}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        handle(e.dataTransfer.files[0]);
      }}
    >
      <Typography component="label" htmlFor={id} sx={{ fontWeight: 600, display: 'block', mb: 1 }}>
        {label}
        {required && ' *'}
      </Typography>
      <input
        ref={inputRef}
        id={id}
        type="file"
        hidden
        accept={ALLOWED_EXTENSIONS.map((e) => `.${e}`).join(',')}
        onChange={(e) => handle(e.target.files?.[0])}
        aria-describedby={`${id}-help`}
      />
      {value ? (
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <Paperclip size={16} aria-hidden />
          <Typography variant="body2" sx={{ flex: 1, minWidth: 0 }} noWrap>
            {value.name} ({formatBytes(value.size)})
          </Typography>
          <Button
            size="small"
            startIcon={<X size={14} />}
            onClick={() => onChange(null)}
            aria-label={`Remove ${value.name}`}
          >
            Remove
          </Button>
        </Stack>
      ) : (
        <Button
          variant="outlined"
          startIcon={<Upload size={16} />}
          onClick={() => inputRef.current?.click()}
          disabled={busy}
        >
          {busy ? 'Uploading…' : 'Choose file'}
        </Button>
      )}
      {busy && <LinearProgress sx={{ mt: 1 }} aria-label="Uploading" />}
      <Typography
        id={`${id}-help`}
        variant="caption"
        color={message ? 'error' : 'text.secondary'}
        sx={{ display: 'block', mt: 1 }}
        role={message ? 'alert' : undefined}
      >
        {message ?? `PDF, PNG, JPG, DOCX or TXT up to 10 MB. You can also drop a file here.`}
      </Typography>
    </Box>
  );
}
