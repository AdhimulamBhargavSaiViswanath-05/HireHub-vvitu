import React, { useState } from 'react';
import {
  Box,
  Typography,
  Button,
  Grid,
  Paper,
  Alert,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  TextField,
  InputAdornment,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Stack,
  Chip,
  IconButton,
  Checkbox,
  Toolbar,
  Tooltip,
  LinearProgress,
  Card,
  CardContent,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Menu,
  ListItemButton,
  Divider,
  useTheme,
  alpha
} from '@mui/material';
import Add from '@mui/icons-material/Add';
import CheckCircle from '@mui/icons-material/CheckCircle';
import Cancel from '@mui/icons-material/Cancel';
import Search from '@mui/icons-material/Search';
import FilterList from '@mui/icons-material/FilterList';
import Delete from '@mui/icons-material/Delete';
import CloudDownload from '@mui/icons-material/CloudDownload';
import Warning from '@mui/icons-material/Warning';
import GetApp from '@mui/icons-material/GetApp';
import UploadIcon from '@mui/icons-material/Upload';
import MoreVert from '@mui/icons-material/MoreVert';
import Description from '@mui/icons-material/Description';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { documentService } from '../../../services/documentService';
import DocumentCard from '../../../components/documents/DocumentCard';
import DocumentUpload from '../../../components/documents/DocumentUpload';
import DocumentPreview from '../../../components/documents/DocumentPreview';
import Loading from '../../../components/common/Loading';
import EmptyState from '../../../components/common/EmptyState';
import toast from 'react-hot-toast';
import { formatDate } from '../../../utils/dateFormatter';
import {
  pageBackgroundStyle,
  heroSectionStyle,
  elevatedSurfaceStyle
} from '../../../theme/designSystem';

