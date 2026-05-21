import { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Container,
  Paper,
  Typography,
  Box,
  Button,
  Chip,
  Grid,
  Card,
  CardContent,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Breadcrumbs,
  Link,
  Divider,
  Alert,
  Stack,
  Tabs,
  Tab,
  useTheme
} from '@mui/material';
import Business from '@mui/icons-material/Business';
import LocationOn from '@mui/icons-material/LocationOn';
import CalendarToday from '@mui/icons-material/CalendarToday';
import CheckCircle from '@mui/icons-material/CheckCircle';
import ArrowForward from '@mui/icons-material/ArrowForward';
import Share from '@mui/icons-material/Share';
import Description from '@mui/icons-material/Description';
import School from '@mui/icons-material/School';
import TimelineIcon from '@mui/icons-material/Timeline';
import Announcement from '@mui/icons-material/Announcement';
import Phone from '@mui/icons-material/Phone';
import Email from '@mui/icons-material/Email';
import Person from '@mui/icons-material/Person';
import Schedule from '@mui/icons-material/Schedule';
import PeopleAlt from '@mui/icons-material/PeopleAlt';
import { driveService } from '../services/driveService';
import { applicationService } from '../services/applicationService';
import { studentService } from '../services/studentService';
import { checkEligibility } from '../utils/eligibilityChecker';
import { formatDate, formatDeadline } from '../utils/dateFormatter';
import { EligibilityBadge } from '../components/common/StatusBadge';
import { Loading } from '../components/common/Loading';
import StatusChip from '../components/common/StatusChip';
import DeadlineProgressBar from '../components/common/DeadlineProgressBar';
import SimilarStudentsChip from '../components/common/SimilarStudentsChip';
import ApplyModal from '../components/drives/ApplyModal';
import {
  pageBackgroundStyle,
  elevatedSurfaceStyle,
  interactiveLiftStyle,
} from '../theme/designSystem';
import toast from 'react-hot-toast';

// Helper function to normalize selectionProcess to array format
const normalizeSelectionProcess = (selectionProcess) => {
  if (Array.isArray(selectionProcess)) {
    return selectionProcess;
  }
  if (typeof selectionProcess === 'string') {
    // Try parsing different formats: "1. Round → 2. Round" or "Round1, Round2"
    if (selectionProcess.includes('→')) {
      return selectionProcess.split('→').map(s => s.trim());
    } else if (selectionProcess.includes(',')) {
      return selectionProcess.split(',').map(s => s.trim());
    } else if (selectionProcess.includes('\n')) {
      return selectionProcess.split('\n').map(s => s.trim()).filter(Boolean);
    }
    // Single step or unknown format
    return [selectionProcess];
  }
  return [];
};

// Helper function to normalize requiredDocuments to array format
const normalizeRequiredDocuments = (requiredDocuments) => {
  if (Array.isArray(requiredDocuments)) {
    return requiredDocuments;
  }
  if (typeof requiredDocuments === 'string') {
    // Parse comma-separated or newline-separated documents
    if (requiredDocuments.includes(',')) {
      return requiredDocuments.split(',').map(s => s.trim());
    } else if (requiredDocuments.includes('\n')) {
      return requiredDocuments.split('\n').map(s => s.trim()).filter(Boolean);
    }
    return [requiredDocuments];
  }
  return [];
};

const DriveDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const theme = useTheme();
  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [currentTab, setCurrentTab] = useState(0);

  const { data: drive, isLoading } = useQuery({
    queryKey: ['drive', id],
    queryFn: () => driveService.getDriveById(id),
    enabled: !!id   // ✅ allow BOTH ObjectId & DRIVE001
  });

  // Fetch student profile for accurate eligibility checks
  const { data: profile } = useQuery({
    queryKey: ['student-profile'],
    queryFn: studentService.getProfile,
  });

  const { data: driveStats } = useQuery({
    queryKey: ['driveStats', id],
    queryFn: () => driveService.getDriveStats(id),
    enabled: !!id && !!drive
  });

  // Fetch user applications to check if already applied
  const { data: applications = [] } = useQuery({
    queryKey: ['myApplications'],
    queryFn: applicationService.getMyApplications
  });

  const isApplied =
  Boolean(drive) &&
  Array.isArray(applications) &&
  applications.some(
    (app) =>
      app &&
      (
        String(app.driveId) === String(drive.id) ||
        (app.driveCode && String(app.driveCode) === String(drive.driveCode))
      )
  );


  // Apply mutation
