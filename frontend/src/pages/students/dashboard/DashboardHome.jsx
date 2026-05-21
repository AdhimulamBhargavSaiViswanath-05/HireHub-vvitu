import { useState } from 'react';
import { Card, CardContent, Typography, Box, Paper, useMediaQuery, Button, Chip, LinearProgress, Alert, Divider, Collapse, IconButton, Stack, Tooltip } from '@mui/material';
import AssignmentIcon from '@mui/icons-material/Assignment';
import EventIcon from '@mui/icons-material/Event';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import BusinessIcon from '@mui/icons-material/Business';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import ForumIcon from '@mui/icons-material/Forum';
import NotificationsIcon from '@mui/icons-material/Notifications';
import WarningIcon from '@mui/icons-material/Warning';
import PersonIcon from '@mui/icons-material/Person';
import SchoolIcon from '@mui/icons-material/School';
import AssessmentIcon from '@mui/icons-material/Assessment';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import DashboardIcon from '@mui/icons-material/Dashboard';
import { useQuery } from '@tanstack/react-query';
import { useTheme } from '@mui/material/styles';
import { useAuth } from '../../../context/AuthContext';
import { applicationService } from '../../../services/applicationService';
import { driveService } from '../../../services/driveService';
import { calendarService } from '../../../services/calendarService';
import { studentService } from '../../../services/studentService';
import { notificationService } from '../../../services/notificationService';
import { getAllPosts } from '../../../services/alumniService';
import { checkEligibility } from '../../../utils/eligibilityChecker';
import { QUERY_KEYS } from '../../../utils/constants';
import { Loading } from '../../../components/common/Loading';
import EmptyState from '../../../components/common/EmptyState';
import { formatDate } from '../../../utils/dateFormatter';
import UrgentNotificationBanner from '../../../components/dashboard/UrgentNotificationBanner';
import QuickActionsWidget from '../../../components/dashboard/QuickActionsWidget';
import DeadlineProgressBar from '../../../components/common/DeadlineProgressBar';
import SimilarStudentsChip from '../../../components/common/SimilarStudentsChip';
import ApplyConfirmationModal from '../../../components/drives/ApplyConfirmationModal';
import OnboardingTooltip from '../../../components/common/OnboardingTooltip';
import { useUIPreferences } from '../../../context/UIPreferencesContext';
import {
  pageContainerStyle,
  pageBackgroundStyle,
  elevatedSurfaceStyle,
  interactiveLiftStyle,
  heroSectionStyle,
  SPACING,
  BORDERS,
  TYPOGRAPHY_SCALE,
  getStatusColor
} from '../../../theme/designSystem';

