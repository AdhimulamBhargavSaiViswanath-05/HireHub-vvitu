import React from 'react';
import {
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Box,
  Divider,
  Badge,
  IconButton,
  Tooltip
} from '@mui/material';
import {
  Dashboard as DashboardIcon,
  Business as BusinessIcon,
  Assignment as AssignmentIcon,
  Person as PersonIcon,
  CalendarToday as CalendarIcon,
  Campaign as CampaignIcon,
  Assessment as AssessmentIcon,
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
  Menu as MenuIcon,
  AddCircle as AddCircleIcon,
  ViewList as ViewListIcon,
  AdminPanelSettings as AdminIcon,
  People as PeopleIcon,
  BarChart as BarChartIcon,
  PendingActions as PendingActionsIcon,
  Psychology as PsychologyIcon,
  Event as EventIcon,
  Chat as ChatIcon,
  SwapHoriz as SwapHorizIcon,
  Forum as ForumIcon,
  Article as ArticleIcon,
  VerifiedUser as VerifiedUserIcon
} from '@mui/icons-material';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useQuery } from '@tanstack/react-query';
import { notificationService } from '../../services/notificationService';
import { meetingService, getPendingMeetings } from '../../services/meetingService';
import { getPendingApprovals } from '../../services/directorDashboardService';
import { getCounselorDashboard } from '../../services/counselorService';
import { fetchClient } from '../../services/apiClient';

// Student Navigation Items
const STUDENT_NAVIGATION_ITEMS = [
  // Main Section
  {
    title: 'All Drives',
    path: '/student/drives',
    icon: <BusinessIcon />,
    section: 'main',
    badge: true
  },
  {
    title: 'My Applications',
    path: '/student/applications',
    icon: <AssignmentIcon />,
    section: 'main'
  },
  {
    title: 'Profile',
    path: '/student/profile',
    icon: <PersonIcon />,
    section: 'main'
  },
  {
    title: 'Meeting Info',
    path: '/student/meeting-info',
    icon: <EventIcon />,
    section: 'additional',
    badge: true
  },
  {
    title: 'Training & Learning',
    path: '/student/training-learning',
    icon: <PsychologyIcon />,
    section: 'additional'
  }
];

// CDS Member Navigation Items
const CDC_NAVIGATION_ITEMS = [
  // Main Section
  {
    title: 'All Drives',
    path: '/cdc/jobs',
    icon: <ViewListIcon />,
    section: 'main',
    badge: true
  },
  {
    title: 'Meeting Info',
    path: '/cdc/meeting-info',
    icon: <EventIcon />,
    section: 'main'
  },
  {
    title: 'Training & Learning',
    path: '/cdc/training-learning',
    icon: <PsychologyIcon />,
    section: 'main'
  },
  {
    title: 'Profile',
    path: '/cdc/profile',
    icon: <PersonIcon />,
    section: 'main'
  }
];

// CDC Director Navigation Items
// NOTE: For now, only show drive/meeting actions for the CDS director.
// Other director items are kept below but commented out for easy re-enable later.
const CDC_DIRECTOR_NAVIGATION_ITEMS = [
  {
    title: 'All Drives',
    path: '/director/drives',
    icon: <ViewListIcon />,
    section: 'main'
  },
  {
    title: 'Drive Approvals',
    path: '/director/pending-approvals',
    icon: <PendingActionsIcon />,
    section: 'main',
    badge: true // Will show count from backend
  },
  {
    title: 'Meeting Approvals',
    path: '/director/meeting-approvals',
    icon: <EventIcon />,
    section: 'main',
    badge: true
  },
  {
    title: 'Profile',
    path: '/director/profile',
    icon: <PersonIcon />,
    section: 'main'
  }
];

