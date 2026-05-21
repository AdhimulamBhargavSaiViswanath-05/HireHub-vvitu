// === OLD PLACEHOLDER CODE (preserved for rollback) ===
// import React from 'react';
// import { Typography, Box, Container, Paper } from '@mui/material';
// import { useTheme } from '@mui/material/styles';
// import GroupsIcon from '@mui/icons-material/Groups';
// import { pageBackgroundStyle, elevatedSurfaceStyle } from '../../theme/designSystem';
// const MeetingInfo = () => {
//   const theme = useTheme();
//   return (
//     <Box sx={pageBackgroundStyle(theme)}>
//       <Container maxWidth="lg" sx={{ py: 4 }}>
//         <Paper sx={{ ...elevatedSurfaceStyle(theme), p: 4 }}>
//           <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
//             <GroupsIcon sx={{ fontSize: 32, color: 'primary.main' }} />
//             <Typography variant="h5" sx={{ fontWeight: 600 }}>Meeting Info</Typography>
//           </Box>
//           <Typography color="text.secondary">
//             This page will contain information about meetings.
//           </Typography>
//         </Paper>
//       </Container>
//     </Box>
//   );
// };
// export default MeetingInfo;
// === END OLD CODE ===

import React, { useState, useEffect, useCallback } from 'react';
import {
  Box, Container, Paper, Typography, Button, TextField, Dialog, DialogTitle,
  DialogContent, DialogActions, Chip, IconButton, CircularProgress, Alert,
  Card, CardContent, Tooltip, MenuItem, Select, FormControl, InputLabel,
  RadioGroup, FormControlLabel, Radio, FormLabel, Fab, Divider, Stack,
  useMediaQuery, Grid
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import GroupsIcon from '@mui/icons-material/Groups';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import EventIcon from '@mui/icons-material/Event';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import VideocamIcon from '@mui/icons-material/Videocam';
import LinkIcon from '@mui/icons-material/Link';
import CloseIcon from '@mui/icons-material/Close';
import SchoolIcon from '@mui/icons-material/School';
import toast from 'react-hot-toast';
import { createMeeting, getMyMeetings, updateMeeting, deleteMeeting } from '../../services/meetingService';
import { pageBackgroundStyle, heroSectionStyle, elevatedSurfaceStyle } from '../../theme/designSystem';

const BRANCH_OPTIONS = ['CSE', 'ECE', 'EEE', 'ME', 'CE', 'IT', 'CSM', 'CSD', 'AID', 'AIDS'];
const YEAR_OPTIONS = ['1', '2', '3', '4'];
const PLATFORM_OPTIONS = ['Google Meet', 'Zoom', 'Microsoft Teams', 'Webex', 'Other'];

const defaultFormData = {
  title: '', date: '', time: '', platform: '',
  meetingLink: '', meetingId: '', passcode: '',
  instructions: '', importantNote: '', contact: '',
  eligibleBranches: [], eligibleYears: [],
  minimumCgpa: 0, allowedBacklogs: -1,
  visibilityScope: 'all'
};

const getStatusColor = (status) => {
  switch (status) {
    case 'pending': return 'warning';
    case 'approved': return 'success';
    case 'rejected': return 'error';
    default: return 'default';
  }
};

const MeetingInfo = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  const [meetings, setMeetings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedMeeting, setSelectedMeeting] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState(defaultFormData);

  const stats = {
    total: meetings.length,
    pending: meetings.filter(m => m.status === 'pending').length,
    approved: meetings.filter(m => m.status === 'approved').length,
    rejected: meetings.filter(m => m.status === 'rejected').length,
  };

  const fetchMeetings = useCallback(async () => {
    setLoading(true);
    try {
      const response = await getMyMeetings();
      const data = response?.data?.meetings || response?.meetings || [];
      setMeetings(data);
    } catch (err) {
      console.error('Error fetching meetings:', err);
      toast.error('Failed to load meetings');
      setMeetings([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMeetings();
  }, [fetchMeetings]);

  const handleOpenCreate = () => {
    setFormData(defaultFormData);
    setIsEditing(false);
    setSelectedMeeting(null);
    setDialogOpen(true);
  };

  const handleOpenEdit = (meeting) => {
    setFormData({
      title: meeting.title || '',
      date: meeting.date || '',
      time: meeting.time || '',
      platform: meeting.platform || '',
      meetingLink: meeting.meetingLink || '',
      meetingId: meeting.meetingId || '',
      passcode: meeting.passcode || '',
      instructions: meeting.instructions || '',
      importantNote: meeting.importantNote || '',
      contact: meeting.contact || '',
      eligibleBranches: meeting.eligibleBranches || [],
      eligibleYears: meeting.eligibleYears || [],
      minimumCgpa: meeting.minimumCgpa || 0,
      allowedBacklogs: meeting.allowedBacklogs ?? -1,
      visibilityScope: meeting.visibilityScope || 'all',
    });
    setSelectedMeeting(meeting);
    setIsEditing(true);
    setDialogOpen(true);
  };

  const handleOpenDelete = (meeting) => {
    setSelectedMeeting(meeting);
    setDeleteDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setSelectedMeeting(null);
    setIsEditing(false);
    setFormData(defaultFormData);
  };

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const validateForm = () => {
    if (!formData.title.trim()) { toast.error('Program/Session Name is required'); return false; }
    if (!formData.date) { toast.error('Date is required'); return false; }
    if (!formData.time) { toast.error('Time is required'); return false; }
    if (!formData.platform) { toast.error('Platform is required'); return false; }
    if (!formData.meetingLink.trim()) { toast.error('Meeting Link is required'); return false; }
    if (!formData.meetingLink.startsWith('http://') && !formData.meetingLink.startsWith('https://')) {
      toast.error('Meeting Link must start with http:// or https://');
      return false;
    }
    return true;
  };

  const handleSave = async () => {
    if (!validateForm()) return;
    setSaving(true);
    try {
      if (isEditing && selectedMeeting) {
        await updateMeeting(selectedMeeting.id, formData);
        toast.success('Meeting updated successfully');
      } else {
        await createMeeting(formData);
        toast.success('Meeting created successfully');
      }
      handleCloseDialog();
      fetchMeetings();
    } catch (err) {
      toast.error(err.message || 'Failed to save meeting');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedMeeting) return;
    setSaving(true);
    try {
      await deleteMeeting(selectedMeeting.id);
      toast.success('Meeting archived successfully');
      setDeleteDialogOpen(false);
      setSelectedMeeting(null);
      fetchMeetings();
    } catch (err) {
      toast.error(err.message || 'Failed to archive meeting');
    } finally {
      setSaving(false);
    }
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

  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    try {
      return new Date(dateStr).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' });
    } catch { return dateStr; }
  };

  // ============== RENDER ==============

  if (loading) {
    return (
      <Box sx={pageBackgroundStyle(theme)}>
        <Container maxWidth="lg" sx={{ py: 4 }}>
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
            <CircularProgress size={60} />
          </Box>
        </Container>
      </Box>
    );
  }

  return (
    <Box sx={pageBackgroundStyle(theme)}>
      <Container maxWidth="lg" sx={{ py: { xs: 2, sm: 3, md: 4 } }}>
        {/* Hero Section */}
        <Box sx={{
          ...heroSectionStyle(theme),
          px: { xs: 2.5, sm: 4 },
          mb: { xs: 2, sm: 3 },
          position: 'relative',
          '&::before': {
            ...heroSectionStyle(theme)['&::before'],
            background: theme.palette.mode === 'dark'
              ? 'radial-gradient(circle at top right, rgba(96, 165, 250, 0.12) 0%, transparent 60%)'
              : 'radial-gradient(circle at top right, rgba(255, 255, 255, 0.12) 0%, transparent 60%)',
          }
        }}>
          <Box sx={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', gap: { xs: 2, sm: 3 }, flexWrap: 'wrap' }}>
            <Box sx={{
              width: { xs: 56, sm: 72 }, height: { xs: 56, sm: 72 }, borderRadius: '50%',
              background: theme.palette.mode === 'dark' ? 'rgba(27, 54, 93, 0.2)' : 'rgba(255, 255, 255, 0.25)',
              backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'center',
              border: theme.palette.mode === 'dark' ? '2px solid rgba(27, 54, 93, 0.3)' : '2px solid rgba(255, 255, 255, 0.3)',
              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
            }}>
              <GroupsIcon sx={{ fontSize: { xs: 28, sm: 36 }, color: '#fff' }} />
            </Box>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="h4" sx={{ fontWeight: 700, color: '#fff', mb: 0.5, fontSize: { xs: '1.5rem', sm: '2rem' } }}>
                Meeting Info
              </Typography>
              <Typography variant="body1" sx={{ color: 'rgba(255, 255, 255, 0.9)', display: 'flex', alignItems: 'center', gap: 1, fontSize: { xs: '0.875rem', sm: '1rem' } }}>
                <EventIcon sx={{ fontSize: 18 }} />
                Create and manage meeting schedules for students
              </Typography>
              <Box sx={{ mt: 1.5, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                <Chip label={`Total: ${stats.total}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
                <Chip label={`Pending: ${stats.pending}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
                <Chip label={`Approved: ${stats.approved}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
                <Chip label={`Rejected: ${stats.rejected}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
              </Box>
            </Box>
          </Box>
        </Box>

        {/* Action Bar */}
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: { xs: 2, sm: 3 } }}>
          {isMobile ? (
            <Fab color="primary" onClick={handleOpenCreate} sx={{ position: 'fixed', bottom: 80, right: 24, zIndex: 1000 }}>
              <AddIcon />
            </Fab>
          ) : (
            <Button variant="contained" startIcon={<AddIcon />} onClick={handleOpenCreate}
              sx={{ borderRadius: 2, px: 3, py: 1.2, fontWeight: 600, textTransform: 'none', fontSize: '0.95rem' }}>
              Create Meeting
            </Button>
          )}
        </Box>

        {/* Meeting Cards Grid */}
        {meetings.length === 0 ? (
          <Paper sx={{ ...elevatedSurfaceStyle(theme), textAlign: 'center', py: { xs: 6, sm: 8 } }}>
            <GroupsIcon sx={{ fontSize: { xs: 56, sm: 72 }, color: 'text.disabled', mb: 2 }} />
            <Typography variant="h6" color="text.secondary" sx={{ fontWeight: 600, mb: 1 }}>
              No Meetings Created Yet
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Click the Create Meeting button to get started
            </Typography>
          </Paper>
        ) : (
          <Box sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: 'repeat(auto-fill, minmax(340px, 1fr))' },
            gap: { xs: 2, sm: 3 }
          }}>
            {meetings.map((meeting) => (
              <Paper key={meeting.id} sx={{
                ...elevatedSurfaceStyle(theme),
                p: { xs: 2.5, sm: 3 },
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                cursor: 'default',
                '&:hover': {
                  transform: 'translateY(-4px)',
                  boxShadow: theme.palette.mode === 'dark'
                    ? '0 12px 40px rgba(0,0,0,0.4)'
                    : '0 12px 40px rgba(0,0,0,0.12)'
                }
              }}>
                {/* Header */}
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                  <Typography variant="h6" sx={{ fontWeight: 700, flex: 1, mr: 1, fontSize: { xs: '1rem', sm: '1.15rem' } }}>
                    {meeting.title}
                  </Typography>
                  <Chip label={meeting.status} color={getStatusColor(meeting.status)} size="small"
                    sx={{ fontWeight: 600, textTransform: 'capitalize' }} />
                </Box>

                {/* Details */}
                <Stack spacing={1.2} sx={{ mb: 2 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <EventIcon sx={{ fontSize: 20, color: 'text.secondary' }} />
                    <Typography variant="body2" sx={{ fontSize: { xs: '0.875rem', sm: '0.9rem' } }}>
                      {formatDate(meeting.date)}
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <AccessTimeIcon sx={{ fontSize: 20, color: 'text.secondary' }} />
                    <Typography variant="body2" sx={{ fontSize: { xs: '0.875rem', sm: '0.9rem' } }}>
                      {meeting.time || 'N/A'}
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <VideocamIcon sx={{ fontSize: 20, color: 'text.secondary' }} />
                    <Typography variant="body2" sx={{ fontSize: { xs: '0.875rem', sm: '0.9rem' } }}>
                      {meeting.platform || 'N/A'}
                    </Typography>
                  </Box>
                </Stack>

                {/* Eligibility */}
                <Chip
                  icon={<SchoolIcon sx={{ fontSize: 16 }} />}
                  label={getEligibilitySummary(meeting)}
                  size="small" variant="outlined"
                  sx={{ mb: 2, maxWidth: '100%', '& .MuiChip-label': { overflow: 'hidden', textOverflow: 'ellipsis' } }}
                />

                {/* Rejection Reason */}
                {meeting.status === 'rejected' && meeting.rejectionReason && (
                  <Alert severity="error" sx={{ mb: 2, py: 0, '& .MuiAlert-message': { fontSize: '0.8rem' } }}>
                    {meeting.rejectionReason}
                  </Alert>
                )}

                {/* Actions */}
                <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
                  <Tooltip title="Edit Meeting">
                    <IconButton onClick={() => handleOpenEdit(meeting)} color="primary" sx={{ minWidth: 44, minHeight: 44 }}>
                      <EditIcon />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Archive Meeting">
                    <IconButton onClick={() => handleOpenDelete(meeting)} color="error" sx={{ minWidth: 44, minHeight: 44 }}>
                      <DeleteIcon />
                    </IconButton>
                  </Tooltip>
                </Box>
              </Paper>
            ))}
          </Box>
        )}

        {/* Create/Edit Dialog */}
        <Dialog open={dialogOpen} onClose={handleCloseDialog} fullWidth maxWidth="md"
          fullScreen={isMobile} PaperProps={{ sx: { borderRadius: isMobile ? 0 : 3 } }}>
          <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pb: 1 }}>
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              {isEditing ? 'Edit Meeting' : 'Create Meeting'}
            </Typography>
            <IconButton onClick={handleCloseDialog} size="small"><CloseIcon /></IconButton>
          </DialogTitle>
          <DialogContent dividers sx={{ pt: 3 }}>
            <Grid container spacing={2.5}>
              {/* Title */}
              <Grid size={12}>
                <TextField fullWidth label="Program / Session Name *" value={formData.title}
                  onChange={(e) => handleChange('title', e.target.value)}
                  placeholder="e.g., Campus Placement Orientation" />
              </Grid>
              {/* Date & Time */}
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField fullWidth type="date" label="Date *" value={formData.date}
                  onChange={(e) => handleChange('date', e.target.value)} InputLabelProps={{ shrink: true }} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField fullWidth type="time" label="Time *" value={formData.time}
                  onChange={(e) => handleChange('time', e.target.value)} InputLabelProps={{ shrink: true }} />
              </Grid>
              {/* Platform & Link */}
              <Grid size={{ xs: 12, sm: 6 }}>
                <FormControl fullWidth>
                  <InputLabel>Platform *</InputLabel>
                  <Select value={formData.platform} label="Platform *"
                    onChange={(e) => handleChange('platform', e.target.value)}>
                    {PLATFORM_OPTIONS.map(p => <MenuItem key={p} value={p}>{p}</MenuItem>)}
                  </Select>
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField fullWidth label="Meeting Link *" value={formData.meetingLink}
                  onChange={(e) => handleChange('meetingLink', e.target.value)}
                  placeholder="https://meet.google.com/..." />
              </Grid>
              {/* Meeting ID & Passcode */}
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField fullWidth label="Meeting ID" value={formData.meetingId}
                  onChange={(e) => handleChange('meetingId', e.target.value)} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField fullWidth label="Passcode" value={formData.passcode}
                  onChange={(e) => handleChange('passcode', e.target.value)} />
              </Grid>
              {/* Instructions & Note */}
              <Grid size={12}>
                <TextField fullWidth multiline rows={3} label="Instructions / Requirements"
                  value={formData.instructions} onChange={(e) => handleChange('instructions', e.target.value)} />
              </Grid>
              <Grid size={12}>
                <TextField fullWidth multiline rows={3} label="Important Note / Reminder"
                  value={formData.importantNote} onChange={(e) => handleChange('importantNote', e.target.value)} />
              </Grid>
              {/* Contact */}
              <Grid size={12}>
                <TextField fullWidth label="Contact (optional)" value={formData.contact}
                  onChange={(e) => handleChange('contact', e.target.value)} />
              </Grid>

              {/* Eligibility Section */}
              <Grid size={12}>
                <Divider sx={{ my: 1 }}>
                  <Chip label="Eligibility Criteria" icon={<SchoolIcon />} />
                </Divider>
              </Grid>

              <Grid size={12}>
                <FormControl>
                  <FormLabel sx={{ fontWeight: 600, mb: 1 }}>Visibility Scope</FormLabel>
                  <RadioGroup row value={formData.visibilityScope}
                    onChange={(e) => handleChange('visibilityScope', e.target.value)}>
                    <FormControlLabel value="all" control={<Radio />} label="All Students" />
                    <FormControlLabel value="eligible_only" control={<Radio />} label="Eligible Only" />
                  </RadioGroup>
                </FormControl>
              </Grid>

              {formData.visibilityScope === 'eligible_only' && (
                <>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <FormControl fullWidth>
                      <InputLabel>Eligible Branches</InputLabel>
                      <Select multiple value={formData.eligibleBranches} label="Eligible Branches"
                        onChange={(e) => handleChange('eligibleBranches', e.target.value)}
                        renderValue={(selected) => (
                          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                            {selected.map(v => <Chip key={v} label={v} size="small" />)}
                          </Box>
                        )}>
                        {BRANCH_OPTIONS.map(b => <MenuItem key={b} value={b}>{b}</MenuItem>)}
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <FormControl fullWidth>
                      <InputLabel>Eligible Years</InputLabel>
                      <Select multiple value={formData.eligibleYears} label="Eligible Years"
                        onChange={(e) => handleChange('eligibleYears', e.target.value)}
                        renderValue={(selected) => (
                          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                            {selected.map(v => <Chip key={v} label={`Year ${v}`} size="small" />)}
                          </Box>
                        )}>
                        {YEAR_OPTIONS.map(y => <MenuItem key={y} value={y}>Year {y}</MenuItem>)}
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField fullWidth type="number" label="Minimum CGPA (0 = no restriction)"
                      value={formData.minimumCgpa}
                      onChange={(e) => handleChange('minimumCgpa', parseFloat(e.target.value) || 0)}
                      inputProps={{ min: 0, max: 10, step: 0.1 }} />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField fullWidth type="number" label="Allowed Backlogs (-1 = no restriction)"
                      value={formData.allowedBacklogs}
                      onChange={(e) => handleChange('allowedBacklogs', parseInt(e.target.value, 10))}
                      inputProps={{ min: -1 }} />
                  </Grid>
                </>
              )}
            </Grid>
          </DialogContent>
          <DialogActions sx={{ px: 3, py: 2 }}>
            <Button onClick={handleCloseDialog} disabled={saving} sx={{ minHeight: 44 }}>Cancel</Button>
            <Button onClick={handleSave} variant="contained" disabled={saving}
              sx={{ minHeight: 44, minWidth: 120, fontWeight: 600, textTransform: 'none' }}>
              {saving ? <CircularProgress size={22} /> : isEditing ? 'Update Meeting' : 'Create Meeting'}
            </Button>
          </DialogActions>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)} maxWidth="sm" fullWidth>
          <DialogTitle>Archive Meeting</DialogTitle>
          <DialogContent>
            <Typography variant="body2" color="text.secondary" gutterBottom>
              Are you sure you want to archive this meeting?
            </Typography>
            {selectedMeeting && (
              <Box sx={{ mt: 2, p: 2, bgcolor: 'error.light', borderRadius: 2, opacity: 0.9 }}>
                <Typography variant="body2" sx={{ fontWeight: 600, color: 'error.dark' }}>
                  {selectedMeeting.title}
                </Typography>
                <Typography variant="caption" sx={{ color: 'error.dark' }}>
                  {formatDate(selectedMeeting.date)} at {selectedMeeting.time}
                </Typography>
              </Box>
            )}
            <Alert severity="info" sx={{ mt: 2 }}>
              This meeting will be archived (soft deleted) and can be recovered if needed.
            </Alert>
          </DialogContent>
          <DialogActions sx={{ px: 3, py: 2 }}>
            <Button onClick={() => setDeleteDialogOpen(false)} disabled={saving} sx={{ minHeight: 44 }}>Cancel</Button>
            <Button onClick={handleDelete} variant="contained" color="error" disabled={saving}
              sx={{ minHeight: 44, fontWeight: 600, textTransform: 'none' }}>
              {saving ? <CircularProgress size={22} /> : 'Archive Meeting'}
            </Button>
          </DialogActions>
        </Dialog>
      </Container>
    </Box>
  );
};

export default MeetingInfo;