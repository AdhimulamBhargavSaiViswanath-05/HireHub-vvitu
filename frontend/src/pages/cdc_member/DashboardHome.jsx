import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Paper,
  Typography,
  Grid,
  Card,
  CardContent,
  CardActions,
  Button,
  Stack,
  Chip,
  Avatar,
  Divider,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  CircularProgress,
  Alert,
  useTheme
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import VisibilityIcon from '@mui/icons-material/Visibility';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import PeopleIcon from '@mui/icons-material/People';
import AssignmentIcon from '@mui/icons-material/Assignment';
import ScheduleIcon from '@mui/icons-material/Schedule';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import DashboardIcon from '@mui/icons-material/Dashboard';
import TaskAltIcon from '@mui/icons-material/TaskAlt';
import CancelIcon from '@mui/icons-material/Cancel';
import ForumIcon from '@mui/icons-material/Forum';
import toast from 'react-hot-toast';
import { downloadCdcMemberOfficialWorkbook } from '../../services/officialWorkbookExports';
import {
  getDashboardStats,
  getRecentNotifications,
  getRecentApplications
} from '../../services/dashboardService';
import {
  pageContainerStyle,
  heroSectionStyle,
  elevatedSurfaceStyle,
  SPACING,
  BORDERS,
  TYPOGRAPHY_SCALE
} from '../../theme/designSystem';

