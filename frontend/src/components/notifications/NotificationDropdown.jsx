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
import Notifications from '@mui/icons-material/Notifications';
import Business from '@mui/icons-material/Business';
import Assignment from '@mui/icons-material/Assignment';
import Announcement from '@mui/icons-material/Announcement';
import Event from '@mui/icons-material/Event';
import CheckCircle from '@mui/icons-material/CheckCircle';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { notificationService } from '../../services/notificationService';
import { applicationService } from '../../services/applicationService';
import { formatTimeAgo } from '../../utils/dateFormatter';

const NotificationDropdown = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [anchorEl, setAnchorEl] = useState(null);

  const { data: notifications = [] } = useQuery({
    queryKey: ['notifications'],
    queryFn: notificationService.getNotifications
  });
  
  // Fetch user's applications for smart redirect
  const { data: myApplications = [] } = useQuery({
    queryKey: ['myApplications'],
    queryFn: applicationService.getMyApplications,
    staleTime: 30000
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
    if (notification.actionUrl) {
      let url = notification.actionUrl;
      
      // Fix legacy URLs: add /student prefix if missing
      if (url && !url.startsWith('/student/')) {
        if (url.startsWith('/drives/') || url.startsWith('/applications/') || url.startsWith('/calendar/')) {
          url = '/student' + url;
        }
      }
      
      // Smart redirect: If URL points to a drive, check if user has applied
      if (url && url.includes('/student/drives/')) {
        const driveIdMatch = url.match(/\/student\/drives\/([a-fA-F0-9]+)/);
        if (driveIdMatch && driveIdMatch[1]) {
          const driveId = driveIdMatch[1];
          
          // Check if user has an application for this drive
          const userApplication = Array.isArray(myApplications) && myApplications.find(app => 
            app && (String(app.driveId) === String(driveId) || String(app.driveCode) === String(driveId))
          );
          
          if (userApplication && userApplication.id) {
            // Redirect to application page
            url = `/student/applications/${userApplication.id}`;
          } else {
            // Redirect to drives list and auto-open this drive in modal
            url = `/student/drives?openDrive=${driveId}`;
          }
        }
      }
      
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
