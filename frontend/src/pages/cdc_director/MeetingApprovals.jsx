import { useState, useEffect } from 'react';
import {
  Box, Container, Paper, Typography, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Button, Stack, Chip, CircularProgress, Alert, IconButton,
  Tooltip, Dialog, DialogTitle, DialogContent, DialogActions, TextField, Tabs, Tab,
  Divider, useTheme, List, ListItem, ListItemText, ListItemIcon
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import VisibilityIcon from '@mui/icons-material/Visibility';
import GroupsIcon from '@mui/icons-material/Groups';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import PersonIcon from '@mui/icons-material/Person';
import EventIcon from '@mui/icons-material/Event';
import VideocamIcon from '@mui/icons-material/Videocam';
import LockIcon from '@mui/icons-material/Lock';
import LinkIcon from '@mui/icons-material/Link';
import HistoryIcon from '@mui/icons-material/History';
import SchoolIcon from '@mui/icons-material/School';
import InfoIcon from '@mui/icons-material/Info';
import toast from 'react-hot-toast';
import { getAllMeetingsDirector, approveMeeting, rejectMeeting } from '../../services/meetingService';
import { pageBackgroundStyle, heroSectionStyle, elevatedSurfaceStyle } from '../../theme/designSystem';

const MeetingApprovals = () => {
  const theme = useTheme();

  const [pendingMeetings, setPendingMeetings] = useState([]);
  const [approvedMeetings, setApprovedMeetings] = useState([]);
  const [rejectedMeetings, setRejectedMeetings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedMeeting, setSelectedMeeting] = useState(null);
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [approveDialogOpen, setApproveDialogOpen] = useState(false);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [activeTab, setActiveTab] = useState(0);
  const [stats, setStats] = useState({ pending: 0, approved: 0, rejected: 0 });

  useEffect(() => {
    fetchMeetingData();
  }, []);

  const fetchMeetingData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await getAllMeetingsDirector();
      const all = response?.data?.meetings || [];

      const pending = all.filter(m => m.status === 'pending');
      const approved = all.filter(m => m.status === 'approved');
      const rejected = all.filter(m => m.status === 'rejected');

      setPendingMeetings(pending);
      setApprovedMeetings(approved);
      setRejectedMeetings(rejected);
      setStats({ pending: pending.length, approved: approved.length, rejected: rejected.length });
    } catch (err) {
      console.error('Error fetching meetings:', err);
      setError(err.message || 'Failed to load meetings');
      toast.error('Failed to load meetings');
    } finally {
      setIsLoading(false);
    }
  };

  const handleViewDetails = (meeting) => { setSelectedMeeting(meeting); setDetailsDialogOpen(true); };
  const handleApproveClick = (meeting) => { setSelectedMeeting(meeting); setApproveDialogOpen(true); };
  const handleRejectClick = (meeting) => { setSelectedMeeting(meeting); setRejectionReason(''); setRejectDialogOpen(true); };

  const handleApproveConfirm = async () => {
    setActionLoading(true);
    try {
      await approveMeeting(selectedMeeting.id);
      toast.success(`Meeting approved: ${selectedMeeting.title}`);
      fetchMeetingData();
      setApproveDialogOpen(false);
      setSelectedMeeting(null);
    } catch (err) {
      toast.error(err.message || 'Failed to approve meeting');
    } finally { setActionLoading(false); }
  };

  const handleRejectConfirm = async () => {
    if (!rejectionReason.trim()) { toast.error('Please provide a rejection reason'); return; }
    setActionLoading(true);
    try {
      await rejectMeeting(selectedMeeting.id, rejectionReason);
      toast.success(`Meeting rejected: ${selectedMeeting.title}`);
      fetchMeetingData();
      setRejectDialogOpen(false);
      setSelectedMeeting(null);
      setRejectionReason('');
    } catch (err) {
      toast.error(err.message || 'Failed to reject meeting');
    } finally { setActionLoading(false); }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return dateString;
      return date.toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' });
    } catch { return dateString; }
  };

  const formatDateTime = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return dateString;
      return date.toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    } catch { return dateString; }
  };

  const getEligibilitySummary = (meeting) => {
    if (meeting.visibilityScope === 'all') return 'All Students';
    const parts = [];
    if (meeting.eligibleBranches?.length) parts.push(meeting.eligibleBranches.join(', '));
    if (meeting.eligibleYears?.length) parts.push(`Year ${meeting.eligibleYears.join(', ')}`);
    if (meeting.minimumCgpa > 0) parts.push(`CGPA ≥ ${meeting.minimumCgpa}`);
    if (meeting.allowedBacklogs >= 0) parts.push(`≤${meeting.allowedBacklogs} backlogs`);
    return parts.join(' • ') || 'All Students';
  };

  const renderMeetingTable = (meetingsList, showActions = false) => {
    if (meetingsList.length === 0) {
      const labels = { 0: ['No pending meeting approvals', 'All meeting requests have been reviewed'],
        1: ['No approved meetings yet', 'Approved meetings will appear here'],
        2: ['No rejected meetings', 'Rejected meetings will appear here'] };
      const [title, desc] = labels[activeTab] || labels[0];
      return (
        <Box sx={{ textAlign: 'center', py: { xs: 6, sm: 8 } }}>
          <GroupsIcon sx={{ fontSize: { xs: 48, sm: 64 }, color: activeTab === 0 ? 'success.main' : activeTab === 2 ? 'error.main' : 'text.disabled', mb: 2 }} />
          <Typography variant="h6" color="text.secondary">{title}</Typography>
          <Typography variant="body2" color="text.secondary">{desc}</Typography>
        </Box>
      );
    }

    return (
      <TableContainer sx={{ overflowX: 'auto' }}>
        <Table sx={{ minWidth: 700 }}>
          <TableHead>
            <TableRow>
              <TableCell><strong>Program Name</strong></TableCell>
              <TableCell><strong>Date</strong></TableCell>
              <TableCell><strong>Time</strong></TableCell>
              <TableCell><strong>Platform</strong></TableCell>
              <TableCell><strong>Created By</strong></TableCell>
              <TableCell><strong>Submitted On</strong></TableCell>
              {showActions ? <TableCell align="center"><strong>Actions</strong></TableCell>
                : <TableCell><strong>Status</strong></TableCell>}
            </TableRow>
          </TableHead>
          <TableBody>
            {meetingsList.map((meeting) => (
              <TableRow key={meeting.id} hover>
                <TableCell>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>{meeting.title}</Typography>
                </TableCell>
                <TableCell>
                  <Typography variant="body2" color="text.secondary">{formatDate(meeting.date)}</Typography>
                </TableCell>
                <TableCell>
                  <Typography variant="body2" color="text.secondary">{meeting.time || 'N/A'}</Typography>
                </TableCell>
                <TableCell>
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <VideocamIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
                    <Typography variant="body2">{meeting.platform || 'N/A'}</Typography>
                  </Stack>
                </TableCell>
                <TableCell>
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <PersonIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
                    <Typography variant="body2">{meeting.createdByName || 'N/A'}</Typography>
                  </Stack>
                </TableCell>
                <TableCell>
                  <Typography variant="body2" color="text.secondary">{formatDateTime(meeting.createdAt)}</Typography>
                </TableCell>
                {showActions ? (
                  <TableCell align="center">
                    <Stack direction="row" spacing={0.5} justifyContent="center">
                      <Tooltip title="View Details">
                        <IconButton color="primary" onClick={() => handleViewDetails(meeting)} disabled={actionLoading} size="small">
                          <VisibilityIcon />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Approve">
                        <IconButton color="success" onClick={() => handleApproveClick(meeting)} disabled={actionLoading} size="small">
                          <CheckCircleIcon />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Reject">
                        <IconButton color="error" onClick={() => handleRejectClick(meeting)} disabled={actionLoading} size="small">
                          <CancelIcon />
                        </IconButton>
                      </Tooltip>
                    </Stack>
                  </TableCell>
                ) : (
                  <TableCell>
                    <Chip label={meeting.status} size="small" variant="filled"
                      color={meeting.status === 'approved' ? 'success' : meeting.status === 'rejected' ? 'error' : 'default'}
                      sx={{ textTransform: 'capitalize', fontWeight: 600 }} />
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    );
  };

  if (isLoading) {
    return (
      <Box sx={pageBackgroundStyle(theme)}>
        <Container maxWidth="xl" sx={{ py: 4 }}>
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '70vh' }}>
            <CircularProgress size={60} />
          </Box>
        </Container>
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={pageBackgroundStyle(theme)}>
        <Container maxWidth="xl" sx={{ py: 4 }}>
          <Paper sx={{ ...elevatedSurfaceStyle(theme), p: 3 }}>
            <Alert severity="error" action={<Button color="inherit" size="small" onClick={fetchMeetingData}>Retry</Button>}>
              {error}
            </Alert>
          </Paper>
        </Container>
      </Box>
    );
  }

  return (
    <Box sx={pageBackgroundStyle(theme)}>
      <Container maxWidth="xl" sx={{ py: { xs: 2, sm: 4 } }}>
        {/* Hero Section */}
        <Box sx={{
          ...heroSectionStyle(theme), px: { xs: 2.5, sm: 4 }, position: 'relative',
          '&::before': {
            ...heroSectionStyle(theme)['&::before'],
            background: theme.palette.mode === 'dark'
              ? 'radial-gradient(circle at top right, rgba(96, 165, 250, 0.12) 0%, transparent 60%)'
              : 'radial-gradient(circle at top right, rgba(255, 255, 255, 0.12) 0%, transparent 60%)',
          }
        }}>
          <Box sx={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', gap: { xs: 2, sm: 3 }, flexWrap: 'wrap' }}>
            <Box sx={{
              width: { xs: 56, sm: 80 }, height: { xs: 56, sm: 80 }, borderRadius: '50%',
              background: theme.palette.mode === 'dark' ? 'rgba(27, 54, 93, 0.2)' : 'rgba(255, 255, 255, 0.25)',
              backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'center',
              border: theme.palette.mode === 'dark' ? '2px solid rgba(27, 54, 93, 0.3)' : '2px solid rgba(255, 255, 255, 0.3)',
              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
            }}>
              <GroupsIcon sx={{ fontSize: { xs: 28, sm: 40 }, color: '#fff' }} />
            </Box>
            <Box sx={{ flex: 1 }}>
              <Typography variant="h4" sx={{ fontWeight: 700, color: '#fff', mb: 0.5, fontSize: { xs: '1.5rem', sm: '2rem' } }}>
                Meeting Approvals
              </Typography>
              <Typography variant="body1" sx={{ color: 'rgba(255, 255, 255, 0.9)', display: 'flex', alignItems: 'center', gap: 1 }}>
                <AccessTimeIcon sx={{ fontSize: 18 }} />
                Review, approve, and manage meeting requests from CDC members
              </Typography>
              <Box sx={{ mt: 1.5, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                <Chip label={`Pending: ${stats.pending}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
                <Chip label={`Approved: ${stats.approved}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
                <Chip label={`Rejected: ${stats.rejected}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
              </Box>
            </Box>
          </Box>
        </Box>

        {/* Tabs */}
        <Paper sx={{ ...elevatedSurfaceStyle(theme), mb: 3, borderRadius: 2 }}>
          <Tabs value={activeTab} onChange={(e, newValue) => setActiveTab(newValue)} variant="fullWidth">
            <Tab label={`Pending (${stats.pending})`} />
            <Tab label={`Approved (${stats.approved})`} />
            <Tab label={`Rejected (${stats.rejected})`} />
          </Tabs>
        </Paper>

        {/* Table */}
        <Paper sx={{ ...elevatedSurfaceStyle(theme), p: { xs: 2, sm: 3 } }}>
          {activeTab === 0 && (
            <>
              <Typography variant="h6" sx={{ mb: 3, fontWeight: 600 }}>Meetings Awaiting Approval</Typography>
              {renderMeetingTable(pendingMeetings, true)}
            </>
          )}
          {activeTab === 1 && (
            <>
              <Typography variant="h6" sx={{ mb: 3, fontWeight: 600 }}>Approved Meetings</Typography>
              {renderMeetingTable(approvedMeetings, false)}
            </>
          )}
          {activeTab === 2 && (
            <>
              <Typography variant="h6" sx={{ mb: 3, fontWeight: 600 }}>Rejected Meetings</Typography>
              {renderMeetingTable(rejectedMeetings, false)}
            </>
          )}
        </Paper>

        {/* Approve Dialog */}
        <Dialog open={approveDialogOpen} onClose={() => { setApproveDialogOpen(false); setSelectedMeeting(null); }} maxWidth="sm" fullWidth>
          <DialogTitle>Approve Meeting</DialogTitle>
          <DialogContent>
            {selectedMeeting && (
              <Box sx={{ pt: 1 }}>
                <Typography variant="body2" color="text.secondary" gutterBottom>Are you sure you want to approve this meeting?</Typography>
                <Box sx={{ mt: 2, p: 2, bgcolor: 'success.light', borderRadius: 2 }}>
                  <Typography variant="body2" sx={{ fontWeight: 600, color: 'success.dark' }} gutterBottom>{selectedMeeting.title}</Typography>
                  <Typography variant="body2" sx={{ color: 'success.dark' }}>{formatDate(selectedMeeting.date)} at {selectedMeeting.time}</Typography>
                </Box>
                <Alert severity="info" sx={{ mt: 2 }}>
                  Once approved, this meeting will become visible to all eligible students.
                </Alert>
              </Box>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => { setApproveDialogOpen(false); setSelectedMeeting(null); }} disabled={actionLoading}>Cancel</Button>
            <Button onClick={handleApproveConfirm} variant="contained" color="success" disabled={actionLoading}
              startIcon={<CheckCircleIcon />} sx={{ minHeight: 44 }}>
              {actionLoading ? 'Approving...' : 'Approve Meeting'}
            </Button>
          </DialogActions>
        </Dialog>

        {/* Reject Dialog */}
        <Dialog open={rejectDialogOpen} onClose={() => { setRejectDialogOpen(false); setSelectedMeeting(null); }} maxWidth="sm" fullWidth>
          <DialogTitle>Reject Meeting</DialogTitle>
          <DialogContent>
            {selectedMeeting && (
              <Box sx={{ mb: 2 }}>
                <Typography variant="body2" color="text.secondary" gutterBottom>You are rejecting:</Typography>
                <Typography variant="h6" gutterBottom>{selectedMeeting.title}</Typography>
              </Box>
            )}
            <TextField autoFocus label="Rejection Reason" multiline rows={4} fullWidth
              value={rejectionReason} onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="Please explain why this meeting request is being rejected..."
              required helperText="This reason will be sent to the CDC member who created this meeting" />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => { setRejectDialogOpen(false); setSelectedMeeting(null); setRejectionReason(''); }} disabled={actionLoading}>Cancel</Button>
            <Button onClick={handleRejectConfirm} variant="contained" color="error"
              disabled={actionLoading || !rejectionReason.trim()} sx={{ minHeight: 44 }}>
              {actionLoading ? 'Rejecting...' : 'Reject Meeting'}
            </Button>
          </DialogActions>
        </Dialog>

        {/* Details Dialog */}
        <Dialog open={detailsDialogOpen} onClose={() => setDetailsDialogOpen(false)} maxWidth="md" fullWidth>
          <DialogTitle>Meeting Details</DialogTitle>
          <DialogContent>
            {selectedMeeting && (
              <Box sx={{ pt: 1 }}>
                <Typography variant="h5" sx={{ fontWeight: 700, mb: 2 }}>{selectedMeeting.title}</Typography>

                <Stack spacing={2} sx={{ mb: 3 }}>
                  <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                    <Chip icon={<EventIcon />} label={formatDate(selectedMeeting.date)} size="small" />
                    <Chip icon={<AccessTimeIcon />} label={selectedMeeting.time || 'N/A'} size="small" />
                    <Chip icon={<VideocamIcon />} label={selectedMeeting.platform || 'N/A'} size="small" />
                    <Chip label={selectedMeeting.status} size="small"
                      color={selectedMeeting.status === 'approved' ? 'success' : selectedMeeting.status === 'rejected' ? 'error' : 'warning'}
                      sx={{ textTransform: 'capitalize', fontWeight: 600 }} />
                  </Stack>

                  {selectedMeeting.meetingLink && (
                    <Box>
                      <Typography variant="caption" color="text.secondary">Meeting Link</Typography>
                      <Typography variant="body2" component="a" href={selectedMeeting.meetingLink} target="_blank" rel="noopener noreferrer"
                        sx={{ display: 'block', color: 'primary.main', wordBreak: 'break-all' }}>
                        {selectedMeeting.meetingLink}
                      </Typography>
                    </Box>
                  )}

                  {selectedMeeting.meetingId && (
                    <Box>
                      <Typography variant="caption" color="text.secondary">Meeting ID</Typography>
                      <Typography variant="body2">{selectedMeeting.meetingId}</Typography>
                    </Box>
                  )}

                  {selectedMeeting.passcode && (
                    <Box>
                      <Typography variant="caption" color="text.secondary">Passcode</Typography>
                      <Typography variant="body2">{selectedMeeting.passcode}</Typography>
                    </Box>
                  )}

                  {selectedMeeting.instructions && (
                    <Box>
                      <Typography variant="caption" color="text.secondary">Instructions</Typography>
                      <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>{selectedMeeting.instructions}</Typography>
                    </Box>
                  )}

                  {selectedMeeting.importantNote && (
                    <Box sx={{ p: 2, bgcolor: 'warning.light', borderRadius: 2, opacity: 0.9 }}>
                      <Typography variant="caption" sx={{ fontWeight: 600, color: 'warning.dark' }}>Important Note</Typography>
                      <Typography variant="body2" sx={{ color: 'warning.dark', whiteSpace: 'pre-wrap' }}>{selectedMeeting.importantNote}</Typography>
                    </Box>
                  )}

                  {selectedMeeting.contact && (
                    <Box>
                      <Typography variant="caption" color="text.secondary">Contact</Typography>
                      <Typography variant="body2">{selectedMeeting.contact}</Typography>
                    </Box>
                  )}

                  <Divider />

                  {/* Eligibility */}
                  <Box>
                    <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
                      <SchoolIcon fontSize="small" /> Eligibility Criteria
                    </Typography>
                    <Chip label={getEligibilitySummary(selectedMeeting)} size="small" variant="outlined" />
                  </Box>

                  <Box>
                    <Typography variant="caption" color="text.secondary">Created By</Typography>
                    <Typography variant="body2">{selectedMeeting.createdByName || 'N/A'} • {formatDateTime(selectedMeeting.createdAt)}</Typography>
                  </Box>

                  {selectedMeeting.rejectionReason && (
                    <Alert severity="error">
                      <Typography variant="caption" sx={{ fontWeight: 600 }}>Rejection Reason:</Typography>
                      <Typography variant="body2">{selectedMeeting.rejectionReason}</Typography>
                    </Alert>
                  )}
                </Stack>

                {/* Approval History */}
                <Divider sx={{ mb: 2 }} />
                <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1.5, display: 'flex', alignItems: 'center', gap: 1 }}>
                  <HistoryIcon fontSize="small" /> Approval History
                </Typography>

                {(!selectedMeeting.approvalHistory || selectedMeeting.approvalHistory.length === 0) ? (
                  <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
                    No approval history yet
                  </Typography>
                ) : (
                  <List dense>
                    {selectedMeeting.approvalHistory.map((entry, idx) => (
                      <ListItem key={idx} sx={{ pl: 0 }}>
                        <ListItemIcon sx={{ minWidth: 36 }}>
                          {entry.action === 'approved'
                            ? <CheckCircleIcon color="success" fontSize="small" />
                            : <CancelIcon color="error" fontSize="small" />}
                        </ListItemIcon>
                        <ListItemText
                          primary={`${entry.action === 'approved' ? 'Approved' : 'Rejected'} by ${entry.byName || entry.by}`}
                          secondary={`${formatDateTime(entry.at)}${entry.reason ? ` — ${entry.reason}` : ''}`}
                        />
                      </ListItem>
                    ))}
                  </List>
                )}
              </Box>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDetailsDialogOpen(false)}>Close</Button>
          </DialogActions>
        </Dialog>
      </Container>
    </Box>
  );
};

export default MeetingApprovals;
