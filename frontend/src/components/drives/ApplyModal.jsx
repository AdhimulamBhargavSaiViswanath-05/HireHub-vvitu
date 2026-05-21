import { useState, useRef, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Box,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Checkbox,
  Alert,
  Divider,
  useMediaQuery,
  useTheme,
  IconButton,
  Link,
  Paper,
  Chip,
  CircularProgress,
  Stack,
  TextField,
  Tooltip
} from '@mui/material';
import Grid from '@mui/material/Grid';
import CheckCircle from '@mui/icons-material/CheckCircle';
import Warning from '@mui/icons-material/Warning';
import UploadIcon from '@mui/icons-material/Upload';
import Description from '@mui/icons-material/Description';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { documentService } from '../../services/documentService';
import { studentService } from '../../services/studentService';
import toast from 'react-hot-toast';

const normalizeList = (value) => {
  if (Array.isArray(value)) return value.filter(Boolean);
  if (typeof value === 'string') {
    if (value.includes('→')) {
      return value.split('→').map((v) => v.trim()).filter(Boolean);
    }
    if (value.includes(',')) {
      return value.split(',').map((v) => v.trim()).filter(Boolean);
    }
    if (value.includes('\n')) {
      return value.split('\n').map((v) => v.trim()).filter(Boolean);
    }
    return value.trim() ? [value.trim()] : [];
  }
  return [];
};

