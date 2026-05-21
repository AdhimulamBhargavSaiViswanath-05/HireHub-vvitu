import { useMemo, useState } from 'react';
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
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';

import {
  getParentCalendarEvents,
  getChildProfile,
} from '../../services/parentService';

import CalendarGrid from '../../components/calendar/CalendarGrid';
import EventsList from '../../components/calendar/EventsList';
import Loading from '../../components/common/Loading';
import EmptyState from '../../components/common/EmptyState';
import {
  pageBackgroundStyle,
  heroSectionStyle,
  elevatedSurfaceStyle,
} from '../../theme/designSystem';

const normalizeEventType = (rawType) => {
  const value = String(rawType || '').toLowerCase().trim();
  if (value === 'interview') return 'Interview';
  if (value === 'deadline') return 'Deadline';
  if (value === 'important' || value === 'announcement') return 'Milestone';
  return 'Milestone';
};

const ParentCalendar = () => {
  const theme = useTheme();
  const [viewMode, setViewMode] = useState('month');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTypes, setSelectedTypes] = useState(['All']);
  const [showFilters, setShowFilters] = useState(false);
  const [showAllUpcoming, setShowAllUpcoming] = useState(false);

  const { data: childProfile } = useQuery({
    queryKey: ['parent-child-profile-calendar-name'],
    queryFn: getChildProfile,
  });

  const { data: calendarResponse, isLoading, error } = useQuery({
    queryKey: ['parent-calendar-events', format(currentDate, 'yyyy-MM')],
    queryFn: () => {
      const start = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
      const end = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0, 23, 59, 59, 999);
      return getParentCalendarEvents({
        start_date: start.toISOString(),
        end_date: end.toISOString(),
      });
    },
  });

  const childName = useMemo(() => {
    const profile = childProfile?.profile || {};
    const fullName = `${profile.firstName || ''} ${profile.lastName || ''}`.trim();
    return fullName || 'your child';
  }, [childProfile]);

  const events = useMemo(() => {
    const rawEvents = Array.isArray(calendarResponse?.events) ? calendarResponse.events : [];

    return rawEvents.map((event) => {
      const startTime = event.startTime || event.date || new Date().toISOString();
      const endTime = event.endTime || startTime;

      return {
        id: event._id || event.id,
        title: event.title || 'Placement Event',
        description: event.description || '',
        type: normalizeEventType(event.eventType || event.type),
        company: event.companyName || event.company || '',
        location: event.location || '',
        startTime,
        endTime,
        time: `${format(new Date(startTime), 'hh:mm a')} - ${format(new Date(endTime), 'hh:mm a')}`,
      };
    });
  }, [calendarResponse]);

  const eventTypes = [
    { label: 'All', color: 'default' },
    { label: 'Interview', color: 'success' },
    { label: 'Deadline', color: 'error' },
    { label: 'Milestone', color: 'primary' },
  ];

  const filteredEvents = useMemo(() => {
    return events.filter((event) => {
      const typeMatch = selectedTypes.includes('All') || selectedTypes.includes(event.type);
      const q = searchQuery.trim().toLowerCase();
      const searchMatch = !q ||
        String(event.title || '').toLowerCase().includes(q) ||
        String(event.description || '').toLowerCase().includes(q) ||
        String(event.company || '').toLowerCase().includes(q);
      return typeMatch && searchMatch;
    });
  }, [events, selectedTypes, searchQuery]);

  const upcomingEvents = useMemo(() => {
    return filteredEvents
      .filter((event) => new Date(event.startTime) >= new Date())
      .sort((a, b) => new Date(a.startTime) - new Date(b.startTime));
  }, [filteredEvents]);

  const displayedUpcomingEvents = showAllUpcoming ? upcomingEvents : upcomingEvents.slice(0, 10);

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
      ? selectedTypes.filter((t) => t !== type)
      : [...selectedTypes.filter((t) => t !== 'All'), type];

    setSelectedTypes(newTypes.length === 0 ? ['All'] : newTypes);
  };

  if (isLoading) return <Loading />;

  return (
    <Box sx={pageBackgroundStyle(theme)}>
      <Box
        sx={{
          ...heroSectionStyle(theme),
          px: 3,
          position: 'relative',
          '&::before': {
            ...heroSectionStyle(theme)['&::before'],
            background: theme.palette.mode === 'dark'
              ? 'radial-gradient(circle at 50% 50%, rgba(96, 165, 250, 0.1) 0%, transparent 50%)'
              : 'radial-gradient(circle at 50% 50%, rgba(255, 255, 255, 0.1) 0%, transparent 50%)',
          },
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
                }}
              >
                <CalendarMonth sx={{ fontSize: 48, color: theme.palette.mode === 'dark' ? '#60A5FA' : '#fff' }} />
              </Box>
              <Box>
                <Typography variant="h3" sx={{ fontWeight: 800, color: '#fff', mb: 1 }}>
                  Calendar
                </Typography>
                <Typography variant="h6" sx={{ color: 'rgba(255,255,255,0.95)', fontWeight: 400 }}>
                  Interviews, deadlines, and key milestones for {childName}
                </Typography>
              </Box>
            </Box>

            <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
              <Button
                variant="contained"
                startIcon={<Today />}
                onClick={handleToday}
                sx={{
                  bgcolor: theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.9)' : 'rgba(255, 255, 255, 0.95)',
                  color: theme.palette.mode === 'dark' ? '#0A0E1A' : '#667eea',
                  borderRadius: 2,
                  textTransform: 'none',
                  fontWeight: 700,
                  px: 3,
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
                  bgcolor: theme.palette.mode === 'dark' ? 'rgba(26, 31, 46, 0.6)' : 'rgba(255, 255, 255, 0.9)',
                  borderRadius: 2,
                  '& .MuiToggleButton-root': {
                    color: theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.7)' : 'rgba(0, 0, 0, 0.6)',
                    border: 'none',
                    borderRadius: 2,
                    fontWeight: 600,
                    '&.Mui-selected': {
                      bgcolor: theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.3)' : 'rgba(102, 126, 234, 0.15)',
                      color: theme.palette.mode === 'dark' ? '#60A5FA' : '#667eea',
                    },
                  },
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

      <Box sx={{ maxWidth: 'lg', mx: 'auto', px: 3, pb: 6 }}>
        <Paper sx={{ ...elevatedSurfaceStyle(theme), p: 3, mb: 3, borderRadius: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3, pb: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
            <Box sx={{ p: 1.5, borderRadius: 2, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Search sx={{ fontSize: 28, color: theme.palette.mode === 'dark' ? '#60A5FA' : '#667eea' }} />
            </Box>
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>Search & Filter Events</Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>Find and organize calendar events</Typography>
            </Box>
          </Box>

          <TextField
            fullWidth
            placeholder="Search events or companies..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search />
                </InputAdornment>
              ),
            }}
            sx={{
              mb: 2,
              '& .MuiOutlinedInput-root': {
                borderRadius: 2,
                bgcolor: theme.palette.mode === 'dark' ? 'rgba(10, 14, 26, 0.4)' : 'grey.50',
              },
            }}
          />

          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              cursor: 'pointer',
              mb: showFilters ? 2 : 0,
              p: 1.5,
              borderRadius: 2,
              bgcolor: theme.palette.mode === 'dark' ? 'rgba(10, 14, 26, 0.4)' : 'grey.50',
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
                {eventTypes.map((type) => (
                  <Chip
                    key={type.label}
                    label={type.label}
                    color={selectedTypes.includes(type.label) ? type.color : 'default'}
                    onClick={() => handleTypeToggle(type.label)}
                    variant={selectedTypes.includes(type.label) ? 'filled' : 'outlined'}
                    size="medium"
                    sx={{ borderRadius: 2, fontWeight: 600 }}
                  />
                ))}
              </Stack>
            </Box>
          </Collapse>
        </Paper>

        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error?.message || 'Failed to load calendar events'}
          </Alert>
        )}

        <Grid container spacing={3}>
          <Grid size={{ xs: 12, lg: viewMode === 'month' ? 8 : 12 }}>
            {viewMode === 'month' && (
              <CalendarGrid
                currentDate={currentDate}
                selectedDate={selectedDate}
                events={filteredEvents}
                onDateClick={setSelectedDate}
                onMonthChange={setCurrentDate}
              />
            )}

            {viewMode === 'list' && (
              <Box>
                {upcomingEvents.length === 0 ? (
                  <Paper sx={{ ...elevatedSurfaceStyle(theme), p: 3, borderRadius: 3 }}>
                    <EmptyState
                      icon={<CalendarMonth sx={{ fontSize: 64 }} />}
                      title="No Upcoming Events"
                      message="No upcoming placement events for your child right now."
                    />
                  </Paper>
                ) : (
                  <Grid container spacing={2}>
                    {upcomingEvents.map((event) => (
                      <Grid size={{ xs: 12 }} key={event.id}>
                        <Paper sx={{ ...elevatedSurfaceStyle(theme), p: 2.5, borderRadius: 3 }}>
                          <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1}>
                            <Box>
                              <Typography variant="h6" sx={{ fontWeight: 700 }}>{event.title}</Typography>
                              <Typography variant="body2" color="text.secondary">
                                {format(new Date(event.startTime), 'MMM dd, yyyy • hh:mm a')}
                              </Typography>
                            </Box>
                            <Chip size="small" label={event.type} color={event.type === 'Interview' ? 'success' : event.type === 'Deadline' ? 'error' : 'primary'} />
                          </Stack>
                          {!!event.company && (
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mt: 1 }}>
                              <BusinessIcon fontSize="small" color="action" />
                              <Typography variant="body2">{event.company}</Typography>
                            </Box>
                          )}
                          {!!event.location && (
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mt: 0.5 }}>
                              <LocationOnIcon fontSize="small" color="action" />
                              <Typography variant="body2">{event.location}</Typography>
                            </Box>
                          )}
                        </Paper>
                      </Grid>
                    ))}
                  </Grid>
                )}
              </Box>
            )}
          </Grid>

          {viewMode === 'month' && (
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

                  <Grid container spacing={1.5}>
                    {displayedUpcomingEvents.map((event) => (
                      <Grid size={{ xs: 12 }} key={event.id}>
                        <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2 }}>
                          <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                            <Typography variant="subtitle2" sx={{ fontWeight: 700 }} noWrap>
                              {event.title}
                            </Typography>
                            <Chip
                              size="small"
                              label={event.type}
                              color={event.type === 'Interview' ? 'success' : event.type === 'Deadline' ? 'error' : 'primary'}
                            />
                          </Stack>
                          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                            {format(new Date(event.startTime), 'MMM dd, yyyy • hh:mm a')}
                          </Typography>
                          {!!event.company && (
                            <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                              {event.company}
                            </Typography>
                          )}
                        </Paper>
                      </Grid>
                    ))}
                  </Grid>
                </Paper>
              ) : (
                <Paper sx={{ ...elevatedSurfaceStyle(theme), mt: 3, p: 3, borderRadius: 3 }}>
                  <EmptyState
                    icon={<CalendarMonth sx={{ fontSize: 64 }} />}
                    title="No Upcoming Events"
                    message="Check back later for interview schedules and important deadlines"
                  />
                </Paper>
              )}
            </Grid>
          )}
        </Grid>
      </Box>
    </Box>
  );
};

export default ParentCalendar;

