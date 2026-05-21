import { Box, Grid, Collapse, Paper, Typography, Stack, Button } from '@mui/material';
import Description from '@mui/icons-material/Description';
import Email from '@mui/icons-material/Email';
import Phone from '@mui/icons-material/Phone';
import AccessTime from '@mui/icons-material/AccessTime';
import CheckCircle from '@mui/icons-material/CheckCircle';
import Upload from '@mui/icons-material/Upload';
import QuestionAnswerIcon from '@mui/icons-material/QuestionAnswer';
import PersonIcon from '@mui/icons-material/Person';
import CalendarIcon from '@mui/icons-material/CalendarToday';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import QueryChatDialog from './QueryChatDialog';
import { formatDate } from '../../utils/dateFormatter';

// Import tab components directly
import OverviewTab from './tabs/OverviewTab';
import EligibleStudentsStatisticsTab from './tabs/EligibleStudentsStatisticsTab';
import UpdatesTab from './tabs/UpdatesTab';
import { studentService } from '../../services/studentService';
import { checkEligibility } from '../../utils/eligibilityChecker';
import ApplyModal from './ApplyModal';
import { elevatedSurfaceStyle, softInsetStyle } from '../../theme/designSystem';

const defaultDocuments = ['Resume', 'Cover Letter', 'Academic Transcripts', 'Class 10 & 12 Certificate', 'Aadhar Card'];

