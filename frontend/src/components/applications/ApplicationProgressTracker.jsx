import { 
  Box, 
  Stepper, 
  Step, 
  StepLabel, 
  StepConnector,
  Typography,
  Paper,
  Chip
} from '@mui/material';
import AppliedIcon from '@mui/icons-material/Assignment';
import ReviewIcon from '@mui/icons-material/Visibility';
import ShortlistIcon from '@mui/icons-material/StarHalf';
import InterviewIcon from '@mui/icons-material/Event';
import ResultIcon from '@mui/icons-material/EmojiEvents';
import CheckIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import PendingIcon from '@mui/icons-material/HourglassEmpty';
import { styled } from '@mui/material/styles';

const ColorlibConnector = styled(StepConnector)(({ theme }) => ({
  alternativeLabel: {
    top: 22,
  },
  active: {
    '& .MuiStepConnector-line': {
      backgroundImage: 'linear-gradient(95deg, #667eea 0%, #764ba2 50%, #f093fb 100%)',
    },
  },
  completed: {
    '& .MuiStepConnector-line': {
      backgroundImage: 'linear-gradient(95deg, #4caf50 0%, #81c784 100%)',
    },
  },
  line: {
    height: 3,
    border: 0,
    backgroundColor: theme.palette.mode === 'dark' ? theme.palette.grey[800] : '#eaeaf0',
    borderRadius: 1,
  },
}));

const ColorlibStepIconRoot = styled('div')(({ theme, ownerState }) => ({
  backgroundColor: theme.palette.mode === 'dark' ? theme.palette.grey[700] : '#ccc',
  zIndex: 1,
  color: '#fff',
  width: 50,
  height: 50,
  display: 'flex',
  borderRadius: '50%',
  justifyContent: 'center',
  alignItems: 'center',
  ...(ownerState.active && {
    backgroundImage: 'linear-gradient(136deg, #667eea 0%, #764ba2 50%, #f093fb 100%)',
    boxShadow: '0 4px 10px 0 rgba(0,0,0,.25)',
  }),
  ...(ownerState.completed && {
    backgroundImage: 'linear-gradient(136deg, #4caf50 0%, #81c784 100%)',
  }),
  ...(ownerState.error && {
    backgroundImage: 'linear-gradient(136deg, #f44336 0%, #e57373 100%)',
  }),
}));

function ColorlibStepIcon(props) {
  const { active, completed, className, icon, error } = props;

  const icons = {
    1: <AppliedIcon />,
    2: <ReviewIcon />,
    3: <ShortlistIcon />,
    4: <InterviewIcon />,
    5: error ? <CancelIcon /> : <ResultIcon />
  };

  return (
    <ColorlibStepIconRoot ownerState={{ completed, active, error }} className={className}>
      {completed ? <CheckIcon /> : icons[String(icon)]}
    </ColorlibStepIconRoot>
  );
}

const ApplicationProgressTracker = ({ status, rejectedAt = null }) => {
  const steps = [
    { label: 'Applied', value: 'applied' },
    { label: 'Under Review', value: 'review' },
    { label: 'Shortlisted', value: 'shortlisted' },
    { label: 'Interview', value: 'interview' },
    { label: 'Result', value: 'result' }
  ];

  // Map status to step index
  const statusMap = {
    'applied': 0,
    'pending': 0,
    'under_review': 1,
    'review': 1,
    'shortlisted': 2,
    'interview': 3,
    'interview_scheduled': 3,
    'selected': 4,
    'rejected': rejectedAt || 4,
    'withdrawn': rejectedAt || 0
  };

  const currentStatus = (status || 'applied').toLowerCase();
  const activeStep = statusMap[currentStatus] ?? 0;
  const isRejected = currentStatus === 'rejected' || currentStatus === 'withdrawn';
  const isSelected = currentStatus === 'selected';

  return (
    <Paper sx={{ p: 3, my: 2 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h6" sx={{ fontWeight: 600 }}>
          Application Progress
        </Typography>
        <Chip 
          label={
            isRejected ? '❌ Rejected' : 
            isSelected ? '✅ Selected' : 
            '⏳ In Progress'
          }
          color={
            isRejected ? 'error' : 
            isSelected ? 'success' : 
            'primary'
          }
          sx={{ fontWeight: 600 }}
        />
      </Box>

      <Stepper 
        activeStep={activeStep} 
        alternativeLabel 
        connector={<ColorlibConnector />}
      >
        {steps.map((step, index) => {
          const isStepCompleted = index < activeStep || (index === activeStep && isSelected);
          const isStepError = isRejected && index === activeStep;

          return (
            <Step key={step.label} completed={isStepCompleted}>
              <StepLabel
                StepIconComponent={ColorlibStepIcon}
                StepIconProps={{ error: isStepError }}
              >
                <Typography variant="caption" sx={{ fontWeight: 500 }}>
                  {step.label}
                </Typography>
              </StepLabel>
            </Step>
          );
        })}
      </Stepper>

      {isRejected && (
        <Box sx={{ mt: 3, p: 2, bgcolor: 'error.lighter', borderRadius: 1, textAlign: 'center' }}>
          <Typography variant="body2" color="error.main" sx={{ fontWeight: 500 }}>
            Unfortunately, your application was not successful at the {steps[activeStep]?.label} stage.
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
            Keep applying! Every application is a learning opportunity.
          </Typography>
        </Box>
      )}

      {isSelected && (
        <Box sx={{ mt: 3, p: 2, bgcolor: 'success.lighter', borderRadius: 1, textAlign: 'center' }}>
          <Typography variant="body2" color="success.main" sx={{ fontWeight: 600, fontSize: '1rem' }}>
            🎉 Congratulations! You've been selected!
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
            Check your email for next steps and offer details.
          </Typography>
        </Box>
      )}
    </Paper>
  );
};

export default ApplicationProgressTracker;