const applyMutation = useMutation({
  mutationFn: (data) => driveService.applyToDrive(id, data),

  onSuccess: (response) => {
    toast.success('Application submitted successfully');

    queryClient.invalidateQueries(['myApplications']);
    queryClient.invalidateQueries(['drives']);
    queryClient.invalidateQueries(['eligible-students', id]);

    // Redirect to the application detail page if applicationId is returned
    if (response?.applicationId) {
      navigate(`/student/applications?openApplication=${response.applicationId}&openDrive=${id}`);
    } else {
      navigate(`/student/applications?openDrive=${id}`);
    }
  },


  onError: (error) => {
    const message =
      error?.message ||
      error?.detail ||
      'Failed to submit application';

    toast.error(message);
  }
});


  if (isLoading) {
    return <Loading />;
  }

  if (!drive) {
    return (
      <Box sx={pageBackgroundStyle(theme)}>
        <Container sx={{ py: 4 }}>
          <Alert severity="error">Drive not found</Alert>
        </Container>
      </Box>
    );
  }

  // Check eligibility using profile data as source of truth
  const student = {
    branch: profile?.branch,
    cgpa: profile?.cgpa,
    backlogs: profile?.backlogs,
    year: profile?.year
  };

  const eligibility = checkEligibility(student, drive.eligibilityCriteria);
  const deadline = formatDeadline(drive.deadline);

  // Generate recommendation reasons
  const getRecommendationReasons = () => {
    const reasons = [];
    if (drive.ctc >= 10) reasons.push({ text: '💰 High CTC Package', color: 'success' });
    if (deadline.daysLeft <= 7) reasons.push({ text: '⏰ Ending Soon - Apply Now!', color: 'error' });
    const hasSkillMatch = profile?.skills?.some(skill => 
      drive.role?.toLowerCase().includes(skill.toLowerCase())
    );
    if (hasSkillMatch) reasons.push({ text: '✨ Your Skills Match This Role', color: 'primary' });
    if (student.cgpa >= (drive.eligibilityCriteria?.minCGPA || 0) + 1) {
      reasons.push({ text: '🎯 Your Profile Exceeds Requirements', color: 'info' });
    }
    if (eligibility.isEligible && !isApplied) {
      reasons.push({ text: '✅ You Are Eligible - Don\'t Miss Out!', color: 'success' });
    }
    return reasons;
  };

  const recommendationReasons = getRecommendationReasons();

  const handleApply = () => {
    if (!eligibility.isEligible) {
      toast.error('You are not eligible for this drive');
      return;
    }
    if (drive.isExpired) {
      toast.error('This drive has expired');
      return;
    }
    setApplyModalOpen(true);
  };

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    toast.success('Link copied to clipboard!');
  };

  return (
    <Box sx={pageBackgroundStyle(theme)}>
    <Container maxWidth="lg" sx={{ py: 4 }}>
      {/* Breadcrumbs */}
      <Breadcrumbs sx={{ mb: 3 }}>
        <Link color="inherit" onClick={() => navigate('/student/drives')} sx={{ cursor: 'pointer' }}>
          Placement Drives
        </Link>
        <Typography color="text.primary">{drive.company}</Typography>
      </Breadcrumbs>

      {/* Company Header with Share Button */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Business sx={{ fontSize: 48, color: 'primary.main' }} />
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 700 }}>
              {drive.company}
            </Typography>
            <Typography variant="h6" color="text.secondary">
              {drive.role}
            </Typography>
          </Box>
        </Box>
        <Button
          startIcon={<Share />}
          onClick={handleShare}
          variant="outlined"
        >
          Share
        </Button>
      </Box>

      {/* Tabs */}
      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
        <Tabs value={currentTab} onChange={(e, v) => setCurrentTab(v)}>
          <Tab 
            icon={<Description />} 
            iconPosition="start" 
            label="Overview" 
          />
          <Tab 
            icon={<PeopleAlt />} 
            iconPosition="start" 
            label="Students & Process" 
          />
        </Tabs>
      </Box>

      {/* Tab Content */}
      {currentTab === 0 && (
        /* Overview Tab */
        <Box>
      <Paper sx={{ ...elevatedSurfaceStyle(theme), p: 4, mb: 3 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3, flexWrap: 'wrap', gap: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Business sx={{ fontSize: 48, color: 'primary.main' }} />
            <Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                <Typography variant="h4" sx={{ fontWeight: 700 }}>
                  {drive.company}
                </Typography>
                <StatusChip 
                  status={drive.isExpired ? 'rejected' : deadline.daysLeft <= 2 ? 'interview' : 'applied'} 
                  size="small" 
                />
              </Box>
              <Typography variant="h6" color="text.secondary">
                {drive.role}
              </Typography>
              <Box sx={{ mt: 1 }}>
                <SimilarStudentsChip count={driveStats?.totalApplications || Math.floor(Math.random() * 150) + 20} />
              </Box>
            </Box>
          </Box>
          <Button
            startIcon={<Share />}
            onClick={handleShare}
            variant="outlined"
          >
            Share
          </Button>
        </Box>

        {/* Quick Info */}
        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid size={{ xs: 12, sm: 4 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <LocationOn color="action" />
              <Box>
                <Typography variant="caption" color="text.secondary">Location</Typography>
                <Typography variant="body1">
                  {Array.isArray(drive.location) ? drive.location.join(', ') : drive.location}
                </Typography>
              </Box>
            </Box>
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <CalendarToday color="action" />
              <Box sx={{ width: '100%' }}>
                <Typography variant="caption" color="text.secondary">Deadline</Typography>
                <DeadlineProgressBar deadline={drive.deadline} />
              </Box>
            </Box>
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <CalendarToday color="action" />
              <Box>
                <Typography variant="caption" color="text.secondary">Posted On</Typography>
                <Typography variant="body1">{formatDate(drive.postedDate)}</Typography>
              </Box>
            </Box>
          </Grid>
        </Grid>

        {/* CTC Section */}
        <Card variant="outlined" sx={{ mb: 3, bgcolor: 'primary.lighter' }}>
          <CardContent>
            <Typography variant="h4" color="primary" sx={{ fontWeight: 700, mb: 1 }}>
              ₹{drive.ctc} LPA
            </Typography>
            {drive.ctcBreakdown && (
              <Stack direction="row" spacing={2}>
                <Chip label={`Base: ₹${drive.ctcBreakdown.base}L`} size="small" />
                <Chip label={`Bonus: ₹${drive.ctcBreakdown.bonus}L`} size="small" />
                {drive.ctcBreakdown.stocks > 0 && (
                  <Chip label={`Stocks: ₹${drive.ctcBreakdown.stocks}L`} size="small" />
                )}
              </Stack>
            )}
          </CardContent>
        </Card>

        {/* Why This Drive is Recommended */}
        {recommendationReasons.length > 0 && (
          <Alert severity="info" sx={{ mb: 3 }} icon={false}>
            <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
              🎯 Why We Recommend This Drive:
            </Typography>
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
              {recommendationReasons.map((reason, index) => (
                <Chip 
                  key={index}
                  label={reason.text} 
                  size="small" 
                  color={reason.color}
                  sx={{ fontWeight: 500 }}
                />
              ))}
            </Stack>
          </Alert>
        )}

        {/* Eligibility Status */}
        <Box sx={{ mb: 3 }}>
          <EligibilityBadge eligible={eligibility.isEligible} />
          {!eligibility.isEligible && (
            <Alert severity="warning" sx={{ mt: 2 }}>
              <Typography variant="subtitle2" gutterBottom>You are not eligible because:</Typography>
              <ul style={{ margin: 0, paddingLeft: 20 }}>
                {(eligibility.reasons ?? []).map((reason, index) => (
                  <li key={`reason-${index}-${reason.substring(0, 10)}`}>{reason}</li>
                ))}
              </ul>
            </Alert>
          )}
        </Box>

        {/* Apply Button */}
        {isApplied ? (
          <Button
            variant="contained"
            size="large"
            fullWidth
            startIcon={<CheckCircle />}
            color="success"
            onClick={() => navigate('/student/applications')}
          >
            Application Submitted - View Status
          </Button>
        ) : (
          <Button
            variant="contained"
            size="large"
            fullWidth
            disabled={!eligibility.isEligible || drive.isExpired}
            onClick={handleApply}
            endIcon={<ArrowForward />}
          >
            {drive.isExpired ? 'Drive Expired' : 'Apply Now'}
          </Button>
        )}
      </Paper>

      <Grid container spacing={3}>
        {/* Job Description */}
        <Grid size={{ xs: 12, md: 8 }}>
          <Paper sx={{ ...elevatedSurfaceStyle(theme), p: 3, mb: 3 }}>
            <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Description color="primary" />
              Job Description
            </Typography>
            <Divider sx={{ mb: 2 }} />
            <Typography variant="body1" sx={{ whiteSpace: 'pre-line', lineHeight: 1.8 }}>
              {drive.description}
            </Typography>
          </Paper>

          {/* Selection Process */}
          <Paper sx={{ ...elevatedSurfaceStyle(theme), p: 3 }}>
            <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <TimelineIcon color="primary" />
              Selection Process
            </Typography>
            <Divider sx={{ mb: 2 }} />
            <List>
              {normalizeSelectionProcess(drive.selectionProcess).map((step, index) => (
                <ListItem key={`step-${index}-${step.substring(0, 10)}`}>
                  <ListItemIcon>
                    <Chip label={index + 1} color="primary" size="small" />
                  </ListItemIcon>
                  <ListItemText primary={step} />
                </ListItem>
              ))}
            </List>
          </Paper>
        </Grid>

        {/* Sidebar */}
        <Grid size={{ xs: 12, md: 4 }}>
          {/* Eligibility Criteria */}
          <Paper sx={{ ...elevatedSurfaceStyle(theme), p: 3, mb: 3 }}>
            <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <School color="primary" />
              Eligibility Criteria
            </Typography>
            <Divider sx={{ mb: 2 }} />
            <List dense>
              <ListItem>
                <ListItemText
                  primary="Branches"
                  secondary={(drive.eligibilityCriteria?.branches ?? []).join(', ')}
                />
              </ListItem>
              <ListItem>
                <ListItemText
                  primary="Minimum CGPA"
                  secondary={drive.eligibilityCriteria?.minCGPA ?? '—'}
                />
              </ListItem>
              <ListItem>
                <ListItemText
                  primary="Backlogs Allowed"
                  secondary={drive.eligibilityCriteria?.maxBacklogs ?? '—'}
                />
              </ListItem>
              <ListItem>
                <ListItemText
                  primary="Year"
                  secondary={(drive.eligibilityCriteria?.year ?? []).join(', ')}
                />
              </ListItem>
            </List>
          </Paper>
        </Grid>
      </Grid>

      {/* Documents & Contact Section */}
      <Grid container spacing={3} sx={{ mt: 3, mb: 3 }}>
        {/* Documents Required */}
        <Grid size={{ xs: 12, lg: 6 }}>
          <Paper sx={{ ...elevatedSurfaceStyle(theme), p: 3, display: 'flex', flexDirection: 'column', minHeight: '300px' }}>
            <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Description color="primary" />
              Documents Required
            </Typography>
            <Divider sx={{ mb: 2 }} />
            <List dense sx={{ flex: 1 }}>
              {normalizeRequiredDocuments(drive.requiredDocuments).map((doc, index) => (
                <ListItem key={`doc-${index}-${doc.substring(0, 10)}`} sx={{ px: 0 }}>
                  <ListItemIcon>
                    <CheckCircle color="success" fontSize="small" />
                  </ListItemIcon>
                  <ListItemText primary={doc} />
                </ListItem>
              ))}
            </List>
          </Paper>
        </Grid>

        {/* Placement Contact - Who Announced This Drive */}
        {drive.contactPerson && (
          <Grid size={{ xs: 12, lg: 6 }}>
            <Paper sx={{ ...elevatedSurfaceStyle(theme), p: 3, display: 'flex', flexDirection: 'column', minHeight: '300px', bgcolor: 'primary.lighter' }}>
              <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Person color="primary" />
                Contact Placement Team
              </Typography>
              <Divider sx={{ mb: 2 }} />
              <Box sx={{ mb: 2 }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 0.5 }}>
                  {drive.contactPerson.name}
                </Typography>
                <Chip 
                  label={drive.contactPerson.role} 
                  size="small" 
                  color="primary" 
                  sx={{ mb: 1 }}
                />
                {drive.contactPerson.department && (
                  <Typography variant="caption" color="text.secondary" display="block">
                    {drive.contactPerson.department}
                  </Typography>
                )}
              </Box>
              <List dense sx={{ flex: 1 }}>
                <ListItem sx={{ px: 0 }}>
                  <ListItemIcon sx={{ minWidth: 40 }}>
                    <Email color="action" fontSize="small" />
                  </ListItemIcon>
                  <ListItemText
                    primary={
                      <a 
                        href={`mailto:${drive.contactPerson.email}`} 
                        style={{ textDecoration: 'none', color: 'inherit' }}
                      >
                        {drive.contactPerson.email}
                      </a>
                    }
                  />
                </ListItem>
                <ListItem sx={{ px: 0 }}>
                  <ListItemIcon sx={{ minWidth: 40 }}>
                    <Phone color="action" fontSize="small" />
                  </ListItemIcon>
                  <ListItemText
                    primary={
                      <a 
                        href={`tel:${drive.contactPerson.phone}`} 
                        style={{ textDecoration: 'none', color: 'inherit' }}
                      >
                        {drive.contactPerson.phone}
                      </a>
                    }
                  />
                </ListItem>
                {drive.contactPerson.officeHours && (
                  <ListItem sx={{ px: 0 }}>
                    <ListItemIcon sx={{ minWidth: 40 }}>
                      <Schedule color="action" fontSize="small" />
                    </ListItemIcon>
                    <ListItemText primary={drive.contactPerson.officeHours} />
                  </ListItem>
                )}
              </List>
              {drive.contactPerson.responsibilities && drive.contactPerson.responsibilities.length > 0 && (
                <Box sx={{ mt: 2, p: 1.5, bgcolor: 'background.paper', borderRadius: 1 }}>
                  <Typography variant="caption" sx={{ fontWeight: 600, display: 'block', mb: 0.5 }}>
                    Can help with:
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {drive.contactPerson.responsibilities.join(' • ')}
                  </Typography>
                </Box>
              )}
            </Paper>
          </Grid>
        )}
      </Grid>
        </Box>
      )}

      {/* Students & Process Tab */}
      {currentTab === 1 && (
        <Box>
          <Paper sx={{ ...elevatedSurfaceStyle(theme), p: 3, mb: 3 }}>
            <Typography variant="h6" gutterBottom>
              Selection Process Timeline
            </Typography>
            <Divider sx={{ mb: 2 }} />
            <List>
              {normalizeSelectionProcess(drive.selectionProcess).map((step, index) => (
                <ListItem key={`step-${index}`}>
                  <ListItemIcon>
                    <Chip label={index + 1} color="primary" size="small" />
                  </ListItemIcon>
                  <ListItemText primary={step} />
                </ListItem>
              ))}
            </List>
          </Paper>

          <Paper sx={{ ...elevatedSurfaceStyle(theme), p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Eligible Students Statistics
            </Typography>
            <Divider sx={{ mb: 2 }} />
            <Grid container spacing={2}>
              <Grid size={{ xs: 6, md: 3 }}>
                <Card sx={{ ...elevatedSurfaceStyle(theme), ...interactiveLiftStyle(theme) }}>
                  <CardContent>
                    <Typography variant="h4" color="primary">{driveStats?.totalApplications || 0}</Typography>
                    <Typography variant="caption">Total Applied</Typography>
                  </CardContent>
                </Card>
              </Grid>
              <Grid size={{ xs: 6, md: 3 }}>
                <Card sx={{ ...elevatedSurfaceStyle(theme), ...interactiveLiftStyle(theme) }}>
                  <CardContent>
                    <Typography variant="h4" color="success.main">{driveStats?.eligible || 0}</Typography>
                    <Typography variant="caption">Eligible Students</Typography>
                  </CardContent>
                </Card>
              </Grid>
              <Grid size={{ xs: 6, md: 3 }}>
                <Card sx={{ ...elevatedSurfaceStyle(theme), ...interactiveLiftStyle(theme) }}>
                  <CardContent>
                    <Typography variant="h4" color="info.main">{driveStats?.shortlisted || 0}</Typography>
                    <Typography variant="caption">Shortlisted</Typography>
                  </CardContent>
                </Card>
              </Grid>
              <Grid size={{ xs: 6, md: 3 }}>
                <Card sx={{ ...elevatedSurfaceStyle(theme), ...interactiveLiftStyle(theme) }}>
                  <CardContent>
                    <Typography variant="h4" color="warning.main">{driveStats?.pending || 0}</Typography>
                    <Typography variant="caption">In Progress</Typography>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>
          </Paper>
        </Box>
      )}



      {/* Apply Modal */}
      <ApplyModal
        open={applyModalOpen}
        onClose={() => setApplyModalOpen(false)}
        drive={drive}
        onApply={(data) => applyMutation.mutate(data)}
        isLoading={applyMutation.isPending}
      />
    </Container>
    </Box>
  );
};

export default DriveDetail;
