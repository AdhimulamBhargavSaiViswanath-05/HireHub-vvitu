import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Alert,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  useTheme
} from '@mui/material';
import PersonIcon from '@mui/icons-material/Person';
import AssignmentIcon from '@mui/icons-material/Assignment';
import HistoryIcon from '@mui/icons-material/History';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import GroupsIcon from '@mui/icons-material/Groups';
import { useNavigate } from 'react-router-dom';
import { getParentDashboard } from '../../services/parentService';
import toast from 'react-hot-toast';
import CounselorCard from '../../components/parent/CounselorCard';
import {
  pageBackgroundStyle,
  pageContainerStyle,
  heroSectionStyle,
  elevatedSurfaceStyle,
  interactiveLiftStyle,
  SPACING,
  TYPOGRAPHY_SCALE
} from '../../theme/designSystem';

export default function ParentDashboard() {
  const theme = useTheme();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState(null);
  const [currentTime] = useState(new Date());
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const response = await getParentDashboard();
      if (response.success) {
        setDashboardData(response);
        setError(null);
      }
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
      const rawMessage = String(error?.message || '');
      if (
        rawMessage.toLowerCase().includes('parent not found') ||
        rawMessage.toLowerCase().includes('child profile not found') ||
        rawMessage.toLowerCase().includes('child email not found')
      ) {
        setError('Parent-child link is missing. Please verify the parent account is linked to a valid student email.');
      } else {
        setError(rawMessage || 'Failed to load dashboard data');
      }
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const getGreeting = () => {
    const hour = currentTime.getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };


  if (loading) {
    return (
      <Box sx={pageBackgroundStyle(theme)}>
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
          <CircularProgress size={60} />
        </Box>
      </Box>
    );
  }

  const stats = dashboardData?.stats || {};
  const placementInfo = dashboardData?.placementInfo;
  const recentActivities = dashboardData?.recentActivities || [];
  const parentName = sessionStorage.getItem('userName') || 'Parent';

  const handleRecentActivityClick = (activity) => {
    const baseRoute = activity?.targetRoute || '/parent/applications';
    const params = new URLSearchParams();

    if (activity?.applicationId) {
      params.set('openApplication', String(activity.applicationId));
    }
    if (activity?.driveId) {
      params.set('openDrive', String(activity.driveId));
    }

    const hasQuery = params.toString().length > 0;
    const shouldAttachQuery = baseRoute.includes('/parent/applications') && hasQuery;
    navigate(shouldAttachQuery ? `${baseRoute}?${params.toString()}` : baseRoute);
  };

  return (
    <Box sx={pageBackgroundStyle(theme)}>
    <Box sx={pageContainerStyle}>
      {/* Error Alert */}
      {error && (
        <Alert severity="error" sx={{ mb: SPACING.section }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {/* Gradient Hero Section */}
      <Box sx={heroSectionStyle(theme)}>
        <Box sx={{ position: 'relative', zIndex: 1 }}>
          <Box
            sx={{
              display: { xs: 'flex', lg: 'grid' },
              flexDirection: { xs: 'column', lg: 'unset' },
              gridTemplateColumns: { lg: 'minmax(0, 1fr) 340px' },
              alignItems: { xs: 'stretch', lg: 'start' },
              gap: SPACING.hero.gap,
              mb: SPACING.hero.contentGap,
            }}
          >
            <Box sx={{ flex: 1, width: '100%' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: SPACING.hero.gap }}>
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
                  <PersonIcon sx={{ fontSize: 40, color: '#fff' }} />
                </Box>
                <Box sx={{ flex: 1 }}>
                  <Typography variant="h4" sx={{ ...TYPOGRAPHY_SCALE.h4, fontWeight: 700, color: '#fff', mb: 0.5 }}>
                    {getGreeting()}, {parentName}!
                  </Typography>
                  <Typography variant="body1" sx={{ ...TYPOGRAPHY_SCALE.body1, color: 'rgba(255, 255, 255, 0.9)' }}>
                    Parent Dashboard • {currentTime.toLocaleDateString('en-IN', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </Typography>
                  <Typography variant="body2" sx={{ ...TYPOGRAPHY_SCALE.body2, color: 'rgba(255,255,255,0.86)', mt: 0.5 }}>
                    Track your child&apos;s placement progress at a glance.
                  </Typography>
                </Box>
              </Box>
              <Box sx={{ mt: 1.5, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                <Chip label={`Total: ${stats.total ?? stats.totalApplications ?? 0}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
                <Chip label={`Shortlisted: ${stats.shortlisted || 0}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
                <Chip label={`Interviews: ${stats.interviews || 0}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
                <Chip label={`Selected: ${stats.selected ?? stats.offersReceived ?? 0}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
              </Box>
            </Box>

            <Box
              sx={{
                width: '100%',
                maxWidth: { xs: '100%', lg: 360 },
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                justifySelf: { lg: 'end' },
              }}
            >
              <CounselorCard variant="hero-compact" />
            </Box>
          </Box>
        </Box>
      </Box>

      {/* Placement Info (If Placed) */}
      {placementInfo && (
        <Alert severity="success" icon={<CheckCircleIcon />} sx={{ mb: SPACING.section }}>
          <Typography variant="h6" sx={{ ...TYPOGRAPHY_SCALE.h6, fontWeight: 600 }}>Congratulations! Your child has been placed!</Typography>
          <Typography variant="body1" sx={TYPOGRAPHY_SCALE.body1}>
            <strong>{placementInfo.company}</strong> • {placementInfo.role} • Package: <strong>{placementInfo.package}</strong>
          </Typography>
        </Alert>
      )}

      {/* Quick Access Cards */}
      <Box
        sx={{
          mb: SPACING.section,
          display: 'grid',
          gap: SPACING.cardGrid,
          gridTemplateColumns: {
            xs: '1fr',
            sm: 'repeat(2, minmax(0, 1fr))',
            lg: 'repeat(4, minmax(0, 1fr))'
          }
        }}
      >
        <Box>
          <Card
            elevation={0}
            sx={{
              ...elevatedSurfaceStyle(theme),
              ...interactiveLiftStyle(theme),
              height: '100%',
              cursor: 'pointer',
              borderRadius: 2.5
            }}
            onClick={() => navigate('/parent/child-profile')}
          >
            <CardContent sx={{ p: SPACING.card.p }}>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <PersonIcon color="primary" />
                  <Typography variant="h6" sx={{ ...TYPOGRAPHY_SCALE.h6, fontWeight: 700 }}>Child Profile</Typography>
                </Box>
                <ArrowForwardIcon color="action" />
              </Box>
              <Typography variant="body2" color="text.secondary" sx={TYPOGRAPHY_SCALE.body2}>
                View your child&apos;s profile, academic info, and placement status.
              </Typography>
            </CardContent>
          </Card>
        </Box>

        <Box>
          <Card
            elevation={0}
            sx={{
              ...elevatedSurfaceStyle(theme),
              ...interactiveLiftStyle(theme),
              height: '100%',
              borderRadius: 2.5
            }}
          >
            <CardContent sx={{ p: SPACING.card.p }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.2 }}>
                <HistoryIcon color="primary" />
                <Typography variant="h6" sx={{ ...TYPOGRAPHY_SCALE.h6, fontWeight: 700 }}>Recent Activity</Typography>
              </Box>
              {recentActivities.length > 0 ? (
                <Box sx={{ maxHeight: 220, overflowY: 'auto', pr: 0.5 }}>
                  <List dense disablePadding>
                    {recentActivities.map((activity, idx) => (
                      <ListItem key={activity.applicationId || idx} disablePadding sx={{ mb: 0.2 }}>
                        <ListItemButton
                          onClick={() => handleRecentActivityClick(activity)}
                          sx={{ borderRadius: 1.5, py: 0.6, px: 0.8 }}
                        >
                          <ListItemText
                            primary={activity.company || 'Placement update'}
                            secondary={`${String(activity.actionDisplay || activity.action || 'Updated')} • ${activity.date ? new Date(activity.date).toLocaleDateString() : 'N/A'}`}
                            primaryTypographyProps={{ sx: { ...TYPOGRAPHY_SCALE.body2, fontWeight: 600 } }}
                            secondaryTypographyProps={{ sx: TYPOGRAPHY_SCALE.caption }}
                          />
                        </ListItemButton>
                      </ListItem>
                    ))}
                  </List>
                </Box>
              ) : (
                <Typography variant="body2" color="text.secondary" sx={TYPOGRAPHY_SCALE.body2}>
                  No recent activities yet.
                </Typography>
              )}
            </CardContent>
          </Card>
        </Box>

        <Box>
          <Card
            elevation={0}
            sx={{
              ...elevatedSurfaceStyle(theme),
              ...interactiveLiftStyle(theme),
              height: '100%',
              cursor: 'pointer',
              borderRadius: 2.5
            }}
            onClick={() => navigate('/parent/applications')}
          >
            <CardContent sx={{ p: SPACING.card.p }}>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <AssignmentIcon color="primary" />
                  <Typography variant="h6" sx={{ ...TYPOGRAPHY_SCALE.h6, fontWeight: 700 }}>Applications</Typography>
                </Box>
                <ArrowForwardIcon color="action" />
              </Box>
              <Typography variant="body2" color="text.secondary" sx={TYPOGRAPHY_SCALE.body2}>
                Track all submitted applications with current status and outcomes.
              </Typography>
            </CardContent>
          </Card>
        </Box>

        <Box>
          <Card
            elevation={0}
            sx={{
              ...elevatedSurfaceStyle(theme),
              ...interactiveLiftStyle(theme),
              height: '100%',
              cursor: 'pointer',
              borderRadius: 2.5
            }}
            onClick={() => navigate('/parent/alumni-talks')}
          >
            <CardContent sx={{ p: SPACING.card.p }}>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <GroupsIcon color="primary" />
                  <Typography variant="h6" sx={{ ...TYPOGRAPHY_SCALE.h6, fontWeight: 700 }}>Alumni Talks</Typography>
                </Box>
                <ArrowForwardIcon color="action" />
              </Box>
              <Typography variant="body2" color="text.secondary" sx={TYPOGRAPHY_SCALE.body2}>
                Explore alumni success stories, interview guidance, and career advice for your child.
              </Typography>
            </CardContent>
          </Card>
        </Box>
      </Box>

    </Box>
    </Box>
  );
}
