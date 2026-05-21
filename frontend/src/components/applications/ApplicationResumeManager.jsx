import { useState } from 'react';
import {
  Box,
  Paper,
  Typography,
  Button,
  Chip,
  Alert,
  Stack,
  IconButton,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  useTheme
} from '@mui/material';
import Description from '@mui/icons-material/Description';
import Edit from '@mui/icons-material/Edit';
import Visibility from '@mui/icons-material/Visibility';
import CheckCircle from '@mui/icons-material/CheckCircle';
import Warning from '@mui/icons-material/Warning';
import Lock from '@mui/icons-material/Lock';
import Info from '@mui/icons-material/Info';
import History from '@mui/icons-material/History';
import { formatDate } from '../../utils/dateFormatter';
import ResumeUploadDialog from './ResumeUploadDialog';
import toast from 'react-hot-toast';

/**
 * ApplicationResumeManager Component
 * 
 * Displays and manages resume for a specific application
 * - Shows current resume being used
 * - Allows updates if permitted at current stage
 * - Shows resume history/versions
 * - Clear status indicators
 */
const ApplicationResumeManager = ({ 
  application, 
  onUpdateResume,
  isLoading = false
}) => {
  const theme = useTheme();
  const [updateDialogOpen, setUpdateDialogOpen] = useState(false);
  const [historyDialogOpen, setHistoryDialogOpen] = useState(false);

  // Determine if resume updates are allowed based on application status
  const getAllowedStages = () => {
    // Define which stages allow resume updates
    const allowedStages = ['applied', 'shortlisted'];
    return allowedStages;
  };

  const canUpdateResume = () => {
    const allowedStages = getAllowedStages();
    const currentStatus = (application?.status || '').toLowerCase();
    
    // Check if drive explicitly allows updates (from drive settings)
    const driveAllowsUpdates = application?.drive?.allowResumeUpdates !== false;
    
    // Check if current stage allows updates
    const stageAllowsUpdates = allowedStages.includes(currentStatus);
    
    return driveAllowsUpdates && stageAllowsUpdates;
  };

  const getUpdateRestrictionReason = () => {
    const currentStatus = (application?.status || '').toLowerCase();
    const allowedStages = getAllowedStages();

    if (!allowedStages.includes(currentStatus)) {
      if (currentStatus === 'selected') {
        return 'Resume updates are not allowed after selection';
      }
      if (currentStatus === 'rejected') {
        return 'Resume updates are not allowed for rejected applications';
      }
      if (currentStatus === 'interview') {
        return 'Resume updates are locked during interview process';
      }
      return 'Resume updates are not allowed at this stage';
    }

    if (application?.drive?.allowResumeUpdates === false) {
      return 'This drive does not allow resume updates';
    }

    return '';
  };

  // Handle resume update submission
  const handleResumeUpdate = async (resumeData) => {
    try {
      await onUpdateResume(application.id, resumeData);
      setUpdateDialogOpen(false);
      toast.success('Resume updated successfully');
    } catch (error) {
      toast.error(error.message || 'Failed to update resume');
    }
  };

  // Format file size
  const formatFileSize = (bytes) => {
    if (!bytes) return 'N/A';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  };

  // Get resume info
  const currentResume = application?.resume || application?.driveSpecificResume;
  const isProfileResume = !application?.driveSpecificResume;
  const hasResumeHistory = application?.resumeHistory && application.resumeHistory.length > 0;

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Box 
            sx={{ 
              p: 1, 
              borderRadius: 1.5,
              bgcolor: theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.15)' : 'rgba(25, 118, 210, 0.1)'
            }}
          >
            <Description sx={{ fontSize: 24, color: 'primary.main' }} />
          </Box>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              Application Resume
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Resume submitted with this application
            </Typography>
          </Box>
        </Box>

        {hasResumeHistory && (
          <Tooltip title="View Resume History">
            <IconButton 
              size="small" 
              onClick={() => setHistoryDialogOpen(true)}
              sx={{
                bgcolor: theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.1)' : 'rgba(25, 118, 210, 0.05)'
              }}
            >
              <History fontSize="small" />
            </IconButton>
          </Tooltip>
        )}
      </Box>

      {/* Current Resume Display */}
      {currentResume ? (
        <Paper 
          variant="outlined" 
          sx={{ 
            p: 3,
            borderRadius: 2,
            bgcolor: theme.palette.mode === 'dark' ? 'rgba(26, 31, 46, 0.4)' : 'grey.50',
            border: '2px solid',
            borderColor: theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.2)' : 'primary.light'
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', mb: 2 }}>
            <Box sx={{ flex: 1 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1 }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                  {currentResume.name || 'Resume.pdf'}
                </Typography>
                <Chip 
                  label={isProfileResume ? 'Profile Resume' : 'Drive-Specific'}
                  size="small"
                  color={isProfileResume ? 'default' : 'primary'}
                  variant="outlined"
                />
                {currentResume.verified && (
                  <Chip 
                    label="Verified"
                    size="small"
                    color="success"
                    icon={<CheckCircle sx={{ fontSize: 16 }} />}
                  />
                )}
              </Box>

              <Stack direction="row" spacing={2} flexWrap="wrap" sx={{ mb: 2 }}>
                <Chip 
                  label={formatFileSize(currentResume.size)}
                  size="small"
                  variant="outlined"
                />
                {currentResume.uploadedAt && (
                  <Typography variant="caption" color="text.secondary">
                    Uploaded: {formatDate(currentResume.uploadedAt)}
                  </Typography>
                )}
                {currentResume.lastUpdated && currentResume.lastUpdated !== currentResume.uploadedAt && (
                  <Typography variant="caption" color="primary.main">
                    Updated: {formatDate(currentResume.lastUpdated)}
                  </Typography>
                )}
              </Stack>

              {currentResume.description && (
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                  {currentResume.description}
                </Typography>
              )}
            </Box>

            <Stack direction="row" spacing={1}>
              <Tooltip title="Preview Resume">
                <IconButton 
                  size="small"
                  onClick={() => toast.info('Preview feature coming soon')}
                  sx={{
                    bgcolor: theme.palette.mode === 'dark' ? 'rgba(26, 31, 46, 0.6)' : 'white'
                  }}
                >
                  <Visibility fontSize="small" />
                </IconButton>
              </Tooltip>
              
              {canUpdateResume() ? (
                <Tooltip title="Update Resume">
                  <IconButton 
                    size="small"
                    color="primary"
                    onClick={() => setUpdateDialogOpen(true)}
                    disabled={isLoading}
                    sx={{
                      bgcolor: theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.15)' : 'rgba(25, 118, 210, 0.1)'
                    }}
                  >
                    <Edit fontSize="small" />
                  </IconButton>
                </Tooltip>
              ) : (
                <Tooltip title={getUpdateRestrictionReason()}>
                  <span>
                    <IconButton 
                      size="small"
                      disabled
                      sx={{
                        bgcolor: theme.palette.mode === 'dark' ? 'rgba(26, 31, 46, 0.6)' : 'white'
                      }}
                    >
                      <Lock fontSize="small" />
                    </IconButton>
                  </span>
                </Tooltip>
              )}
            </Stack>
          </Box>

          {/* Update Status Info */}
          {canUpdateResume() ? (
            <Alert severity="info" icon={<Info />} sx={{ borderRadius: 1.5 }}>
              You can update your resume at this stage. Updates allowed until interview stage.
            </Alert>
          ) : (
            <Alert severity="warning" icon={<Lock />} sx={{ borderRadius: 1.5 }}>
              {getUpdateRestrictionReason()}
            </Alert>
          )}
        </Paper>
      ) : (
        <Alert severity="warning" sx={{ borderRadius: 2 }}>
          <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.5 }}>
            No Resume Found
          </Typography>
          <Typography variant="caption">
            No resume was submitted with this application. This might indicate an incomplete application.
          </Typography>
        </Alert>
      )}

      {/* Action Button */}
      {currentResume && canUpdateResume() && (
        <Button
          variant="outlined"
          startIcon={<Edit />}
          onClick={() => setUpdateDialogOpen(true)}
          disabled={isLoading}
          sx={{
            mt: 2,
            borderRadius: 2,
            borderWidth: 2,
            '&:hover': { borderWidth: 2 }
          }}
        >
          {isLoading ? 'Updating...' : 'Update Resume'}
        </Button>
      )}

      {/* Resume Update Dialog */}
      <ResumeUploadDialog
        open={updateDialogOpen}
        onClose={() => setUpdateDialogOpen(false)}
        onSubmit={handleResumeUpdate}
        drive={application?.drive}
        existingApplicationResume={currentResume}
        allowUpdate={canUpdateResume()}
        isLoading={isLoading}
      />

      {/* Resume History Dialog */}
      <Dialog
        open={historyDialogOpen}
        onClose={() => setHistoryDialogOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <History color="primary" />
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              Resume Update History
            </Typography>
          </Box>
        </DialogTitle>
        <DialogContent dividers>
          {hasResumeHistory ? (
            <Stack spacing={2}>
              {application.resumeHistory.map((resume, index) => (
                <Paper 
                  key={index}
                  variant="outlined"
                  sx={{ 
                    p: 2,
                    bgcolor: index === 0 
                      ? (theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.08)' : 'rgba(25, 118, 210, 0.05)')
                      : 'transparent'
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Box>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {resume.name}
                        </Typography>
                        {index === 0 && (
                          <Chip label="Current" size="small" color="primary" />
                        )}
                      </Box>
                      <Typography variant="caption" color="text.secondary">
                        {formatDate(resume.uploadedAt)} • {formatFileSize(resume.size)}
                      </Typography>
                    </Box>
                    <Tooltip title="Preview">
                      <IconButton size="small">
                        <Visibility fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </Box>
                </Paper>
              ))}
            </Stack>
          ) : (
            <Alert severity="info">
              No resume history available. History is tracked when you update your resume.
            </Alert>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setHistoryDialogOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default ApplicationResumeManager;
