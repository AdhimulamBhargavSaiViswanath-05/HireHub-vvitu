import { useState } from 'react';
import { Box, Typography, Alert, Chip, Stack, Divider, Button, Grid } from '@mui/material';
import CheckCircle from '@mui/icons-material/CheckCircle';
import Cancel from '@mui/icons-material/Cancel';
import School from '@mui/icons-material/School';
import TrendingUp from '@mui/icons-material/TrendingUp';
import Person from '@mui/icons-material/Person';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { studentService } from '../../../services/studentService';
import { driveService } from '../../../services/driveService';
import { checkEligibility } from '../../../utils/eligibilityChecker';
import ApplyModal from '../ApplyModal';

const EligibilityTab = ({ drive }) => {
  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const queryClient = useQueryClient();
  
  // Fetch student profile
  const { data: profile } = useQuery({
    queryKey: ['student-profile'],
    queryFn: studentService.getProfile,
  });

  const student = {
    branch: profile?.branch,
    cgpa: profile?.cgpa,
    backlogs: profile?.backlogs,
    year: profile?.year
  };

  const eligibility = checkEligibility(student, drive.eligibilityCriteria);
  const criteria = drive.eligibilityCriteria || {};

  // Apply mutation
  const applyMutation = useMutation({
    mutationFn: (data) => driveService.applyToDrive(drive.id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['drives']);
      queryClient.invalidateQueries(['myApplications']);
      queryClient.invalidateQueries(['eligible-students', drive.id]);
      setApplyModalOpen(false);
    }
  });

  const handleApply = () => {
    setApplyModalOpen(true);
  };

  const handleConfirmApply = (applicationData) => {
    applyMutation.mutate(applicationData);
  };

  return (
    <Box>
      {/* Compact Eligibility Status */}
      <Alert 
        severity={eligibility.isEligible ? 'success' : 'error'} 
        icon={eligibility.isEligible ? <CheckCircle /> : <Cancel />}
        sx={{ mb: 2, py: 0.5 }}
      >
        <Typography variant="body2" sx={{ fontWeight: 600 }}>
          {eligibility.isEligible ? '✓ You are ELIGIBLE' : '✗ NOT ELIGIBLE'}
        </Typography>
      </Alert>

      {/* Compact Grid Layout for Criteria */}
      <Grid container spacing={1.5}>
        {/* Branch Requirements */}
        {criteria.branches && criteria.branches.length > 0 && (
          <Grid item xs={12} md={6}>
            <Typography variant="subtitle2" sx={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.5 }}>
              <School fontSize="small" /> Branches
            </Typography>
            <Box sx={{ p: 1, bgcolor: 'background.paper', borderRadius: 1, border: 1, borderColor: 'divider' }}>
              <Typography variant="caption" color="text.secondary">
                Required: {criteria.branches.join(', ')}
              </Typography>
              {profile?.branch && (
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                  Yours: <Chip 
                    label={profile.branch}
                    size="small" 
                    color={criteria.branches.includes(profile.branch) ? 'success' : 'error'}
                    icon={criteria.branches.includes(profile.branch) ? <CheckCircle fontSize="small" /> : <Cancel fontSize="small" />}
                    sx={{ height: 18, fontSize: '0.65rem', '& .MuiChip-label': { px: 0.5 } }}
                  />
                </Typography>
              )}
            </Box>
          </Grid>
        )}

        {/* CGPA Requirement */}
        {criteria.minCGPA !== undefined && (
          <Grid item xs={6} md={3}>
            <Typography variant="subtitle2" sx={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.5 }}>
              <TrendingUp fontSize="small" /> CGPA
            </Typography>
            <Box sx={{ p: 1, bgcolor: 'background.paper', borderRadius: 1, border: 1, borderColor: 'divider' }}>
              <Typography variant="caption" color="text.secondary">Required: ≥ {criteria.minCGPA}</Typography>
              {profile?.cgpa !== undefined && (
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                  Yours: <Chip 
                    label={profile.cgpa}
                    size="small" 
                    color={profile.cgpa >= criteria.minCGPA ? 'success' : 'error'}
                    icon={profile.cgpa >= criteria.minCGPA ? <CheckCircle fontSize="small" /> : <Cancel fontSize="small" />}
                    sx={{ height: 18, fontSize: '0.65rem', '& .MuiChip-label': { px: 0.5 } }}
                  />
                </Typography>
              )}
            </Box>
          </Grid>
        )}

        {/* Backlog Requirement */}
        {criteria.maxBacklogs !== undefined && (
          <Grid item xs={6} md={3}>
            <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 0.5 }}>Backlogs</Typography>
            <Box sx={{ p: 1, bgcolor: 'background.paper', borderRadius: 1, border: 1, borderColor: 'divider' }}>
              <Typography variant="caption" color="text.secondary">Max: {criteria.maxBacklogs}</Typography>
              {profile?.backlogs !== undefined && (
                <Box sx={{ mt: 0.5 }}>
                  <Chip 
                    label={`Yours: ${profile.backlogs}`}
                    size="small" 
                    color={profile.backlogs <= criteria.maxBacklogs ? 'success' : 'error'}
                    icon={profile.backlogs <= criteria.maxBacklogs ? <CheckCircle fontSize="small" /> : <Cancel fontSize="small" />}
                  />
                </Box>
              )}
            </Box>
          </Grid>
        )}

        {/* Year Requirement */}
        {criteria.year && (
          <Grid item xs={6} md={3}>
            <Typography variant="subtitle2" sx={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.5 }}>
              <Person fontSize="small" /> Year
            </Typography>
            <Box sx={{ p: 1, bgcolor: 'background.paper', borderRadius: 1, border: 1, borderColor: 'divider' }}>
              <Typography variant="caption" color="text.secondary">Required: {criteria.year}</Typography>
              {profile?.year && (
                <Box sx={{ mt: 0.5 }}>
                  <Chip 
                    label={`Yours: ${profile.year}`}
                    size="small" 
                    color={profile.year === criteria.year ? 'success' : 'error'}
                    icon={profile.year === criteria.year ? <CheckCircle fontSize="small" /> : <Cancel fontSize="small" />}
                  />
                </Box>
              )}
            </Box>
          </Grid>
        )}
      </Grid>

      {/* Compact Ineligibility Reasons */}
      {!eligibility.isEligible && eligibility.reasons && eligibility.reasons.length > 0 && (
        <Alert severity="warning" sx={{ mt: 2, py: 0.5 }}>
          <Typography variant="caption" sx={{ fontWeight: 600 }}>Reasons:</Typography>
          {eligibility.reasons.map((reason, index) => (
            <Typography key={index} variant="caption" sx={{ display: 'block', ml: 1 }}>• {reason}</Typography>
          ))}
        </Alert>
      )}

      {/* Apply Modal */}
      <ApplyModal
        open={applyModalOpen}
        onClose={() => setApplyModalOpen(false)}
        drive={drive}
        onApply={handleConfirmApply}
        isLoading={applyMutation.isPending}
      />
    </Box>
  );
};

export default EligibilityTab;