const ApplyModal = ({ open, onClose, drive, onApply, isLoading }) => {
  const queryClient = useQueryClient();
  const fileInputsRef = useRef({});
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [uploadingDocs, setUploadingDocs] = useState({});
  const [selectedSourceByDoc, setSelectedSourceByDoc] = useState({});
  
  // Handle inert attribute properly when dialog opens/closes
  useEffect(() => {
    const root = document.getElementById('root');
    if (open && root) {
      root.setAttribute('inert', '');
    } else if (root) {
      root.removeAttribute('inert');
    }
    return () => {
      if (root) {
        root.removeAttribute('inert');
      }
    };
  }, [open]);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [educationForm, setEducationForm] = useState({
    tenthBoard: '',
    tenthSchool: '',
    tenthYear: '',
    tenthPercentage: '',
    twelfthBoard: '',
    twelfthSchool: '',
    twelfthYear: '',
    twelfthPercentage: '',
    twelfthStream: '',
    graduationCollege: '',
    graduationBranch: '',
    graduationStartYear: '',
    graduationExpectedYear: '',
    graduationCgpa: ''
  });

  const roleLabel = drive?.role || drive?.jobRole || 'Role Not Specified';
  const salaryLabel = drive?.salaryRange || (drive?.ctc ? `Rs.${drive.ctc} LPA` : 'Not specified');
  const normalizedLocations = normalizeList(drive?.location);
  const normalizedRequiredSkills = normalizeList(drive?.requiredSkills);
  const normalizedRequiredDocuments = normalizeList(drive?.requiredDocuments);
  const normalizedSelectionProcess = normalizeList(drive?.selectionProcess).map((step) =>
    step.replace(/^\d+\.\s*/, '').trim()
  );
  const descriptionLabel = drive?.description || drive?.jobDescription || 'No description provided.';

  const { data: profile } = useQuery({
    queryKey: ['student-profile-for-apply-modal'],
    queryFn: studentService.getProfile,
    enabled: open,
  });

  useEffect(() => {
    if (!open || !profile) return;

    setEducationForm({
      tenthBoard: profile?.education?.tenth?.board || '',
      tenthSchool: profile?.education?.tenth?.school || '',
      tenthYear: profile?.education?.tenth?.year || '',
      tenthPercentage: profile?.education?.tenth?.percentage || '',
      twelfthBoard: profile?.education?.twelfth?.board || '',
      twelfthSchool: profile?.education?.twelfth?.school || '',
      twelfthYear: profile?.education?.twelfth?.year || '',
      twelfthPercentage: profile?.education?.twelfth?.percentage || '',
      twelfthStream: profile?.education?.twelfth?.stream || '',
      graduationCollege: profile?.education?.graduation?.college || '',
      graduationBranch: profile?.education?.graduation?.branch || '',
      graduationStartYear: profile?.education?.graduation?.startYear || '',
      graduationExpectedYear: profile?.education?.graduation?.expectedGraduation || '',
      graduationCgpa: profile?.education?.graduation?.currentCgpa || ''
    });
  }, [open, profile]);

  // Drive-specific documents
  const { data: driveDocuments = [] } = useQuery({
    queryKey: ['driveDocuments', drive?.id],
    queryFn: () => drive?.id ? documentService.getDocumentsForDrive(drive.id) : Promise.resolve([]),
    enabled: open && !!drive?.id
  });

  // Profile-level reusable documents
  const { data: allMyDocuments = [] } = useQuery({
    queryKey: ['documents'],
    queryFn: documentService.getMyDocuments,
    enabled: open
  });

  const profileDocuments = Array.isArray(allMyDocuments)
    ? allMyDocuments.filter((doc) => !doc.driveId)
    : [];

  const uploadMutation = useMutation({
    mutationFn: ({ file, documentType, driveId }) => 
      documentService.uploadDocumentForDrive(file, documentType, driveId),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries(['driveDocuments', drive?.id]);
      queryClient.invalidateQueries(['documents']);
      setSelectedSourceByDoc((prev) => ({ ...prev, [variables.documentType]: 'drive' }));
      toast.success(`${variables.documentType} uploaded successfully`);
      setUploadingDocs(prev => ({ ...prev, [variables.documentType]: false }));
    },
    onError: (error, variables) => {
      toast.error(`Failed to upload ${variables.documentType}`);
      setUploadingDocs(prev => ({ ...prev, [variables.documentType]: false }));
      console.error('Upload error:', error);
    }
  });

  const matchDocument = (list, requiredDoc) => {
    if (!Array.isArray(list)) return null;
    const reqDoc = String(requiredDoc || '').toLowerCase().trim();
    return list.find((doc) => {
      const docType = String(doc.documentType || '').toLowerCase().trim();
      return docType === reqDoc || docType.includes(reqDoc) || reqDoc.includes(docType);
    }) || null;
  };

  const documentStatus = normalizedRequiredDocuments.map((requiredDoc) => {
    const driveDoc = matchDocument(driveDocuments, requiredDoc);
    const profileDoc = matchDocument(profileDocuments, requiredDoc);

    return {
      name: requiredDoc,
      driveDoc,
      profileDoc,
      hasDriveDoc: !!driveDoc,
      hasProfileDoc: !!profileDoc
    };
  });

  useEffect(() => {
    if (!open) return;
    setSelectedSourceByDoc((prev) => {
      const next = { ...prev };
      documentStatus.forEach((doc) => {
        if (next[doc.name]) return;
        if (doc.hasDriveDoc) {
          next[doc.name] = 'drive';
        } else if (doc.hasProfileDoc) {
          next[doc.name] = 'profile';
        }
      });
      return next;
    });
  }, [open, JSON.stringify(documentStatus.map((d) => ({ n: d.name, d: d.hasDriveDoc, p: d.hasProfileDoc }))) ]);

  // ✅ NEW: Handle file selection and upload
  const handleFileSelect = async (documentType, event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploadingDocs(prev => ({ ...prev, [documentType]: true }));
    
    uploadMutation.mutate({
      file,
      documentType,
      driveId: drive.id
    });
  };

  const allDocumentsReady = documentStatus.every((doc) => {
    const source = selectedSourceByDoc[doc.name];
    if (source === 'drive') return doc.hasDriveDoc;
    if (source === 'profile') return doc.hasProfileDoc;
    return false;
  });

  const missingDocuments = documentStatus.filter((doc) => {
    const source = selectedSourceByDoc[doc.name];
    if (source === 'drive') return !doc.hasDriveDoc;
    if (source === 'profile') return !doc.hasProfileDoc;
    return true;
  });

  const isNonEmpty = (value) => String(value ?? '').trim().length > 0;
  const educationFields = [
    'tenthBoard',
    'tenthSchool',
    'tenthYear',
    'tenthPercentage',
    'twelfthBoard',
    'twelfthSchool',
    'twelfthYear',
    'twelfthPercentage',
    'twelfthStream',
    'graduationCollege',
    'graduationBranch',
    'graduationStartYear',
    'graduationExpectedYear',
    'graduationCgpa',
  ];
  const missingEducationFields = educationFields.filter((field) => !isNonEmpty(educationForm[field]));
  const isEducationReady = missingEducationFields.length === 0;

  const educationSnapshot = {
    tenth: {
      board: educationForm.tenthBoard,
      school: educationForm.tenthSchool,
      year: educationForm.tenthYear,
      percentage: educationForm.tenthPercentage,
    },
    twelfth: {
      board: educationForm.twelfthBoard,
      school: educationForm.twelfthSchool,
      year: educationForm.twelfthYear,
      percentage: educationForm.twelfthPercentage,
      stream: educationForm.twelfthStream,
    },
    graduation: {
      college: educationForm.graduationCollege,
      branch: educationForm.graduationBranch,
      startYear: educationForm.graduationStartYear,
      expectedGraduation: educationForm.graduationExpectedYear,
      currentCgpa: educationForm.graduationCgpa,
    },
  };

  const handleApply = () => {
    onApply({
      driveId: drive?.id,
      documents: documentStatus.map((d) => ({
        name: d.name,
        source: selectedSourceByDoc[d.name] || null
      })),
      agreedToTerms,
      selectedDocumentSources: selectedSourceByDoc,
      educationSnapshot
    });
  };

  // ✅ REMOVED: No longer need to navigate to Documents page
  // const handleUploadClick = () => {
  //   onClose();
  //   navigate('/student/documents');
  // };

  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'));

  return (
    <Dialog 
      open={open} 
      onClose={onClose} 
      maxWidth="sm" 
      fullWidth
      fullScreen={fullScreen}
      disableEnforceFocus
      aria-labelledby="apply-dialog-title"
      aria-describedby="apply-dialog-description"
    >
      <DialogTitle id="apply-dialog-title">
        <Box>
          <Typography variant="h6" component="div">Apply to {drive?.company}</Typography>
          <Typography variant="body2" color="text.secondary">
            {roleLabel}
          </Typography>
        </Box>
      </DialogTitle>

      <DialogContent dividers>
        <Box sx={{ mb: 3 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1 }}>
            Drive Summary
          </Typography>
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Stack spacing={1.5}>
              <Box>
                <Typography variant="caption" color="text.secondary">Role</Typography>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>{roleLabel}</Typography>
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary">Salary</Typography>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>{salaryLabel}</Typography>
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary">Locations</Typography>
                <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" sx={{ mt: 0.5 }}>
                  {normalizedLocations.length > 0 ? normalizedLocations.map((loc) => (
                    <Chip key={loc} label={loc} size="small" variant="outlined" />
                  )) : <Typography variant="body2">Not specified</Typography>}
                </Stack>
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary">Required Skills</Typography>
                <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" sx={{ mt: 0.5 }}>
                  {normalizedRequiredSkills.length > 0 ? normalizedRequiredSkills.map((skill) => (
                    <Chip key={skill} label={skill} size="small" color="info" variant="outlined" />
                  )) : <Typography variant="body2">Not specified</Typography>}
                </Stack>
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary">Selection Process</Typography>
                <List dense sx={{ py: 0 }}>
                  {normalizedSelectionProcess.length > 0 ? normalizedSelectionProcess.map((step, index) => (
                    <ListItem key={`${step}-${index}`} sx={{ px: 0, py: 0.25 }}>
                      <ListItemIcon sx={{ minWidth: 28 }}>
                        <Chip label={index + 1} size="small" color="primary" />
                      </ListItemIcon>
                      <ListItemText primary={step} />
                    </ListItem>
                  )) : (
                    <ListItem sx={{ px: 0, py: 0.25 }}>
                      <ListItemText primary="Selection process not specified" />
                    </ListItem>
                  )}
                </List>
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary">Job Description</Typography>
                <Typography variant="body2" sx={{ mt: 0.5 }}>
                  {descriptionLabel.length > 240 ? `${descriptionLabel.slice(0, 240)}...` : descriptionLabel}
                </Typography>
              </Box>
            </Stack>
          </Paper>
        </Box>

        <Divider sx={{ my: 2 }} />

        <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1 }}>
          Required Documents
        </Typography>

        {!allDocumentsReady && (
          <Alert severity="warning" sx={{ my: 2 }}>
            {missingDocuments.length} document{missingDocuments.length > 1 ? 's' : ''} pending. For each required document choose Profile or Drive-specific and ensure it is available.
          </Alert>
        )}

        {normalizedRequiredDocuments.length === 0 && (
          <Alert severity="info" sx={{ my: 2 }}>
            No mandatory documents were configured for this drive. You can proceed once terms are accepted.
          </Alert>
        )}

        <List dense>
          {documentStatus.map((doc, index) => {
            const source = selectedSourceByDoc[doc.name] || '';
            const currentDoc = source === 'drive' ? doc.driveDoc : source === 'profile' ? doc.profileDoc : null;
            const isVerified = currentDoc?.verificationStatus === 'Verified';

            return (
              <ListItem 
                key={`doc-status-${doc.name}`}
                sx={{ py: 1.5 }}
                secondaryAction={
                  <Stack direction="row" spacing={1} alignItems="center" useFlexGap flexWrap="wrap">
                    <Tooltip title={doc.hasProfileDoc ? 'Use reusable profile document' : 'No profile document found for this type'}>
                      <Button
                        variant={source === 'profile' ? 'contained' : 'outlined'}
                        size="small"
                        onClick={() => setSelectedSourceByDoc((prev) => ({ ...prev, [doc.name]: 'profile' }))}
                        disabled={!doc.hasProfileDoc}
                        sx={{ textTransform: 'none' }}
                      >
                        Use Profile
                      </Button>
                    </Tooltip>

                    <input
                      ref={el => fileInputsRef.current[doc.name] = el}
                      type="file"
                      hidden
                      accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                      onChange={(e) => handleFileSelect(doc.name, e)}
                    />
                    <Button
                      variant={source === 'drive' ? 'contained' : 'outlined'}
                      size="small"
                      startIcon={uploadingDocs[doc.name] ? <CircularProgress size={16} color="inherit" /> : <UploadIcon />}
                      onClick={() => {
                        setSelectedSourceByDoc((prev) => ({ ...prev, [doc.name]: 'drive' }));
                        fileInputsRef.current[doc.name]?.click();
                      }}
                      disabled={uploadingDocs[doc.name]}
                      sx={{ textTransform: 'none' }}
                    >
                      {uploadingDocs[doc.name] ? 'Uploading...' : doc.hasDriveDoc ? 'Replace Drive Doc' : 'Upload Drive Doc'}
                    </Button>

                    {source && currentDoc && (
                      <Chip
                        label={isVerified ? 'Verified' : 'Uploaded'}
                        color={isVerified ? 'success' : 'warning'}
                        size="small"
                      />
                    )}
                  </Stack>
                }
              >
                <ListItemIcon>
                  {source && currentDoc ? (
                    <CheckCircle color={isVerified ? 'success' : 'warning'} />
                  ) : (
                    <Warning color="error" />
                  )}
                </ListItemIcon>
                <ListItemText
                  primary={doc.name}
                  secondary={source && currentDoc
                    ? `${source === 'profile' ? 'Using profile document' : 'Using drive-specific document'}${isVerified ? ' (Verified)' : ' (Pending Verification)'}`
                    : 'Choose Profile or upload Drive-specific document'}
                />
              </ListItem>
            );
          })}
        </List>

        <Divider sx={{ my: 2 }} />

        <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1 }}>
          Education Details (Mandatory)
        </Typography>

        {!isEducationReady && (
          <Alert severity="warning" sx={{ mb: 2 }}>
            Please complete SSC, Intermediate/Diploma, and Graduation details to continue.
          </Alert>
        )}

        <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>10th / SSC</Typography>
          <Grid container spacing={1.5}>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField fullWidth label="Board" value={educationForm.tenthBoard} onChange={(e) => setEducationForm((prev) => ({ ...prev, tenthBoard: e.target.value }))} />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField fullWidth label="School Name" value={educationForm.tenthSchool} onChange={(e) => setEducationForm((prev) => ({ ...prev, tenthSchool: e.target.value }))} />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField fullWidth label="Passing Year" type="number" value={educationForm.tenthYear} onChange={(e) => setEducationForm((prev) => ({ ...prev, tenthYear: e.target.value }))} />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField fullWidth label="Percentage / CGPA" value={educationForm.tenthPercentage} onChange={(e) => setEducationForm((prev) => ({ ...prev, tenthPercentage: e.target.value }))} />
            </Grid>
          </Grid>

          <Typography variant="subtitle2" sx={{ fontWeight: 700, mt: 2, mb: 1 }}>12th / Intermediate / Diploma</Typography>
          <Grid container spacing={1.5}>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField fullWidth label="Board" value={educationForm.twelfthBoard} onChange={(e) => setEducationForm((prev) => ({ ...prev, twelfthBoard: e.target.value }))} />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField fullWidth label="School / College" value={educationForm.twelfthSchool} onChange={(e) => setEducationForm((prev) => ({ ...prev, twelfthSchool: e.target.value }))} />
            </Grid>
            <Grid size={{ xs: 12, md: 4 }}>
              <TextField fullWidth label="Passing Year" type="number" value={educationForm.twelfthYear} onChange={(e) => setEducationForm((prev) => ({ ...prev, twelfthYear: e.target.value }))} />
            </Grid>
            <Grid size={{ xs: 12, md: 4 }}>
              <TextField fullWidth label="Percentage / CGPA" value={educationForm.twelfthPercentage} onChange={(e) => setEducationForm((prev) => ({ ...prev, twelfthPercentage: e.target.value }))} />
            </Grid>
            <Grid size={{ xs: 12, md: 4 }}>
              <TextField fullWidth label="Stream" value={educationForm.twelfthStream} onChange={(e) => setEducationForm((prev) => ({ ...prev, twelfthStream: e.target.value }))} />
            </Grid>
          </Grid>

          <Typography variant="subtitle2" sx={{ fontWeight: 700, mt: 2, mb: 1 }}>Graduation</Typography>
          <Grid container spacing={1.5}>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField fullWidth label="College / University" value={educationForm.graduationCollege} onChange={(e) => setEducationForm((prev) => ({ ...prev, graduationCollege: e.target.value }))} />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField fullWidth label="Branch / Specialization" value={educationForm.graduationBranch} onChange={(e) => setEducationForm((prev) => ({ ...prev, graduationBranch: e.target.value }))} />
            </Grid>
            <Grid size={{ xs: 12, md: 4 }}>
              <TextField fullWidth label="Start Year" type="number" value={educationForm.graduationStartYear} onChange={(e) => setEducationForm((prev) => ({ ...prev, graduationStartYear: e.target.value }))} />
            </Grid>
            <Grid size={{ xs: 12, md: 4 }}>
              <TextField fullWidth label="Expected Graduation" type="number" value={educationForm.graduationExpectedYear} onChange={(e) => setEducationForm((prev) => ({ ...prev, graduationExpectedYear: e.target.value }))} />
            </Grid>
            <Grid size={{ xs: 12, md: 4 }}>
              <TextField fullWidth label="Current CGPA" value={educationForm.graduationCgpa} onChange={(e) => setEducationForm((prev) => ({ ...prev, graduationCgpa: e.target.value }))} />
            </Grid>
          </Grid>

          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.25 }}>
            This education snapshot is saved with this application, similar to real internship/placement portals.
          </Typography>
        </Paper>

        <ListItem sx={{ px: 0 }}>
          <Checkbox
            checked={agreedToTerms}
            onChange={(e) => setAgreedToTerms(e.target.checked)}
          />
          <ListItemText
            primary={
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <span>I agree to the </span>
                <Link
                  component="button"
                  variant="body2"
                  onClick={(e) => {
                    e.preventDefault();
                    setShowTermsModal(true);
                  }}
                  sx={{ textDecoration: 'underline' }}
                >
                  terms and conditions
                </Link>
              </Box>
            }
            secondary="I confirm that all information is correct."
          />
        </ListItem>
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose} disabled={isLoading}>
          Cancel
        </Button>
        <Button
          variant="contained"
          onClick={handleApply}
          disabled={
            !agreedToTerms || 
            !allDocumentsReady ||
            !isEducationReady ||
            isLoading
          }
        >
          {isLoading ? 'Submitting...' : 'Confirm Application'}
        </Button>
      </DialogActions>

      {/* Terms and Conditions Modal */}
      <Dialog
        open={showTermsModal}
        onClose={() => setShowTermsModal(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Terms and Conditions</DialogTitle>
        <DialogContent dividers>
          <Typography variant="body2" paragraph>
            By applying to this placement drive, you agree to the following terms:
          </Typography>
          <List dense>
            <ListItem>
              <ListItemText 
                primary="1. All provided information is accurate and truthful"
              />
            </ListItem>
            <ListItem>
              <ListItemText 
                primary="2. Uploaded documents are authentic and belong to you"
              />
            </ListItem>
            <ListItem>
              <ListItemText 
                primary="3. You meet all eligibility criteria for this drive"
              />
            </ListItem>
            <ListItem>
              <ListItemText 
                primary="4. You will attend all scheduled rounds if shortlisted"
              />
            </ListItem>
            <ListItem>
              <ListItemText 
                primary="5. You accept the company's hiring policies and procedures"
              />
            </ListItem>
            <ListItem>
              <ListItemText 
                primary="6. Violation of these terms may result in disqualification"
              />
            </ListItem>
          </List>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowTermsModal(false)}>Close</Button>
        </DialogActions>
      </Dialog>

    </Dialog>
  );
};

export default ApplyModal;
