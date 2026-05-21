import { useState } from 'react';
import {
  Card,
  CardContent,
  Typography,
  Box,
  Chip,
  IconButton,
  Button,
  Stack,
  useTheme
} from '@mui/material';
import EventIcon from '@mui/icons-material/Event';
import AccessTime from '@mui/icons-material/AccessTime';
import LocationOn from '@mui/icons-material/LocationOn';
import Business from '@mui/icons-material/Business';
import EventAvailable from '@mui/icons-material/EventAvailable';
import VideoCall from '@mui/icons-material/VideoCall';
import CheckCircle from '@mui/icons-material/CheckCircle';
import OpenInNew from '@mui/icons-material/OpenInNew';
import Download from '@mui/icons-material/Download';
import Star from '@mui/icons-material/Star';
import StarBorder from '@mui/icons-material/StarBorder';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { applicationService } from '../../services/applicationService';
import { calendarService } from '../../services/calendarService';
import DeadlineProgressBar from '../common/DeadlineProgressBar';
import StatusChip from '../common/StatusChip';
import toast from 'react-hot-toast';
import EventDetailModal from './EventDetailModal';

const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(/\/$/, '');

const EventCard = ({ event, onRSVP }) => {
  const theme = useTheme();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [isImportant, setIsImportant] = useState(event.isImportant || false);

  // Check if user has applied to this drive
  const { data: applications = [] } = useQuery({
    queryKey: ['my-applications'],
    queryFn: applicationService.getMyApplications,
    staleTime: 5 * 60 * 1000 // 5 minutes
  });

  const hasApplied = event.driveId && applications.some(app => app.driveId === event.driveId);

  const getTypeColor = () => {
    const colors = {
      'Interview': 'success',
      'Drive': 'primary',
      'Deadline': 'error',
      'Announcement': 'warning',
      'Other': 'info'
    };
    return colors[event.type] || 'default';
  };

  const getTypeIcon = () => {
    const icons = {
      'Interview': <EventIcon />,
      'Drive': <Business />,
      'Deadline': <AccessTime />,
      'Announcement': <EventAvailable />
    };
    return icons[event.type] || <EventIcon />;
  };

  const handleViewDetails = () => {
    // If it's a drive event with driveId, navigate to drive page
    if (event.type === 'Drive' && event.driveId) {
      navigate(`/student/drives/${event.driveId}`);
    } else {
      setDetailModalOpen(true);
    }
  };

  const handleViewDrive = () => {
    if (event.driveId) {
      navigate(`/student/drives/${event.driveId}`);
    }
  };

  const handleExport = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/student/calendar/events/${event.id}/export`, {
        headers: {
          'Authorization': `Bearer ${sessionStorage.getItem('access_token')}`
        }
      });
      
      if (!response.ok) throw new Error('Export failed');
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${event.company || 'event'}-${event.type}.ics`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Failed to export event:', error);
    }
  };

  const handleJoinMeeting = () => {
    if (event.onlineMeeting?.joinUrl) {
      window.open(event.onlineMeeting.joinUrl, '_blank');
    }
  };

  const handleToggleImportant = async () => {
    try {
      const newStatus = !isImportant;
      await calendarService.toggleImportant(event.id, newStatus);
      setIsImportant(newStatus);
      queryClient.invalidateQueries(['calendar-events']);
      toast.success(newStatus ? 'Marked as important' : 'Removed from important');
    } catch (error) {
      toast.error('Failed to update event');
    }
  };

  const getProviderBadge = () => {
    if (!event.onlineMeeting) return null;
    
    const providerInfo = {
      teams: { label: 'Teams', color: '#5B5FC7' },
      zoom: { label: 'Zoom', color: '#2D8CFF' },
      meet: { label: 'Meet', color: '#34A853' },
      hackerrank: { label: 'HackerRank', color: '#1BA94C' }
    };

    const info = providerInfo[event.onlineMeeting.provider] || { label: 'Online', color: '#666' };
    
    return (
      <Chip
        size="small"
        label={info.label}
        sx={{ bgcolor: info.color, color: 'white', fontSize: '0.7rem' }}
        icon={<VideoCall sx={{ color: 'white !important' }} />}
      />
    );
  };

  return (
    <Card
      sx={{
        height: '100%',
        borderLeft: 4,
        borderColor: `${getTypeColor()}.main`,
        borderRadius: 3,
        bgcolor: theme.palette.mode === 'dark' ? 'rgba(26, 31, 46, 0.6)' : '#fff',
        border: theme.palette.mode === 'dark' ? '1px solid rgba(96, 165, 250, 0.1)' : '1px solid',
        borderLeftWidth: 4,
        transition: 'all 0.2s',
        '&:hover': {
          transform: 'translateY(-4px)',
          boxShadow: theme.palette.mode === 'dark'
            ? '0 8px 24px rgba(96, 165, 250, 0.15)'
            : '0 8px 24px rgba(0, 0, 0, 0.12)'
        }
      }}
    >
      <CardContent>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
          <Stack direction="row" spacing={0.5} flexWrap="wrap">
            <Chip
              label={event.type}
              color={getTypeColor()}
              size="small"
              icon={getTypeIcon()}
            />
            {getProviderBadge()}
            {hasApplied && (
              <Chip
                label="Applied"
                color="success"
                size="small"
                icon={<CheckCircle sx={{ fontSize: 14 }} />}
                variant="outlined"
              />
            )}
          </Stack>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Typography variant="caption" color="text.secondary">
              {format(new Date(event.startTime), 'MMM dd, yyyy')}
            </Typography>
            <IconButton 
              size="small" 
              onClick={handleToggleImportant}
              sx={{ color: isImportant ? 'warning.main' : 'action.disabled' }}
            >
              {isImportant ? <Star /> : <StarBorder />}
            </IconButton>
          </Box>
        </Box>

        <Typography variant="h6" gutterBottom sx={{ fontWeight: 600 }}>
          {event.title}
        </Typography>

        {event.description && (
          <Typography variant="body2" color="text.secondary" paragraph>
            {event.description}
          </Typography>
        )}

        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
          {event.time && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <AccessTime sx={{ fontSize: 16, color: 'text.secondary' }} />
              <Typography variant="caption" color="text.secondary">
                {event.time}
              </Typography>
            </Box>
          )}

          {event.location && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <LocationOn sx={{ fontSize: 16, color: 'text.secondary' }} />
              <Typography variant="caption" color="text.secondary">
                {event.location}
              </Typography>
            </Box>
          )}

          {event.company && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Business sx={{ fontSize: 16, color: 'text.secondary' }} />
              <Typography variant="caption" color="text.secondary">
                {event.company}
              </Typography>
            </Box>
          )}
        </Box>

        <Stack direction="row" spacing={1} sx={{ mt: 2 }} flexWrap="wrap">
          {event.onlineMeeting && (
            <Button
              size="small"
              variant="contained"
              startIcon={<VideoCall />}
              onClick={handleJoinMeeting}
            >
              Join
            </Button>
          )}
          {event.type === 'Drive' && event.driveId && (
            <Button
              size="small"
              variant="contained"
              color="primary"
              startIcon={<OpenInNew />}
              onClick={handleViewDrive}
            >
              View Drive
            </Button>
          )}
          <Button
            size="small"
            variant="outlined"
            startIcon={<Download />}
            onClick={handleExport}
          >
            Add to Calendar
          </Button>
          <Button
            size="small"
            variant="outlined"
            onClick={handleViewDetails}
          >
            {event.type === 'Drive' && event.driveId ? 'Quick View' : 'View Details'}
          </Button>
        </Stack>
      </CardContent>

      {/* Event Detail Modal */}
      <EventDetailModal
        event={event}
        open={detailModalOpen}
        onClose={() => setDetailModalOpen(false)}
        onRSVP={onRSVP}
      />
    </Card>
  );
};

export default EventCard;
