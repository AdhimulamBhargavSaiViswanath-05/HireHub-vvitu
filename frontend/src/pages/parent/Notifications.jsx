import React, { useState, useEffect } from 'react';
import {
  Box,
  Container,
  Paper,
  Typography,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  IconButton,
  Chip,
  CircularProgress,
  Alert,
  Button,
  useTheme,
  Tooltip,
  Divider
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import DoneAllIcon from '@mui/icons-material/DoneAll';
import CheckIcon from '@mui/icons-material/Check';
import NotificationsIcon from '@mui/icons-material/NotificationsActive';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import HighlightOffIcon from '@mui/icons-material/HighlightOff';
import ScheduleIcon from '@mui/icons-material/Schedule';
import InfoIcon from '@mui/icons-material/Info';
import toast from 'react-hot-toast';
import {
  getParentNotifications,
  markNotificationAsRead,
  deleteNotification,
  markAllNotificationsRead
} from '../../services/parentService';
import {
  pageBackgroundStyle,
  heroSectionStyle,
  elevatedSurfaceStyle,
} from '../../theme/designSystem';

const Notifications = () => {
  const theme = useTheme();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    fetchNotifications();
  }, []);

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const response = await getParentNotifications();
      setNotifications(response.notifications || []);
      setUnreadCount(response.unreadCount || 0);
      setError(null);
    } catch (err) {
      setError(err.message || 'Failed to load notifications');
      toast.error('Failed to load notifications');
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsRead = async (notificationId) => {
    try {
      await markNotificationAsRead(notificationId);
      setNotifications(prev =>
        prev.map(n =>
          n.id === notificationId ? { ...n, isRead: true } : n
        )
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
      toast.success('Marked as read');
    } catch (err) {
      toast.error('Failed to update notification');
    }
  };

  const handleDelete = async (notificationId) => {
    try {
      await deleteNotification(notificationId);
      setNotifications(prev => prev.filter(n => n.id !== notificationId));
      toast.success('Notification deleted');
    } catch (err) {
      toast.error('Failed to delete notification');
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await markAllNotificationsRead();
      setNotifications(prev =>
        prev.map(n => ({ ...n, isRead: true }))
      );
      setUnreadCount(0);
      toast.success('All marked as read');
    } catch (err) {
      toast.error('Failed to update notifications');
    }
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'success':
        return <CheckCircleIcon sx={{ color: 'success.main', fontSize: 28 }} />;
      case 'warning':
        return <ScheduleIcon sx={{ color: 'warning.main', fontSize: 28 }} />;
      case 'error':
        return <HighlightOffIcon sx={{ color: 'error.main', fontSize: 28 }} />;
      case 'info':
        return <InfoIcon sx={{ color: 'info.main', fontSize: 28 }} />;
      default:
        return <NotificationsIcon sx={{ color: 'primary.main', fontSize: 28 }} />;
    }
  };

  const getNotificationColor = (type) => {
    switch (type) {
      case 'success':
        return '#4caf50';
      case 'warning':
        return '#ff9800';
      case 'error':
        return '#f44336';
      case 'info':
        return '#2196f3';
      default:
        return '#1976d2';
    }
  };

  const formatDate = (date) => {
    if (!date) return '';
    const d = new Date(date);
    const now = new Date();
    const diff = now - d;
    const mins = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return d.toLocaleDateString();
  };

  if (loading) {
    return (
      <Box sx={pageBackgroundStyle(theme)}>
        <Container maxWidth="lg" sx={{ py: 6, display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
          <CircularProgress size={60} />
        </Container>
      </Box>
    );
  }

  return (
    <Box sx={pageBackgroundStyle(theme)}>
      {/* Hero Section */}
      <Box sx={heroSectionStyle(theme)}>
        <Box sx={{ maxWidth: 'lg', mx: 'auto', px: 3, position: 'relative', zIndex: 1 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 3 }}>
              <Box
                sx={{
                  width: 80,
                  height: 80,
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  bgcolor: theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.2)' : 'rgba(255, 255, 255, 0.2)',
                  backdropFilter: 'blur(10px)',
                  border: theme.palette.mode === 'dark' ? '2px solid rgba(96, 165, 250, 0.3)' : '2px solid rgba(255, 255, 255, 0.3)'
                }}
              >
                <NotificationsIcon sx={{ fontSize: 48, color: '#fff' }} />
              </Box>
              <Box>
                <Typography variant="h3" sx={{ fontWeight: 800, color: '#fff', mb: 0.5 }}>
                  Notifications
                </Typography>
                <Typography variant="h6" sx={{ color: 'rgba(255, 255, 255, 0.9)', fontWeight: 400 }}>
                  Updates about your child's placement journey
                </Typography>
                <Box sx={{ mt: 1.5, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  <Chip
                    label={`Total Notifications: ${notifications.length}`}
                    size="small"
                    sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }}
                  />
                  <Chip
                    label={`Unread: ${unreadCount}`}
                    size="small"
                    sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }}
                  />
                </Box>
              </Box>
            </Box>

            {unreadCount > 0 && (
              <Button
                variant="contained"
                startIcon={<DoneAllIcon />}
                onClick={handleMarkAllAsRead}
                sx={{
                  bgcolor: theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.9)' : 'rgba(255, 255, 255, 0.95)',
                  color: theme.palette.mode === 'dark' ? '#0A0E1A' : 'primary.main',
                  fontWeight: 700,
                  px: 3
                }}
              >
                Mark All as Read
              </Button>
            )}
          </Box>
        </Box>
      </Box>

      <Box sx={{ maxWidth: 'lg', mx: 'auto', px: 3, pb: 6 }}>
        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}

        {/* Notifications List */}
        {notifications.length === 0 ? (
          <Paper sx={{ ...elevatedSurfaceStyle(theme), p: 4, textAlign: 'center' }}>
            <NotificationsIcon sx={{ fontSize: 64, color: 'action.disabled', mb: 2 }} />
            <Typography variant="h6" color="text.secondary">
              No notifications yet
            </Typography>
            <Typography variant="body2" color="text.secondary">
              You'll receive updates when there's activity related to your child's applications
            </Typography>
          </Paper>
        ) : (
          <Paper sx={{ ...elevatedSurfaceStyle(theme), borderRadius: 2 }}>
            <List disablePadding>
              {notifications.map((notification, index) => (
                <React.Fragment key={notification.id}>
                  <ListItem
                    sx={{
                      p: 2.5,
                      bgcolor: !notification.isRead
                        ? theme.palette.mode === 'dark'
                          ? 'rgba(79, 172, 254, 0.08)'
                          : 'rgba(25, 103, 210, 0.05)'
                        : 'transparent',
                      transition: 'background-color 0.2s',
                      '&:hover': {
                        bgcolor: theme.palette.mode === 'dark'
                          ? 'rgba(79, 172, 254, 0.12)'
                          : 'rgba(25, 103, 210, 0.08)'
                      }
                    }}
                  >
                    <ListItemIcon sx={{ mr: 2.5 }}>
                      {getNotificationIcon(notification.type)}
                    </ListItemIcon>
                    <ListItemText
                      primary={
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 0.5 }}>
                          <Typography
                            variant="h6"
                            sx={{
                              fontWeight: notification.isRead ? 500 : 700,
                              fontSize: '1rem',
                              color: notification.isRead ? 'text.secondary' : 'text.primary'
                            }}
                          >
                            {notification.title}
                          </Typography>
                          {notification.category && (
                            <Chip
                              label={notification.category}
                              size="small"
                              variant="outlined"
                              sx={{ height: 24 }}
                            />
                          )}
                          {!notification.isRead && (
                            <Box
                              sx={{
                                width: 8,
                                height: 8,
                                borderRadius: '50%',
                                bgcolor: 'primary.main',
                                ml: 'auto'
                              }}
                            />
                          )}
                        </Box>
                      }
                      secondary={
                        <Box>
                          <Typography
                            variant="body2"
                            color="text.secondary"
                            sx={{ mt: 0.5 }}
                          >
                            {notification.message}
                          </Typography>
                          {notification.driveName && (
                            <Typography
                              variant="caption"
                              sx={{
                                display: 'block',
                                mt: 0.8,
                                color: 'primary.main',
                                fontWeight: 500
                              }}
                            >
                              Drive: {notification.driveName}
                            </Typography>
                          )}
                          <Typography
                            variant="caption"
                            color="text.secondary"
                            sx={{ display: 'block', mt: 0.8 }}
                          >
                            {formatDate(notification.createdAt)}
                          </Typography>
                        </Box>
                      }
                    />
                    <Box sx={{ display: 'flex', gap: 1, ml: 2 }}>
                      {!notification.isRead && (
                        <Tooltip title="Mark as read">
                          <IconButton
                            size="small"
                            color="primary"
                            onClick={() => handleMarkAsRead(notification.id)}
                          >
                            <CheckIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}
                      <Tooltip title="Delete">
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => handleDelete(notification.id)}
                        >
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </Box>
                  </ListItem>
                  {index < notifications.length - 1 && <Divider />}
                </React.Fragment>
              ))}
            </List>
          </Paper>
        )}
      </Box>
    </Box>
  );
};

export default Notifications;
