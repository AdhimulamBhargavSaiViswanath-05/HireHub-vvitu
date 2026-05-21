import { useState } from 'react';
import {
  Box,
  Paper,
  Typography,
  IconButton,
  Grid,
  Chip,
  Stack,
  useTheme
} from '@mui/material';
import ChevronLeft from '@mui/icons-material/ChevronLeft';
import ChevronRight from '@mui/icons-material/ChevronRight';
import Circle from '@mui/icons-material/Circle';
import CalendarMonth from '@mui/icons-material/CalendarMonth';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, isToday } from 'date-fns';

const CalendarGrid = ({ currentDate, selectedDate, events, onDateClick, onMonthChange }) => {
  const theme = useTheme();
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });

  const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  // Pad the start of the month
  const startDayOfWeek = monthStart.getDay();
  const paddedDays = [
    ...Array(startDayOfWeek).fill(null),
    ...days
  ];

  const getEventsForDay = (date) => {
    return events.filter(event =>
      isSameDay(new Date(event.startTime || event.date), date)
    );
  };


  const handlePrevMonth = () => {
    const newDate = new Date(currentDate);
    newDate.setMonth(currentDate.getMonth() - 1);
    onMonthChange(newDate);
  };

  const handleNextMonth = () => {
    const newDate = new Date(currentDate);
    newDate.setMonth(currentDate.getMonth() + 1);
    onMonthChange(newDate);
  };

  return (
    <Paper 
      sx={{ 
        p: 3,
        borderRadius: 3,
        bgcolor: theme.palette.mode === 'dark' ? 'rgba(26, 31, 46, 0.6)' : '#fff',
        border: theme.palette.mode === 'dark' ? '1px solid rgba(96, 165, 250, 0.1)' : '1px solid',
        borderColor: 'divider',
        boxShadow: theme.palette.mode === 'dark' 
          ? '0 4px 20px rgba(0, 0, 0, 0.3)'
          : '0 2px 12px rgba(0, 0, 0, 0.08)'
      }}
    >
      {/* Header */}
      <Box 
        sx={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center', 
          mb: 3,
          pb: 2,
          borderBottom: 1,
          borderColor: theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.1)' : 'divider'
        }}
      >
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
            <CalendarMonth sx={{ fontSize: 24, color: theme.palette.mode === 'dark' ? '#60A5FA' : '#667eea' }} />
          </Box>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            {format(currentDate, 'MMMM yyyy')}
          </Typography>
        </Box>
        <Box>
          <IconButton 
            onClick={handlePrevMonth}
            sx={{
              borderRadius: 2,
              '&:hover': {
                bgcolor: theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.1)' : 'rgba(102, 126, 234, 0.1)'
              }
            }}
          >
            <ChevronLeft />
          </IconButton>
          <IconButton 
            onClick={handleNextMonth}
            sx={{
              borderRadius: 2,
              '&:hover': {
                bgcolor: theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.1)' : 'rgba(102, 126, 234, 0.1)'
              }
            }}
          >
            <ChevronRight />
          </IconButton>
        </Box>
      </Box>

      {/* Legend */}
      <Stack 
        direction="row" 
        spacing={2} 
        sx={{ 
          mb: 3, 
          flexWrap: 'wrap',
          p: 1.5,
          borderRadius: 2,
          bgcolor: theme.palette.mode === 'dark' ? 'rgba(10, 14, 26, 0.4)' : 'grey.50'
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <Circle sx={{ fontSize: 10, color: 'success.main' }} />
          <Typography variant="caption" color="text.secondary">Interview</Typography>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <Circle sx={{ fontSize: 10, color: 'primary.main' }} />
          <Typography variant="caption" color="text.secondary">Drive</Typography>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <Circle sx={{ fontSize: 10, color: 'error.main' }} />
          <Typography variant="caption" color="text.secondary">Deadline</Typography>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <Circle sx={{ fontSize: 10, color: 'warning.main' }} />
          <Typography variant="caption" color="text.secondary">Announcement</Typography>
        </Box>
      </Stack>

      {/* Week days header */}
      <Grid container spacing={1} sx={{ mb: 1 }}>
        {weekDays.map(day => (
          <Grid key={day} size={{ xs: 12/7 }}>
            <Typography
              variant="caption"
              align="center"
              display="block"
              sx={{ fontWeight: 600, color: 'text.secondary' }}
            >
              {day}
            </Typography>
          </Grid>
        ))}
      </Grid>

      {/* Calendar days */}
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
        {paddedDays.map((day, index) => {
          if (!day) {
            return <Box key={`empty-${index}`} sx={{ flex: '1 1 calc(14.28% - 8px)', minWidth: '80px' }} />;
          }

          const dayEvents = getEventsForDay(day);
          const isCurrentDay = isToday(day);
          const isSelectedDay = selectedDate && isSameDay(day, selectedDate);

          return (
            <Box key={day.toISOString()} sx={{ flex: '1 1 calc(14.28% - 8px)', minWidth: '80px' }}>
              <Box
                onClick={() => onDateClick(day)}
                sx={{
                  aspectRatio: '1',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'flex-start',
                  p: 0.5,
                  border: isSelectedDay ? 3 : (isCurrentDay ? 2 : 1),
                  borderColor: isSelectedDay ? 'primary.main' : (isCurrentDay ? 'info.main' : theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.2)' : 'divider'),
                  borderRadius: 2,
                  cursor: 'pointer',
                  bgcolor: isSelectedDay 
                    ? (theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.3)' : 'primary.main') 
                    : (theme.palette.mode === 'dark' ? 'rgba(10, 14, 26, 0.4)' : 'background.paper'),
                  boxShadow: isSelectedDay ? (theme.palette.mode === 'dark' ? '0 4px 12px rgba(96, 165, 250, 0.3)' : 3) : 0,
                  transition: 'all 0.2s',
                  '&:hover': {
                    bgcolor: isSelectedDay 
                      ? (theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.4)' : 'primary.dark')
                      : (theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.1)' : 'action.hover'),
                    transform: 'scale(1.05)',
                    boxShadow: theme.palette.mode === 'dark'
                      ? '0 4px 12px rgba(96, 165, 250, 0.2)'
                      : '0 2px 8px rgba(0, 0, 0, 0.1)'
                  }
                }}
              >
                <Typography
                  variant="body2"
                  sx={{
                    fontWeight: isSelectedDay ? 700 : (isCurrentDay ? 600 : 400),
                    color: isSelectedDay ? 'primary.contrastText' : 'text.primary'
                  }}
                >
                  {format(day, 'd')}
                </Typography>
                
                {/* Event indicators */}
                {dayEvents.length > 0 && (
                  <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mt: 0.5, justifyContent: 'center' }}>
                    {dayEvents.slice(0, 3).map((event, idx) => (
                      <Circle
                        key={idx}
                        sx={{
                          fontSize: 6,
                          color: event.type === 'Interview' ? 'success.main' :
                                event.type === 'Drive' ? 'primary.main' :
                                event.type === 'Deadline' ? 'error.main' :
                                event.type === 'Announcement' ? 'warning.main' : 'info.main'
                        }}
                      />
                    ))}
                    {dayEvents.length > 3 && (
                      <Typography variant="caption" sx={{ fontSize: 8, color: isSelectedDay ? 'primary.contrastText' : 'text.secondary' }}>
                        +{dayEvents.length - 3}
                      </Typography>
                    )}
                  </Box>
                )}
              </Box>
            </Box>
          );
        })}
      </Box>
    </Paper>
  );
};

export default CalendarGrid;
