import { Box, Card, CardContent, Typography, Button, Grid } from '@mui/material';
import AddCircleIcon from '@mui/icons-material/AddCircle';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import CalendarIcon from '@mui/icons-material/Schedule';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';

const QuickActionsWidget = ({ onApplyClick, onTrackClick }) => {
  const quickActions = [
    {
      id: 'apply',
      title: 'Browse Active Drives',
      description: 'Find and apply to placement opportunities',
      icon: AddCircleIcon,
      color: 'primary',
      action: onApplyClick
    },
    {
      id: 'track',
      title: 'My Applications',
      description: 'Track your application status',
      icon: TrendingUpIcon,
      color: 'success',
      action: onTrackClick || (() => window.location.href = '/student/applications')
    }
  ];

  return (
    <Card sx={{ height: '100%' }}>
      <CardContent sx={{ p: 3 }}>
        <Typography variant="h6" gutterBottom sx={{ fontWeight: 700, mb: 1 }}>
          Quick Actions
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Get started with common tasks
        </Typography>

        <Grid container spacing={3}>
          {quickActions.map(action => {
            const IconComponent = action.icon;
            return (
              <Grid size={{ xs: 12, sm: 6 }} key={action.id}>
                <Box
                  onClick={action.action}
                  sx={{
                    p: 3,
                    borderRadius: 2,
                    border: '2px solid',
                    borderColor: `${action.color}.light`,
                    bgcolor: 'background.paper',
                    cursor: 'pointer',
                    transition: 'all 0.3s ease',
                    textAlign: 'center',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 1.5,
                    minHeight: '140px',
                    height: '100%',
                    '&:hover': {
                      borderColor: `${action.color}.main`,
                      bgcolor: `${action.color}.lighter`,
                      transform: 'translateY(-4px)',
                      boxShadow: `0 4px 12px ${action.color}20`
                    }
                  }}
                >
                  <IconComponent
                    sx={{
                      fontSize: 32,
                      color: `${action.color}.main`
                    }}
                  />
                  <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                    {action.title}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.3 }}>
                    {action.description}
                  </Typography>
                </Box>
              </Grid>
            );
          })}
        </Grid>
      </CardContent>
    </Card>
  );
};

export default QuickActionsWidget;
