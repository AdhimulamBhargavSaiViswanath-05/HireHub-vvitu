import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Container,
  Box,
  Paper,
  Typography,
  Button,
  Grid,
  Chip,
  Stack,
  Divider,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  Tabs,
  Tab,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Avatar,
  Badge,
  LinearProgress,
  Card,
  CardContent,
  CircularProgress,
  useTheme
} from '@mui/material';
import {
  Timeline,
  TimelineItem,
  TimelineSeparator,
  TimelineConnector,
  TimelineContent,
  TimelineDot,
  TimelineOppositeContent
} from '@mui/lab';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import EditIcon from '@mui/icons-material/Edit';
import SendIcon from '@mui/icons-material/Send';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import EmailIcon from '@mui/icons-material/Email';
import PhoneIcon from '@mui/icons-material/Phone';
import PersonIcon from '@mui/icons-material/Person';
import DescriptionIcon from '@mui/icons-material/Description';
import AnnouncementIcon from '@mui/icons-material/Announcement';
import ScheduleIcon from '@mui/icons-material/Schedule';
import InfoIcon from '@mui/icons-material/Info';
import PostAddIcon from '@mui/icons-material/PostAdd';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import PendingIcon from '@mui/icons-material/HourglassEmpty';
import RejectIcon from '@mui/icons-material/Close';
import GroupIcon from '@mui/icons-material/Group';
import PeopleIcon from '@mui/icons-material/People';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import WorkIcon from '@mui/icons-material/Work';
import CodeIcon from '@mui/icons-material/Code';
import StarIcon from '@mui/icons-material/Star';
import WarningIcon from '@mui/icons-material/Warning';
import toast from 'react-hot-toast';
import {
  getNotificationById,
  addNotificationUpdate,
  sendNotificationToStudents,
  getNotificationApplicants,
  getNotificationStats,
  updateApplicantStatus,
  changeNotificationStatus
} from '../../services/jobNotificationService';
import { pageBackgroundStyle, elevatedSurfaceStyle } from '../../theme/designSystem';

const JobNotificationDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const theme = useTheme();
  const [notification, setNotification] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [applicants, setApplicants] = useState([]);
  const [isLoadingApplicants, setIsLoadingApplicants] = useState(false);
  
  // Stats state
  const [stats, setStats] = useState({
    totalEligible: 0,
    totalApplied: 0,
    pendingApplications: 0,
    statusBreakdown: {
      applied: 0,
      shortlisted: 0,
      interview: 0,
      selected: 0,
      rejected: 0
    }
  });
  const [isLoadingStats, setIsLoadingStats] = useState(false);
  
  // Fetch notification details
  useEffect(() => {
    const fetchNotification = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const data = await getNotificationById(id);
        // Backend returns {success: true, data: {...}}, extract the actual notification
        setNotification(data.data || data);
      } catch (err) {
        setError(err.message || 'Failed to load notification');
        toast.error(`Failed to load notification: ${err.message}`);
      } finally {
        setIsLoading(false);
      }
    };

    if (id) {
      fetchNotification();
    }
  }, [id]);
  
  // Tab state
  const [currentTab, setCurrentTab] = useState(0);

  // State for Send Notification Dialog
  const [notificationDialogOpen, setNotificationDialogOpen] = useState(false);
  const [messageTitle, setMessageTitle] = useState('');
  const [messageContent, setMessageContent] = useState('');
  const [recipientType, setRecipientType] = useState('all'); // 'all', 'eligible', 'applied'

  // State for Post Update Dialog
  const [updateDialogOpen, setUpdateDialogOpen] = useState(false);
  const [updateTitle, setUpdateTitle] = useState('');
  const [updateDescription, setUpdateDescription] = useState('');
  const [updateType, setUpdateType] = useState('announcement');

  // Students & Process tab filters and sorting
  const [filterBranch, setFilterBranch] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all'); // all, applied, not-applied
  const [sortBy, setSortBy] = useState('name'); // name, cgpa, rollNo, appliedDate
  const [sortOrder, setSortOrder] = useState('asc'); // asc, desc
  const [searchQuery, setSearchQuery] = useState('');

  // Real student data from backend - applicants for this notification
  const [eligibleStudents, setEligibleStudents] = useState([]);

  // Fetch applicants for this notification
  useEffect(() => {
    const fetchApplicants = async () => {
      if (!id) return;
      
      setIsLoadingApplicants(true);
      try {
        const response = await getNotificationApplicants(id);
        // Backend returns {success: true, data: {applicants: [], total: number}}
        const responseData = response.data || response;
        const applicantsData = responseData.applicants || [];
        
        // Transform backend data to match frontend structure
        const transformedData = applicantsData.map(app => ({
          id: app.id,
          rollNo: app.rollNo,
          name: app.studentName,
          cgpa: app.cgpa || 0,
          branch: app.branch || 'N/A',
          email: app.email,
          phone: app.phone || 'N/A',
          status: app.status, // pending, shortlisted, selected, rejected
          applied: true, // All records from /applicants are applied students
          appliedDate: app.appliedDate,
          currentRound: app.currentRound || 'Applied',
          roundStatus: {} // Backend doesn't track detailed round status yet
        }));
        
        setEligibleStudents(transformedData);
        setApplicants(transformedData);
      } catch (err) {
        console.error('Failed to fetch applicants:', err);
        toast.error('Failed to load applicants data');
        setEligibleStudents([]);
      } finally {
        setIsLoadingApplicants(false);
      }
    };

    fetchApplicants();
  }, [id]);

  // Fetch notification statistics
  useEffect(() => {
    const fetchStats = async () => {
      if (!id) return;
      
      setIsLoadingStats(true);
      try {
        const response = await getNotificationStats(id);
        const statsData = response.data || response;
        setStats(statsData);
      } catch (err) {
        console.error('Failed to fetch stats:', err);
        // Keep default stats on error
      } finally {
        setIsLoadingStats(false);
      }
    };

    fetchStats();
  }, [id]);

  // Show loading state
  if (isLoading) {
    return (
      <Box sx={pageBackgroundStyle(theme)}>
        <Container maxWidth="lg" sx={{ py: 4, display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
          <Box sx={{ textAlign: 'center' }}>
            <CircularProgress size={60} />
            <Typography variant="h6" sx={{ mt: 2 }}>
              Loading notification details...
            </Typography>
          </Box>
        </Container>
      </Box>
    );
  }

  // Show error state
  if (error || !notification) {
    return (
      <Box sx={pageBackgroundStyle(theme)}>
        <Container maxWidth="lg" sx={{ py: 4 }}>
          <Paper sx={{ p: 4, textAlign: 'center', ...elevatedSurfaceStyle(theme) }}>
            <Typography variant="h5" color="error">
              {error || 'Job Notification Not Found'}
            </Typography>
            <Button
              startIcon={<ArrowBackIcon />}
              onClick={() => navigate('/cdc/jobs')}
              sx={{ mt: 2 }}
            >
              Back to Notifications
            </Button>
          </Paper>
        </Container>
      </Box>
    );
  }

  const handleOpenNotificationDialog = () => {
    setNotificationDialogOpen(true);
  };

  const handleCloseNotificationDialog = () => {
    setNotificationDialogOpen(false);
    setMessageTitle('');
    setMessageContent('');
    setRecipientType('all');
  };

  const handleSendNotification = async () => {
    if (!messageTitle || !messageContent) {
      toast.error('Please fill in all message fields');
      return;
    }
    const recipientText = recipientType === 'all' ? 'all students' : 
                         recipientType === 'eligible' ? 'eligible students' : 
                         'applied students';
    
    try {
      await sendNotificationToStudents(id, {
        subject: messageTitle,
        message: messageContent,
        recipientType
      });
      toast.success(`Notification sent to ${recipientText} successfully!`, {
        icon: '📧',
        duration: 3000
      });
      handleCloseNotificationDialog();
    } catch (err) {
      toast.error(`Failed to send notification: ${err.message}`);
    }
  };

  const handleStatusChange = async (newStatus) => {
    try {
      await changeNotificationStatus(id, newStatus);
      setNotification(prev => ({ ...prev, status: newStatus }));
      toast.success(`Status updated to ${newStatus}`);
    } catch (err) {
      toast.error(`Failed to update status: ${err.message}`);
    }
  };

  const handleOpenUpdateDialog = () => {
    setUpdateDialogOpen(true);
  };

  const handleCloseUpdateDialog = () => {
    setUpdateDialogOpen(false);
    setUpdateTitle('');
    setUpdateDescription('');
    setUpdateType('announcement');
  };

  const handlePostUpdate = async () => {
    if (!updateTitle || !updateDescription) {
      toast.error('Please fill in all fields');
      return;
    }
    
    try {
      const newUpdate = {
        title: updateTitle,
        description: updateDescription,
        postedBy: notification.cdcMember,
        type: updateType
      };
      
      await addNotificationUpdate(id, newUpdate);
      
      // Update local state
      setNotification(prev => ({
        ...prev,
        updates: [...(prev.updates || []), { ...newUpdate, timestamp: new Date().toISOString() }]
      }));
      
      toast.success('Update posted successfully!');
      handleCloseUpdateDialog();
    } catch (err) {
      toast.error(`Failed to post update: ${err.message}`);
    }
  };

  const getUpdateIcon = (type) => {
    switch (type) {
      case 'announcement':
        return <AnnouncementIcon />;
      case 'deadline_change':
        return <ScheduleIcon />;
      case 'status_change':
        return <InfoIcon />;
      case 'result':
        return <PostAddIcon />;
      default:
        return <AnnouncementIcon />;
    }
  };

  const getUpdateColor = (type) => {
    switch (type) {
      case 'announcement':
        return 'primary';
      case 'deadline_change':
        return 'warning';
      case 'status_change':
        return 'info';
      case 'result':
        return 'success';
      default:
        return 'primary';
    }
  };

  const getRelativeTime = (timestamp) => {
    const now = new Date();
    const updateTime = new Date(timestamp);
    const diffMs = now - updateTime;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} ${diffMins === 1 ? 'minute' : 'minutes'} ago`;
    if (diffHours < 24) return `${diffHours} ${diffHours === 1 ? 'hour' : 'hours'} ago`;
    if (diffDays < 7) return `${diffDays} ${diffDays === 1 ? 'day' : 'days'} ago`;
    
    // For older updates, return formatted date
    return updateTime.toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  // All students from backend are applied students (from /applicants endpoint)
  const appliedStudents = eligibleStudents;
  const notAppliedStudents = []; // Backend doesn't track individual non-applied students

  // Get stats for display
  const totalEligibleCount = stats.totalEligible;
  const totalAppliedCount = stats.totalApplied;
  const pendingApplicationsCount = stats.pendingApplications;

  const handleTabChange = (event, newValue) => {
    setCurrentTab(newValue);
  };

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      {/* Rejection Reason Banner */}
      {notification.status === 'Rejected' && notification.rejectionReason && (
        <Alert 
          severity="error" 
          icon={<WarningIcon />}
          sx={{ mb: 3 }}
        >
          <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
            Drive Rejected by CDC Director
          </Typography>
          <Typography variant="body2" sx={{ mb: 1 }}>
            <strong>Reason:</strong> {notification.rejectionReason}
          </Typography>
          <Typography variant="body2">
            Please edit the drive details based on the feedback above and resubmit for approval.
          </Typography>
        </Alert>
      )}

      {/* Gradient Hero Section */}
      <Box
        sx={{
          background: (theme) => theme.palette.mode === 'dark'
            ? 'linear-gradient(135deg, rgba(96, 165, 250, 0.15) 0%, rgba(52, 211, 153, 0.15) 100%)'
            : 'linear-gradient(135deg, #1B365D 0%, #2C5F8D 100%)',
          borderRadius: 3,
          p: 4,
          mb: 3,
          position: 'relative',
          overflow: 'hidden',
          boxShadow: (theme) => theme.palette.mode === 'dark'
            ? '0 8px 32px rgba(0, 0, 0, 0.4)'
            : '0 8px 32px rgba(27, 54, 93, 0.4)',
          '&::before': {
            content: '""',
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: (theme) => theme.palette.mode === 'dark'
              ? 'radial-gradient(circle at 50% 50%, rgba(96, 165, 250, 0.1) 0%, transparent 50%)'
              : 'radial-gradient(circle at 50% 50%, rgba(255, 255, 255, 0.1) 0%, transparent 50%)',
            pointerEvents: 'none'
          }
        }}
      >
        <Box sx={{ position: 'relative', zIndex: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 3 }}>
            <Box
              sx={{
                width: 80,
                height: 80,
                borderRadius: '50%',
                background: (theme) => theme.palette.mode === 'dark'
                  ? 'rgba(96, 165, 250, 0.2)'
                  : 'rgba(255, 255, 255, 0.25)',
                backdropFilter: 'blur(10px)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: (theme) => theme.palette.mode === 'dark'
                  ? '2px solid rgba(96, 165, 250, 0.3)'
                  : '2px solid rgba(255, 255, 255, 0.3)',
                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)'
              }}
            >
              <DescriptionIcon sx={{ fontSize: 40, color: '#fff' }} />
            </Box>
            <Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
                <Typography variant="h4" sx={{ fontWeight: 700, color: '#fff' }}>
                  {notification.jobRole}
                </Typography>
                <Chip 
                  label={notification.status} 
                  color={notification.status === 'Active' ? 'success' : 'error'}
                  sx={{ 
                    bgcolor: 'rgba(255, 255, 255, 0.2)',
                    color: '#fff',
                    fontWeight: 600
                  }}
                />
              </Box>
              <Typography variant="body1" sx={{ color: 'rgba(255, 255, 255, 0.9)' }}>
                {notification.company} • {notification.location}
              </Typography>
              <Box sx={{ mt: 1.5, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                <Chip label={`Eligible: ${isLoadingStats ? '...' : totalEligibleCount}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
                <Chip label={`Applied: ${isLoadingStats ? '...' : totalAppliedCount}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
                <Chip label={`Pending: ${isLoadingStats ? '...' : pendingApplicationsCount}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
                <Chip label={`Rejected: ${isLoadingStats ? '...' : (stats.statusBreakdown?.rejected || 0)}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
              </Box>
            </Box>
          </Box>
          <Stack direction="row" spacing={1.5} flexWrap="wrap">
            <Button
              variant="outlined"
              startIcon={<ArrowBackIcon />}
              onClick={() => navigate('/cdc/jobs')}
              sx={{
                color: '#fff',
                borderColor: 'rgba(255, 255, 255, 0.3)',
                '&:hover': {
                  borderColor: 'rgba(255, 255, 255, 0.5)',
                  bgcolor: 'rgba(255, 255, 255, 0.1)'
                }
              }}
            >
              Back
            </Button>
            <Button
              variant="outlined"
              startIcon={<EditIcon />}
              onClick={() => navigate(`/cdc/edit-job-notification/${id}`)}
              sx={{
                color: '#fff',
                borderColor: 'rgba(255, 255, 255, 0.3)',
                '&:hover': {
                  borderColor: 'rgba(255, 255, 255, 0.5)',
                  bgcolor: 'rgba(255, 255, 255, 0.1)'
                }
              }}
            >
              Edit
            </Button>
            <Button
              variant={notification.status === 'Active' ? 'outlined' : 'contained'}
              startIcon={<CheckCircleIcon />}
              onClick={() => handleStatusChange('Active')}
              disabled={notification.status === 'Active'}
              sx={{
                color: notification.status === 'Active' ? 'rgba(255, 255, 255, 0.5)' : '#fff',
                borderColor: 'rgba(255, 255, 255, 0.3)',
                bgcolor: notification.status === 'Active' ? 'transparent' : 'rgba(76, 175, 80, 0.3)',
                '&:hover': {
                  borderColor: 'rgba(255, 255, 255, 0.5)',
                  bgcolor: notification.status === 'Active' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(76, 175, 80, 0.4)'
                },
                '&.Mui-disabled': {
                  color: 'rgba(255, 255, 255, 0.3)',
                  borderColor: 'rgba(255, 255, 255, 0.2)'
                }
              }}
            >
              Activate
            </Button>
            <Button
              variant={notification.status === 'Closed' ? 'outlined' : 'contained'}
              startIcon={<CancelIcon />}
              onClick={() => handleStatusChange('Closed')}
              disabled={notification.status === 'Closed'}
              sx={{
                color: notification.status === 'Closed' ? 'rgba(255, 255, 255, 0.5)' : '#fff',
                borderColor: 'rgba(255, 255, 255, 0.3)',
                bgcolor: notification.status === 'Closed' ? 'transparent' : 'rgba(244, 67, 54, 0.3)',
                '&:hover': {
                  borderColor: 'rgba(255, 255, 255, 0.5)',
                  bgcolor: notification.status === 'Closed' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(244, 67, 54, 0.4)'
                },
                '&.Mui-disabled': {
                  color: 'rgba(255, 255, 255, 0.3)',
                  borderColor: 'rgba(255, 255, 255, 0.2)'
                }
              }}
            >
              Close
            </Button>
            <Button
              variant="contained"
              startIcon={<SendIcon />}
              onClick={handleOpenNotificationDialog}
              sx={{
                bgcolor: 'rgba(255, 255, 255, 0.2)',
                backdropFilter: 'blur(10px)',
                color: '#fff',
                border: '1px solid rgba(255, 255, 255, 0.3)',
                '&:hover': {
                  bgcolor: 'rgba(255, 255, 255, 0.3)',
                }
              }}
            >
              Send Notification
            </Button>
            <Button
              variant="contained"
              startIcon={<PostAddIcon />}
              onClick={handleOpenUpdateDialog}
              sx={{
                bgcolor: 'rgba(156, 39, 176, 0.3)',
                backdropFilter: 'blur(10px)',
                color: '#fff',
                border: '1px solid rgba(255, 255, 255, 0.3)',
                '&:hover': {
                  bgcolor: 'rgba(156, 39, 176, 0.4)',
                }
              }}
            >
              Post Update
            </Button>
          </Stack>
        </Box>
      </Box>

      {/* Horizontal Tabs */}
      <Paper elevation={2} sx={{ mb: 3 }}>
        <Tabs 
          value={currentTab} 
          onChange={handleTabChange}
          variant="scrollable"
          scrollButtons="auto"
          sx={{
            borderBottom: 1,
            borderColor: 'divider',
            '& .MuiTab-root': {
              textTransform: 'none',
              fontWeight: 600,
              fontSize: '0.95rem',
              minHeight: 64
            }
          }}
        >
          <Tab label="Overview" />
          <Tab label="Students & Process" />
          <Tab label={`Updates (${notification.updates?.length || 0})`} />
        </Tabs>
      </Paper>

      {/* Tab Content */}
      {currentTab === 0 && (
        <>
          {/* Job Details Cards */}
          <Grid container spacing={3}>
            <Grid item xs={12} md={6}>
              <Paper elevation={2} sx={{ p: 3, height: '100%' }}>
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                  <WorkIcon color="primary" />
                  Job Information
                </Typography>
                <Divider sx={{ mb: 2 }} />
                <Stack spacing={2.5}>
                  <Box>
                    <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                      JOB TYPE
                    </Typography>
                    <Typography variant="body1" sx={{ mt: 0.5 }}>
                      {notification.jobType}
                    </Typography>
                  </Box>
                  <Box>
                    <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                      SALARY RANGE
                    </Typography>
                    <Typography variant="body1" sx={{ mt: 0.5, color: 'success.main', fontWeight: 600 }}>
                      {notification.salaryRange}
                    </Typography>
                  </Box>
                  <Box>
                    <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                      LOCATION
                    </Typography>
                    <Typography variant="body1" sx={{ mt: 0.5 }}>
                      {notification.location}
                    </Typography>
                  </Box>
                  <Box>
                    <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                      APPLICATION DEADLINE
                    </Typography>
                    <Typography variant="body1" sx={{ mt: 0.5, color: 'error.main', fontWeight: 600 }}>
                      {new Date(notification.applicationDeadline).toLocaleDateString('en-IN', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                    </Typography>
                  </Box>
                </Stack>
              </Paper>
            </Grid>

            <Grid item xs={12} md={6}>
              <Paper elevation={2} sx={{ p: 3, height: '100%' }}>
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                  <PersonIcon color="primary" />
                  CDC Details
                </Typography>
                <Divider sx={{ mb: 2 }} />
                <Stack spacing={2.5}>
                  <Box>
                    <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                      MEMBER IN-CHARGE
                    </Typography>
                    <Typography variant="body1" sx={{ mt: 0.5 }}>
                      {notification.cdcMember}
                    </Typography>
                  </Box>
                  <Box>
                    <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                      SELECTION PROCESS
                    </Typography>
                    <Stack direction="row" flexWrap="wrap" gap={0.5} sx={{ mt: 0.5 }}>
                      {(typeof notification.selectionProcess === 'string' 
                        ? notification.selectionProcess.split('→') 
                        : Array.isArray(notification.selectionProcess) 
                        ? notification.selectionProcess 
                        : []).map((round, index) => (
                        <Chip key={index} label={typeof round === 'string' ? round.trim() : round} size="small" color="primary" />
                      ))}
                    </Stack>
                  </Box>
                </Stack>
              </Paper>
            </Grid>

            <Grid item xs={12}>
              <Paper elevation={2} sx={{ p: 3 }}>
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                  <DescriptionIcon color="primary" />
                  Job Description
                </Typography>
                <Divider sx={{ mb: 2 }} />
                <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.7 }}>
                  {notification.jobDescription}
                </Typography>
              </Paper>
            </Grid>

            <Grid item xs={12}>
              <Paper elevation={2} sx={{ p: 3 }}>
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                  <CheckCircleIcon color="primary" />
                  Eligibility Criteria
                </Typography>
                <Divider sx={{ mb: 2 }} />
                {typeof notification.eligibilityCriteria === 'object' && notification.eligibilityCriteria !== null ? (
                  <Box sx={{ lineHeight: 1.7 }}>
                    {notification.eligibilityCriteria.branches && (
                      <Typography variant="body1" sx={{ mb: 1 }}>
                        <strong>Branches:</strong> {Array.isArray(notification.eligibilityCriteria.branches) 
                          ? notification.eligibilityCriteria.branches.join(', ') 
                          : notification.eligibilityCriteria.branches}
                      </Typography>
                    )}
                    {notification.eligibilityCriteria.minCGPA !== undefined && (
                      <Typography variant="body1" sx={{ mb: 1 }}>
                        <strong>Minimum CGPA:</strong> {notification.eligibilityCriteria.minCGPA}
                      </Typography>
                    )}
                    {notification.eligibilityCriteria.maxBacklogs !== undefined && (
                      <Typography variant="body1" sx={{ mb: 1 }}>
                        <strong>Maximum Backlogs:</strong> {notification.eligibilityCriteria.maxBacklogs}
                      </Typography>
                    )}
                  </Box>
                ) : (
                  <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.7 }}>
                    {notification.eligibilityCriteria || 'No eligibility criteria specified'}
                  </Typography>
                )}
              </Paper>
            </Grid>

            <Grid item xs={12} md={6}>
              <Paper elevation={2} sx={{ p: 3, height: '100%' }}>
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                  <CodeIcon color="primary" />
                  Required Skills
                </Typography>
                <Divider sx={{ mb: 2 }} />
                <Stack direction="row" flexWrap="wrap" gap={1}>
                  {notification.requiredSkills?.map((skill, index) => (
                    <Chip key={index} label={skill} color="primary" variant="outlined" />
                  ))}
                </Stack>
              </Paper>
            </Grid>

            <Grid item xs={12} md={6}>
              <Paper elevation={2} sx={{ p: 3, height: '100%' }}>
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                  <StarIcon color="primary" />
                  Benefits & Perks
                </Typography>
                <Divider sx={{ mb: 2 }} />
                <Stack direction="row" flexWrap="wrap" gap={1}>
                  {notification.benefits?.map((benefit, index) => (
                    <Chip key={index} label={benefit} color="success" variant="outlined" />
                  ))}
                </Stack>
              </Paper>
            </Grid>
          </Grid>
        </>
      )}

      {currentTab === 1 && (
        /* Students & Process Tab */
        <Paper elevation={2} sx={{ p: 3 }}>
          <Typography variant="h5" gutterBottom sx={{ fontWeight: 600, mb: 3, display: 'flex', alignItems: 'center', gap: 1 }}>
            <GroupIcon color="primary" />
            Students & Selection Process
          </Typography>

          {/* Selection Process Overview */}
          <Paper elevation={1} sx={{ p: 2, mb: 3, bgcolor: 'primary.50' }}>
            <Typography variant="subtitle2" color="text.secondary" gutterBottom>
              Selection Process Stages
            </Typography>
            <Stack direction="row" spacing={1} flexWrap="wrap" sx={{ mt: 1 }}>
              {(typeof notification.selectionProcess === 'string' 
                ? notification.selectionProcess.split('→') 
                : Array.isArray(notification.selectionProcess) 
                ? notification.selectionProcess 
                : []).map((round, index) => (
                <Chip 
                  key={index} 
                  label={typeof round === 'string' ? round.trim() : round} 
                  size="small" 
                  color="primary" 
                  variant="outlined"
                />
              ))}
            </Stack>
          </Paper>

          {/* Filters and Search */}
          <Paper elevation={1} sx={{ p: 2, mb: 3 }}>
            <Grid container spacing={2} alignItems="center">
              <Grid item xs={12} sm={3}>
                <TextField
                  fullWidth
                  size="small"
                  placeholder="Search by name or roll no..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </Grid>
              <Grid item xs={12} sm={2}>
                <FormControl fullWidth size="small">
                  <InputLabel>Application Status</InputLabel>
                  <Select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    label="Application Status"
                  >
                    <MenuItem value="all">All Students</MenuItem>
                    <MenuItem value="applied">Applied Only</MenuItem>
                    <MenuItem value="not-applied">Not Applied</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={2}>
                <FormControl fullWidth size="small">
                  <InputLabel>Branch</InputLabel>
                  <Select
                    value={filterBranch}
                    onChange={(e) => setFilterBranch(e.target.value)}
                    label="Branch"
                  >
                    <MenuItem value="all">All Branches</MenuItem>
                    <MenuItem value="CSE">CSE</MenuItem>
                    <MenuItem value="IT">IT</MenuItem>
                    <MenuItem value="ECE">ECE</MenuItem>
                    <MenuItem value="EEE">EEE</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={2}>
                <FormControl fullWidth size="small">
                  <InputLabel>Sort By</InputLabel>
                  <Select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    label="Sort By"
                  >
                    <MenuItem value="name">Name</MenuItem>
                    <MenuItem value="rollNo">Roll No</MenuItem>
                    <MenuItem value="cgpa">CGPA</MenuItem>
                    <MenuItem value="appliedDate">Applied Date</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={2}>
                <FormControl fullWidth size="small">
                  <InputLabel>Order</InputLabel>
                  <Select
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value)}
                    label="Order"
                  >
                    <MenuItem value="asc">Ascending</MenuItem>
                    <MenuItem value="desc">Descending</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={1}>
                <Button
                  fullWidth
                  variant="outlined"
                  size="small"
                  onClick={() => {
                    setSearchQuery('');
                    setFilterStatus('all');
                    setFilterBranch('all');
                    setSortBy('name');
                    setSortOrder('asc');
                  }}
                >
                  Reset
                </Button>
              </Grid>
            </Grid>
          </Paper>

          {/* Students by Round Accordions */}
          {(typeof notification.selectionProcess === 'string' 
            ? notification.selectionProcess.split('→') 
            : Array.isArray(notification.selectionProcess) 
            ? notification.selectionProcess 
            : []).map((roundName, roundIndex) => {
            const cleanRoundName = roundName.trim().replace(/^\d+\.\s*/, '');
            
            // Apply filters and search
            let filteredStudents = appliedStudents.filter(s => {
              const matchesSearch = searchQuery === '' || 
                s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                s.rollNo.toLowerCase().includes(searchQuery.toLowerCase());
              const matchesBranch = filterBranch === 'all' || s.branch === filterBranch;
              return matchesSearch && matchesBranch;
            });

            // Sort students
            filteredStudents.sort((a, b) => {
              let comparison = 0;
              if (sortBy === 'name') comparison = a.name.localeCompare(b.name);
              else if (sortBy === 'rollNo') comparison = a.rollNo.localeCompare(b.rollNo);
              else if (sortBy === 'cgpa') comparison = a.cgpa - b.cgpa;
              else if (sortBy === 'appliedDate') comparison = new Date(a.appliedDate) - new Date(b.appliedDate);
              return sortOrder === 'asc' ? comparison : -comparison;
            });

            const studentsInRound = filteredStudents.filter(s => 
              s.roundStatus && s.roundStatus[cleanRoundName] && s.roundStatus[cleanRoundName] !== 'not-attempted'
            );
            const studentsCleared = studentsInRound.filter(s => s.roundStatus[cleanRoundName] === 'cleared');
            const studentsInProgress = studentsInRound.filter(s => s.roundStatus[cleanRoundName] === 'in-progress');
            const studentsRejected = studentsInRound.filter(s => s.roundStatus[cleanRoundName] === 'rejected');

            return (
              <Accordion key={roundIndex} defaultExpanded={roundIndex === 0}>
                <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, width: '100%' }}>
                    <Avatar sx={{ bgcolor: 'primary.main', width: 36, height: 36 }}>
                      {roundIndex + 1}
                    </Avatar>
                    <Box sx={{ flex: 1 }}>
                      <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                        {cleanRoundName}
                      </Typography>
                    </Box>
                    <Stack direction="row" spacing={1}>
                      <Chip 
                        label={`${studentsCleared.length} Cleared`} 
                        size="small" 
                        color="success" 
                        icon={<CheckCircleIcon />}
                      />
                      <Chip 
                        label={`${studentsInProgress.length} In Progress`} 
                        size="small" 
                        color="warning" 
                        icon={<PlayArrowIcon />}
                      />
                      <Chip 
                        label={`${studentsRejected.length} Rejected`} 
                        size="small" 
                        color="error" 
                        icon={<RejectIcon />}
                      />
                    </Stack>
                  </Box>
                </AccordionSummary>
                <AccordionDetails>
                  <TableContainer>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>Roll No</TableCell>
                          <TableCell>Name</TableCell>
                          <TableCell>CGPA</TableCell>
                          <TableCell>Branch</TableCell>
                          <TableCell>Status</TableCell>
                          <TableCell>Contact</TableCell>
                          <TableCell>Actions</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {studentsInRound.map((student) => {
                          const status = student.roundStatus[cleanRoundName];
                          return (
                            <TableRow key={student.id}>
                              <TableCell>{student.rollNo}</TableCell>
                              <TableCell>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                  <PersonIcon fontSize="small" color="action" />
                                  {student.name}
                                </Box>
                              </TableCell>
                              <TableCell>
                                <Chip label={student.cgpa} size="small" color="primary" />
                              </TableCell>
                              <TableCell>{student.branch}</TableCell>
                              <TableCell>
                                <Chip 
                                  label={status} 
                                  size="small" 
                                  color={
                                    status === 'cleared' ? 'success' : 
                                    status === 'in-progress' ? 'warning' : 
                                    status === 'rejected' ? 'error' : 'default'
                                  }
                                  sx={{ textTransform: 'capitalize' }}
                                />
                              </TableCell>
                              <TableCell>
                                <Stack spacing={0.5}>
                                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                    <EmailIcon fontSize="small" color="action" />
                                    <Typography variant="caption">{student.email}</Typography>
                                  </Box>
                                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                    <PhoneIcon fontSize="small" color="action" />
                                    <Typography variant="caption">{student.phone}</Typography>
                                  </Box>
                                </Stack>
                              </TableCell>
                              <TableCell>
                                <Stack direction="row" spacing={0.5}>
                                  {status !== 'cleared' && (
                                    <Tooltip title="Mark as Cleared">
                                      <IconButton size="small" color="success">
                                        <CheckCircleIcon fontSize="small" />
                                      </IconButton>
                                    </Tooltip>
                                  )}
                                  {status !== 'rejected' && (
                                    <Tooltip title="Mark as Rejected">
                                      <IconButton size="small" color="error">
                                        <CancelIcon fontSize="small" />
                                      </IconButton>
                                    </Tooltip>
                                  )}
                                </Stack>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </TableContainer>
                  
                  {studentsInRound.length === 0 && (
                    <Box sx={{ textAlign: 'center', py: 4 }}>
                      <PendingIcon sx={{ fontSize: 48, color: 'action.disabled', mb: 1 }} />
                      <Typography variant="body2" color="text.secondary">
                        No students in this round yet
                      </Typography>
                    </Box>
                  )}
                </AccordionDetails>
              </Accordion>
            );
          })}

          {/* All Students Table */}
          <Box sx={{ mt: 3 }}>
            <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
              Complete Student List
            </Typography>
            <TableContainer component={Paper} elevation={1}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Roll No</TableCell>
                    <TableCell>Name</TableCell>
                    <TableCell>CGPA</TableCell>
                    <TableCell>Branch</TableCell>
                    <TableCell>Application Status</TableCell>
                    <TableCell>Current Stage</TableCell>
                    <TableCell>Contact</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {(() => {
                    let filteredList = eligibleStudents.filter(s => {
                      const matchesSearch = searchQuery === '' || 
                        s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        s.rollNo.toLowerCase().includes(searchQuery.toLowerCase());
                      const matchesBranch = filterBranch === 'all' || s.branch === filterBranch;
                      const matchesStatus = filterStatus === 'all' || 
                        (filterStatus === 'applied' && s.applied) ||
                        (filterStatus === 'not-applied' && !s.applied);
                      return matchesSearch && matchesBranch && matchesStatus;
                    });

                    // Sort
                    filteredList.sort((a, b) => {
                      let comparison = 0;
                      if (sortBy === 'name') comparison = a.name.localeCompare(b.name);
                      else if (sortBy === 'rollNo') comparison = a.rollNo.localeCompare(b.rollNo);
                      else if (sortBy === 'cgpa') comparison = a.cgpa - b.cgpa;
                      else if (sortBy === 'appliedDate' && a.appliedDate && b.appliedDate) {
                        comparison = new Date(a.appliedDate) - new Date(b.appliedDate);
                      }
                      return sortOrder === 'asc' ? comparison : -comparison;
                    });

                    return filteredList.map((student) => (
                      <TableRow key={student.id}>
                        <TableCell>{student.rollNo}</TableCell>
                        <TableCell>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <PersonIcon fontSize="small" color="action" />
                            {student.name}
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Chip label={student.cgpa} size="small" color="primary" />
                        </TableCell>
                        <TableCell>{student.branch}</TableCell>
                        <TableCell>
                          <Chip 
                            label={student.applied ? 'Applied' : 'Not Applied'} 
                            size="small" 
                            color={student.applied ? 'success' : 'warning'}
                          />
                        </TableCell>
                        <TableCell>
                          {student.currentRound ? (
                            <Chip 
                              label={student.currentRound} 
                              size="small" 
                              color={student.currentRound === 'Rejected' ? 'error' : 'info'}
                            />
                          ) : (
                            <Typography variant="caption" color="text.secondary">-</Typography>
                          )}
                        </TableCell>
                        <TableCell>
                          <Stack spacing={0.5}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                              <EmailIcon fontSize="small" color="action" />
                              <Typography variant="caption">{student.email}</Typography>
                            </Box>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                              <PhoneIcon fontSize="small" color="action" />
                              <Typography variant="caption">{student.phone}</Typography>
                            </Box>
                          </Stack>
                        </TableCell>
                      </TableRow>
                    ));
                  })()}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>
        </Paper>
      )}

      {currentTab === 2 && (
        /* Updates List Section */
        <Paper elevation={2} sx={{ p: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
            <Typography variant="h5" sx={{ fontWeight: 600 }}>
              Drive Updates
            </Typography>
            <Button
              variant="contained"
              startIcon={<PostAddIcon />}
              onClick={handleOpenUpdateDialog}
              sx={{
                bgcolor: '#1B365D',
                '&:hover': { bgcolor: '#2C5F8D' }
              }}
            >
              Post Update
            </Button>
          </Box>
          
          {notification.updates && notification.updates.length > 0 ? (
            <Stack spacing={2}>
              {[...(notification.updates || [])].reverse().map((update) => (
                <Card 
                  key={update.id}
                  elevation={1}
                  sx={{ 
                    borderLeft: 4,
                    borderLeftColor: `${getUpdateColor(update.type)}.main`,
                    transition: 'transform 0.2s, box-shadow 0.2s',
                    '&:hover': {
                      transform: 'translateX(4px)',
                      boxShadow: 3
                    }
                  }}
                >
                  <CardContent>
                    <Box sx={{ display: 'flex', alignItems: 'start', gap: 2 }}>
                      <Avatar 
                        sx={{ 
                          bgcolor: `${getUpdateColor(update.type)}.main`,
                          width: 48,
                          height: 48
                        }}
                      >
                        {getUpdateIcon(update.type)}
                      </Avatar>
                      <Box sx={{ flex: 1 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', mb: 1 }}>
                          <Typography variant="h6" sx={{ fontWeight: 600 }}>
                            {update.title}
                          </Typography>
                          <Chip
                            label={update.type.replace('_', ' ').toUpperCase()}
                            size="small"
                            color={getUpdateColor(update.type)}
                          />
                        </Box>
                        <Typography variant="body2" color="text.secondary" sx={{ mb: 2, lineHeight: 1.6 }}>
                          {update.description}
                        </Typography>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            <PersonIcon fontSize="small" color="action" />
                            <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 500 }}>
                              {update.postedBy}
                            </Typography>
                          </Box>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            <AccessTimeIcon fontSize="small" color="action" />
                            <Tooltip 
                              title={`${new Date(update.timestamp).toLocaleDateString('en-IN', {
                                year: 'numeric',
                                month: 'long',
                                day: 'numeric'
                              })} at ${new Date(update.timestamp).toLocaleTimeString('en-IN', {
                                hour: '2-digit',
                                minute: '2-digit',
                                second: '2-digit'
                              })}`}
                              arrow
                            >
                              <Typography variant="caption" color="text.secondary">
                                {getRelativeTime(update.timestamp)}
                              </Typography>
                            </Tooltip>
                          </Box>
                        </Box>
                      </Box>
                    </Box>
                  </CardContent>
                </Card>
              ))}
            </Stack>
          ) : (
            <Box sx={{ textAlign: 'center', py: 4 }}>
              <AnnouncementIcon sx={{ fontSize: 64, color: 'action.disabled', mb: 2 }} />
              <Typography variant="h6" color="text.secondary">
                No updates posted yet
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                Click "Post Update" to share information about this drive
              </Typography>
            </Box>
          )}
        </Paper>
      )}

      {/* Send Notification Dialog */}
      <Dialog 
        open={notificationDialogOpen} 
        onClose={handleCloseNotificationDialog}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          Send Notification
        </DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 2 }}>
            <Alert severity="info" sx={{ mb: 2 }}>
              Send important messages or notifications to students about this drive.
            </Alert>

            <FormControl fullWidth sx={{ mb: 2 }}>
              <InputLabel>Send To</InputLabel>
              <Select
                value={recipientType}
                onChange={(e) => setRecipientType(e.target.value)}
                label="Send To"
              >
                <MenuItem value="all">All Eligible Students ({eligibleStudents.length})</MenuItem>
                <MenuItem value="applied">Applied Students Only ({appliedStudents.length})</MenuItem>
                <MenuItem value="eligible">Eligible but Not Applied ({notAppliedStudents.length})</MenuItem>
              </Select>
            </FormControl>

            <TextField
              fullWidth
              label="Message Title"
              value={messageTitle}
              onChange={(e) => setMessageTitle(e.target.value)}
              sx={{ mb: 2 }}
            />

            <TextField
              fullWidth
              label="Message Content"
              multiline
              rows={6}
              value={messageContent}
              onChange={(e) => setMessageContent(e.target.value)}
              placeholder="Enter your message here..."
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseNotificationDialog}>Cancel</Button>
          <Button 
            onClick={handleSendNotification} 
            variant="contained"
            startIcon={<SendIcon />}
          >
            Send
          </Button>
        </DialogActions>
      </Dialog>

      {/* Post Update Dialog */}
      <Dialog 
        open={updateDialogOpen} 
        onClose={handleCloseUpdateDialog}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          Post Drive Update
        </DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 2 }}>
            <Alert severity="info" sx={{ mb: 2 }}>
              Post updates about this drive that will appear in the timeline. This is different from sending direct notifications to students.
            </Alert>

            <FormControl fullWidth sx={{ mb: 2 }}>
              <InputLabel>Update Type</InputLabel>
              <Select
                value={updateType}
                onChange={(e) => setUpdateType(e.target.value)}
                label="Update Type"
              >
                <MenuItem value="announcement">
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <AnnouncementIcon fontSize="small" color="primary" />
                    <span>General Announcement</span>
                  </Box>
                </MenuItem>
                <MenuItem value="deadline_change">
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <ScheduleIcon fontSize="small" color="warning" />
                    <span>Deadline Change</span>
                  </Box>
                </MenuItem>
                <MenuItem value="status_change">
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <InfoIcon fontSize="small" color="info" />
                    <span>Status Change</span>
                  </Box>
                </MenuItem>
                <MenuItem value="result">
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <PostAddIcon fontSize="small" color="success" />
                    <span>Result/Outcome</span>
                  </Box>
                </MenuItem>
              </Select>
            </FormControl>

            <TextField
              fullWidth
              label="Update Title"
              value={updateTitle}
              onChange={(e) => setUpdateTitle(e.target.value)}
              sx={{ mb: 2 }}
              placeholder="e.g., Application Deadline Extended"
            />

            <TextField
              fullWidth
              label="Update Description"
              multiline
              rows={4}
              value={updateDescription}
              onChange={(e) => setUpdateDescription(e.target.value)}
              placeholder="Provide details about this update..."
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseUpdateDialog}>Cancel</Button>
          <Button 
            onClick={handlePostUpdate} 
            variant="contained"
            startIcon={<PostAddIcon />}
          >
            Post Update
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default JobNotificationDetail;
