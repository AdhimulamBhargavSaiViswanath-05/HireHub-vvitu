import {
  AppBar,
  Toolbar,
  IconButton,
  Typography,
  Badge,
  Box,
  Button,
  Tooltip,
  Avatar
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import SearchIcon from '@mui/icons-material/Search';
import DarkModeIcon from '@mui/icons-material/Brightness4';
import LightModeIcon from '@mui/icons-material/Brightness7';
import LogoutIcon from '@mui/icons-material/Logout';
import PersonIcon from '@mui/icons-material/Person';
import { useNavigate, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../context/AuthContext';
import { useThemeContext } from '../../context/ThemeContext';
import { studentService } from '../../services/studentService';
import * as cdcService from '../../services/cdcService';
import * as directorDashboardService from '../../services/directorDashboardService';

const Navbar = ({ onDrawerToggle, onSearchOpen }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const { mode, toggleTheme } = useThemeContext();

  // ✅ Dynamic paths based on role
  const getHomePath = () => {
    if (!user) return '/';
    switch (user.role) {
      case 'student':
        return '/student/drives';
      case 'cdc_member':
        return '/cdc/jobs';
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
      default:
        return '/student/profile';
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
        default:
          return null;
      }
    },
    enabled: !!user, // Fetch only when user is logged in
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
            src="/logo.png"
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
              Precision in Placement. Excellence in Careers.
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

          {/* Global Search trigger - only for logged-in users */}
          {user && (
            <Tooltip title="Search (Ctrl+K)">
              <IconButton color="inherit" onClick={onSearchOpen} aria-label="Open global search">
                <SearchIcon />
              </IconButton>
            </Tooltip>
          )}

          {/* User actions */}
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <IconButton
              color="inherit"
              onClick={toggleTheme}
              aria-label="Toggle theme"
            >
              {mode === 'dark' ? <LightModeIcon /> : <DarkModeIcon />}
            </IconButton>

            {user ? (
              <>
                <Tooltip title="Profile">
                  <IconButton onClick={handleProfileClick} color="inherit">
                    <Avatar
                      src={profile?.profilePictureUrl || ''}
                      alt={user.firstName}
                    >
                      {!profile?.profilePictureUrl && <PersonIcon />}
                    </Avatar>
                  </IconButton>
                </Tooltip>
                <Button
                  color="inherit"
                  onClick={handleLogout}
                  startIcon={<LogoutIcon />}
                  sx={{ ml: 1, display: { xs: 'none', md: 'flex' } }}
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
