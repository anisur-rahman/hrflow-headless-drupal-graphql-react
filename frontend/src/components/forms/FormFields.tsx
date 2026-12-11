import { Controller, type Control, type FieldValues, type Path } from 'react-hook-form';
import { MenuItem, TextField, type TextFieldProps } from '@mui/material';

type BaseProps<T extends FieldValues> = {
  name: Path<T>;
  control: Control<T>;
  label: string;
  /** Server-side error for this field (from extensions.fieldErrors). */
  serverError?: string;
} & Omit<TextFieldProps, 'name' | 'label'>;

/** Text input bound to React Hook Form with accessible error text. */
export function FormTextField<T extends FieldValues>({
  name,
  control,
  label,
  serverError,
  ...rest
}: BaseProps<T>) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <TextField
          {...rest}
          {...field}
          value={field.value ?? ''}
          label={label}
          error={!!fieldState.error || !!serverError}
          helperText={fieldState.error?.message ?? serverError ?? rest.helperText}
          slotProps={{
            ...rest.slotProps,
            inputLabel: rest.type === 'date' || rest.type === 'datetime-local' ? { shrink: true } : undefined,
          }}
        />
      )}
    />
  );
}

export interface Option {
  value: string;
  label: string;
}

/** Select bound to React Hook Form. */
export function FormSelect<T extends FieldValues>({
  name,
  control,
  label,
  options,
  emptyLabel,
  serverError,
  ...rest
}: BaseProps<T> & { options: Option[]; emptyLabel?: string }) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <TextField
          {...rest}
          {...field}
          value={field.value ?? ''}
          select
          label={label}
          error={!!fieldState.error || !!serverError}
          helperText={fieldState.error?.message ?? serverError ?? rest.helperText}
        >
          {emptyLabel !== undefined && <MenuItem value="">{emptyLabel}</MenuItem>}
          {options.map((o) => (
            <MenuItem key={o.value} value={o.value}>
              {o.label}
            </MenuItem>
          ))}
        </TextField>
      )}
    />
  );
}
