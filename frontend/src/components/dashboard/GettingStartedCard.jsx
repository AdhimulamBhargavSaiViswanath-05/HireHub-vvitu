import React from 'react';
import { 
  Card, 
  CardContent, 
  Typography, 
  Box, 
  Grid,
  Paper,
  useTheme
} from '@mui/material';
import CheckCircle from '@mui/icons-material/CheckCircle';
import AccountCircle from '@mui/icons-material/AccountCircle';
import Description from '@mui/icons-material/Description';
import Work from '@mui/icons-material/Work';
import Send from '@mui/icons-material/Send';

const GettingStartedCard = ({ profile, applications, onNavigate }) => {
  const theme = useTheme();
  
  // Calculate completion steps
  const steps = [
    {
      id: 'account',
      label: 'Account Created',
      icon: <AccountCircle sx={{ fontSize: 32 }} />,
      completed: true,
      action: null
    },
    {
      id: 'profile',
      label: 'Profile Complete',
      icon: <AccountCircle sx={{ fontSize: 32 }} />,
      completed: profile?.completionPercentage >= 100,
      action: () => onNavigate('/student/profile'),
      current: profile?.completionPercentage || 0
    },
    {
      id: 'resume',
      label: 'Resume Uploaded',
      icon: <Description sx={{ fontSize: 32 }} />,
      completed: !!profile?.resume,
      action: () => onNavigate('/student/profile')
    },
    {
      id: 'browse',
      label: 'Drives Browsed',
      icon: <Work sx={{ fontSize: 32 }} />,
      completed: true,
      action: () => onNavigate('/student/drives')
    },
    {
      id: 'apply',
      label: 'First Application',
      icon: <Send sx={{ fontSize: 32 }} />,
      completed: applications?.length > 0,
      action: () => onNavigate('/student/drives')
    }
  ];

  const completedSteps = steps.filter(s => s.completed).length;
  const totalSteps = steps.length;
  const progress = (completedSteps / totalSteps) * 100;
  const allCompleted = completedSteps === totalSteps;

  if (allCompleted) {
    return null;
  }

  // Donut chart calculation
  const radius = 45;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <Card sx={{ mb: 2 }}>
      <CardContent>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
          {/* Donut Chart */}
          <Box sx={{ position: 'relative', width: 120, height: 120 }}>
            <svg width="120" height="120" style={{ transform: 'rotate(-90deg)' }}>
              {/* Background circle */}
              <circle
                cx="60"
                cy="60"
                r={radius}
                fill="none"
                stroke={theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.1)' : '#e0e0e0'}
                strokeWidth="10"
              />
              {/* Progress circle */}
              <circle
                cx="60"
                cy="60"
                r={radius}
                fill="none"
                stroke={theme.palette.primary.main}
                strokeWidth="10"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
              />
            </svg>
            {/* Center text */}
            <Box
              sx={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                textAlign: 'center'
              }}
            >
              <Typography variant="h5" sx={{ fontWeight: 700, color: theme.palette.primary.main }}>
                {completedSteps}/{totalSteps}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Complete
              </Typography>
            </Box>
          </Box>

          {/* Title */}
          <Box sx={{ flex: 1 }}>
            <Typography variant="h6" sx={{ fontWeight: 600, mb: 0.5 }}>
              🚀 Getting Started
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Complete these steps to get the most out of HireHub
            </Typography>
          </Box>
        </Box>

        {/* Metric Boxes */}
        <Grid container spacing={1.5}>
          {steps.map((step) => (
            <Grid item xs={12} sm={6} md={2.4} key={step.id}>
              <Paper
                onClick={step.action && !step.completed ? step.action : null}
                sx={{
                  p: 1.5,
                  textAlign: 'center',
                  cursor: step.action && !step.completed ? 'pointer' : 'default',
                  border: '1px solid',
                  borderColor: step.completed 
                    ? theme.palette.success.main 
                    : theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.2)' : '#000',
                  bgcolor: step.completed 
                    ? theme.palette.mode === 'dark' ? 'rgba(46, 125, 50, 0.15)' : '#e8f5e9'
                    : 'background.paper',
                  transition: 'all 0.2s',
                  '&:hover': step.action && !step.completed ? {
                    borderColor: theme.palette.primary.main,
                    transform: 'translateY(-2px)',
                    boxShadow: 1
                  } : {}
                }}
              >
                <Box sx={{ position: 'relative', display: 'inline-block' }}>
                  {React.cloneElement(step.icon, {
                    sx: { 
                      color: step.completed ? 'success.main' : 'text.secondary',
                      fontSize: 32
                    }
                  })}
                  {step.completed && (
                    <CheckCircle
                      sx={{
                        position: 'absolute',
                        bottom: -4,
                        right: -4,
                        fontSize: 18,
                        color: 'success.main',
                        bgcolor: 'background.paper',
                        borderRadius: '50%'
                      }}
                    />
                  )}
                </Box>
                <Typography 
                  variant="caption" 
                  sx={{ 
                    display: 'block', 
                    mt: 1,
                    fontWeight: 500,
                    color: step.completed ? 'success.main' : 'text.primary'
                  }}
                >
                  {step.label}
                </Typography>
                {step.id === 'profile' && !step.completed && step.current > 0 && (
                  <Typography variant="caption" color="primary" sx={{ display: 'block', fontSize: '0.65rem' }}>
                    {step.current}%
                  </Typography>
                )}
              </Paper>
            </Grid>
          ))}
        </Grid>
      </CardContent>
    </Card>
  );
};

export default GettingStartedCard;
