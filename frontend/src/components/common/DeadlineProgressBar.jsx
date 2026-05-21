import { Box, LinearProgress, Typography, Tooltip } from '@mui/material';
import ClockIcon from '@mui/icons-material/AccessTime';

const DeadlineProgressBar = ({ deadline, compact = false }) => {
  const now = new Date();
  const deadlineDate = new Date(deadline);
  const totalTime = 30 * 24 * 60 * 60 * 1000; // 30 days in milliseconds
  const timeLeft = deadlineDate - now;
  const progress = Math.max(0, Math.min(100, ((totalTime - timeLeft) / totalTime) * 100));
  
  // Calculate days/hours left
  const daysLeft = Math.floor(timeLeft / (1000 * 60 * 60 * 24));
  const hoursLeft = Math.floor((timeLeft % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  
  // Determine color based on time left
  let color = 'success';
  if (daysLeft < 1) color = 'error';
  else if (daysLeft < 3) color = 'warning';
  else if (daysLeft < 7) color = 'info';
  
  const timeLeftText = daysLeft > 0 
    ? `${daysLeft}d ${hoursLeft}h left`
    : hoursLeft > 0 
    ? `${hoursLeft}h left`
    : 'Expired';

  if (compact) {
    return (
      <Tooltip title={`Deadline: ${deadlineDate.toLocaleDateString()}`} arrow>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <ClockIcon sx={{ fontSize: '0.875rem', color: `${color}.main` }} />
          <Typography variant="caption" sx={{ fontWeight: 500, color: `${color}.main` }}>
            {timeLeftText}
          </Typography>
        </Box>
      </Tooltip>
    );
  }

  return (
    <Box sx={{ width: '100%' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
        <Typography variant="caption" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <ClockIcon sx={{ fontSize: '0.875rem' }} />
          Time Left
        </Typography>
        <Typography 
          variant="caption" 
          sx={{ fontWeight: 600, color: `${color}.main` }}
        >
          {timeLeftText}
        </Typography>
      </Box>
      <Tooltip title={`Deadline: ${deadlineDate.toLocaleString()}`} arrow>
        <LinearProgress 
          variant="determinate" 
          value={progress} 
          color={color}
          sx={{ 
            height: 6, 
            borderRadius: 3,
            bgcolor: `${color}.lighter`,
            '& .MuiLinearProgress-bar': {
              borderRadius: 3
            }
          }}
        />
      </Tooltip>
    </Box>
  );
};

export default DeadlineProgressBar;
