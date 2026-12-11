import { Avatar, type AvatarProps } from '@mui/material';
import { initials } from '@/utils/format';

const PALETTE = ['#1f427d', '#1e7d4f', '#9a3412', '#6d28d9', '#0e7490', '#9d174d', '#3f6212', '#475569'];

export function PersonAvatar({ name, size = 36, ...rest }: { name: string; size?: number } & AvatarProps) {
  const color = PALETTE[[...name].reduce((sum, c) => sum + c.charCodeAt(0), 0) % PALETTE.length];
  return (
    <Avatar
      {...rest}
      sx={{
        width: size,
        height: size,
        fontSize: size * 0.4,
        fontWeight: 600,
        bgcolor: color,
        color: '#fff',
        ...rest.sx,
      }}
      aria-hidden
    >
      {initials(name)}
    </Avatar>
  );
}
