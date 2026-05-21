import { useState, useMemo } from 'react';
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
  IconButton,
  Collapse,
  useTheme,
  alpha
} from '@mui/material';
import CalendarMonth from '@mui/icons-material/CalendarMonth';
import ViewDay from '@mui/icons-material/ViewDay';
import Today from '@mui/icons-material/Today';
import Search from '@mui/icons-material/Search';
import FilterList from '@mui/icons-material/FilterList';
import ExpandMore from '@mui/icons-material/ExpandMore';
import ExpandLess from '@mui/icons-material/ExpandLess';
import EventIcon from '@mui/icons-material/Event';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';

import { calendarService } from '../../../services/calendarService';

import CalendarGrid from '../../../components/calendar/CalendarGrid';
import EventsList from '../../../components/calendar/EventsList';
import WeekView from '../../../components/calendar/WeekView';
import DayView from '../../../components/calendar/DayView';
import EventCard from '../../../components/calendar/EventCard';
import Loading from '../../../components/common/Loading';
import EmptyState from '../../../components/common/EmptyState';
import StatusChip from '../../../components/common/StatusChip';
import {
  pageBackgroundStyle,
  heroSectionStyle,
  elevatedSurfaceStyle,
} from '../../../theme/designSystem';

const CalendarView = () => {
  const theme = useTheme();
  const [viewMode, setViewMode] = useState('month');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTypes, setSelectedTypes] = useState(['All']);
  const [showAllUpcoming, setShowAllUpcoming] = useState(false);
  const [showFilters, setShowFilters] = useState(false); // Collapsed by default

  const queryClient = useQueryClient();

  const { data: events = [], isLoading } = useQuery({
    queryKey: ['calendar-events'],
    queryFn: calendarService.getAllEvents
  });

  // Simplified event type configuration - 3 main categories
  const eventTypes = [
    { label: 'All', color: 'default' },
    { label: 'Interview', color: 'success' },
    { label: 'Deadline', color: 'error' },
    { label: 'Event', color: 'primary' }
  ];

  // Filter and search events - must be before conditional return
  const filteredEvents = useMemo(() => {
    return events.filter(event => {
      // Type filter
      const typeMatch = selectedTypes.includes('All') || selectedTypes.includes(event.type);
      
      // Search filter
      const searchMatch = !searchQuery || 
        event.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        event.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        event.company?.toLowerCase().includes(searchQuery.toLowerCase());
      
      return typeMatch && searchMatch;
    });
  }, [events, selectedTypes, searchQuery]);

  // Upcoming events
  const upcomingEvents = useMemo(() => {
    return filteredEvents
      .filter(event => new Date(event.startTime) >= new Date())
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
    } else {
      const newTypes = selectedTypes.includes(type)
        ? selectedTypes.filter(t => t !== type)
        : [...selectedTypes.filter(t => t !== 'All'), type];
      
      setSelectedTypes(newTypes.length === 0 ? ['All'] : newTypes);
    }
  };

  if (isLoading) return <Loading />;

  return (
    <Box sx={pageBackgroundStyle(theme)}>
      {/* Hero Header with Gradient */}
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
                  border: theme.palette.mode === 'dark' ? '2px solid rgba(96, 165, 250, 0.3)' : '2px solid rgba(255, 255, 255, 0.3)'
                }}
              >
                <CalendarMonth sx={{ fontSize: 48, color: theme.palette.mode === 'dark' ? '#60A5FA' : '#fff' }} />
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
                  Calendar
                </Typography>
                <Typography 
                  variant="h6" 
                  sx={{ 
                    color: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.95)',
                    fontWeight: 400
                  }}
                >
                  Stay organized with all your placement events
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
                  '&:hover': {
                    bgcolor: theme.palette.mode === 'dark' ? '#60A5FA' : '#fff',
                    transform: 'translateY(-2px)',
                    boxShadow: '0 8px 24px rgba(0, 0, 0, 0.15)'
                  }
                }}
              >
                Today
              </Button>

              {/* Simplified View Toggle */}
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
                      color: theme.palette.mode === 'dark' ? '#60A5FA' : '#667eea'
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

      <Box sx={{ maxWidth: 'lg', mx: 'auto', px: 3, pb: 6 }}>
      {/* Search and Filters */}
      <Paper 
        sx={{ 
          ...elevatedSurfaceStyle(theme),
          p: 3, 
          mb: 3,
          borderRadius: 3,
        }}
      >
        {/* Icon Header */}
        <Box 
          sx={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: 2,
            mb: 3,
            pb: 2,
            borderBottom: '1px solid',
            borderColor: theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.1)' : 'divider'
          }}
        >
          <Box 
            sx={{ 
              p: 1.5, 
              borderRadius: 2,
              background: theme.palette.mode === 'dark'
                ? 'linear-gradient(135deg, rgba(96, 165, 250, 0.2) 0%, rgba(52, 211, 153, 0.2) 100%)'
                : 'linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <Search sx={{ fontSize: 28, color: theme.palette.mode === 'dark' ? '#60A5FA' : '#667eea' }} />
          </Box>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 700, color: theme.palette.mode === 'dark' ? '#fff' : 'text.primary' }}>
              Search & Filter Events
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              Find and organize your calendar events
            </Typography>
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
            mb: showFilters ? 2 : 0,
            p: 1.5,
            borderRadius: 2,
            bgcolor: theme.palette.mode === 'dark' ? 'rgba(10, 14, 26, 0.4)' : 'grey.50',
            transition: 'all 0.2s',
            '&:hover': {
              bgcolor: theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.05)' : 'grey.100'
            }
          }}
          onClick={() => setShowFilters(!showFilters)}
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
              {eventTypes.map(type => (
                <Chip
                  key={type.label}
                  label={type.label}
                  color={selectedTypes.includes(type.label) ? type.color : 'default'}
                  onClick={() => handleTypeToggle(type.label)}
                  variant={selectedTypes.includes(type.label) ? 'filled' : 'outlined'}
                  size="medium"
                  sx={{
                    borderRadius: 2,
                    fontWeight: 600,
                    transition: 'all 0.2s',
                    '&:hover': {
                      transform: 'translateY(-2px)',
                      boxShadow: theme.palette.mode === 'dark'
                        ? '0 4px 12px rgba(96, 165, 250, 0.2)'
                        : '0 4px 12px rgba(0, 0, 0, 0.1)'
                    }
                  }}
                />
              ))}
            </Stack>
          </Box>
        </Collapse>
      </Paper>

      <Box sx={{ maxWidth: 'lg', mx: 'auto' }}>
        <Grid container spacing={3}>
          {/* Main Calendar */}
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

          {viewMode === 'week' && (
            <WeekView
              currentDate={currentDate}
              events={filteredEvents}
              onDateClick={setSelectedDate}
            />
          )}

          {viewMode === 'day' && (
            <DayView currentDate={selectedDate} events={filteredEvents} />
          )}
        </Grid>

        {/* Sidebar */}
        {viewMode === 'month' && (
          <Grid size={{ xs: 12, lg: 4 }}>
            <EventsList events={filteredEvents} selectedDate={selectedDate} />

            {upcomingEvents.length > 0 ? (
              <Paper 
                sx={{ 
                  ...elevatedSurfaceStyle(theme),
                  mt: 3,
                  p: 3,
                  borderRadius: 3,
                }}
              >
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <Box 
                      sx={{ 
                        p: 1, 
                        borderRadius: 2,
                        background: theme.palette.mode === 'dark'
                          ? 'linear-gradient(135deg, rgba(96, 165, 250, 0.2) 0%, rgba(52, 211, 153, 0.2) 100%)'
                          : 'linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 100%)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      <EventIcon sx={{ fontSize: 24, color: theme.palette.mode === 'dark' ? '#60A5FA' : '#667eea' }} />
                    </Box>
                    <Typography variant="h6" sx={{ fontWeight: 700 }}>
                      Upcoming Events ({upcomingEvents.length})
                    </Typography>
                  </Box>
                  {upcomingEvents.length > 10 && (
                    <Button
                      size="small"
                      onClick={() => setShowAllUpcoming(!showAllUpcoming)}
                      endIcon={showAllUpcoming ? <ExpandLess /> : <ExpandMore />}
                      sx={{
                        borderRadius: 2,
                        textTransform: 'none',
                        fontWeight: 600
                      }}
                    >
                      {showAllUpcoming ? 'Show Less' : 'View All'}
                    </Button>
                  )}
                </Box>

                <Box sx={{ maxHeight: showAllUpcoming ? 'none' : 600, overflowY: 'auto' }}>
                  <Grid container spacing={2}>
                    {displayedUpcomingEvents.map(event => (
                      <Grid size={{ xs: 12 }} key={event.id}>
                        <EventCard event={event} />
                      </Grid>
                    ))}
                  </Grid>
                </Box>
              </Paper>
            ) : (
              <Paper 
                sx={{ 
                  ...elevatedSurfaceStyle(theme),
                  mt: 3,
                  p: 3,
                  borderRadius: 3,
                }}
              >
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
    </Box>
  );
};

export default CalendarView;
