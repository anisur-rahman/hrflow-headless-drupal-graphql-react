import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useMutation, useQuery } from '@apollo/client';
import {
  Badge,
  Box,
  Button,
  Divider,
  IconButton,
  List,
  ListItemButton,
  ListItemText,
  Popover,
  Tooltip,
  Typography,
} from '@mui/material';
import { Bell } from 'lucide-react';
import { NotificationsQuery } from '@/graphql/queries/viewer';
import { MarkAllNotificationsReadMutation, MarkNotificationReadMutation } from '@/graphql/mutations';
import { formatDateTime } from '@/utils/format';

export function NotificationMenu() {
  const navigate = useNavigate();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const { data, refetch } = useQuery(NotificationsQuery, { variables: { limit: 8 }, pollInterval: 60_000 });
  const [markRead] = useMutation(MarkNotificationReadMutation);
  const [markAll] = useMutation(MarkAllNotificationsReadMutation, { onCompleted: () => refetch() });
  const unread = data?.notifications.unread ?? 0;

  return (
    <>
      <Tooltip title="Notifications">
        <IconButton
          onClick={(e) => setAnchor(e.currentTarget)}
          aria-label={`Notifications, ${unread} unread`}
          aria-haspopup="dialog"
          aria-expanded={!!anchor}
        >
          <Badge badgeContent={unread} color="error" max={99}>
            <Bell size={20} />
          </Badge>
        </IconButton>
      </Tooltip>
      <Popover
        open={!!anchor}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{
          paper: {
            sx: { width: 380, maxWidth: 'calc(100vw - 32px)' },
            role: 'dialog',
            'aria-label': 'Notifications',
          },
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 2, py: 1.5 }}>
          <Typography variant="h4" component="h2">
            Notifications
          </Typography>
          <Button size="small" disabled={!unread} onClick={() => markAll()}>
            Mark all read
          </Button>
        </Box>
        <Divider />
        <List dense sx={{ maxHeight: 400, overflowY: 'auto', py: 0 }}>
          {data?.notifications.items.map((n) => (
            <ListItemButton
              key={n.id}
              onClick={async () => {
                if (!n.read) await markRead({ variables: { id: n.id } });
                setAnchor(null);
                refetch();
                if (n.link) navigate(n.link);
              }}
              sx={{ alignItems: 'flex-start', bgcolor: n.read ? undefined : 'action.hover' }}
            >
              <ListItemText
                primary={n.message}
                secondary={`${formatDateTime(n.createdAt)}${n.read ? '' : ' · Unread'}`}
                slotProps={{ primary: { fontSize: 14, fontWeight: n.read ? 400 : 600 } }}
              />
            </ListItemButton>
          ))}
          {data?.notifications.items.length === 0 && (
            <Typography color="text.secondary" sx={{ p: 2 }}>
              You are all caught up.
            </Typography>
          )}
        </List>
        <Divider />
        <Button
          fullWidth
          onClick={() => {
            setAnchor(null);
            navigate('/notifications');
          }}
        >
          View all notifications
        </Button>
      </Popover>
    </>
  );
}
