// // pages/ApplicationDetail.jsx

// import { useState } from 'react';
// import { useParams, useNavigate } from 'react-router-dom';
// import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
// import {
//   Container,
//   Paper,
//   Typography,
//   Box,
//   Button,
//   Grid,
//   Card,
//   CardContent,
//   List,
//   ListItem,
//   ListItemIcon,
//   ListItemText,
//   Breadcrumbs,
//   Link,
//   Divider,
//   Alert,
//   Chip,
//   Collapse,
//   IconButton,
//   Stack,
//   LinearProgress,
//   useTheme,
//   Tabs,
//   Tab
// } from '@mui/material';
// 

































// import { applicationService } from '../services/applicationService';
// import { documentService } from '../services/documentService';
// import { driveService } from '../services/driveService';
// import { formatDate } from '../utils/dateFormatter';
// import { StatusBadge } from '../components/common/StatusBadge';
// import StatusTimeline from '../components/applications/StatusTimeline';
// import WithdrawConfirmation from '../components/applications/WithdrawConfirmation';
// import FeedbackView from '../components/applications/FeedbackView';
// import { Loading } from '../components/common/Loading';
// import toast from 'react-hot-toast';

// const ApplicationDetail = () => {
//   const { id } = useParams();
//   const navigate = useNavigate();
//   const queryClient = useQueryClient();
//   const theme = useTheme();
//   const isDarkMode = theme.palette.mode === 'dark';
//   const [withdrawModalOpen, setWithdrawModalOpen] = useState(false);
//   const [timelineExpanded, setTimelineExpanded] = useState(true); // Auto-expanded for students
//   const [currentTab, setCurrentTab] = useState(0);

//   const { data: application, isLoading, error } = useQuery({
//     queryKey: ['application', id],
//     queryFn: () => applicationService.getApplicationByIdWithFallback(id),
//     retry: 3,
//     retryDelay: 1000, // Wait 1 second between retries
//   });

//   const { data: documents = [] } = useQuery({
//     queryKey: ['myDocuments'],
//     queryFn: documentService.getMyDocuments
//   });

//   const { data: driveDetails } = useQuery({
//     queryKey: ['drive', application?.driveId],
//     queryFn: () => driveService.getDriveById(application.driveId),
//     enabled: !!application?.driveId
//   });

//   const withdrawMutation = useMutation({
//     mutationFn: (reason) => applicationService.withdrawApplication(id, reason),
//     onSuccess: () => {
//       queryClient.invalidateQueries(['application', id]);
//       queryClient.invalidateQueries(['myApplications']);
//       toast.success('Application withdrawn successfully');
//       navigate('/student/applications');
//     }
//   });

//   if (isLoading) return <Loading />;

//   if (!application) {
//     return (
//       <Container sx={{ py: 4 }}>
//         <Alert severity="error" sx={{ mb: 2 }}>
//           Application not found. {error?.message && `Error: ${error.message}`}
//         </Alert>
//         <Button variant="contained" onClick={() => navigate('/student/applications')}>
//           Back to My Applications
//         </Button>
//       </Container>
//     );
//   }

//   const appStatus = application.status || 'Applied';
//   const canWithdraw = ['Applied', 'Shortlisted'].includes(appStatus);

//   // Calculate days since applied
//   const daysSinceApplied = application.appliedAt 
//     ? Math.floor((new Date() - new Date(application.appliedAt)) / (1000 * 60 * 60 * 24))
//     : 0;

//   // Check if deadline is approaching (within 3 days)
//   const deadline = application.deadline || application.drive?.deadline;
//   const daysUntilDeadline = deadline
//     ? Math.ceil((new Date(deadline) - new Date()) / (1000 * 60 * 60 * 24))
//     : null;
//   const isDeadlineApproaching = daysUntilDeadline !== null && daysUntilDeadline >= 0 && daysUntilDeadline <= 3;

//   const timeline = [
//     {
//       title: 'Application Submitted',
//       status: 'completed',
//       date: application.appliedAt
//     },
//     {
//       title: 'Under Review',
//       status: appStatus !== 'Applied' ? 'completed' : 'current'
//     },
//     {
//       title: 'Shortlisting',
//       status: ['Shortlisted', 'Interview', 'Selected'].includes(appStatus)
//         ? 'completed'
//         : appStatus === 'Rejected'
//         ? 'rejected'
//         : 'pending'
//     },
//     {
//       title: 'Interview',
//       status:
//         appStatus === 'Interview'
//           ? 'current'
//           : appStatus === 'Selected'
//           ? 'completed'
//           : 'pending'
//     },
//     {
//       title: 'Final Result',
//       status:
//         appStatus === 'Selected'
//           ? 'completed'
//           : appStatus === 'Rejected'
//           ? 'rejected'
//           : 'pending'
//     }
//   ];

//   // Calculate progress percentage
//   const completedSteps = timeline.filter(t => t.status === 'completed').length;
//   const progressPercentage = Math.round((completedSteps / timeline.length) * 100);

//   // Calculate deadline progress for visual bar
//   const totalDays = deadline ? Math.ceil((new Date(deadline) - new Date(application.appliedAt)) / (1000 * 60 * 60 * 24)) : 0;
//   const remainingDays = daysUntilDeadline !== null ? daysUntilDeadline : 0;
//   const deadlineProgress = totalDays > 0 ? Math.max(0, Math.min(100, ((totalDays - remainingDays) / totalDays) * 100)) : 0;
//   const deadlineColor = remainingDays <= 1 ? 'error' : remainingDays <= 3 ? 'warning' : remainingDays <= 7 ? 'info' : 'success';

//   // Determine next steps based on status
//   const getNextSteps = () => {
//     const missingDocs = ['Resume', '10th', '12th', 'Degree'].filter(name => {
//       return !documents.find(d => {
//         const docType = (d.documentType || '').toLowerCase().trim();
//         const reqDoc = name.toLowerCase().trim();
//         return docType === reqDoc || docType.includes(reqDoc) || reqDoc.includes(docType);
//       });
//     });

//     switch (appStatus) {
//       case 'Applied':
//         return {
//           title: '⏳ Application Under Review',
//           actions: [
//             missingDocs.length > 0 ? `Upload missing documents: ${missingDocs.join(', ')}` : 'All documents submitted ✓',
//             'Check your email regularly for updates',
//             'Prepare for potential aptitude test',
//             daysUntilDeadline && daysUntilDeadline <= 7 ? `⚠️ Deadline in ${daysUntilDeadline} days` : null
//           ].filter(Boolean),
//           icon: HourglassEmpty,
//           color: 'info'
//         };
//       case 'Shortlisted':
//         return {
//           title: '🎉 Congratulations! You\'re Shortlisted',
//           actions: [
//             'Prepare for interview - Review company profile',
//             'Practice common interview questions',
//             'Update your resume if needed',
//             'Research the role and company culture',
//             'Check interview schedule (if available)'
//           ],
//           icon: TipsAndUpdates,
//           color: 'success'
//         };
//       case 'Interview':
//         return {
//           title: '📅 Interview Scheduled',
//           actions: [
//             application.interviewDate ? `Interview on ${formatDate(application.interviewDate)}` : 'Wait for interview date confirmation',
//             'Prepare your introduction and key achievements',
//             'Review technical concepts for your role',
//             'Plan your interview outfit',
//             'Test your internet connection if online'
//           ],
//           icon: Event,
//           color: 'primary'
//         };
//       case 'Selected':
//         return {
//           title: '🎊 Congratulations! You\'re Selected',
//           actions: [
//             'Wait for official offer letter',
//             'Prepare required documents for joining',
//             'Review the offer details carefully',
//             'Respond to the placement team',
//             'Celebrate your success! 🎉'
//           ],
//           icon: CheckCircleOutline,
//           color: 'success'
//         };
//       case 'Rejected':
//         return {
//           title: '💪 Keep Going - More Opportunities Ahead',
//           actions: [
//             'Review feedback if available',
//             'Apply to other open drives',
//             'Work on areas of improvement',
//             'Connect with placement team for guidance',
//             'Stay positive and keep trying!'
//           ],
//           icon: TrendingUp,
//           color: 'warning'
//         };
//       default:
//         return {
//           title: '📋 Review Your Application',
//           actions: [
//             'Check all submitted documents',
//             'Monitor application status regularly',
//             'Contact placement team if you have questions'
//           ],
//           icon: Assignment,
//           color: 'default'
//         };
//     }
//   };

//   const nextSteps = getNextSteps();

//   return (
//     <Container maxWidth="lg" sx={{ py: 3 }}>
//       <Breadcrumbs sx={{ mb: 2 }}>
//         <Link onClick={() => navigate('/student/applications')} sx={{ cursor: 'pointer' }}>
//           My Applications
//         </Link>
//         <Typography>{application.company}</Typography>
//       </Breadcrumbs>

//       <Button startIcon={<ArrowBack />} onClick={() => navigate('/student/applications')} sx={{ mb: 2 }}>
//         Back
//       </Button>

//       {/* DEADLINE ALERT */}
//       {isDeadlineApproaching && (
//         <Alert 
//           severity="warning" 
//           icon={<Warning />}
//           sx={{ mb: 2 }}
//         >
//           <Typography variant="body2" sx={{ fontWeight: 600 }}>
//             Deadline Approaching: {daysUntilDeadline === 0 ? 'Today' : `${daysUntilDeadline} day${daysUntilDeadline > 1 ? 's' : ''} left`}
//           </Typography>
//           <Typography variant="caption">
//             Application deadline is on {formatDate(deadline)}
//           </Typography>
//         </Alert>
//       )}

//       {/* ENHANCED HERO CARD */}
//       <Paper sx={{ 
//         p: 2.5, 
//         mb: 2, 
//         background: isDarkMode 
//           ? 'linear-gradient(135deg, rgba(30, 41, 59, 0.8) 0%, rgba(15, 23, 42, 0.8) 100%)'
//           : 'linear-gradient(135deg, #f5f7fa 0%, #ffffff 100%)'
//       }}>
//         <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
//           <Box sx={{ display: 'flex', gap: 2 }}>
//             <Box
//               sx={{
//                 width: 60,
//                 height: 60,
//                 borderRadius: 2,
//                 bgcolor: 'primary.main',
//                 display: 'flex',
//                 alignItems: 'center',
//                 justifyContent: 'center',
//                 boxShadow: 2
//               }}
//             >
//               <Business sx={{ fontSize: 32, color: 'white' }} />
//             </Box>
//             <Box>
//               <Typography variant="h4" sx={{ fontWeight: 700, fontSize: '1.75rem', mb: 0.5 }}>
//                 {application.company}
//               </Typography>
//               <Typography variant="h6" color="text.secondary" sx={{ fontSize: '1.1rem', fontWeight: 500 }}>
//                 {application.position}
//               </Typography>
//             </Box>
//           </Box>
//           <StatusBadge status={appStatus} />
//         </Box>

//         <Divider sx={{ my: 2 }} />

//         {/* DEADLINE PROGRESS BAR */}
//         {deadline && (
//           <Box sx={{ mb: 2 }}>
//             <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
//               <Typography variant="body2" sx={{ fontWeight: 600, fontSize: '0.875rem' }}>
//                 ⏰ Deadline Progress
//               </Typography>
//               <Typography variant="body2" sx={{ fontWeight: 600, fontSize: '0.875rem', color: `${deadlineColor}.main` }}>
//                 {daysUntilDeadline !== null && daysUntilDeadline >= 0 
//                   ? `${daysUntilDeadline} ${daysUntilDeadline === 1 ? 'day' : 'days'} left` 
//                   : 'Deadline passed'}
//               </Typography>
//             </Box>
//             <Box sx={{ position: 'relative' }}>
//               <LinearProgress 
//                 variant="determinate" 
//                 value={deadlineProgress} 
//                 color={deadlineColor}
//                 sx={{ 
//                   height: 12, 
//                   borderRadius: 2,
//                   bgcolor: 'action.hover',
//                   '& .MuiLinearProgress-bar': {
//                     borderRadius: 2
//                   }
//                 }}
//               />
//               <Typography 
//                 variant="caption" 
//                 sx={{ 
//                   position: 'absolute', 
//                   left: '50%', 
//                   top: '50%', 
//                   transform: 'translate(-50%, -50%)',
//                   fontWeight: 700,
//                   fontSize: '0.7rem',
//                   color: deadlineProgress > 50 ? 'white' : 'text.primary'
//                 }}
//               >
//                 {Math.round(deadlineProgress)}%
//               </Typography>
//             </Box>
//             <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.75rem', display: 'block', mt: 0.5 }}>
//               Deadline: {formatDate(deadline)}
//             </Typography>
//           </Box>
//         )}

