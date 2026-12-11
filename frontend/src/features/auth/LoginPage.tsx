import { useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { z } from 'zod';
import { Alert, Box, Button, Card, CardContent, Stack, TextField, Typography } from '@mui/material';
import { LogIn } from 'lucide-react';
import { useAuth } from '@/features/auth/useAuth';

import { loginSchema, safeRedirect } from './loginUtils';

type LoginValues = z.infer<typeof loginSchema>;

/** Only allow same-site relative redirects (prevents open redirects). */

export default function LoginPage() {
  const { viewer, login } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({ resolver: zodResolver(loginSchema), defaultValues: { name: '', password: '' } });

  if (viewer) {
    return <Navigate to={safeRedirect(params.get('redirect'))} replace />;
  }

  const onSubmit = async (values: LoginValues) => {
    setError(null);
    try {
      await login(values.name, values.password);
      navigate(safeRedirect(params.get('redirect')), { replace: true });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Sign in failed.');
    }
  };

  return (
    <Box
      component="main"
      sx={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        p: 2,
        bgcolor: 'background.default',
        backgroundImage: (t) =>
          t.palette.mode === 'light'
            ? 'radial-gradient(circle at 20% 0%, #e3ebf8 0, transparent 45%)'
            : 'radial-gradient(circle at 20% 0%, #16305c 0, transparent 45%)',
      }}
    >
      <Card sx={{ width: '100%', maxWidth: 420 }}>
        <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
          <Stack
            spacing={3}
            component="form"
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            aria-labelledby="login-title"
          >
            <Box>
              <Box
                aria-hidden
                sx={{
                  width: 44,
                  height: 44,
                  borderRadius: 2,
                  bgcolor: 'primary.main',
                  color: 'primary.contrastText',
                  display: 'grid',
                  placeItems: 'center',
                  fontWeight: 800,
                  mb: 2,
                }}
              >
                HR
              </Box>
              <Typography id="login-title" variant="h1">
                Sign in to HRFlow
              </Typography>
              <Typography color="text.secondary" sx={{ mt: 0.5 }}>
                Use your company account.
              </Typography>
            </Box>
            {error && <Alert severity="error">{error}</Alert>}
            <TextField
              label="Username"
              autoComplete="username"
              autoFocus
              {...register('name')}
              error={!!errors.name}
              helperText={errors.name?.message}
            />
            <TextField
              label="Password"
              type="password"
              autoComplete="current-password"
              {...register('password')}
              error={!!errors.password}
              helperText={errors.password?.message}
            />
            <Button
              type="submit"
              variant="contained"
              size="large"
              disabled={isSubmitting}
              startIcon={<LogIn size={18} />}
            >
              {isSubmitting ? 'Signing in…' : 'Sign in'}
            </Button>
            <Typography variant="body2" color="text.secondary">
              Demo accounts: employee.demo, manager.demo, hr.demo, recruiter.demo, hradmin.demo, auditor.demo.
              The password is in your local <code>.env</code> file.
            </Typography>
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
}