/*
// Previously available director items (commented out)
const CDC_DIRECTOR_NAVIGATION_ITEMS_FULL = [
  // Main Section
  {
    title: 'Dashboard',
    path: '/director/dashboard',
    icon: <DashboardIcon />,
    section: 'main'
  },
  {
    title: 'Manage Students',
    path: '/director/manage-students',
    icon: <PeopleIcon />,
    section: 'main'
  },
  {
    title: 'Manage Staff',
    path: '/director/manage-staff',
    icon: <AdminIcon />,
    section: 'main'
  },
  {
    title: 'Drive Approvals',
    path: '/director/pending-approvals',
    icon: <PendingActionsIcon />,
    section: 'main',
    badge: true // Will show count from backend
  },
  {
    title: 'Meeting Approvals',
    path: '/director/meeting-approvals',
    icon: <EventIcon />,
    section: 'main',
    badge: true
  },
  {
    title: 'Statistics',
    path: '/director/statistics',
    icon: <BarChartIcon />,
    section: 'main'
  },
  {
    title: 'Alumni Talks',
    path: '/director/alumni-talks',
    icon: <ForumIcon />,
    section: 'main',
    badge: 'New'
  },
  {
    title: 'Reports',
    path: '/director/reports',
    icon: <AssignmentIcon />,
    section: 'main'
  }
];
*/

// HOD Navigation Items
const HOD_NAVIGATION_ITEMS = [
  // Main Section
  {
    title: 'Dashboard',
    path: '/hod/dashboard',
    icon: <DashboardIcon />,
    section: 'main'
  },
  {
    title: 'Students',
    path: '/hod/students',
    icon: <PeopleIcon />,
    section: 'main'
  },
  {
    title: 'Applications',
    path: '/hod/applications',
    icon: <AssignmentIcon />,
    section: 'main'
  },
  {
    title: 'Calendar',
    path: '/hod/calendar',
    icon: <CalendarIcon />,
    section: 'main'
  },
  {
    title: 'Analytics',
    path: '/hod/analytics',
    icon: <AssessmentIcon />,
    section: 'main'
  },
  {
    title: 'Alumni Talks',
    path: '/hod/alumni-talks',
    icon: <ForumIcon />,
    section: 'main',
    badge: 'New'
  },
  {
    title: 'Reports',
    path: '/hod/reports',
    icon: <AssignmentIcon />,
    section: 'main'
  }
];

// Counselor Navigation Items
const COUNSELOR_NAVIGATION_ITEMS = [
  // Main Section
  {
    title: 'Meeting Info',
    path: '/counselor/meeting-info',
    icon: <EventIcon />,
    section: 'main',
    badge: true
  },
  {
    title: 'Training & Learning',
    path: '/counselor/training-learning',
    icon: <PsychologyIcon />,
    section: 'main'
  },
  {
    title: 'My Counselees',
    path: '/counselor/students',
    icon: <PeopleIcon />,
    section: 'main',
  },
  {
    title: 'Student Applications',
    path: '/counselor/applications',
    icon: <AssignmentIcon />,
    section: 'main',
    badge: true
  },
  {
    title: 'My Approvals',
    path: '/counselor/approvals',
    icon: <PendingActionsIcon />,
    section: 'main',
    badge: true
  },
  {
    title: 'My Profile',
    path: '/counselor/profile',
    icon: <PersonIcon />,
    section: 'main'
  }
];

const COUNSELOR_ONBOARDING_NAVIGATION_ITEMS = [
  {
    title: 'Counselor Onboarding',
    path: '/counselor/onboarding',
    icon: <VerifiedUserIcon />,
    section: 'main'
  }
];

const CDC_ONBOARDING_NAVIGATION_ITEMS = [
  {
    title: 'CDS Onboarding',
    path: '/cdc/onboarding',
    icon: <VerifiedUserIcon />,
    section: 'main'
  }
];

const CDC_DIRECTOR_ONBOARDING_NAVIGATION_ITEMS = [
  {
    title: 'Director Onboarding',
    path: '/director/onboarding',
    icon: <VerifiedUserIcon />,
    section: 'main'
  }
];

