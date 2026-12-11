import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useMutation, useQuery } from '@apollo/client';
import {
  Button,
  Card,
  Chip,
  FormControlLabel,
  List,
  ListItemButton,
  ListItemText,
  Pagination,
  Stack,
  Switch,
} from '@mui/material';
import { NotificationsQuery } from '@/graphql/queries/viewer';
import { MarkAllNotificationsReadMutation, MarkNotificationReadMutation } from '@/graphql/mutations';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState, ErrorState, TableSkeleton } from '@/components/common/States';
import { formatDateTime } from '@/utils/format';

const PAGE = 20;

export default function NotificationsPage() {
  const navigate = useNavigate();
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [page, setPage] = useState(1);
  const { data, loading, error, refetch } = useQuery(NotificationsQuery, {
    variables: { unreadOnly, offset: (page - 1) * PAGE, limit: PAGE },
  });
  const [markRead] = useMutation(MarkNotificationReadMutation);
  const [markAll] = useMutation(MarkAllNotificationsReadMutation, { refetchQueries: ['Notifications'] });
  const items = data?.notifications.items ?? [];

  return (
    <>
      <PageHeader
        title="Notifications"
        subtitle={data ? `${data.notifications.unread} unread` : undefined}
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Notifications' }]}
        actions={
          <Button variant="outlined" onClick={() => markAll()} disabled={!data?.notifications.unread}>
            Mark all as read
          </Button>
        }
      />
      <Card>
        <Stack direction="row" sx={{ p: 2 }}>
          <FormControlLabel
            control={
              <Switch
                checked={unreadOnly}
                onChange={(e) => {
                  setUnreadOnly(e.target.checked);
                  setPage(1);
                }}
              />
            }
            label="Unread only"
          />
        </Stack>
        {error && <ErrorState error={error} onRetry={() => refetch()} />}
        {loading && !data ? (
          <TableSkeleton />
        ) : items.length === 0 ? (
          <EmptyState title="No notifications" />
        ) : (
          <List disablePadding>
            {items.map((n) => (
              <ListItemButton
                key={n.id}
                divider
                onClick={async () => {
                  if (!n.read) await markRead({ variables: { id: n.id } });
                  if (n.link) navigate(n.link);
                }}
                sx={{ bgcolor: n.read ? undefined : 'action.hover' }}
              >
                <ListItemText
                  primary={n.message}
                  secondary={formatDateTime(n.createdAt)}
                  slotProps={{ primary: { fontWeight: n.read ? 400 : 600 } }}
                />
                {!n.read && <Chip size="small" color="primary" label="Unread" />}
              </ListItemButton>
            ))}
          </List>
        )}
        {(data?.notifications.total ?? 0) > PAGE && (
          <Pagination
            sx={{ p: 2 }}
            count={Math.ceil((data?.notifications.total ?? 0) / PAGE)}
            page={page}
            onChange={(_, p) => setPage(p)}
          />
        )}
      </Card>
    </>
  );
}
