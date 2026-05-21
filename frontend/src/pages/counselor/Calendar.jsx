import React, { useState, useEffect } from 'react';
import {
  Box,
  Grid,
  Paper,
  Typography,
  Button,
  TextField,
  Chip,
  CircularProgress,
  Alert,
  ToggleButtonGroup,
  ToggleButton,
  Stack,
  Collapse,
  useTheme,
  InputAdornment
} from '@mui/material';
import ChevronLeft from '@mui/icons-material/ChevronLeft';
import ChevronRight from '@mui/icons-material/ChevronRight';
import Today from '@mui/icons-material/Today';
import CalendarMonth from '@mui/icons-material/CalendarMonth';
import ViewDay from '@mui/icons-material/ViewDay';
import PersonIcon from '@mui/icons-material/Person';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import Search from '@mui/icons-material/Search';
import FilterList from '@mui/icons-material/FilterList';
import EventIcon from '@mui/icons-material/Event';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, addMonths, subMonths, startOfWeek, endOfWeek, addDays, parseISO } from 'date-fns';
import toast from 'react-hot-toast';
import {
  pageContainerStyle,
  pageBackgroundStyle,
  heroSectionStyle,
  elevatedSurfaceStyle,
  SPACING,
  BORDERS,
  TYPOGRAPHY_SCALE
} from '../../theme/designSystem';
import {
  getCounselorEvents,
} from '../../services/counselorService';
import CalendarGrid from '../../components/calendar/CalendarGrid';
import EventsList from '../../components/calendar/EventsList';

