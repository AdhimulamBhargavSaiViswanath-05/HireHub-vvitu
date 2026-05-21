import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, CardContent, Typography, Button, Box, Stack, Chip, Divider, IconButton, useTheme } from '@mui/material';
import CheckCircle from '@mui/icons-material/CheckCircle';
import Cancel from '@mui/icons-material/Cancel';
import ArrowBack from '@mui/icons-material/ArrowBack';
import Edit from '@mui/icons-material/Edit';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { formatDate } from '../../../utils/dateFormatter';
import { studentService } from '../../../services/studentService';
import { driveService } from '../../../services/driveService';
import { EligibilityBadge } from '../../../components/common/StatusBadge';
import ApplyModal from '../../../components/drives/ApplyModal';
import toast from 'react-hot-toast';
import {
  pageBackgroundStyle,
  elevatedSurfaceStyle,
  interactiveLiftStyle,
} from '../../../theme/designSystem';

const ApplicationDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const theme = useTheme();
  const queryClient = useQueryClient();
  const [application, setApplication] = useState(null);
  const [drive, setDrive] = useState(null);
  const [applyModalOpen, setApplyModalOpen] = useState(false);

  // Fetch application details
  const { data: applicationData, isLoading: isLoadingApplication } = useQuery({
    queryKey: ['applications', id],
    queryFn: () => studentService.getApplicationById(id),
    onSuccess: (data) => {
      setApplication(data);
      // Fetch drive details using driveId from application
      if (data.driveId) {
        fetchDriveDetails(data.driveId);
      }
    }
  });

  // Fetch drive details
  const { data: driveData, isLoading: isLoadingDrive } = useQuery({
    queryKey: ['drives', application?.driveId],
    queryFn: () => driveService.getDriveById(application?.driveId),
    enabled: !!application?.driveId
  });

  const fetchDriveDetails = (driveId) => {
    driveService.getDriveById(driveId)
      .then(data => {
        setDrive(data);
      })
      .catch(error => {
        console.error('Error fetching drive details:', error);
      });
  };

  // Update application mutation
  const updateApplicationMutation = useMutation({
    mutationFn: (updatedData) => studentService.updateApplication(id, updatedData),
    onSuccess: () => {
      toast.success('Application updated successfully!');
      queryClient.invalidateQueries(['applications']);
      queryClient.invalidateQueries(['drives']);
      setApplyModalOpen(false);
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to update application');
    }
  });

  const handleUpdateApplication = (data) => {
    updateApplicationMutation.mutate(data);
  };

  // Handle navigate to drive details
  const handleViewDriveDetails = () => {
    if (drive) {
      navigate(`/student/drives/${drive.id}`);
    }
  };

  // Calculate days left for application deadline
  const deadlineDate = new Date(application?.driveId?.deadline);
  const now = new Date();
  const daysLeft = Math.ceil((deadlineDate - now) / (1000 * 60 * 60 * 24));

  // Eligibility badge data
  const eligibility = {
    isEligible: application?.isEligible,
    reasons: application?.rejectionReasons || []
  };

  // Normalize selection process to array
  const selectionProcess = useMemo(() => {
    if (!drive?.selectionProcess) return [];
    
    // If it's already an array
    if (Array.isArray(drive.selectionProcess)) {
      // If array of objects, keep as-is to access step.round or step properties
      // If array of strings, keep as-is
      return drive.selectionProcess;
    }
    
    // If it's a string, split by arrow
    if (typeof drive.selectionProcess === 'string') {
      return drive.selectionProcess.split('→').map(s => s.trim());
    }
    
    return [];
  }, [drive?.selectionProcess]);

  if (isLoadingApplication || isLoadingDrive) {
    return <div>Loading...</div>;
  }

  return (
    <Box sx={pageBackgroundStyle(theme)}>
    <Box sx={{ p: 3 }}>
      {/* Back to Drives List */}
      <Button 
        variant="outlined" 
        size="small" 
        onClick={() => navigate('/student/drives')}
        startIcon={<ArrowBack />}
        sx={{ mb: 2 }}
      >
        Back to Drives
      </Button>

      <Card sx={{ ...elevatedSurfaceStyle(theme), ...interactiveLiftStyle(theme), mb: 2 }}>
        <CardContent>
          {/* Drive Details - Compact */}
          <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
            {/* Company & Role */}
            <Box sx={{ flex: '1 1 250px', minWidth: 0 }}>
              <Typography variant="h6" sx={{ fontWeight: 600, fontSize: '1.125rem' }} noWrap>
                {drive?.company}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.875rem' }} noWrap>
                {drive?.role}
              </Typography>
            </Box>

            {/* Status Chip */}
            <Chip 
              label={application?.status === 'Shortlisted' ? '✓ Shortlisted' : 'Applied'} 
              color={application?.status === 'Shortlisted' ? 'success' : 'default'} 
              size="small" 
              sx={{ height: 24, fontWeight: 600 }}
            />

            {/* Deadline */}
            <Box sx={{ flex: '0 0 100px' }}>
              <Typography 
                variant="body2" 
                sx={{ 
                  color: daysLeft <= 2 ? 'error.main' : daysLeft <= 7 ? 'warning.main' : 'text.secondary',
                  fontWeight: daysLeft <= 2 ? 600 : 400,
                  fontSize: '0.875rem'
                }}
              >
                {daysLeft <= 0 ? 'Expired' : daysLeft === 1 ? '1d' : `${daysLeft}d`}
              </Typography>
            </Box>

            {/* Eligibility Badge */}
            <EligibilityBadge 
              isEligible={eligibility.isEligible} 
              reasons={eligibility.reasons} 
              sx={{ flex: '0 0 120px' }}
            />

            {/* Action Buttons - Compact */}
            <Box sx={{ flex: '0 0 auto', display: 'flex', gap: 1, ml: 'auto' }}>
              {/* PRIMARY ACTION */}
              {eligibility.isEligible && (
                <Button
                  variant="contained"
                  size="small"
                  onClick={() => setApplyModalOpen(true)}
                >
                  Update Documents
                </Button>
              )}
              
              {/* View Drive Details */}
              <Button
                variant="outlined"
                size="small"
                onClick={handleViewDriveDetails}
              >
                View Drive Details
              </Button>
            </Box>
          </Box>

          {/* Divider */}
          <Divider sx={{ my: 2 }} />

          {/* Application Details */}
          <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1 }}>
            Application Details
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            Applied On: {formatDate(application.appliedAt)}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            Status: {application.status}
          </Typography>

          {/* Show rejection reasons if not shortlisted */}
          {application.status !== 'Shortlisted' && eligibility.reasons && eligibility.reasons.length > 0 && (
            <Box sx={{ mt: 1, p: 1, bgcolor: 'error.light', borderRadius: 1 }}>
              <Typography variant="body2" color="error.main" sx={{ fontWeight: 500, mb: 0.5 }}>
                Rejection Reasons:
              </Typography>
              <ul>
                {eligibility.reasons.map((reason, idx) => (
                  <li key={idx}>
                    <Typography variant="body2" color="error.main" sx={{ fontSize: '0.875rem' }}>
                      • {reason}
                    </Typography>
                  </li>
                ))}
              </ul>
            </Box>
          )}
        </CardContent>
      </Card>

      {/* Drive Details - Expanded View */}
      {drive && (
        <Card sx={{ ...elevatedSurfaceStyle(theme), ...interactiveLiftStyle(theme) }}>
          <CardContent>
            <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
              Drive Details
            </Typography>

            {/* Company, Role, and Location */}
            <Typography variant="body2" sx={{ mb: 1 }}>
              <strong>Company:</strong> {drive.company}
            </Typography>
            <Typography variant="body2" sx={{ mb: 1 }}>
              <strong>Role:</strong> {drive.role}
            </Typography>
            <Typography variant="body2" sx={{ mb: 2 }}>
              <strong>Location:</strong> {Array.isArray(drive.location) ? drive.location.join(', ') : drive.location}
            </Typography>

            {/* CTC Breakdown */}
            {drive.ctcBreakdown && (
              <Box sx={{ mb: 2 }}>
                <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.5 }}>
                  CTC Breakdown:
                </Typography>
                <Typography variant="body2" sx={{ fontSize: '0.875rem' }}>
                  Base: ₹{drive.ctcBreakdown.base}L | Bonus: ₹{drive.ctcBreakdown.bonus}L
                </Typography>
              </Box>
            )}

            {/* Eligibility Criteria */}
            {drive.eligibilityCriteria && (
              <Box sx={{ mb: 2 }}>
                <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.5 }}>
                  Eligibility Criteria:
                </Typography>
                <ul>
                  {drive.eligibilityCriteria.branches && drive.eligibilityCriteria.branches.length > 0 && (
                    <li>
                      <Typography variant="body2" sx={{ fontSize: '0.875rem' }}>
                        Branches: {drive.eligibilityCriteria.branches.join(', ')}
                      </Typography>
                    </li>
                  )}
                  {drive.eligibilityCriteria.minCGPA && (
                    <li>
                      <Typography variant="body2" sx={{ fontSize: '0.875rem' }}>
                        CGPA ≥ {drive.eligibilityCriteria.minCGPA}
                      </Typography>
                    </li>
                  )}
                  {drive.eligibilityCriteria.maxBacklogs !== undefined && (
                    <li>
                      <Typography variant="body2" sx={{ fontSize: '0.875rem' }}>
                        Max {drive.eligibilityCriteria.maxBacklogs} backlogs
                      </Typography>
                    </li>
                  )}
                </ul>
              </Box>
            )}

            {/* Responsibilities */}
            {drive.responsibilities && drive.responsibilities.length > 0 && (
              <Box sx={{ mb: 2 }}>
                <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.5 }}>
                  Responsibilities:
                </Typography>
                <ul>
                  {drive.responsibilities.map((resp, idx) => (
                    <li key={idx}>
                      <Typography variant="body2" sx={{ fontSize: '0.875rem' }}>
                        • {resp}
                      </Typography>
                    </li>
                  ))}
                </ul>
              </Box>
            )}

            {/* Required Skills */}
            {drive.requiredSkills && drive.requiredSkills.length > 0 && (
              <Box sx={{ mb: 2 }}>
                <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.5 }}>
                  Required Skills:
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                  {drive.requiredSkills.map((skill, idx) => (
                    <Chip 
                      key={idx} 
                      label={skill} 
                      size="small" 
                      sx={{ fontSize: '0.7rem', height: 22 }}
                      color="primary"
                    />
                  ))}
                </Box>
              </Box>
            )}

            {/* Preferred Skills */}
            {drive.preferredSkills && drive.preferredSkills.length > 0 && (
              <Box sx={{ mb: 2 }}>
                <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.5 }}>
                  Preferred Skills:
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                  {drive.preferredSkills.map((skill, idx) => (
                    <Chip 
                      key={idx} 
                      label={skill} 
                      size="small" 
                      sx={{ fontSize: '0.7rem', height: 22 }}
                    />
                  ))}
                </Box>
              </Box>
            )}

            {/* Selection Process */}
            {selectionProcess && selectionProcess.length > 0 && (
              <Box>
                <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.5 }}>
                  Selection Process:
                </Typography>
                <ol>
                  {selectionProcess.map((step, idx) => (
                    <li key={idx}>
                      <Typography variant="body2" sx={{ fontSize: '0.875rem' }}>
                        {typeof step === 'object' ? (step.round || step.name || 'Round') : step}
                      </Typography>
                    </li>
                  ))}
                </ol>
              </Box>
            )}
          </CardContent>
        </Card>
      )}

      {/* Apply Modal */}
      <ApplyModal
        open={applyModalOpen}
        onClose={() => setApplyModalOpen(false)}
        drive={drive}
        onApply={handleUpdateApplication}
        isLoading={updateApplicationMutation.isPending}
      />
    </Box>
    </Box>
  );
};

export default ApplicationDetails;