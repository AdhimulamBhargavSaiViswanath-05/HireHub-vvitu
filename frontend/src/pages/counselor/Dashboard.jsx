import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Grid,
  Paper,
  Typography,
  Card,
  CardContent,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  CircularProgress,
  Alert,
  Button,
  useTheme
} from '@mui/material';
import PersonIcon from '@mui/icons-material/Person';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import AssignmentIcon from '@mui/icons-material/Assignment';
import EventIcon from '@mui/icons-material/Event';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import PsychologyIcon from '@mui/icons-material/Psychology';
import RefreshIcon from '@mui/icons-material/Refresh';
import AssessmentIcon from '@mui/icons-material/Assessment';
import { getCounselorDashboard } from '../../services/counselorService';
import toast from 'react-hot-toast';
import {
  pageContainerStyle,
  heroSectionStyle,
  SPACING,
  BORDERS,
  TYPOGRAPHY_SCALE,
  emptyStateStyle,
  buttonGroupStyle,
  tableContainerStyle,
  GRADIENTS,
  elevatedSurfaceStyle,
  interactiveLiftStyle
} from '../../theme/designSystem';

export default function CounselorDashboard() {
  const navigate = useNavigate();
  const theme = useTheme();
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState(null);
  const [currentTime] = useState(new Date());
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const response = await getCounselorDashboard();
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

  const handleOpenStudents = () => {
    navigate('/counselor/students');
  };

  const handleOpenApplications = () => {
    navigate('/counselor/applications');
  };

  const handleRefresh = () => {
    setLoading(true);
    fetchDashboardData();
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

  const stats = dashboardData?.stats || {};
  const recentPlacements = dashboardData?.recentPlacements || [];
  const userName = sessionStorage.getItem('userName') || 'Counselor';
  const specialization = sessionStorage.getItem('specialization') || 'Career Guidance';

  // Show empty state if no students assigned
  const hasNoStudents = stats.assignedStudents === 0;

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
            <PsychologyIcon sx={{ fontSize: { xs: 32, md: 40 }, color: '#fff' }} />
          </Box>
          <Box sx={{ flex: 1 }}>
            <Typography variant="h4" sx={{ ...TYPOGRAPHY_SCALE.pageTitle, color: '#fff' }}>
              {getGreeting()}, {userName}!
            </Typography>
            <Typography variant="body1" sx={{ color: 'rgba(255, 255, 255, 0.9)' }}>
              {specialization} • {currentTime.toLocaleDateString('en-IN', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              })} • {currentTime.toLocaleTimeString('en-IN')}
            </Typography>
            <Box sx={{ mt: 1.5, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              <Chip label={`Assigned: ${stats.assignedStudents || 0}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
              <Chip label={`Placement Rate: ${stats.placementRate || 0}%`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
              <Chip label={`Placed: ${stats.placedStudents || 0}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
              <Chip label={`Active Applications: ${stats.activeApplications || 0}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
            </Box>
          </Box>
        </Box>
      </Box>

      {/* Quick Access Cards - Parent Dashboard Style */}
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
              cursor: 'pointer',
              height: '100%',
              borderRadius: 2.5
            }}
            onClick={handleOpenStudents}
          >
            <CardContent sx={{ p: SPACING.card.p }}>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <PersonIcon color="primary" />
                  <Typography variant="h6" sx={{ ...TYPOGRAPHY_SCALE.h6, fontWeight: 700 }}>My Students</Typography>
                </Box>
                <AssignmentIcon color="action" />
              </Box>
              <Typography variant="body2" color="text.secondary" sx={TYPOGRAPHY_SCALE.body2}>
                View and manage all assigned student profiles.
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
              cursor: 'pointer',
              height: '100%',
              borderRadius: 2.5
            }}
            onClick={handleOpenApplications}
          >
            <CardContent sx={{ p: SPACING.card.p }}>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <AssignmentIcon color="primary" />
                  <Typography variant="h6" sx={{ ...TYPOGRAPHY_SCALE.h6, fontWeight: 700 }}>Applications</Typography>
                </Box>
                <TrendingUpIcon color="action" />
              </Box>
              <Typography variant="body2" color="text.secondary" sx={TYPOGRAPHY_SCALE.body2}>
                Track student application progress and outcomes.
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
              cursor: 'pointer',
              height: '100%',
              borderRadius: 2.5
            }}
            onClick={() => navigate('/alumni-talks')}
          >
            <CardContent sx={{ p: SPACING.card.p }}>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <EventIcon color="primary" />
                  <Typography variant="h6" sx={{ ...TYPOGRAPHY_SCALE.h6, fontWeight: 700 }}>Alumni Talks</Typography>
                </Box>
                <EventAvailableIcon color="action" />
              </Box>
              <Typography variant="body2" color="text.secondary" sx={TYPOGRAPHY_SCALE.body2}>
                Explore alumni mentoring sessions and career guidance.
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
              cursor: 'pointer',
              height: '100%',
              borderRadius: 2.5
            }}
            onClick={handleRefresh}
            disabled={loading}
          >
            <CardContent sx={{ p: SPACING.card.p }}>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <RefreshIcon color="primary" />
                  <Typography variant="h6" sx={{ ...TYPOGRAPHY_SCALE.h6, fontWeight: 700 }}>Refresh Data</Typography>
                </Box>
                <AssessmentIcon color="action" />
              </Box>
              <Typography variant="body2" color="text.secondary" sx={TYPOGRAPHY_SCALE.body2}>
                Reload all dashboard metrics and student information.
              </Typography>
            </CardContent>
          </Card>
        </Box>
      </Box>

      {/* Empty State - No Students Assigned */}
      {hasNoStudents && !loading && (
        <Paper sx={(theme) => emptyStateStyle(theme)}>
          <PersonIcon sx={{ fontSize: 80, color: 'text.secondary', opacity: 0.5, mb: 2 }} />
          <Typography variant="h5" sx={{ ...TYPOGRAPHY_SCALE.subsectionTitle }}>
            No Students Assigned Yet
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
            You don't have any students assigned to you yet. Once students are assigned by the HOD or admin, you'll see their details here.
          </Typography>
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={handleRefresh}
            aria-label="Refresh to check for assigned students"
          >
            Refresh to Check
          </Button>
        </Paper>
      )}

      {/* Recent Placements */}
      {recentPlacements.length > 0 && (
        <Paper
          elevation={0}
          sx={(theme) => ({
            ...BORDERS.card(theme),
            p: 3
          })}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
            <CheckCircleIcon sx={{ color: 'success.main', fontSize: 28 }} />
            <Typography {...TYPOGRAPHY_SCALE.subsectionTitle}>
              Recent Placements
            </Typography>
          </Box>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Latest successful placements from your assigned students
          </Typography>
          <TableContainer sx={(theme) => tableContainerStyle(theme)}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ fontWeight: 600 }}>Student Name</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Company</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 600 }}>Package</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Date</TableCell>
                  <TableCell align="center" sx={{ fontWeight: 600 }}>Status</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {recentPlacements.map((placement, index) => (
                  <TableRow key={index} hover>
                    <TableCell>{placement.studentName}</TableCell>
                    <TableCell>{placement.companyName || placement.company}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 600 }}>₹{placement.package} LPA</TableCell>
                    <TableCell>
                      {new Date(placement.placementDate || placement.date).toLocaleDateString('en-IN')}
                    </TableCell>
                    <TableCell align="center">
                      <Chip
                        label="Placed"
                        color="success"
                        size="small"
                        icon={<CheckCircleIcon />}
                        sx={{ fontWeight: 600 }}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}
    </Box>
  );
}
