import { useState } from 'react';
import { Box, Typography, Button, Tabs, Tab, Dialog, DialogTitle, DialogContent, IconButton, useTheme } from '@mui/material';
import CheckCircle from '@mui/icons-material/CheckCircle';
import SettingsIcon from '@mui/icons-material/Settings';
import Close from '@mui/icons-material/Close';
import Notifications from '@mui/icons-material/Notifications';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { notificationService } from '../../../services/notificationService';
import NotificationList from '../../../components/notifications/NotificationList';
import NotificationSettings from '../../../components/notifications/NotificationSettings';
import Loading from '../../../components/common/Loading';
import EmptyState from '../../../components/common/EmptyState';
import toast from 'react-hot-toast';
import {
  pageBackgroundStyle,
  elevatedSurfaceStyle,
} from '../../../theme/designSystem';

const NotificationCenter = () => {
  const theme = useTheme();
  const queryClient = useQueryClient();
  const [tabValue, setTabValue] = useState(0);
  const [showSettings, setShowSettings] = useState(false);

  const { data: notifications = [], isLoading } = useQuery({
    queryKey: ['notifications'],
    queryFn: notificationService.getNotifications
  });

  const markAsReadMutation = useMutation({
    mutationFn: notificationService.markAsRead,
    onSuccess: () => {
      queryClient.invalidateQueries(['notifications']);
    }
  });

  const markAllAsReadMutation = useMutation({
    mutationFn: notificationService.markAllAsRead,
    onSuccess: () => {
      queryClient.invalidateQueries(['notifications']);
      toast.success('All notifications marked as read');
    }
  });

  const deleteMutation = useMutation({
    mutationFn: notificationService.deleteNotification,
    onSuccess: () => {
      queryClient.invalidateQueries(['notifications']);
      toast.success('Notification deleted');
    }
  });

  const filteredNotifications = notifications.filter(n => {
    if (tabValue === 0) return !n.isRead && !n.disabledFor?.length; // Unread
    if (tabValue === 1) return n.category === 'announcement'; // Announcements
    if (tabValue === 2) return n.category !== 'announcement'; // Personal (drive, application, etc.)
    return true; // All
  });

  const unreadCount = notifications.filter(n => !n.isRead && !n.disabledFor?.length).length;
  const announcementCount = notifications.filter(n => n.category === 'announcement').length;
  const personalCount = notifications.filter(n => n.category !== 'announcement').length;

  if (isLoading) return <Loading />;

  return (
    <Box sx={{ bgcolor: theme.palette.mode === 'dark' ? 'background.default' : 'grey.50', minHeight: '100vh' }}>
      {/* Hero Header with Gradient */}
      <Box 
        sx={{ 
          background: theme.palette.mode === 'dark'
            ? 'linear-gradient(135deg, rgba(96, 165, 250, 0.1) 0%, rgba(52, 211, 153, 0.1) 100%)'
            : 'linear-gradient(135deg, #2C4A7C 0%, #0070C0 100%)',
          borderRadius: 3,
          pt: 4,
          pb: 5,
          mb: 3,
          position: 'relative',
          overflow: 'hidden',
          '&::before': {
            content: '""',
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: theme.palette.mode === 'dark'
              ? 'radial-gradient(circle at 50% 50%, rgba(96, 165, 250, 0.1) 0%, transparent 50%)'
              : 'radial-gradient(circle at 50% 50%, rgba(255, 255, 255, 0.1) 0%, transparent 50%)',
            pointerEvents: 'none'
          }
        }}
      >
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
                  border: theme.palette.mode === 'dark' ? '2px solid rgba(96, 165, 250, 0.3)' : '2px solid rgba(255, 255, 255, 0.3)',
                  position: 'relative'
                }}
              >
                <Notifications sx={{ fontSize: 48, color: theme.palette.mode === 'dark' ? '#60A5FA' : '#fff' }} />
                {unreadCount > 0 && (
                  <Box
                    sx={{
                      position: 'absolute',
                      top: 8,
                      right: 8,
                      bgcolor: '#EF4444',
                      color: 'white',
                      borderRadius: '50%',
                      width: 24,
                      height: 24,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      border: '2px solid white'
                    }}
                  >
                    {unreadCount}
                  </Box>
                )}
              </Box>
              <Box>
                <Typography 
                  variant="h3" 
                  sx={{ 
                    fontWeight: 800,
                    color: theme.palette.mode === 'dark' ? '#fff' : '#fff',
                    textShadow: theme.palette.mode === 'dark' ? '0 2px 10px rgba(0,0,0,0.3)' : '0 2px 10px rgba(0,0,0,0.2)',
                    mb: 1
                  }}
                >
                  Notifications
                </Typography>
                <Typography 
                  variant="h6" 
                  sx={{ 
                    color: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.95)',
                    fontWeight: 400
                  }}
                >
                  Stay updated with your placement activities
                </Typography>
              </Box>
            </Box>

            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
              {unreadCount > 0 && (
                <Button
                  variant="contained"
                  startIcon={<CheckCircle />}
                  onClick={() => markAllAsReadMutation.mutate()}
                  disabled={markAllAsReadMutation.isPending}
                  sx={{
                    bgcolor: theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.9)' : 'rgba(255, 255, 255, 0.95)',
                    color: theme.palette.mode === 'dark' ? '#0A0E1A' : '#667eea',
                    borderRadius: 2,
                    textTransform: 'none',
                    fontWeight: 700,
                    px: 3,
                    '&:hover': {
                      bgcolor: theme.palette.mode === 'dark' ? '#60A5FA' : '#fff',
                      transform: 'translateY(-2px)',
                      boxShadow: '0 8px 24px rgba(0, 0, 0, 0.15)'
                    }
                  }}
                >
                  Mark All as Read
                </Button>
              )}
              <Button
                variant="contained"
                startIcon={<SettingsIcon />}
                onClick={() => setShowSettings(true)}
                sx={{
                  bgcolor: theme.palette.mode === 'dark' ? 'rgba(26, 31, 46, 0.6)' : 'rgba(255, 255, 255, 0.9)',
                  color: theme.palette.mode === 'dark' ? '#fff' : '#667eea',
                  borderRadius: 2,
                  textTransform: 'none',
                  fontWeight: 700,
                  px: 3,
                  border: theme.palette.mode === 'dark' ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid rgba(102, 126, 234, 0.2)',
                  '&:hover': {
                    bgcolor: theme.palette.mode === 'dark' ? 'rgba(26, 31, 46, 0.8)' : 'rgba(255, 255, 255, 1)',
                    transform: 'translateY(-2px)',
                    boxShadow: '0 8px 24px rgba(0, 0, 0, 0.15)'
                  }
                }}
              >
                Settings
              </Button>
            </Box>
          </Box>
        </Box>
      </Box>

      <Box sx={{ maxWidth: 'lg', mx: 'auto', px: 3, pb: 6 }}>
        <Box 
          sx={{ 
            borderBottom: 1, 
            borderColor: 'divider', 
            mb: 3,
            bgcolor: theme.palette.mode === 'dark' ? 'rgba(26, 31, 46, 0.6)' : '#fff',
            borderRadius: '12px 12px 0 0',
            boxShadow: theme.palette.mode === 'dark' 
              ? '0 4px 20px rgba(0, 0, 0, 0.3)'
              : '0 2px 12px rgba(0, 0, 0, 0.08)'
          }}
        >
          <Tabs 
            value={tabValue} 
            onChange={(e, v) => setTabValue(v)}
            sx={{
              '& .MuiTab-root': {
                textTransform: 'none',
                fontWeight: 600,
                fontSize: '0.95rem'
              }
            }}
          >
            <Tab label={`Unread (${unreadCount})`} />
            <Tab label={`Announcements (${announcementCount})`} />
            <Tab label={`Personal (${personalCount})`} />
            <Tab label={`All (${notifications.length})`} />
          </Tabs>
        </Box>

      <NotificationList
        notifications={filteredNotifications}
        onMarkAsRead={markAsReadMutation.mutate}
        onDelete={deleteMutation.mutate}
      />

      {filteredNotifications.length === 0 && (
        <EmptyState
          icon="notifications"
          title={
            tabValue === 0 ? "No Unread Notifications" :
            tabValue === 1 ? "No Announcements" :
            tabValue === 2 ? "No Personal Notifications" :
            "No Notifications"
          }
          message={
            tabValue === 0 ? "You're all caught up! No new notifications." :
            tabValue === 1 ? "No campus-wide announcements yet." :
            tabValue === 2 ? "No personal alerts or updates." :
            "You don't have any notifications yet."
          }
        />
      )}

      {/* Settings Modal */}
      <Dialog
        open={showSettings}
        onClose={() => setShowSettings(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="h6">Notification Settings</Typography>
            <IconButton onClick={() => setShowSettings(false)} size="small">
              <Close />
            </IconButton>
          </Box>
        </DialogTitle>
        <DialogContent>
          <NotificationSettings />
        </DialogContent>
      </Dialog>
      </Box>
    </Box>
  );
};

export default NotificationCenter;
