import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Container,
  Paper,
  Typography,
  Alert,
  Button,
  useTheme,
} from '@mui/material';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import AssessmentIcon from '@mui/icons-material/Assessment';
import DashboardIcon from '@mui/icons-material/Dashboard';
import DownloadIcon from '@mui/icons-material/Download';
import PeopleIcon from '@mui/icons-material/People';
import ForumIcon from '@mui/icons-material/Forum';
import PendingActionsIcon from '@mui/icons-material/PendingActions';
import AdminIcon from '@mui/icons-material/AdminPanelSettings';
import toast from 'react-hot-toast';
import {
  getDirectorDashboardStats,
  getPendingApprovals,
} from '../../services/directorDashboardService';
import { downloadDirectorOfficialWorkbook } from '../../services/officialWorkbookExports';
import {
  pageBackgroundStyle,
  pageContainerStyle,
  heroSectionStyle,
  elevatedSurfaceStyle,
  SPACING,
  TYPOGRAPHY_SCALE,
} from '../../theme/designSystem';

const DashboardHome = () => {
  const theme = useTheme();
  const navigate = useNavigate();

  const [currentTime] = useState(new Date());
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [stats, setStats] = useState({
    totalNotifications: 0,
    activeNotifications: 0,
    totalApplications: 0,
    selectedApplications: 0,
    pendingApplications: 0,
    totalStudents: 0,
    totalStaff: 0,
    placementRate: 0,
  });
  const [pendingApprovalsCount, setPendingApprovalsCount] = useState(0);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    const fetchDashboardData = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const [statsData, pendingApprovalsData] = await Promise.all([
          getDirectorDashboardStats(),
          getPendingApprovals(),
        ]);

        setStats(statsData?.data || statsData || {});
        const pendingApprovals = pendingApprovalsData?.data?.pendingApprovals || [];
        setPendingApprovalsCount(pendingApprovals.length || 0);
      } catch (err) {
        setError(err.message || 'Failed to load dashboard data');
        toast.error('Failed to load dashboard data');
      } finally {
        setIsLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const formatTime = (date) => {
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  const formatDate = (date) => {
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const heroMetrics = [
    { label: 'Pending Approvals', value: pendingApprovalsCount },
    { label: 'Total Drives', value: stats.totalNotifications || 0 },
    { label: 'Active Drives', value: stats.activeNotifications || 0 },
    { label: 'Total Applications', value: stats.totalApplications || 0 },
    { label: 'Total Students', value: stats.totalStudents || 0 },
  ];

  const handleExportWorkbook = async () => {
    try {
      setIsExporting(true);
      const result = await downloadDirectorOfficialWorkbook();
      toast.success(`Export downloaded: ${result.fileName}`);
    } catch (err) {
      toast.error(err.message || 'Failed to export BI workbook');
    } finally {
      setIsExporting(false);
    }
  };

  const quickActions = [
    {
      id: 'students',
      title: 'Manage Students',
      description: 'Review student records and export the director workbook.',
      icon: PeopleIcon,
      color: 'success',
      path: '/director/manage-students',
    },
    {
      id: 'staff',
      title: 'Manage Staff',
      description: 'Review staff assignments and oversight status.',
      icon: AdminIcon,
      color: 'warning',
      path: '/director/manage-staff',
    },
    {
      id: 'approvals',
      title: 'Pending Approval Approve',
      description: 'Review and approve or reject submitted drives.',
      icon: PendingActionsIcon,
      color: 'primary',
      path: '/director/pending-approvals',
    },
    {
      id: 'statistics',
      title: 'View Statistics',
      description: 'Explore director analytics and placement trends.',
      icon: AssessmentIcon,
      color: 'secondary',
      path: '/director/statistics',
    },
    {
      id: 'alumni',
      title: 'View Alumni Talks',
      description: 'Open alumni sessions and engagement updates.',
      icon: ForumIcon,
      color: 'info',
      path: '/director/alumni-talks',
    },
  ];

  if (isLoading) {
    return (
      <Box sx={pageBackgroundStyle(theme)}>
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '80vh' }}>
          <CircularProgress size={60} />
        </Box>
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={pageBackgroundStyle(theme)}>
        <Box sx={{ p: 3 }}>
          <Alert severity="error">{error}</Alert>
        </Box>
      </Box>
    );
  }

  return (
    <Container maxWidth="xl" sx={pageContainerStyle}>
      <Box sx={heroSectionStyle(theme)}>
        <Box sx={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', gap: SPACING.hero.gap, flexWrap: 'wrap' }}>
          <Box
            sx={{
              width: 80,
              height: 80,
              borderRadius: '50%',
              background: theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.2)' : 'rgba(255, 255, 255, 0.25)',
              backdropFilter: 'blur(10px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: theme.palette.mode === 'dark' ? '2px solid rgba(96, 165, 250, 0.3)' : '2px solid rgba(255, 255, 255, 0.3)',
              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
            }}
          >
            <DashboardIcon sx={{ fontSize: 40, color: '#fff' }} />
          </Box>
          <Box sx={{ flex: 1 }}>
            <Typography variant="h4" sx={{ ...TYPOGRAPHY_SCALE.h4, fontWeight: 700, color: '#fff', mb: 0.5 }}>
              CDC Director Dashboard
            </Typography>
            <Typography
              variant="body1"
              sx={{ ...TYPOGRAPHY_SCALE.body1, color: 'rgba(255, 255, 255, 0.9)', display: 'flex', alignItems: 'center', gap: 1 }}
            >
              <AccessTimeIcon sx={{ fontSize: 18 }} />
              {formatDate(currentTime)} • {formatTime(currentTime)}
            </Typography>
            <Box sx={{ mt: 1.5, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              {heroMetrics.map((metric) => (
                <Chip
                  key={metric.label}
                  label={`${metric.label}: ${metric.value}`}
                  size="small"
                  sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }}
                />
              ))}
            </Box>
          </Box>

          <Button
            variant="contained"
            color="inherit"
            startIcon={<DownloadIcon />}
            onClick={handleExportWorkbook}
            disabled={isExporting}
            sx={{ color: '#0F172A', fontWeight: 700 }}
          >
            {isExporting ? 'Exporting...' : 'Export BI Workbook'}
          </Button>
        </Box>
      </Box>

      <Paper
        sx={{
          p: SPACING.card.p,
          mb: SPACING.section,
          ...elevatedSurfaceStyle(theme),
        }}
      >
        <Typography variant="h6" sx={{ ...TYPOGRAPHY_SCALE.h6, fontWeight: 600, mb: SPACING.card.contentGap }}>
          Quick Actions
        </Typography>
        <Box
          sx={{
            display: 'grid',
            gap: SPACING.cardGrid,
            gridTemplateColumns: {
              xs: '1fr',
              sm: 'repeat(2, minmax(0, 1fr))',
              md: 'repeat(3, minmax(0, 1fr))',
            },
          }}
        >
          {quickActions.map((action) => {
            const IconComponent = action.icon;
            return (
              <Card
                key={action.id}
                elevation={0}
                onClick={() => navigate(action.path)}
                sx={{
                  borderRadius: 2,
                  border: '2px solid',
                  borderColor: `${action.color}.light`,
                  cursor: 'pointer',
                  transition: 'all 0.25s ease',
                  height: '100%',
                  '&:hover': {
                    borderColor: `${action.color}.main`,
                    bgcolor: `${action.color}.lighter`,
                    transform: 'translateY(-3px)',
                    boxShadow: `0 6px 16px ${action.color}20`,
                  },
                }}
              >
                <CardContent
                  sx={{
                    minHeight: 140,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    textAlign: 'center',
                    gap: 1.2,
                  }}
                >
                  <IconComponent sx={{ fontSize: 32, color: `${action.color}.main` }} />
                  <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                    {action.title}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.4 }}>
                    {action.description}
                  </Typography>
                </CardContent>
              </Card>
            );
          })}
        </Box>
      </Paper>
    </Container>
  );
};

export default DashboardHome;