//         {/* ENHANCED STATS GRID */}
//         <Grid container spacing={2} sx={{ mb: 2 }}>
//           <Grid size={{ xs: 6, sm: 3 }}>
//             <Box sx={{ textAlign: 'center', p: 1, bgcolor: 'background.paper', borderRadius: 1 }}>
//               <Typography variant="h5" sx={{ fontWeight: 700, color: 'primary.main' }}>
//                 ₹{application.package}
//               </Typography>
//               <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.75rem' }}>
//                 LPA Package
//               </Typography>
//             </Box>
//           </Grid>
//           <Grid size={{ xs: 6, sm: 3 }}>
//             <Box sx={{ textAlign: 'center', p: 1, bgcolor: 'background.paper', borderRadius: 1 }}>
//               <Typography variant="h5" sx={{ fontWeight: 700, color: 'success.main' }}>
//                 {daysSinceApplied}
//               </Typography>
//               <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.75rem' }}>
//                 Days Since Applied
//               </Typography>
//             </Box>
//           </Grid>
//           <Grid size={{ xs: 6, sm: 3 }}>
//             <Box sx={{ textAlign: 'center', p: 1, bgcolor: 'background.paper', borderRadius: 1 }}>
//               <Typography variant="h5" sx={{ fontWeight: 700, color: daysUntilDeadline && daysUntilDeadline <= 3 ? 'error.main' : 'info.main' }}>
//                 {daysUntilDeadline !== null ? (daysUntilDeadline >= 0 ? daysUntilDeadline : '-') : 'N/A'}
//               </Typography>
//               <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.75rem' }}>
//                 {daysUntilDeadline !== null ? 'Days to Deadline' : 'No Deadline'}
//               </Typography>
//             </Box>
//           </Grid>
//           <Grid size={{ xs: 6, sm: 3 }}>
//             <Box sx={{ textAlign: 'center', p: 1, bgcolor: 'background.paper', borderRadius: 1 }}>
//               <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.75rem', display: 'block', mb: 0.5 }}>
//                 Applied On
//               </Typography>
//               <Typography variant="body2" sx={{ fontWeight: 600, fontSize: '0.875rem' }}>
//                 {formatDate(application.appliedAt)}
//               </Typography>
//             </Box>
//           </Grid>
//         </Grid>

//         {/* ACTION BUTTONS */}
//         <Stack direction="row" spacing={1.5} sx={{ flexWrap: 'wrap', gap: 1 }}>
//           <Button
//             variant="contained"
//             startIcon={<Visibility />}
//             onClick={() => navigate(`/student/drives?openDrive=${application.driveId}`)}
//             disabled={!application.driveId}
//           >
//             View Drive Details
//           </Button>
//           <Button
//             variant="outlined"
//             startIcon={<Edit />}
//             onClick={() => navigate('/student/documents')}
//           >
//             Update Documents
//           </Button>
//           {canWithdraw && (
//             <Button
//               variant="outlined"
//               color="error"
//               startIcon={<Delete />}
//               onClick={() => setWithdrawModalOpen(true)}
//             >
//               Withdraw
//             </Button>
//           )}
//         </Stack>

//         {/* APPLICATION ID */}
//         <Box sx={{ mt: 2, pt: 2, borderTop: 1, borderColor: 'divider' }}>
//           <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem' }}>
//             Application ID: <strong>#{application.id}</strong>
//           </Typography>
//         </Box>
//       </Paper>

//       {/* TABS SECTION */}
//       <Paper sx={{ mb: 2 }}>
//         <Tabs 
//           value={currentTab} 
//           onChange={(e, newValue) => setCurrentTab(newValue)}
//           variant="scrollable"
//           scrollButtons="auto"
//           sx={{
//             borderBottom: 1,
//             borderColor: 'divider',
//             '& .MuiTab-root': {
//               textTransform: 'none',
//               fontWeight: 600,
//               fontSize: '0.938rem',
//               minHeight: 56
//             }
//           }}
//         >
//           <Tab label="Overview" icon={<TrendingUp />} iconPosition="start" />
//           <Tab label="Application" icon={<Assignment />} iconPosition="start" />
//           <Tab label="Drive Details" icon={<Business />} iconPosition="start" />
//           <Tab label="Updates" icon={<NotificationAdd />} iconPosition="start" />
//         </Tabs>
//       </Paper>

//       {/* TAB PANELS */}
//       {/* OVERVIEW TAB */}
//       {currentTab === 0 && (
//         <Grid container spacing={2}>
//         {/* LEFT COLUMN - Primary Information */}
//         <Grid size={{ xs: 12, md: 7 }}>
//           <Stack spacing={2}>
//             {/* STATUS TIMELINE - Auto-Expanded with Progress */}
//             <Paper sx={{ p: 2.5, bgcolor: 'background.default' }}>
//               <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
//                 <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
//                   <TrendingUp color="primary" />
//                   <Typography variant="h6" sx={{ fontSize: '1.15rem', fontWeight: 700 }}>
//                     Application Progress
//                   </Typography>
//                   <Chip 
//                     label={`${progressPercentage}% Complete`} 
//                     size="small" 
//                     color="primary" 
//                     sx={{ fontWeight: 600, fontSize: '0.75rem' }}
//                   />
//                 </Box>
//                 <IconButton size="small" onClick={() => setTimelineExpanded(!timelineExpanded)}>
//                   {timelineExpanded ? <ExpandLess /> : <ExpandMore />}
//                 </IconButton>
//               </Box>
              
//               <Collapse in={timelineExpanded} timeout="auto">
//                 <StatusTimeline timeline={timeline} />
//               </Collapse>

//               {!timelineExpanded && (
//                 <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', p: 2, bgcolor: 'background.paper', borderRadius: 1 }}>
//                   <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
//                     <Chip 
//                       label={appStatus} 
//                       color={
//                         appStatus === 'Selected' ? 'success' : 
//                         appStatus === 'Rejected' ? 'error' : 
//                         appStatus === 'Interview' ? 'info' : 'warning'
//                       }
//                       sx={{ fontWeight: 600, fontSize: '0.875rem' }}
//                     />
//                     <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.875rem' }}>
//                       Current Status • {progressPercentage}% Complete
//                     </Typography>
//                   </Box>
//                   <Button size="small" endIcon={<ExpandMore />} onClick={() => setTimelineExpanded(true)} sx={{ fontSize: '0.875rem' }}>
//                     View Timeline
//                   </Button>
//                 </Box>
//               )}
//             </Paper>

//             {/* NEXT STEPS CARD - NEW */}
//             <Paper sx={{ 
//               p: 2.5, 
//               bgcolor: `${nextSteps.color}.lighter`,
//               border: 2,
//               borderColor: `${nextSteps.color}.main`,
//               boxShadow: 3
//             }}>
//               <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
//                 {(() => {
//                   const Icon = nextSteps.icon;
//                   return <Icon color={nextSteps.color} sx={{ fontSize: 28 }} />;
//                 })()}
//                 <Typography variant="h6" sx={{ fontSize: '1.15rem', fontWeight: 700 }}>
//                   {nextSteps.title}
//                 </Typography>
//               </Box>
//               <List dense>
//                 {nextSteps.actions.map((action, idx) => (
//                   <ListItem key={idx} sx={{ py: 0.5, px: 0 }}>
//                     <ListItemIcon sx={{ minWidth: 32 }}>
//                       <CheckCircle color={nextSteps.color} fontSize="small" />
//                     </ListItemIcon>
//                     <ListItemText 
//                       primary={action}
//                       primaryTypographyProps={{ 
//                         fontSize: '0.875rem',
//                         fontWeight: action.includes('⚠️') || action.includes('Interview on') ? 600 : 400
//                       }}
//                     />
//                   </ListItem>
//                 ))}
//               </List>
//             </Paper>

//             {/* INTERVIEW INFORMATION CARD - NEW (if interview scheduled) */}
//             {application.interviewDate && appStatus === 'Interview' && (
//               <Paper sx={{ 
//                 p: 2.5, 
//                 bgcolor: 'primary.lighter',
//                 border: 2,
//                 borderColor: 'primary.main'
//               }}>
//                 <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
//                   <Event color="primary" sx={{ fontSize: 28 }} />
//                   <Typography variant="h6" sx={{ fontSize: '1.15rem', fontWeight: 700 }}>
//                     📅 Upcoming Interview
//                   </Typography>
//                 </Box>
//                 <Box sx={{ mb: 2 }}>
//                   <Typography variant="body1" sx={{ fontWeight: 700, fontSize: '1.1rem', mb: 0.5 }}>
//                     {formatDate(application.interviewDate)}
//                   </Typography>
//                   {application.interviewTime && (
//                     <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.875rem' }}>
//                       ⏰ {application.interviewTime}
//                     </Typography>
//                   )}
//                   {application.interviewMode && (
//                     <Chip 
//                       label={application.interviewMode} 
//                       size="small" 
//                       color="primary" 
//                       sx={{ mt: 1, fontSize: '0.75rem' }}
//                     />
//                   )}
//                 </Box>
//                 {application.interviewLink && (
//                   <Button 
//                     variant="contained" 
//                     fullWidth 
//                     startIcon={<LinkIcon />}
//                     href={application.interviewLink}
//                     target="_blank"
//                     sx={{ mb: 1, fontSize: '0.875rem' }}
//                   >
//                     Join Interview Link
//                   </Button>
//                 )}
//                 <Button 
//                   variant="outlined" 
//                   fullWidth 
//                   startIcon={<NotificationAdd />}
//                   sx={{ fontSize: '0.875rem' }}
//                 >
//                   Add to Calendar
//                 </Button>
//               </Paper>
//             )}

//             {/* DOCUMENTS - Compact Grid */}
//             <Paper sx={{ p: 2.5 }}>
//               <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
//                 <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
//                   <Description color="primary" />
//                   <Typography variant="h6" sx={{ fontSize: '1.15rem', fontWeight: 700 }}>
//                     Documents Submitted
//                   </Typography>
//                 </Box>
//                 <Button 
//                   size="small" 
//                   startIcon={<Edit />}
//                   onClick={() => navigate('/documents')}
//                   variant="text"
//                 >
//                   Manage
//                 </Button>
//               </Box>
//               <Grid container spacing={1.5}>
//                 {['Resume', '10th', '12th', 'Degree'].map((name) => {
//                   const doc = documents.find(d => {
//                     const docType = (d.documentType || '').toLowerCase().trim();
//                     const reqDoc = name.toLowerCase().trim();
//                     if (docType === reqDoc) return true;
//                     if (docType.includes(reqDoc) || reqDoc.includes(docType)) return true;
//                     if ((docType.includes('resume') || docType.includes('cv')) && (reqDoc.includes('resume') || reqDoc.includes('cv'))) return true;
//                     if (docType.includes('marksheet') && reqDoc.includes('marksheet')) {
//                       if (docType.includes('10') && reqDoc.includes('10')) return true;
//                       if (docType.includes('12') && reqDoc.includes('12')) return true;
//                       if (docType.includes('graduation') && reqDoc.includes('degree')) return true;
//                     }
//                     if ((docType.includes('aadhar') || docType.includes('aadhaar')) && (reqDoc.includes('aadhar') || reqDoc.includes('aadhaar'))) return true;
//                     return false;
//                   });

//                   const statusColor = doc 
//                     ? doc.verificationStatus === 'Verified' ? 'success' 
//                     : doc.verificationStatus === 'Rejected' ? 'error' 
//                     : 'warning'
//                     : 'default';

//                   const StatusIcon = doc 
//                     ? doc.verificationStatus === 'Verified' ? CheckCircle 
//                     : doc.verificationStatus === 'Rejected' ? Cancel 
//                     : Pending
//                     : Cancel;

