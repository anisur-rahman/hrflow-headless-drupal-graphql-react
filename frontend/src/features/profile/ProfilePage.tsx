import { Link as RouterLink } from 'react-router';
import { useMutation } from '@apollo/client';
import {
  Button,
  Card,
  CardContent,
  Chip,
  FormControlLabel,
  Grid,
  Stack,
  Switch,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import { UpdateNotificationPreferencesMutation } from '@/graphql/mutations';
import { PageHeader } from '@/components/common/PageHeader';
import { PersonAvatar } from '@/components/common/PersonAvatar';
import { useAuth } from '@/features/auth/useAuth';
import { useUiStore, type ColorMode } from '@/stores/uiStore';
import { roleLabel } from '@/utils/format';
import { toast } from '@/stores/toastStore';

export default function ProfilePage() {
  const { viewer, refresh } = useAuth();
  const { colorMode, setColorMode } = useUiStore();
  const [update, { loading }] = useMutation(UpdateNotificationPreferencesMutation);
  if (!viewer) return null;
  const name = viewer.employee?.fullName ?? viewer.name;
  return (
    <>
      <PageHeader
        title="My profile"
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Profile' }]}
      />
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Card>
            <CardContent>
              <Stack direction="row" spacing={2} sx={{ alignItems: 'center', mb: 2 }}>
                <PersonAvatar name={name} size={56} />
                <div>
                  <Typography variant="h2" component="p">
                    {name}
                  </Typography>
                  <Typography color="text.secondary">
                    {viewer.employee?.position?.title} · {viewer.employee?.department?.name}
                  </Typography>
                </div>
              </Stack>
              <Typography variant="body2">Username: {viewer.name}</Typography>
              <Typography variant="body2">Email: {viewer.email}</Typography>
              <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.5, mt: 1 }}>
                {viewer.roles.map((r) => (
                  <Chip key={r} size="small" label={roleLabel(r)} />
                ))}
              </Stack>
              {viewer.employee && (
                <Button
                  component={RouterLink}
                  to={`/employees/${viewer.employee.id}`}
                  sx={{ mt: 2 }}
                  variant="outlined"
                >
                  View my employee record
                </Button>
              )}
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Card id="preferences">
            <CardContent>
              <Typography variant="h3" component="h2" sx={{ mb: 2 }}>
                Preferences
              </Typography>
              <FormControlLabel
                control={
                  <Switch
                    checked={viewer.emailNotifications}
                    disabled={loading}
                    onChange={async (e) => {
                      await update({ variables: { emailNotifications: e.target.checked } });
                      await refresh();
                      toast.success('Notification preference saved.');
                    }}
                  />
                }
                label="Email me when I receive a notification"
              />
              <Typography id="theme-label" variant="body2" sx={{ mt: 2, mb: 1, fontWeight: 600 }}>
                Appearance
              </Typography>
              <ToggleButtonGroup
                exclusive
                value={colorMode}
                onChange={(_, v: ColorMode | null) => v && setColorMode(v)}
                aria-labelledby="theme-label"
                size="small"
              >
                <ToggleButton value="light">Light</ToggleButton>
                <ToggleButton value="dark">Dark</ToggleButton>
                <ToggleButton value="system">System</ToggleButton>
              </ToggleButtonGroup>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </>
  );
}
