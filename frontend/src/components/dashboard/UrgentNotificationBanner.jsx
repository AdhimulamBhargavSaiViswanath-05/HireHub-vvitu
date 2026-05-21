import { Alert, AlertTitle, Box, IconButton } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { useState } from 'react';

const UrgentNotificationBanner = ({ applications = [], upcomingEvents = [] }) => {
  const [open, setOpen] = useState(true);

  const getUrgentNotifications = () => {
    const notifications = [];

    // 🔹 Upcoming interviews (24–48 hrs)
    upcomingEvents.forEach(event => {
      if ((event.type || '').toLowerCase() === 'interview') {
        const eventDate = new Date(event.startTime);
        const now = new Date();
        const hoursUntil = (eventDate - now) / (1000 * 60 * 60);

        if (hoursUntil > 0 && hoursUntil <= 48) {
          notifications.push({
            id: `interview-${event.id}`,
            title: hoursUntil <= 24 ? 'Interview Scheduled Soon!' : 'Upcoming Interview',
            message: `${event.title} in ${Math.ceil(hoursUntil)} hours`,
            severity: hoursUntil <= 24 ? 'error' : 'warning'
          });
        }
      }
    });

    // 🔹 Deadline alerts
    applications.forEach(app => {
      if (app.deadline && app.status === 'applied') {
        const deadline = new Date(app.deadline);
        const hoursUntil = (deadline - new Date()) / (1000 * 60 * 60);

        if (hoursUntil > 0 && hoursUntil <= 24) {
          notifications.push({
            id: `deadline-${app.id}`,
            title: 'Application Deadline Alert',
            message: `${app.company} deadline in ${Math.ceil(hoursUntil)} hours`,
            severity: 'warning'
          });
        }
      }
    });

    // 🔹 Unverified documents
    const unverified = applications.filter(app =>
      Array.isArray(app.documents) &&
      app.documents.some(doc => doc.status !== 'verified')
    );

    if (unverified.length > 0) {
      notifications.push({
        id: 'docs',
        title: 'Documents Under Verification',
        message: `${unverified.length} application(s) have unverified documents`,
        severity: 'info'
      });
    }

    // 🔹 Recent shortlists
    const recentShortlists = applications.filter(app => {
      if (app.status === 'shortlisted') {
        const appliedAt = new Date(app.appliedAt);
        const days = (new Date() - appliedAt) / (1000 * 60 * 60 * 24);
        return days <= 7;
      }
      return false;
    });

    if (recentShortlists.length > 0) {
      notifications.push({
        id: 'shortlist',
        title: 'Congratulations!',
        message: `You were shortlisted for ${recentShortlists.length} application(s)!`,
        severity: 'success'
      });
    }

    return notifications;
  };

  const urgentNotifications = getUrgentNotifications();

  if (!open || urgentNotifications.length === 0) return null;

  return (
    <Box sx={{ mb: 3 }}>
      {urgentNotifications.map((n, index) => (
        <Alert
          key={n.id}
          severity={n.severity}
          sx={{ mb: 1 }}
          action={
            <IconButton size="small" onClick={() => index === urgentNotifications.length - 1 && setOpen(false)}>
              <CloseIcon fontSize="small" />
            </IconButton>
          }
        >
          <AlertTitle sx={{ fontWeight: 600 }}>{n.title}</AlertTitle>
          {n.message}
        </Alert>
      ))}
    </Box>
  );
};

export default UrgentNotificationBanner;
