import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Container,
  Typography,
  Box,
  Card,
  CardContent,
  Chip,
  Alert,
  Grid,
  Paper
} from '@mui/material';
import CalendarMonth from '@mui/icons-material/CalendarMonth';
import VideoCall from '@mui/icons-material/VideoCall';
import LocationOn from '@mui/icons-material/LocationOn';
import Warning from '@mui/icons-material/Warning';
import Schedule from '@mui/icons-material/Schedule';
import { calendarService } from '../services/calendarService';
import { Loading } from '../components/common/Loading';
import { format, parseISO, startOfMonth, endOfMonth } from 'date-fns';

const CalendarView = () => {
  const [selectedDate, setSelectedDate] = useState(new Date());

  const startDate = startOfMonth(selectedDate);
  const endDate = endOfMonth(selectedDate);

  const { data: events = [], isLoading } = useQuery({
    queryKey: ['calendarEvents', startDate, endDate],
    queryFn: () => calendarService.getEventsInRange(
      startDate.toISOString(),
      endDate.toISOString()
    )
  });

  const getEventTypeColor = (type) => {
    switch (type) {
      case 'interview': return 'primary';
      case 'test': return 'warning';
      case 'deadline': return 'error';
      default: return 'default';
    }
  };

  const getEventIcon = (event) => {
    if (event.isOnline) return <VideoCall fontSize="small" />;
    return <LocationOn fontSize="small" />;
  };

  if (isLoading) return <Loading />;

  // Group events by date
  const eventsByDate = events.reduce((acc, event) => {
    const date = format(parseISO(event.startTime), 'yyyy-MM-dd');
    if (!acc[date]) acc[date] = [];
    acc[date].push(event);
    return acc;
  }, {});

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      {/* Header */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
          📅 Placement Calendar
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Your upcoming interviews, tests, and important deadlines
        </Typography>
      </Box>

      {/* Conflict Warning */}
      {events.some(e => e.hasConflict) && (
        <Alert severity="warning" icon={<Warning />} sx={{ mb: 3 }}>
          ⚠️ You have conflicting events in your schedule. Please contact the placement office to reschedule.
        </Alert>
      )}

      {/* Events Timeline */}
      {events.length === 0 ? (
        <Paper sx={{ p: 4, textAlign: 'center' }}>
          <CalendarMonth sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
          <Typography variant="h6" color="text.secondary">
            No events scheduled yet
          </Typography>
        </Paper>
      ) : (
        <Grid container spacing={3}>
          {Object.entries(eventsByDate)
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([date, dayEvents]) => (
              <Grid item xs={12} key={date}>
                <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                  {format(parseISO(date), 'EEEE, MMMM dd, yyyy')}
                </Typography>
                {dayEvents.map((event) => (
                  <Card
                    key={event.id}
                    sx={{
                      mb: 2,
                      borderLeft: event.hasConflict ? '4px solid' : 'none',
                      borderLeftColor: 'error.main',
                      bgcolor: event.hasConflict ? 'error.lighter' : 'background.paper'
                    }}
                  >
                    <CardContent>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                        <Box>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                            <Typography variant="h6" sx={{ fontWeight: 600 }}>
                              {event.title}
                            </Typography>
                            <Chip
                              label={event.eventType}
                              size="small"
                              color={getEventTypeColor(event.eventType)}
                            />
                            {event.hasConflict && (
                              <Chip
                                label="Conflict"
                                size="small"
                                color="error"
                                icon={<Warning />}
                              />
                            )}
                          </Box>
                          {event.description && (
                            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                              {event.description}
                            </Typography>
                          )}
                        </Box>
                      </Box>

                      <Grid container spacing={2}>
                        <Grid item xs={12} sm={6}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Schedule fontSize="small" color="action" />
                            <Typography variant="body2">
                              {format(parseISO(event.startTime), 'h:mm a')} - {format(parseISO(event.endTime), 'h:mm a')}
                            </Typography>
                          </Box>
                        </Grid>
                        <Grid item xs={12} sm={6}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            {getEventIcon(event)}
                            <Typography variant="body2">
                              {event.isOnline ? (
                                event.meetingLink ? (
                                  <a href={event.meetingLink} target="_blank" rel="noopener noreferrer">
                                    Join Meeting
                                  </a>
                                ) : (
                                  'Online'
                                )
                              ) : (
                                event.location || 'Location TBA'
                              )}
                            </Typography>
                          </Box>
                        </Grid>
                      </Grid>

                      {event.hasConflict && (
                        <Alert severity="warning" sx={{ mt: 2 }}>
                          This event conflicts with other events in your schedule. Please contact the placement office.
                        </Alert>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </Grid>
            ))}
        </Grid>
      )}
    </Container>
  );
};

export default CalendarView;
