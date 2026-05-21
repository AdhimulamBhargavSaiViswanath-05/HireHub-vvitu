// Overview Tab - Drive details and application
import { useState, useMemo } from 'react';
import { Box, Typography, Chip, Stack, Grid, Alert, Paper, Button } from '@mui/material';
import CheckCircle from '@mui/icons-material/CheckCircle';
import Cancel from '@mui/icons-material/Cancel';
import School from '@mui/icons-material/School';
import Upload from '@mui/icons-material/Upload';
import Email from '@mui/icons-material/Email';
import Description from '@mui/icons-material/Description';
import Phone from '@mui/icons-material/Phone';
import BusinessCenter from '@mui/icons-material/BusinessCenter';
import AccessTime from '@mui/icons-material/AccessTime';
import TrendingUp from '@mui/icons-material/TrendingUp';
import Group from '@mui/icons-material/Group';
import Person from '@mui/icons-material/Person';
import Work from '@mui/icons-material/Work';
import QuestionAnswerIcon from '@mui/icons-material/QuestionAnswer';
import { formatDate } from '../../../utils/dateFormatter';
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { driveService } from '../../../services/driveService';
import { studentService } from '../../../services/studentService';
import { checkEligibility } from '../../../utils/eligibilityChecker';
import ApplyModal from '../ApplyModal';
import QueryChatDialog from '../QueryChatDialog';
import toast from 'react-hot-toast';
import { elevatedSurfaceStyle } from '../../../theme/designSystem';

