import { useState, useEffect, useCallback } from 'react';
import { 
  Popover, 
  Box, 
  Typography, 
  Button, 
  IconButton,
  Paper,
  LinearProgress
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import ArrowForward from '@mui/icons-material/ArrowForward';
import ArrowBack from '@mui/icons-material/ArrowBack';
import { useUIPreferences } from '../../context/UIPreferencesContext';

const OnboardingTooltip = ({ steps, autoStart = true }) => {
  const { onboardingCompleted, setOnboardingCompleted } = useUIPreferences();
  const [currentStep, setCurrentStep] = useState(0);
  const [anchorEl, setAnchorEl] = useState(null);
  const [isActive, setIsActive] = useState(false);

  const showStep = useCallback((stepIndex) => {
    if (steps && steps[stepIndex]) {
      const element = document.querySelector(steps[stepIndex].target);
      if (element) {
        setAnchorEl(element);
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }, [steps]);

  const startOnboarding = useCallback(() => {
    setCurrentStep(0);
    setIsActive(true);
    showStep(0);
  }, [showStep]);

  useEffect(() => {
    if (!onboardingCompleted && autoStart && steps && steps.length > 0) {
      // Start onboarding after a short delay
      const timer = setTimeout(() => {
        startOnboarding();
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [onboardingCompleted, autoStart, steps, startOnboarding]);

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      const nextStep = currentStep + 1;
      setCurrentStep(nextStep);
      showStep(nextStep);
    } else {
      handleComplete();
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      const prevStep = currentStep - 1;
      setCurrentStep(prevStep);
      showStep(prevStep);
    }
  };

  const handleSkip = () => {
    setIsActive(false);
    setAnchorEl(null);
    setOnboardingCompleted(true);
  };

  const handleComplete = () => {
    setIsActive(false);
    setAnchorEl(null);
    setOnboardingCompleted(true);
  };

  if (!isActive || !steps || steps.length === 0) return null;

  const currentStepData = steps[currentStep];
  const progress = ((currentStep + 1) / steps.length) * 100;

  return (
    <Popover
      open={Boolean(anchorEl)}
      anchorEl={anchorEl}
      onClose={handleSkip}
      anchorOrigin={{
        vertical: 'bottom',
        horizontal: 'center',
      }}
      transformOrigin={{
        vertical: 'top',
        horizontal: 'center',
      }}
      slotProps={{
        paper: {
          sx: { 
            maxWidth: 350, 
            boxShadow: 6,
            border: 2,
            borderColor: 'primary.main'
          }
        }
      }}
    >
      <Paper sx={{ p: 2 }}>
        {/* Header */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
          <Typography variant="caption" color="primary" sx={{ fontWeight: 600 }}>
            Step {currentStep + 1} of {steps.length}
          </Typography>
          <IconButton size="small" onClick={handleSkip} aria-label="Close onboarding">
            <CloseIcon fontSize="small" />
          </IconButton>
        </Box>

        {/* Progress bar */}
        <LinearProgress 
          variant="determinate" 
          value={progress} 
          sx={{ mb: 2, height: 6, borderRadius: 3 }} 
        />

        {/* Content */}
        <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
          {currentStepData.title}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          {currentStepData.description}
        </Typography>

        {/* Actions */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
          <Button
            size="small"
            onClick={handleSkip}
            variant="text"
          >
            Skip Tour
          </Button>
          <Box sx={{ display: 'flex', gap: 1 }}>
            {currentStep > 0 && (
              <Button
                size="small"
                onClick={handleBack}
                startIcon={<ArrowBack />}
                variant="outlined"
              >
                Back
              </Button>
            )}
            <Button
              size="small"
              onClick={handleNext}
              endIcon={currentStep < steps.length - 1 ? <ArrowForward /> : null}
              variant="contained"
            >
              {currentStep < steps.length - 1 ? 'Next' : 'Finish'}
            </Button>
          </Box>
        </Box>
      </Paper>
    </Popover>
  );
};

export default OnboardingTooltip;