export default function CounselorCalendar() {
  const theme = useTheme();
  const [view, setView] = useState('month'); // month, week, day, list
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTypes, setSelectedTypes] = useState(['All']);
  const [showFilters, setShowFilters] = useState(false);
  const [showAllUpcoming, setShowAllUpcoming] = useState(false);

  useEffect(() => {
    fetchEvents();
  }, [currentDate, view]);

  const normalizeEventType = (rawType) => {
    const value = String(rawType || '').toLowerCase().trim();
    if (value === 'interview' || value === 'session') return 'Interview';
    if (value === 'deadline' || value === 'blocked') return 'Deadline';
    if (value === 'announcement' || value === 'important') return 'Announcement';
    if (value === 'drive' || value === 'meeting') return 'Drive';
    return 'Announcement';
  };

  const fetchEvents = async () => {
    setLoading(true);
    try {
      // Calculate date range based on view
      const startDate = view === 'month'
        ? startOfWeek(startOfMonth(currentDate))
        : view === 'week'
        ? startOfWeek(currentDate)
        : currentDate;

      const endDate = view === 'month'
        ? endOfWeek(endOfMonth(currentDate))
        : view === 'week'
        ? endOfWeek(currentDate)
        : currentDate;

      const data = await getCounselorEvents({
        start_date: startDate.toISOString(),
        end_date: endDate.toISOString()
      });

      const normalizedEvents = Array.isArray(data.events) ? data.events.map((event) => ({
        ...event,
        type: normalizeEventType(event.eventType || event.type),
      })) : [];

      setEvents(normalizedEvents);
    } catch (error) {
      console.error('Error fetching events:', error);
      toast.error('Failed to load calendar events');
    } finally {
      setLoading(false);
    }
  };


  const getEventColor = (eventType) => {
    const colors = {
      Interview: 'success',
      Deadline: 'error',
      Announcement: 'warning',
      Drive: 'primary'
    };
    return colors[eventType] || 'default';
  };

  const getEventTypeLabel = (eventType) => {
    const labels = {
      Interview: 'Interview',
      Deadline: 'Deadline',
      Announcement: 'Announcement',
      Drive: 'Drive'
    };
    return labels[eventType] || 'Event';
  };

  const handleTypeToggle = (type) => {
    if (type === 'All') {
      setSelectedTypes(['All']);
    } else {
      const newTypes = selectedTypes.includes(type)
        ? selectedTypes.filter(t => t !== type)
        : [...selectedTypes.filter(t => t !== 'All'), type];
      setSelectedTypes(newTypes.length === 0 ? ['All'] : newTypes);
    }
  };

  // Filter events based on search and type
  const filteredEvents = events.filter(event => {
    const typeMatch = selectedTypes.includes('All') || selectedTypes.includes(event.type);
    const searchMatch = !searchQuery ||
      event.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      event.studentName?.toLowerCase().includes(searchQuery.toLowerCase());
    return typeMatch && searchMatch;
  });

  // Get upcoming events
  const upcomingEvents = filteredEvents
    .filter(event => new Date(event.startTime) >= new Date())
    .sort((a, b) => new Date(a.startTime) - new Date(b.startTime));

  const displayedUpcomingEvents = showAllUpcoming ? upcomingEvents : upcomingEvents.slice(0, 10);

  // Month View
  const renderMonthView = () => {
    const monthStart = startOfMonth(currentDate);
    const monthEnd = endOfMonth(currentDate);
    const calendarStart = startOfWeek(monthStart);
    const calendarEnd = endOfWeek(monthEnd);

    const days = eachDayOfInterval({ start: calendarStart, end: calendarEnd });
    const weeks = [];

    for (let i = 0; i < days.length; i += 7) {
      weeks.push(days.slice(i, i + 7));
    }

    return (
      <Box>
        {/* Day Headers */}
        <Grid container sx={{ mb: 1 }}>
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
            <Grid item sx={{ width: '14.28%', minWidth: 0 }} key={day}>
              <Box sx={{ p: 2, textAlign: 'center', fontWeight: 700, borderBottom: '2px solid', borderColor: 'divider', color: 'text.primary' }}>
                {day}
              </Box>
            </Grid>
          ))}
        </Grid>

        {/* Calendar Grid */}
        {weeks.map((week, weekIdx) => (
          <Grid container key={weekIdx} sx={{ mb: 1 }}>
            {week.map((day, dayIdx) => {
              const dayEvents = filteredEvents.filter(event =>
                isSameDay(parseISO(event.startTime), day)
              );

              return (
                <Grid item sx={{ width: '14.28%', minWidth: 0 }} key={dayIdx}>
                  <Paper
                    elevation={0}
                    sx={(theme) => ({
                      ...BORDERS.card(theme),
                      minHeight: 160,
                      p: 2,
                      backgroundColor: !isSameMonth(day, currentDate)
                        ? theme.palette.action.hover
                        : isSameDay(day, new Date())
                        ? theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.1)' : 'rgba(27, 54, 93, 0.05)'
                        : 'transparent',
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      '&:hover': {
                        boxShadow: theme.palette.mode === 'dark' ? '0 4px 12px rgba(96, 165, 250, 0.1)' : '0 2px 8px rgba(0, 0, 0, 0.1)'
                      }
                    })}
                  >
                    <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1, color: isSameDay(day, new Date()) ? 'primary.main' : 'text.primary' }}>
                      {format(day, 'd')}
                    </Typography>
                    <Box sx={{ mt: 1 }}>
                      {dayEvents.slice(0, 4).map((event, idx) => (
                        <Chip
                          key={idx}
                          label={event.title}
                          size="small"
                          color={getEventColor(event.type)}
                          sx={{ mb: 0.75, width: '100%', justifyContent: 'flex-start', fontSize: '0.75rem' }}
                        />
                      ))}
                      {dayEvents.length > 4 && (
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                          +{dayEvents.length - 4} more
                        </Typography>
                      )}
                    </Box>
                  </Paper>
                </Grid>
              );
            })}
          </Grid>
        ))}
      </Box>
    );
  };

  // List View
  const renderListView = () => {
    const upcomingEvents = filteredEvents
      .filter(event => new Date(event.startTime) >= new Date())
      .sort((a, b) => new Date(a.startTime) - new Date(b.startTime));

    return (
      <Box>
        {upcomingEvents.length === 0 ? (
          <Paper sx={{ ...elevatedSurfaceStyle(theme), p: 4, textAlign: 'center' }}>
            <Typography variant="body1" color="text.secondary">
              No upcoming events scheduled
            </Typography>
          </Paper>
        ) : (
          upcomingEvents.map((event) => (
            <Paper
              key={event._id}
              elevation={0}
              sx={(theme) => ({
                ...BORDERS.card(theme),
                p: 2,
                mb: 2,
                '&:hover': {
                  boxShadow: 2
                }
              })}
            >
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <Box sx={{ flex: 1 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                      <Chip label={getEventTypeLabel(event.type)} size="small" color={getEventColor(event.type)} />
                    <Typography variant="h6">{event.title}</Typography>
                  </Box>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    {format(parseISO(event.startTime), 'MMM d, yyyy • h:mm a')} - {format(parseISO(event.endTime), 'h:mm a')}
                  </Typography>
                  {event.studentName && (
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.5 }}>
                      <PersonIcon fontSize="small" />
                      <Typography variant="body2">{event.studentName}</Typography>
                    </Box>
                  )}
                  {event.location && (
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <LocationOnIcon fontSize="small" />
                      <Typography variant="body2">{event.location}</Typography>
                    </Box>
                  )}
                  {event.meetingLink && (
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <VideoCallIcon fontSize="small" />
                      <Typography variant="body2" component="a" href={event.meetingLink} target="_blank">
                        Open Link
                      </Typography>
                    </Box>
                  )}
                </Box>
              </Box>
            </Paper>
          ))
        )}
      </Box>
    );
  };

  if (loading && events.length === 0) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
        <CircularProgress size={60} />
      </Box>
    );
  }

  return (
    <Box sx={pageBackgroundStyle(theme)}>
      <Box sx={{ maxWidth: 'lg', mx: 'auto', px: 3, pb: 6 }}>
        <Box sx={heroSectionStyle(theme)}>
          <Box sx={{ position: 'relative', zIndex: 1 }}>
            <Box
              sx={{
                display: { xs: 'flex', lg: 'grid' },
                flexDirection: { xs: 'column', lg: 'unset' },
                gridTemplateColumns: { lg: 'minmax(0, 1fr) 340px' },
                alignItems: { xs: 'stretch', lg: 'start' },
                gap: 3,
                mb: 2,
              }}
            >
              <Box sx={{ flex: 1, width: '100%' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                  <Box
                    sx={{
                      width: 80,
                      height: 80,
                      borderRadius: '50%',
                      background: theme.palette.mode === 'dark'
                        ? 'rgba(96, 165, 250, 0.2)'
                        : 'rgba(255, 255, 255, 0.25)',
                      backdropFilter: 'blur(10px)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      border: theme.palette.mode === 'dark'
                        ? '2px solid rgba(96, 165, 250, 0.3)'
                        : '2px solid rgba(255, 255, 255, 0.3)',
                      boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)'
                    }}
                  >
                    <CalendarMonth sx={{ fontSize: 40, color: '#fff' }} />
                  </Box>
                  <Box sx={{ flex: 1 }}>
                    <Typography variant="h4" sx={{ fontWeight: 700, color: '#fff', mb: 0.5 }}>
                      Counselor Calendar
                    </Typography>
                    <Typography variant="body1" sx={{ color: 'rgba(255, 255, 255, 0.9)' }}>
                      Track student-linked events and placement milestones.
                    </Typography>
                  </Box>
                </Box>
              </Box>

              <Box sx={{ width: '100%', maxWidth: { xs: '100%', lg: 360 }, display: 'flex', justifyContent: 'flex-end', gap: 1.5, flexWrap: 'wrap' }}>
                <ToggleButtonGroup
                  value={view}
                  exclusive
                  onChange={(e, newView) => newView && setView(newView)}
                  size="small"
                  sx={{
                    bgcolor: 'rgba(255, 255, 255, 0.88)',
                    borderRadius: 2,
                    '& .MuiToggleButton-root': {
                      color: 'rgba(0, 0, 0, 0.6)',
                      border: 'none',
                      borderRadius: 2,
                      fontWeight: 600,
                      '&.Mui-selected': {
                        bgcolor: 'rgba(102, 126, 234, 0.15)',
                        color: '#667eea'
                      }
                    }
                  }}
                >
                  <ToggleButton value="month">
                    <CalendarMonth sx={{ mr: 0.5 }} />
                    Month
                  </ToggleButton>
                  <ToggleButton value="list">
                    <ViewDay sx={{ mr: 0.5 }} />
                    List
                  </ToggleButton>
                </ToggleButtonGroup>
              </Box>
            </Box>
          </Box>
        </Box>

        <Paper sx={{ ...elevatedSurfaceStyle(theme), p: 3, mb: 3, borderRadius: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3, pb: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
            <Box sx={{ p: 1.5, borderRadius: 2, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Search sx={{ fontSize: 28, color: theme.palette.mode === 'dark' ? '#60A5FA' : '#667eea' }} />
            </Box>
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>Search & Filter Events</Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>Find and organize counselor calendar events</Typography>
            </Box>
          </Box>

          <TextField
            fullWidth
            placeholder="Search events or student names..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search />
                </InputAdornment>
              )
            }}
            sx={{
              mb: 2,
              '& .MuiOutlinedInput-root': {
                borderRadius: 2,
                bgcolor: theme.palette.mode === 'dark' ? 'rgba(10, 14, 26, 0.4)' : 'grey.50'
              }
            }}
          />

          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              cursor: 'pointer',
              mb: 1,
              p: 1.5,
              borderRadius: 2,
              bgcolor: theme.palette.mode === 'dark' ? 'rgba(10, 14, 26, 0.4)' : 'grey.50'
            }}
            onClick={() => setShowFilters((prev) => !prev)}
          >
            <FilterList sx={{ color: theme.palette.mode === 'dark' ? '#60A5FA' : '#667eea' }} />
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              {showFilters ? 'Hide Filters' : 'Show Filters'}
            </Typography>
            {showFilters ? <ExpandLessIcon /> : <ExpandMoreIcon />}
          </Box>

          <Collapse in={showFilters}>
            <Box sx={{ mt: 2 }}>
              <Typography variant="caption" sx={{ display: 'block', mb: 1.5, fontWeight: 600, color: 'text.secondary', textTransform: 'uppercase' }}>
                Event Types:
              </Typography>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                <Chip
                  label="All Items"
                  onClick={() => handleTypeToggle('All')}
                  color={selectedTypes.includes('All') ? 'primary' : 'default'}
                  variant={selectedTypes.includes('All') ? 'filled' : 'outlined'}
                  size="medium"
                  sx={{ borderRadius: 2, fontWeight: 600 }}
                />
                <Chip
                  label="Interview"
                  onClick={() => handleTypeToggle('Interview')}
                  color={selectedTypes.includes('Interview') ? 'success' : 'default'}
                  variant={selectedTypes.includes('Interview') ? 'filled' : 'outlined'}
                  size="medium"
                  sx={{ borderRadius: 2, fontWeight: 600 }}
                />
                <Chip
                  label="Drive"
                  onClick={() => handleTypeToggle('Drive')}
                  color={selectedTypes.includes('Drive') ? 'primary' : 'default'}
                  variant={selectedTypes.includes('Drive') ? 'filled' : 'outlined'}
                  size="medium"
                  sx={{ borderRadius: 2, fontWeight: 600 }}
                />
                <Chip
                  label="Deadline"
                  onClick={() => handleTypeToggle('Deadline')}
                  color={selectedTypes.includes('Deadline') ? 'error' : 'default'}
                  variant={selectedTypes.includes('Deadline') ? 'filled' : 'outlined'}
                  size="medium"
                  sx={{ borderRadius: 2, fontWeight: 600 }}
                />
                <Chip
                  label="Announcement"
                  onClick={() => handleTypeToggle('Announcement')}
                  color={selectedTypes.includes('Announcement') ? 'warning' : 'default'}
                  variant={selectedTypes.includes('Announcement') ? 'filled' : 'outlined'}
                  size="medium"
                  sx={{ borderRadius: 2, fontWeight: 600 }}
                />
              </Stack>
            </Box>
          </Collapse>
        </Paper>

        {error && (
          <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>
            {error}
          </Alert>
        )}

        <Box sx={{ maxWidth: 'lg', mx: 'auto' }}>
          <Grid container spacing={3}>
            <Grid size={{ xs: 12, lg: view === 'month' ? 8 : 12 }}>
              {view === 'month' && (
                <CalendarGrid
                  currentDate={currentDate}
                  selectedDate={selectedDate}
                  events={filteredEvents}
                  onDateClick={setSelectedDate}
                  onMonthChange={setCurrentDate}
                />
              )}

              {view === 'list' && (
                <Paper sx={{ ...elevatedSurfaceStyle(theme), p: 3, borderRadius: 3 }}>
                  <EventsList events={filteredEvents} selectedDate={selectedDate} />
                </Paper>
              )}
            </Grid>

            {view === 'month' && (
              <Grid size={{ xs: 12, lg: 4 }}>
                <EventsList events={filteredEvents} selectedDate={selectedDate} />

                {upcomingEvents.length > 0 ? (
                  <Paper sx={{ ...elevatedSurfaceStyle(theme), mt: 3, p: 3, borderRadius: 3 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                        <EventIcon color="primary" />
                        <Typography variant="h6" sx={{ fontWeight: 700 }}>
                          Upcoming Events ({upcomingEvents.length})
                        </Typography>
                      </Box>
                      {upcomingEvents.length > 10 && (
                        <Button
                          size="small"
                          onClick={() => setShowAllUpcoming((prev) => !prev)}
                          endIcon={showAllUpcoming ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                          sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600 }}
                        >
                          {showAllUpcoming ? 'Show Less' : 'View All'}
                        </Button>
                      )}
                    </Box>

                    <Box sx={{ maxHeight: showAllUpcoming ? 'none' : 600, overflowY: 'auto' }}>
                      {displayedUpcomingEvents.map((event) => (
                        <Paper key={event._id} elevation={0} sx={{ ...elevatedSurfaceStyle(theme), p: 2, mb: 2 }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                            <Chip label={getEventTypeLabel(event.type)} size="small" color={getEventColor(event.type)} />
                            <Typography variant="subtitle2" sx={{ fontWeight: 600, flex: 1 }}>
                              {event.title}
                            </Typography>
                          </Box>
                          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                            {format(parseISO(event.startTime), 'MMM d, yyyy • h:mm a')}
                          </Typography>
                          {event.studentName && (
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                              <PersonIcon fontSize="small" />
                              <Typography variant="caption">{event.studentName}</Typography>
                            </Box>
                          )}
                        </Paper>
                      ))}
                    </Box>
                  </Paper>
                ) : (
                  <Paper sx={{ ...elevatedSurfaceStyle(theme), mt: 3, p: 3, borderRadius: 3, textAlign: 'center' }}>
                    <EventIcon sx={{ fontSize: 48, color: 'text.secondary', mb: 1, opacity: 0.5 }} />
                    <Typography variant="body2" color="text.secondary">
                      No upcoming events
                    </Typography>
                  </Paper>
                )}
              </Grid>
            )}
          </Grid>
        </Box>
      </Box>

    </Box>
  );
}
