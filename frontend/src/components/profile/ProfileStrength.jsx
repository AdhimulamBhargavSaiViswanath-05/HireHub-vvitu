import { Box, Paper, Typography, LinearProgress, Chip, Stack, Tooltip } from '@mui/material';
import TrendingUp from '@mui/icons-material/TrendingUp';
import School from '@mui/icons-material/School';
import Work from '@mui/icons-material/Work';
import EmojiEvents from '@mui/icons-material/EmojiEvents';
import VerifiedUser from '@mui/icons-material/VerifiedUser';
import Code from '@mui/icons-material/Code';

const ProfileStrength = ({ strength }) => {
  if (!strength) return null;

  const { score, maxScore, level, color, breakdown } = strength;

  const percentage = (score / maxScore) * 100;

  const breakdownItems = [
    { key: 'profileCompletion', label: 'Profile Completion', icon: <VerifiedUser />, max: 30 },
    { key: 'skills', label: 'Skills', icon: <Code />, max: 15 },
    { key: 'projects', label: 'Projects', icon: <School />, max: 25 },
    { key: 'experience', label: 'Experience', icon: <Work />, max: 15 },
    { key: 'education', label: 'Education', icon: <School />, max: 10 },
    { key: 'certifications', label: 'Certifications', icon: <EmojiEvents />, max: 10 },
    { key: 'socialPresence', label: 'Social Presence', icon: <TrendingUp />, max: 5 },
  ];

  return (
    <Paper sx={{ p: 2 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <TrendingUp color={color} />
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            Profile Strength
          </Typography>
        </Box>
        <Chip 
          label={level} 
          color={color} 
          sx={{ fontWeight: 700 }}
        />
      </Box>

      {/* Score Display */}
      <Box sx={{ textAlign: 'center', mb: 2 }}>
        <Typography variant="h2" sx={{ fontWeight: 700, color: `${color}.main` }}>
          {Math.round(score)}
          <Typography variant="h4" component="span" color="text.secondary">
            /{maxScore}
          </Typography>
        </Typography>
        <LinearProgress 
          variant="determinate" 
          value={percentage} 
          color={color}
          sx={{ height: 12, borderRadius: 1, mt: 2 }}
        />
      </Box>

      {/* Breakdown */}
      <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1.5 }}>
        Score Breakdown:
      </Typography>

      <Stack spacing={1}>
        {breakdownItems.map((item) => {
          const itemScore = breakdown[item.key] || 0;
          const itemPercentage = (itemScore / item.max) * 100;
          
          return (
            <Tooltip 
              key={item.key} 
              title={`${itemScore.toFixed(1)} / ${item.max} points`}
              arrow
            >
              <Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    {item.icon}
                    <Typography variant="body2">
                      {item.label}
                    </Typography>
                  </Box>
                  <Typography variant="body2" color="text.secondary">
                    {itemScore.toFixed(1)}/{item.max}
                  </Typography>
                </Box>
                <LinearProgress 
                  variant="determinate" 
                  value={itemPercentage} 
                  sx={{ height: 6, borderRadius: 1 }}
                  color={itemPercentage >= 80 ? 'success' : itemPercentage >= 50 ? 'warning' : 'error'}
                />
              </Box>
            </Tooltip>
          );
        })}
      </Stack>
    </Paper>
  );
};

export default ProfileStrength;
