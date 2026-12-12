import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  IconButton,
  Badge,
  Menu,
  Typography,
  Box,
  Divider,
  Button,
  List,
  ListItem,
  ListItemText,
  Alert
} from '@mui/material';
import {
  Notifications as NotificationsIcon,
  CheckCircle,
  Info,
  Warning,
  Error as ErrorIcon,
  Delete,
  DoneAll
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { notificationService } from '../../services/notificationService';
import { formatDistanceToNow } from 'date-fns';
import { useAuth } from '../../context/AuthContext';
import { getNotificationTarget } from '../../utils/notificationNavigation';

const NotificationBell = () => {
  const [anchorEl, setAnchorEl] = useState(null);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const role = user?.role;
  const studentOnboardingStatus = String(user?.onboardingStatus || '').toLowerCase();
  const studentCanUseProtectedApis = role !== 'student'
    || (['verified', 'active'].includes(studentOnboardingStatus) && user?.isOnboardingComplete);

  const { data: notifications = [] } = useQuery({
    queryKey: ['notifications'],
    queryFn: notificationService.getNotifications,
    refetchInterval: 30000,
    enabled: studentCanUseProtectedApis,
  });

  const { data: unreadCount = { count: 0 } } = useQuery({
    queryKey: ['unreadCount'],
    queryFn: notificationService.getUnreadCount,
    refetchInterval: 30000,
    enabled: studentCanUseProtectedApis,
  });
  
  const markAsReadMutation = useMutation({
    mutationFn: notificationService.markAsRead,
    onSuccess: () => {
      queryClient.invalidateQueries(['notifications']);
      queryClient.invalidateQueries(['unreadCount']);
      queryClient.invalidateQueries(['sidebar-badges']);
    }
  });

  const markAllAsReadMutation = useMutation({
    mutationFn: notificationService.markAllAsRead,
    onSuccess: () => {
      queryClient.invalidateQueries(['notifications']);
      queryClient.invalidateQueries(['unreadCount']);
      queryClient.invalidateQueries(['sidebar-badges']);
    }
  });

  const deleteNotificationMutation = useMutation({
    mutationFn: notificationService.deleteNotification,
    onSuccess: () => {
      queryClient.invalidateQueries(['notifications']);
      queryClient.invalidateQueries(['unreadCount']);
      queryClient.invalidateQueries(['sidebar-badges']);
    }
  });

  const handleOpen = (event) => {
    setAnchorEl(event.currentTarget);
    if (unreadCount && unreadCount.count > 0) {
      markAllAsReadMutation.mutate();
    }
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleNotificationClick = (notification) => {
    if (!notification.isRead) {
      markAsReadMutation.mutate(notification.id);
    }
    const url = getNotificationTarget(notification, role);
    if (url) {
      navigate(url);
    }
    handleClose();
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'success':
        return <CheckCircle color="success" sx={{ fontSize: 16 }} />;
      case 'warning':
        return <Warning color="warning" sx={{ fontSize: 16 }} />;
      case 'error':
        return <ErrorIcon color="error" sx={{ fontSize: 16 }} />;
      default:
        return <Info color="info" sx={{ fontSize: 16 }} />;
    }
  };

  const getNotificationColor = (type) => {
    switch (type) {
      case 'success': return 'success.lighter';
      case 'warning': return 'warning.lighter';
      case 'error': return 'error.lighter';
      default: return 'info.lighter';
    }
  };

  return (
    <>
      <IconButton color="inherit" onClick={handleOpen} size="small">
        <Badge badgeContent={unreadCount.count} color="error" max={99}>
          <NotificationsIcon fontSize="small" />
        </Badge>
      </IconButton>

      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{
          paper: {
            sx: {
              width: 340,
              maxWidth: 'calc(100vw - 24px)',
              maxHeight: 420,
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              mt: 0.5,
            },
          },
          list: {
            sx: {
              p: 0,
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              maxHeight: 420,
            },
          },
        }}
      >
        <Box
          sx={{
            px: 1.5,
            py: 1,
            flexShrink: 0,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 1,
          }}
        >
          <Typography variant="subtitle2" sx={{ fontWeight: 600, fontSize: '0.8125rem' }}>
            Notifications
          </Typography>
          {unreadCount.count > 0 && (
            <Button
              size="small"
              startIcon={<DoneAll sx={{ fontSize: 14 }} />}
              onClick={() => markAllAsReadMutation.mutate()}
              sx={{ fontSize: '0.7rem', py: 0.25, minWidth: 0, textTransform: 'none' }}
            >
              Mark all read
            </Button>
          )}
        </Box>
        <Divider sx={{ flexShrink: 0 }} />

        <Box
          sx={{
            overflowY: 'auto',
            overflowX: 'hidden',
            flex: '1 1 auto',
            minHeight: 0,
            maxHeight: 340,
            WebkitOverflowScrolling: 'touch',
          }}
        >
          {notifications.length === 0 ? (
            <Box sx={{ p: 2, textAlign: 'center' }}>
              <Alert severity="info" sx={{ py: 0.5, fontSize: '0.75rem', '& .MuiAlert-message': { py: 0.25 } }}>
                No notifications yet
              </Alert>
            </Box>
          ) : (
            <List dense disablePadding>
              {notifications.map((notification) => (
                <ListItem
                  key={notification.id}
                  dense
                  sx={{
                    bgcolor: notification.isRead ? 'transparent' : getNotificationColor(notification.type),
                    borderLeft: notification.isRead ? 'none' : '3px solid',
                    borderLeftColor: `${notification.type}.main`,
                    cursor: 'pointer',
                    alignItems: 'flex-start',
                    py: 0.75,
                    px: 1.25,
                    gap: 0.75,
                    '&:hover': { bgcolor: 'action.hover' },
                  }}
                  onClick={() => handleNotificationClick(notification)}
                  secondaryAction={
                    <IconButton
                      edge="end"
                      size="small"
                      aria-label="delete"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteNotificationMutation.mutate(notification.id);
                      }}
                      sx={{ mt: 0.25 }}
                    >
                      <Delete sx={{ fontSize: 16 }} />
                    </IconButton>
                  }
                >
                  <Box sx={{ mt: 0.25, flexShrink: 0 }}>
                    {getNotificationIcon(notification.type)}
                  </Box>
                  <ListItemText
                    sx={{ m: 0, pr: 4 }}
                    primary={
                      <Typography
                        component="span"
                        sx={{
                          fontWeight: notification.isRead ? 500 : 600,
                          fontSize: '0.75rem',
                          lineHeight: 1.35,
                          display: 'block',
                        }}
                      >
                        {notification.title}
                      </Typography>
                    }
                    secondary={
                      <>
                        <Typography
                          component="span"
                          color="text.secondary"
                          sx={{ mt: 0.25, fontSize: '0.6875rem', lineHeight: 1.35, display: 'block' }}
                        >
                          {notification.message}
                        </Typography>
                        <Typography
                          component="span"
                          color="text.secondary"
                          sx={{ mt: 0.35, fontSize: '0.625rem', display: 'block' }}
                        >
                          {formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })}
                        </Typography>
                      </>
                    }
                  />
                </ListItem>
              ))}
            </List>
          )}
        </Box>
      </Menu>
    </>
  );
};

export default NotificationBell;
