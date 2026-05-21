import { useNavigate } from 'react-router-dom';
import {
  Box,
  Container,
  Typography,
  Button,
  useTheme,
  alpha,
  Stack,
  Avatar,
  Grid,
  Paper,
  Card,
  CardContent
} from '@mui/material';
import SchoolIcon from '@mui/icons-material/School';
import BusinessCenterIcon from '@mui/icons-material/BusinessCenter';
import AdminIcon from '@mui/icons-material/AdminPanelSettings';
import SupervisorAccountIcon from '@mui/icons-material/SupervisorAccount';
import PsychologyIcon from '@mui/icons-material/Psychology';
import FamilyRestroomIcon from '@mui/icons-material/FamilyRestroom';
import CampaignIcon from '@mui/icons-material/Campaign';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import Navbar from '../../components/layout/Navbar';
import Footer from '../../components/common/Footer';

const SelectRolePage = () => {
  const navigate = useNavigate();
  const theme = useTheme();

  const roles = [
    {
      id: 'student',
      title: 'Student',
      icon: SchoolIcon,
      shortDescription: 'Access placement opportunities and track your applications',
      loginPath: '/student/login',
      signupPath: '/student/signup',
      color: theme.palette.primary.main,
      gradient: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.primary.dark} 100%)`
    },
    {
      id: 'cdc',
      title: 'CDC Member',
      icon: BusinessCenterIcon,
      shortDescription: 'Manage drives, review applications, and coordinate recruitment',
      loginPath: '/cdc/login',
      signupPath: '/cdc/signup',
      color: theme.palette.primary.main,
      gradient: `linear-gradient(135deg, ${theme.palette.primary.light} 0%, ${theme.palette.primary.main} 100%)`
    },
    {
      id: 'director',
      title: 'CDC Director',
      icon: AdminIcon,
      shortDescription: 'Oversee operations, analyze performance, and manage strategy',
      loginPath: '/director/login',
      signupPath: '/director/signup',
      color: theme.palette.error.main,
      gradient: `linear-gradient(135deg, ${theme.palette.error.light} 0%, ${theme.palette.error.dark} 100%)`
    }
  ];

  const RoleCard = ({ role }) => {
    const Icon = role.icon;

    return (
      <Card
        sx={{
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          background: theme.palette.mode === 'dark'
            ? 'rgba(30, 41, 59, 0.8)'
            : '#fff',
          border: `2px solid ${alpha(role.color, 0.2)}`,
          transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          cursor: 'pointer',
          position: 'relative',
          overflow: 'hidden',
          '&::before': {
            content: '""',
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: '3px',
            background: role.gradient,
            transform: 'scaleX(0)',
            transformOrigin: 'left',
            transition: 'transform 0.3s ease'
          },
          '&:hover': {
            transform: 'translateY(-6px)',
            boxShadow: `0 10px 28px ${alpha(role.color, 0.25)}`,
            border: `2px solid ${role.color}`,
            '&::before': {
              transform: 'scaleX(1)'
            }
          }
        }}
      >
        <CardContent
          sx={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            flex: 1,
            py: 1.5,
            px: 1.5,
            '&:last-child': {
              pb: 1
            }
          }}
        >
          {/* Icon - Larger and More Prominent */}
          <Avatar
            sx={{
              width: 60,
              height: 60,
              background: role.gradient,
              border: `2px solid ${alpha(role.color, 0.3)}`,
              boxShadow: `0 3px 12px ${alpha(role.color, 0.2)}`,
              mb: 1,
              transition: 'all 0.3s'
            }}
          >
            <Icon
              sx={{
                fontSize: 32,
                color: 'white',
                filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.2))'
              }}
            />
          </Avatar>

          {/* Role Title - Compact */}
          <Typography
            variant="subtitle2"
            sx={{
              fontWeight: 700,
              color: role.color,
              mb: 1,
              fontSize: '0.9rem',
              lineHeight: 1.3
            }}
          >
            {role.title}
          </Typography>
        </CardContent>

        {/* Quick Action Buttons - Side by side */}
        <Stack direction="row" spacing={0.5} sx={{ px: 1, pb: 1, width: '100%' }}>
          <Button
            fullWidth
            variant="contained"
            size="small"
            onClick={() => navigate(role.loginPath)}
            sx={{
              background: role.gradient,
              py: 0.5,
              fontWeight: 600,
              fontSize: '0.7rem',
              '&:hover': {
                background: role.gradient,
                transform: 'scale(1.05)',
                boxShadow: 1
              }
            }}
          >
            Login
          </Button>

          <Button
            fullWidth
            variant="outlined"
            size="small"
            onClick={() => navigate(role.signupPath)}
            sx={{
              borderColor: role.color,
              color: role.color,
              py: 0.5,
              fontWeight: 600,
              fontSize: '0.7rem',
              '&:hover': {
                borderColor: role.color,
                bgcolor: alpha(role.color, 0.08),
                transform: 'scale(1.05)'
              }
            }}
          >
            Sign Up
          </Button>
        </Stack>
      </Card>
    );
  };

  const handleRoleClick = (role) => {
    navigate(role.loginPath);
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      {/* Navbar */}
      <Navbar onDrawerToggle={() => {}} onSearchOpen={() => {}} />

      {/* Main Content - Scrollable between fixed header and footer */}
      <Box
        sx={{
          flex: 1,
          pt: 8,
          pb: 8,
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: theme.palette.mode === 'dark'
            ? 'linear-gradient(135deg, #0F172A 0%, #1E293B 100%)'
            : 'linear-gradient(135deg, #F0F9FF 0%, #E0F2FE 100%)',
          py: { xs: 2, md: 3 },
          px: 1
        }}
      >
        <Container maxWidth="xl">
          {/* Compact Header with Logo */}
          <Box sx={{ textAlign: 'center', mb: { xs: 2.5, md: 3 } }}>
            {/* Logo */}
            <Box
              component="img"
              src="/logo.png"
              alt="Hire Hub Logo"
              loading="lazy"
              sx={{
                height: { xs: 60, md: 70 },
                mb: 1.5,
                filter: 'drop-shadow(0 2px 8px rgba(0,0,0,0.15))'
              }}
            />

            <Typography
              variant="body2"
              color="text.secondary"
              sx={{
                fontSize: { xs: '0.9rem', md: '1rem' },
                fontWeight: 500
              }}
            >
              VVIT Placement Portal
            </Typography>

            <Typography
              variant="caption"
              color="text.secondary"
              sx={{
                fontSize: { xs: '0.75rem', md: '0.85rem' },
                display: 'block',
                mt: 0.5
              }}
            >
              Select your role to continue
            </Typography>
          </Box>

          {/* Role Cards - Optimized for Single Screen Display */}
          <Grid
            container
            spacing={{ xs: 1.5, sm: 2, md: 2 }}
            sx={{
              maxWidth: 1400,
              mx: 'auto',
              mb: 2,
              justifyContent: 'center'
            }}
          >
            {roles.map((role) => (
              <Grid size={{ xs: 6, sm: 4, md: 3, lg: 3 }} key={role.id} sx={{ minWidth: { lg: 'calc(25% - 16px)' } }}>
                <RoleCard role={role} />
              </Grid>
            ))}
          </Grid>
        </Container>
      </Box>

      {/* Footer - Fixed at bottom */}
      <Footer />
    </Box>
  );
};

export default SelectRolePage;