// Parent Navigation Items
const PARENT_NAVIGATION_ITEMS = [
  {
    title: 'Dashboard',
    path: '/parent/dashboard',
    icon: <DashboardIcon />,
    section: 'main'
  },
  {
    title: 'My Child Profile',
    path: '/parent/child-profile',
    icon: <PersonIcon />,
    section: 'main'
  },
  {
    title: 'Applications',
    path: '/parent/applications',
    icon: <AssignmentIcon />,
    section: 'main'
  },
  {
    title: 'Calendar',
    path: '/parent/calendar',
    icon: <CalendarIcon />,
    section: 'main'
  },
  {
    title: 'College Analytics',
    path: '/parent/analytics',
    icon: <AssessmentIcon />,
    section: 'main'
  },
  {
    title: 'Alumni Talks',
    path: '/parent/alumni-talks',
    icon: <ForumIcon />,
    section: 'main',
    badge: 'New'
  },
  {
    title: 'Reports',
    path: '/parent/reports',
    icon: <AssignmentIcon />,
    section: 'main'
  }
];

const ALUMNI_NAVIGATION_ITEMS = [
  {
    title: 'Dashboard',
    path: '/alumni/dashboard',
    icon: <DashboardIcon />,
    section: 'main'
  },
  {
    title: 'Create Post',
    path: '/alumni/posts',
    icon: <AddCircleIcon />,
    section: 'main'
  },
  {
    title: 'My Posts',
    path: '/alumni/my-posts',
    icon: <ArticleIcon />,
    section: 'main'
  },
  {
    title: 'Alumni Talks',
    path: '/alumni/alumni-talks',
    icon: <ForumIcon />,
    section: 'main',
    badge: 'All'
  },
  {
    title: 'Analytics',
    path: '/alumni/analytics',
    icon: <AssessmentIcon />,
    section: 'main'
  },
  {
    title: 'Reports',
    path: '/alumni/reports',
    icon: <AssignmentIcon />,
    section: 'main'
  },
  {
    title: 'Profile',
    path: '/alumni/profile',
    icon: <PersonIcon />,
    section: 'main'
  }
];

const COLLAPSED_WIDTH = 72;

