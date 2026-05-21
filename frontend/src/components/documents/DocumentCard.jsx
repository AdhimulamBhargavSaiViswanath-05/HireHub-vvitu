import {
  Card,
  CardContent,
  Typography,
  Box,
  IconButton,
  Menu,
  MenuItem,
  Chip
} from '@mui/material';
import Description from '@mui/icons-material/Description';
import Image from '@mui/icons-material/Image';
import PictureAsPdf from '@mui/icons-material/PictureAsPdf';
import MoreVert from '@mui/icons-material/MoreVert';
import Download from '@mui/icons-material/Download';
import Delete from '@mui/icons-material/Delete';
import Visibility from '@mui/icons-material/Visibility';
import CheckCircle from '@mui/icons-material/CheckCircle';
import Schedule from '@mui/icons-material/Schedule';
import Cancel from '@mui/icons-material/Cancel';
import History from '@mui/icons-material/History';
import { useState } from 'react';
import { formatDate } from '../../utils/dateFormatter';

const DocumentCard = ({ document, onView, onDownload, onDelete, onVersionHistory, viewMode = 'grid' }) => {
  const [anchorEl, setAnchorEl] = useState(null);

  const getIcon = () => {
    if (document.type?.includes('pdf')) return <PictureAsPdf sx={{ fontSize: viewMode === 'list' ? 40 : 48, color: 'error.main' }} />;
    if (document.type?.includes('image')) return <Image sx={{ fontSize: viewMode === 'list' ? 40 : 48, color: 'info.main' }} />;
    return <Description sx={{ fontSize: viewMode === 'list' ? 40 : 48, color: 'text.secondary' }} />;
  };

  const getStatusBadge = () => {
    const statusConfig = {
      Verified: { color: 'success', icon: <CheckCircle sx={{ fontSize: 16 }} /> },
      'Pending Verification': { color: 'warning', icon: <Schedule sx={{ fontSize: 16 }} /> },
      Rejected: { color: 'error', icon: <Cancel sx={{ fontSize: 16 }} /> }
    };

    const config = statusConfig[document.verificationStatus] || statusConfig['Pending Verification'];
    
    return (
      <Chip
        label={document.verificationStatus}
        color={config.color}
        size="small"
        icon={config.icon}
      />
    );
  };

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  };

  return (
    <Card sx={{ 
      height: '100%', 
      display: 'flex', 
      flexDirection: viewMode === 'list' ? 'row' : 'column',
      alignItems: viewMode === 'list' ? 'center' : 'stretch'
    }}>
      <CardContent sx={{ 
        flexGrow: 1, 
        display: 'flex', 
        flexDirection: viewMode === 'list' ? 'row' : 'column',
        alignItems: viewMode === 'list' ? 'center' : 'stretch',
        gap: viewMode === 'list' ? 2 : 0,
        width: '100%'
      }}>
        <Box sx={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: viewMode === 'list' ? 'center' : 'flex-start',
          flexGrow: viewMode === 'list' ? 1 : 0,
          width: viewMode === 'list' ? 'auto' : '100%'
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: viewMode === 'list' ? 0 : 2 }}>
            {getIcon()}
            <Box>
              <Typography variant={viewMode === 'list' ? 'body1' : 'h6'} gutterBottom={viewMode === 'grid'}>
                {document.name}
              </Typography>
              {document.documentType && (
                <Chip 
                  label={document.documentType} 
                  size="small" 
                  color="primary" 
                  variant="outlined"
                  sx={{ mb: 0.5 }}
                />
              )}
              <Typography variant="caption" color="text.secondary" display="block">
                {formatFileSize(document.size)} • {formatDate(document.uploadedAt)}
              </Typography>
            </Box>
          </Box>
          {viewMode === 'list' && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              {getStatusBadge()}
              <IconButton
                size="small"
                onClick={(e) => setAnchorEl(e.currentTarget)}
              >
                <MoreVert />
              </IconButton>
            </Box>
          )}
          {viewMode === 'grid' && (
            <IconButton
              size="small"
              onClick={(e) => setAnchorEl(e.currentTarget)}
            >
              <MoreVert />
            </IconButton>
          )}
        </Box>

        {viewMode === 'grid' && (
          <Box sx={{ mt: 2 }}>
            {getStatusBadge()}
          </Box>
        )}

        {viewMode === 'grid' && document.verificationStatus === 'Rejected' && document.rejectionReason && (
          <Typography variant="caption" color="error" sx={{ mt: 1, display: 'block' }}>
            Reason: {document.rejectionReason}
          </Typography>
        )}
      </CardContent>

      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={() => setAnchorEl(null)}
      >
        <MenuItem onClick={() => { onView(document); setAnchorEl(null); }}>
          <Visibility sx={{ mr: 1 }} fontSize="small" />
          View
        </MenuItem>
        <MenuItem onClick={() => { onVersionHistory?.(document); setAnchorEl(null); }}>
          <History sx={{ mr: 1 }} fontSize="small" />
          Version History
        </MenuItem>
        <MenuItem onClick={() => { onDownload(document); setAnchorEl(null); }}>
          <Download sx={{ mr: 1 }} fontSize="small" />
          Download
        </MenuItem>
        <MenuItem onClick={() => { onDelete(document.id); setAnchorEl(null); }} sx={{ color: 'error.main' }}>
          <Delete sx={{ mr: 1 }} fontSize="small" />
          Delete
        </MenuItem>
      </Menu>
    </Card>
  );
};

export default DocumentCard;
