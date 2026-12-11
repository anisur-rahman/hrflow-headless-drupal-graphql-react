import { Chip, type ChipProps } from '@mui/material';
import { humanize } from '@/utils/format';

const COLORS: Record<string, ChipProps['color']> = {
  ACTIVE: 'success',
  APPROVED: 'success',
  HIRED: 'success',
  OPEN: 'success',
  PENDING: 'warning',
  SUBMITTED: 'warning',
  ON_LEAVE: 'info',
  INTERVIEW: 'info',
  OFFER: 'info',
  SCREENING: 'info',
  DRAFT: 'default',
  APPLIED: 'default',
  CLOSED: 'default',
  CANCELLED: 'default',
  WAIVED: 'default',
  TERMINATED: 'default',
  INACTIVE: 'default',
  REJECTED: 'error',
};

/** Status badge. Text is always shown so color is never the only cue. */
export function StatusChip({ status, size = 'small' }: { status: string; size?: ChipProps['size'] }) {
  return <Chip size={size} label={humanize(status)} color={COLORS[status] ?? 'default'} variant="outlined" />;
}