const Sidebar = ({ drawerWidth, mobileOpen, onDrawerToggle, collapsed, onToggleCollapse }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const cdcStatus = String(user?.onboardingStatus || '').toLowerCase();
  const cdcOnboardingIncomplete =
    ['cdc_member', 'cdc_director'].includes(user?.role) &&
    (cdcStatus !== 'active' || !user?.isOnboardingComplete || !user?.isActive);

  const { data: badgeCounts = {} } = useQuery({
    queryKey: ['sidebar-badges', user?.role],
    enabled: !!user?.role && !cdcOnboardingIncomplete,
    refetchInterval: 30000,
    queryFn: async () => {
      if (!user?.role) return {};

      if (user.role === 'student') {
        // Student drives page shows active drives and applied/eligible chips.
        // Use active drives count to match the Drives page metrics.
        const [activeDrivesResp, meetingCount] = await Promise.all([
          driveService.getActiveDrives(),
          meetingService.getUnreadMeetingCount(),
        ]);
        const activeDrives = Array.isArray(activeDrivesResp?.data) ? activeDrivesResp.data : (Array.isArray(activeDrivesResp) ? activeDrivesResp : []);
        return {
          '/student/drives': activeDrives.length || 0,
          '/student/meeting-info': meetingCount?.count || 0,
        };
      }

      if (user.role === 'cdc_member') {
        // Show active drives count for CDC members to match Jobs page metrics
        try {
          const dashboard = await cdcService.getCDCDashboard();
          const active = dashboard?.stats?.activeDrives ?? 0;
          return { '/cdc/jobs': active };
        } catch (err) {
          // Fallback to existing notifications endpoint
          const response = await fetchClient('/api/cdc/notifications?limit=200');
          const drives = response?.data?.notifications || [];
          const pendingCount = drives.filter((drive) => {
            const status = String(drive?.status || '').trim().toLowerCase();
            return ['pending approval', 'rejected', 'inactive', 'closed'].includes(status);
          }).length;
          return { '/cdc/jobs': pendingCount };
        }
      }

      if (user.role === 'cdc_director') {
        const [pendingDrives, pendingMeetings, unreadNotifications] = await Promise.all([
          getPendingApprovals(),
          getPendingMeetings(),
          notificationService.getUnreadCount(),
        ]);
        return {
          '/director/pending-approvals': (
            pendingDrives?.data?.pendingApprovals
            || pendingDrives?.data?.approvals
            || (Array.isArray(pendingDrives?.data) ? pendingDrives.data : [])
            || []
          ).length,
          '/director/meeting-approvals': unreadNotifications?.count || (pendingMeetings?.data || []).length,
        };
      }

      if (user.role === 'counselor') {
        const dashboard = await getCounselorDashboard();
        return {
          '/counselor/approvals': dashboard?.stats?.activeApplications || 0,
        };
      }

      return {};
    },
  });

  const counselorIsActive = String(user?.onboardingStatus || '').toLowerCase() === 'active' || user?.isOnboardingComplete;
  const studentOnboardingStatus = String(user?.onboardingStatus || '').toLowerCase();
  const studentIsFullyVerified = user?.role === 'student' && ['verified', 'active'].includes(studentOnboardingStatus) && user?.isOnboardingComplete;
  const studentRestrictedNav = user?.role === 'student' && !studentIsFullyVerified;

  // Determine which navigation items to use based on user role
  const NAVIGATION_ITEMS = 
    user?.role === 'cdc_member'
      ? (cdcOnboardingIncomplete ? CDC_ONBOARDING_NAVIGATION_ITEMS : CDC_NAVIGATION_ITEMS)
    : user?.role === 'cdc_director'
      ? (cdcOnboardingIncomplete ? CDC_DIRECTOR_ONBOARDING_NAVIGATION_ITEMS : CDC_DIRECTOR_NAVIGATION_ITEMS)
    : user?.role === 'hod' ? HOD_NAVIGATION_ITEMS :
    user?.role === 'counselor' ? (counselorIsActive ? COUNSELOR_NAVIGATION_ITEMS : COUNSELOR_ONBOARDING_NAVIGATION_ITEMS) :
    user?.role === 'parent' ? PARENT_NAVIGATION_ITEMS :
    user?.role === 'alumni' ? ALUMNI_NAVIGATION_ITEMS :
    (studentRestrictedNav ? STUDENT_NAVIGATION_ITEMS.filter((item) => item.path === '/student/profile') : STUDENT_NAVIGATION_ITEMS);

  const handleNavigation = (path) => {
    navigate(path);
    if (mobileOpen) {
      onDrawerToggle();
    }
  };

  const drawer = (
    <Box 
      sx={{ 
        height: '100%', 
        display: 'flex', 
        flexDirection: 'column', 
        overflow: 'hidden',
        bgcolor: (theme) => theme.palette.mode === 'dark' ? '#1A1F2E' : '#FFFFFF',
        opacity: 1
      }}
    >
      {/* Toggle button - only on desktop */}
      <Box 
        sx={{ 
          display: { xs: 'none', sm: 'flex' },
          justifyContent: collapsed ? 'center' : 'flex-end',
          alignItems: 'center',
          p: 1,
          borderBottom: (theme) => theme.palette.mode === 'dark' 
            // ? '1px solid rgba(255, 255, 255, 0.1)' 
            // : '1px solid rgba(0, 0, 0, 0.08)'
            ? '1px solid #2D3748'  // Solid dark gray
            : '1px solid #E2E8F0'  // Solid light gray
        }}
      >
        <Tooltip title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} placement="right">
          <IconButton 
            onClick={onToggleCollapse}
            size="small"
            sx={{ 
              color: 'text.secondary',
              '&:hover': {
                bgcolor: (theme) => theme.palette.mode === 'dark' 
                  // ? 'rgba(255, 255, 255, 0.08)' 
                  // : 'rgba(0, 0, 0, 0.04)'
                  ? '#2D3748'  // Solid dark gray
                  : '#F7FAFC'  // Solid light gray
              }
            }}
          >
            {collapsed ? <ChevronRightIcon /> : <ChevronLeftIcon />}
          </IconButton>
        </Tooltip>
      </Box>

      <List sx={{ px: 1, py: 2, flexGrow: 1, overflowY: 'auto', overflowX: 'hidden' }}>
        {NAVIGATION_ITEMS.filter(item => item.section === 'main').map((item) => {
          const isActive = location.pathname === item.path || 
                           (item.path !== '/' && location.pathname.startsWith(item.path));
          
          const navItem = (
            <ListItemButton
              onClick={() => handleNavigation(item.path)}
              selected={isActive}
              sx={{
                borderRadius: 2,
                position: 'relative',
                justifyContent: collapsed ? 'center' : 'flex-start',
                px: collapsed ? 1 : 2,
                minHeight: 48,
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                '&:hover': {
                  bgcolor: (theme) => theme.palette.mode === 'dark' 
                    ? 'rgba(255, 255, 255, 0.05)' 
                    : 'rgba(0, 0, 0, 0.04)'
                },
                '&.Mui-selected': {
                  bgcolor: (theme) => theme.palette.mode === 'dark'
                    ? 'rgba(59, 130, 246, 0.16)'
                    : 'primary.main',
                  color: (theme) => theme.palette.mode === 'dark'
                    ? '#93C5FD'
                    : 'primary.contrastText',
                  borderLeft: (theme) => theme.palette.mode === 'dark'
                    ? '3px solid #60A5FA'
                    : 'none',
                  '&:hover': {
                    bgcolor: (theme) => theme.palette.mode === 'dark'
                      ? 'rgba(59, 130, 246, 0.22)'
                      : 'primary.dark'
                  },
                  '& .MuiListItemIcon-root': {
                    color: (theme) => theme.palette.mode === 'dark'
                      ? '#93C5FD'
                      : 'primary.contrastText'
                  }
                }
              }}
            >
              <ListItemIcon
                sx={{
                  minWidth: collapsed ? 0 : 40,
                  mr: collapsed ? 0 : 2,
                  justifyContent: 'center',
                  color: isActive ? 'inherit' : 'text.secondary',
                  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
                }}
              >
                {item.badge ? (
                  <Badge
                    badgeContent={
                      item.badge === true
                        ? (badgeCounts[item.path] || 0)
                        : item.badge
                    }
                    color="error"
                    max={99}
                    invisible={item.badge === true ? (isActive || !(badgeCounts[item.path] > 0)) : false}
                  >
                    {item.icon}
                  </Badge>
                ) : item.icon}
              </ListItemIcon>
              {!collapsed && (
                <ListItemText
                  primary={item.title}
                  primaryTypographyProps={{
                    fontSize: '0.875rem',
                    fontWeight: isActive ? 600 : 400
                  }}
                  // sx={{
                  //   opacity: collapsed ? 0 : 1,
                  //   transition: 'opacity 0.2s ease'
                  // }}
                />
              )}
            </ListItemButton>
          );

          return (
            <ListItem key={item.path} disablePadding sx={{ mb: 0.5 }}>
              {collapsed ? (
                <Tooltip title={item.title} placement="right" arrow>
                  {navItem}
                </Tooltip>
              ) : (
                navItem
              )}
            </ListItem>
          );
        })}
        
        {/* Additional Items - only show if additional items exist */}
        {NAVIGATION_ITEMS.some(item => item.section === 'additional') && (
          <>
            <Divider sx={{ my: 1.5, mx: collapsed ? 2 : 1 }} />
            {NAVIGATION_ITEMS.filter(item => item.section === 'additional').map((item) => {
          const isActive = location.pathname === item.path;
          
          const navItem = (
            <ListItemButton
              onClick={() => handleNavigation(item.path)}
              selected={isActive}
              sx={{
                borderRadius: 2,
                position: 'relative',
                justifyContent: collapsed ? 'center' : 'flex-start',
                px: collapsed ? 1 : 2,
                minHeight: 48,
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                '&:hover': {
                  bgcolor: (theme) => theme.palette.mode === 'dark' 
                    ? 'rgba(255, 255, 255, 0.05)' 
                    : 'rgba(0, 0, 0, 0.04)'
                },
                '&.Mui-selected': {
                  bgcolor: (theme) => theme.palette.mode === 'dark'
                    ? 'rgba(59, 130, 246, 0.16)'
                    : 'primary.main',
                  color: (theme) => theme.palette.mode === 'dark'
                    ? '#93C5FD'
                    : 'primary.contrastText',
                  borderLeft: (theme) => theme.palette.mode === 'dark'
                    ? '3px solid #60A5FA'
                    : 'none',
                  '&:hover': {
                    bgcolor: (theme) => theme.palette.mode === 'dark'
                      ? 'rgba(59, 130, 246, 0.22)'
                      : 'primary.dark'
                  },
                  '& .MuiListItemIcon-root': {
                    color: (theme) => theme.palette.mode === 'dark'
                      ? '#93C5FD'
                      : 'primary.contrastText'
                  }
                }
              }}
            >
              <ListItemIcon
                sx={{
                  minWidth: collapsed ? 0 : 40,
                  mr: collapsed ? 0 : 2,
                  justifyContent: 'center',
                  color: isActive ? 'inherit' : 'text.secondary',
                  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
                }}
              >
                {item.icon}
              </ListItemIcon>
              {!collapsed && (
                <ListItemText
                  primary={item.title}
                  primaryTypographyProps={{
                    fontSize: '0.875rem',
                    fontWeight: isActive ? 600 : 400
                  }}
                  sx={{
                    opacity: collapsed ? 0 : 1,
                    transition: 'opacity 0.2s ease'
                  }}
                />
              )}
            </ListItemButton>
          );

          return (
            <ListItem key={item.path} disablePadding sx={{ mb: 0.5 }}>
              {collapsed ? (
                <Tooltip title={item.title} placement="right" arrow>
                  {navItem}
                </Tooltip>
              ) : (
                navItem
              )}
            </ListItem>
          );
        })}
          </>
        )}
      </List>
    </Box>
  );

