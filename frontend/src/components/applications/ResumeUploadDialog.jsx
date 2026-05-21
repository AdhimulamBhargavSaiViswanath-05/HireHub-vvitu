import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Box,
  Alert,
  RadioGroup,
  FormControlLabel,
  Radio,
  Paper,
  Chip,
  LinearProgress,
  IconButton,
  Tooltip,
  Stack,
  Divider,
  useTheme
} from '@mui/material';
import CloudUpload from '@mui/icons-material/CloudUpload';
import Description from '@mui/icons-material/Description';
import CheckCircle from '@mui/icons-material/CheckCircle';
import Warning from '@mui/icons-material/Warning';
import Visibility from '@mui/icons-material/Visibility';
import Delete from '@mui/icons-material/Delete';
import Info from '@mui/icons-material/Info';
import { useQuery } from '@tanstack/react-query';
import { documentService } from '../../services/documentService';
import { formatDate } from '../../utils/dateFormatter';
import toast from 'react-hot-toast';
import {
  elevatedSurfaceStyle,
  interactiveLiftStyle,
  softInsetStyle,
} from '../../theme/designSystem';

/**
 * ResumeUploadDialog Component
 * 
 * Allows students to:
 * 1. Choose between profile resume and drive-specific resume
 * 2. Upload a new drive-specific resume
 * 3. Preview existing resumes
 * 4. See clear validation and file requirements
 */
