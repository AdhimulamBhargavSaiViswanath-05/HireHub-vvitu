import { Box, Typography, Paper, Stepper, Step, StepLabel, StepContent, Chip, Grid } from '@mui/material';
import Assessment from '@mui/icons-material/Assessment';
import Code from '@mui/icons-material/Code';
import Mic from '@mui/icons-material/Mic';
import Handshake from '@mui/icons-material/Handshake';
import CheckCircle from '@mui/icons-material/CheckCircle';
import { formatDate } from '../../../utils/dateFormatter';

const ProcessTab = ({ drive }) => {
  // Default selection process if not specified
  const defaultProcess = [
    { round: 'Online Test', description: 'Aptitude, Technical, Coding', duration: '90 min' },
    { round: 'Technical Interview', description: 'Technical discussion', duration: '45-60 min' },
    { round: 'HR Interview', description: 'Behavioral assessment', duration: '30 min' },
    { round: 'Offer Discussion', description: 'Final offer', duration: '15-20 min' }
  ];

  const process = drive.selectionProcess || defaultProcess;
  const getStepIcon = (index) => {
    const icons = [<Code fontSize="small" />, <Assessment fontSize="small" />, <Mic fontSize="small" />, <Handshake fontSize="small" />];
    return icons[index] || <CheckCircle fontSize="small" />;
  };

  return (
    <Box>
      <Typography variant="subtitle2" sx={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 0.5, mb: 1 }}>
        <Assessment fontSize="small" /> Selection Process ({process.length} rounds)
      </Typography>

      <Grid container spacing={1}>
        {process.map((step, index) => {
          const stepInfo = typeof step === 'string' ? { round: step, description: '', duration: '' } : step;
          return (
            <Grid item xs={12} sm={6} key={index}>
              <Box sx={{ p: 1, bgcolor: 'background.paper', borderRadius: 1, border: 1, borderColor: 'divider', borderLeft: 3, borderLeftColor: 'primary.main' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.5 }}>
                  <Box sx={{ width: 24, height: 24, borderRadius: '50%', bgcolor: 'primary.main', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {getStepIcon(index)}
                  </Box>
                  <Typography variant="caption" sx={{ fontWeight: 600 }}>Round {index + 1}: {stepInfo.round}</Typography>
                </Box>
                {stepInfo.description && (
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>{stepInfo.description}</Typography>
                )}
                {stepInfo.duration && (
                  <Chip label={`⏱️ ${stepInfo.duration}`} size="small" variant="outlined" sx={{ height: 18, fontSize: '0.65rem' }} />
                )}
              </Box>
            </Grid>
          );
        })}
      </Grid>
    </Box>
  );
};

export default ProcessTab;
