import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  IconButton,
  Typography
} from '@mui/material';
import Close from '@mui/icons-material/Close';
import Download from '@mui/icons-material/Download';
import { useEffect, useState } from 'react';
import { documentService } from '../../services/documentService';

const DocumentPreview = ({ open, onClose, document }) => {
  const [fileUrl, setFileUrl] = useState(null);

  useEffect(() => {
    if (!document || !open) return;

    const loadFile = async () => {
      try {
        const res = await documentService.downloadDocument(document.id);
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        setFileUrl(url);
      } catch (err) {
        toast.error('Failed to load document preview');
        if (process.env.NODE_ENV === 'development') {
          console.error('Preview failed', err);
        }
      }
    };

    loadFile();

    return () => {
      if (fileUrl) URL.revokeObjectURL(fileUrl);
    };
  }, [document, open]);

  if (!document) return null;

  const isImage = document.type?.includes('image');
  const isPdf = document.type?.includes('pdf');

  const handleDownload = async () => {
    const res = await documentService.downloadDocument(document.id);
    const blob = await res.blob();

    const url = URL.createObjectURL(blob);
    const a = window.document.createElement('a');
    a.href = url;
    a.download = document.name;
    a.click();

    URL.revokeObjectURL(url);
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="lg" fullWidth disableEnforceFocus>
      <DialogTitle>
        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
          <Typography variant="h6">{document.name}</Typography>
          <IconButton onClick={onClose}>
            <Close />
          </IconButton>
        </Box>
      </DialogTitle>

      <DialogContent dividers sx={{ minHeight: 500 }}>
        {!fileUrl && <Typography>Loading preview...</Typography>}

        {fileUrl && isImage && (
          <Box component="img" src={fileUrl} sx={{ maxWidth: '100%' }} />
        )}

        {fileUrl && isPdf && (
          <iframe
            src={fileUrl}
            width="100%"
            height="600px"
            style={{ border: 'none' }}
            title="PDF Preview"
          />
        )}

        {!isImage && !isPdf && (
          <Typography>Preview not available</Typography>
        )}
      </DialogContent>

      <DialogActions>
        <Button startIcon={<Download />} variant="contained" onClick={handleDownload}>
          Download
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default DocumentPreview;