const StatCard = ({ title, value, icon: IconComponent, color, onClick, theme }) => (
  <Card
    sx={{
      ...elevatedSurfaceStyle(theme),
      ...interactiveLiftStyle(theme),
      height: '100%',
      minHeight: '90px',
      display: 'flex',
      alignItems: 'center',
      cursor: onClick ? 'pointer' : 'default',
      transition: 'all 0.3s ease',
      '&:hover': onClick ? interactiveLiftStyle(theme)['&:hover'] : {}
    }}
    onClick={onClick}
  >
    <CardContent sx={{ width: '100%', p: SPACING.card.p, '&:last-child': { pb: SPACING.card.p } }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Box sx={{ flex: 1 }}>
          <Typography color="text.secondary" variant="body2" sx={{ ...TYPOGRAPHY_SCALE.body2, fontSize: '0.75rem', mb: 0.5 }}>
            {title}
          </Typography>
          <Typography variant="h5" sx={{ ...TYPOGRAPHY_SCALE.h5, fontWeight: 700, fontSize: '1.5rem' }}>
            {value}
          </Typography>
        </Box>
        <Box
          sx={{
            bgcolor: `${color}.light`,
            p: 1.5,
            borderRadius: 1.5,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            minWidth: '48px',
            minHeight: '48px'
          }}
        >
          <IconComponent sx={{ fontSize: 24, color: `${color}.main` }} />
        </Box>
      </Box>
    </CardContent>
  </Card>
);

const DashboardHome = () => {
  const muiTheme = useTheme();
  const isMobile = useMediaQuery(muiTheme.breakpoints.down('sm'));
  const { user } = useAuth();
  const { density, animationsEnabled } = useUIPreferences();
  const [appStatusExpanded, setAppStatusExpanded] = useState(true);
  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [selectedDrive, setSelectedDrive] = useState(null);

  // Onboarding steps for first-time users
  const onboardingSteps = [
    {
      target: '[data-onboarding="stats"]',
      title: 'Quick Statistics',
      description: 'See your placement drive stats at a glance - total drives, applications, and selections.'
    },
    {
      target: '[data-onboarding="quick-actions"]',
      title: 'Quick Actions',
      description: 'Access the most common tasks quickly - browse drives and check your applications.'
    },
    {
      target: '[data-onboarding="recommended"]',
      title: 'Recommended Drives',
      description: 'We show drives that match your profile and you haven\'t applied to yet.'
    },
    {
      target: '[data-onboarding="applications"]',
      title: 'Application Status',
      description: 'Track your application progress at different stages.'
    }
  ];

  // Fetch data
  const { data: applications, isLoading: appsLoading } = useQuery({
    queryKey: [QUERY_KEYS.APPLICATIONS],
    queryFn: applicationService.getMyApplications,
    refetchInterval: 60 * 1000,
    refetchIntervalInBackground: true
  });

  const { data: drives, isLoading: drivesLoading } = useQuery({
    queryKey: [QUERY_KEYS.ACTIVE_DRIVES],
    queryFn: driveService.getActiveDrives,
    refetchInterval: 45 * 1000,
    refetchIntervalInBackground: true
  });

  const { data: profile, isLoading: profileLoading } = useQuery({
    queryKey: ['profile'],
    queryFn: studentService.getProfile
  });

  const { data: notificationsData = [] } = useQuery({
    queryKey: ['student-dashboard-notifications'],
    queryFn: notificationService.getNotifications,
    staleTime: 30 * 1000,
    refetchInterval: 45 * 1000,
    refetchIntervalInBackground: true,
  });

  const { data: alumniPostsData } = useQuery({
    queryKey: ['student-dashboard-alumni-posts'],
    queryFn: () => getAllPosts({ limit: 8 }),
    staleTime: 60 * 1000,
  });

  // Normalize data in case backend returns objects or different shapes (must be before early return)
  const apps = Array.isArray(applications) ? applications : (applications?.items || []);
  const activeDrs = Array.isArray(drives) ? drives : (drives?.items || []);

  if (appsLoading || drivesLoading || profileLoading) {
    return <Loading fullScreen />;
  }

  // Student info for eligibility checking - use actual profile data
  const student = {
    branch: profile?.branch || user?.branch || 'CSE',
    cgpa: profile?.cgpa || user?.cgpa || 0,
    backlogs: profile?.backlogs || user?.backlogs || 0,
    year: profile?.year || user?.year || 'Final Year'
  };

  // Calculate eligible drives
  const eligibleDrives = activeDrs.filter(drive => {
    if (!drive.eligibilityCriteria) return true;
    return checkEligibility(student, drive.eligibilityCriteria).isEligible;
  });

  // Find drives expiring soon (within 24 hours only)
  const urgentDrives = activeDrs.filter(drive => {
    const deadline = new Date(drive.deadline);
    const now = new Date();
    const hoursLeft = (deadline - now) / (1000 * 60 * 60);
    return hoursLeft <= 24 && hoursLeft >= 0;
  });

  // Application status breakdown - FIXED
  const appStatusBreakdown = {
    applied: apps.filter(app => {
      const status = (app.status || '').toLowerCase();
      return status === 'applied' || status === 'pending';
    }).length,
    shortlisted: apps.filter(app => (app.status || '').toLowerCase() === 'shortlisted').length,
    interview: apps.filter(app => {
      const status = (app.status || '').toLowerCase();
      return status === 'interview' || status === 'interview_scheduled';
    }).length,
    selected: apps.filter(app => (app.status || '').toLowerCase() === 'selected').length,
    rejected: apps.filter(app => (app.status || '').toLowerCase() === 'rejected').length
  };

  // Get top 3 recommended drives (eligible, not applied, sorted by deadline)
  const appliedDriveIds = apps.map(app => app.driveId);
  const recommendedDrives = eligibleDrives
    .filter(drive => !appliedDriveIds.includes(drive.id))
    .sort((a, b) => new Date(a.deadline) - new Date(b.deadline))
    .slice(0, 3);

  // Calculate profile completion using actual profile data
  const calculateProfileCompletion = () => {
    if (!profile) return 0;
    
    const fields = [
      profile?.firstName,
      profile?.lastName,
      profile?.email,
      profile?.branch,
      profile?.cgpa,
      profile?.year,
      profile?.phone,
      profile?.rollNumber,
      profile?.resume,
      profile?.profilePhoto,
      profile?.skills && profile.skills.length > 0 ? profile.skills : null,
      profile?.projects && profile.projects.length > 0 ? profile.projects : null
    ];
    const completed = fields.filter(f => f !== undefined && f !== null && f !== '' && f !== 0).length;
    return Math.round((completed / fields.length) * 100);
  };

  const profileCompletion = calculateProfileCompletion();

  const gettingStartedSteps = [
    {
      id: 'account',
      label: 'Account Created',
      completed: true,
    },
    {
      id: 'profile',
      label: `Profile ${profileCompletion}%`,
      completed: profileCompletion >= 100,
    },
    {
      id: 'resume',
      label: 'Resume Uploaded',
      completed: !!profile?.resume,
    },
    {
      id: 'browse',
      label: 'Drives Browsed',
      completed: activeDrs.length > 0,
    },
    {
      id: 'apply',
      label: 'First Application',
      completed: apps.length > 0,
    },
  ];
  const completedGettingStarted = gettingStartedSteps.filter((step) => step.completed).length;
  const totalGettingStarted = gettingStartedSteps.length;
  const gettingStartedPercent = Math.round((completedGettingStarted / totalGettingStarted) * 100);
  const gettingStartedRadius = 28;
  const gettingStartedCircumference = 2 * Math.PI * gettingStartedRadius;
  const gettingStartedStrokeOffset = gettingStartedCircumference - (gettingStartedPercent / 100) * gettingStartedCircumference;

  const stats = {
    totalApplications: apps.length,
    activeDrives: activeDrs.length,
    eligibleDrives: eligibleDrives.length,
    selected: appStatusBreakdown.selected,
    upcomingInterviews: 0 // Removed events dependency
  };

  const notifications = Array.isArray(notificationsData)
    ? notificationsData
    : (Array.isArray(notificationsData?.notifications) ? notificationsData.notifications : []);
  const alumniPosts = Array.isArray(alumniPostsData?.posts) ? alumniPostsData.posts : [];

  const normalizeStudentUrl = (url) => {
    if (!url || typeof url !== 'string') return '';
    if (url.startsWith('/student/')) return url;
    if (url.startsWith('/drives/') || url.startsWith('/applications/') || url.startsWith('/calendar/') || url.startsWith('/profile')) {
      return `/student${url}`;
    }
    return url;
  };

  const latestUpdates = (() => {
    const items = [];

    notifications.slice(0, 8).forEach((n, index) => {
      items.push({
        id: `notif-${n.id || index}`,
        title: n.title || 'New update',
        subtitle: n.message || 'You have a new update',
        createdAt: n.createdAt || n.timestamp || new Date().toISOString(),
        route: normalizeStudentUrl(n.actionUrl || n.link || ''),
      });
    });

    activeDrs.slice(0, 8).forEach((drive) => {
      const createdAt = drive.postedDate || drive.createdAt;
      const updatedAt = drive.updatedAt;

      if (createdAt) {
        items.push({
          id: `drive-new-${drive.id}`,
          title: `New Drive: ${drive.company}`,
          subtitle: `${drive.role || 'Role update'} posted`,
          createdAt,
          route: `/student/drives?openDrive=${drive.id}`,
        });
      }

      if (updatedAt && updatedAt !== createdAt) {
        items.push({
          id: `drive-update-${drive.id}`,
          title: `Drive Updated: ${drive.company}`,
          subtitle: `${drive.role || 'Drive details'} changed`,
          createdAt: updatedAt,
          route: `/student/drives?openDrive=${drive.id}`,
        });
      }
    });

    alumniPosts.slice(0, 8).forEach((post, index) => {
      items.push({
        id: `alumni-${post._id || index}`,
        title: `Alumni Post: ${post.authorName || 'Alumni'}`,
        subtitle: post.topic || post.industry || post.question || 'New insight posted',
        createdAt: post.createdAt || new Date().toISOString(),
        route: '/student/alumni-talks',
      });
    });

    return items
      .filter((item) => item.createdAt)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 10);
  })();

  const focusActionItems = [
    {
      id: 'profile',
      label: `Complete profile (${profileCompletion}%)`,
      route: '/student/profile',
      pending: profileCompletion < 100,
    },
    {
      id: 'resume',
      label: profile?.resume ? 'Resume uploaded' : 'Upload your resume',
      route: '/student/profile',
      pending: !profile?.resume,
    },
    {
      id: 'matches',
      label: `${recommendedDrives.length} strong matches available`,
      route: '/student/drives',
      pending: recommendedDrives.length > 0,
    },
    {
      id: 'tracking',
      label: `${appStatusBreakdown.shortlisted + appStatusBreakdown.interview} apps need tracking`,
      route: '/student/applications',
      pending: (appStatusBreakdown.shortlisted + appStatusBreakdown.interview) > 0,
    },
  ];

  const pendingFocusCount = focusActionItems.filter((item) => item.pending).length;

  // Get dynamic greeting
  const getGreeting = () => {
    const hour = new Date().getHours();
    const firstName = user?.firstName || 'there';
    let timeGreeting = 'Good morning';
    
    if (hour >= 12 && hour < 18) timeGreeting = 'Good afternoon';
    else if (hour >= 18) timeGreeting = 'Good evening';

    return `${timeGreeting}, ${firstName}!`;
  };

  // Modal handlers
  const handleApplyClick = (drive) => {
    setSelectedDrive(drive);
    setApplyModalOpen(true);
  };

  const handleCloseModal = () => {
    setApplyModalOpen(false);
    setSelectedDrive(null);
  };

  const handleViewDetails = () => {
    if (selectedDrive) {
      window.location.href = `/student/drives/${selectedDrive.id}`;
    }
  };

  const handleApplyNow = () => {
    if (selectedDrive) {
      window.location.href = `/student/drives/${selectedDrive.id}`;
    }
  };

  const getMotivationalMessage = () => {
    if (apps.length === 0) return 'Start exploring placement opportunities!';
    if (appStatusBreakdown.selected > 0) return 'Congratulations on your success! 🎉';
    return 'Keep going, you\'re doing great!';
  };

  const handleViewAllDrives = () => {
    window.location.href = '/student/drives';
  };

  const handleViewApplications = () => {
    window.location.href = '/student/applications';
  };

  const handleUploadClick = () => {
    window.location.href = '/documents';
  };

  const handleScheduleClick = () => {
    window.location.href = '/calendar';
  };

  return (
    <Box sx={pageBackgroundStyle(muiTheme)}>
    <Box sx={pageContainerStyle}>
      {/* Urgent Notification Banner */}
      <UrgentNotificationBanner
        applications={applications}
      />

      {/* Gradient Hero Section */}
      <Box sx={heroSectionStyle(muiTheme)}>
        <Box sx={{ position: 'relative', zIndex: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: SPACING.hero.gap, flexWrap: 'wrap' }}>
          <Box
            sx={{
              width: 80,
              height: 80,
              borderRadius: '50%',
              background: muiTheme.palette.mode === 'dark'
                ? 'rgba(96, 165, 250, 0.2)'
                : 'rgba(255, 255, 255, 0.25)',
              backdropFilter: 'blur(10px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: muiTheme.palette.mode === 'dark'
                ? '2px solid rgba(96, 165, 250, 0.3)'
                : '2px solid rgba(255, 255, 255, 0.3)',
              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
            }}
          >
            <DashboardIcon sx={{ fontSize: 40, color: '#fff' }} />
          </Box>
          <Box sx={{ flex: 1 }}>
            <Typography variant={isMobile ? 'h5' : 'h4'} sx={{ ...TYPOGRAPHY_SCALE.h4, fontWeight: 700, color: '#fff', mb: 0.5 }}>
              {getGreeting()}
            </Typography>
            <Box sx={{ mt: 1.5, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              <Chip label={`Applied: ${appStatusBreakdown.applied}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
              <Chip label={`Shortlisted: ${appStatusBreakdown.shortlisted}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
              <Chip label={`Interview: ${appStatusBreakdown.interview}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
              <Chip label={`Selected: ${appStatusBreakdown.selected}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
              <Chip label={`Rejected: ${appStatusBreakdown.rejected}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
            </Box>
          </Box>
          {profileCompletion < 50 && (
            <Chip
              icon={<PersonIcon />}
              label={`Profile ${profileCompletion}% Complete`}
              onClick={() => window.location.href = '/profile'}
              sx={{
                fontWeight: 600,
                bgcolor: 'rgba(255, 255, 255, 0.2)',
                color: '#fff',
                border: '1px solid rgba(255, 255, 255, 0.3)',
                '&:hover': {
                  bgcolor: 'rgba(255, 255, 255, 0.3)'
                }
              }}
            />
          )}

          <Tooltip
            title={
              <Box sx={{ p: 0.5 }}>
                <Typography sx={{ fontWeight: 700, mb: 1 }}>Getting Started</Typography>
                {gettingStartedSteps.map((step) => (
                  <Typography key={step.id} variant="body2" sx={{ color: step.completed ? '#86efac' : '#fca5a5' }}>
                    {step.completed ? '✓' : '○'} {step.label}
                  </Typography>
                ))}
              </Box>
            }
            arrow
            placement="left"
          >
            <Box
              data-onboarding="stats"
              sx={{
                width: 94,
                height: 94,
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                bgcolor: 'rgba(255,255,255,0.12)',
                border: '1px solid rgba(255,255,255,0.2)',
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              <Box sx={{ position: 'relative', width: 72, height: 72 }}>
                <svg width="72" height="72" style={{ transform: 'rotate(-90deg)' }}>
                  <circle
                    cx="36"
                    cy="36"
                    r={gettingStartedRadius}
                    fill="none"
                    stroke="rgba(255,255,255,0.25)"
                    strokeWidth="8"
                  />
                  <circle
                    cx="36"
                    cy="36"
                    r={gettingStartedRadius}
                    fill="none"
                    stroke={gettingStartedPercent >= 80 ? '#4ade80' : gettingStartedPercent >= 50 ? '#facc15' : '#fb7185'}
                    strokeWidth="8"
                    strokeDasharray={gettingStartedCircumference}
                    strokeDashoffset={gettingStartedStrokeOffset}
                    strokeLinecap="round"
                  />
                </svg>
                <Box
                  sx={{
                    position: 'absolute',
                    inset: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Typography sx={{ color: '#fff', fontWeight: 800, fontSize: '0.9rem', lineHeight: 1 }}>
                    {gettingStartedPercent}%
                  </Typography>
                  <Typography sx={{ color: 'rgba(255,255,255,0.9)', fontSize: '0.62rem', lineHeight: 1.1 }}>
                    Started
                  </Typography>
                </Box>
              </Box>
            </Box>
          </Tooltip>
          </Box>
        </Box>
      </Box>

      {/* Quick Actions - Primary Priority (Action-First) */}
      <Box sx={{ mb: SPACING.cardGrid }} data-onboarding="quick-actions">
        <QuickActionsWidget
          onApplyClick={handleViewAllDrives}
          onUploadClick={handleUploadClick}
          onScheduleClick={handleScheduleClick}
          onTrackClick={handleViewApplications}
        />
      </Box>

      {/* Latest Updates + Top Matches + Alumni Talks */}
      <Box
        sx={{
          mb: SPACING.cardGrid,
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
          <Paper
            sx={{
              ...elevatedSurfaceStyle(muiTheme),
              p: SPACING.card.p,
              height: { xs: 340, md: 380 },
              display: 'flex',
              flexDirection: 'column'
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
              <NotificationsIcon color="primary" fontSize="small" />
              <Typography variant="h6" sx={{ ...TYPOGRAPHY_SCALE.h6, fontWeight: 600, fontSize: '1.1rem' }}>
                Latest Updates
              </Typography>
            </Box>

            {latestUpdates.length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 3 }}>
                <NotificationsIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} />
                <Typography variant="body2" color="text.secondary" sx={TYPOGRAPHY_SCALE.body2}>
                  No updates at this time
                </Typography>
              </Box>
            ) : (
              <Box
                sx={{
                  flex: 1,
                  overflowY: 'auto',
                  pr: 0.5,
                  '&::-webkit-scrollbar': { width: 8 },
                  '&::-webkit-scrollbar-thumb': { bgcolor: 'divider', borderRadius: 1 }
                }}
              >
                <Stack spacing={1}>
                  {latestUpdates.map((update) => (
                    <Box
                      key={update.id}
                      onClick={() => update.route && (window.location.href = update.route)}
                      sx={{
                        p: 1.2,
                        borderRadius: 1,
                        border: 1,
                        borderColor: 'divider',
                        cursor: update.route ? 'pointer' : 'default',
                        '&:hover': {
                          bgcolor: update.route ? 'action.hover' : 'transparent'
                        }
                      }}
                    >
                      <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                        {update.title}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {update.subtitle}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {formatDate(update.createdAt)}
                      </Typography>
                    </Box>
                  ))}
                </Stack>
              </Box>
            )}
          </Paper>
        </Box>

        <Box>
          <Paper
            sx={{
              ...elevatedSurfaceStyle(muiTheme),
              p: SPACING.card.p,
              height: { xs: 340, md: 380 },
              display: 'flex',
              flexDirection: 'column'
            }}
            data-onboarding="recommended"
          >
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5, gap: 1, flexWrap: 'wrap' }}>
              <Typography variant="h6" sx={{ ...TYPOGRAPHY_SCALE.h6, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 1, fontSize: '1.1rem' }}>
                Top Matches for You
                <Chip label={recommendedDrives.length} size="small" color="primary" />
              </Typography>
              <Button size="small" endIcon={<ArrowForwardIcon />} onClick={() => window.location.href = '/student/drives'} aria-label="View all recommended drives">
                View All
              </Button>
            </Box>

            {recommendedDrives.length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 3 }}>
                <Typography variant="body2" color="text.secondary" sx={TYPOGRAPHY_SCALE.body2}>
                  No recommended drives right now.
                </Typography>
              </Box>
            ) : (
              <Box
                sx={{
                  flex: 1,
                  overflowY: 'auto',
                  pr: 0.5,
                  '&::-webkit-scrollbar': { width: 8 },
                  '&::-webkit-scrollbar-thumb': { bgcolor: 'divider', borderRadius: 1 }
                }}
              >
                <Stack spacing={1.2}>
                  {recommendedDrives.map((drive) => {
                    const daysLeft = Math.ceil((new Date(drive.deadline) - new Date()) / (1000 * 60 * 60 * 24));
                    const reasons = [];
                    if (drive.ctc >= 10) reasons.push('High CTC');
                    if (daysLeft <= 7) reasons.push('Ending Soon');
                    const hasSkillMatch = profile?.skills?.some(skill =>
                      drive.role?.toLowerCase().includes(skill.toLowerCase())
                    );
                    if (hasSkillMatch) reasons.push('Skills Match');
                    if (student.cgpa >= (drive.eligibilityCriteria?.minCGPA || 0) + 1) reasons.push('Strong Profile');

                    return (
                      <Box
                        key={drive.id}
                        sx={{
                          p: 1.2,
                          borderRadius: 1,
                          border: 1,
                          borderColor: 'divider'
                        }}
                      >
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1, mb: 0.75 }}>
                          <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                            {drive.company}
                          </Typography>
                          <Typography variant="subtitle2" color="primary" sx={{ fontWeight: 700 }}>
                            ₹{drive.ctc}L
                          </Typography>
                        </Box>

                        <Typography variant="body2" color="text.secondary" sx={{ mb: 0.75 }}>
                          {drive.role}
                        </Typography>

                        <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap', mb: 1 }}>
                          {reasons.slice(0, 2).map((reason) => (
                            <Chip key={`${drive.id}-${reason}`} label={reason} size="small" />
                          ))}
                        </Box>

                        <Box sx={{ mb: 1 }}>
                          <DeadlineProgressBar deadline={drive.deadline} compact />
                        </Box>

                        <Button
                          variant="contained"
                          size="small"
                          fullWidth
                          onClick={() => handleApplyClick(drive)}
                          aria-label={`Apply to ${drive.company}`}
                        >
                          Apply Now
                        </Button>
                      </Box>
                    );
                  })}
                </Stack>
              </Box>
            )}
          </Paper>
        </Box>

        <Box sx={{ gridColumn: { xs: '1 / -1', sm: '1 / -1', lg: 'auto' } }}>
          <Paper
            sx={{
              ...elevatedSurfaceStyle(muiTheme),
              p: SPACING.card.p,
              height: { xs: 220, md: 220, xl: 380 },
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between'
            }}
          >
            <Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.2 }}>
                <ForumIcon color="primary" fontSize="small" />
                <Typography variant="h6" sx={{ ...TYPOGRAPHY_SCALE.h6, fontWeight: 600, fontSize: '1.05rem' }}>
                  Alumni Talks
                </Typography>
              </Box>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                Read real experiences, interview tips, and career advice from alumni.
              </Typography>
              <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
                <Chip size="small" label="Advice" />
                <Chip size="small" label="Stories" />
                <Chip size="small" label="Q&A" />
              </Stack>
            </Box>
            <Button
              variant="contained"
              onClick={() => window.location.href = '/student/alumni-talks'}
              startIcon={<ForumIcon />}
              aria-label="Open alumni talks page"
              sx={{ mt: 2 }}
            >
              Open Alumni Talks
            </Button>
          </Paper>
        </Box>

      </Box>

      {/* Urgent Drives Alert */}
      {urgentDrives.length > 0 && (
        <Alert severity="error" icon={<WarningIcon />} sx={{ mb: SPACING.section }} role="alert">
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
            <Box>
              <Typography variant="subtitle2" sx={{ ...TYPOGRAPHY_SCALE.subtitle2, fontWeight: 600 }}>
                URGENT: {urgentDrives.length} drive{urgentDrives.length > 1 ? 's' : ''} closing within 24 hours!
              </Typography>
              <Typography variant="body2" sx={{ ...TYPOGRAPHY_SCALE.body2, fontSize: '0.875rem' }}>
                {urgentDrives.slice(0, 2).map(d => d.company).join(', ')}
              </Typography>
            </Box>
              <Button size="small" variant="contained" color="error" onClick={() => window.location.href = '/student/drives'} aria-label="View urgent placement drives">
              View Urgent Drives
            </Button>
          </Box>
        </Alert>
      )}



      {/* Apply Confirmation Modal */}
      <ApplyConfirmationModal
        open={applyModalOpen}
        onClose={handleCloseModal}
        drive={selectedDrive}
        onViewDetails={handleViewDetails}
        onApply={handleApplyNow}
      />

      {/* Onboarding Tour for First-Time Users */}
      <OnboardingTooltip steps={onboardingSteps} autoStart={!isMobile} />
    </Box>
    </Box>
  );
};

export default DashboardHome;
