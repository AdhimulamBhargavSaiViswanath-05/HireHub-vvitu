import { useEffect, useMemo, useState } from 'react';
import {
  Box,
  Typography,
  ToggleButtonGroup,
  ToggleButton,
  Grid,
  Button,
  TextField,
  Chip,
  Stack,
  Paper,
  InputAdornment,
  Collapse,
  Alert,
  useTheme,
} from '@mui/material';
import CalendarMonth from '@mui/icons-material/CalendarMonth';
import ViewDay from '@mui/icons-material/ViewDay';
import Today from '@mui/icons-material/Today';
import Search from '@mui/icons-material/Search';
import FilterList from '@mui/icons-material/FilterList';
import ExpandMore from '@mui/icons-material/ExpandMore';
import ExpandLess from '@mui/icons-material/ExpandLess';
import EventIcon from '@mui/icons-material/Event';
import BusinessIcon from '@mui/icons-material/Business';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { getHODEvents } from '../../services/hodService';
import CalendarGrid from '../../components/calendar/CalendarGrid';
import EventsList from '../../components/calendar/EventsList';
import { pageBackgroundStyle, heroSectionStyle, elevatedSurfaceStyle } from '../../theme/designSystem';

const normalizeEventType = (rawType) => {
  const value = String(rawType || '').toLowerCase().trim();
  if (value === 'interview' || value === 'session') return 'Interview';
  if (value === 'deadline' || value === 'blocked') return 'Deadline';
  if (value === 'meeting' || value === 'drive') return 'Drive';
  if (value === 'important' || value === 'announcement') return 'Announcement';
  return 'Announcement';
};

const toSafeDate = (value) => {
  const dt = value ? new Date(value) : null;
  if (!dt || Number.isNaN(dt.getTime())) return null;
  return dt;
};

