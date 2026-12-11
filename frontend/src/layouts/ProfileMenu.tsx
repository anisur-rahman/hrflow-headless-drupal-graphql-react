import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Box, ButtonBase, Divider, ListItemIcon, Menu, MenuItem, Typography } from '@mui/material';
import { LogOut, Settings, User } from 'lucide-react';
import { visuallyHidden } from '@mui/utils';
import { useAuth } from '@/features/auth/useAuth';
import { PersonAvatar } from '@/components/common/PersonAvatar';
import { roleLabel } from '@/utils/format';

export function ProfileMenu() {
  const { viewer, logout } = useAuth();
  const navigate = useNavigate();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  if (!viewer) return null;
  const name = viewer.employee?.fullName ?? viewer.name;
  const role = viewer.roles.filter((r) => r !== 'employee')[0] ?? viewer.roles[0] ?? 'user';

  return (
    <>
      <ButtonBase
        onClick={(e) => setAnchor(e.currentTarget)}
        aria-haspopup="menu"
        aria-expanded={!!anchor}
        sx={{ borderRadius: 2, p: 0.5, gap: 1.25, display: 'flex' }}
      >
        <PersonAvatar name={name} size={34} />
        <Box component="span" sx={visuallyHidden}>
          Account menu:
        </Box>
        <Box sx={{ textAlign: 'left', display: { xs: 'none', lg: 'block' } }}>
          <Typography variant="body2" sx={{ fontWeight: 600, lineHeight: 1.2 }}>
            {name}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {roleLabel(role)}
          </Typography>
        </Box>
      </ButtonBase>
      <Menu
        anchorEl={anchor}
        open={!!anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Box sx={{ px: 2, py: 1 }}>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {name}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {viewer.email}
          </Typography>
        </Box>
        <Divider />
        <MenuItem
          onClick={() => {
            setAnchor(null);
            navigate('/profile');
          }}
        >
          <ListItemIcon>
            <User size={18} />
          </ListItemIcon>
          My profile
        </MenuItem>
        <MenuItem
          onClick={() => {
            setAnchor(null);
            navigate('/profile#preferences');
          }}
        >
          <ListItemIcon>
            <Settings size={18} />
          </ListItemIcon>
          Preferences
        </MenuItem>
        <Divider />
        <MenuItem
          onClick={async () => {
            setAnchor(null);
            await logout();
            navigate('/login', { replace: true });
          }}
        >
          <ListItemIcon>
            <LogOut size={18} />
          </ListItemIcon>
          Sign out
        </MenuItem>
      </Menu>
    </>
  );
}
