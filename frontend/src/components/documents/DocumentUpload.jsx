import { useState, useCallback } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  TextField,
  MenuItem,
  LinearProgress,
  Alert,
  IconButton,
  List,
  ListItem,
  Chip,
  Paper,
  useMediaQuery,
  useTheme
} from '@mui/material';
import { useDropzone } from 'react-dropzone';
import CloudUpload from '@mui/icons-material/CloudUpload';
import Description from '@mui/icons-material/Description';
import Delete from '@mui/icons-material/Delete';
import Add from '@mui/icons-material/Add';
import AttachFile from '@mui/icons-material/AttachFile';
import toast from 'react-hot-toast';

const DocumentUpload = ({ open, onClose, onUpload, isLoading, existingDocuments = [] }) => {
  const [uploadSlots, setUploadSlots] = useState([
    { id: 1, type: '', file: null },
    { id: 2, type: '', file: null },
    { id: 3, type: '', file: null },
    { id: 4, type: '', file: null },
    { id: 5, type: '', file: null }
  ]);
  const [uploadProgress, setUploadProgress] = useState(0);

  const documentTypes = [
    'Resume',
    '10th Marksheet',
    '12th Marksheet',
    'Graduation Marksheet',
    'Aadhar Card',
    'PAN Card',
    'Passport',
    'Other'
  ];

  // Check if document type already exists
  const getExistingDocument = (type) => {
    return existingDocuments.find(doc => doc.documentType === type);
  };

  const onDrop = useCallback((acceptedFiles, rejectedFiles) => {
    if (rejectedFiles.length > 0) {
      rejectedFiles.forEach(rejection => {
        if (rejection.file.size > 5 * 1024 * 1024) {
          toast.error(`${rejection.file.name}: File size must be under 5 MB`);
        } else {
          toast.error(`${rejection.file.name}: Invalid file type`);
        }
      });
    }

    if (acceptedFiles.length > 0) {
      setUploadSlots(prev => {
        const updated = [...prev];
        let fileIndex = 0;
        
        // Fill empty slots with dropped files
        for (let i = 0; i < updated.length && fileIndex < acceptedFiles.length; i++) {
          if (!updated[i].file) {
            updated[i].file = acceptedFiles[fileIndex];
            fileIndex++;
          }
        }
        
        // If more files than slots, add new slots
        while (fileIndex < acceptedFiles.length) {
          updated.push({
            id: Date.now() + fileIndex,
            type: '',
            file: acceptedFiles[fileIndex]
          });
          fileIndex++;
        }
        
        return updated;
      });
      toast.success(`${acceptedFiles.length} file(s) added`);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'image/jpeg': ['.jpg', '.jpeg'],
      'image/png': ['.png']
    },
    maxSize: 5 * 1024 * 1024,
    multiple: true,
    noClick: true // Disable click on dropzone, use individual buttons
  });

  const handleFileSelect = (slotId, event) => {
    const file = event.target.files[0];
    if (file) {
      // Validate file
      if (file.size > 5 * 1024 * 1024) {
        toast.error('File size must be under 5 MB');
        return;
      }
      
      const validTypes = ['application/pdf', 'image/jpeg', 'image/png'];
      if (!validTypes.includes(file.type)) {
        toast.error('Only PDF, JPG, PNG files are allowed');
        return;
      }

      setUploadSlots(prev => prev.map(slot => 
        slot.id === slotId ? { ...slot, file } : slot
      ));
    }
  };

  const handleTypeChange = (slotId, type) => {
    setUploadSlots(prev => prev.map(slot => 
      slot.id === slotId ? { ...slot, type } : slot
    ));
  };

  const handleRemoveSlot = (slotId) => {
    setUploadSlots(prev => prev.filter(slot => slot.id !== slotId));
  };

  const handleClearFile = (slotId) => {
    setUploadSlots(prev => prev.map(slot => 
      slot.id === slotId ? { ...slot, file: null } : slot
    ));
  };

  const handleAddMoreSlots = () => {
    setUploadSlots(prev => [
      ...prev,
      { id: Date.now(), type: '', file: null }
    ]);
  };

  const handleUpload = async () => {
    const filledSlots = uploadSlots.filter(slot => slot.file);
    
    if (filledSlots.length === 0) {
      toast.error('Please select at least one file');
      return;
    }

    const slotsWithoutType = filledSlots.filter(slot => !slot.type);
    if (slotsWithoutType.length > 0) {
      toast.error('Please select document type for all files');
      return;
    }

    // Upload files one by one
    let completed = 0;
    const total = filledSlots.length;

    for (const slot of filledSlots) {
      try {
        await onUpload({ file: slot.file, type: slot.type });
        completed++;
        setUploadProgress(Math.round((completed / total) * 100));
      } catch (error) {
        toast.error(`Failed to upload ${slot.file.name}`);
      }
    }

    if (completed === total) {
      toast.success(`Successfully uploaded ${completed} document(s)`);
      setTimeout(() => {
        handleClose();
      }, 500);
    } else {
      toast.warning(`Uploaded ${completed} of ${total} documents`);
    }
  };

  const handleClose = () => {
    setUploadSlots([
      { id: 1, type: '', file: null },
      { id: 2, type: '', file: null },
      { id: 3, type: '', file: null },
      { id: 4, type: '', file: null },
      { id: 5, type: '', file: null }
    ]);
    setUploadProgress(0);
    onClose();
  };

  const filledSlotsCount = uploadSlots.filter(slot => slot.file).length;
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'));

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth fullScreen={fullScreen} disableEnforceFocus>
      <DialogTitle>
        Upload Documents
        {filledSlotsCount > 0 && (
          <Chip 
            label={`${filledSlotsCount} file(s) selected`} 
            size="small" 
            color="primary" 
            sx={{ ml: 2 }}
          />
        )}
      </DialogTitle>

      <DialogContent dividers>
        <Alert severity="info" sx={{ mb: 2 }}>
          • Supported formats: PDF, JPG, PNG<br />
          • Maximum file size: 5 MB per file<br />
          • Documents will be verified by admin<br />
          • Drag & drop files onto the form or use "Choose File" buttons
        </Alert>

        {/* Drag & Drop Zone */}
        <Paper
          {...getRootProps()}
          sx={{
            border: 2,
            borderStyle: 'dashed',
            borderColor: isDragActive ? 'primary.main' : 'divider',
            borderRadius: 2,
            p: 3,
            mb: 3,
            textAlign: 'center',
            bgcolor: isDragActive ? 'action.hover' : 'background.paper',
            transition: 'all 0.3s'
          }}
        >
          <input {...getInputProps()} />
          <CloudUpload sx={{ fontSize: 48, color: 'primary.main', mb: 1 }} />
          <Typography variant="h6" gutterBottom>
            {isDragActive ? 'Drop files here' : 'Drag & Drop Zone'}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Drag files here to auto-fill the slots below
          </Typography>
        </Paper>

        {/* Upload Slots */}
        <Typography variant="h6" gutterBottom sx={{ mb: 2 }}>
          Document Upload Slots
        </Typography>
        
        <List sx={{ maxHeight: 400, overflow: 'auto' }}>
          {uploadSlots.map((slot, index) => (
            <ListItem
              key={slot.id}
              sx={{
                border: 1,
                borderColor: slot.file ? 'primary.main' : 'divider',
                borderRadius: 1,
                mb: 1.5,
                p: 2,
                bgcolor: slot.file ? 'action.hover' : 'background.paper'
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, width: '100%', flexWrap: 'wrap' }}>
                {/* Slot Number */}
                <Chip 
                  label={`#${index + 1}`} 
                  size="small" 
                  color={slot.file ? 'primary' : 'default'}
                />

                {/* Document Type Selector */}
                <TextField
                  select
                  label="Document Type"
                  value={slot.type}
                  onChange={(e) => handleTypeChange(slot.id, e.target.value)}
                  size="small"
                  sx={{ minWidth: 200, flexGrow: 1 }}
                  required
                  error={slot.type && !!getExistingDocument(slot.type)}
                  helperText={
                    slot.type && getExistingDocument(slot.type)
                      ? `Will replace existing ${slot.type}`
                      : ''
                  }
                >
                  {documentTypes.map(type => {
                    const existing = getExistingDocument(type);
                    return (
                      <MenuItem key={type} value={type}>
                        {type}
                        {existing && (
                          <Chip 
                            label="Exists" 
                            size="small" 
                            color="warning" 
                            sx={{ ml: 1 }}
                          />
                        )}
                      </MenuItem>
                    );
                  })}
                </TextField>

                {/* File Selection */}
                {!slot.file ? (
                  <Button
                    variant="outlined"
                    component="label"
                    startIcon={<AttachFile />}
                    size="small"
                  >
                    Choose File
                    <input
                      type="file"
                      hidden
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={(e) => handleFileSelect(slot.id, e)}
                    />
                  </Button>
                ) : (
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexGrow: 1 }}>
                    <Description color="primary" />
                    <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                      <Typography variant="body2" noWrap>
                        {slot.file.name}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {(slot.file.size / 1024).toFixed(2)} KB
                      </Typography>
                    </Box>
                    <IconButton
                      size="small"
                      onClick={() => handleClearFile(slot.id)}
                      disabled={isLoading}
                      title="Remove file"
                    >
                      <Delete fontSize="small" />
                    </IconButton>
                  </Box>
                )}

                {/* Remove Slot (only if more than 5 slots) */}
                {uploadSlots.length > 5 && (
                  <IconButton
                    size="small"
                    color="error"
                    onClick={() => handleRemoveSlot(slot.id)}
                    disabled={isLoading}
                    title="Remove slot"
                  >
                    <Delete />
                  </IconButton>
                )}
              </Box>
            </ListItem>
          ))}
        </List>

        {/* Add More Button */}
        <Button
          fullWidth
          variant="outlined"
          startIcon={<Add />}
          onClick={handleAddMoreSlots}
          sx={{ mt: 2 }}
          disabled={isLoading}
        >
          Add More Slots
        </Button>

        {/* Upload Progress */}
        {uploadProgress > 0 && (
          <Box sx={{ mt: 3 }}>
            <LinearProgress variant="determinate" value={uploadProgress} />
            <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block', textAlign: 'center' }}>
              Uploading... {uploadProgress}%
            </Typography>
          </Box>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={handleClose} disabled={isLoading}>
          Cancel
        </Button>
        <Button
          variant="contained"
          onClick={handleUpload}
          disabled={filledSlotsCount === 0 || isLoading}
          startIcon={<CloudUpload />}
        >
          {isLoading ? 'Uploading...' : `Upload ${filledSlotsCount} Document${filledSlotsCount !== 1 ? 's' : ''}`}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default DocumentUpload;