//                   return (
//                     <Grid size={{ xs: 12, sm: 6 }} key={name}>
//                       <Card variant="outlined" sx={{ height: '100%', transition: 'all 0.2s', '&:hover': { boxShadow: 3, transform: 'translateY(-2px)', borderColor: 'primary.main' } }}>
//                         <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
//                           <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
//                             <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
//                               <Description fontSize="small" color="action" />
//                               <Typography variant="body2" sx={{ fontWeight: 600, fontSize: '0.938rem' }}>
//                                 {name}
//                               </Typography>
//                             </Box>
//                             <StatusIcon fontSize="small" color={statusColor} />
//                           </Box>
//                           <Chip 
//                             label={doc ? doc.verificationStatus : 'Not submitted'} 
//                             size="small" 
//                             color={statusColor}
//                             variant="outlined"
//                             sx={{ fontSize: '0.75rem', height: 22 }}
//                           />
//                           {doc && (
//                             <Button 
//                               size="small" 
//                               fullWidth 
//                               variant="text"
//                               startIcon={<Download />}
//                               sx={{ mt: 1, fontSize: '0.875rem' }}
//                               onClick={async () => {
//                                 try {
//                                   const res = await documentService.downloadDocument(doc.id || doc._id);
//                                   const blob = await res.blob();
//                                   const url = window.URL.createObjectURL(blob);
//                                   const a = window.document.createElement('a');
//                                   a.href = url;
//                                   a.download = doc.name || doc.documentType || 'document.pdf';
//                                   window.document.body.appendChild(a);
//                                   a.click();
//                                   a.remove();
//                                   window.URL.revokeObjectURL(url);
//                                 } catch (error) {
//                                   toast.error('Failed to download file');
//                                 }
//                               }}
//                             >
//                               Download
//                             </Button>
//                           )}
//                         </CardContent>
//                       </Card>
//                     </Grid>
//                   );
//                 })}
//               </Grid>
//             </Paper>

//             {/* FEEDBACK */}
//             <FeedbackView feedback={application.feedback} />
//           </Stack>
//         </Grid>

//         {/* RIGHT COLUMN - Support & Updates */}
//         <Grid size={{ xs: 12, md: 5 }}>
//           <Stack spacing={2}>
//             {/* PLACEMENT CONTACT - Enhanced */}
//             {application.contactPerson && (
//               <Paper sx={{ p: 2.5, bgcolor: 'primary.lighter', border: 1, borderColor: 'primary.light' }}>
//                 <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
//                   <Person color="primary" />
//                   <Typography variant="h6" sx={{ fontSize: '1.15rem', fontWeight: 700 }}>
//                     Placement Contact
//                   </Typography>
//                 </Box>
                
//                 <Box sx={{ mb: 1.5 }}>
//                   <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
//                     {application.contactPerson.name}
//                   </Typography>
//                   <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.75rem' }}>
//                     {application.contactPerson.role}
//                     {application.contactPerson.department && ` • ${application.contactPerson.department}`}
//                   </Typography>
//                 </Box>

//                 <Stack spacing={1}>
//                   <Chip
//                     icon={<Email />}
//                     label={application.contactPerson.email}
//                     size="small"
//                     component="a"
//                     href={`mailto:${application.contactPerson.email}?subject=Regarding ${application.company} Application`}
//                     clickable
//                     sx={{ justifyContent: 'flex-start', fontSize: '0.813rem' }}
//                   />
//                   <Chip
//                     icon={<Phone />}
//                     label={application.contactPerson.phone}
//                     size="small"
//                     component="a"
//                     href={`tel:${application.contactPerson.phone}`}
//                     clickable
//                     sx={{ justifyContent: 'flex-start', fontSize: '0.813rem' }}
//                   />
//                   {application.contactPerson.whatsapp && (
//                     <Chip
//                       icon={<WhatsApp />}
//                       label="WhatsApp Message"
//                       size="small"
//                       component="a"
//                       href={`https://wa.me/${application.contactPerson.whatsapp.replace(/\D/g, '')}?text=Hi, I have a query regarding ${application.company} placement drive`}
//                       target="_blank"
//                       clickable
//                       color="success"
//                       sx={{ justifyContent: 'flex-start', fontSize: '0.813rem' }}
//                     />
//                   )}
//                   {application.contactPerson.officeHours && (
//                     <Chip
//                       icon={<Schedule />}
//                       label={application.contactPerson.officeHours}
//                       size="small"
//                       sx={{ justifyContent: 'flex-start', fontSize: '0.813rem' }}
//                     />
//                   )}
//                 </Stack>

//                 {/* Quick Action Buttons */}
//                 <Box sx={{ mt: 2, display: 'flex', gap: 1 }}>
//                   <Button 
//                     variant="contained" 
//                     size="small" 
//                     fullWidth
//                     startIcon={<ChatBubble />}
//                     href={`mailto:${application.contactPerson.email}?subject=Query: ${application.company} Application&body=Dear ${application.contactPerson.name},%0D%0A%0D%0AI have a query regarding my application for ${application.position} at ${application.company}.%0D%0A%0D%0AApplication ID: ${application.id}%0D%0A%0D%0A`}
//                     sx={{ fontSize: '0.813rem' }}
//                   >
//                     Send Query
//                   </Button>
//                 </Box>

//                 {application.contactPerson.responsibilities && application.contactPerson.responsibilities.length > 0 && (
//                   <Box sx={{ mt: 1.5, p: 1.5, bgcolor: 'background.paper', borderRadius: 1 }}>
//                     <Typography variant="caption" sx={{ fontWeight: 600, display: 'block', mb: 0.5, fontSize: '0.75rem' }}>
//                       Can help with:
//                     </Typography>
//                     <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.75rem' }}>
//                       {application.contactPerson.responsibilities.join(' • ')}
//                     </Typography>
//                   </Box>
//                 )}
//               </Paper>
//             )}

//             {/* APPLICATION ANALYTICS - NEW */}
//             <Paper sx={{ p: 2.5 }}>
//               <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
//                 <BarChart color="primary" />
//                 <Typography variant="h6" sx={{ fontSize: '1.15rem', fontWeight: 700 }}>
//                   Application Stats
//                 </Typography>
//               </Box>
//               <Stack spacing={1.5}>
//                 <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', p: 1.5, bgcolor: 'action.hover', borderRadius: 1 }}>
//                   <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
//                     <Groups color="action" fontSize="small" />
//                     <Typography variant="body2" sx={{ fontSize: '0.875rem' }}>
//                       Total Applicants
//                     </Typography>
//                   </Box>
//                   <Chip 
//                     label={application.totalApplicants || '250+'} 
//                     size="small" 
//                     color="info"
//                     sx={{ fontWeight: 600, fontSize: '0.75rem' }}
//                   />
//                 </Box>
//                 <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', p: 1.5, bgcolor: 'action.hover', borderRadius: 1 }}>
//                   <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
//                     <TrendingUp color="action" fontSize="small" />
//                     <Typography variant="body2" sx={{ fontSize: '0.875rem' }}>
//                       Success Rate
//                     </Typography>
//                   </Box>
//                   <Chip 
//                     label={application.successRate || '15-20%'} 
//                     size="small" 
//                     color="success"
//                     sx={{ fontWeight: 600, fontSize: '0.75rem' }}
//                   />
//                 </Box>
//                 <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', p: 1.5, bgcolor: 'action.hover', borderRadius: 1 }}>
//                   <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
//                     <AccessTime color="action" fontSize="small" />
//                     <Typography variant="body2" sx={{ fontSize: '0.875rem' }}>
//                       Avg. Response Time
//                     </Typography>
//                   </Box>
//                   <Chip 
//                     label={application.avgResponseTime || '7-10 days'} 
//                     size="small" 
//                     color="default"
//                     sx={{ fontWeight: 600, fontSize: '0.75rem' }}
//                   />
//                 </Box>
//               </Stack>
//             </Paper>

//             {/* RELATED RESOURCES - NEW */}
//             <Paper sx={{ p: 2.5, bgcolor: 'info.lighter' }}>
//               <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
//                 <LocalLibrary color="info" />
//                 <Typography variant="h6" sx={{ fontSize: '1.15rem', fontWeight: 700 }}>
//                   Preparation Resources
//                 </Typography>
//               </Box>
//               <Stack spacing={1}>
//                 <Button 
//                   variant="outlined" 
//                   fullWidth 
//                   startIcon={<MenuBook />}
//                   onClick={() => window.open(`https://www.google.com/search?q=${application.company}+interview+experience`, '_blank')}
//                   sx={{ justifyContent: 'flex-start', fontSize: '0.875rem' }}
//                 >
//                   Interview Experiences
//                 </Button>
//                 <Button 
//                   variant="outlined" 
//                   fullWidth 
//                   startIcon={<School />}
//                   onClick={() => window.open(`https://www.google.com/search?q=${application.company}+company+culture`, '_blank')}
//                   sx={{ justifyContent: 'flex-start', fontSize: '0.875rem' }}
//                 >
//                   Company Research
//                 </Button>
//                 <Button 
//                   variant="outlined" 
//                   fullWidth 
//                   startIcon={<TipsAndUpdates />}
//                   onClick={() => window.open(`https://www.google.com/search?q=${application.position}+interview+questions`, '_blank')}
//                   sx={{ justifyContent: 'flex-start', fontSize: '0.875rem' }}
//                 >
//                   Role-Specific Tips
//                 </Button>
//                 <Button 
//                   variant="outlined" 
//                   fullWidth 
//                   startIcon={<Assignment />}
//                   onClick={() => navigate('/documents')}
//                   sx={{ justifyContent: 'flex-start', fontSize: '0.875rem' }}
//                 >
//                   Resume Templates
//                 </Button>
//               </Stack>
//               <Alert severity="info" sx={{ mt: 2, fontSize: '0.813rem' }}>
//                 💡 <strong>Pro Tip:</strong> Connect with seniors who got placed in {application.company} for insider tips!
//               </Alert>
//             </Paper>
//           </Stack>
//         </Grid>
//       </Grid>
//       )}

//       {/* APPLICATION TAB */}
//       {currentTab === 1 && (
//         <Grid container spacing={2}>
//           <Grid size={{ xs: 12 }}>
//             <Paper sx={{ p: 3 }}>
//               <Typography variant="h5" sx={{ fontWeight: 700, mb: 3 }}>
//                 📋 Submission Details
//               </Typography>
              
//               {/* Documents Section - Detailed View */}
//               <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>📄 Document Verification Status</Typography>
//               <Grid container spacing={2}>
//                 {['Resume', '10th', '12th', 'Degree'].map((name) => {
//                   const doc = documents.find(d => {
//                     const docType = (d.documentType || '').toLowerCase().trim();
//                     const reqDoc = name.toLowerCase().trim();
//                     return docType === reqDoc || docType.includes(reqDoc) || reqDoc.includes(docType);
//                   });

//                   return (
//                     <Grid size={{ xs: 12, sm: 6 }} key={name}>
//                       <Card variant="outlined" sx={{ height: '100%' }}>
//                         <CardContent>
//                           <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
//                             <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
//                               <Description fontSize="medium" color="primary" />
//                               <Typography variant="body1" sx={{ fontWeight: 700 }}>{name}</Typography>
//                             </Box>
//                             <Chip 
//                               label={doc ? (doc.verificationStatus || 'Pending') : 'Missing'} 
//                               size="small" 
//                               color={doc ? (doc.verificationStatus === 'Verified' ? 'success' : 'warning') : 'error'}
//                             />
//                           </Box>
//                           {doc ? (
//                             <>
//                               <Stack spacing={1} sx={{ mb: 2 }}>
//                                 <Box>
//                                   <Typography variant="caption" color="text.secondary">File Name</Typography>
//                                   <Typography variant="body2" sx={{ fontWeight: 500 }}>{doc.name}</Typography>
//                                 </Box>
//                                 {doc.uploadedAt && (
//                                   <Box>
//                                     <Typography variant="caption" color="text.secondary">Uploaded On</Typography>
//                                     <Typography variant="body2">{formatDate(doc.uploadedAt)}</Typography>
//                                   </Box>
//                                 )}
//                                 {doc.fileSize && (
//                                   <Box>
//                                     <Typography variant="caption" color="text.secondary">File Size</Typography>
//                                     <Typography variant="body2">{(doc.fileSize / 1024).toFixed(2)} KB</Typography>
//                                   </Box>
//                                 )}
//                               </Stack>
//                               {doc.verificationStatus === 'Rejected' && doc.rejectionReason && (
//                                 <Alert severity="error" sx={{ mb: 1, py: 0 }}>
//                                   <Typography variant="caption">{doc.rejectionReason}</Typography>
//                                 </Alert>
//                               )}
//                               <Button size="small" fullWidth variant="contained" startIcon={<Download />}>Download</Button>
//                             </>
//                           ) : (
//                             <Alert severity="warning" sx={{ py: 1 }}>
//                               <Typography variant="caption">Please upload this document</Typography>
//                             </Alert>
//                           )}
//                         </CardContent>
//                       </Card>
//                     </Grid>
//                   );
//                 })}
//               </Grid>
//             </Paper>
//           </Grid>
//         </Grid>
//       )}

