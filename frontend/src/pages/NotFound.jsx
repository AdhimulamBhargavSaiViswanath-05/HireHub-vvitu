import { Box, Typography, Paper, Button, Container } from '@mui/material';
import Home from '@mui/icons-material/Home';
import ErrorIcon from '@mui/icons-material/Error';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const NotFound = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  // Determine the correct home path based on user role
  const getHomePath = () => {
    if (!user) return '/'; // Default for unauthenticated users is the landing page
    
    const rolePathMap = {
      'student': '/student/drives',
      'cdc_member': '/cdc/jobs',
      'cdc_director': '/director/dashboard', // Assuming director dashboard is still valid
    };
    
    // Fallback to the main landing page if role has no specific home
    return rolePathMap[user.role] || '/';
  };

  return (
    <Container>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '100vh'
        }}
      >
        <Paper sx={{ p: 6, textAlign: 'center', maxWidth: 500 }}>
          <Typography variant="h1" sx={{ fontSize: 120, fontWeight: 700, color: 'primary.main' }}>
            404
          </Typography>
          <ErrorIcon sx={{ fontSize: 80, color: 'text.disabled', mb: 2 }} />
          <Typography variant="h4" gutterBottom>
            Page Not Found
          </Typography>
          <Typography variant="body1" color="text.secondary" paragraph>
            The page you're looking for doesn't exist or has been moved.
          </Typography>
          <Button
            variant="contained"
            size="large"
            startIcon={<Home />}
            onClick={() => navigate(getHomePath())}
          >
            Go to Home Page
          </Button>
        </Paper>
      </Box>
    </Container>
  );
};

export default NotFound;
