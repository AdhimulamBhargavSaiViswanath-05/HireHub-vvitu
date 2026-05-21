import { useState } from 'react';
import { Box, Typography, Chip, Stack, Grid, Alert } from '@mui/material';
import CheckCircle from '@mui/icons-material/CheckCircle';
import Cancel from '@mui/icons-material/Cancel';
import School from '@mui/icons-material/School';
import RadioButtonUnchecked from '@mui/icons-material/RadioButtonUnchecked';
import Description from '@mui/icons-material/Description';
import { formatDate } from '../../../utils/dateFormatter';
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import { driveService } from '../../../services/driveService';
import { studentService } from '../../../services/studentService';
import { checkEligibility } from '../../../utils/eligibilityChecker';
import ApplyModal from '../ApplyModal';
import { softInsetStyle } from '../../../theme/designSystem';

const DetailsEligibilityTab = ({ drive }) => {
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

  const handleConfirmApply = (applicationData) => {
    applyMutation.mutate(applicationData);
  };

  // Documents list
  const defaultDocuments = [
    { name: 'Updated Resume (PDF, max 2MB)', mandatory: true },
    { name: '10th Marksheet', mandatory: true },
    { name: '12th Marksheet', mandatory: true },
    { name: 'All Semester Marklists', mandatory: true },
    { name: 'Photo ID Proof', mandatory: true },
    { name: 'NOC from College', mandatory: false }
  ];
  const documents = drive.requiredDocuments || defaultDocuments;

  return (
    <Box>
      {/* 3-Column Grid Layout: Drive Details | Eligibility | Documents */}
      <Grid container spacing={2}>
        {/* COLUMN 1: Drive Details */}
        <Grid size={{ xs: 12, md: 4 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1, color: 'primary.main', fontSize: '0.95rem' }}>Drive Details</Typography>
          
          <Stack spacing={0.75}>
            <Box>
              <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.75rem' }}>Role:</Typography>
              <Typography variant="body2" sx={{ fontWeight: 600, display: 'block', fontSize: '0.85rem' }}>{drive.role}</Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.75rem' }}>CTC:</Typography>
              <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mt: 0.25 }}>
                <Chip label={`₹${drive.ctc}L`} color="primary" size="small" sx={{ height: 20, fontSize: '0.75rem', fontWeight: 600 }} />
                {drive.ctcBreakdown && (
                  <>
                    <Chip label={`Base: ${drive.ctcBreakdown.base}L`} variant="outlined" size="small" sx={{ height: 18, fontSize: '0.6rem' }} />
                    <Chip label={`Bonus: ${drive.ctcBreakdown.bonus}L`} variant="outlined" size="small" sx={{ height: 18, fontSize: '0.6rem' }} />
                  </>
                )}
              </Box>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.75rem' }}>Location:</Typography>
              <Stack direction="row" spacing={0.5} flexWrap="wrap" sx={{ gap: 0.5, mt: 0.25 }}>
                {Array.isArray(drive.location) ? (
                  drive.location.map((loc, index) => (
                    <Chip key={index} label={loc} size="small" sx={{ height: 20, fontSize: '0.75rem' }} />
                  ))
                ) : (
                  <Chip label={drive.location} size="small" sx={{ height: 20, fontSize: '0.75rem' }} />
                )}
              </Stack>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.75rem' }}>Deadline:</Typography>
              <Typography variant="body2" sx={{ fontWeight: 700, display: 'block', color: drive.isExpired ? 'error.main' : 'primary.main', fontSize: '0.85rem' }}>
                {formatDate(drive.deadline)}
              </Typography>
            </Box>
          </Stack>
        </Grid>

        {/* COLUMN 2: Eligibility */}
        <Grid size={{ xs: 12, md: 4 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1, color: 'primary.main', fontSize: '0.95rem' }}>Eligibility</Typography>
          
          {/* Status Badge */}
          <Alert 
            severity={eligibility.isEligible ? 'success' : 'error'} 
            icon={eligibility.isEligible ? <CheckCircle fontSize="small" /> : <Cancel fontSize="small" />}
            sx={{ mb: 1, py: 0.5, '& .MuiAlert-message': { py: 0 } }}
          >
            <Typography variant="body2" sx={{ fontWeight: 700, fontSize: '0.8rem' }}>
              {eligibility.isEligible ? '\u2713 YOU ARE ELIGIBLE' : '\u2717 NOT ELIGIBLE'}
            </Typography>
          </Alert>

          {/* Compact Criteria */}
          <Stack spacing={0.75}>
            {criteria.branches && criteria.branches.length > 0 && (
              <Box>
                <Typography variant="caption" sx={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 0.5, fontSize: '0.75rem' }}>
                  <School sx={{ fontSize: 16 }} /> Branches
                </Typography>
                <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mt: 0.5 }}>
                  {criteria.branches.map((branch, idx) => (
                    <Chip 
                      key={idx}
                      label={branch} 
                      size="small" 
                      color={profile?.branch === branch ? 'success' : 'default'}
                      sx={{ height: 20, fontSize: '0.75rem' }}
                    />
                  ))}
                </Box>
              </Box>
            )}
            
            {criteria.minCGPA !== undefined && (
              <Box>
                <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.75rem' }}>Min CGPA:</Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  <Typography variant="body2" component="span" sx={{ fontWeight: 600, fontSize: '0.8rem' }}>
                    ≥ {criteria.minCGPA}
                  </Typography>
                  {profile?.cgpa !== undefined && (
                    <Chip 
                      label={profile.cgpa}
                      size="small" 
                      color={profile.cgpa >= criteria.minCGPA ? 'success' : 'error'}
                      sx={{ height: 16, fontSize: '0.6rem' }}
                    />
                  )}
                </Box>
              </Box>
            )}
            
            {criteria.maxBacklogs !== undefined && (
              <Box>
                <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.75rem' }}>Max Backlogs:</Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  <Typography variant="body2" component="span" sx={{ fontWeight: 600, fontSize: '0.8rem' }}>
                    {criteria.maxBacklogs}
                  </Typography>
                  {profile?.backlogs !== undefined && (
                    <Chip 
                      label={profile.backlogs}
                      size="small" 
                      color={profile.backlogs <= criteria.maxBacklogs ? 'success' : 'error'}
                      sx={{ height: 18, fontSize: '0.7rem' }}
                    />
                  )}
                </Box>
              </Box>
            )}
          </Stack>

          {/* Ineligibility Reasons */}
          {!eligibility.isEligible && eligibility.reasons && eligibility.reasons.length > 0 && (
            <Alert severity="warning" sx={{ mt: 1, py: 0.5, '& .MuiAlert-message': { py: 0.5 } }}>
              <Typography variant="caption" sx={{ fontSize: '0.75rem' }}>{eligibility.reasons.join('; ')}</Typography>
            </Alert>
          )}
        </Grid>

        {/* COLUMN 3: Required Documents */}
        <Grid size={{ xs: 12, md: 4 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1, color: 'primary.main', display: 'flex', alignItems: 'center', gap: 0.5, fontSize: '0.95rem' }}>
            <Description sx={{ fontSize: 18 }} /> Documents ({documents.filter(d => (typeof d === 'string' ? true : d.mandatory)).length} required)
          </Typography>

          <Alert severity="info" sx={{ mb: 1, py: 0.5, '& .MuiAlert-message': { py: 0.5 } }}>
            <Typography variant="caption" sx={{ fontSize: '0.75rem' }}>Upload all mandatory documents before applying</Typography>
          </Alert>
          
          <Stack spacing={0.5}>
            {documents.slice(0, 5).map((doc, index) => {
              const docInfo = typeof doc === 'string' 
                ? { name: doc, mandatory: true, uploaded: false }
                : doc;

              return (
                <Box key={index} sx={(theme) => ({ ...softInsetStyle(theme), display: 'flex', alignItems: 'center', gap: 0.75, p: 0.75, borderRadius: 1, border: 1, borderColor: 'divider', '&:hover': { bgcolor: 'action.hover', borderColor: 'primary.main', cursor: 'pointer' } })}>
                  {docInfo.uploaded ? (
                    <CheckCircle sx={{ fontSize: 16, color: 'success.main' }} />
                  ) : docInfo.mandatory ? (
                    <RadioButtonUnchecked sx={{ fontSize: 16, color: 'warning.main' }} />
                  ) : (
                    <RadioButtonUnchecked sx={{ fontSize: 16, color: 'action.disabled' }} />
                  )}
                  <Typography variant="caption" sx={{ fontSize: '0.75rem', flex: 1, fontWeight: 500 }}>
                    {docInfo.name}
                  </Typography>
                  <Chip 
                    label={docInfo.mandatory ? 'Required' : 'Optional'} 
                    size="small" 
                    color={docInfo.mandatory ? 'primary' : 'default'}
                    sx={{ height: 18, fontSize: '0.65rem', minWidth: 60 }}
                  />
                </Box>
              );
            })}
            {documents.length > 5 && (
              <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem', textAlign: 'center', mt: 0.5 }}>
                +{documents.length - 5} more documents
              </Typography>
            )}
          </Stack>
        </Grid>
      </Grid>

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

export default DetailsEligibilityTab;
