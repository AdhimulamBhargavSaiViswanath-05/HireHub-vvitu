import { Box, Paper, Typography, LinearProgress, Chip, Stack, Alert, Button, Collapse } from '@mui/material';
import CheckCircle from '@mui/icons-material/CheckCircle';
import Warning from '@mui/icons-material/Warning';
import Info from '@mui/icons-material/Info';
import { useState } from 'react';

const ProfileCompletion = ({ completion }) => {
  const [showDetails, setShowDetails] = useState(false);

  if (!completion) return null;

  const { completionPercentage, missingFields, categories, fieldsCount } = completion;

  // Determine color and status
  const getColor = () => {
    if (completionPercentage >= 80) return 'success';
    if (completionPercentage >= 50) return 'warning';
    return 'error';
  };

  const getIcon = () => {
    if (completionPercentage >= 80) return <CheckCircle color="success" />;
    if (completionPercentage >= 50) return <Warning color="warning" />;
    return <Info color="error" />;
  };

  const getMessage = () => {
    if (completionPercentage >= 80) return 'Your profile is well-completed!';
    if (completionPercentage >= 50) return 'Your profile needs some improvements';
    return 'Complete your profile to increase placement chances';
  };

  return (
    <Paper sx={{ p: 2 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          {getIcon()}
          <Typography variant="h6" sx={{ fontWeight: 600, fontSize: '1.1rem' }}>
            Profile Completion
          </Typography>
        </Box>
        <Chip 
          label={`${Math.round(completionPercentage)}%`} 
          color={getColor()} 
          sx={{ fontWeight: 700, fontSize: 14 }}
        />
      </Box>

      <LinearProgress 
        variant="determinate" 
        value={completionPercentage} 
        color={getColor()}
        sx={{ height: 8, borderRadius: 1, mb: 2 }}
      />

      <Typography variant="body2" color="text.secondary" gutterBottom sx={{ fontSize: '0.875rem' }}>
        {getMessage()} ({fieldsCount.filled}/{fieldsCount.total} fields completed)
      </Typography>

      {missingFields && missingFields.length > 0 && (
        <>
          <Button 
            size="small" 
            onClick={() => setShowDetails(!showDetails)}
            sx={{ mt: 1 }}
          >
            {showDetails ? 'Hide' : 'Show'} Details
          </Button>

          <Collapse in={showDetails}>
            <Box sx={{ mt: 2 }}>
              {/* Category Breakdown */}
              <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
                Category Breakdown:
              </Typography>
              
              <Stack spacing={1} sx={{ mb: 2 }}>
                {Object.entries(categories).map(([key, category]) => (
                  <Box key={key} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Typography variant="body2" sx={{ textTransform: 'capitalize' }}>
                      {key === 'skillsProjects' ? 'Skills & Projects' : key}
                    </Typography>
                    <Chip 
                      label={category.completed ? '✓ Complete' : '✗ Incomplete'}
                      size="small"
                      color={category.completed ? 'success' : 'default'}
                      variant={category.completed ? 'filled' : 'outlined'}
                    />
                  </Box>
                ))}
              </Stack>

              {/* Missing Fields */}
              {missingFields.length > 0 && (
                <Alert severity="info" sx={{ mt: 2 }}>
                  <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.5 }}>
                    Missing Fields ({missingFields.length}):
                  </Typography>
                  <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
                    {missingFields.map((field) => (
                      <Chip 
                        key={field} 
                        label={field} 
                        size="small" 
                        variant="outlined"
                        sx={{ textTransform: 'capitalize' }}
                      />
                    ))}
                  </Stack>
                </Alert>
              )}
            </Box>
          </Collapse>
        </>
      )}
    </Paper>
  );
};

export default ProfileCompletion;
