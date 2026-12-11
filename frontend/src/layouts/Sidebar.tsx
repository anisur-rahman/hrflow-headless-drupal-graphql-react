import { NavLink } from 'react-router';
import {
  Badge,
  Box,
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  ListSubheader,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { useQuery } from '@apollo/client';
import { useAuth } from '@/features/auth/useAuth';
import { useUiStore } from '@/stores/uiStore';
import { tokens } from '@/theme/tokens';
import { ApprovalInboxQuery } from '@/graphql/queries/approvals';
import { navigation } from './navigation';

function SidebarContent({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const { can } = useAuth();
  const { data } = useQuery(ApprovalInboxQuery, { variables: { limit: 1 }, pollInterval: 60_000 });
  const pending = data?.approvalInbox.total ?? 0;

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
          px: collapsed ? 2.25 : 2.5,
          height: 64,
          flexShrink: 0,
        }}
      >
        <Box
          aria-hidden
          sx={{
            width: 32,
            height: 32,
            borderRadius: 1.5,
            bgcolor: '#fff',
            color: tokens.navy[800],
            display: 'grid',
            placeItems: 'center',
            fontWeight: 800,
            fontSize: 13,
          }}
        >
          HR
        </Box>
        {!collapsed && <Typography sx={{ fontWeight: 700, fontSize: 18, color: '#fff' }}>HRFlow</Typography>}
      </Box>
      <Box component="nav" aria-label="Main navigation" sx={{ overflowY: 'auto', flex: 1, pb: 2 }}>
        {navigation.map((section, index) => {
          const items = section.items.filter((item) => !item.permission || can(...item.permission));
          if (!items.length) return null;
          return (
            <List
              key={section.title ?? index}
              dense
              subheader={
                section.title && !collapsed ? (
                  <ListSubheader
                    sx={{
                      bgcolor: 'transparent',
                      color: 'rgba(255,255,255,0.55)',
                      lineHeight: '32px',
                      fontSize: 12,
                      textTransform: 'uppercase',
                      letterSpacing: '.06em',
                    }}
                  >
                    {section.title}
                  </ListSubheader>
                ) : undefined
              }
            >
              {items.map((item) => {
                const Icon = item.icon;
                const badge = item.badge === 'approvals' ? pending : 0;
                const button = (
                  <ListItemButton
                    component={NavLink}
                    to={item.to}
                    onClick={onNavigate}
                    sx={{
                      mx: 1.25,
                      my: 0.25,
                      borderRadius: 2,
                      color: 'rgba(255,255,255,0.82)',
                      minHeight: 42,
                      justifyContent: collapsed ? 'center' : 'flex-start',
                      '&.active': { bgcolor: 'rgba(255,255,255,0.14)', color: '#fff' },
                      '&:hover': { bgcolor: 'rgba(255,255,255,0.08)' },
                      '&:focus-visible': { outline: '2px solid #fff', outlineOffset: -2 },
                    }}
                    aria-label={collapsed ? item.label : undefined}
                  >
                    <ListItemIcon sx={{ minWidth: collapsed ? 0 : 36, color: 'inherit' }}>
                      <Badge
                        color="error"
                        badgeContent={badge}
                        max={99}
                        invisible={!badge || !collapsed}
                        variant="dot"
                      >
                        <Icon size={20} aria-hidden />
                      </Badge>
                    </ListItemIcon>
                    {!collapsed && (
                      <ListItemText
                        primary={item.label}
                        slotProps={{ primary: { fontSize: 14, fontWeight: 500 } }}
                      />
                    )}
                    {!collapsed && badge > 0 && (
                      <Badge
                        color="error"
                        badgeContent={badge}
                        max={99}
                        sx={{ mr: 1.5 }}
                        aria-label={`${badge} pending`}
                      />
                    )}
                  </ListItemButton>
                );
                return (
                  <ListItem key={item.to} disablePadding sx={{ display: 'block' }}>
                    {collapsed ? (
                      <Tooltip title={item.label} placement="right">
                        {button}
                      </Tooltip>
                    ) : (
                      button
                    )}
                  </ListItem>
                );
              })}
            </List>
          );
        })}
      </Box>
    </Box>
  );
}

export function Sidebar() {
  const theme = useTheme();
  const desktop = useMediaQuery(theme.breakpoints.up('md'));
  const { sidebarCollapsed, mobileNavOpen, setMobileNavOpen } = useUiStore();
  const width = sidebarCollapsed ? tokens.sidebarCollapsedWidth : tokens.sidebarWidth;
  const paperSx = { bgcolor: tokens.navy[900], borderRight: 'none', backgroundImage: 'none' };

  if (!desktop) {
    return (
      <Drawer
        variant="temporary"
        open={mobileNavOpen}
        onClose={() => setMobileNavOpen(false)}
        ModalProps={{ keepMounted: true }}
        slotProps={{ paper: { sx: { ...paperSx, width: tokens.sidebarWidth } } }}
      >
        <SidebarContent collapsed={false} onNavigate={() => setMobileNavOpen(false)} />
      </Drawer>
    );
  }
  return (
    <Drawer
      variant="permanent"
      sx={{ width, flexShrink: 0, transition: 'width .2s' }}
      slotProps={{ paper: { sx: { ...paperSx, width, transition: 'width .2s', overflowX: 'hidden' } } }}
    >
      <SidebarContent collapsed={sidebarCollapsed} />
    </Drawer>
  );
}
