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
import Notifications from '@mui/icons-material/Notifications';
import Business from '@mui/icons-material/Business';
import Assignment from '@mui/icons-material/Assignment';
import Announcement from '@mui/icons-material/Announcement';
import Event from '@mui/icons-material/Event';
import CheckCircle from '@mui/icons-material/CheckCircle';
import Close from '@mui/icons-material/Close';
import { formatDate, formatTimeAgo } from '../../utils/dateFormatter';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { applicationService } from '../../services/applicationService';

const NotificationList = ({ notifications = [], onMarkAsRead, onDelete }) => {
  const navigate = useNavigate();
  const [deleteConfirm, setDeleteConfirm] = useState({ open: false, notificationId: null });
  
  // Fetch user's applications for smart redirect
  const { data: myApplications = [] } = useQuery({
    queryKey: ['myApplications'],
    queryFn: applicationService.getMyApplications,
    staleTime: 30000 // Cache for 30 seconds
  });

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
    if (notification.actionUrl || notification.link) {
      let url = notification.actionUrl || notification.link;
      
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
            variant="subtitle2"
            color="text.secondary"
            sx={{ mb: 1, fontWeight: 600 }}
          >
            {date}
          </Typography>

          <Paper>
            <List disablePadding>
              {notifs.map((notification, index) => (
                <Box key={notification.id}>
                  <ListItem
                    onClick={() => handleNotificationClick(notification)}
                    sx={{
                      cursor: 'pointer',
                      bgcolor: notification.isRead ? 'transparent' : 'action.hover',
                      '&:hover': { bgcolor: 'action.selected' }
                    }}
                  >
                    <ListItemIcon>
                      {getIcon(notification.category)}
                    </ListItemIcon>

                    <ListItemText
                      primary={
                        <Box
                          component="span"
                          sx={{ display: 'flex', alignItems: 'center', gap: 1 }}
                        >
                          <Typography
                            component="span"
                            variant="body1"
                            sx={{ fontWeight: notification.isRead ? 400 : 600 }}
                          >
                            {notification.title}
                          </Typography>

                          {!notification.isRead && (
                            <Chip label="New" size="small" color="primary" />
                          )}
                        </Box>
                      }
                      secondary={
                        <Box component="span">
                          <Typography
                            component="span"
                            variant="body2"
                            color="text.secondary"
                            display="block"
                          >
                            {notification.message}
                          </Typography>

                          <Typography
                            component="span"
                            variant="caption"
                            color="text.secondary"
                          >
                            {formatTimeAgo(notification.createdAt)}
                          </Typography>
                        </Box>
                      }
                    />

                    <Box sx={{ display: 'flex', gap: 1 }}>
                      {!notification.isRead && (
                        <IconButton
                          size="small"
                          onClick={(e) => {
                            e.stopPropagation();
                            onMarkAsRead(notification.id);
                          }}
                          title="Mark as read"
                        >
                          <CheckCircle fontSize="small" />
                        </IconButton>
                      )}
                      <IconButton
                        size="small"
                        onClick={(e) => handleDeleteClick(e, notification.id)}
                        title="Delete"
                      >
                        <Close fontSize="small" />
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
