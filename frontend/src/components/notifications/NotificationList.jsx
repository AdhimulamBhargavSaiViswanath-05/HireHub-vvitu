import { useState } from 'react';
import {
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Typography,
  Box,
  Chip,
  Divider,
  IconButton,
  Paper,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button
} from '@mui/material';
import {
  Notifications,
  Business,
  Assignment,
  Announcement,
  Event,
  CheckCircle,
  Close
} from '@mui/icons-material';
import { formatDate, formatTimeAgo } from '../../utils/dateFormatter';
import { useNavigate } from 'react-router-dom';
import { getNotificationTarget } from '../../utils/notificationNavigation';

const NotificationList = ({ notifications = [], onMarkAsRead, onDelete }) => {
  const navigate = useNavigate();
  const [deleteConfirm, setDeleteConfirm] = useState({ open: false, notificationId: null });
  
  const handleDeleteClick = (e, notificationId) => {
    e.stopPropagation();
    setDeleteConfirm({ open: true, notificationId });
  };

  const handleConfirmDelete = () => {
    if (deleteConfirm.notificationId) {
      onDelete(deleteConfirm.notificationId);
    }
    setDeleteConfirm({ open: false, notificationId: null });
  };

  const getIcon = (category) => {
    const icons = {
      drive: <Business color="primary" />,
      application: <Assignment color="info" />,
      announcement: <Announcement color="warning" />,
      interview: <Event color="success" />,
      document: <Assignment color="info" />,
      general: <Notifications color="action" />
    };
    return icons[category?.toLowerCase()] || icons.general;
  };

  const handleNotificationClick = (notification) => {
    if (!notification.isRead) {
      onMarkAsRead(notification.id);
    }
    const url = getNotificationTarget(notification);
    if (url) {
      navigate(url);
    }
  };

  const groupedNotifications = notifications.reduce((groups, notification) => {
    const date = formatDate(notification.createdAt);
    if (!groups[date]) groups[date] = [];
    groups[date].push(notification);
    return groups;
  }, {});

  return (
    <Box>
      {Object.entries(groupedNotifications).map(([date, notifs]) => (
        <Box key={date} sx={{ mb: 3 }}>
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ mb: 0.75, fontWeight: 600, fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: 0.4 }}
          >
            {date}
          </Typography>

          <Paper variant="outlined" sx={{ borderRadius: 1.5, overflow: 'hidden' }}>
            <List dense disablePadding>
              {notifs.map((notification, index) => (
                <Box key={notification.id}>
                  <ListItem
                    dense
                    onClick={() => handleNotificationClick(notification)}
                    sx={{
                      cursor: 'pointer',
                      py: 0.75,
                      bgcolor: notification.isRead ? 'transparent' : 'action.hover',
                      '&:hover': { bgcolor: 'action.selected' }
                    }}
                  >
                    <ListItemIcon sx={{ minWidth: 36 }}>
                      {getIcon(notification.category)}
                    </ListItemIcon>

                    <ListItemText
                      primary={
                        <Box
                          component="span"
                          sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}
                        >
                          <Typography
                            component="span"
                            sx={{ fontWeight: notification.isRead ? 500 : 600, fontSize: '0.8125rem', lineHeight: 1.35 }}
                          >
                            {notification.title}
                          </Typography>

                          {!notification.isRead && (
                            <Chip label="New" size="small" color="primary" sx={{ height: 18, fontSize: '0.65rem' }} />
                          )}
                        </Box>
                      }
                      secondary={
                        <Box component="span">
                          <Typography
                            component="span"
                            color="text.secondary"
                            display="block"
                            sx={{ fontSize: '0.75rem', lineHeight: 1.35, mt: 0.25 }}
                          >
                            {notification.message}
                          </Typography>

                          <Typography
                            component="span"
                            color="text.secondary"
                            sx={{ fontSize: '0.6875rem' }}
                          >
                            {formatTimeAgo(notification.createdAt)}
                          </Typography>
                        </Box>
                      }
                    />

                    <Box sx={{ display: 'flex', gap: 0.5 }}>
                      {!notification.isRead && (
                        <IconButton
                          size="small"
                          onClick={(e) => {
                            e.stopPropagation();
                            onMarkAsRead(notification.id);
                          }}
                          title="Mark as read"
                        >
                          <CheckCircle sx={{ fontSize: 16 }} />
                        </IconButton>
                      )}
                      <IconButton
                        size="small"
                        onClick={(e) => handleDeleteClick(e, notification.id)}
                        title="Delete"
                      >
                        <Close sx={{ fontSize: 16 }} />
                      </IconButton>
                    </Box>
                  </ListItem>

                  {index < notifs.length - 1 && <Divider />}
                </Box>
              ))}
            </List>
          </Paper>
        </Box>
      ))}

      {notifications.length === 0 && (
        <Paper sx={{ p: 4, textAlign: 'center' }}>
          <Notifications sx={{ fontSize: 64, color: 'text.disabled', mb: 2 }} />
          <Typography variant="h6" color="text.secondary">
            No notifications
          </Typography>
        </Paper>
      )}

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deleteConfirm.open}
        onClose={() => setDeleteConfirm({ open: false, notificationId: null })}
      >
        <DialogTitle>Delete Notification?</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete this notification? This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteConfirm({ open: false, notificationId: null })}>
            Cancel
          </Button>
          <Button onClick={handleConfirmDelete} color="error" variant="contained">
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default NotificationList;