const DashboardHome = () => {
  const theme = useTheme();
  const navigate = useNavigate();
  const [currentTime] = useState(new Date());
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Dashboard data state
  const [stats, setStats] = useState({
    totalNotifications: 0,
    activeNotifications: 0,
    closedNotifications: 0,
    approvedNotifications: 0,
    rejectedNotifications: 0,
    totalApplications: 0
  });
  const [recentNotifications, setRecentNotifications] = useState([]);
  const [recentApplications, setRecentApplications] = useState([]);
  const [isExporting, setIsExporting] = useState(false);

  // Fetch dashboard data
  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      // Fetch all dashboard data in parallel
      const [statsData, notificationsData, applicationsData] = 
        await Promise.all([
          getDashboardStats(),
          getRecentNotifications(3),
          getRecentApplications(8)
        ]);
      
      // Handle wrapped API responses (success: true, data: ...)
      setStats(statsData?.data || statsData);
      setRecentNotifications(notificationsData?.data || (Array.isArray(notificationsData) ? notificationsData : notificationsData.notifications || []));
      setRecentApplications(applicationsData?.data || (Array.isArray(applicationsData) ? applicationsData : applicationsData.applications || []));
    } catch (err) {
      setError(err.message || 'Failed to load dashboard data');
      toast.error(`Failed to load dashboard: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const getGreeting = () => {
    const hour = currentTime.getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  const handleExportPipeline = async () => {
    try {
      setIsExporting(true);
      const result = await downloadCdcMemberOfficialWorkbook();
      toast.success(`Export downloaded: ${result.fileName}`);
    } catch (err) {
      toast.error(err.message || 'Failed to export pipeline');
    } finally {
      setIsExporting(false);
    }
  };

  const sectionSurfaceSx = {
    p: SPACING.card.p,
    ...elevatedSurfaceStyle(theme)
  };

  const notificationCardSx = {
    height: '100%',
    transition: 'transform 0.2s',
    ...BORDERS.card(theme),
    '&:hover': {
      transform: 'translateY(-4px)',
      boxShadow: 3,
      cursor: 'pointer'
    }
  };

  const heroMetrics = [
    { label: 'Drives Created', value: stats.totalNotifications || 0, icon: <DashboardIcon fontSize="small" />, color: 'primary' },
    { label: 'Active Drives', value: stats.activeNotifications || 0, icon: <TrendingUpIcon fontSize="small" />, color: 'success' },
    { label: 'Closed Drives', value: stats.closedNotifications || 0, icon: <ScheduleIcon fontSize="small" />, color: 'info' },
    { label: 'Approved', value: stats.approvedNotifications || 0, icon: <TaskAltIcon fontSize="small" />, color: 'secondary' },
    { label: 'Rejected', value: stats.rejectedNotifications || 0, icon: <CancelIcon fontSize="small" />, color: 'error' }
  ];

  const quickActionCardSx = {
    ...BORDERS.card(theme),
    height: '100%',
    minHeight: 148,
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    '&:hover': { bgcolor: 'action.hover' }
  };

  const compactSectionSx = {
    p: SPACING.card.p,
    height: '100%',
    ...elevatedSurfaceStyle(theme)
  };

  return (
    <Box sx={pageContainerStyle}>
      {/* Error Alert */}
      {error && (
        <Alert severity="error" sx={{ mb: SPACING.section }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {/* Loading State */}
      {isLoading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
          <CircularProgress size={60} />
        </Box>
      ) : (
        <>
      {/* Gradient Hero Section */}
      <Box sx={heroSectionStyle(theme)}>
        <Box sx={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', gap: SPACING.hero.gap, flexWrap: 'wrap' }}>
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
            <DashboardIcon sx={{ fontSize: 40, color: '#fff' }} />
          </Box>
          <Box sx={{ flex: 1 }}>
            <Typography variant="h4" sx={{ ...TYPOGRAPHY_SCALE.h4, fontWeight: 700, color: '#fff', mb: 0.5 }}>
              {getGreeting()}, CDC Member!
            </Typography>
            <Typography variant="body1" sx={{ ...TYPOGRAPHY_SCALE.body1, color: 'rgba(255, 255, 255, 0.9)' }}>
              {currentTime.toLocaleDateString('en-IN', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              })} • {currentTime.toLocaleTimeString('en-IN')}
            </Typography>
            <Box sx={{ mt: 1.5, display: 'grid', gap: 1, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(5, minmax(0, 1fr))' } }}>
              {heroMetrics.map((metric) => (
                <Chip
                  key={metric.label}
                  icon={metric.icon}
                  label={`${metric.label}: ${metric.value}`}
                  sx={{
                    justifyContent: 'flex-start',
                    px: 0.5,
                    py: 0.2,
                    height: 34,
                    borderRadius: 2,
                    bgcolor: 'rgba(255,255,255,0.14)',
                    border: '1px solid rgba(255,255,255,0.18)',
                    color: '#fff',
                    '& .MuiChip-label': { fontWeight: 600 },
                    '& .MuiChip-icon': { color: '#fff' }
                  }}
                />
              ))}
            </Box>
          </Box>
        </Box>
      </Box>

      <Grid container spacing={SPACING.cardGrid} sx={{ mb: SPACING.section }}>
        <Grid size={{ xs: 12, md: 4 }}>
          <Paper elevation={0} sx={compactSectionSx}>
            <Typography variant="h6" sx={{ ...TYPOGRAPHY_SCALE.h6, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
              <TrendingUpIcon color="primary" />
              Quick Actions
            </Typography>
            <Divider sx={{ mb: 2 }} />
            <Stack spacing={2}>
              <Card variant="outlined" sx={quickActionCardSx}>
                <CardContent>
                  <Stack direction="row" spacing={2} alignItems="center">
                    <Avatar sx={{ bgcolor: theme.palette.primary.main }}>
                      <AddIcon />
                    </Avatar>
                    <Box sx={{ flex: 1 }}>
                      <Typography variant="subtitle1" sx={{ ...TYPOGRAPHY_SCALE.subtitle1, fontWeight: 600 }}>
                        Create Job Notification
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={TYPOGRAPHY_SCALE.body2}>
                        Post a new placement drive for students
                      </Typography>
                    </Box>
                  </Stack>
                </CardContent>
                <CardActions>
                  <Button
                    size="small"
                    endIcon={<ArrowForwardIcon />}
                    onClick={() => navigate('/cdc/create-job')}
                    aria-label="Create new job notification"
                  >
                    Create Now
                  </Button>
                </CardActions>
              </Card>

              <Card variant="outlined" sx={quickActionCardSx}>
                <CardContent>
                  <Stack direction="row" spacing={2} alignItems="center">
                    <Avatar sx={{ bgcolor: theme.palette.success.main }}>
                      <VisibilityIcon />
                    </Avatar>
                    <Box sx={{ flex: 1 }}>
                      <Typography variant="subtitle1" sx={{ ...TYPOGRAPHY_SCALE.subtitle1, fontWeight: 600 }}>
                        View All Notifications
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={TYPOGRAPHY_SCALE.body2}>
                        Manage and track all job notifications
                      </Typography>
                    </Box>
                  </Stack>
                </CardContent>
                <CardActions>
                  <Button
                    size="small"
                    endIcon={<ArrowForwardIcon />}
                    onClick={() => navigate('/cdc/jobs')}
                    aria-label="View all notifications"
                  >
                    View All
                  </Button>
                </CardActions>
              </Card>

              <Card variant="outlined" sx={quickActionCardSx}>
                <CardContent>
                  <Stack direction="row" spacing={2} alignItems="center">
                    <Avatar sx={{ bgcolor: theme.palette.info.main }}>
                      <ForumIcon />
                    </Avatar>
                    <Box sx={{ flex: 1 }}>
                      <Typography variant="subtitle1" sx={{ ...TYPOGRAPHY_SCALE.subtitle1, fontWeight: 600 }}>
                        Alumni Talks
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={TYPOGRAPHY_SCALE.body2}>
                        Open alumni updates and engagement page
                      </Typography>
                    </Box>
                  </Stack>
                </CardContent>
                <CardActions>
                  <Button
                    size="small"
                    endIcon={<ArrowForwardIcon />}
                    onClick={() => navigate('/cdc/alumni-talks')}
                    aria-label="Open alumni talks"
                  >
                    Open
                  </Button>
                </CardActions>
              </Card>

              <Card variant="outlined" sx={quickActionCardSx}>
                <CardContent>
                  <Stack direction="row" spacing={2} alignItems="center">
                    <Avatar sx={{ bgcolor: theme.palette.secondary.main }}>
                      <AssignmentIcon />
                    </Avatar>
                    <Box sx={{ flex: 1 }}>
                      <Typography variant="subtitle1" sx={{ ...TYPOGRAPHY_SCALE.subtitle1, fontWeight: 600 }}>
                        Export Pipeline BI Workbook
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={TYPOGRAPHY_SCALE.body2}>
                        Download drive conversion metrics for review meetings
                      </Typography>
                    </Box>
                  </Stack>
                </CardContent>
                <CardActions>
                  <Button
                    size="small"
                    endIcon={<ArrowForwardIcon />}
                    onClick={handleExportPipeline}
                    disabled={isExporting}
                    aria-label="Export CDC drive pipeline as Excel"
                  >
                    {isExporting ? 'Exporting...' : 'Export BI Workbook'}
                  </Button>
                </CardActions>
              </Card>
            </Stack>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, md: 4 }}>
          <Paper elevation={0} sx={sectionSurfaceSx}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6" sx={{ ...TYPOGRAPHY_SCALE.h6, fontWeight: 600 }}>
                Recent Job Notifications
              </Typography>
              <Button
                size="small"
                endIcon={<ArrowForwardIcon />}
                onClick={() => navigate('/cdc/jobs')}
                aria-label="View all job notifications"
              >
                View All
              </Button>
            </Box>
            <Divider sx={{ mb: 2 }} />
            <Stack spacing={2}>
              {recentNotifications.map((notification) => (
                <Card
                  key={notification.id}
                  variant="outlined"
                  sx={notificationCardSx}
                  onClick={() => navigate(`/cdc/jobs/${notification.id}`)}
                >
                  <CardContent>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', mb: 1 }}>
                      <Typography variant="subtitle1" sx={{ ...TYPOGRAPHY_SCALE.subtitle1, fontWeight: 600 }}>
                        {notification.jobRole}
                      </Typography>
                      <Chip
                        label={notification.status}
                        size="small"
                        color={notification.status === 'Active' ? 'success' : 'error'}
                      />
                    </Box>
                    <Typography variant="body2" color="text.secondary" gutterBottom sx={TYPOGRAPHY_SCALE.body2}>
                      {notification.company}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" display="block" gutterBottom>
                      {notification.location}
                    </Typography>
                    <Typography variant="body2" sx={{ fontWeight: 600, color: theme.palette.primary.main, mt: 1 }}>
                      {notification.salaryRange}
                    </Typography>
                    <Box sx={{ mt: 1.5, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <PeopleIcon fontSize="small" color="action" />
                      <Typography variant="caption" color="text.secondary">
                        {Array.isArray(notification.applicants)
                          ? notification.applicants.length
                          : (typeof notification.applicants === 'number' ? notification.applicants : 0)} applicants
                      </Typography>
                    </Box>
                  </CardContent>
                </Card>
              ))}
            </Stack>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, md: 4 }}>
          <Paper elevation={0} sx={sectionSurfaceSx}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6" sx={{ ...TYPOGRAPHY_SCALE.h6, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 1 }}>
                <AssignmentIcon color="primary" />
                Recent Applications
              </Typography>
            </Box>
            <Divider sx={{ mb: 2 }} />

            <TableContainer sx={{ maxHeight: 520 }}>
              <Table size="small" stickyHeader>
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 600, width: '35%' }}>Student</TableCell>
                      <TableCell sx={{ fontWeight: 600, width: '45%' }}>Position</TableCell>
                      <TableCell sx={{ fontWeight: 600, width: '20%' }} align="center">Status</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {recentApplications.map((app) => (
                      <TableRow
                        key={app.id}
                        hover
                        sx={{ cursor: 'pointer' }}
                        onClick={() => {/* Add navigation to application details */}}
                      >
                        <TableCell>
                          <Box>
                            <Typography variant="body2" sx={{ ...TYPOGRAPHY_SCALE.body2, fontWeight: 600 }}>
                              {app.studentName}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {app.rollNo}
                            </Typography>
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Box>
                            <Typography variant="body2" sx={TYPOGRAPHY_SCALE.body2}>
                              {app.jobRole}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {app.company}
                            </Typography>
                          </Box>
                        </TableCell>
                        <TableCell align="center">
                          <Chip
                            label={app.status}
                            size="small"
                            color={app.status === 'shortlisted' ? 'success' : 'default'}
                            sx={{ textTransform: 'capitalize', minWidth: 80 }}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
          </Paper>
        </Grid>
      </Grid>
      </>
      )}
    </Box>
  );
};

export default DashboardHome;