//       {/* DRIVE DETAILS TAB */}
//       {currentTab === 2 && (
//         <Grid container spacing={2}>
//           {driveDetails ? (
//             <>
//               {/* Job Description */}
//               <Grid size={{ xs: 12 }}>
//                 <Paper sx={{ p: 3 }}>
//                   <Typography variant="h6" sx={{ fontWeight: 700, mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
//                     <Description color="primary" />
//                     Job Description
//                   </Typography>
//                   <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.7 }}>
//                     {driveDetails.description || 'No description available'}
//                   </Typography>
//                 </Paper>
//               </Grid>

//               {/* Role & Eligibility - 2 Column */}
//               <Grid size={{ xs: 12, md: 6 }}>
//                 <Paper sx={{ p: 3, height: '100%' }}>
//                   <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>Role Details</Typography>
//                   <Stack spacing={2}>
//                     {driveDetails.location && (
//                       <Box>
//                         <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>Work Location</Typography>
//                         <Typography variant="body2" sx={{ fontWeight: 600 }}>{driveDetails.location}</Typography>
//                       </Box>
//                     )}
//                     {driveDetails.jobType && (
//                       <Box>
//                         <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>Job Type</Typography>
//                         <Chip label={driveDetails.jobType} size="small" color="info" />
//                       </Box>
//                     )}
//                     {driveDetails.bond && (
//                       <Box>
//                         <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>Bond Period</Typography>
//                         <Typography variant="body2" sx={{ fontWeight: 600 }}>{driveDetails.bond}</Typography>
//                       </Box>
//                     )}
//                     {driveDetails.driveDate && (
//                       <Box>
//                         <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>Drive Date</Typography>
//                         <Typography variant="body2" sx={{ fontWeight: 600 }}>{formatDate(driveDetails.driveDate)}</Typography>
//                       </Box>
//                     )}
//                   </Stack>
//                 </Paper>
//               </Grid>

//               <Grid size={{ xs: 12, md: 6 }}>
//                 <Paper sx={{ p: 3, height: '100%' }}>
//                   <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>Eligibility Criteria</Typography>
//                   <Stack spacing={2}>
//                     {driveDetails.minCGPA && (
//                       <Box>
//                         <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>Minimum CGPA</Typography>
//                         <Typography variant="body1" sx={{ fontWeight: 700, color: 'primary.main' }}>
//                           {driveDetails.minCGPA} / 10
//                         </Typography>
//                       </Box>
//                     )}
//                     {driveDetails.eligibleBranches && driveDetails.eligibleBranches.length > 0 && (
//                       <Box>
//                         <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>Eligible Branches</Typography>
//                         <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mt: 0.5 }}>
//                           {driveDetails.eligibleBranches.map((branch, idx) => (
//                             <Chip key={idx} label={branch} size="small" variant="outlined" />
//                           ))}
//                         </Box>
//                       </Box>
//                     )}
//                     {typeof driveDetails.backlogsAllowed !== 'undefined' && (
//                       <Box>
//                         <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>Active Backlogs</Typography>
//                         <Chip 
//                           label={driveDetails.backlogsAllowed ? 'Allowed' : 'Not Allowed'} 
//                           size="small" 
//                           color={driveDetails.backlogsAllowed ? 'success' : 'error'}
//                         />
//                       </Box>
//                     )}
//                     {driveDetails.maxBacklogs !== undefined && (
//                       <Box>
//                         <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>Max Backlogs Allowed</Typography>
//                         <Typography variant="body2" sx={{ fontWeight: 600 }}>{driveDetails.maxBacklogs}</Typography>
//                       </Box>
//                     )}
//                   </Stack>
//                 </Paper>
//               </Grid>

//               {/* Selection Process */}
//               {driveDetails.selectionProcess && driveDetails.selectionProcess.length > 0 && (
//                 <Grid size={{ xs: 12 }}>
//                   <Paper sx={{ p: 3 }}>
//                     <Typography variant="h6" sx={{ fontWeight: 700, mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
//                       <Assignment color="primary" />
//                       Selection Process
//                     </Typography>
//                     <List sx={{ py: 0 }}>
//                       {driveDetails.selectionProcess.map((step, idx) => (
//                         <ListItem key={idx} sx={{ py: 1 }}>
//                           <ListItemIcon sx={{ minWidth: 40 }}>
//                             <CheckCircle color="primary" />
//                           </ListItemIcon>
//                           <ListItemText 
//                             primary={step.round || step}
//                             secondary={step.description || null}
//                             primaryTypographyProps={{ fontWeight: 600, fontSize: '0.938rem' }}
//                             secondaryTypographyProps={{ fontSize: '0.813rem' }}
//                           />
//                         </ListItem>
//                       ))}
//                     </List>
//                   </Paper>
//                 </Grid>
//               )}

//               {/* Required Skills */}
//               {driveDetails.requiredSkills && driveDetails.requiredSkills.length > 0 && (
//                 <Grid size={{ xs: 12 }}>
//                   <Paper sx={{ p: 3 }}>
//                     <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>Required Skills</Typography>
//                     <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
//                       {driveDetails.requiredSkills.map((skill, idx) => (
//                         <Chip 
//                           key={idx} 
//                           label={skill} 
//                           color="primary" 
//                           variant="outlined"
//                           sx={{ fontWeight: 500 }}
//                         />
//                       ))}
//                     </Box>
//                   </Paper>
//                 </Grid>
//               )}
//             </>
//           ) : (
//             <Grid size={{ xs: 12 }}>
//               <Paper sx={{ p: 3 }}>
//                 <Alert severity="info">
//                   <Typography variant="body2">Drive details not available. Please contact placement team.</Typography>
//                 </Alert>
//               </Paper>
//             </Grid>
//           )}
//         </Grid>
//       )}

//       {/* UPDATES TAB */}
//       {currentTab === 3 && (
//         <Grid container spacing={2}>
//           <Grid size={{ xs: 12 }}>
//             <Paper sx={{ p: 3 }}>
//               <Typography variant="h5" sx={{ fontWeight: 700, mb: 3 }}>
//                 📢 Activity Timeline
//               </Typography>
              
//               <Stack spacing={2}>
//                 {/* Status-based updates */}
//                 {appStatus === 'Selected' && (
//                   <Alert severity="success" icon={<CheckCircle />}>
//                     <Typography variant="body2" sx={{ fontWeight: 600 }}>🎉 Congratulations! You're Selected</Typography>
//                     <Typography variant="caption">
//                       Final status updated • Wait for offer letter from placement team
//                     </Typography>
//                   </Alert>
//                 )}

//                 {appStatus === 'Interview' && (
//                   <Alert severity="info" icon={<Event />}>
//                     <Typography variant="body2" sx={{ fontWeight: 600 }}>Interview Round Scheduled</Typography>
//                     <Typography variant="caption">
//                       You've been moved to interview stage • Check Overview tab for details
//                     </Typography>
//                   </Alert>
//                 )}

//                 {appStatus === 'Shortlisted' && (
//                   <Alert severity="success" icon={<TipsAndUpdates />}>
//                     <Typography variant="body2" sx={{ fontWeight: 600 }}>Application Shortlisted</Typography>
//                     <Typography variant="caption">
//                       Your application has been shortlisted • Next steps will be communicated soon
//                     </Typography>
//                   </Alert>
//                 )}

//                 {appStatus === 'Rejected' && (
//                   <Alert severity="error" icon={<Warning />}>
//                     <Typography variant="body2" sx={{ fontWeight: 600 }}>Application Not Shortlisted</Typography>
//                     <Typography variant="caption">
//                       {application.feedback || 'Unfortunately, you were not selected for this role. Keep applying to other opportunities!'}
//                     </Typography>
//                   </Alert>
//                 )}

//                 <Alert severity="success" icon={<CheckCircle />}>
//                   <Typography variant="body2" sx={{ fontWeight: 600 }}>Application Submitted</Typography>
//                   <Typography variant="caption">
//                     {formatDate(application.appliedAt)} • Your application was successfully received
//                   </Typography>
//                 </Alert>

//                 {/* Additional system notifications */}
//                 <Alert severity="info" icon={<NotificationAdd />}>
//                   <Typography variant="body2" sx={{ fontWeight: 600 }}>Document Verification Complete</Typography>
//                   <Typography variant="caption">
//                     All submitted documents have been verified by the placement team
//                   </Typography>
//                 </Alert>

//                 <Box sx={{ p: 2, bgcolor: 'action.hover', borderRadius: 1 }}>
//                   <Typography variant="caption" color="text.secondary">
//                     💡 This tab shows all status changes and important notifications in chronological order
//                   </Typography>
//                 </Box>
//               </Stack>
//             </Paper>
//           </Grid>
//         </Grid>
//       )}

//       <WithdrawConfirmation
//         open={withdrawModalOpen}
//         onClose={() => setWithdrawModalOpen(false)}
//         onConfirm={(reason) => withdrawMutation.mutate(reason)}
//         isLoading={withdrawMutation.isPending}
//       />
//     </Container>
//   );
// };

// export default ApplicationDetail;

// pages/ApplicationDetail.jsx

import { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Container,
  Paper,
  Typography,
  Box,
  Button,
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
  Chip,
  Collapse,
  IconButton,
  Stack,
  LinearProgress,
  useTheme,
  Tabs,
  Tab,
  Avatar,
  Tooltip,
  CircularProgress,
  Badge
} from '@mui/material';
import Business from '@mui/icons-material/Business';
import CalendarToday from '@mui/icons-material/CalendarToday';
import Description from '@mui/icons-material/Description';
import Download from '@mui/icons-material/Download';
import Event from '@mui/icons-material/Event';
import ArrowBack from '@mui/icons-material/ArrowBack';
import Delete from '@mui/icons-material/Delete';
import Person from '@mui/icons-material/Person';
import Email from '@mui/icons-material/Email';
import Phone from '@mui/icons-material/Phone';
import Schedule from '@mui/icons-material/Schedule';
import ExpandMore from '@mui/icons-material/ExpandMore';
import ExpandLess from '@mui/icons-material/ExpandLess';
import CheckCircle from '@mui/icons-material/CheckCircle';
import Cancel from '@mui/icons-material/Cancel';
import Pending from '@mui/icons-material/Pending';
import Visibility from '@mui/icons-material/Visibility';
import Edit from '@mui/icons-material/Edit';
import AccessTime from '@mui/icons-material/AccessTime';
import TrendingUp from '@mui/icons-material/TrendingUp';
import Warning from '@mui/icons-material/Warning';
import WhatsApp from '@mui/icons-material/WhatsApp';
import ChatBubble from '@mui/icons-material/ChatBubble';
import NotificationAdd from '@mui/icons-material/NotificationAdd';
import Assignment from '@mui/icons-material/Assignment';
import School from '@mui/icons-material/School';
import TipsAndUpdates from '@mui/icons-material/TipsAndUpdates';
import Groups from '@mui/icons-material/Groups';
import BarChart from '@mui/icons-material/BarChart';
import MenuBook from '@mui/icons-material/MenuBook';
import LinkIcon from '@mui/icons-material/Link';
import CheckCircleOutline from '@mui/icons-material/CheckCircleOutline';
import HourglassEmpty from '@mui/icons-material/HourglassEmpty';
import LocalLibrary from '@mui/icons-material/LocalLibrary';
import FolderOpen from '@mui/icons-material/FolderOpen';
import Work from '@mui/icons-material/Work';
import LocationOn from '@mui/icons-material/LocationOn';
import AttachMoney from '@mui/icons-material/AttachMoney';
import SchoolIcon from '@mui/icons-material/School';
import Workspaces from '@mui/icons-material/Workspaces';
import Launch from '@mui/icons-material/Launch';
import FileCopy from '@mui/icons-material/FileCopy';
import Verified from '@mui/icons-material/Verified';
import Error from '@mui/icons-material/Error';
import AccessAlarm from '@mui/icons-material/AccessAlarm';
import MoreVert from '@mui/icons-material/MoreVert';
import FilterList from '@mui/icons-material/FilterList';
import AssignmentTurnedIn from '@mui/icons-material/AssignmentTurnedIn';
import {
  pageBackgroundStyle,
  heroSectionStyle,
  elevatedSurfaceStyle,
  interactiveLiftStyle,
  softInsetStyle,
} from '../theme/designSystem';
import { applicationService } from '../services/applicationService';
import { documentService } from '../services/documentService';
import { driveService } from '../services/driveService';
import { formatDate, formatDateTime } from '../utils/dateFormatter';
import StatusTimeline from '../components/applications/StatusTimeline';
import WithdrawConfirmation from '../components/applications/WithdrawConfirmation';
import FeedbackView from '../components/applications/FeedbackView';
import toast from 'react-hot-toast';