const ResumeUploadDialog = ({ 
  open, 
  onClose, 
  onSubmit, 
  drive,
  existingApplicationResume = null,
  allowUpdate = true,
  isLoading = false
}) => {
  const theme = useTheme();
  const [selectedOption, setSelectedOption] = useState('profile'); // 'profile' | 'drive-specific' | 'new'
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileError, setFileError] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [dragActive, setDragActive] = useState(false);

  // Fetch profile resume
  const { data: documents = [] } = useQuery({
    queryKey: ['myDocuments'],
    queryFn: documentService.getMyDocuments,
    enabled: open
  });

  // Find profile resume
  const profileResume = documents.find(doc => 
    ['resume', 'cv'].some(type => 
      (doc.documentType || '').toLowerCase().includes(type.toLowerCase())
    )
  );

  // Reset state when dialog opens
  useEffect(() => {
    if (open) {
      // If there's an existing application resume, select it by default
      if (existingApplicationResume) {
        setSelectedOption('drive-specific');
      } else if (profileResume) {
        setSelectedOption('profile');
      } else {
        setSelectedOption('new');
      }
      setSelectedFile(null);
      setFileError('');
      setUploadProgress(0);
    }
  }, [open, profileResume, existingApplicationResume]);

  // File validation
  const validateFile = (file) => {
    const maxSize = 5 * 1024 * 1024; // 5MB
    const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];

    if (!file) {
      return 'Please select a file';
    }

    if (file.size > maxSize) {
      return 'File size must be less than 5MB';
    }

    if (!allowedTypes.includes(file.type)) {
      return 'Only PDF and Word documents are allowed';
    }

    return '';
  };

  // Handle file selection
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const error = validateFile(file);
      if (error) {
        setFileError(error);
        setSelectedFile(null);
        toast.error(error);
      } else {
        setFileError('');
        setSelectedFile(file);
        setSelectedOption('new');
        // Simulate upload progress
        simulateUploadProgress();
      }
    }
  };

  // Drag and drop handlers
  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      const error = validateFile(file);
      if (error) {
        setFileError(error);
        toast.error(error);
      } else {
        setFileError('');
        setSelectedFile(file);
        setSelectedOption('new');
        simulateUploadProgress();
      }
    }
  };

  // Simulate upload progress (for UX)
  const simulateUploadProgress = () => {
    setUploadProgress(0);
    const interval = setInterval(() => {
      setUploadProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          return 100;
        }
        return prev + 10;
      });
    }, 100);
  };

  // Handle submit
  const handleSubmit = () => {
    if (selectedOption === 'profile' && !profileResume) {
      toast.error('No profile resume found. Please upload one.');
      return;
    }

    if (selectedOption === 'new' && !selectedFile) {
      toast.error('Please select a file to upload');
      return;
    }

    if (selectedOption === 'drive-specific' && !existingApplicationResume) {
      toast.error('No existing drive-specific resume found');
      return;
    }

    onSubmit({
      option: selectedOption,
      file: selectedOption === 'new' ? selectedFile : null,
      resumeId: selectedOption === 'profile' ? profileResume?.id : 
                selectedOption === 'drive-specific' ? existingApplicationResume?.id : null
    });
  };

  // Format file size
  const formatFileSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  };

  return (
    <Dialog 
      open={open} 
      onClose={onClose} 
      maxWidth="md" 
      fullWidth
      disableEnforceFocus
      PaperProps={{
        sx: {
          ...elevatedSurfaceStyle(theme),
          borderRadius: 3,
          bgcolor: theme.palette.mode === 'dark' ? 'rgba(26, 31, 46, 0.95)' : '#fff',
        }
      }}
    >
      <DialogTitle>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Box 
            sx={{ 
              p: 1.5, 
              borderRadius: 2,
              bgcolor: theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.15)' : 'rgba(25, 118, 210, 0.1)'
            }}
          >
            <Description sx={{ fontSize: 28, color: 'primary.main' }} />
          </Box>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              {existingApplicationResume ? 'Update Resume' : 'Choose Resume for Application'}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {drive?.company} - {drive?.role}
            </Typography>
          </Box>
        </Box>
      </DialogTitle>

      <DialogContent dividers>
        {/* Info Alert */}
        <Alert 
          severity="info" 
          icon={<Info />}
          sx={{ mb: 3, borderRadius: 2 }}
        >
          {existingApplicationResume 
            ? 'You can update your resume if the drive allows updates at the current stage.'
            : 'Choose between your profile resume or upload a customized resume specifically for this drive.'
          }
        </Alert>

        {/* Resume Options */}
        <RadioGroup 
          value={selectedOption} 
          onChange={(e) => setSelectedOption(e.target.value)}
        >
          {/* Profile Resume Option */}
          {profileResume && (
            <Paper 
              variant="outlined"
              sx={{ 
                ...elevatedSurfaceStyle(theme),
                ...interactiveLiftStyle(theme),
                p: 2.5, 
                mb: 2,
                cursor: 'pointer',
                border: '2px solid',
                borderColor: selectedOption === 'profile' ? 'primary.main' : 'divider',
                bgcolor: selectedOption === 'profile' 
                  ? (theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.08)' : 'rgba(25, 118, 210, 0.05)')
                  : 'transparent',
                transition: 'all 0.2s',
                '&:hover': {
                  borderColor: 'primary.main',
                  bgcolor: theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.05)' : 'rgba(25, 118, 210, 0.03)'
                }
              }}
              onClick={() => setSelectedOption('profile')}
            >
              <FormControlLabel
                value="profile"
                control={<Radio />}
                label={
                  <Box sx={{ ml: 1, flex: 1 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                      <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                        Use Profile Resume
                      </Typography>
                      {profileResume.verificationStatus === 'Verified' && (
                        <Chip 
                          label="Verified" 
                          size="small" 
                          color="success"
                          icon={<CheckCircle sx={{ fontSize: 16 }} />}
                        />
                      )}
                    </Box>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                      {profileResume.name}
                    </Typography>
                    <Stack direction="row" spacing={2} alignItems="center">
                      <Chip 
                        label={formatFileSize(profileResume.size)} 
                        size="small" 
                        variant="outlined"
                      />
                      <Typography variant="caption" color="text.secondary">
                        Uploaded: {formatDate(profileResume.uploadedAt)}
                      </Typography>
                      <Tooltip title="Preview Resume">
                        <IconButton 
                          size="small" 
                          onClick={(e) => {
                            e.stopPropagation();
                            // TODO: Implement preview
                            toast.info('Preview feature coming soon');
                          }}
                        >
                          <Visibility fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </Stack>
                  </Box>
                }
                sx={{ width: '100%', m: 0 }}
              />
            </Paper>
          )}

          {/* Existing Drive-Specific Resume Option */}
          {existingApplicationResume && (
            <Paper 
              variant="outlined"
              sx={{ 
                ...elevatedSurfaceStyle(theme),
                ...interactiveLiftStyle(theme),
                p: 2.5, 
                mb: 2,
                cursor: 'pointer',
                border: '2px solid',
                borderColor: selectedOption === 'drive-specific' ? 'primary.main' : 'divider',
                bgcolor: selectedOption === 'drive-specific' 
                  ? (theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.08)' : 'rgba(25, 118, 210, 0.05)')
                  : 'transparent',
                transition: 'all 0.2s',
                '&:hover': {
                  borderColor: 'primary.main',
                  bgcolor: theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.05)' : 'rgba(25, 118, 210, 0.03)'
                }
              }}
              onClick={() => setSelectedOption('drive-specific')}
            >
              <FormControlLabel
                value="drive-specific"
                control={<Radio />}
                label={
                  <Box sx={{ ml: 1, flex: 1 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                      <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                        Current Drive-Specific Resume
                      </Typography>
                      <Chip 
                        label="Drive Custom" 
                        size="small" 
                        color="primary"
                        variant="outlined"
                      />
                    </Box>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                      {existingApplicationResume.name}
                    </Typography>
                    <Stack direction="row" spacing={2} alignItems="center">
                      <Chip 
                        label={formatFileSize(existingApplicationResume.size)} 
                        size="small" 
                        variant="outlined"
                      />
                      <Typography variant="caption" color="text.secondary">
                        Uploaded: {formatDate(existingApplicationResume.uploadedAt)}
                      </Typography>
                      <Tooltip title="Preview Resume">
                        <IconButton 
                          size="small"
                          onClick={(e) => {
                            e.stopPropagation();
                            toast.info('Preview feature coming soon');
                          }}
                        >
                          <Visibility fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </Stack>
                  </Box>
                }
                sx={{ width: '100%', m: 0 }}
              />
            </Paper>
          )}

          {/* Upload New Resume Option */}
          <Paper 
            variant="outlined"
            sx={{ 
              ...elevatedSurfaceStyle(theme),
              ...interactiveLiftStyle(theme),
              p: 2.5,
              cursor: 'pointer',
              border: '2px solid',
              borderColor: selectedOption === 'new' ? 'primary.main' : 'divider',
              bgcolor: selectedOption === 'new' 
                ? (theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.08)' : 'rgba(25, 118, 210, 0.05)')
                : 'transparent',
              transition: 'all 0.2s',
              '&:hover': {
                borderColor: 'primary.main',
                bgcolor: theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.05)' : 'rgba(25, 118, 210, 0.03)'
              }
            }}
            onClick={() => setSelectedOption('new')}
          >
            <FormControlLabel
              value="new"
              control={<Radio />}
              label={
                <Box sx={{ ml: 1, flex: 1 }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1 }}>
                    {existingApplicationResume ? 'Upload New Resume' : 'Upload Drive-Specific Resume'}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    Upload a customized resume tailored for this specific drive
                  </Typography>

                  {/* Drag and Drop Zone */}
                  <Box
                    onDragEnter={handleDrag}
                    onDragLeave={handleDrag}
                    onDragOver={handleDrag}
                    onDrop={handleDrop}
                    onClick={(e) => {
                      e.stopPropagation();
                      document.getElementById('resume-file-input').click();
                    }}
                    sx={{
                      p: 3,
                      border: '2px dashed',
                      borderColor: dragActive ? 'primary.main' : 'divider',
                      borderRadius: 2,
                      textAlign: 'center',
                      cursor: 'pointer',
                      bgcolor: dragActive 
                        ? (theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.1)' : 'rgba(25, 118, 210, 0.05)')
                        : 'transparent',
                      transition: 'all 0.2s',
                      '&:hover': {
                        borderColor: 'primary.main',
                        bgcolor: theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.08)' : 'rgba(25, 118, 210, 0.03)'
                      }
                    }}
                  >
                    <CloudUpload sx={{ fontSize: 48, color: 'primary.main', mb: 1 }} />
                    <Typography variant="body1" sx={{ fontWeight: 600, mb: 0.5 }}>
                      {dragActive ? 'Drop file here' : 'Drag & drop or click to browse'}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      PDF or Word document, max 5MB
                    </Typography>
                  </Box>

                  <input
                    id="resume-file-input"
                    type="file"
                    accept=".pdf,.doc,.docx"
                    onChange={handleFileChange}
                    style={{ display: 'none' }}
                  />

                  {/* File Selected */}
                  {selectedFile && (
                    <Box sx={{ mt: 2 }}>
                      <Paper 
                        variant="outlined" 
                        sx={{ 
                          ...softInsetStyle(theme),
                          p: 2,
                          bgcolor: theme.palette.mode === 'dark' ? 'rgba(26, 31, 46, 0.4)' : 'grey.50'
                        }}
                      >
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Description color="primary" />
                            <Typography variant="body2" sx={{ fontWeight: 600 }}>
                              {selectedFile.name}
                            </Typography>
                          </Box>
                          <IconButton 
                            size="small" 
                            color="error"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedFile(null);
                              setUploadProgress(0);
                            }}
                          >
                            <Delete fontSize="small" />
                          </IconButton>
                        </Box>
                        <Typography variant="caption" color="text.secondary">
                          {formatFileSize(selectedFile.size)}
                        </Typography>
                        {uploadProgress > 0 && uploadProgress < 100 && (
                          <Box sx={{ mt: 1 }}>
                            <LinearProgress variant="determinate" value={uploadProgress} />
                          </Box>
                        )}
                        {uploadProgress === 100 && (
                          <Box sx={{ mt: 1, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            <CheckCircle color="success" sx={{ fontSize: 16 }} />
                            <Typography variant="caption" color="success.main">
                              Ready to upload
                            </Typography>
                          </Box>
                        )}
                      </Paper>
                    </Box>
                  )}

                  {/* File Error */}
                  {fileError && (
                    <Alert severity="error" sx={{ mt: 2 }} icon={<Warning />}>
                      {fileError}
                    </Alert>
                  )}
                </Box>
              }
              sx={{ width: '100%', m: 0 }}
            />
          </Paper>
        </RadioGroup>

        {/* No Profile Resume Warning */}
        {!profileResume && !existingApplicationResume && (
          <Alert severity="warning" sx={{ mt: 2 }}>
            No profile resume found. Please upload a resume to continue.
          </Alert>
        )}

        {/* Update Restrictions */}
        {existingApplicationResume && !allowUpdate && (
          <Alert severity="warning" sx={{ mt: 2 }}>
            Resume updates are not allowed at the current selection stage.
          </Alert>
        )}
      </DialogContent>

      <DialogActions sx={{ p: 2.5, gap: 1 }}>
        <Button 
          onClick={onClose} 
          disabled={isLoading}
          sx={{ borderRadius: 2 }}
        >
          Cancel
        </Button>
        <Button 
          onClick={handleSubmit} 
          variant="contained"
          disabled={
            isLoading || 
            (selectedOption === 'new' && !selectedFile) ||
            (selectedOption === 'profile' && !profileResume) ||
            (selectedOption === 'drive-specific' && !existingApplicationResume) ||
            (!allowUpdate && existingApplicationResume)
          }
          startIcon={isLoading ? null : <CheckCircle />}
          sx={{
            borderRadius: 2,
            minWidth: 120
          }}
        >
          {isLoading ? 'Submitting...' : existingApplicationResume ? 'Update Resume' : 'Continue with Resume'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ResumeUploadDialog;