return (
    <Box
      component="nav"
      sx={{ 
        width: { sm: collapsed ? COLLAPSED_WIDTH : drawerWidth }, 
        flexShrink: { sm: 0 },
        transition: 'width 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
      }}
    >
      {/* Mobile drawer */}
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={onDrawerToggle}
        ModalProps={{
          keepMounted: true // Better mobile performance
        }}
        sx={{
          display: { xs: 'block', sm: 'none' },
          '& .MuiDrawer-paper': {
            boxSizing: 'border-box',
            width: drawerWidth,
            overflowY: 'auto',
            overflowX: 'hidden',
            top: 64,
            height: 'calc(100vh - 64px)', // Fixed: Changed to fill vertical space cleanly
            bgcolor: (theme) => theme.palette.mode === 'dark' ? '#1A1F2E !important' : '#FFFFFF !important',
            opacity: 1
          }
        }}
      >
        {drawer}
      </Drawer>

      {/* Desktop drawer */}
      <Drawer
        variant="permanent"
        sx={{
          display: { xs: 'none', sm: 'block' },
          '& .MuiDrawer-paper': {
            boxSizing: 'border-box',
            width: collapsed ? `${COLLAPSED_WIDTH}px` : `${drawerWidth}px`,
            overflowY: 'auto',
            overflowX: 'hidden',
            position: 'fixed',
            top: 64,
            height: 'calc(180vh)',
            bgcolor: (theme) => theme.palette.mode === 'dark' ? '#1A1F2E !important' : '#FFFFFF !important',
            borderRight: (theme) => theme.palette.mode === 'dark' 
              ? '1px solid rgba(96, 165, 250, 0.1)' 
              : '1px solid rgba(0, 0, 0, 0.12)',
            transition: 'width 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
            zIndex: 999,
            opacity: '1 !important',
            backdropFilter: 'none',
            WebkitBackdropFilter: 'none',
            background: (theme) => theme.palette.mode === 'dark' ? '#1A1F2E' : '#FFFFFF'
          }
        }}
        open
      >
        {drawer}
      </Drawer>
    </Box>
  );
};

export { COLLAPSED_WIDTH };
export default Sidebar;