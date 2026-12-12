import { useState } from 'react';
import {
  IconButton,
  Badge,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  Divider,
  Typography,
  Box,
  Button
} from '@mui/material';
import {
  Notifications,
  Business,
  Assignment,
  Announcement,
  Event,
  CheckCircle
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { notificationService } from '../../services/notificationService';
import { formatTimeAgo } from '../../utils/dateFormatter';
import { getNotificationTarget } from '../../utils/notificationNavigation';

const NotificationDropdown = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [anchorEl, setAnchorEl] = useState(null);

  const { data: notifications = [] } = useQuery({
    queryKey: ['notifications'],
    queryFn: notificationService.getNotifications
  });
  
  const markAsReadMutation = useMutation({
    mutationFn: notificationService.markAsRead,
    onSuccess: () => {
      queryClient.invalidateQueries(['notifications']);
    }
  });

  const unreadNotifications = notifications.filter(n => !n.isRead);
  const latestNotifications = notifications.slice(0, 5);

  const getIcon = (type) => {
    const icons = {
      info: <Notifications fontSize="small" color="primary" />,
      success: <CheckCircle fontSize="small" color="success" />,
      warning: <Announcement fontSize="small" color="warning" />,
      error: <Assignment fontSize="small" color="error" />
    };
    return icons[type] || <Notifications fontSize="small" />;
  };


  const handleNotificationClick = (notification) => {
    if (!notification.isRead) {
      markAsReadMutation.mutate(notification.id);
    }
    setAnchorEl(null);
    const url = getNotificationTarget(notification);
    if (url) {
      navigate(url);
    }
  };

  return (
    <>
      <IconButton
        color="inherit"
        onClick={(e) => setAnchorEl(e.currentTarget)}
      >
        <Badge badgeContent={unreadNotifications.length} color="error">
          <Notifications />
        </Badge>
      </IconButton>

      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={() => setAnchorEl(null)}
        PaperProps={{
          sx: { width: 360, maxHeight: 480 }
        }}
      >
      {/* Header */}
      <Box
        sx={{
          px: 2,
          py: 1,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}
      >
        <Typography variant="h6">Notifications</Typography>
        <Box sx={{ width: 24 }} />
    </Box>

    <Divider />

    {latestNotifications.length === 0 ? (
    <Box sx={{ p: 3, textAlign: 'center' }}>
      <Notifications sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} />
      <Typography variant="body2" color="text.secondary">
        No notifications
      </Typography>
    </Box>
  ) : (
    [
      // 🔹 Notification items
      ...latestNotifications.map((notification) => (
        <MenuItem
          key={notification.id}
          onClick={() => handleNotificationClick(notification)}
          sx={{
            py: 1.5,
            bgcolor: notification.isRead ? 'transparent' : 'action.hover'
          }}
        >
          <ListItemIcon>
            {getIcon(notification.type)}
          </ListItemIcon>

          <ListItemText
            primary={
              <Typography
                variant="body2"
                sx={{ fontWeight: notification.isRead ? 400 : 600 }}
              >
                {notification.title}
              </Typography>
            }
            secondary={
              <Box>
                <Typography variant="caption" display="block" noWrap>
                  {notification.message}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {formatTimeAgo(notification.createdAt)}
                </Typography>
              </Box>
            }
          />

          {!notification.isRead && (
            <IconButton
              size="small"
              onClick={(e) => {
                e.stopPropagation();
                markAsReadMutation.mutate(notification.id);
              }}
            >
              <CheckCircle fontSize="small" />
            </IconButton>
          )}
        </MenuItem>
      )),

      // 🔹 Divider
      <Divider key="divider" />
    ]
  )}
</Menu>

    </>
  );
};

export default NotificationDropdown;