const DocumentLibrary = () => {
  const theme = useTheme();
  const queryClient = useQueryClient();
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [previewDocument, setPreviewDocument] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [sortBy, setSortBy] = useState('recent');
  
  // Template dialog
  const [templateDialogOpen, setTemplateDialogOpen] = useState(false);

  const { data: documents = [], isLoading } = useQuery({
    queryKey: ['documents'],
    queryFn: documentService.getMyDocuments
  });

  const uploadMutation = useMutation({
    mutationFn: async ({ file, type }) => {
      // Check if document of this type already exists
      const existingDoc = documents.find(doc => doc.documentType === type);
      
      if (existingDoc) {
        // Delete the old document first
        try {
          await documentService.deleteDocument(existingDoc.id || existingDoc._id);
          toast(`Replacing existing ${type}...`, { icon: 'ℹ️' });
        } catch (error) {
          toast.error('Failed to delete old document');
          // Log for debugging
          if (process.env.NODE_ENV === 'development') {
            console.error('Error deleting old document:', error);
          }
        }
      }
      
      // Upload the new document
      return documentService.uploadDocument({ file, type });
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries(['documents']);
      const existingDoc = documents.find(doc => doc.documentType === variables.type);
      if (existingDoc) {
        toast.success(`${variables.type} updated successfully`);
      } else {
        toast.success(`${variables.type} uploaded successfully`);
      }
    },
    onError: (error, variables) => {
      toast.error(`Failed to upload ${variables.type}`);
    }
  });

  const deleteMutation = useMutation({
    mutationFn: documentService.deleteDocument,
    onSuccess: () => {
      queryClient.invalidateQueries(['documents']);
      toast.success('Document deleted');
    },
    onError: () => {
      toast.error('Failed to delete document');
    }
  });

  const requiredDocuments = [
    { name: 'Resume', key: 'Resume' },
    { name: '10th Marksheet', key: '10th Marksheet' },
    { name: '12th Marksheet', key: '12th Marksheet' },
    { name: 'Graduation Marksheet', key: 'Graduation Marksheet' },
    { name: 'Aadhar Card', key: 'Aadhar Card' },
    { name: 'PAN Card', key: 'PAN Card' },
    { name: 'Passport Size Photo', key: 'Passport Size Photo' },
    { name: 'Bonafide Certificate', key: 'Bonafide Certificate' }
  ];

  // Storage calculation
  const calculateStorage = () => {
    const totalBytes = documents.reduce((sum, doc) => sum + (doc.size || 0), 0);
    const totalMB = totalBytes / (1024 * 1024);
    const limitMB = 50; // 50MB limit
    const percentage = (totalMB / limitMB) * 100;
    return { totalMB, limitMB, percentage, remaining: limitMB - totalMB };
  };

  // Document templates
  const documentTemplates = [
    { 
      name: 'Professional Resume Template', 
      type: 'Resume', 
      description: 'ATS-friendly resume format with sections for education, experience, skills, and projects',
      file: 'Resume_Template.pdf'
    }
  ];

  const handleDownloadTemplate = (template) => {
    toast.success(`Downloading ${template.name}...`);
    const filename = template.file || `${template.name.replace(/ /g, '_')}.pdf`;
    const href = template.url || `/templates/${filename}`;

    const link = document.createElement('a');
    link.href = href;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };



  // Calculate analytics
  const calculateAnalytics = () => {
    const total = documents.length;
    const verified = documents.filter(d => d.verificationStatus === 'Verified').length;
    const pending = documents.filter(d => d.verificationStatus === 'Pending Verification').length;
    const rejected = documents.filter(d => d.verificationStatus === 'Rejected').length;
    const notVerified = total - verified; // All documents that are not verified yet
    const storage = calculateStorage();
    
    const requiredUploaded = requiredDocuments.filter(req => 
      documents.some(d => d.documentType === req.key)
    ).length;
    
    const pendingUpload = requiredDocuments.length - requiredUploaded;
    
    return {
      total,
      verified,
      pending,
      rejected,
      notVerified,
      pendingUpload,
      verifiedPercent: total ? ((verified / total) * 100).toFixed(1) : 0,
      pendingPercent: total ? ((pending / total) * 100).toFixed(1) : 0,
      notVerifiedPercent: total ? ((notVerified / total) * 100).toFixed(1) : 0,
      requiredUploaded,
      requiredTotal: requiredDocuments.length,
      storage
    };
  };



  const getDocumentStatus = (docKey) => {
    const exists = documents.some(d => d.documentType === docKey);
    return exists
      ? { icon: <CheckCircle color="success" />, text: 'Uploaded' }
      : { icon: <Cancel color="error" />, text: 'Not Uploaded' };
  };

  const handleDownload = async (document) => {
    try {
      const res = await documentService.downloadDocument(document.id);
      const blob = await res.blob();

      const url = window.URL.createObjectURL(blob);
      const a = window.document.createElement('a');

      a.href = url;
      a.download = document.name;

      window.document.body.appendChild(a);
      a.click();

      a.remove();
      window.URL.revokeObjectURL(url);

      toast.success('Download started');
    } catch (err) {
        toast.error(err.response?.data?.detail || 'Upload failed');
        if (process.env.NODE_ENV === 'development') {
          console.error(err);
        }
        toast.error('Failed to download document');
    }
  };

  // Filter and sort documents
  const filteredDocuments = documents
    .filter(doc => {
      // Search filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const nameMatch = doc.name?.toLowerCase().includes(query);
        const typeMatch = doc.documentType?.toLowerCase().includes(query);
        if (!nameMatch && !typeMatch) return false;
      }
      
      // Type filter
      if (filterType !== 'all' && doc.documentType !== filterType) {
        return false;
      }
      
      return true;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'recent':
          return new Date(b.uploadedAt) - new Date(a.uploadedAt);
        case 'name':
          return a.name.localeCompare(b.name);
        case 'size':
          return (b.size || 0) - (a.size || 0);
        case 'status':
          const statusOrder = { 'Verified': 1, 'Pending Verification': 2, 'Rejected': 3 };
          return (statusOrder[a.verificationStatus] || 4) - (statusOrder[b.verificationStatus] || 4);
        default:
          return 0;
      }
    });

  const documentTypes = ['all', ...new Set(documents.map(d => d.documentType).filter(Boolean))];

  const sectionSurfaceSx = {
    ...elevatedSurfaceStyle(theme),
    borderRadius: 3
  };

  // Helper functions for table view
  const getStatusBadge = (verificationStatus) => {
    const statusConfig = {
      Verified: { color: 'success', icon: <CheckCircle sx={{ fontSize: 16 }} /> },
      'Pending Verification': { color: 'warning', icon: <Cancel sx={{ fontSize: 16 }} /> },
      Rejected: { color: 'error', icon: <Cancel sx={{ fontSize: 16 }} /> }
    };
    const config = statusConfig[verificationStatus] || statusConfig['Pending Verification'];
    return (
      <Chip
        label={verificationStatus}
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


  if (isLoading) return <Loading />;

  const storage = calculateStorage();
  const analytics = calculateAnalytics();

  return (
    <Box sx={pageBackgroundStyle(theme)}>
      {/* Hero Header with Gradient */}
      <Box 
        sx={{ 
          ...heroSectionStyle(theme),
          '&::before': {
            content: '""',
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: theme.palette.mode === 'dark'
              ? 'radial-gradient(circle at 50% 50%, rgba(96, 165, 250, 0.1) 0%, transparent 50%)'
              : 'radial-gradient(circle at 50% 50%, rgba(255, 255, 255, 0.1) 0%, transparent 50%)',
            pointerEvents: 'none'
          }
        }}
      >
        <Box sx={{ maxWidth: 'lg', mx: 'auto', px: 3, position: 'relative', zIndex: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 3, mb: 2 }}>
            <Box 
              sx={{ 
                width: 80, 
                height: 80, 
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                bgcolor: theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.2)' : 'rgba(255, 255, 255, 0.2)',
                backdropFilter: 'blur(10px)',
                border: theme.palette.mode === 'dark' ? '2px solid rgba(96, 165, 250, 0.3)' : '2px solid rgba(255, 255, 255, 0.3)'
              }}
            >
              <Description sx={{ fontSize: 48, color: theme.palette.mode === 'dark' ? '#60A5FA' : '#fff' }} />
            </Box>
            <Box>
              <Typography 
                variant="h3" 
                sx={{ 
                  fontWeight: 800,
                  color: theme.palette.mode === 'dark' ? '#fff' : '#fff',
                  textShadow: theme.palette.mode === 'dark' ? '0 2px 10px rgba(0,0,0,0.3)' : '0 2px 10px rgba(0,0,0,0.2)',
                  mb: 1
                }}
              >
                Document Library
              </Typography>
              <Typography 
                variant="h6" 
                sx={{ 
                  color: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.95)',
                  fontWeight: 400
                }}
              >
                Manage and organize all your placement documents securely
              </Typography>
              <Box sx={{ mt: 1.5, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                <Chip
                  label={`Required Uploaded: ${analytics.requiredUploaded}/${analytics.requiredTotal}`}
                  size="small"
                  sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }}
                />
                <Chip
                  label={`Pending Upload: ${analytics.pendingUpload}`}
                  size="small"
                  sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }}
                />
                <Chip
                  label={`Verified: ${analytics.verified}`}
                  size="small"
                  sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }}
                />
                <Chip
                  label={`Rejected: ${analytics.rejected}`}
                  size="small"
                  sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }}
                />
              </Box>
            </Box>
          </Box>
        </Box>
      </Box>

      <Box sx={{ maxWidth: 'lg', mx: 'auto', px: 3, pb: 6 }}>
      {/* STORAGE WARNING */}
      {storage.percentage > 80 && (
        <Alert 
          severity={storage.percentage > 95 ? 'error' : 'warning'} 
          sx={{ 
            mb: 3,
            borderRadius: 2,
            boxShadow: theme.palette.mode === 'dark' 
              ? '0 4px 20px rgba(0, 0, 0, 0.3)'
              : '0 2px 12px rgba(0, 0, 0, 0.08)'
          }}
        >
          {storage.percentage > 95 
            ? `Storage almost full! ${storage.remaining.toFixed(2)} MB remaining`
            : `Storage ${storage.percentage.toFixed(0)}% used. ${storage.remaining.toFixed(2)} MB remaining`}
        </Alert>
      )}

      {/* HEADER */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Button
          variant="outlined"
          startIcon={<CloudDownload />}
          onClick={() => setTemplateDialogOpen(true)}
          size="small"
          sx={{
            borderRadius: 2,
            borderWidth: 2,
            textTransform: 'none',
            fontWeight: 600,
            '&:hover': { borderWidth: 2 }
          }}
        >
          Resume Template
        </Button>
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={() => setUploadDialogOpen(true)}
          sx={{
            borderRadius: 2,
            textTransform: 'none',
            fontWeight: 600,
            boxShadow: theme.palette.mode === 'dark'
              ? '0 4px 12px rgba(96, 165, 250, 0.3)'
              : 3,
            '&:hover': {
              transform: 'translateY(-2px)',
              boxShadow: theme.palette.mode === 'dark'
                ? '0 6px 20px rgba(96, 165, 250, 0.4)'
                : 6
            }
          }}
        >
          Upload Document
        </Button>
      </Box>

      {/* REQUIRED DOCUMENTS - MOVED TO TOP */}
      <Paper 
        sx={{ 
          p: 4, 
          mb: 3,
          ...sectionSurfaceSx
        }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Box 
              sx={{ 
                p: 1.5, 
                borderRadius: 2,
                bgcolor: theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.15)' : 'rgba(25, 118, 210, 0.1)'
              }}
            >
              <CheckCircle sx={{ fontSize: 28, color: 'primary.main' }} />
            </Box>
            <Box>
              <Typography variant="h5" sx={{ fontWeight: 700 }}>
                Required Documents
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Ensure all mandatory documents are uploaded
              </Typography>
            </Box>
          </Box>
        </Box>
        
        {/* Progress Bar */}
        <Box sx={{ mb: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1.5 }}>
            <Typography variant="body1" sx={{ fontWeight: 600 }}>
              {analytics.requiredUploaded} of {analytics.requiredTotal} uploaded
            </Typography>
            <Chip 
              label={`${((analytics.requiredUploaded / analytics.requiredTotal) * 100).toFixed(0)}%`}
              size="small"
              color={analytics.pendingUpload === 0 ? 'success' : 'primary'}
              sx={{ fontWeight: 700 }}
            />
          </Box>
          <LinearProgress 
            variant="determinate" 
            value={(analytics.requiredUploaded / analytics.requiredTotal) * 100}
            sx={{ 
              height: 12, 
              borderRadius: 2,
              bgcolor: theme.palette.mode === 'dark' ? 'rgba(26, 31, 46, 0.6)' : 'rgba(0, 0, 0, 0.05)',
              '& .MuiLinearProgress-bar': {
                bgcolor: analytics.pendingUpload === 0 ? 'success.main' : 'primary.main',
                borderRadius: 2
              }
            }}
          />
        </Box>

        {/* Required Docs List */}
        <Grid container spacing={2}>
          {requiredDocuments.map((doc) => {
            const status = getDocumentStatus(doc.key);
            const isUploaded = status.text === 'Uploaded';
            return (
              <Grid size={{ xs: 12, sm: 6, md: 4, lg: 3 }} key={doc.key}>
                <Card 
                  variant="outlined"
                  sx={{ 
                    borderColor: isUploaded ? 'success.main' : 'divider',
                    borderWidth: 2,
                    borderLeft: isUploaded ? '4px solid' : '4px solid',
                    borderLeftColor: isUploaded ? 'success.main' : 'grey.300',
                    borderRadius: 2,
                    bgcolor: theme.palette.mode === 'dark' 
                      ? (isUploaded ? 'rgba(52, 211, 153, 0.05)' : 'rgba(26, 31, 46, 0.4)')
                      : (isUploaded ? 'rgba(52, 211, 153, 0.05)' : '#fff'),
                    transition: 'all 0.2s',
                    '&:hover': {
                      transform: 'translateY(-2px)',
                      boxShadow: theme.palette.mode === 'dark'
                        ? '0 4px 16px rgba(96, 165, 250, 0.2)'
                        : 3
                    }
                  }}
                >
                  <CardContent>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center' }}>
                          {status.icon}
                        </Box>
                        <Typography variant="body1" fontWeight={isUploaded ? 600 : 500}>
                          {doc.name}
                        </Typography>
                      </Box>
                      {!isUploaded && (
                        <IconButton
                          size="small"
                          color="primary"
                          onClick={() => setUploadDialogOpen(true)}
                          sx={{
                            bgcolor: theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.1)' : 'rgba(25, 118, 210, 0.1)',
                            '&:hover': {
                              bgcolor: theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.2)' : 'rgba(25, 118, 210, 0.2)'
                            }
                          }}
                        >
                          <UploadIcon fontSize="small" />
                        </IconButton>
                      )}
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            );
          })}
        </Grid>
      </Paper>

      {/* SEARCH AND FILTERS */}
      <Paper 
        sx={{ 
          p: 3, 
          mb: 3,
          ...sectionSurfaceSx
        }}
      >
        <Stack spacing={2}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
            <Box 
              sx={{ 
                p: 1, 
                borderRadius: 1.5,
                bgcolor: theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.15)' : 'rgba(25, 118, 210, 0.1)'
              }}
            >
              <FilterList sx={{ fontSize: 24, color: 'primary.main' }} />
            </Box>
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>Search & Filters</Typography>
              <Typography variant="caption" color="text.secondary">Find documents quickly</Typography>
            </Box>
          </Box>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(4, 1fr)' }, gap: 2 }}>
            <TextField
              placeholder="Search documents by name or type..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              size="small"
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Search sx={{ color: 'primary.main' }} />
                  </InputAdornment>
                )
              }}
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: 2,
                  bgcolor: theme.palette.mode === 'dark' ? 'rgba(26, 31, 46, 0.4)' : 'grey.50',
                  '&:hover': {
                    bgcolor: theme.palette.mode === 'dark' ? 'rgba(26, 31, 46, 0.6)' : 'grey.100'
                  }
                }
              }}
            />
            <FormControl size="small">
              <InputLabel>Document Type</InputLabel>
              <Select
                value={filterType}
                label="Document Type"
                onChange={(e) => setFilterType(e.target.value)}
                sx={{
                  borderRadius: 2,
                  bgcolor: theme.palette.mode === 'dark' ? 'rgba(26, 31, 46, 0.4)' : 'grey.50'
                }}
              >
                {documentTypes.map(type => (
                  <MenuItem key={type} value={type}>
                    {type === 'all' ? 'All Types' : type}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <FormControl size="small">
              <InputLabel>Sort By</InputLabel>
              <Select
                value={sortBy}
                label="Sort By"
                onChange={(e) => setSortBy(e.target.value)}
                sx={{
                  borderRadius: 2,
                  bgcolor: theme.palette.mode === 'dark' ? 'rgba(26, 31, 46, 0.4)' : 'grey.50'
                }}
              >
                <MenuItem value="recent">Most Recent</MenuItem>
                <MenuItem value="name">Name (A-Z)</MenuItem>
                <MenuItem value="size">File Size (Largest)</MenuItem>
                <MenuItem value="status">Verification Status</MenuItem>
              </Select>
            </FormControl>
            {(searchQuery || filterType !== 'all' || sortBy !== 'recent') && (
              <Button
                variant="outlined"
                size="small"
                onClick={() => {
                  setSearchQuery('');
                  setFilterType('all');
                  setSortBy('recent');
                }}
                sx={{
                  borderRadius: 2,
                  textTransform: 'none',
                  fontWeight: 600,
                  borderWidth: 2,
                  whiteSpace: 'nowrap',
                  '&:hover': { borderWidth: 2 }
                }}
              >
                Clear Filters
              </Button>
            )}
          </Box>
        </Stack>
      </Paper>

      {/* DOCUMENT TABLE */}
      {filteredDocuments.length === 0 ? (
        <EmptyState
          title="No Documents Found"
          message={searchQuery || filterType !== 'all' ? 'Try adjusting your filters' : 'Upload your first document to get started'}
        />
      ) : (
        /* TABLE VIEW */
        <Paper sx={{ width: '100%', overflow: 'hidden', ...elevatedSurfaceStyle(theme) }}>
          <Box sx={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid rgba(255,255,255,0.1)' }}>
                  <th style={{ padding: '16px', textAlign: 'left', fontWeight: 600 }}>Document Name</th>
                  <th style={{ padding: '16px', textAlign: 'left', fontWeight: 600 }}>Type</th>
                  <th style={{ padding: '16px', textAlign: 'left', fontWeight: 600 }}>Size</th>
                  <th style={{ padding: '16px', textAlign: 'left', fontWeight: 600 }}>Uploaded</th>
                  <th style={{ padding: '16px', textAlign: 'left', fontWeight: 600 }}>Last Modified</th>
                  <th style={{ padding: '16px', textAlign: 'left', fontWeight: 600 }}>Status</th>
                  <th style={{ padding: '16px', textAlign: 'center', fontWeight: 600 }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredDocuments.map((doc) => {
                  const isRejected = doc.verificationStatus === 'Rejected';
                  
                  return (
                    <tr 
                      key={doc.id} 
                      style={{ 
                        borderBottom: '1px solid rgba(255,255,255,0.05)',
                        transition: 'background-color 0.2s',
                        backgroundColor: 'transparent'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.05)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = 'transparent';
                      }}
                    >
                      <td style={{ padding: '16px' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          {doc.type?.includes('pdf') ? (
                            <Box sx={{ color: 'error.main' }}>📄</Box>
                          ) : doc.type?.includes('image') ? (
                            <Box sx={{ color: 'info.main' }}>🖼️</Box>
                          ) : (
                            <Box sx={{ color: 'text.secondary' }}>📎</Box>
                          )}
                          <Typography variant="body2" noWrap sx={{ maxWidth: 300 }}>
                            {doc.name}
                          </Typography>
                        </Box>
                      </td>
                      <td style={{ padding: '16px' }}>
                        {doc.documentType && (
                          <Chip label={doc.documentType} size="small" color="primary" variant="outlined" />
                        )}
                      </td>
                      <td style={{ padding: '16px' }}>
                        <Typography variant="body2" color="text.secondary">
                          {formatFileSize(doc.size)}
                        </Typography>
                      </td>
                      <td style={{ padding: '16px' }}>
                        <Typography variant="body2" color="text.secondary">
                          {new Date(doc.uploadedAt).toLocaleDateString()}
                        </Typography>
                      </td>
                      <td style={{ padding: '16px' }}>
                        <Typography variant="body2" color="text.secondary">
                          {doc.updatedAt ? new Date(doc.updatedAt).toLocaleDateString() : '-'}
                        </Typography>
                      </td>
                      <td style={{ padding: '16px' }}>
                        {isRejected && doc.rejectionReason ? (
                          <Tooltip title={`Rejection Reason: ${doc.rejectionReason}`} arrow>
                            <Box component="span" sx={{ cursor: 'help' }}>
                              {getStatusBadge(doc.verificationStatus)}
                            </Box>
                          </Tooltip>
                        ) : (
                          getStatusBadge(doc.verificationStatus)
                        )}
                      </td>
                      <td style={{ padding: '16px', textAlign: 'center' }}>
                        <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center', flexWrap: 'nowrap', alignItems: 'center' }}>
                          <Tooltip title="View">
                            <IconButton 
                              size="small" 
                              onClick={() => setPreviewDocument(doc)}
                            >
                              👁️
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Download">
                            <IconButton 
                              size="small" 
                              onClick={() => handleDownload(doc)}
                            >
                              ⬇️
                            </IconButton>
                          </Tooltip>
                          {isRejected && (
                            <Tooltip title="Re-upload">
                              <IconButton 
                                size="small" 
                                color="primary"
                                onClick={() => {
                                  setUploadDialogOpen(true);
                                }}
                              >
                                <UploadIcon sx={{ fontSize: 18 }} />
                              </IconButton>
                            </Tooltip>
                          )}
                          <Tooltip title="Delete">
                            <IconButton 
                              size="small" 
                              color="error"
                              onClick={() => deleteMutation.mutate(doc.id)}
                            >
                              🗑️
                            </IconButton>
                          </Tooltip>
                        </Box>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Box>
        </Paper>
      )}

      {/* DIALOGS */}
      <DocumentUpload
        open={uploadDialogOpen}
        onClose={() => setUploadDialogOpen(false)}
        onUpload={uploadMutation.mutate}
        isLoading={uploadMutation.isPending}
        existingDocuments={documents}
      />

      <DocumentPreview
        open={!!previewDocument}
        onClose={() => setPreviewDocument(null)}
        document={previewDocument}
      />

      {/* TEMPLATE DIALOG */}
      <Dialog open={templateDialogOpen} onClose={() => setTemplateDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Box sx={{ 
              p: 1, 
              borderRadius: 2,
              bgcolor: theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.15)' : 'rgba(25, 118, 210, 0.1)'
            }}>
              <Description sx={{ fontSize: 24, color: 'primary.main' }} />
            </Box>
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              Resume Template
            </Typography>
          </Box>
        </DialogTitle>
        <DialogContent>
          <Alert severity="info" sx={{ mb: 3 }}>
            Download our professional resume template to create an ATS-friendly resume for placement applications
          </Alert>
          <Grid container spacing={2}>
            {documentTemplates.map((template) => (
              <Grid size={{ xs: 12 }} key={template.name}>
                <Card 
                  variant="outlined"
                  sx={{ 
                    borderWidth: 2,
                    borderColor: 'primary.main',
                    bgcolor: theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.05)' : 'rgba(25, 118, 210, 0.02)',
                    '&:hover': {
                      bgcolor: theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.1)' : 'rgba(25, 118, 210, 0.05)',
                      transform: 'translateY(-2px)',
                      boxShadow: 3
                    },
                    transition: 'all 0.2s'
                  }}
                >
                  <CardContent>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
                      <Box sx={{ fontSize: 32 }}>📄</Box>
                      <Box sx={{ flex: 1 }}>
                        <Typography variant="h6" fontWeight={700} sx={{ mb: 0.5 }}>
                          {template.name}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {template.description}
                        </Typography>
                      </Box>
                    </Box>
                    <Button
                      fullWidth
                      variant="contained"
                      size="large"
                      startIcon={<CloudDownload />}
                      onClick={() => {
                        handleDownloadTemplate(template);
                        setTemplateDialogOpen(false);
                      }}
                      sx={{
                        borderRadius: 2,
                        textTransform: 'none',
                        fontWeight: 600,
                        py: 1.5
                      }}
                    >
                      Download Template
                    </Button>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setTemplateDialogOpen(false)} sx={{ textTransform: 'none', fontWeight: 600 }}>
            Close
          </Button>
        </DialogActions>
      </Dialog>
      </Box>
    </Box>
  );
};

export default DocumentLibrary;
