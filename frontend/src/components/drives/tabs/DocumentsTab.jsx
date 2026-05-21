import { Box, Typography, List, ListItem, ListItemIcon, ListItemText, Alert, Button, Grid } from '@mui/material';
import Description from '@mui/icons-material/Description';
import CheckCircle from '@mui/icons-material/CheckCircle';
import RadioButtonUnchecked from '@mui/icons-material/RadioButtonUnchecked';

const DocumentsTab = ({ drive }) => {
  // Default documents if not specified
  const defaultDocuments = [
    { name: 'Updated Resume (PDF, max 2MB)', mandatory: true },
    { name: '10th Marksheet', mandatory: true },
    { name: '12th Marksheet', mandatory: true },
    { name: 'All Semester Marklists', mandatory: true },
    { name: 'Photo ID Proof (Aadhar/PAN)', mandatory: true },
    { name: 'NOC from College (if applicable)', mandatory: false }
  ];

  const documents = drive.requiredDocuments || defaultDocuments;

  return (
    <Box>
      <Typography variant="subtitle2" sx={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 0.5, mb: 1 }}>
        <Description fontSize="small" /> Required Documents
      </Typography>

      <Alert severity="info" sx={{ mb: 1.5, py: 0.5 }}>
        <Typography variant="caption">All mandatory documents must be uploaded before applying</Typography>
      </Alert>

      <Grid container spacing={1}>
        {documents.map((doc, index) => {
          const docInfo = typeof doc === 'string' 
            ? { name: doc, mandatory: true }
            : doc;

          return (
            <Grid item xs={12} sm={6} key={index}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, p: 1, bgcolor: 'background.paper', borderRadius: 1, border: 1, borderColor: 'divider' }}>
                {docInfo.mandatory ? (
                  <CheckCircle color="primary" fontSize="small" />
                ) : (
                  <RadioButtonUnchecked color="action" fontSize="small" />
                )}
                <Box>
                  <Typography variant="caption" sx={{ fontWeight: 500, display: 'block' }}>{docInfo.name}</Typography>
                  <Typography variant="caption" color="text.secondary">{docInfo.mandatory ? 'Mandatory' : 'Optional'}</Typography>
                </Box>
              </Box>
            </Grid>
          );
        })}
      </Grid>

      <Alert severity="warning" sx={{ mt: 1.5, py: 0.5 }}>
        <Typography variant="caption" sx={{ fontWeight: 600 }}>Notes: </Typography>
        <Typography variant="caption">Clear & legible PDFs preferred. Check file size limits.</Typography>
      </Alert>

      <Box sx={{ mt: 2, display: 'flex', justifyContent: 'center' }}>
        <Button variant="outlined" size="small" startIcon={<Description fontSize="small" />}>
          Upload Documents
        </Button>
      </Box>
    </Box>
  );
};

export default DocumentsTab;