// StatusBadge Component (was imported)
const StatusBadge = ({ status, size = 'medium' }) => {
  const getStatusConfig = () => {
    const configs = {
      'Applied': { color: 'info', icon: <HourglassEmpty />, label: 'Applied' },
      'Shortlisted': { color: 'success', icon: <CheckCircleOutline />, label: 'Shortlisted' },
      'Interview': { color: 'warning', icon: <Event />, label: 'Interview' },
      'Selected': { color: 'success', icon: <CheckCircle />, label: 'Selected' },
      'Rejected': { color: 'error', icon: <Cancel />, label: 'Rejected' },
      'Withdrawn': { color: 'default', icon: <Delete />, label: 'Withdrawn' }
    };
    return configs[status] || configs['Applied'];
  };

  const config = getStatusConfig();
  const fontSize = size === 'large' ? '1rem' : '0.875rem';
  const padding = size === 'large' ? '6px 16px' : '4px 12px';

  return (
    <Chip
      icon={config.icon}
      label={config.label}
      color={config.color}
      variant="filled"
      sx={{
        fontWeight: 600,
        fontSize,
        padding,
        '& .MuiChip-icon': {
          fontSize: size === 'large' ? '1.25rem' : '1rem'
        }
      }}
    />
  );
};

// DocumentCard Component
const DocumentCard = ({ document, docName, onDownload }) => {
  const getStatusInfo = () => {
    if (!document) {
      return { color: 'error', icon: <Cancel />, label: 'Not Submitted', tooltip: 'Document not submitted' };
    }
    
    switch (document.verificationStatus) {
      case 'Verified':
        return { color: 'success', icon: <Verified />, label: 'Verified', tooltip: 'Document verified' };
      case 'Rejected':
        return { color: 'error', icon: <Error />, label: 'Rejected', tooltip: `Rejected: ${document.rejectionReason || 'No reason provided'}` };
      case 'Pending':
      default:
        return { color: 'warning', icon: <HourglassEmpty />, label: 'Pending', tooltip: 'Verification pending' };
    }
  };

  const statusInfo = getStatusInfo();

  return (
    <Card variant="outlined" sx={(theme) => ({ ...interactiveLiftStyle(theme), height: '100%' })}>
      <CardContent sx={{ p: 2, height: '100%', display: 'flex', flexDirection: 'column' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Description color="action" />
            <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
              {docName}
            </Typography>
          </Box>
          <Tooltip title={statusInfo.tooltip}>
            <Chip
              icon={statusInfo.icon}
              label={statusInfo.label}
              size="small"
              color={statusInfo.color}
              sx={{ height: 24, fontSize: '0.75rem' }}
            />
          </Tooltip>
        </Box>

        {document ? (
          <>
            <Box sx={{ flex: 1, mb: 2 }}>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                File Name
              </Typography>
              <Typography variant="body2" sx={{ fontWeight: 500, fontSize: '0.875rem' }}>
                {document.name || 'Unknown'}
              </Typography>
              
              {document.uploadedAt && (
                <>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1, mb: 0.5 }}>
                    Uploaded
                  </Typography>
                  <Typography variant="body2" sx={{ fontSize: '0.75rem' }}>
                    {formatDate(document.uploadedAt)}
                  </Typography>
                </>
              )}
            </Box>

            <Button
              fullWidth
              variant="contained"
              size="small"
              startIcon={<Download />}
              onClick={onDownload}
              disabled={!document}
            >
              Download
            </Button>
          </>
        ) : (
          <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Alert severity="warning" sx={{ py: 1, width: '100%' }}>
              <Typography variant="caption">
                Please upload this document
              </Typography>
            </Alert>
          </Box>
        )}
      </CardContent>
    </Card>
  );
};

// ContactCard Component
const ContactCard = ({ contact, company, applicationId, sx }) => {
  return (
    <Paper sx={(theme) => ({ ...elevatedSurfaceStyle(theme), p: 3, ...sx })}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
        <Avatar sx={{ bgcolor: 'primary.main', width: 56, height: 56 }}>
          <Person sx={{ fontSize: 32 }} />
        </Avatar>
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            {contact.name}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {contact.role || 'Placement Coordinator'}
          </Typography>
        </Box>
      </Box>

      <Stack spacing={2}>
        <Box>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
            Email
          </Typography>
          <Button
            fullWidth
            variant="outlined"
            size="small"
            startIcon={<Email />}
            href={`mailto:${contact.email}?subject=Query: ${company} Application (ID: ${applicationId})`}
            sx={{ justifyContent: 'flex-start' }}
          >
            {contact.email}
          </Button>
        </Box>

        <Box>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
            Phone
          </Typography>
          <Button
            fullWidth
            variant="outlined"
            size="small"
            startIcon={<Phone />}
            href={`tel:${contact.phone}`}
            sx={{ justifyContent: 'flex-start' }}
          >
            {contact.phone}
          </Button>
        </Box>

        {contact.whatsapp && (
          <Box>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
              WhatsApp
            </Typography>
            <Button
              fullWidth
              variant="contained"
              color="success"
              size="small"
              startIcon={<WhatsApp />}
              href={`https://wa.me/${contact.whatsapp}?text=Hi, I have a query regarding ${company} placement drive (Application ID: ${applicationId})`}
              target="_blank"
              sx={{ justifyContent: 'flex-start' }}
            >
              Message on WhatsApp
            </Button>
          </Box>
        )}

        {contact.officeHours && (
          <Alert severity="info" icon={<AccessAlarm />} sx={{ mt: 1 }}>
            <Typography variant="caption">
              Available: {contact.officeHours}
            </Typography>
          </Alert>
        )}
      </Stack>
    </Paper>
  );
};

