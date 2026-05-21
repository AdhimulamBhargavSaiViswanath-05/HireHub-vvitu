// === OLD PLACEHOLDER CODE (preserved for rollback) ===
// import React from 'react';
// import { Typography, Box, Container, Paper } from '@mui/material';
// import { useTheme } from '@mui/material/styles';
// import GroupsIcon from '@mui/icons-material/Groups';
// import { pageBackgroundStyle, elevatedSurfaceStyle } from '../../theme/designSystem';
// const MeetingInfo = () => {
//   const theme = useTheme();
//   return (
//     <Box sx={pageBackgroundStyle(theme)}>
//       <Container maxWidth="lg" sx={{ py: 4 }}>
//         <Paper sx={{ ...elevatedSurfaceStyle(theme), p: 4 }}>
//           <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
//             <GroupsIcon sx={{ fontSize: 32, color: 'primary.main' }} />
//             <Typography variant="h5" sx={{ fontWeight: 600 }}>Meeting Info</Typography>
//           </Box>
//           <Typography color="text.secondary">
//             This page will contain information about meetings.
//           </Typography>
//         </Paper>
//       </Container>
//     </Box>
//   );
// };
// export default MeetingInfo;
// === END OLD CODE ===

import React, { useState, useEffect, useCallback } from 'react';
import {
  Box, Container, Paper, Typography, Button, Chip, CircularProgress,
  Alert, IconButton, Tooltip, Collapse, Divider, Stack, useMediaQuery
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import GroupsIcon from '@mui/icons-material/Groups';
import EventIcon from '@mui/icons-material/Event';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import VideocamIcon from '@mui/icons-material/Videocam';
import LockIcon from '@mui/icons-material/Lock';
import InfoIcon from '@mui/icons-material/Info';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import PersonIcon from '@mui/icons-material/Person';
import NewReleasesIcon from '@mui/icons-material/NewReleases';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import LinkIcon from '@mui/icons-material/Link';
import toast from 'react-hot-toast';
import { getApprovedMeetings, markMeetingRead, getUnreadMeetingCount } from '../../services/meetingService';
import { pageBackgroundStyle, heroSectionStyle, elevatedSurfaceStyle } from '../../theme/designSystem';

const MeetingInfo = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  const [meetings, setMeetings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expandedMeetingId, setExpandedMeetingId] = useState(null);
  const [readMeetingIds, setReadMeetingIds] = useState(new Set());
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchMeetings = useCallback(async () => {
    try {
      const response = await getApprovedMeetings();
      const data = response?.data?.meetings || [];
      setMeetings(data);
      // Build read IDs set from the API response
      const readIds = new Set(data.filter(m => m.isRead).map(m => m.id));
      setReadMeetingIds(readIds);
    } catch (err) {
      console.error('Error fetching meetings:', err);
      setError(err.message || 'Failed to load meetings');
      setMeetings([]);
    }
  }, []);

  const fetchUnreadCount = useCallback(async () => {
    try {
      const response = await getUnreadMeetingCount();
      setUnreadCount(response?.count || 0);
    } catch { /* silently fail */ }
  }, []);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      await Promise.all([fetchMeetings(), fetchUnreadCount()]);
      setLoading(false);
    };
    load();
  }, [fetchMeetings, fetchUnreadCount]);

  const handleToggleExpand = useCallback((meetingId) => {
    setExpandedMeetingId(prev => prev === meetingId ? null : meetingId);
    // Mark as read when expanding (fire and forget)
    if (!readMeetingIds.has(meetingId)) {
      markMeetingRead(meetingId)
        .then(() => {
          setReadMeetingIds(prev => new Set([...prev, meetingId]));
          setUnreadCount(prev => Math.max(0, prev - 1));
        })
        .catch(() => {});
    }
  }, [readMeetingIds]);

  const handleCopy = (text, label) => {
    navigator.clipboard.writeText(text).then(() => {
      toast.success(`${label} copied to clipboard`);
    }).catch(() => {
      toast.error('Failed to copy');
    });
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    try {
      return new Date(dateStr).toLocaleDateString('en-IN', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' });
    } catch { return dateStr; }
  };

  // ============== LOADING STATE ==============
  if (loading) {
    return (
      <Box sx={pageBackgroundStyle(theme)}>
        <Container maxWidth="lg" sx={{ py: 4 }}>
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
            <CircularProgress size={60} />
          </Box>
        </Container>
      </Box>
    );
  }

  // ============== ERROR STATE ==============
  if (error) {
    return (
      <Box sx={pageBackgroundStyle(theme)}>
        <Container maxWidth="lg" sx={{ py: 4 }}>
          <Paper sx={{ ...elevatedSurfaceStyle(theme), p: 3 }}>
            <Alert severity="error" action={
              <Button color="inherit" size="small" onClick={() => { setError(null); setLoading(true); Promise.all([fetchMeetings(), fetchUnreadCount()]).finally(() => setLoading(false)); }}>
                Retry
              </Button>
            }>
              {error}
            </Alert>
          </Paper>
        </Container>
      </Box>
    );
  }

  return (
    <Box sx={pageBackgroundStyle(theme)}>
      <Container maxWidth="lg" sx={{ py: { xs: 2, sm: 3, md: 4 } }}>
        {/* Hero Section */}
        <Box sx={{
          ...heroSectionStyle(theme),
          px: { xs: 2.5, sm: 4 },
          mb: { xs: 2, sm: 3 },
          position: 'relative',
          '&::before': {
            ...heroSectionStyle(theme)['&::before'],
            background: theme.palette.mode === 'dark'
              ? 'radial-gradient(circle at top right, rgba(96, 165, 250, 0.12) 0%, transparent 60%)'
              : 'radial-gradient(circle at top right, rgba(255, 255, 255, 0.12) 0%, transparent 60%)',
          }
        }}>
          <Box sx={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', gap: { xs: 2, sm: 3 }, flexWrap: 'wrap' }}>
            <Box sx={{
              width: { xs: 56, sm: 72 }, height: { xs: 56, sm: 72 }, borderRadius: '50%',
              background: theme.palette.mode === 'dark' ? 'rgba(27, 54, 93, 0.2)' : 'rgba(255, 255, 255, 0.25)',
              backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'center',
              border: theme.palette.mode === 'dark' ? '2px solid rgba(27, 54, 93, 0.3)' : '2px solid rgba(255, 255, 255, 0.3)',
              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
            }}>
              <GroupsIcon sx={{ fontSize: { xs: 28, sm: 36 }, color: '#fff' }} />
            </Box>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="h4" sx={{ fontWeight: 700, color: '#fff', mb: 0.5, fontSize: { xs: '1.5rem', sm: '2rem' } }}>
                Meeting Info
              </Typography>
              <Typography variant="body1" sx={{ color: 'rgba(255, 255, 255, 0.9)', display: 'flex', alignItems: 'center', gap: 1, fontSize: { xs: '0.875rem', sm: '1rem' } }}>
                <EventIcon sx={{ fontSize: 18 }} />
                View upcoming meetings, sessions, and events
              </Typography>
              {unreadCount > 0 && (
                <Chip icon={<NewReleasesIcon sx={{ fontSize: 16 }} />} label={`${unreadCount} New`}
                  size="small" color="info" sx={{ mt: 1, fontWeight: 600 }} />
              )}
            </Box>
          </Box>
        </Box>

        {/* Meeting Cards Grid */}
        {meetings.length === 0 ? (
          <Paper sx={{ ...elevatedSurfaceStyle(theme), textAlign: 'center', py: { xs: 6, sm: 8 } }}>
            <GroupsIcon sx={{ fontSize: { xs: 64, sm: 80 }, color: 'text.disabled', mb: 2 }} />
            <Typography variant="h5" color="text.secondary" sx={{ fontWeight: 600, mb: 1, fontSize: { xs: '1.2rem', sm: '1.5rem' } }}>
              No Meetings Available
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ fontSize: { xs: '0.9rem', sm: '1rem' } }}>
              There are no scheduled meetings at this time. Check back later for updates.
            </Typography>
          </Paper>
        ) : (
          <Box sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)' },
            gap: { xs: 2, sm: 3 }
          }}>
            {meetings.map((meeting) => {
              const isExpanded = expandedMeetingId === meeting.id;
              const isUnread = !readMeetingIds.has(meeting.id);

              return (
                <Paper key={meeting.id} sx={{
                  ...elevatedSurfaceStyle(theme),
                  p: { xs: 2.5, sm: 3 },
                  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                  ...(isExpanded && { gridColumn: '1 / -1' }),
                  ...(isUnread && {
                    borderLeft: `4px solid ${theme.palette.info.main}`,
                  }),
                  '&:hover': {
                    transform: isExpanded ? 'none' : 'translateY(-4px)',
                    boxShadow: theme.palette.mode === 'dark'
                      ? '0 12px 40px rgba(0,0,0,0.4)'
                      : '0 12px 40px rgba(0,0,0,0.12)'
                  }
                }}>
                  {/* Card Header */}
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1.5 }}>
                    <Typography variant="h6" sx={{
                      fontWeight: 700, flex: 1, mr: 1,
                      fontSize: { xs: '1rem', sm: '1.15rem' }
                    }}>
                      {meeting.title}
                    </Typography>
                    {isUnread && (
                      <Chip icon={<NewReleasesIcon sx={{ fontSize: 14 }} />} label="New"
                        size="small" color="info" sx={{ fontWeight: 600, fontSize: '0.7rem' }} />
                    )}
                  </Box>

                  {/* Card Body */}
                  <Stack spacing={1.2} sx={{ mb: 2 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                      <EventIcon sx={{ fontSize: 20, color: 'primary.main' }} />
                      <Typography variant="body1" sx={{ fontWeight: 500, fontSize: { xs: '0.9rem', sm: '1rem' } }}>
                        {formatDate(meeting.date)}
                      </Typography>
                    </Box>
                    {meeting.meetingLink && (
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                        <LinkIcon sx={{ fontSize: 20, color: 'primary.main' }} />
                        <Typography variant="body2" component="a" href={meeting.meetingLink} target="_blank"
                          rel="noopener noreferrer" sx={{
                            color: 'primary.main', textDecoration: 'none', wordBreak: 'break-all',
                            '&:hover': { textDecoration: 'underline' },
                            fontSize: { xs: '0.85rem', sm: '0.9rem' }
                          }}>
                          {isMobile ? meeting.meetingLink : (meeting.meetingLink.length > 50 ? meeting.meetingLink.substring(0, 50) + '...' : meeting.meetingLink)}
                          <OpenInNewIcon sx={{ fontSize: 14, ml: 0.5, verticalAlign: 'middle' }} />
                        </Typography>
                      </Box>
                    )}
                  </Stack>

                  {/* Expand Button */}
                  <Button fullWidth variant="outlined" onClick={() => handleToggleExpand(meeting.id)}
                    endIcon={<ExpandMoreIcon sx={{
                      transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                      transition: 'transform 0.3s ease'
                    }} />}
                    sx={{
                      minHeight: 44, borderRadius: 2, textTransform: 'none',
                      fontWeight: 600, fontSize: { xs: '0.875rem', sm: '0.9rem' }
                    }}>
                    {isExpanded ? 'Hide Details' : 'View Details'}
                  </Button>

                  {/* Expanded Content */}
                  <Collapse in={isExpanded} timeout={400}>
                    <Box sx={{ mt: 2.5 }}>
                      <Divider sx={{ mb: 2.5 }} />

                      {/* Detail Grid */}
                      <Box sx={{
                        display: 'grid',
                        gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)' },
                        gap: 2.5, mb: 2.5
                      }}>
                        {/* Platform */}
                        <Box>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                            <VideocamIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
                            <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>Platform</Typography>
                          </Box>
                          <Typography variant="body1" sx={{ pl: 3.5, fontSize: { xs: '0.9rem', sm: '1rem' } }}>
                            {meeting.platform || 'N/A'}
                          </Typography>
                        </Box>

                        {/* Time */}
                        <Box>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                            <AccessTimeIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
                            <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>Time</Typography>
                          </Box>
                          <Typography variant="body1" sx={{ pl: 3.5, fontSize: { xs: '0.9rem', sm: '1rem' } }}>
                            {meeting.time || 'N/A'}
                          </Typography>
                        </Box>

                        {/* Meeting ID */}
                        {meeting.meetingId && (
                          <Box>
                            <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>Meeting ID</Typography>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              <Typography variant="body1" sx={{ fontSize: { xs: '0.9rem', sm: '1rem' } }}>{meeting.meetingId}</Typography>
                              <Tooltip title="Copy Meeting ID">
                                <IconButton size="small" onClick={() => handleCopy(meeting.meetingId, 'Meeting ID')}
                                  sx={{ minWidth: 36, minHeight: 36 }}>
                                  <ContentCopyIcon sx={{ fontSize: 16 }} />
                                </IconButton>
                              </Tooltip>
                            </Box>
                          </Box>
                        )}

                        {/* Passcode */}
                        {meeting.passcode && (
                          <Box>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                              <LockIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
                              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>Passcode</Typography>
                            </Box>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, pl: 3.5 }}>
                              <Typography variant="body1" sx={{ fontFamily: 'monospace', fontSize: { xs: '0.9rem', sm: '1rem' } }}>
                                {meeting.passcode}
                              </Typography>
                              <Tooltip title="Copy Passcode">
                                <IconButton size="small" onClick={() => handleCopy(meeting.passcode, 'Passcode')}
                                  sx={{ minWidth: 36, minHeight: 36 }}>
                                  <ContentCopyIcon sx={{ fontSize: 16 }} />
                                </IconButton>
                              </Tooltip>
                            </Box>
                          </Box>
                        )}
                      </Box>

                      {/* Instructions */}
                      {meeting.instructions && (
                        <Box sx={{
                          p: { xs: 2, sm: 2.5 }, mb: 2,
                          bgcolor: theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.08)' : 'rgba(25, 118, 210, 0.04)',
                          borderRadius: 2, border: `1px solid ${theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.15)' : 'rgba(25, 118, 210, 0.1)'}`
                        }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                            <InfoIcon sx={{ fontSize: 18, color: 'info.main' }} />
                            <Typography variant="caption" sx={{ fontWeight: 600, color: 'info.main' }}>Instructions</Typography>
                          </Box>
                          <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', pl: 3.5, fontSize: { xs: '0.85rem', sm: '0.9rem' } }}>
                            {meeting.instructions}
                          </Typography>
                        </Box>
                      )}

                      {/* Important Note */}
                      {meeting.importantNote && (
                        <Box sx={{
                          p: { xs: 2, sm: 2.5 }, mb: 2,
                          bgcolor: theme.palette.mode === 'dark' ? 'rgba(237, 108, 2, 0.08)' : 'rgba(237, 108, 2, 0.04)',
                          borderRadius: 2, border: `1px solid ${theme.palette.mode === 'dark' ? 'rgba(237, 108, 2, 0.15)' : 'rgba(237, 108, 2, 0.1)'}`
                        }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                            <NewReleasesIcon sx={{ fontSize: 18, color: 'warning.main' }} />
                            <Typography variant="caption" sx={{ fontWeight: 600, color: 'warning.main' }}>Important Note</Typography>
                          </Box>
                          <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', pl: 3.5, fontSize: { xs: '0.85rem', sm: '0.9rem' } }}>
                            {meeting.importantNote}
                          </Typography>
                        </Box>
                      )}

                      {/* Contact */}
                      {meeting.contact && (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mt: 1 }}>
                          <PersonIcon sx={{ fontSize: 20, color: 'text.secondary' }} />
                          <Box>
                            <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>Contact</Typography>
                            <Typography variant="body2" sx={{ fontSize: { xs: '0.85rem', sm: '0.9rem' } }}>{meeting.contact}</Typography>
                          </Box>
                        </Box>
                      )}
                    </Box>
                  </Collapse>
                </Paper>
              );
            })}
          </Box>
        )}
      </Container>
    </Box>
  );
};

export default MeetingInfo;