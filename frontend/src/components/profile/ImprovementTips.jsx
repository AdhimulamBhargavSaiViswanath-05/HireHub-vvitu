import { Box, Paper, Typography, Stack, Grid } from '@mui/material';
import Lightbulb from '@mui/icons-material/Lightbulb';

const ImprovementTips = ({ strength }) => {
  if (!strength || !strength.improvementTips || strength.improvementTips.length === 0) {
    return null;
  }

  const { improvementTips } = strength;

  return (
    <Paper sx={{ p: 2 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
        <Lightbulb color="warning" sx={{ fontSize: '1.25rem' }} />
        <Typography variant="h6" sx={{ fontWeight: 600, fontSize: '1.1rem' }}>
          💡 Improvement Tips
        </Typography>
      </Box>

      <Grid container spacing={2}>
        {improvementTips.map((tip, index) => (
          <Grid size={{ xs: 12, sm: 6, md: improvementTips.length <= 3 ? 4 : 3 }} key={index}>
            <Box 
              sx={{ 
                display: 'flex', 
                gap: 1,
                p: 1.5,
                bgcolor: 'action.hover',
                borderRadius: 1,
                borderLeft: 3,
                borderColor: 'warning.main',
                height: '100%'
              }}
            >
              <Typography variant="body2" color="warning.main" sx={{ fontWeight: 700, minWidth: 20, fontSize: '0.875rem' }}>
                {index + 1}.
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.875rem' }}>
                {tip}
              </Typography>
            </Box>
          </Grid>
        ))}
      </Grid>
    </Paper>
  );
};

export default ImprovementTips;
