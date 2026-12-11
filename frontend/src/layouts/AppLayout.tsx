import { Suspense } from 'react';
import { Outlet, useLocation } from 'react-router';
import {
  AppBar,
  Box,
  IconButton,
  LinearProgress,
  Toolbar,
  Tooltip,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { Menu as MenuIcon, Moon, PanelLeftClose, PanelLeftOpen, Sun } from 'lucide-react';
import { useUiStore } from '@/stores/uiStore';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { Sidebar } from './Sidebar';
import { GlobalSearch } from './GlobalSearch';
import { NotificationMenu } from './NotificationMenu';
import { ProfileMenu } from './ProfileMenu';

export function AppLayout() {
  const theme = useTheme();
  const desktop = useMediaQuery(theme.breakpoints.up('md'));
  const location = useLocation();
  const { sidebarCollapsed, toggleSidebar, setMobileNavOpen, setColorMode } = useUiStore();
  const dark = theme.palette.mode === 'dark';

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
      <Box
        component="a"
        href="#main-content"
        sx={{
          position: 'absolute',
          left: 8,
          top: -48,
          zIndex: 2000,
          bgcolor: 'primary.main',
          color: 'primary.contrastText',
          px: 2,
          py: 1,
          borderRadius: 1,
          '&:focus': { top: 8 },
        }}
      >
        Skip to main content
      </Box>
      <Sidebar />
      <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <AppBar
          position="sticky"
          color="inherit"
          elevation={0}
          sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: 'background.paper' }}
        >
          <Toolbar sx={{ gap: 1.5 }}>
            {desktop ? (
              <Tooltip title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
                <IconButton
                  onClick={toggleSidebar}
                  aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                  edge="start"
                >
                  {sidebarCollapsed ? <PanelLeftOpen size={20} /> : <PanelLeftClose size={20} />}
                </IconButton>
              </Tooltip>
            ) : (
              <IconButton onClick={() => setMobileNavOpen(true)} aria-label="Open navigation" edge="start">
                <MenuIcon size={20} />
              </IconButton>
            )}
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <GlobalSearch />
            </Box>
            <Tooltip title={dark ? 'Switch to light mode' : 'Switch to dark mode'}>
              <IconButton
                onClick={() => setColorMode(dark ? 'light' : 'dark')}
                aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
              >
                {dark ? <Sun size={20} /> : <Moon size={20} />}
              </IconButton>
            </Tooltip>
            <NotificationMenu />
            <ProfileMenu />
          </Toolbar>
        </AppBar>
        <Box
          component="main"
          id="main-content"
          tabIndex={-1}
          sx={{ flex: 1, p: { xs: 2, sm: 3 }, maxWidth: 1440, width: '100%', mx: 'auto', outline: 'none' }}
        >
          <ErrorBoundary key={location.pathname}>
            <Suspense fallback={<LinearProgress aria-label="Loading page" />}>
              <Outlet />
            </Suspense>
          </ErrorBoundary>
        </Box>
      </Box>
    </Box>
  );
}
