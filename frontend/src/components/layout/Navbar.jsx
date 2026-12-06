import {
  AppBar,
  Toolbar,
  IconButton,
  Typography,
  Box,
  Button,
  Tooltip,
  Avatar
} from '@mui/material';
import {
  Menu as MenuIcon,
  Brightness4 as DarkModeIcon,
  Brightness7 as LightModeIcon,
  Logout as LogoutIcon,
  Person as PersonIcon
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../context/AuthContext';
import { useThemeContext } from '../../context/ThemeContext';
import { studentService } from '../../services/studentService';
import * as cdcService from '../../services/cdcService';
import * as directorDashboardService from '../../services/directorDashboardService';
import * as counselorService from '../../services/counselorService';
import * as parentService from '../../services/parentService';
import * as alumniService from '../../services/alumniService';
import * as hodService from '../../services/hodService';
import NotificationBell from '../notifications/NotificationBell';

const Navbar = ({ onDrawerToggle }) => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { mode, toggleTheme } = useThemeContext();
  const studentOnboardingStatus = String(user?.onboardingStatus || '').toLowerCase();
  const studentCanUseProtectedApis = user?.role !== 'student'
    || (['verified', 'active'].includes(studentOnboardingStatus) && user?.isOnboardingComplete);

  // ✅ Dynamic paths based on role
  const getHomePath = () => {
    if (!user) return '/';
    switch (user.role) {
      case 'student':
        return '/student/drives';
      case 'cdc_member':
        return '/cdc/jobs';
      case 'cdc_director':
        return '/director/drives';
      case 'counselor':
        return '/counselor/dashboard';
      default:
        return '/'; // Fallback to landing page
    }
  };

  const getProfilePath = () => {
    switch (user?.role) {
      case 'student':
        return '/student/profile';
      case 'cdc_member':
        return '/cdc/profile';
      case 'cdc_director':
        return '/director/profile';
      case 'counselor':
        return '/counselor/profile';
      case 'parent':
        return '/parent/child-profile';
      case 'alumni':
        return '/alumni/profile';
      case 'hod':
        return '/hod/profile';
      default:
        return '/';
    }
  };

  // Fetch profile for profile picture
  const { data: profile } = useQuery({
    queryKey: [`profile-${user?.role}`, user?.email],
    queryFn: () => {
      switch (user?.role) {
        case 'student':
          return studentService.getProfile();
        case 'cdc_member':
          return cdcService.getCDCProfile();
        case 'cdc_director':
          return directorDashboardService.getDirectorProfile();
        case 'counselor':
          return counselorService.getCounselorProfile();
        case 'parent':
          // Parent profile endpoints are not centralized; use stored session user info for avatar
          return null;
        case 'alumni':
          return alumniService.getAlumniProfile();
        case 'hod':
          // HOD profile endpoint isn't available in service; fallback to session user info
          return null;
        default:
          return null;
      }
    },
    enabled: !!user && studentCanUseProtectedApis, // Skip student profile fetch until onboarding is complete
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
  });

  const handleLogout = () => {
    logout();
    navigate('/');  // Redirect to homepage instead of role selection
  };

  const handleProfileClick = () => {
    navigate(getProfilePath());
  };

  const handleSignIn = () => {
    navigate('/select-role');
  };

  return (
    <AppBar
      position="fixed"
      sx={{
        zIndex: (theme) => theme.zIndex.drawer + 1,
        boxShadow: 1
      }}
    >
      <Toolbar>
        {/* Menu icon for mobile */}
        <IconButton
          color="inherit"
          edge="start"
          onClick={onDrawerToggle}
          aria-label="Open navigation menu"
          sx={{ mr: 2, display: { sm: 'none' } }}
        >
          <MenuIcon />
        </IconButton>

        {/* Logo and title */}
        <Box sx={{ display: 'flex', alignItems: 'center', flexGrow: 1 }}>
          <Box
            component="img"
            src={`${import.meta.env.BASE_URL}logo.png`}
            alt="Hire Hub"
            loading="lazy"
            onClick={() => navigate(getHomePath())}
            sx={{ height: 40, mr: 2, display: { xs: 'none', sm: 'block' }, cursor: 'pointer', '&:hover': { opacity: 0.8 } }}
          />
          <Box>
            <Typography variant="h6" noWrap component="div" sx={{ fontWeight: 600, cursor: 'pointer', '&:hover': { opacity: 0.8 } }} onClick={() => navigate(getHomePath())}>
              Hire Hub | VVIT
            </Typography>
            <Typography variant="caption" sx={{ display: { xs: 'none', md: 'block' } }}>
              Precision in Placement. Excellence in Careers with Career Development Service.
            </Typography>
          </Box>
        </Box>

        {/* Right side icons */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          {/* Theme toggle */}
          <Tooltip title={mode === 'light' ? 'Dark mode' : 'Light mode'}>
            <IconButton color="inherit" onClick={toggleTheme} aria-label={mode === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}>
              {mode === 'light' ? <DarkModeIcon /> : <LightModeIcon />}
            </IconButton>
          </Tooltip>

          {user && <NotificationBell />}

          {/* User actions */}
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            {user ? (
              <>
                <Tooltip title="Profile">
                  <IconButton onClick={handleProfileClick} color="inherit">
                    <Avatar
                      src={profile?.profilePictureUrl || profile?.profilePicture || profile?.profilePhoto || user?.profilePicture || ''}
                      alt={user?.name || `${user?.firstName || ''} ${user?.lastName || ''}`}
                    >
                      {/* Fallback initials */}
                      {!(profile?.profilePictureUrl || profile?.profilePicture || profile?.profilePhoto || user?.profilePicture) && (
                        <>
                          {(user?.firstName || user?.lastName || user?.name) ?
                            `${(user?.firstName || user?.name || '')?.[0] || ''}${(user?.lastName || '')?.[0] || ''}` :
                            <PersonIcon />
                          }
                        </>
                      )}
                    </Avatar>
                  </IconButton>
                </Tooltip>
                <Button
                  onClick={handleLogout}
                  startIcon={<LogoutIcon />}
                  sx={{
                    ml: 1,
                    display: { xs: 'none', md: 'flex' },
                    bgcolor: 'error.main',
                    color: '#fff',
                    textTransform: 'none',
                    fontWeight: 700,
                    '&:hover': { bgcolor: 'error.dark' }
                  }}
                >
                  Logout
                </Button>
              </>
            ) : (
              <Button color="inherit" onClick={handleSignIn}>
                Sign In
              </Button>
            )}
          </Box>
        </Box>
      </Toolbar>
    </AppBar>
  );
};

export default Navbar;
