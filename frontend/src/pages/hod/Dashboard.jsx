import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Typography,
  Box,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Alert,
  useTheme
} from '@mui/material';
import SchoolIcon from '@mui/icons-material/School';
import PendingIcon from '@mui/icons-material/PendingActions';
import SupervisorAccountIcon from '@mui/icons-material/SupervisorAccount';
import ForumIcon from '@mui/icons-material/Forum';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { getHODDashboard } from '../../services/hodService';
import toast from 'react-hot-toast';
import {
  pageContainerStyle,
  heroSectionStyle,
  SPACING,
  BORDERS,
  TYPOGRAPHY_SCALE,
} from '../../theme/designSystem';

export default function Dashboard() {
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
      const response = await getHODDashboard();
      setDashboardData(response);
      setError(null);
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
      setError(error.message || 'Failed to load dashboard data');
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
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
        <CircularProgress size={60} />
      </Box>
    );
  }

  const { myDepartment, upcomingDrives } = dashboardData || {};
  const currentPlacementRate = Number(myDepartment?.placementPercentage || 0);
  const totalStudents = Number(myDepartment?.totalStudents || 0);
  const placedStudents = Number(myDepartment?.placedStudents || 0);
  const unplacedStudents = Number(myDepartment?.unplacedStudents ?? Math.max(0, totalStudents - placedStudents));
  const ongoingDrives = Number(upcomingDrives || 0);

  return (
    <Box sx={pageContainerStyle}>
      {/* Error Alert */}
      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {/* Gradient Hero Section */}
      <Box sx={(theme) => heroSectionStyle(theme)}>
        <Box sx={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', gap: 3, flexWrap: 'wrap' }}>
          <Box
            sx={{
              width: { xs: 64, md: 80 },
              height: { xs: 64, md: 80 },
              borderRadius: '50%',
              background: (theme) => theme.palette.mode === 'dark'
                ? 'rgba(96, 165, 250, 0.2)'
                : 'rgba(255, 255, 255, 0.25)',
              backdropFilter: 'blur(10px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: (theme) => theme.palette.mode === 'dark'
                ? '2px solid rgba(96, 165, 250, 0.3)'
                : '2px solid rgba(255, 255, 255, 0.3)',
              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)'
            }}
          >
            <SupervisorAccountIcon sx={{ fontSize: { xs: 32, md: 40 }, color: '#fff' }} />
          </Box>
          <Box sx={{ flex: 1 }}>
            <Typography variant="h4" sx={{ ...TYPOGRAPHY_SCALE.pageTitle, color: '#fff' }}>
              {getGreeting()}, HOD!
            </Typography>
            <Typography variant="body1" sx={{ color: 'rgba(255, 255, 255, 0.9)' }}>
              {myDepartment?.department || 'Department'} • {currentTime.toLocaleDateString('en-IN', { 
                weekday: 'long', 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
              })} • {currentTime.toLocaleTimeString('en-IN')}
            </Typography>
            <Box sx={{ mt: 1.5, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              <Chip label={`Placement Rate: ${currentPlacementRate.toFixed(1)}%`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
              <Chip label={`Total Students: ${totalStudents}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
              <Chip label={`Placed Students: ${placedStudents}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
              <Chip label={`Unplaced Students: ${unplacedStudents}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
              <Chip label={`Ongoing Drives: ${ongoingDrives}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
            </Box>
          </Box>
        </Box>
      </Box>

      {/* Quick Actions */}
      <Box
        sx={{
          mb: SPACING.section,
          display: 'grid',
          gap: SPACING.cardGrid,
          gridTemplateColumns: {
            xs: '1fr',
            sm: 'repeat(2, minmax(0, 1fr))',
            lg: 'repeat(3, minmax(0, 1fr))'
          }
        }}
      >
        <Box>
          <Card
            elevation={0}
            sx={{
              ...BORDERS.card(theme),
              cursor: 'pointer',
              height: '100%',
              borderRadius: 2.5,
              '&:hover': {
                transform: 'translateY(-4px)',
                boxShadow: 8
              }
            }}
            onClick={() => navigate('/hod/students')}
          >
            <CardContent sx={{ p: SPACING.card.p, minHeight: 136, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <SchoolIcon color="primary" />
                  <Typography variant="h6" sx={{ ...TYPOGRAPHY_SCALE.h6, fontWeight: 700 }}>Students Data</Typography>
                </Box>
                <ArrowForwardIcon color="action" />
              </Box>
              <Typography variant="body2" color="text.secondary" sx={TYPOGRAPHY_SCALE.body2}>
                Review all students in your department.
              </Typography>
            </CardContent>
          </Card>
        </Box>

        <Box>
          <Card
            elevation={0}
            sx={{
              ...BORDERS.card(theme),
              cursor: 'pointer',
              height: '100%',
              borderRadius: 2.5,
              '&:hover': {
                transform: 'translateY(-4px)',
                boxShadow: 8
              }
            }}
            onClick={() => navigate('/hod/applications')}
          >
            <CardContent sx={{ p: SPACING.card.p, minHeight: 136, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <PendingIcon color="primary" />
                  <Typography variant="h6" sx={{ ...TYPOGRAPHY_SCALE.h6, fontWeight: 700 }}>Track Applications</Typography>
                </Box>
                <ArrowForwardIcon color="action" />
              </Box>
              <Typography variant="body2" color="text.secondary" sx={TYPOGRAPHY_SCALE.body2}>
                Monitor department application progress.
              </Typography>
            </CardContent>
          </Card>
        </Box>

        <Box>
          <Card
            elevation={0}
            sx={{
              ...BORDERS.card(theme),
              cursor: 'pointer',
              height: '100%',
              borderRadius: 2.5,
              '&:hover': {
                transform: 'translateY(-4px)',
                boxShadow: 8
              }
            }}
            onClick={() => navigate('/hod/alumni-talks')}
          >
            <CardContent sx={{ p: SPACING.card.p, minHeight: 136, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <ForumIcon color="primary" />
                  <Typography variant="h6" sx={{ ...TYPOGRAPHY_SCALE.h6, fontWeight: 700 }}>Alumni Talks</Typography>
                </Box>
                <ArrowForwardIcon color="action" />
              </Box>
              <Typography variant="body2" color="text.secondary" sx={TYPOGRAPHY_SCALE.body2}>
                Open alumni sessions and mentoring resources.
              </Typography>
            </CardContent>
          </Card>
        </Box>
      </Box>

    </Box>
  );
}
