import { useState, useRef } from 'react';
import { 
  Dialog, 
  DialogTitle, 
  DialogContent, 
  DialogActions, 
  Button, 
  Box, 
  Avatar,
  Typography,
  CircularProgress,
  Alert,
  useMediaQuery,
  useTheme
} from '@mui/material';
import CloudUpload from '@mui/icons-material/CloudUpload';
import CameraAlt from '@mui/icons-material/CameraAlt';

const ProfilePhotoUpload = ({ open, onClose, onUpload, isLoading, currentPhoto, userName }) => {
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'));
  const [selectedFile, setSelectedFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);

  const handleFileSelect = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      setError('Please select an image file');
      return;
    }

    // Validate file size (2MB)
    if (file.size > 2 * 1024 * 1024) {
      setError('File size must be less than 2MB');
      return;
    }

    setError('');
    setSelectedFile(file);

    // Create preview
    const reader = new FileReader();
    reader.onloadend = () => {
      setPreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleUpload = () => {
    if (!selectedFile) {
      setError('Please select a photo');
      return;
    }

    const formData = new FormData();
    formData.append('file', selectedFile);
    
    onUpload(formData);
  };

  const handleClose = () => {
    setSelectedFile(null);
    setPreview(null);
    setError('');
    onClose();
  };

  return (
    <Dialog 
      open={open} 
      onClose={handleClose} 
      maxWidth="sm" 
      fullWidth
      fullScreen={fullScreen}
      disableEnforceFocus
      aria-labelledby="photo-upload-dialog-title"
      aria-describedby="photo-upload-dialog-description"
    >
      <DialogTitle id="photo-upload-dialog-title">
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <CameraAlt />
          Upload Profile Photo
        </Box>
      </DialogTitle>

      <DialogContent>
        <Box sx={{ textAlign: 'center', py: 3 }}>
          {/* Preview or Current Photo */}
          <Avatar
            src={preview || currentPhoto}
            slotProps={{ img: { loading: 'lazy' } }}
            sx={{
              width: 200,
              height: 200,
              margin: '0 auto',
              mb: 3,
              fontSize: 80,
              bgcolor: 'primary.main'
            }}
          >
            {!preview && !currentPhoto && userName?.[0]}
          </Avatar>

          {/* File Input */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/jpg,image/png"
            onChange={handleFileSelect}
            style={{ display: 'none' }}
          />

          <Button
            variant="outlined"
            startIcon={<CloudUpload />}
            onClick={() => fileInputRef.current?.click()}
            disabled={isLoading}
            fullWidth
            sx={{ mb: 2 }}
          >
            {selectedFile ? 'Choose Different Photo' : 'Choose Photo'}
          </Button>

          {selectedFile && (
            <Typography variant="body2" color="text.secondary">
              {selectedFile.name} ({(selectedFile.size / 1024).toFixed(1)} KB)
            </Typography>
          )}

          {error && (
            <Alert severity="error" sx={{ mt: 2 }}>
              {error}
            </Alert>
          )}

          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 2 }}>
            Supported formats: JPG, PNG • Max size: 2MB
          </Typography>
        </Box>
      </DialogContent>

      <DialogActions>
        <Button onClick={handleClose} disabled={isLoading}>
          Cancel
        </Button>
        <Button 
          onClick={handleUpload} 
          variant="contained" 
          disabled={!selectedFile || isLoading}
          startIcon={isLoading ? <CircularProgress size={20} /> : null}
        >
          {isLoading ? 'Uploading...' : 'Upload'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ProfilePhotoUpload;
