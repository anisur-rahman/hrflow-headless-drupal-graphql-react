import { Box, Button, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router';
import { ShieldAlert, SearchX } from 'lucide-react';
import type { ReactNode } from 'react';

function StatusPage({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
  return (
    <Box sx={{ display: 'grid', placeItems: 'center', minHeight: '60vh', textAlign: 'center', p: 3 }}>
      <Box>
        <Box sx={{ color: 'text.secondary', mb: 2 }} aria-hidden>
          {icon}
        </Box>
        <Typography variant="h1" component="h1" gutterBottom>
          {title}
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 3 }}>
          {text}
        </Typography>
        <Button component={RouterLink} to="/dashboard" variant="contained">
          Back to dashboard
        </Button>
      </Box>
    </Box>
  );
}

export function ForbiddenPage() {
  return (
    <StatusPage
      icon={<ShieldAlert size={48} />}
      title="Access denied"
      text="You do not have permission to view this page."
    />
  );
}

export function NotFoundPage() {
  return (
    <StatusPage
      icon={<SearchX size={48} />}
      title="Page not found"
      text="The page you are looking for does not exist."
    />
  );
}
