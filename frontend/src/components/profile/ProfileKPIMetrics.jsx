import { Box, Paper, Typography, Grid, Stack, Chip, Tooltip, useTheme } from '@mui/material';
import CheckCircle from '@mui/icons-material/CheckCircle';
import VerifiedUser from '@mui/icons-material/VerifiedUser';
import Code from '@mui/icons-material/Code';
import Laptop from '@mui/icons-material/Laptop';
import Work from '@mui/icons-material/Work';
import School from '@mui/icons-material/School';
import EmojiEvents from '@mui/icons-material/EmojiEvents';
import Public from '@mui/icons-material/Public';
import Warning from '@mui/icons-material/Warning';

const ProfileKPIMetrics = ({ strength }) => {
  const theme = useTheme();
  const isDarkMode = theme.palette.mode === 'dark';
  
  if (!strength) return null;

  const { breakdown } = strength;

  const metrics = [
    { 
      key: 'profileCompletion', 
      label: 'Profile', 
      icon: <VerifiedUser sx={{ fontSize: 28 }} />, 
      max: 30,
      color: '#1976d2' // blue
    },
    { 
      key: 'skills', 
      label: 'Skills', 
      icon: <Code sx={{ fontSize: 28 }} />, 
      max: 15,
      color: '#9c27b0' // purple
    },
    { 
      key: 'projects', 
      label: 'Projects', 
      icon: <Laptop sx={{ fontSize: 28 }} />, 
      max: 25,
      color: '#2e7d32' // green
    },
    { 
      key: 'experience', 
      label: 'Experience', 
      icon: <Work sx={{ fontSize: 28 }} />, 
      max: 15,
      color: '#ed6c02' // orange
    },
    { 
      key: 'education', 
      label: 'Education', 
      icon: <School sx={{ fontSize: 28 }} />, 
      max: 10,
      color: '#0288d1' // light blue
    },
    { 
      key: 'certifications', 
      label: 'Certifications', 
      icon: <EmojiEvents sx={{ fontSize: 28 }} />, 
      max: 10,
      color: '#f57c00' // amber
    },
    { 
      key: 'socialPresence', 
      label: 'Social', 
      icon: <Public sx={{ fontSize: 28 }} />, 
      max: 5,
      color: '#00897b' // teal
    },
  ];

  return (
    <Box sx={{ mb: 3 }}>
      <Grid container spacing={2}>
        {metrics.map((metric) => {
          const score = breakdown[metric.key] || 0;
          const percentage = (score / metric.max) * 100;
          
          // Determine status color - theme aware
          let statusColor = 'error';
          let bgColor, borderColor;
          
          if (percentage === 100) {
            statusColor = 'success';
            bgColor = isDarkMode ? 'rgba(46, 125, 50, 0.15)' : '#e8f5e9';
            borderColor = isDarkMode ? '#66bb6a' : '#66bb6a';
          } else if (percentage >= 70) {
            statusColor = 'warning';
            bgColor = isDarkMode ? 'rgba(237, 108, 2, 0.15)' : '#fff3e0';
            borderColor = isDarkMode ? '#ffa726' : '#ffa726';
          } else {
            bgColor = isDarkMode ? 'rgba(211, 47, 47, 0.15)' : '#ffebee';
            borderColor = isDarkMode ? '#ef5350' : '#ef5350';
          }

          const isComplete = percentage === 100;

          return (
            <Grid size={{ xs: 12, sm: 6, md: 3, lg: 1.71 }} key={metric.key}>
              <Tooltip 
                title={`Score: ${score.toFixed(1)} out of ${metric.max} points`}
                arrow
                placement="top"
              >
                <Paper
                  sx={{
                    p: 2,
                    textAlign: 'center',
                    bgcolor: bgColor,
                    border: 2,
                    borderColor: borderColor,
                    transition: 'all 0.3s',
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    cursor: 'pointer',
                    '&:hover': {
                      transform: 'translateY(-4px)',
                      boxShadow: 4
                    }
                  }}
                >
                  <Box>
                    <Box
                      sx={{
                        color: metric.color,
                        mb: 1,
                        display: 'flex',
                        justifyContent: 'center'
                      }}
                    >
                      {metric.icon}
                    </Box>
                    
                    <Typography
                      variant="caption"
                      sx={{
                        fontWeight: 700,
                        display: 'block',
                        mb: 1.5,
                        fontSize: '0.75rem',
                        color: 'text.primary'
                      }}
                    >
                      {metric.label}
                    </Typography>

                    <Typography
                      variant="h4"
                      sx={{
                        fontWeight: 700,
                        color: borderColor,
                        mb: 0.5
                      }}
                    >
                      {Math.round(percentage)}%
                    </Typography>
                  </Box>

                  <Box sx={{ mt: 1.5 }}>
                    {isComplete ? (
                      <Chip
                        icon={<CheckCircle sx={{ fontSize: 16 }} />}
                        label="Complete"
                        size="small"
                        color="success"
                        sx={{
                          height: 22,
                          fontSize: '0.7rem',
                          fontWeight: 700
                        }}
                      />
                    ) : (
                      <Chip
                        icon={<Warning sx={{ fontSize: 16 }} />}
                        label={`${Math.round(100 - percentage)}% left`}
                        size="small"
                        color={statusColor}
                        variant="outlined"
                        sx={{
                          height: 22,
                          fontSize: '0.7rem',
                          fontWeight: 700
                        }}
                      />
                    )}
                  </Box>
                </Paper>
              </Tooltip>
            </Grid>
          );
        })}
      </Grid>

      {/* Overall Score Summary */}
      <Paper sx={{ 
        p: 2, 
        mt: 2, 
        bgcolor: isDarkMode ? 'rgba(25, 118, 210, 0.15)' : 'primary.lighter', 
        border: 2, 
        borderColor: 'primary.main' 
      }}>
        <Stack direction="row" spacing={2} alignItems="center" justifyContent="center" flexWrap="wrap">
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Typography variant="h6" sx={{ fontWeight: 700, color: 'text.primary' }}>
              Overall Profile Strength:
            </Typography>
            <Typography variant="h4" sx={{ fontWeight: 700, color: 'primary.main' }}>
              {Math.round(strength.score)}/{strength.maxScore}
            </Typography>
            <Chip 
              label={strength.level} 
              color={strength.color} 
              sx={{ fontWeight: 700, fontSize: '0.875rem', height: 28 }}
            />
          </Box>
          <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
            {strength.score === strength.maxScore 
              ? "🎉 Outstanding! Your profile is fully optimized!" 
              : `Keep going! You're ${Math.round((strength.score / strength.maxScore) * 100)}% there!`}
          </Typography>
        </Stack>
      </Paper>
    </Box>
  );
};

export default ProfileKPIMetrics;