const DriveDetailsPanel = ({ drive, isExpanded }) => {
  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);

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
  const documents = drive.requiredDocuments || defaultDocuments;

  const handleApply = () => {
    setApplyModalOpen(true);
  };

  return (
    <Collapse in={isExpanded} timeout={300}>
      <Box sx={{
        p: { xs: 1, sm: 1.25, md: 1.5 },
        bgcolor: 'background.default',
        borderTop: 1,
        borderColor: 'divider'
      }}>
        {/* Grid Layout: Left column (Eligible Students + Documents + Help) + Right column (Job Description & Updates) */}
        <Grid container spacing={{ xs: 1, sm: 1.25, md: 1.5 }}>
          {/* LEFT COLUMN - Eligible Students & Selection Process & Documents & Help */}
          <Grid size={{ xs: 12, md: 6 }}>
            <Box>
              <EligibleStudentsStatisticsTab drive={drive} />
            </Box>

            {/* Required Documents & Need Help - Side by Side */}
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: { xs: 1.2, sm: 1.5 }, mt: { xs: 1.2, sm: 1.5 } }}>
              {/* Drive Meta Information (Created By/On) */}
              <Paper sx={(theme) => ({
                ...elevatedSurfaceStyle(theme),
                p: 1.5,
                display: 'flex',
                flexDirection: 'column',
                borderLeft: 3,
                borderLeftColor: 'warning.main'
              })}>
                <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1, color: 'primary.main', fontSize: '0.85rem' }}>
                  📝 Drive Meta
                </Typography>
                <Stack spacing={1}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <CalendarIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                    <Box>
                      <Typography variant="caption" color="text.secondary">Posted On</Typography>
                      <Typography variant="body2" sx={{ fontSize: '0.75rem', fontWeight: 600 }}>
                        {drive.postedDate ? formatDate(drive.postedDate) : 'Recently'}
                      </Typography>
                    </Box>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <PersonIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                    <Box>
                      <Typography variant="caption" color="text.secondary">Coordinator</Typography>
                      <Typography variant="body2" sx={{ fontSize: '0.75rem', fontWeight: 600 }}>
                        {drive.contactPerson?.name || drive.postedBy || 'CDC Team'}
                      </Typography>
                    </Box>
                  </Box>
                </Stack>
              </Paper>

              {/* Required Documents Section */}
              <Paper sx={(theme) => ({
                ...elevatedSurfaceStyle(theme),
                p: 1.5,
                display: 'flex',
                flexDirection: 'column',
                borderLeft: 3,
                borderLeftColor: 'success.main',
                gridColumn: { sm: '1 / 3' } // Span full width on tablets/desktop
              })}>
                <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1, color: 'primary.main', display: 'flex', alignItems: 'center', gap: 0.5, fontSize: '0.85rem' }}>
                  <Description sx={{ fontSize: 18 }} /> Required Docs
                </Typography>

                <Stack spacing={0.5} sx={{ flex: 1 }}>
                  {documents.slice(0, 3).map((doc, index) => {
                    const docName = typeof doc === 'string' ? doc : doc.name;
                    return (
                      <Box key={index} sx={{ display: 'flex', alignItems: 'center', gap: 0.5, py: 0.2 }}>
                        <CheckCircle sx={{ fontSize: 14, color: 'success.main' }} />
                        <Typography variant="body2" sx={{ fontSize: '0.75rem', flex: 1 }}>
                          {docName}
                        </Typography>
                      </Box>
                    );
                  })}
                  {documents.length > 3 && (
                    <Typography variant="caption" color="primary.main" sx={{ fontSize: '0.65rem', pl: 2.5 }}>
                      +{documents.length - 3} more
                    </Typography>
                  )}
                </Stack>
              </Paper>

              {/* Need Help Section */}
              <Paper sx={(theme) => ({
                ...elevatedSurfaceStyle(theme),
                p: 1.5,
                display: 'flex',
                flexDirection: 'column',
                bgcolor: 'info.lighter',
                border: 1,
                borderColor: 'divider',
                borderLeft: 3,
                borderLeftColor: 'info.main'
              })}>
                <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1, color: 'primary.main', fontSize: '0.85rem' }}>
                  📞 Need Help?
                </Typography>

                {drive.contactPerson ? (
                  <Stack spacing={0.75} sx={{ flex: 1 }}>
                    <Box>
                      <Typography variant="body2" sx={{ fontWeight: 600, fontSize: '0.8rem', mb: 0.3 }}>
                        {drive.contactPerson.name}
                      </Typography>
                      <Typography variant="caption" sx={{ fontSize: '0.65rem', color: 'text.secondary', display: 'block', mb: 0.5 }}>
                        {drive.contactPerson.role}
                      </Typography>

                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.5 }}>
                        <Email sx={{ fontSize: 14, color: 'info.main' }} />
                        <Typography variant="caption" sx={{ fontSize: '0.7rem' }}>
                          {drive.contactPerson.email}
                        </Typography>
                      </Box>
                    </Box>

                    <Box sx={{ mt: 'auto', pt: 0.5 }}>
                      <Typography variant="caption" sx={{ fontSize: '0.65rem', color: 'success.main', fontWeight: 600 }}>
                        💡 24hr response
                      </Typography>
                      <Button
                        variant="outlined"
                        size="small"
                        fullWidth
                        startIcon={<QuestionAnswerIcon sx={{ fontSize: 14 }} />}
                        onClick={() => setChatOpen(true)}
                        sx={{
                          mt: 1,
                          fontSize: '0.65rem',
                          py: 0.2,
                          textTransform: 'none',
                          borderRadius: '12px'
                        }}
                      >
                        Ask a Query
                      </Button>
                    </Box>
                  </Stack>
                ) : (
                  <Stack spacing={0.75} sx={{ flex: 1 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                      <Email sx={{ fontSize: 16, color: 'info.main' }} />
                      <Typography variant="body2" sx={{ fontSize: '0.75rem', fontWeight: 600 }}>
                        {drive.contactEmail || 'placement@vvit.ac.in'}
                      </Typography>
                    </Box>

                    <Box sx={{ mt: 'auto', pt: 0.5 }}>
                      <Typography variant="caption" sx={{ fontSize: '0.65rem', color: 'success.main', fontWeight: 600 }}>
                        💡 24hr response
                      </Typography>
                      <Button
                        variant="outlined"
                        size="small"
                        fullWidth
                        startIcon={<QuestionAnswerIcon sx={{ fontSize: 14 }} />}
                        onClick={() => setChatOpen(true)}
                        sx={{
                          mt: 1,
                          fontSize: '0.65rem',
                          py: 0.2,
                          textTransform: 'none',
                          borderRadius: '12px'
                        }}
                      >
                        Ask a Query
                      </Button>
                    </Box>
                  </Stack>
                )}
              </Paper>
            </Box>
          </Grid>

          {/* RIGHT COLUMN - Job Description & Updates */}
          <Grid size={{ xs: 12, md: 6 }}>
            {/* Job Description & Updates - Side by Side with Responsive Heights */}
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: { xs: 1.5, sm: 1.5 } }}>
              {/* Job Description - Card Layout */}
              <Box sx={(theme) => ({
                ...softInsetStyle(theme),
                border: 1,
                borderColor: 'divider',
                borderRadius: 1,
                bgcolor: 'background.paper',
                p: 1.5,
                display: 'flex',
                flexDirection: 'column',
                minHeight: '280px',
                maxHeight: '600px',
                overflow: 'auto',
                borderLeft: 3,
                borderLeftColor: 'warning.main'
              })}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, fontSize: '0.9rem', mb: 1, color: 'primary.main' }}>
                  Job Description
                </Typography>
                <Box sx={{ overflowY: 'auto', flex: 1, pr: 0.5 }}>
                  <OverviewTab drive={drive} condensedView={true} />
                </Box>
              </Box>

              {/* Updates - Card Layout */}
              <Box sx={(theme) => ({
                ...softInsetStyle(theme),
                border: 1,
                borderColor: 'divider',
                borderRadius: 1,
                bgcolor: 'background.paper',
                p: 1.5,
                display: 'flex',
                flexDirection: 'column',
                minHeight: '280px',
                maxHeight: '600px',
                overflow: 'auto',
                borderLeft: 3,
                borderLeftColor: 'info.main'
              })}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, fontSize: '0.9rem', mb: 1, color: 'primary.main' }}>
                  Updates
                </Typography>
                <Box sx={{ overflowY: 'auto', flex: 1, pr: 0.5 }}>
                  <UpdatesTab drive={drive} />
                </Box>
              </Box>
            </Box>
          </Grid>
        </Grid>
      </Box>

      {/* Apply Modal */}
      <ApplyModal
        open={applyModalOpen}
        onClose={() => setApplyModalOpen(false)}
        drive={drive}
        onApply={() => {
          // Handle apply - this will be triggered from Required Documents button
        }}
        isLoading={false}
      />

      {/* Query Chat Dialog */}
      <QueryChatDialog
        open={chatOpen}
        onClose={() => setChatOpen(false)}
        drive={drive}
      />
    </Collapse>
  );
};

export default DriveDetailsPanel;