export default function HODCalendar() {
  const theme = useTheme();
  const [viewMode, setViewMode] = useState('month');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTypes, setSelectedTypes] = useState(['All']);
  const [showFilters, setShowFilters] = useState(false);
  const [showAllUpcoming, setShowAllUpcoming] = useState(false);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchEvents();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentDate, viewMode]);

  const fetchEvents = async () => {
    setLoading(true);
    try {
      const start = viewMode === 'month'
        ? new Date(currentDate.getFullYear(), currentDate.getMonth(), 1)
        : currentDate;
      const end = viewMode === 'month'
        ? new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0, 23, 59, 59, 999)
        : currentDate;

      const response = await getHODEvents({
        start_date: start.toISOString(),
        end_date: end.toISOString(),
      });

      const normalized = Array.isArray(response?.events)
        ? response.events.map((event) => {
            const type = normalizeEventType(event.eventType || event.type);
          const startTime = event.startTime || event.start_date || event.date || new Date().toISOString();
            const endTime = event.endTime || startTime;
          const startDate = toSafeDate(startTime);
          const endDate = toSafeDate(endTime) || startDate;
          const normalizedStart = startDate ? startDate.toISOString() : new Date().toISOString();
          const normalizedEnd = endDate ? endDate.toISOString() : normalizedStart;

            return {
              id: event._id || event.id,
              title: event.title || 'Department Event',
              description: event.description || '',
              type,
              company: event.companyName || event.driveName || '',
              studentName: event.studentName || '',
              location: event.location || '',
            startTime: normalizedStart,
            endTime: normalizedEnd,
            time: `${format(new Date(normalizedStart), 'hh:mm a')} - ${format(new Date(normalizedEnd), 'hh:mm a')}`,
            };
          })
        : [];

      setEvents(normalized);
      setError(null);
    } catch (err) {
      console.error('Error fetching HOD events:', err);
      setError(err.message || 'Failed to load calendar events');
      toast.error('Failed to load calendar events');
    } finally {
      setLoading(false);
    }
  };

  const handleToday = () => {
    const today = new Date();
    setCurrentDate(today);
    setSelectedDate(today);
  };

  const handleTypeToggle = (type) => {
    if (type === 'All') {
      setSelectedTypes(['All']);
      return;
    }

    const newTypes = selectedTypes.includes(type)
      ? selectedTypes.filter((value) => value !== type)
      : [...selectedTypes.filter((value) => value !== 'All'), type];

    setSelectedTypes(newTypes.length === 0 ? ['All'] : newTypes);
  };

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return events.filter((event) => {
      const typeMatch = selectedTypes.includes('All') || selectedTypes.includes(event.type);
      const searchMatch = !q ||
        String(event.title || '').toLowerCase().includes(q) ||
        String(event.description || '').toLowerCase().includes(q) ||
        String(event.company || '').toLowerCase().includes(q) ||
        String(event.studentName || '').toLowerCase().includes(q) ||
        String(event.location || '').toLowerCase().includes(q);
      return typeMatch && searchMatch;
    });
  }, [events, selectedTypes, searchQuery]);

  const upcomingEvents = useMemo(() => {
    return filteredEvents
      .filter((event) => {
        const startDate = toSafeDate(event.startTime);
        return startDate ? startDate >= new Date() : false;
      })
      .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
  }, [filteredEvents]);

  const displayedUpcomingEvents = showAllUpcoming ? upcomingEvents : upcomingEvents.slice(0, 10);

  if (loading && events.length === 0) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
        <Typography color="text.secondary">Loading calendar...</Typography>
      </Box>
    );
  }

  return (
    <Box sx={pageBackgroundStyle(theme)}>
      <Box sx={{ maxWidth: 'lg', mx: 'auto', px: 3, pb: 6 }}>
        {error && (
          <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>
            {error}
          </Alert>
        )}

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
                      HOD Calendar
                    </Typography>
                    <Typography variant="body1" sx={{ color: 'rgba(255, 255, 255, 0.9)' }}>
                      View department events, interviews, deadlines, and milestones.
                    </Typography>
                  </Box>
                </Box>
              </Box>

              <Box sx={{ width: '100%', maxWidth: { xs: '100%', lg: 360 }, display: 'flex', justifyContent: 'flex-end', gap: 1.5, flexWrap: 'wrap' }}>
                <Button
                  variant="contained"
                  startIcon={<Today />}
                  onClick={handleToday}
                  sx={{
                    bgcolor: 'rgba(255, 255, 255, 0.95)',
                    color: 'primary.main',
                    borderRadius: 2,
                    textTransform: 'none',
                    fontWeight: 700,
                    px: 2.5,
                    '&:hover': {
                      bgcolor: 'rgba(255, 255, 255, 1)'
                    }
                  }}
                >
                  Today
                </Button>

                <ToggleButtonGroup
                  value={viewMode}
                  exclusive
                  onChange={(e, value) => value && setViewMode(value)}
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
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>Find department events and student milestones</Typography>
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
            {showFilters ? <ExpandLess /> : <ExpandMore />}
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

        {viewMode === 'month' ? (
          <Grid container spacing={3}>
            <Grid size={{ xs: 12, lg: 8 }}>
              <CalendarGrid
                currentDate={currentDate}
                selectedDate={selectedDate}
                events={filteredEvents}
                onDateClick={setSelectedDate}
                onMonthChange={setCurrentDate}
              />
            </Grid>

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
                        endIcon={showAllUpcoming ? <ExpandLess /> : <ExpandMore />}
                        sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600 }}
                      >
                        {showAllUpcoming ? 'Show Less' : 'View All'}
                      </Button>
                    )}
                  </Box>

                  <Box sx={{ maxHeight: showAllUpcoming ? 'none' : 600, overflowY: 'auto' }}>
                    {displayedUpcomingEvents.map((event) => (
                      <Paper key={event.id} elevation={0} sx={{ ...elevatedSurfaceStyle(theme), p: 2, mb: 2 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                          <Chip label={event.type} size="small" color={event.type === 'Interview' ? 'success' : event.type === 'Deadline' ? 'error' : event.type === 'Drive' ? 'primary' : 'warning'} />
                          <Typography variant="subtitle2" sx={{ fontWeight: 600, flex: 1 }}>
                            {event.title}
                          </Typography>
                        </Box>
                        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                          {format(new Date(event.startTime), 'MMM d, yyyy • h:mm a')}
                        </Typography>
                        {!!event.company && (
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.5 }}>
                            <BusinessIcon fontSize="small" />
                            <Typography variant="body2">{event.company}</Typography>
                          </Box>
                        )}
                        {!!event.studentName && (
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.5 }}>
                            <EventIcon fontSize="small" />
                            <Typography variant="body2">{event.studentName}</Typography>
                          </Box>
                        )}
                        {!!event.location && (
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            <LocationOnIcon fontSize="small" />
                            <Typography variant="body2">{event.location}</Typography>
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
          </Grid>
        ) : (
          <Paper sx={{ ...elevatedSurfaceStyle(theme), p: 3, borderRadius: 3 }}>
            {upcomingEvents.length === 0 ? (
              <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 3 }}>
                No upcoming events scheduled
              </Typography>
            ) : (
              <Box>
                {upcomingEvents.map((event) => (
                  <Paper key={event.id} elevation={0} sx={{ ...elevatedSurfaceStyle(theme), p: 2, mb: 2 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                      <Chip label={event.type} size="small" color={event.type === 'Interview' ? 'success' : event.type === 'Deadline' ? 'error' : event.type === 'Drive' ? 'primary' : 'warning'} />
                      <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>{event.title}</Typography>
                    </Box>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
                      {format(new Date(event.startTime), 'MMM d, yyyy • h:mm a')} - {format(new Date(event.endTime), 'h:mm a')}
                    </Typography>
                    {!!event.company && (
                      <Typography variant="body2" sx={{ mb: 0.25 }}>Company: {event.company}</Typography>
                    )}
                    {!!event.studentName && (
                      <Typography variant="body2" sx={{ mb: 0.25 }}>Student: {event.studentName}</Typography>
                    )}
                    {!!event.location && (
                      <Typography variant="body2">Location: {event.location}</Typography>
                    )}
                  </Paper>
                ))}
              </Box>
            )}
          </Paper>
        )}
      </Box>
    </Box>
  );
}
