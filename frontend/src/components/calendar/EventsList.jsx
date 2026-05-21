import {
  Paper,
  Typography,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Box,
  Chip,
  useTheme
} from '@mui/material';
import EventIcon from '@mui/icons-material/Event';
import Business from '@mui/icons-material/Business';
import AccessTime from '@mui/icons-material/AccessTime';
import LocationOn from '@mui/icons-material/LocationOn';
import EventAvailable from '@mui/icons-material/EventAvailable';
import { format, isSameDay } from 'date-fns';

const EventsList = ({ events, selectedDate }) => {
  const theme = useTheme();
  
  const filteredEvents = events
    .filter(event =>
      isSameDay(new Date(event.startTime || event.date), selectedDate)
    )
    .sort((a, b) => {
      if (!a.time || !b.time) return 0;
      return a.time.localeCompare(b.time);
    });

  const getTypeColor = (type) => {
    const colors = {
      Interview: 'success',
      Drive: 'primary',
      Deadline: 'error',
      Announcement: 'warning',
      Other: 'info'
    };
    return colors[type] || 'default';
  };

  const getIcon = (type) => {
    const icons = {
      Interview: <EventIcon color="success" />,
      Drive: <Business color="primary" />,
      Deadline: <AccessTime color="error" />,
      Announcement: <EventAvailable color="warning" />
    };
    return icons[type] || <EventIcon />;
  };

  if (filteredEvents.length === 0) {
    return (
      <Paper 
        sx={{ 
          p: 4, 
          textAlign: 'center',
          borderRadius: 3,
          bgcolor: theme.palette.mode === 'dark' ? 'rgba(26, 31, 46, 0.6)' : '#fff',
          border: theme.palette.mode === 'dark' ? '1px solid rgba(96, 165, 250, 0.1)' : '1px solid',
          borderColor: 'divider',
          boxShadow: theme.palette.mode === 'dark' 
            ? '0 4px 20px rgba(0, 0, 0, 0.3)'
            : '0 2px 12px rgba(0, 0, 0, 0.08)'
        }}
      >
        <EventIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} />
        <Typography variant="body2" color="text.secondary">
          No events scheduled for this day
        </Typography>
      </Paper>
    );
  }

  return (
    <Paper
      sx={{ 
        borderRadius: 3,
        bgcolor: theme.palette.mode === 'dark' ? 'rgba(26, 31, 46, 0.6)' : '#fff',
        border: theme.palette.mode === 'dark' ? '1px solid rgba(96, 165, 250, 0.1)' : '1px solid',
        borderColor: 'divider',
        boxShadow: theme.palette.mode === 'dark' 
          ? '0 4px 20px rgba(0, 0, 0, 0.3)'
          : '0 2px 12px rgba(0, 0, 0, 0.08)'
      }}
    >
      <Box 
        sx={{ 
          p: 3, 
          borderBottom: 1, 
          borderColor: theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.1)' : 'divider',
          background: theme.palette.mode === 'dark'
            ? 'linear-gradient(135deg, rgba(96, 165, 250, 0.05) 0%, rgba(52, 211, 153, 0.05) 100%)'
            : 'linear-gradient(135deg, rgba(102, 126, 234, 0.03) 0%, rgba(118, 75, 162, 0.03) 100%)'
        }}
      >
        <Typography variant="h6" sx={{ fontWeight: 700 }}>
          Events on {format(selectedDate, 'MMMM dd, yyyy')}
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
          {filteredEvents.length}{' '}
          {filteredEvents.length === 1 ? 'event' : 'events'}
        </Typography>
      </Box>

      <List sx={{ p: 1 }}>
        {filteredEvents.map((event) => (
          <ListItem
            key={event.id || `${event.type}-${event.startTime}`}
            sx={{
              borderLeft: 4,
              borderColor: `${getTypeColor(event.type)}.main`,
              borderRadius: 2,
              mb: 1,
              bgcolor: theme.palette.mode === 'dark' ? 'rgba(10, 14, 26, 0.3)' : 'grey.50',
              transition: 'all 0.2s',
              '&:hover': { 
                bgcolor: theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.05)' : 'action.hover',
                transform: 'translateX(4px)',
                boxShadow: theme.palette.mode === 'dark'
                  ? '0 4px 12px rgba(96, 165, 250, 0.1)'
                  : '0 2px 8px rgba(0, 0, 0, 0.05)'
              }
            }}
          >
            <ListItemIcon>{getIcon(event.type)}</ListItemIcon>

            <ListItemText
              primary={
                <Box
                  component="span"
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1
                  }}
                >
                  <Typography
                    component="span"
                    variant="subtitle1"
                    sx={{ fontWeight: 600 }}
                  >
                    {event.title}
                  </Typography>

                  <Chip
                    label={event.type}
                    size="small"
                    color={getTypeColor(event.type)}
                  />
                </Box>
              }
              secondary={
                <Box component="span">
                  {event.time && (
                    <Typography
                      component="span"
                      variant="body2"
                      color="text.secondary"
                      display="block"
                    >
                      {event.time}
                    </Typography>
                  )}

                  {event.location && (
                    <Typography
                      component="span"
                      variant="caption"
                      display="flex"
                      alignItems="center"
                      gap={0.5}
                    >
                      <LocationOn sx={{ fontSize: 14 }} />
                      {event.location}
                    </Typography>
                  )}

                  {event.company && (
                    <Typography
                      component="span"
                      variant="caption"
                      display="flex"
                      alignItems="center"
                      gap={0.5}
                    >
                      <Business sx={{ fontSize: 14 }} />
                      {event.company}
                    </Typography>
                  )}

                  {event.description && (
                    <Typography
                      component="span"
                      variant="caption"
                      display="block"
                      sx={{ mt: 0.5 }}
                    >
                      {event.description}
                    </Typography>
                  )}
                </Box>
              }
            />
          </ListItem>
        ))}
      </List>
    </Paper>
  );
};

export default EventsList;
