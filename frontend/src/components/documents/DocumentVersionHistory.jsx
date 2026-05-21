import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  IconButton,
  Typography,
  Chip,
  Box
} from '@mui/material';
import Download from '@mui/icons-material/Download';
import Restore from '@mui/icons-material/Restore';
import CheckCircle from '@mui/icons-material/CheckCircle';
import { formatDate } from '../../utils/dateFormatter';

const DocumentVersionHistory = ({ open, onClose, document, onRestore }) => {
  if (!document) return null;

  // Mock version history
  const versions = [
    {
      id: 1,
      version: 3,
      uploadedAt: new Date('2024-01-15'),
      size: 245000,
      isCurrent: true
    },
    {
      id: 2,
      version: 2,
      uploadedAt: new Date('2024-01-10'),
      size: 240000,
      isCurrent: false
    },
    {
      id: 3,
      version: 1,
      uploadedAt: new Date('2024-01-05'),
      size: 238000,
      isCurrent: false
    }
  ];

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth disableEnforceFocus>
      <DialogTitle>
        Version History - {document.name}
      </DialogTitle>

      <DialogContent dividers>
        <List>
          {versions.map((version) => (
            <ListItem
              key={version.id}
              sx={{
                border: 1,
                borderColor: version.isCurrent ? 'primary.main' : 'divider',
                borderRadius: 1,
                mb: 1,
                bgcolor: version.isCurrent ? 'action.hover' : 'transparent'
              }}
            >
              <ListItemText
                primary={
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Typography variant="subtitle1">
                      Version {version.version}
                    </Typography>
                    {version.isCurrent && (
                      <Chip
                        label="Current"
                        size="small"
                        color="primary"
                        icon={<CheckCircle />}
                      />
                    )}
                  </Box>
                }
                secondary={
                  <>
                    <Typography variant="caption" display="block">
                      Uploaded: {formatDate(version.uploadedAt)}
                    </Typography>
                    <Typography variant="caption" display="block">
                      Size: {formatFileSize(version.size)}
                    </Typography>
                  </>
                }
              />
              <ListItemSecondaryAction>
                <IconButton
                  edge="end"
                  onClick={() => {
                    // TODO: Implement download functionality
                    alert('Download feature coming soon!');
                  }}
                  sx={{ mr: 1 }}
                >
                  <Download />
                </IconButton>
                {!version.isCurrent && (
                  <IconButton
                    edge="end"
                    onClick={() => {
                      onRestore(version.id);
                      onClose();
                    }}
                    color="primary"
                  >
                    <Restore />
                  </IconButton>
                )}
              </ListItemSecondaryAction>
            </ListItem>
          ))}
        </List>
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
};

export default DocumentVersionHistory;
