import { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  Tabs,
  Tab,
  Chip,
  IconButton,
  Divider,
  Stack,
  Menu,
  MenuItem,
  Alert
} from '@mui/material';
import Close from '@mui/icons-material/Close';
import VideoCall from '@mui/icons-material/VideoCall';
import CalendarToday from '@mui/icons-material/CalendarToday';
import Person from '@mui/icons-material/Person';
import Repeat from '@mui/icons-material/Repeat';
import Notifications from '@mui/icons-material/Notifications';
import Download from '@mui/icons-material/Download';
import OpenInNew from '@mui/icons-material/OpenInNew';
import { format } from 'date-fns';
import { downloadICS, getGoogleCalendarUrl, getOutlookCalendarUrl } from '../../utils/icsExport';
import toast from 'react-hot-toast';

const TabPanel = ({ children, value, index }) => (
  <Box role="tabpanel" hidden={value !== index} sx={{ py: 2 }}>
    {value === index && children}
  </Box>
);

const EventDetailModal = ({ event, open, onClose, onRSVP }) => {
  const [activeTab, setActiveTab] = useState(0);
  const [exportAnchor, setExportAnchor] = useState(null);

  if (!event) return null;

  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
  };

  const handleExportClick = (e) => {
    setExportAnchor(e.currentTarget);
  };

  const handleExportClose = () => {
    setExportAnchor(null);
  };

  const handleDownloadICS = () => {
    downloadICS(event);
    toast.success('Calendar file downloaded');
    handleExportClose();
  };

  const handleGoogleCalendar = () => {
    window.open(getGoogleCalendarUrl(event), '_blank');
    handleExportClose();
  };

  const handleOutlookCalendar = () => {
    window.open(getOutlookCalendarUrl(event), '_blank');
    handleExportClose();
  };

  const getProviderIcon = (provider) => {
    const icons = {
      teams: '🟦',
      zoom: '🟦',
      meet: '🟢',
      hackerrank: '🟩'
    };
    return icons[provider] || '🔗';
  };

  const getProviderName = (provider) => {
    const names = {
      teams: 'Microsoft Teams',
      zoom: 'Zoom',
      meet: 'Google Meet',
      hackerrank: 'HackerRank'
    };
    return names[provider] || provider;
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth disableEnforceFocus>
      <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Box>
          <Typography variant="h6">{event.title}</Typography>
          <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
            <Chip label={event.type} size="small" color="primary" />
            {event.categories?.map(cat => (
              <Chip key={cat} label={cat} size="small" variant="outlined" />
            ))}
          </Stack>
        </Box>
        <IconButton onClick={onClose}>
          <Close />
        </IconButton>
      </DialogTitle>

      <Tabs value={activeTab} onChange={handleTabChange} sx={{ borderBottom: 1, borderColor: 'divider', px: 3 }}>
        <Tab label="Details" />
        <Tab label={`Participants (${event.attendees?.length || 0})`} />
        {event.recurrence?.rule && <Tab label="Recurrence" />}
      </Tabs>

      <DialogContent>
        {/* Details Tab */}
        <TabPanel value={activeTab} index={0}>
          {/* Online Meeting */}
          {event.onlineMeeting && (
            <Alert
              severity="info"
              icon={<VideoCall />}
              sx={{ mb: 2 }}
              action={
                <Button
                  size="small"
                  variant="contained"
                  startIcon={<OpenInNew />}
                  onClick={() => window.open(event.onlineMeeting.joinUrl, '_blank')}
                >
                  Join {getProviderName(event.onlineMeeting.provider)}
                </Button>
              }
            >
              <Typography variant="body2">
                Online meeting via {getProviderName(event.onlineMeeting.provider)}
              </Typography>
              {event.onlineMeeting.meetingCode && (
                <Typography variant="caption" display="block">
                  Meeting Code: <strong>{event.onlineMeeting.meetingCode}</strong>
                </Typography>
              )}
              {event.onlineMeeting.password && (
                <Typography variant="caption" display="block">
                  Password: <strong>{event.onlineMeeting.password}</strong>
                </Typography>
              )}
            </Alert>
          )}

          {/* Date & Time */}
          <Box sx={{ mb: 3 }}>
            <Typography variant="subtitle2" color="text.secondary" gutterBottom>
              <CalendarToday sx={{ fontSize: 16, mr: 1, verticalAlign: 'middle' }} />
              Date & Time
            </Typography>
            <Typography variant="body1">
              {format(new Date(event.startTime), 'EEEE, MMMM d, yyyy')}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {format(new Date(event.startTime), 'h:mm a')} - {format(new Date(event.endTime), 'h:mm a')}
              {event.timeZone && ` (${event.timeZone})`}
            </Typography>
          </Box>

          {/* Location */}
          <Box sx={{ mb: 3 }}>
            <Typography variant="subtitle2" color="text.secondary" gutterBottom>
              Location
            </Typography>
            <Typography variant="body1">{event.location || event.venue}</Typography>
          </Box>

          {/* Description */}
          <Box sx={{ mb: 3 }}>
            <Typography variant="subtitle2" color="text.secondary" gutterBottom>
              Description
            </Typography>
            <Typography variant="body2">{event.description}</Typography>
          </Box>

          {/* Organizer */}
          {event.organizer && (
            <Box sx={{ mb: 3 }}>
              <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                Organizer
              </Typography>
              <Typography variant="body2">{event.organizer.name}</Typography>
            </Box>
          )}

          {/* Reminders */}
          {event.reminders && event.reminders.length > 0 && (
            <Box sx={{ mb: 3 }}>
              <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                <Notifications sx={{ fontSize: 16, mr: 1, verticalAlign: 'middle' }} />
                Reminders
              </Typography>
              <Stack direction="row" spacing={1}>
                {event.reminders.map((minutes, idx) => (
                  <Chip
                    key={idx}
                    label={minutes >= 1440 ? `${minutes / 1440} day${minutes / 1440 > 1 ? 's' : ''} before` : minutes >= 60 ? `${minutes / 60} hour${minutes / 60 > 1 ? 's' : ''} before` : `${minutes} minutes before`}
                    size="small"
                    variant="outlined"
                  />
                ))}
              </Stack>
            </Box>
          )}
        </TabPanel>

        {/* Participants Tab */}
        <TabPanel value={activeTab} index={1}>
          <Alert severity="info" sx={{ mb: 2 }}>
            This feature shows event participants and attendance tracking.
          </Alert>

          <Typography variant="subtitle2" color="text.secondary" gutterBottom>
            Event organized for placement students
          </Typography>
        </TabPanel>

        {/* Recurrence Tab */}
        {event.recurrence?.rule && (
          <TabPanel value={activeTab} index={2}>
            <Box sx={{ p: 2, bgcolor: 'background.default', borderRadius: 1 }}>
              <Typography variant="subtitle2" gutterBottom>
                <Repeat sx={{ fontSize: 16, mr: 1, verticalAlign: 'middle' }} />
                Recurrence Pattern
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {event.recurrence.summary || event.recurrence.rule}
              </Typography>
              <Divider sx={{ my: 2 }} />
              <Typography variant="caption" color="text.secondary">
                Technical Rule: <code>{event.recurrence.rule}</code>
              </Typography>
            </Box>
          </TabPanel>
        )}
      </DialogContent>

      <DialogActions>
        <Button
          startIcon={<Download />}
          onClick={handleExportClick}
        >
          Export to Calendar
        </Button>
        <Menu
          anchorEl={exportAnchor}
          open={Boolean(exportAnchor)}
          onClose={handleExportClose}
        >
          <MenuItem onClick={handleGoogleCalendar}>
            <OpenInNew sx={{ mr: 1, fontSize: 18 }} />
            Google Calendar
          </MenuItem>
          <MenuItem onClick={handleOutlookCalendar}>
            <OpenInNew sx={{ mr: 1, fontSize: 18 }} />
            Outlook Calendar
          </MenuItem>
          <MenuItem onClick={handleDownloadICS}>
            <Download sx={{ mr: 1, fontSize: 18 }} />
            Download .ics file
          </MenuItem>
        </Menu>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
};

export default EventDetailModal;
