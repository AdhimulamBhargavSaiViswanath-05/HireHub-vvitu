import {
  Stepper,
  Step,
  StepLabel,
  StepContent,
  Typography,
  Box,
  Paper
} from '@mui/material';
import CheckCircle from '@mui/icons-material/CheckCircle';
import RadioButtonUnchecked from '@mui/icons-material/RadioButtonUnchecked';
import Cancel from '@mui/icons-material/Cancel';
import { formatDateTime } from '../../utils/dateFormatter';

const StatusTimeline = ({ timeline }) => {
  // Find the active step
  const activeStep = timeline.findIndex(step => step.status === 'current');
  const currentIndex = activeStep >= 0 ? activeStep : timeline.length;

  const getStepIcon = (step, index) => {
    if (step.status === 'rejected') {
      return <Cancel color="error" />;
    } else if (step.status === 'completed') {
      return <CheckCircle color="success" />;
    } else if (step.status === 'current') {
      return <RadioButtonUnchecked color="primary" />;
    } else {
      return <RadioButtonUnchecked color="disabled" />;
    }
  };

  return (
    <Paper sx={{ p: 3 }}>
      <Typography variant="h6" gutterBottom>
        Application Timeline
      </Typography>

      <Stepper activeStep={currentIndex} orientation="vertical">
        {timeline.map((step, index) => (
          <Step key={index} completed={step.status === 'completed'}>
            <StepLabel
              StepIconComponent={() => (
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  {getStepIcon(step, index)}
                </Box>
              )}
            >
              <Typography
                variant="subtitle1"
                sx={{
                  fontWeight: step.status === 'current' ? 700 : 400,
                  color: step.status === 'rejected' ? 'error.main' : 'text.primary'
                }}
              >
                {step.title}
              </Typography>
              {step.date && (
                <Typography variant="caption" color="text.secondary">
                  {formatDateTime(step.date)}
                </Typography>
              )}
            </StepLabel>
            <StepContent>
              {step.description && (
                <Typography variant="body2" color="text.secondary">
                  {step.description}
                </Typography>
              )}
              {step.venue && (
                <Typography variant="body2" sx={{ mt: 1 }}>
                  <strong>Venue:</strong> {step.venue}
                </Typography>
              )}
              {step.time && (
                <Typography variant="body2">
                  <strong>Time:</strong> {step.time}
                </Typography>
              )}
            </StepContent>
          </Step>
        ))}
      </Stepper>
    </Paper>
  );
};

export default StatusTimeline;