const OverviewTab = ({ drive, condensedView = false }) => {
  const navigate = useNavigate();
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const queryClient = useQueryClient();

  // Fetch student profile
  const { data: profile } = useQuery({
    queryKey: ['student-profile'],
    queryFn: studentService.getProfile,
  });

  // Fetch eligible students data for analytics
  const { data: eligibleStudentsData } = useQuery({
    queryKey: ['eligible-students', drive.id],
    queryFn: () => driveService.getEligibleStudents(drive.id),
    enabled: !!drive.id
  });

  const student = {
    branch: profile?.branch,
    cgpa: profile?.cgpa,
    backlogs: profile?.backlogs,
    year: profile?.year
  };

  const eligibility = checkEligibility(student, drive.eligibilityCriteria);

  // Calculate drive analytics
  const driveAnalytics = useMemo(() => {
    if (!eligibleStudentsData?.students) {
      return {
        totalEligible: 0,
        totalApplied: 0,
        applicationRate: 0,
        branchWiseData: []
      };
    }

    const students = eligibleStudentsData.students;
    const totalEligible = students.length;
    const totalApplied = students.filter(s => s.hasApplied).length;
    const applicationRate = totalEligible > 0 ? Math.round((totalApplied / totalEligible) * 100) : 0;

    // Branch-wise breakdown
    const branchMap = {};
    students.forEach(student => {
      const branch = student.branch || 'Unknown';
      if (!branchMap[branch]) {
        branchMap[branch] = { eligible: 0, applied: 0 };
      }
      branchMap[branch].eligible++;
      if (student.hasApplied) {
        branchMap[branch].applied++;
      }
    });

    const branchWiseData = Object.entries(branchMap)
      .map(([branch, data]) => ({
        branch,
        eligible: data.eligible,
        applied: data.applied,
        rate: Math.round((data.applied / data.eligible) * 100)
      }))
      .sort((a, b) => b.eligible - a.eligible);

    return {
      totalEligible,
      totalApplied,
      applicationRate,
      branchWiseData
    };
  }, [eligibleStudentsData]);

  // Apply mutation
  const applyMutation = useMutation({
    mutationFn: (data) => driveService.applyToDrive(drive.id, data),
    onSuccess: (data) => {
      toast.success('Application submitted successfully!');
      queryClient.invalidateQueries(['drives']);
      queryClient.invalidateQueries(['myApplications']);
      queryClient.invalidateQueries(['eligible-students', drive.id]);
      setApplyModalOpen(false);
      
      // Redirect to application detail page if ID is returned
      if (data?.applicationId) {
        setTimeout(() => {
          window.location.href = `/student/applications?openApplication=${data.applicationId}&openDrive=${drive.id}`;
        }, 1000);
      }
    }
  });

  const handleConfirmApply = (applicationData) => {
    applyMutation.mutate(applicationData);
  };

  const handleApply = () => {
    setApplyModalOpen(true);
  };

  // Documents list
  const defaultDocuments = [
    'Updated Resume (PDF)',
    'Academic Transcripts',
    'Government ID'
  ];
  const documents = drive.requiredDocuments || defaultDocuments;

  const statsPanelSx = (theme) => ({
    ...elevatedSurfaceStyle(theme),
    p: 2,
    borderLeft: 3,
    borderLeftColor: 'primary.main'
  });

  const documentPanelSx = (theme) => ({
    ...elevatedSurfaceStyle(theme),
    p: 2,
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
    borderLeft: 3,
    borderLeftColor: 'success.main'
  });

  const contactPanelSx = (theme) => ({
    ...elevatedSurfaceStyle(theme),
    p: 2,
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
    bgcolor: theme.palette.mode === 'dark' ? 'rgba(26, 31, 46, 0.75)' : 'info.lighter',
    borderLeft: 3,
    borderLeftColor: 'info.main'
  });

  const jobDescriptionPanelSx = (theme) => ({
    ...elevatedSurfaceStyle(theme),
    p: 2,
    display: 'flex',
    flexDirection: 'column',
    height: { xs: 'auto', md: 'calc(100vh - 250px)' },
    maxHeight: { md: '470px' },
    minHeight: { md: '400px' },
    borderLeft: 3,
    borderLeftColor: 'warning.main'
  });

  return (
    <Box>
      <Grid container spacing={2.5}>
        {!condensedView && (
          <>
            {/* Eligibility Banner - Full Width - COMPACT */}
            <Grid size={{ xs: 12 }}>
              <Alert
                severity={eligibility.isEligible ? 'success' : 'error'}
                icon={eligibility.isEligible ? <CheckCircle /> : <Cancel />}
                sx={{ py: 1, px: 2 }}  // Reduced from py: 1.5
              >
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1.5 }}>
                  <Box>
                    <Typography variant="h6" sx={{ fontWeight: 700, fontSize: '0.875rem', mb: 0.25 }}>  {/* Reduced font size and margin */}
                      {eligibility.isEligible ? 'YOU ARE ELIGIBLE' : 'NOT ELIGIBLE'}
                    </Typography>
                    {!eligibility.isEligible && eligibility.reasons && eligibility.reasons.length > 0 && (
                      <Typography variant="caption" sx={{ fontSize: '0.7rem', display: 'block' }}>  {/* Reduced font size */}
                        {eligibility.reasons.join('; ')}
                      </Typography>
                    )}
                  </Box>
                  {drive.ctcBreakdown && (
                    <Box sx={{ display: 'flex', gap: 0.75, alignItems: 'center', flexWrap: 'wrap' }}>
                      <Chip label={`₹${drive.ctc}L CTC`} size="small" color="success" sx={{ fontWeight: 700, fontSize: '0.75rem', height: 22 }} />
                      <Box sx={{ display: 'flex', gap: 0.5 }}>
                        <Chip label={`Base: ${drive.ctcBreakdown.base}L`} variant="outlined" size="small" sx={{ fontSize: '0.65rem', height: 20 }} />
                        <Chip label={`Bonus: ${drive.ctcBreakdown.bonus}L`} variant="outlined" size="small" sx={{ fontSize: '0.65rem', height: 20 }} />
                      </Box>
                    </Box>
                  )}
                </Box>
              </Alert>
            </Grid>

            {/* Left Column: Drive Stats + Documents + Contact (8 columns) */}
            <Grid size={{ xs: 12, md: 8 }}>
              <Stack spacing={2.5}>
                {/* Drive Statistics */}
                <Paper sx={statsPanelSx}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1.5, color: 'primary.main', display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <TrendingUp sx={{ fontSize: 20 }} /> Drive Statistics
                  </Typography>

                  <Grid container spacing={3}>
                    {/* Column 1: Overall Statistics */}
                    <Grid size={{ xs: 12, md: 6 }}>
                      <Typography variant="body2" sx={{ fontWeight: 600, mb: 1, color: 'text.secondary' }}>
                        Overall Statistics
                      </Typography>
                      <Stack spacing={0.5}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: 'success.main' }} />
                          <Typography variant="body2">
                            Eligible Students: <strong>{driveAnalytics.totalEligible}</strong>
                          </Typography>
                        </Box>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: 'info.main' }} />
                          <Typography variant="body2">
                            Applied: <strong>{driveAnalytics.totalApplied}</strong>
                          </Typography>
                        </Box>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: 'warning.main' }} />
                          <Typography variant="body2">
                            Application Rate: <strong>{driveAnalytics.applicationRate}%</strong>
                          </Typography>
                        </Box>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: 'grey.500' }} />
                          <Typography variant="body2">
                            Not Applied: <strong>{driveAnalytics.totalEligible - driveAnalytics.totalApplied}</strong>
                          </Typography>
                        </Box>
                      </Stack>
                    </Grid>

                    {/* Column 2: Branch-wise Statistics */}
                    <Grid size={{ xs: 12, md: 6 }}>
                      <Typography variant="body2" sx={{ fontWeight: 600, mb: 1, color: 'text.secondary' }}>
                        Branch-wise Statistics
                      </Typography>
                      <Stack spacing={0.5}>
                        {driveAnalytics.branchWiseData.length > 0 ? (
                          driveAnalytics.branchWiseData.slice(0, 6).map((branch, idx) => (
                            <Box key={idx} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              <Box sx={{
                                width: 6,
                                height: 6,
                                borderRadius: '50%',
                                bgcolor: profile?.branch === branch.branch ? 'warning.main' : 'secondary.main'
                              }} />
                              <Typography variant="body2">
                                <strong>{branch.branch}</strong>: {branch.applied}/{branch.eligible} ({branch.rate}%)
                              </Typography>
                            </Box>
                          ))
                        ) : (
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: 'grey.400' }} />
                            <Typography variant="body2" color="text.secondary">
                              No branch data available
                            </Typography>
                          </Box>
                        )}
                        {driveAnalytics.branchWiseData.length > 6 && (
                          <Typography variant="caption" color="primary.main" sx={{ pl: 2, fontSize: '0.75rem' }}>
                            +{driveAnalytics.branchWiseData.length - 6} more branches
                          </Typography>
                        )}
                      </Stack>
                    </Grid>
                  </Grid>
                </Paper>

                {/* Bottom Row: Documents + Contact */}
                <Grid container spacing={2.5}>
              <Grid size={{ xs: 12, md: 6 }}>
                <Paper sx={documentPanelSx}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1.5, color: 'primary.main', display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <Description sx={{ fontSize: 20 }} /> Required Documents
                  </Typography>
                  
                  <Stack spacing={0.75} sx={{ flex: 1 }}>
                    {documents.slice(0, 5).map((doc, index) => {
                      const docName = typeof doc === 'string' ? doc : doc.name;
                      return (
                        <Box key={index} sx={{ display: 'flex', alignItems: 'center', gap: 0.75, py: 0.5 }}>
                          <CheckCircle sx={{ fontSize: 16, color: 'success.main' }} />
                          <Typography variant="body2" sx={{ fontSize: '0.8rem', flex: 1 }}>
                            {docName}
                          </Typography>
                        </Box>
                      );
                    })}
                    {documents.length > 5 && (
                      <Typography variant="caption" color="primary.main" sx={{ fontSize: '0.7rem', pl: 3 }}>
                        +{documents.length - 5} more required
                      </Typography>
                    )}
                  </Stack>

                  {eligibility.isEligible && !drive.isExpired && (
                    <Button 
                      variant="contained" 
                      size="medium"
                      fullWidth
                      startIcon={<Upload />}
                      sx={{ mt: 2 }}
                      onClick={handleApply}
                    >
                      Upload & Apply Now
                    </Button>
                  )}
                </Paper>
              </Grid>

              <Grid size={{ xs: 12, md: 6 }}>
                <Paper sx={contactPanelSx}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1.5, color: 'primary.main', fontSize: '0.9rem' }}>
                    📞 Need Help?
                  </Typography>
                  
                  {drive.contactPerson ? (
                    <Stack spacing={1.5} sx={{ flex: 1 }}>
                      <Box>
                        <Typography variant="body1" sx={{ fontWeight: 600, fontSize: '0.9rem', mb: 0.5 }}>
                          {drive.contactPerson.name}
                        </Typography>
                        <Typography variant="caption" sx={{ fontSize: '0.7rem', color: 'text.secondary', display: 'block', mb: 1 }}>
                          {drive.contactPerson.role}
                        </Typography>
                        
                        <Stack spacing={0.5}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                            <Email sx={{ fontSize: 16, color: 'info.main' }} />
                            <Typography variant="body2" sx={{ fontSize: '0.75rem' }}>
                              {drive.contactPerson.email}
                            </Typography>
                          </Box>
                          {drive.contactPerson.phone && (
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                              <Phone sx={{ fontSize: 16, color: 'info.main' }} />
                              <Typography variant="body2" sx={{ fontSize: '0.75rem' }}>
                                {drive.contactPerson.phone}
                              </Typography>
                            </Box>
                          )}
                        </Stack>
                      </Box>

                      {drive.contactPerson.officeHours && (
                        <Box>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.3 }}>
                            <AccessTime sx={{ fontSize: 14, color: 'text.secondary' }} />
                            <Typography variant="caption" sx={{ fontSize: '0.7rem', fontWeight: 600 }}>
                              Office Hours
                            </Typography>
                          </Box>
                          <Typography variant="body2" sx={{ fontSize: '0.75rem', pl: 2.5 }}>
                            {drive.contactPerson.officeHours}
                          </Typography>
                        </Box>
                      )}

                      <Box sx={{ mt: 'auto', pt: 1 }}>
                        <Typography variant="caption" sx={{ fontSize: '0.7rem', color: 'success.main', fontWeight: 600 }}>
                          💡 Response within 24 hours
                        </Typography>
                        <Button
                          variant="outlined"
                          size="small"
                          fullWidth
                          startIcon={<QuestionAnswerIcon sx={{ fontSize: 16 }} />}
                          onClick={() => setChatOpen(true)}
                          sx={{ 
                            mt: 1.5,
                            borderRadius: '12px',
                            textTransform: 'none',
                            fontSize: '0.8rem'
                          }}
                        >
                          Ask a Query
                        </Button>
                      </Box>
                    </Stack>
                  ) : (
                    <Stack spacing={1.5} sx={{ flex: 1 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Email sx={{ fontSize: 18, color: 'info.main' }} />
                        <Typography variant="body2" sx={{ fontSize: '0.8rem', fontWeight: 600 }}>
                          {drive.contactEmail || 'placement@vvit.ac.in'}
                        </Typography>
                      </Box>

                      <Box sx={{ mt: 'auto', pt: 1 }}>
                        <Typography variant="caption" sx={{ fontSize: '0.7rem', color: 'success.main', fontWeight: 600 }}>
                          💡 Response within 24 hours
                        </Typography>
                        <Button
                          variant="outlined"
                          size="small"
                          fullWidth
                          startIcon={<QuestionAnswerIcon sx={{ fontSize: 16 }} />}
                          onClick={() => setChatOpen(true)}
                          sx={{ 
                            mt: 1.5,
                            borderRadius: '12px',
                            textTransform: 'none',
                            fontSize: '0.8rem'
                          }}
                        >
                          Ask a Query
                        </Button>
                      </Box>
                    </Stack>
                  )}
                </Paper>
              </Grid>
            </Grid>
          </Stack>
        </Grid>
          </>
        )}

        {/* Right Column: Job Description - FIXED SCROLLING */}
        <Grid size={condensedView ? { xs: 12 } : { xs: 12, md: 4 }}>
          <Paper sx={jobDescriptionPanelSx}>
            {!condensedView && (
              <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1.5, color: 'primary.main', display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <Work sx={{ fontSize: 20 }} /> Job Description
              </Typography>
            )}
            
            {/* SCROLLABLE CONTENT */}
            <Stack spacing={1.5} sx={{ 
              flex: 1, 
              overflow: 'auto',
              pr: 1,
              '&::-webkit-scrollbar': {
                width: '8px',  // Increased from 6px to 8px
              },
              '&::-webkit-scrollbar-track': {
                background: 'grey.200',  // Changed from transparent to visible gray
                borderRadius: '4px',
              },
              '&::-webkit-scrollbar-thumb': {
                background: 'primary.main',  // Changed to primary blue (more visible)
                borderRadius: '4px',
                border: '2px solid',
                borderColor: 'grey.200',  // Creates padding effect
              },
              '&::-webkit-scrollbar-thumb:hover': {
                background: 'primary.dark',  // Darker on hover
              }
            }}>
              {/* Role Overview */}
              {drive.role && (
                <Box>
                  <Typography variant="body2" sx={{ fontWeight: 600, fontSize: '0.75rem', color: 'text.secondary', mb: 0.5 }}>
                    Role
                  </Typography>
                  <Typography variant="body2" sx={{ fontSize: '0.8rem', fontWeight: 600, color: 'primary.main' }}>
                    {drive.role}
                  </Typography>
                </Box>
              )}

              {/* Company & Location */}
              {(drive.company || drive.location) && (
                <Box>
                  <Typography variant="body2" sx={{ fontWeight: 600, fontSize: '0.75rem', color: 'text.secondary', mb: 0.5 }}>
                    Work Details
                  </Typography>
                  <Stack spacing={0.5}>
                    {drive.company && (
                      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 0.75 }}>
                        <Box sx={{ width: 4, height: 4, borderRadius: '50%', bgcolor: 'primary.main', mt: 0.75, flexShrink: 0 }} />
                        <Typography variant="body2" sx={{ fontSize: '0.75rem', lineHeight: 1.4 }}>
                          Company: <strong>{drive.company}</strong>
                        </Typography>
                      </Box>
                    )}
                    {drive.location && (
                      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 0.75 }}>
                        <Box sx={{ width: 4, height: 4, borderRadius: '50%', bgcolor: 'primary.main', mt: 0.75, flexShrink: 0 }} />
                        <Typography variant="body2" sx={{ fontSize: '0.75rem', lineHeight: 1.4 }}>
                          Location: <strong>
                            {Array.isArray(drive.location) 
                              ? drive.location.join(', ') 
                              : drive.location}
                          </strong>
                        </Typography>
                      </Box>
                    )}
                  </Stack>
                </Box>
              )}

              {/* Description/Purpose */}
              {(drive.description || drive.purpose) && (
                <Box>
                  <Typography variant="body2" sx={{ fontWeight: 600, fontSize: '0.75rem', color: 'text.secondary', mb: 0.5 }}>
                    About the Role
                  </Typography>
                  <Typography variant="body2" sx={{ fontSize: '0.75rem', lineHeight: 1.5, color: 'text.secondary' }}>
                    {drive.purpose || drive.description}
                  </Typography>
                </Box>
              )}

              {/* Responsibilities */}
              {drive.responsibilities && drive.responsibilities.length > 0 && (
                <Box>
                  <Typography variant="body2" sx={{ fontWeight: 600, fontSize: '0.75rem', color: 'text.secondary', mb: 0.5 }}>
                    Key Responsibilities
                  </Typography>
                  <Stack spacing={0.5}>
                    {drive.responsibilities.slice(0, 5).map((resp, idx) => (
                      <Box key={idx} sx={{ display: 'flex', alignItems: 'flex-start', gap: 0.75 }}>
                        <Box sx={{ width: 4, height: 4, borderRadius: '50%', bgcolor: 'primary.main', mt: 0.75, flexShrink: 0 }} />
                        <Typography variant="body2" sx={{ fontSize: '0.75rem', lineHeight: 1.4 }}>
                          {resp}
                        </Typography>
                      </Box>
                    ))}
                    {drive.responsibilities.length > 5 && (
                      <Typography variant="caption" color="primary.main" sx={{ fontSize: '0.7rem', pl: 1.5 }}>
                        +{drive.responsibilities.length - 5} more
                      </Typography>
                    )}
                  </Stack>
                </Box>
              )}

              {/* Required Skills */}
              {drive.requiredSkills && drive.requiredSkills.length > 0 && (
                <Box>
                  <Typography variant="body2" sx={{ fontWeight: 600, fontSize: '0.75rem', color: 'text.secondary', mb: 0.5 }}>
                    Required Skills
                  </Typography>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                    {drive.requiredSkills.slice(0, 8).map((skill, idx) => (
                      <Chip 
                        key={idx} 
                        label={skill} 
                        size="small" 
                        sx={{ fontSize: '0.7rem', height: 20 }}
                        color="primary"
                        variant="outlined"
                      />
                    ))}
                    {drive.requiredSkills.length > 8 && (
                      <Chip 
                        label={`+${drive.requiredSkills.length - 8}`}
                        size="small" 
                        sx={{ fontSize: '0.7rem', height: 20 }}
                        color="primary"
                      />
                    )}
                  </Box>
                </Box>
              )}

              {/* Preferred Skills */}
              {drive.preferredSkills && drive.preferredSkills.length > 0 && (
                <Box>
                  <Typography variant="body2" sx={{ fontWeight: 600, fontSize: '0.75rem', color: 'text.secondary', mb: 0.5 }}>
                    Preferred Skills
                  </Typography>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                    {drive.preferredSkills.slice(0, 8).map((skill, idx) => (
                      <Chip 
                        key={idx} 
                        label={skill} 
                        size="small" 
                        sx={{ fontSize: '0.7rem', height: 20 }}
                        variant="outlined"
                      />
                    ))}
                    {drive.preferredSkills.length > 8 && (
                      <Chip 
                        label={`+${drive.preferredSkills.length - 8}`}
                        size="small" 
                        sx={{ fontSize: '0.7rem', height: 20 }}
                      />
                    )}
                  </Box>
                </Box>
              )}

              {/* CTC Information */}
              {drive.ctc && (
                <Box>
                  <Typography variant="body2" sx={{ fontWeight: 600, fontSize: '0.75rem', color: 'text.secondary', mb: 0.5 }}>
                    Compensation
                  </Typography>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                    <Chip 
                      label={`CTC: ₹${drive.ctc}L`}
                      size="small" 
                      sx={{ fontSize: '0.7rem', height: 22, fontWeight: 600 }}
                      color="success"
                    />
                    {drive.ctcBreakdown && (
                      <>
                        <Chip 
                          label={`Base: ₹${drive.ctcBreakdown.base}L`}
                          size="small" 
                          sx={{ fontSize: '0.65rem', height: 22 }}
                          variant="outlined"
                          color="success"
                        />
                        <Chip 
                          label={`Bonus: ₹${drive.ctcBreakdown.bonus}L`}
                          size="small" 
                          sx={{ fontSize: '0.65rem', height: 22 }}
                          variant="outlined"
                          color="success"
                        />
                      </>
                    )}
                  </Box>
                </Box>
              )}
            </Stack>
          </Paper>
        </Grid>
      </Grid>

      {/* Modals */}
      <ApplyModal
        open={applyModalOpen}
        onClose={() => setApplyModalOpen(false)}
        drive={drive}
        onApply={handleConfirmApply}
        isLoading={applyMutation.isPending}
      />

      <QueryChatDialog
        open={chatOpen}
        onClose={() => setChatOpen(false)}
        drive={drive}
      />
    </Box>
  );
};

export default OverviewTab;