// StatsCard Component
// StatsCard Component - Fixed version
const StatsCard = ({ title, value, icon, color = 'primary', sx }) => {
  return (
    <Paper sx={(theme) => ({ ...interactiveLiftStyle(theme), p: 2, textAlign: 'center', ...sx })}>
      <Box sx={{ 
        width: 48, 
        height: 48, 
        borderRadius: '50%', 
        bgcolor: `${color}.light`, 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center',
        margin: '0 auto 12px auto'
      }}>
        {icon && (
          <Box sx={{ 
            fontSize: 24, 
            color: `${color}.main`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            {icon}
          </Box>
        )}
      </Box>
      <Typography variant="h5" sx={{ fontWeight: 700, mb: 0.5, color: `${color}.main` }}>
        {value}
      </Typography>
      <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.75rem' }}>
        {title}
      </Typography>
    </Paper>
  );
};
// Main ApplicationDetail Component
const ApplicationDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const theme = useTheme();
  const [withdrawModalOpen, setWithdrawModalOpen] = useState(false);
  const [currentTab, setCurrentTab] = useState(0);
  const [timelineExpanded, setTimelineExpanded] = useState(true);
  const isDarkMode = theme.palette.mode === 'dark';

  // Queries
  const { data: application, isLoading, error } = useQuery({
    queryKey: ['application', id],
    queryFn: () => applicationService.getApplicationByIdWithFallback(id),
    retry: 2
  });

  const { data: documents = [], isLoading: documentsLoading } = useQuery({
    queryKey: ['myDocuments'],
    queryFn: documentService.getMyDocuments
  });

  const { data: driveDetails, isLoading: driveLoading } = useQuery({
    queryKey: ['drive', application?.driveId],
    queryFn: () => driveService.getDriveById(application.driveId),
    enabled: !!application?.driveId
  });

  const withdrawMutation = useMutation({
    mutationFn: (reason) => applicationService.withdrawApplication(id, reason),
    onSuccess: () => {
      queryClient.invalidateQueries(['application', id]);
      queryClient.invalidateQueries(['myApplications']);
      toast.success('Application withdrawn successfully');
      navigate('/student/applications');
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to withdraw application');
    }
  });

  // Memoized values
  const appStatus = application?.status || 'Applied';
  const canWithdraw = useMemo(() => 
    ['Applied', 'Shortlisted'].includes(appStatus), 
    [appStatus]
  );

  const timeline = useMemo(() => [
    { 
      title: 'Application Submitted', 
      description: 'Your application was successfully received',
      status: 'completed', 
      date: application?.appliedAt,
      icon: <CheckCircle />
    },
    { 
      title: 'Document Verification', 
      description: 'Documents are being verified by placement team',
      status: documents.length > 0 ? 'completed' : 'current',
      icon: <Description />
    },
    { 
      title: 'Under Review', 
      description: 'Application is being reviewed by the company',
      status: appStatus !== 'Applied' ? 'completed' : 'current',
      icon: <Visibility />
    },
    { 
      title: 'Shortlisting', 
      description: 'Eligibility check and initial screening',
      status: ['Shortlisted', 'Interview', 'Selected'].includes(appStatus) ? 'completed' : 
              appStatus === 'Rejected' ? 'rejected' : 'pending',
      icon: <FilterList />
    },
    { 
      title: 'Interview Round', 
      description: 'Technical/HR interview process',
      status: appStatus === 'Interview' ? 'current' : 
              appStatus === 'Selected' ? 'completed' : 'pending',
      icon: <Event />
    },
    { 
      title: 'Final Result', 
      description: 'Final selection decision',
      status: appStatus === 'Selected' ? 'completed' : 
              appStatus === 'Rejected' ? 'rejected' : 'pending',
      icon: <AssignmentTurnedIn />
    }
  ], [appStatus, application?.appliedAt, documents.length]);

  // Calculate progress
  const progressPercentage = useMemo(() => {
    const completedSteps = timeline.filter(t => t.status === 'completed').length;
    return Math.round((completedSteps / timeline.length) * 100);
  }, [timeline]);

  // Deadline calculation
  const deadlineInfo = useMemo(() => {
    const deadline = application?.deadline || driveDetails?.deadline;
    if (!deadline) return null;

    const daysUntilDeadline = Math.ceil((new Date(deadline) - new Date()) / (1000 * 60 * 60 * 24));
    const totalDays = Math.ceil((new Date(deadline) - new Date(application.appliedAt)) / (1000 * 60 * 60 * 24));
    const elapsedDays = Math.ceil((new Date() - new Date(application.appliedAt)) / (1000 * 60 * 60 * 24));
    const progress = Math.min(100, Math.max(0, (elapsedDays / totalDays) * 100));

    return {
      deadline,
      daysUntilDeadline,
      progress,
      color: daysUntilDeadline <= 0 ? 'error' : 
             daysUntilDeadline <= 2 ? 'error' : 
             daysUntilDeadline <= 5 ? 'warning' : 'success'
    };
  }, [application, driveDetails]);

  // Normalize selection process to array
  const normalizedSelectionProcess = useMemo(() => {
    if (!driveDetails?.selectionProcess) return [];
    
    // If it's already an array
    if (Array.isArray(driveDetails.selectionProcess)) {
      // If array of objects or strings, keep as-is
      return driveDetails.selectionProcess;
    }
    
    // If it's a string, split by arrow
    if (typeof driveDetails.selectionProcess === 'string') {
      return driveDetails.selectionProcess.split('→').map(s => s.trim());
    }
    
    return [];
  }, [driveDetails?.selectionProcess]);

  // Loading and error states
  if (isLoading) {
    return (
      <Container sx={{ py: 8 }}>
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
          <CircularProgress size={60} />
        </Box>
      </Container>
    );
  }

  if (error || !application) {
    return (
      <Container sx={{ py: 4 }}>
        <Alert 
          severity="error" 
          sx={{ mb: 3 }}
          action={
            <Button color="inherit" size="small" onClick={() => navigate('/student/applications')}>
              GO BACK
            </Button>
          }
        >
          <Typography variant="h6" gutterBottom>
            Application Not Found
          </Typography>
          <Typography variant="body2">
            The application you're looking for doesn't exist or you don't have access to it.
          </Typography>
        </Alert>
      </Container>
    );
  }

  // Handlers
  const handleViewDrive = () => {
    if (application.driveId) {
      navigate(`/student/drives?openDrive=${application.driveId}`);
    }
  };

  const handleUpdateDocuments = () => {
    if (application?.driveId) {
      navigate(`/student/drives?openDrive=${application.driveId}`);
    }
  };

  const handleManageDocuments = () => {
    if (application?.driveId) {
      navigate(`/student/drives?openDrive=${application.driveId}`);
    }
  };

  const handleDownloadDocument = async (selectedDoc) => {
    if (!selectedDoc) return;
    
    try {
      const res = await documentService.downloadDocument(selectedDoc.id || selectedDoc._id);
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = window.document.createElement('a');
      a.href = url;
      a.download = selectedDoc.name || `${selectedDoc.documentType}.pdf`;
      window.document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Document downloaded successfully');
    } catch {
      toast.error('Failed to download document');
    }
  };

  return (
    <Container maxWidth="lg" sx={(theme) => ({ ...pageBackgroundStyle(theme), py: 3 })}>
      {/* Header Section */}
      <Paper sx={(theme) => ({
        ...heroSectionStyle(theme),
        p: 3,
        mb: 3,
        position: 'relative',
        overflow: 'hidden'
      })}>
        {/* Back button and breadcrumbs */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Button 
            startIcon={<ArrowBack />} 
            onClick={() => navigate('/student/applications')}
            variant="text"
            sx={{ color: 'text.secondary' }}
          >
            Back
          </Button>
          <Breadcrumbs>
            <Link 
              onClick={() => navigate('/student/applications')} 
              sx={{ cursor: 'pointer', textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}
            >
              My Applications
            </Link>
            <Typography color="text.primary" sx={{ fontWeight: 600 }}>
              {driveDetails?.company || application.company}
            </Typography>
          </Breadcrumbs>
        </Box>

        {/* Company and Position */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 3, mb: 3 }}>
          <Avatar
            sx={{
              width: 80,
              height: 80,
              bgcolor: 'primary.main',
              fontSize: 32,
              fontWeight: 'bold',
              boxShadow: 3
            }}
          >
            {(driveDetails?.company || application.company).charAt(0)}
          </Avatar>
          <Box sx={{ flex: 1 }}>
            <Typography variant="h4" sx={{ fontWeight: 800, mb: 0.5, fontSize: { xs: '1.5rem', md: '2rem' } }}>
              {driveDetails?.company || application.company}
            </Typography>
            <Typography variant="h6" color="primary" sx={{ fontWeight: 600, fontSize: { xs: '1rem', md: '1.25rem' } }}>
              {driveDetails?.role || application.position}
            </Typography>
          </Box>
          <StatusBadge status={application.status} size="large" />
        </Box>

        <Divider sx={{ my: 2 }} />

        {/* Quick Info Row */}
        <Grid container spacing={2}>
          <Grid size={{ xs: 6, md: 3 }}>
            <Box sx={{ textAlign: 'center' }}>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>Package</Typography>
              <Typography variant="h6" sx={{ fontWeight: 700, color: 'success.main' }}>₹{driveDetails?.ctc || application.package} LPA</Typography>
            </Box>
          </Grid>
          <Grid size={{ xs: 6, md: 3 }}>
            <Box sx={{ textAlign: 'center' }}>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>Applied On</Typography>
              <Typography variant="body1" sx={{ fontWeight: 600 }}>{formatDate(application.appliedAt)}</Typography>
            </Box>
          </Grid>
          <Grid size={{ xs: 6, md: 3 }}>
            <Box sx={{ textAlign: 'center' }}>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>Application ID</Typography>
              <Typography variant="body1" sx={{ fontWeight: 600 }}>#{application.id}</Typography>
            </Box>
          </Grid>
          <Grid size={{ xs: 6, md: 3 }}>
            <Box sx={{ textAlign: 'center' }}>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>Progress</Typography>
              <Typography variant="h6" sx={{ fontWeight: 700, color: 'primary.main' }}>{progressPercentage}%</Typography>
            </Box>
          </Grid>
        </Grid>
      </Paper>

      {/* Deadline Alert */}
      {deadlineInfo && (
        <Alert 
          severity={deadlineInfo.color}
          icon={<Warning />}
          sx={{ mb: 3 }}
        >
          <Box sx={{ width: '100%' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                {deadlineInfo.daysUntilDeadline <= 0 
                  ? '⚠️ Deadline Passed' 
                  : `⏰ Deadline in ${deadlineInfo.daysUntilDeadline} day${deadlineInfo.daysUntilDeadline !== 1 ? 's' : ''}`}
              </Typography>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                {Math.round(deadlineInfo.progress)}%
              </Typography>
            </Box>
            <LinearProgress 
              variant="determinate" 
              value={deadlineInfo.progress} 
              color={deadlineInfo.color}
              sx={{ height: 6, borderRadius: 3 }}
            />
            <Typography variant="caption" sx={{ display: 'block', mt: 0.5 }}>
              Deadline: {formatDate(deadlineInfo.deadline)}
            </Typography>
          </Box>
        </Alert>
      )}

      {/* Action Buttons */}
      <Stack direction="row" spacing={2} sx={{ mb: 3, flexWrap: 'wrap', gap: 1 }}>
        <Tooltip title="View complete drive details">
          <Button
            variant="contained"
            startIcon={<Visibility />}
            onClick={handleViewDrive}
            disabled={!application.driveId}
            sx={{ minWidth: 180 }}
          >
            Drive Details
          </Button>
        </Tooltip>
        
        <Tooltip title="Update your documents">
          <Button
            variant="outlined"
            startIcon={<Edit />}
            onClick={handleUpdateDocuments}
          >
            Update Documents
          </Button>
        </Tooltip>

        {canWithdraw && (
          <Tooltip title="Withdraw this application">
            <Button
              variant="outlined"
              color="error"
              startIcon={<Delete />}
              onClick={() => setWithdrawModalOpen(true)}
            >
              Withdraw
            </Button>
          </Tooltip>
        )}

        {application.interviewLink && (
          <Button
            variant="contained"
            color="success"
            startIcon={<LinkIcon />}
            href={application.interviewLink}
            target="_blank"
            sx={{ ml: 'auto' }}
          >
            Join Interview
          </Button>
        )}
      </Stack>

      {/* Tabs */}
      <Paper sx={(theme) => ({ ...elevatedSurfaceStyle(theme), mb: 3, borderRadius: 2 })}>
        <Tabs 
          value={currentTab} 
          onChange={(e, newValue) => setCurrentTab(newValue)}
          variant="scrollable"
          scrollButtons="auto"
          sx={{
            '& .MuiTab-root': {
              textTransform: 'none',
              fontWeight: 600,
              minHeight: 60,
              fontSize: '0.938rem'
            }
          }}
        >
          <Tab label="Overview" icon={<TrendingUp />} iconPosition="start" />
          <Tab label="Documents" icon={<Description />} iconPosition="start" />
          <Tab label="Drive Details" icon={<Business />} iconPosition="start" />
          <Tab label="Timeline" icon={<AccessTime />} iconPosition="start" />
          <Tab label="Support" icon={<Person />} iconPosition="start" />
        </Tabs>
      </Paper>

      {/* Tab Content */}
      {currentTab === 0 && (
        <Grid container spacing={3}>
          {/* Left Column - Main Content */}
          <Grid size={{ xs: 12, md: 8 }}>
            {/* Progress Timeline */}
            <Paper sx={(theme) => ({ ...elevatedSurfaceStyle(theme), p: 3, mb: 3 })}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                <Typography variant="h6" sx={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1 }}>
                  <TrendingUp color="primary" />
                  Application Progress
                </Typography>
                <Chip 
                  label={`${progressPercentage}% Complete`}
                  color="primary"
                  size="small"
                  sx={{ fontWeight: 600 }}
                />
              </Box>
              
              <LinearProgress 
                variant="determinate" 
                value={progressPercentage} 
                sx={{ height: 8, borderRadius: 4, mb: 3 }}
              />
              
              <Collapse in={timelineExpanded} timeout="auto">
                <Stack spacing={2}>
                  {timeline.map((step, index) => (
                    <Paper 
                      key={index}
                      variant="outlined"
                      sx={{ 
                        p: 2, 
                        borderLeft: 4,
                        borderLeftColor: step.status === 'completed' ? 'success.main' : 
                                        step.status === 'current' ? 'primary.main' : 
                                        step.status === 'rejected' ? 'error.main' : 'grey.300'
                      }}
                    >
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                        <Box sx={{ 
                          width: 36, 
                          height: 36, 
                          borderRadius: '50%', 
                          bgcolor: step.status === 'completed' ? 'success.main' : 
                                  step.status === 'current' ? 'primary.main' : 
                                  step.status === 'rejected' ? 'error.main' : 'grey.300',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: 'white'
                        }}>
                          {step.icon}
                        </Box>
                        <Box sx={{ flex: 1 }}>
                          <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                            {step.title}
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            {step.description}
                          </Typography>
                        </Box>
                        {step.date && (
                          <Typography variant="caption" color="text.secondary">
                            {formatDate(step.date)}
                          </Typography>
                        )}
                      </Box>
                    </Paper>
                  ))}
                </Stack>
              </Collapse>
              
              <Box sx={{ textAlign: 'center', mt: 2 }}>
                <Button 
                  size="small" 
                  onClick={() => setTimelineExpanded(!timelineExpanded)}
                  endIcon={timelineExpanded ? <ExpandLess /> : <ExpandMore />}
                >
                  {timelineExpanded ? 'Show Less' : 'Show Full Timeline'}
                </Button>
              </Box>
            </Paper>

            {/* Next Steps */}
            <Paper sx={(theme) => ({ ...softInsetStyle(theme), p: 3, mb: 3, borderLeft: 4, borderColor: 'primary.main' })}>
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                <TipsAndUpdates color="primary" />
                Next Steps & Recommendations
              </Typography>
              <List disablePadding>
                {(() => {
                  const steps = [
                    { text: 'Regularly check your email for updates', icon: <Email /> },
                    { text: 'Keep your documents updated and verified', icon: <Description /> },
                  ];

                  switch (appStatus) {
                    case 'Applied':
                      return [
                        { text: 'Application is under review by the placement team', icon: <HourglassEmpty /> },
                        ...steps,
                        deadlineInfo && { text: `Deadline: ${formatDate(deadlineInfo.deadline)}`, icon: <Warning /> },
                      ].filter(Boolean);

                    case 'Shortlisted':
                      return [
                        { text: 'Congratulations! You have been shortlisted', icon: <CheckCircleOutline /> },
                        { text: 'Prepare for the next round (interview/test)', icon: <TipsAndUpdates /> },
                        { text: 'Research about the company and role', icon: <Business /> },
                        ...steps,
                      ];

                    case 'Interview':
                      return [
                        { text: application.interviewDate ? `Interview scheduled for ${formatDateTime(application.interviewDate)}` : 'Interview details coming soon', icon: <Event /> },
                        { text: 'Prepare your introduction and key achievements', icon: <Person /> },
                        { text: 'Review technical concepts for your role', icon: <SchoolIcon /> },
                        ...steps,
                      ];

                    case 'Selected':
                      return [
                        { text: '🎉 Congratulations! Offer letter will be shared soon', icon: <CheckCircle /> },
                        { text: 'Prepare required documents for joining formalities', icon: <FolderOpen /> },
                        { text: 'Review the offer details carefully', icon: <Description /> },
                        ...steps,
                      ];

                    case 'Rejected':
                      return [
                        { text: 'Stay positive - More opportunities ahead!', icon: <TrendingUp /> },
                        { text: 'Apply to other open drives', icon: <Workspaces /> },
                        { text: 'Work on areas of improvement', icon: <School /> },
                        ...steps,
                      ];

                    default:
                      return steps;
                  }
                })().map((step, index) => (
                  <ListItem key={index} sx={{ py: 1, px: 0 }}>
                    <ListItemIcon sx={{ minWidth: 40 }}>
                      {step.icon}
                    </ListItemIcon>
                    <ListItemText 
                      primary={step.text}
                      primaryTypographyProps={{ 
                        fontSize: '0.938rem',
                        fontWeight: step.text.includes('Congratulations') ? 700 : 400
                      }}
                    />
                  </ListItem>
                ))}
              </List>
            </Paper>

            {/* Feedback */}
            {application.feedback && (
              <FeedbackView feedback={application.feedback} />
            )}

            {/* Preparation Resources - Prominent Position */}
            <Paper sx={(theme) => ({ ...softInsetStyle(theme), p: 3, border: 1, borderColor: 'info.light' })}>
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                <LocalLibrary color="info" />
                Preparation Resources
              </Typography>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Button
                    fullWidth
                    variant="outlined"
                    startIcon={<MenuBook />}
                    onClick={() => window.open(`https://www.google.com/search?q=${driveDetails?.company || application.company}+interview+questions+${driveDetails?.role || application.position}`, '_blank')}
                    sx={{ justifyContent: 'flex-start' }}
                  >
                    Interview Questions
                  </Button>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Button
                    fullWidth
                    variant="outlined"
                    startIcon={<Business />}
                    onClick={() => window.open(`https://www.glassdoor.co.in/Reviews/${driveDetails?.company || application.company}-Reviews`, '_blank')}
                    sx={{ justifyContent: 'flex-start' }}
                  >
                    Company Reviews
                  </Button>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Button
                    fullWidth
                    variant="outlined"
                    startIcon={<School />}
                    onClick={() => window.open(`https://www.linkedin.com/search/results/companies/?keywords=${driveDetails?.company || application.company}`, '_blank')}
                    sx={{ justifyContent: 'flex-start' }}
                  >
                    LinkedIn Research
                  </Button>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Button
                    fullWidth
                    variant="outlined"
                    startIcon={<Assignment />}
                    onClick={() => application?.driveId && navigate(`/student/drives?openDrive=${application.driveId}`)}
                    sx={{ justifyContent: 'flex-start' }}
                  >
                    Resume Templates
                  </Button>
                </Grid>
              </Grid>
              <Alert severity="info" sx={{ mt: 2, fontSize: '0.813rem' }}>
                💡 <strong>Pro Tip:</strong> Connect with seniors who got placed in {driveDetails?.company || application.company} for insider tips!
              </Alert>
            </Paper>
          </Grid>

          {/* Right Column - Sidebar */}
          <Grid size={{ xs: 12, md: 4 }}>
            {/* Contact Information */}
            {(driveDetails?.contactPerson || application.contactPerson) && (
              <ContactCard 
                contact={driveDetails?.contactPerson || application.contactPerson}
                company={driveDetails?.company || application.company}
                applicationId={application.id}
                sx={{ mb: 3 }}
              />
            )}

            {/* Application Analytics */}
            <Paper sx={(theme) => ({ ...elevatedSurfaceStyle(theme), p: 3 })}>
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                <BarChart color="primary" />
                Drive Analytics
              </Typography>
              <Stack spacing={2}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', p: 1.5, bgcolor: (theme) => theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'action.hover', borderRadius: 1 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Groups color="action" fontSize="small" />
                    <Typography variant="body2" sx={{ fontSize: '0.875rem' }}>Total Applications</Typography>
                  </Box>
                  <Chip 
                    label={driveDetails?.transparencyMetrics?.appliedCount || 0} 
                    size="small" 
                    color="info" 
                    sx={{ fontWeight: 600 }} 
                  />
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', p: 1.5, bgcolor: (theme) => theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'action.hover', borderRadius: 1 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <CheckCircle color="action" fontSize="small" />
                    <Typography variant="body2" sx={{ fontSize: '0.875rem' }}>Eligible Students</Typography>
                  </Box>
                  <Chip 
                    label={driveDetails?.transparencyMetrics?.eligibleCount || 0} 
                    size="small" 
                    color="success" 
                    sx={{ fontWeight: 600 }} 
                  />
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', p: 1.5, bgcolor: (theme) => theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'action.hover', borderRadius: 1 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Visibility color="action" fontSize="small" />
                    <Typography variant="body2" sx={{ fontSize: '0.875rem' }}>Total Views</Typography>
                  </Box>
                  <Chip 
                    label={driveDetails?.transparencyMetrics?.viewCount || 0} 
                    size="small" 
                    color="primary" 
                    sx={{ fontWeight: 600 }} 
                  />
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', p: 1.5, bgcolor: (theme) => theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'action.hover', borderRadius: 1 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <AccessTime color="action" fontSize="small" />
                    <Typography variant="body2" sx={{ fontSize: '0.875rem' }}>Posted On</Typography>
                  </Box>
                  <Typography variant="body2" sx={{ fontWeight: 600, fontSize: '0.875rem' }}>
                    {driveDetails?.postedDate ? formatDate(driveDetails.postedDate) : '—'}
                  </Typography>
                </Box>
              </Stack>
            </Paper>
          </Grid>
        </Grid>
      )}

      {currentTab === 1 && (
        <Paper sx={(theme) => ({ ...elevatedSurfaceStyle(theme), p: 3 })}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
            <Typography variant="h6" sx={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1 }}>
              <Description color="primary" />
              Submitted Documents
            </Typography>
            <Button 
              variant="contained" 
              startIcon={<Edit />}
              onClick={handleManageDocuments}
              size="small"
            >
              Manage All
            </Button>
          </Box>

          {documentsLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
              <CircularProgress />
            </Box>
          ) : (
          <Grid container spacing={3}>
            {['Resume', '10th', '12th', 'Degree'].map((docName) => {
              const doc = documents.find(d => {
                const docType = (d.documentType || '').toLowerCase().trim();
                const reqDoc = docName.toLowerCase().trim();
                if (docType === reqDoc) return true;
                if (docType.includes(reqDoc) || reqDoc.includes(docType)) return true;
                if ((docType.includes('resume') || docType.includes('cv')) && (reqDoc.includes('resume') || reqDoc.includes('cv'))) return true;
                if (docType.includes('marksheet') && reqDoc.includes('marksheet')) {
                  if (docType.includes('10') && reqDoc.includes('10')) return true;
                  if (docType.includes('12') && reqDoc.includes('12')) return true;
                  if (docType.includes('graduation') && reqDoc.includes('degree')) return true;
                }
                return false;
              });

              return (
                <Grid size={{ xs: 12, sm: 6, md: 3 }} key={docName}>
                  <DocumentCard
                    document={doc}
                    docName={docName}
                    onDownload={() => handleDownloadDocument(doc)}
                  />
                </Grid>
              );
            })}
          </Grid>
          )}

          {documents.length === 0 && !documentsLoading && (
            <Alert severity="warning" sx={{ mt: 3 }}>
              No documents submitted yet. Please upload your documents for this application.
            </Alert>
          )}
        </Paper>
      )}

      {currentTab === 2 && (
        <Paper sx={(theme) => ({ ...elevatedSurfaceStyle(theme), p: 3 })}>
          <Typography variant="h6" sx={{ fontWeight: 700, mb: 3 }}>
            Drive Details
          </Typography>
          {driveLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
              <CircularProgress />
            </Box>
          ) : !driveDetails ? (
            <Alert severity="info">
              <Typography variant="body2">Drive details not available. Please contact placement team.</Typography>
            </Alert>
          ) : (
          <Grid container spacing={3}>
            <Grid size={{ xs: 12, md: 6 }}>
              <Stack spacing={3}>
                <Box>
                  <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Description color="primary" />
                    About This Opportunity
                  </Typography>
                  <Typography variant="body1" sx={{ lineHeight: 1.7, mb: 2 }}>
                    {driveDetails.description || driveDetails.purpose || 'No description available'}
                  </Typography>
                  
                  {driveDetails.responsibilities && driveDetails.responsibilities.length > 0 && (
                    <Box sx={{ mt: 2 }}>
                      <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>Key Responsibilities:</Typography>
                      <List dense>
                        {driveDetails.responsibilities.map((resp, idx) => (
                          <ListItem key={idx} sx={{ py: 0.5, px: 0 }}>
                            <ListItemIcon sx={{ minWidth: 28 }}>
                              <CheckCircle color="primary" fontSize="small" />
                            </ListItemIcon>
                            <ListItemText 
                              primary={resp}
                              primaryTypographyProps={{ fontSize: '0.875rem' }}
                            />
                          </ListItem>
                        ))}
                      </List>
                    </Box>
                  )}
                </Box>

                <Box>
                  <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Work color="primary" />
                    Compensation & Benefits
                  </Typography>
                  <Stack spacing={2}>
                    {driveDetails.ctc && (
                      <Box>
                        <Typography variant="caption" color="text.secondary">CTC Package</Typography>
                        <Typography variant="h6" sx={{ fontWeight: 700, color: 'success.main' }}>₹{driveDetails.ctc} LPA</Typography>
                        {driveDetails.ctcBreakdown && (
                          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                            Base: ₹{driveDetails.ctcBreakdown.base}L | Bonus: ₹{driveDetails.ctcBreakdown.bonus}L
                          </Typography>
                        )}
                      </Box>
                    )}
                    {driveDetails.location && (
                      <Box>
                        <Typography variant="caption" color="text.secondary">Work Location</Typography>
                        <Typography variant="body1" sx={{ fontWeight: 600 }}>
                          {Array.isArray(driveDetails.location) ? driveDetails.location.join(', ') : driveDetails.location}
                        </Typography>
                      </Box>
                    )}
                    {driveDetails.role && (
                      <Box>
                        <Typography variant="caption" color="text.secondary">Role</Typography>
                        <Typography variant="body1" sx={{ fontWeight: 600 }}>{driveDetails.role}</Typography>
                      </Box>
                    )}
                  </Stack>
                </Box>
              </Stack>
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <Stack spacing={3}>
                <Box>
                  <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
                    <SchoolIcon color="primary" />
                    Eligibility Criteria
                  </Typography>
                  <Stack spacing={2}>
                    {driveDetails.eligibilityCriteria?.minCGPA && (
                      <Box>
                        <Typography variant="caption" color="text.secondary">Minimum CGPA</Typography>
                        <Typography variant="body1" sx={{ fontWeight: 700, color: 'primary.main' }}>
                          {driveDetails.eligibilityCriteria.minCGPA} / 10
                        </Typography>
                      </Box>
                    )}
                    {driveDetails.eligibilityCriteria?.branches && driveDetails.eligibilityCriteria.branches.length > 0 && (
                      <Box>
                        <Typography variant="caption" color="text.secondary">Eligible Branches</Typography>
                        <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mt: 0.5 }}>
                          {driveDetails.eligibilityCriteria.branches.map((branch, idx) => (
                            <Chip key={idx} label={branch} size="small" variant="outlined" />
                          ))}
                        </Box>
                      </Box>
                    )}
                    {driveDetails.eligibilityCriteria?.maxBacklogs !== undefined && (
                      <Box>
                        <Typography variant="caption" color="text.secondary">Max Backlogs Allowed</Typography>
                        <Typography variant="body1" sx={{ fontWeight: 600 }}>
                          {driveDetails.eligibilityCriteria.maxBacklogs}
                        </Typography>
                      </Box>
                    )}
                  </Stack>
                </Box>

                {driveDetails.requiredSkills && driveDetails.requiredSkills.length > 0 && (
                  <Box>
                    <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1 }}>
                      Required Skills
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                      {driveDetails.requiredSkills.map((skill, idx) => (
                        <Chip 
                          key={idx} 
                          label={skill} 
                          color="primary" 
                          variant="filled"
                          sx={{ fontWeight: 500 }}
                        />
                      ))}
                    </Box>
                  </Box>
                )}

                {driveDetails.preferredSkills && driveDetails.preferredSkills.length > 0 && (
                  <Box>
                    <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1 }}>
                      Preferred Skills (Good to Have)
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                      {driveDetails.preferredSkills.map((skill, idx) => (
                        <Chip 
                          key={idx} 
                          label={skill} 
                          variant="outlined"
                          sx={{ fontWeight: 500 }}
                        />
                      ))}
                    </Box>
                  </Box>
                )}

                {normalizedSelectionProcess && normalizedSelectionProcess.length > 0 && (
                  <Box>
                    <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Assignment color="primary" />
                      Selection Process
                    </Typography>
                    <List dense>
                      {normalizedSelectionProcess.map((step, idx) => (
                        <ListItem key={idx} sx={{ py: 0.5 }}>
                          <ListItemIcon sx={{ minWidth: 36 }}>
                            <CheckCircle color="primary" fontSize="small" />
                          </ListItemIcon>
                          <ListItemText 
                            primary={typeof step === 'object' ? (step.round || step.name || 'Round') : step}
                            secondary={typeof step === 'object' ? (step.description || null) : null}
                            primaryTypographyProps={{ fontSize: '0.875rem', fontWeight: 500 }}
                          />
                        </ListItem>
                      ))}
                    </List>
                  </Box>
                )}
              </Stack>
            </Grid>
          </Grid>
          )}
        </Paper>
      )}

      {currentTab === 3 && (
        <Paper sx={(theme) => ({ ...elevatedSurfaceStyle(theme), p: 3 })}>
          <Typography variant="h6" sx={{ fontWeight: 700, mb: 3 }}>
            Application Timeline
          </Typography>
          <Stack spacing={2}>
            {timeline.map((step, index) => (
              <Paper 
                key={index}
                variant="outlined"
                sx={{ 
                  p: 2.5,
                  borderLeft: 4,
                  borderLeftColor: step.status === 'completed' ? 'success.main' : 
                                  step.status === 'current' ? 'primary.main' : 
                                  step.status === 'rejected' ? 'error.main' : 'grey.300',
                  position: 'relative'
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2 }}>
                  <Box sx={{ 
                    width: 40, 
                    height: 40, 
                    borderRadius: '50%', 
                    bgcolor: step.status === 'completed' ? 'success.main' : 
                            step.status === 'current' ? 'primary.main' : 
                            step.status === 'rejected' ? 'error.main' : 'grey.300',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'white',
                    flexShrink: 0
                  }}>
                    {step.icon}
                  </Box>
                  <Box sx={{ flex: 1 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                      <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                        {step.title}
                      </Typography>
                      {step.date && (
                        <Chip 
                          label={formatDate(step.date)}
                          size="small"
                          variant="outlined"
                          sx={{ fontSize: '0.75rem' }}
                        />
                      )}
                    </Box>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                      {step.description}
                    </Typography>
                    <Chip 
                      label={step.status === 'completed' ? 'Completed' : 
                             step.status === 'current' ? 'In Progress' : 
                             step.status === 'rejected' ? 'Rejected' : 'Pending'}
                      size="small"
                      color={step.status === 'completed' ? 'success' : 
                             step.status === 'current' ? 'primary' : 
                             step.status === 'rejected' ? 'error' : 'default'}
                      sx={{ fontSize: '0.75rem' }}
                    />
                  </Box>
                </Box>
              </Paper>
            ))}
          </Stack>
        </Paper>
      )}

      {currentTab === 4 && (
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, md: 6 }}>
            <Paper sx={(theme) => ({ ...elevatedSurfaceStyle(theme), p: 3 })}>
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 3, display: 'flex', alignItems: 'center', gap: 1 }}>
                <ChatBubble color="primary" />
                Get Help & Support
              </Typography>
              
              <Stack spacing={2}>
                <Alert severity="info">
                  <Typography variant="body2">
                    Need help with your application? Here are your support options:
                  </Typography>
                </Alert>

                <Box>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>
                    Placement Office Contact
                  </Typography>
                  {(driveDetails?.contactPerson || application.contactPerson) ? (
                    <Box sx={{ p: 2, bgcolor: (theme) => theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'grey.50', borderRadius: 1 }}>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {(driveDetails?.contactPerson || application.contactPerson).name}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {(driveDetails?.contactPerson || application.contactPerson).role}
                      </Typography>
                      <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                        <Button size="small" startIcon={<Email />} href={`mailto:${(driveDetails?.contactPerson || application.contactPerson).email}`}>
                          Email
                        </Button>
                        <Button size="small" startIcon={<Phone />} href={`tel:${(driveDetails?.contactPerson || application.contactPerson).phone}`}>
                          Call
                        </Button>
                      </Stack>
                    </Box>
                  ) : (
                    <Alert severity="warning">
                      <Typography variant="body2">
                        Contact information not available. Please visit the placement office.
                      </Typography>
                    </Alert>
                  )}
                </Box>

                <Box>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>
                    Common Issues & Solutions
                  </Typography>
                  <List dense>
                    {appStatus === 'Applied' && (
                      <>
                        <ListItem sx={{ px: 0 }}>
                          <ListItemText 
                            primary="When will my application be reviewed?"
                            secondary="Applications are typically reviewed within 3-5 business days after submission."
                            primaryTypographyProps={{ fontSize: '0.875rem', fontWeight: 500 }}
                            secondaryTypographyProps={{ fontSize: '0.75rem' }}
                          />
                        </ListItem>
                        <ListItem sx={{ px: 0 }}>
                          <ListItemText 
                            primary="Document verification delayed?"
                            secondary="Allow 3-5 working days. If longer, contact placement office."
                            primaryTypographyProps={{ fontSize: '0.875rem', fontWeight: 500 }}
                            secondaryTypographyProps={{ fontSize: '0.75rem' }}
                          />
                        </ListItem>
                      </>
                    )}
                    {appStatus === 'Shortlisted' && (
                      <>
                        <ListItem sx={{ px: 0 }}>
                          <ListItemText 
                            primary="When will I get interview details?"
                            secondary="Interview schedule will be shared 2-3 days before the interview date."
                            primaryTypographyProps={{ fontSize: '0.875rem', fontWeight: 500 }}
                            secondaryTypographyProps={{ fontSize: '0.75rem' }}
                          />
                        </ListItem>
                        <ListItem sx={{ px: 0 }}>
                          <ListItemText 
                            primary="What should I prepare for?"
                            secondary="Focus on technical concepts, company research, and common interview questions."
                            primaryTypographyProps={{ fontSize: '0.875rem', fontWeight: 500 }}
                            secondaryTypographyProps={{ fontSize: '0.75rem' }}
                          />
                        </ListItem>
                      </>
                    )}
                    {appStatus === 'Interview' && (
                      <>
                        <ListItem sx={{ px: 0 }}>
                          <ListItemText 
                            primary="What if I miss the interview?"
                            secondary="Contact placement team immediately. Rescheduling depends on company policy."
                            primaryTypographyProps={{ fontSize: '0.875rem', fontWeight: 500 }}
                            secondaryTypographyProps={{ fontSize: '0.75rem' }}
                          />
                        </ListItem>
                        <ListItem sx={{ px: 0 }}>
                          <ListItemText 
                            primary="Technical issues during online interview?"
                            secondary="Have backup internet/device ready. Inform interviewer immediately if issues occur."
                            primaryTypographyProps={{ fontSize: '0.875rem', fontWeight: 500 }}
                            secondaryTypographyProps={{ fontSize: '0.75rem' }}
                          />
                        </ListItem>
                      </>
                    )}
                    {appStatus === 'Selected' && (
                      <>
                        <ListItem sx={{ px: 0 }}>
                          <ListItemText 
                            primary="When will I receive the offer letter?"
                            secondary="Offer letters are typically shared within 1-2 weeks after selection."
                            primaryTypographyProps={{ fontSize: '0.875rem', fontWeight: 500 }}
                            secondaryTypographyProps={{ fontSize: '0.75rem' }}
                          />
                        </ListItem>
                        <ListItem sx={{ px: 0 }}>
                          <ListItemText 
                            primary="What documents are needed for joining?"
                            secondary="Keep all educational certificates, ID proofs, and photographs ready."
                            primaryTypographyProps={{ fontSize: '0.875rem', fontWeight: 500 }}
                            secondaryTypographyProps={{ fontSize: '0.75rem' }}
                          />
                        </ListItem>
                      </>
                    )}
                    {appStatus === 'Rejected' && (
                      <>
                        <ListItem sx={{ px: 0 }}>
                          <ListItemText 
                            primary="Can I reapply to the same company?"
                            secondary="Check company policy. Usually, you can reapply after 6 months to 1 year."
                            primaryTypographyProps={{ fontSize: '0.875rem', fontWeight: 500 }}
                            secondaryTypographyProps={{ fontSize: '0.75rem' }}
                          />
                        </ListItem>
                        <ListItem sx={{ px: 0 }}>
                          <ListItemText 
                            primary="How can I improve for next opportunity?"
                            secondary="Review feedback, work on weak areas, and attend placement training sessions."
                            primaryTypographyProps={{ fontSize: '0.875rem', fontWeight: 500 }}
                            secondaryTypographyProps={{ fontSize: '0.75rem' }}
                          />
                        </ListItem>
                      </>
                    )}
                    <ListItem sx={{ px: 0 }}>
                      <ListItemText 
                        primary="Status not updating?"
                        secondary="Some companies take time. Check regularly or contact placement team."
                        primaryTypographyProps={{ fontSize: '0.875rem', fontWeight: 500 }}
                        secondaryTypographyProps={{ fontSize: '0.75rem' }}
                      />
                    </ListItem>
                  </List>
                </Box>
              </Stack>
            </Paper>
          </Grid>

          <Grid size={{ xs: 12, md: 6 }}>
            <Paper sx={(theme) => ({ ...elevatedSurfaceStyle(theme), p: 3 })}>
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 3, display: 'flex', alignItems: 'center', gap: 1 }}>
                <NotificationAdd color="primary" />
                Important Notes
              </Typography>

              <Stack spacing={2}>
                <Alert severity="warning">
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    ⚠️ Important Reminders
                  </Typography>
                  <Typography variant="caption">
                    • Never share your login credentials with anyone
                    • Verify all communication through official placement channels
                    • Report any suspicious activity immediately
                  </Typography>
                </Alert>

                <Alert severity="info">
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    📝 Application Tips
                  </Typography>
                  <Typography variant="caption">
                    • Keep your documents ready and updated
                    • Check your email regularly for updates
                    • Prepare for interviews in advance
                    • Attend all placement training sessions
                  </Typography>
                </Alert>

                <Box sx={{ p: 2, bgcolor: (theme) => theme.palette.mode === 'dark' ? 'rgba(25, 118, 210, 0.1)' : 'primary.lighter', borderRadius: 1 }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>
                    Need Immediate Help?
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2, fontSize: '0.875rem' }}>
                    Visit the placement office during working hours or use the emergency contact:
                  </Typography>
                  <Button 
                    variant="contained" 
                    fullWidth
                    startIcon={<Phone />}
                    href="tel:+911234567890"
                  >
                    Call Emergency: +91 12345 67890
                  </Button>
                </Box>
              </Stack>
            </Paper>
          </Grid>
        </Grid>
      )}

      {/* Withdraw Modal */}
      <WithdrawConfirmation
        open={withdrawModalOpen}
        onClose={() => setWithdrawModalOpen(false)}
        onConfirm={(reason) => withdrawMutation.mutate(reason)}
        isLoading={withdrawMutation.isPending}
      />
    </Container>
  );
};

export default ApplicationDetail;