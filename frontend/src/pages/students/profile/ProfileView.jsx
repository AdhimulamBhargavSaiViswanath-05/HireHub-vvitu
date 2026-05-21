import { useMemo, useState } from 'react';
import {
  Box,
  Typography,
  Paper,
  Button,
  Grid,
  Avatar,
  Divider,
  Chip,
  Stack,
  Link,
  IconButton,
  useTheme
} from '@mui/material';
import Edit from '@mui/icons-material/Edit';
import Email from '@mui/icons-material/Email';
import Phone from '@mui/icons-material/Phone';
import School from '@mui/icons-material/School';
import LocationOn from '@mui/icons-material/LocationOn';
import LinkedIn from '@mui/icons-material/LinkedIn';
import GitHub from '@mui/icons-material/GitHub';
import Language from '@mui/icons-material/Language';
import CloudUpload from '@mui/icons-material/CloudUpload';
import Download from '@mui/icons-material/Download';
import CameraAlt from '@mui/icons-material/CameraAlt';
import Person from '@mui/icons-material/Person';
import Twitter from '@mui/icons-material/Twitter';
import Code from '@mui/icons-material/Code';
import YouTube from '@mui/icons-material/YouTube';
import Description from '@mui/icons-material/Description';
import Delete from '@mui/icons-material/Delete';
import OpenInNew from '@mui/icons-material/OpenInNew';
import SupportAgent from '@mui/icons-material/SupportAgent';
import FamilyRestroom from '@mui/icons-material/FamilyRestroom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { studentService } from '../../../services/studentService';
import { documentService } from '../../../services/documentService';
import { driveService } from '../../../services/driveService';
import toast from 'react-hot-toast';

// Import components
import ProfileEdit from '../../../components/profile/ProfileEdit';
import ResumeUpload from '../../../components/profile/ResumeUpload';
import SkillsManager from '../../../components/profile/SkillsManager';
import ProfilePhotoUpload from '../../../components/profile/ProfilePhotoUpload';
import ProjectsSection from '../../../components/profile/ProjectsSection';
import EducationTimeline from '../../../components/profile/EducationTimeline';
import ExperienceSection from '../../../components/profile/ExperienceSection';
import AchievementsCertifications from '../../../components/profile/AchievementsCertifications';
import Loading from '../../../components/common/Loading';
import Breadcrumbs from '../../../components/common/Breadcrumbs';
import {
  pageBackgroundStyle,
  heroSectionStyle,
  elevatedSurfaceStyle,
  interactiveLiftStyle,
} from '../../../theme/designSystem';

const InfoRow = ({ icon: Icon, label, value }) => {
  if (!value) return null;

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
      <Icon fontSize="small" color="action" />
      <Box>
        <Typography variant="caption" color="text.secondary" display="block">
          {label}
        </Typography>
        <Typography variant="body2">{value}</Typography>
      </Box>
    </Box>
  );
};

const normalizeList = (value) => {
  if (Array.isArray(value)) return value.filter(Boolean).map((v) => String(v).trim()).filter(Boolean);
  if (typeof value === 'string') {
    return value
      .split(',')
      .map((v) => v.trim())
      .filter(Boolean);
  }
  return [];
};

const ContactCard = ({ icon: Icon, title, subtitle, details, theme }) => {
  if (!details) return null;

  const hasPrimary = details?.name || details?.email || details?.phone;
  if (!hasPrimary) return null;

  return (
    <Paper
      sx={{
        ...elevatedSurfaceStyle(theme),
        ...interactiveLiftStyle(theme),
        p: 2,
        borderRadius: 3,
        height: '100%'
      }}
    >
      <Stack direction="row" spacing={1.25} alignItems="center" sx={{ mb: 1.25 }}>
        <Avatar sx={{ width: 36, height: 36, bgcolor: 'primary.light', color: 'primary.main' }}>
          <Icon fontSize="small" />
        </Avatar>
        <Box>
          <Typography variant="subtitle1" sx={{ fontWeight: 700, lineHeight: 1.1 }}>
            {title}
          </Typography>
          {subtitle && (
            <Typography variant="caption" color="text.secondary">
              {subtitle}
            </Typography>
          )}
        </Box>
      </Stack>
      <Divider sx={{ mb: 1.25 }} />
      <InfoRow icon={Person} label="Name" value={details?.name} />
      <InfoRow icon={Email} label="Email" value={details?.email} />
      <InfoRow icon={Phone} label="Phone" value={details?.phone} />
      <InfoRow icon={School} label="Department" value={details?.department} />
      <InfoRow icon={School} label="Relation" value={details?.relation} />
    </Paper>
  );
};

const ProfileView = () => {
  const theme = useTheme();
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [resumeDialogOpen, setResumeDialogOpen] = useState(false);
  const [photoDialogOpen, setPhotoDialogOpen] = useState(false);

  const queryClient = useQueryClient();

  // Fetch student profile
  const { data: student, isLoading } = useQuery({
    queryKey: ['student-profile'],
    queryFn: studentService.getProfile,
  });

  // Check if resume exists
  const { data: hasResume } = useQuery({
    queryKey: ['has-resume'],
    queryFn: documentService.hasResume,
  });

  const { data: profileDocuments = [] } = useQuery({
    queryKey: ['profile-documents'],
    queryFn: async () => {
      const docs = await documentService.getMyDocuments();
      return Array.isArray(docs) ? docs.filter((doc) => !doc.driveId) : [];
    },
  });

  const { data: drives = [] } = useQuery({
    queryKey: ['drives-for-profile-doc-types'],
    queryFn: driveService.getAllDrives,
  });

  // Update profile mutation
  const updateMutation = useMutation({
    mutationFn: studentService.updateProfile,
    onSuccess: () => {
      queryClient.invalidateQueries(['student-profile']);
      toast.success('Profile updated successfully');
      setEditDialogOpen(false);
    },
    onError: () => {
      toast.error('Failed to update profile');
    },
  });

  // Upload resume mutation
  const uploadResumeMutation = useMutation({
    mutationFn: documentService.uploadDocumentFormData,
    onSuccess: () => {
      queryClient.invalidateQueries(['has-resume']);
      queryClient.invalidateQueries(['student-profile']);
      toast.success('Resume uploaded successfully');
      setResumeDialogOpen(false);
    },
    onError: () => {
      toast.error('Failed to upload resume');
    },
  });

  const uploadProfileDocumentMutation = useMutation({
    mutationFn: ({ file, type }) => documentService.uploadDocument({ file, type }),
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries(['profile-documents']);
      queryClient.invalidateQueries(['documents']);
      if (String(vars.type || '').toLowerCase().includes('resume')) {
        queryClient.invalidateQueries(['has-resume']);
      }
      toast.success(`${vars.type} saved in Profile Documents`);
    },
    onError: () => {
      toast.error('Failed to upload profile document');
    },
  });

  const deleteProfileDocumentMutation = useMutation({
    mutationFn: (docId) => documentService.deleteDocument(docId),
    onSuccess: () => {
      queryClient.invalidateQueries(['profile-documents']);
      queryClient.invalidateQueries(['documents']);
      queryClient.invalidateQueries(['has-resume']);
      toast.success('Profile document deleted');
    },
    onError: () => {
      toast.error('Failed to delete profile document');
    },
  });

  const handleProfileDocumentUpload = (type, event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    uploadProfileDocumentMutation.mutate({ file, type });
    event.target.value = '';
  };

  const openDocumentBlob = async (doc) => {
    const docId = doc?.id || doc?._id;
    if (!docId) {
      toast.error('Document not found');
      return;
    }

    const previewWindow = window.open('', '_blank', 'width=1024,height=768');
    if (!previewWindow) {
      toast.error('Please allow popups to preview documents');
      return;
    }

    previewWindow.document.write('<!doctype html><html><head><title>Loading document...</title></head><body style="font-family: Arial, sans-serif; padding: 24px;">Preparing preview…</body></html>');
    previewWindow.document.close();

    try {
      const response = await documentService.downloadDocument(docId);
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);

      const safeTitle = String(doc.name || doc.fileName || 'Profile document').replace(/[<>&"]/g, '');
      const mimeType = blob.type || 'application/octet-stream';
      previewWindow.document.open();
      previewWindow.document.write(`<!doctype html>
        <html>
          <head>
            <title>${safeTitle}</title>
            <meta name="viewport" content="width=device-width, initial-scale=1" />
            <style>
              html, body { margin: 0; width: 100%; height: 100%; background: #111827; color: #f9fafb; font-family: Arial, sans-serif; }
              .frame { display: flex; flex-direction: column; height: 100vh; }
              .toolbar { padding: 12px 16px; background: #0f172a; border-bottom: 1px solid rgba(255,255,255,0.08); display: flex; align-items: center; justify-content: space-between; gap: 12px; }
              .title { font-size: 14px; font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
              .hint { font-size: 12px; color: #cbd5e1; }
              .viewer { flex: 1; background: #0b1220; }
              object, iframe { width: 100%; height: 100%; border: 0; background: #0b1220; }
              .fallback { padding: 24px; color: #cbd5e1; }
              a { color: #93c5fd; }
            </style>
          </head>
          <body>
            <div class="frame">
              <div class="toolbar">
                <div class="title">${safeTitle}</div>
                <div class="hint">Press Ctrl+P to print or save as PDF</div>
              </div>
              <div class="viewer">
                <object data="${blobUrl}" type="${mimeType}">
                  <iframe src="${blobUrl}" title="${safeTitle}"></iframe>
                  <div class="fallback">Your browser cannot preview this file type. <a href="${blobUrl}" target="_blank" rel="noreferrer">Open file</a></div>
                </object>
              </div>
            </div>
          </body>
        </html>`);
      previewWindow.document.close();
      previewWindow.focus();

      window.setTimeout(() => window.URL.revokeObjectURL(blobUrl), 60_000);
    } catch {
      previewWindow.close();
      toast.error('Failed to preview document');
    }
  };

  const profileDocumentTypes = useMemo(() => {
    const baseTypes = ['Resume', '10th Marksheet', '12th Marksheet', 'Degree Certificate', 'Aadhar Card'];
    const profileTypes = profileDocuments
      .map((doc) => String(doc.documentType || '').trim())
      .filter(Boolean);
    const driveRequiredTypes = (Array.isArray(drives) ? drives : []).flatMap((drive) =>
      normalizeList(drive?.requiredDocuments)
    );

    return Array.from(new Set([...baseTypes, ...profileTypes, ...driveRequiredTypes]));
  }, [profileDocuments, drives]);

  // Upload photo mutation
  const uploadPhotoMutation = useMutation({
    mutationFn: studentService.uploadProfilePhoto,
    onSuccess: () => {
      queryClient.invalidateQueries(['student-profile']);
      toast.success('Profile photo uploaded successfully');
      setPhotoDialogOpen(false);
    },
    onError: () => {
      toast.error('Failed to upload photo');
    },
  });

  // Update skills mutation
  const updateSkillsMutation = useMutation({
    mutationFn: (skills) => studentService.updateProfile({ skills }),
    onSuccess: () => {
      queryClient.invalidateQueries(['student-profile']);
      toast.success('Skills updated successfully');
    },
    onError: () => {
      toast.error('Failed to update skills');
    },
  });

  // Update education mutation
  const updateEducationMutation = useMutation({
    mutationFn: (education) => studentService.updateProfile({ education }),
    onSuccess: () => {
      queryClient.invalidateQueries(['student-profile']);
      toast.success('Education details updated successfully');
    },
    onError: () => {
      toast.error('Failed to update education');
    },
  });

  // Projects mutations
  const addProjectMutation = useMutation({
    mutationFn: studentService.addProject,
    onSuccess: () => {
      queryClient.invalidateQueries(['student-profile']);
      toast.success('Project added successfully');
    },
    onError: () => toast.error('Failed to add project'),
  });

  const updateProjectMutation = useMutation({
    mutationFn: ({ id, data }) => studentService.updateProject(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['student-profile']);
      toast.success('Project updated successfully');
    },
    onError: () => toast.error('Failed to update project'),
  });

  const deleteProjectMutation = useMutation({
    mutationFn: studentService.deleteProject,
    onSuccess: () => {
      queryClient.invalidateQueries(['student-profile']);
      toast.success('Project deleted successfully');
    },
    onError: () => toast.error('Failed to delete project'),
  });

  // Experience mutations
  const addExperienceMutation = useMutation({
    mutationFn: studentService.addExperience,
    onSuccess: () => {
      queryClient.invalidateQueries(['student-profile']);
      toast.success('Experience added successfully');
    },
    onError: () => toast.error('Failed to add experience'),
  });

  const updateExperienceMutation = useMutation({
    mutationFn: ({ id, data }) => studentService.updateExperience(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['student-profile']);
      toast.success('Experience updated successfully');
    },
    onError: () => toast.error('Failed to update experience'),
  });

  const deleteExperienceMutation = useMutation({
    mutationFn: studentService.deleteExperience,
    onSuccess: () => {
      queryClient.invalidateQueries(['student-profile']);
      toast.success('Experience deleted successfully');
    },
    onError: () => toast.error('Failed to delete experience'),
  });

  // Achievements mutations
  const addAchievementMutation = useMutation({
    mutationFn: studentService.addAchievement,
    onSuccess: () => {
      queryClient.invalidateQueries(['student-profile']);
      toast.success('Achievement added successfully');
    },
    onError: () => toast.error('Failed to add achievement'),
  });

  const updateAchievementMutation = useMutation({
    mutationFn: ({ id, data }) => studentService.updateAchievement(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['student-profile']);
      toast.success('Achievement updated successfully');
    },
    onError: () => toast.error('Failed to update achievement'),
  });

  const deleteAchievementMutation = useMutation({
    mutationFn: studentService.deleteAchievement,
    onSuccess: () => {
      queryClient.invalidateQueries(['student-profile']);
      toast.success('Achievement deleted successfully');
    },
    onError: () => toast.error('Failed to delete achievement'),
  });

  // Certifications mutations
  const addCertificationMutation = useMutation({
    mutationFn: studentService.addCertification,
    onSuccess: () => {
      queryClient.invalidateQueries(['student-profile']);
      toast.success('Certification added successfully');
    },
    onError: () => toast.error('Failed to add certification'),
  });

  const updateCertificationMutation = useMutation({
    mutationFn: ({ id, data }) => studentService.updateCertification(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['student-profile']);
      toast.success('Certification updated successfully');
    },
    onError: () => toast.error('Failed to update certification'),
  });

  const deleteCertificationMutation = useMutation({
    mutationFn: studentService.deleteCertification,
    onSuccess: () => {
      queryClient.invalidateQueries(['student-profile']);
      toast.success('Certification deleted successfully');
    },
    onError: () => toast.error('Failed to delete certification'),
  });

  if (isLoading) return <Loading />;

  const profileStrengthPercent = student?.profileStrength?.maxScore
    ? Math.round((student.profileStrength.score / student.profileStrength.maxScore) * 100)
    : 0;
  const profileBreakdown = student?.profileStrength?.breakdown || {};
  const profileMetricConfig = [
    { key: 'profileCompletion', label: 'Profile', max: 30 },
    { key: 'skills', label: 'Skills', max: 15 },
    { key: 'projects', label: 'Projects', max: 25 },
    { key: 'experience', label: 'Experience', max: 15 },
    { key: 'education', label: 'Education', max: 10 },
    { key: 'certifications', label: 'Certifications', max: 10 },
    { key: 'socialPresence', label: 'Social', max: 5 },
  ];

  const hasCounselorDetails = Boolean(
    student?.counselorDetails &&
    (student.counselorDetails.name || student.counselorDetails.email || student.counselorDetails.phone)
  );

  const hasParentDetails = Boolean(
    student?.parentDetails &&
    (student.parentDetails.name || student.parentDetails.email || student.parentDetails.phone)
  );

  return (
    <Box sx={pageBackgroundStyle(theme)}>
      {/* Hero Header with Gradient */}
      <Box 
        sx={{ 
          ...heroSectionStyle(theme),
          px: 3,
          position: 'relative',
          '&::before': {
            ...heroSectionStyle(theme)['&::before'],
            background: theme.palette.mode === 'dark'
              ? 'radial-gradient(circle at 50% 50%, rgba(96, 165, 250, 0.1) 0%, transparent 50%)'
              : 'radial-gradient(circle at 50% 50%, rgba(255, 255, 255, 0.1) 0%, transparent 50%)',
          }
        }}
      >
        <Box sx={{ maxWidth: '1400px', mx: 'auto', px: 3, position: 'relative', zIndex: 1 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: { xs: 'flex-start', md: 'center' }, flexWrap: 'wrap', gap: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.2, flexWrap: 'wrap' }}>
              <Box sx={{ position: 'relative' }}>
                <Avatar
                  src={student?.profilePhoto}
                  slotProps={{ img: { loading: 'lazy' } }}
                  sx={{
                    width: 84,
                    height: 84,
                    fontSize: 34,
                    border: '2px solid rgba(255,255,255,0.45)',
                    bgcolor: 'rgba(255,255,255,0.2)',
                    cursor: 'pointer'
                  }}
                  onClick={() => setPhotoDialogOpen(true)}
                >
                  {!student?.profilePhoto && `${student?.firstName?.[0] || ''}${student?.lastName?.[0] || ''}`}
                </Avatar>
                <IconButton
                  size="small"
                  sx={{
                    position: 'absolute',
                    bottom: -2,
                    right: -2,
                    bgcolor: 'rgba(255,255,255,0.95)',
                    '&:hover': { bgcolor: '#fff' }
                  }}
                  onClick={() => setPhotoDialogOpen(true)}
                >
                  <CameraAlt fontSize="small" />
                </IconButton>
              </Box>

              <Box>
                <Typography variant="h4" sx={{ fontWeight: 800, color: '#fff', mb: 0.3 }}>
                  {student?.firstName} {student?.lastName}
                </Typography>
                <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.92)', mb: 1 }}>
                  {student?.branch || 'Branch'} • {student?.year || 'Year'}
                </Typography>
                <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
                  <Chip label={`CGPA: ${student?.cgpa || 'N/A'}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
                  <Chip label={`Backlogs: ${student?.backlogs || 0}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
                  <Chip label={`Profile Completion: ${profileStrengthPercent}%`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
                </Stack>
              </Box>
            </Box>

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
              <Button
                variant="contained"
                startIcon={<Edit />}
                onClick={() => setEditDialogOpen(true)}
                sx={{
                  bgcolor: theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.9)' : 'rgba(255, 255, 255, 0.95)',
                  color: theme.palette.mode === 'dark' ? '#0A0E1A' : '#667eea',
                  borderRadius: 2,
                  textTransform: 'none',
                  fontWeight: 700,
                  '&:hover': {
                    bgcolor: theme.palette.mode === 'dark' ? '#60A5FA' : '#fff'
                  }
                }}
              >
                Edit Profile
              </Button>

              <Button
                variant="outlined"
                startIcon={<CloudUpload />}
                onClick={() => setResumeDialogOpen(true)}
                disabled={hasResume}
                sx={{
                  borderColor: 'rgba(255,255,255,0.65)',
                  color: '#fff',
                  borderRadius: 2,
                  textTransform: 'none',
                  '&:hover': { borderColor: '#fff', bgcolor: 'rgba(255,255,255,0.1)' }
                }}
              >
                {hasResume ? 'Resume Uploaded' : 'Upload Resume'}
              </Button>

              {student?.resume && (
                <Button
                  variant="outlined"
                  startIcon={<Download />}
                  sx={{
                    borderColor: 'rgba(255,255,255,0.65)',
                    color: '#fff',
                    borderRadius: 2,
                    textTransform: 'none',
                    '&:hover': { borderColor: '#fff', bgcolor: 'rgba(255,255,255,0.1)' }
                  }}
                >
                  Download Resume
                </Button>
              )}
            </Stack>
          </Box>
        </Box>
      </Box>

      <Box sx={{ maxWidth: '1400px', mx: 'auto', px: { xs: 2, md: 3 }, pb: 5 }}>
      <Grid container spacing={2}>

        {/* Contact + Social Links */}
        <Grid size={{ xs: 12 }}>
          <Paper
            sx={{
              ...elevatedSurfaceStyle(theme),
              ...interactiveLiftStyle(theme),
              p: { xs: 2, md: 2.5 },
              borderRadius: 3,
            }}
          >
            <Grid container spacing={2} alignItems="stretch">
              <Grid size={{ xs: 12, lg: 5 }}>
                <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                  <Typography variant="h6" gutterBottom sx={{ fontWeight: 600, mb: 0.5 }}>
                    Contact Information
                  </Typography>
                  <Divider sx={{ mb: 1.5 }} />
                  <Box sx={{ flex: 1 }}>
                    <InfoRow icon={Email} label="Email" value={student?.email} />
                    <InfoRow icon={Phone} label="Phone" value={student?.phone} />
                    <InfoRow icon={School} label="Roll Number" value={student?.rollNumber} />
                    <InfoRow
                      icon={LocationOn}
                      label="Address"
                      value={
                        student?.address
                          ? `${student.address.city}, ${student.address.state}`
                          : null
                      }
                    />
                  </Box>
                </Box>
              </Grid>

              <Grid size={{ xs: 12, lg: 7 }}>
                <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                  <Typography variant="h6" gutterBottom sx={{ fontWeight: 600, mb: 0.5 }}>
                    Social Links
                  </Typography>
                  <Divider sx={{ mb: 1.5 }} />
                  <Box sx={{ flex: 1, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1.2 }}>
                    {student?.socialLinks?.linkedin && (
                      <Link
                        href={student.socialLinks.linkedin}
                        target="_blank"
                        sx={{ display: 'flex', alignItems: 'center', gap: 1.2, textDecoration: 'none', p: 1.1, borderRadius: 2, border: '1px solid', borderColor: 'divider' }}
                      >
                        <LinkedIn color="primary" />
                        <Box>
                          <Typography variant="caption" color="text.secondary" display="block">
                            LinkedIn
                          </Typography>
                          <Typography variant="body2">View Profile</Typography>
                        </Box>
                      </Link>
                    )}
                    {student?.socialLinks?.github && (
                      <Link
                        href={student.socialLinks.github}
                        target="_blank"
                        sx={{ display: 'flex', alignItems: 'center', gap: 1.2, textDecoration: 'none', p: 1.1, borderRadius: 2, border: '1px solid', borderColor: 'divider' }}
                      >
                        <GitHub color="primary" />
                        <Box>
                          <Typography variant="caption" color="text.secondary" display="block">
                            GitHub
                          </Typography>
                          <Typography variant="body2">View Profile</Typography>
                        </Box>
                      </Link>
                    )}
                    {student?.socialLinks?.portfolio && (
                      <Link
                        href={student.socialLinks.portfolio.startsWith('http') ? student.socialLinks.portfolio : `https://${student.socialLinks.portfolio}`}
                        rel="noopener noreferrer"
                        target="_blank"
                        sx={{ display: 'flex', alignItems: 'center', gap: 1.2, textDecoration: 'none', p: 1.1, borderRadius: 2, border: '1px solid', borderColor: 'divider' }}
                      >
                        <Language color="primary" />
                        <Box>
                          <Typography variant="caption" color="text.secondary" display="block">
                            Portfolio
                          </Typography>
                          <Typography variant="body2">Visit Website</Typography>
                        </Box>
                      </Link>
                    )}
                    {student?.socialLinks?.twitter && (
                      <Link
                        href={student.socialLinks.twitter}
                        target="_blank"
                        sx={{ display: 'flex', alignItems: 'center', gap: 1.2, textDecoration: 'none', p: 1.1, borderRadius: 2, border: '1px solid', borderColor: 'divider' }}
                      >
                        <Twitter color="primary" />
                        <Box>
                          <Typography variant="caption" color="text.secondary" display="block">
                            Twitter/X
                          </Typography>
                          <Typography variant="body2">View Profile</Typography>
                        </Box>
                      </Link>
                    )}
                    {student?.socialLinks?.leetcode && (
                      <Link
                        href={student.socialLinks.leetcode}
                        target="_blank"
                        sx={{ display: 'flex', alignItems: 'center', gap: 1.2, textDecoration: 'none', p: 1.1, borderRadius: 2, border: '1px solid', borderColor: 'divider' }}
                      >
                        <Code color="primary" />
                        <Box>
                          <Typography variant="caption" color="text.secondary" display="block">
                            LeetCode
                          </Typography>
                          <Typography variant="body2">View Profile</Typography>
                        </Box>
                      </Link>
                    )}
                    {student?.socialLinks?.youtube && (
                      <Link
                        href={student.socialLinks.youtube}
                        target="_blank"
                        sx={{ display: 'flex', alignItems: 'center', gap: 1.2, textDecoration: 'none', p: 1.1, borderRadius: 2, border: '1px solid', borderColor: 'divider' }}
                      >
                        <YouTube color="primary" />
                        <Box>
                          <Typography variant="caption" color="text.secondary" display="block">
                            YouTube
                          </Typography>
                          <Typography variant="body2">View Channel</Typography>
                        </Box>
                      </Link>
                    )}
                    {(!student?.socialLinks?.linkedin && !student?.socialLinks?.github && !student?.socialLinks?.portfolio && !student?.socialLinks?.twitter && !student?.socialLinks?.leetcode && !student?.socialLinks?.youtube) && (
                      <Typography variant="body2" color="text.secondary">
                        No social links added yet
                      </Typography>
                    )}
                  </Box>
                </Box>
              </Grid>
            </Grid>
          </Paper>
        </Grid>

        {(hasCounselorDetails || hasParentDetails) && (
          <Grid size={{ xs: 12 }}>
            <Grid container spacing={2}>
              {hasCounselorDetails && (
                <Grid size={{ xs: 12, md: hasParentDetails ? 6 : 12 }}>
                  <ContactCard
                    icon={SupportAgent}
                    title="Assigned Counselor"
                    subtitle="Mapped from your profile"
                    details={student?.counselorDetails}
                    theme={theme}
                  />
                </Grid>
              )}
              {hasParentDetails && (
                <Grid size={{ xs: 12, md: hasCounselorDetails ? 6 : 12 }}>
                  <ContactCard
                    icon={FamilyRestroom}
                    title="Linked Parent"
                    subtitle="Mapped from your account relationship"
                    details={student?.parentDetails}
                    theme={theme}
                  />
                </Grid>
              )}
            </Grid>
          </Grid>
        )}

        {/* Profile Documents */}
        <Grid size={{ xs: 12 }}>
          <Paper
            sx={{
              ...elevatedSurfaceStyle(theme),
              ...interactiveLiftStyle(theme),
              p: { xs: 2, md: 2.5 },
              borderRadius: 3,
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
              <Typography variant="h6" sx={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 1 }}>
                <Description color="primary" />
                Profile Documents
              </Typography>
              <Chip size="small" label="Reusable across drives" color="info" variant="outlined" />
            </Box>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1.8 }}>
              Documents uploaded here are your default profile documents. During apply, students can choose Profile document or Drive-specific document.
            </Typography>
            <Divider sx={{ mb: 1.8 }} />

            <Grid container spacing={1.2}>
              {profileDocumentTypes.map((docType) => {
                const existingDoc = profileDocuments.find((doc) => String(doc.documentType || '').toLowerCase().includes(docType.toLowerCase()));
                const busy = uploadProfileDocumentMutation.isPending || deleteProfileDocumentMutation.isPending;

                return (
                  <Grid key={docType} size={{ xs: 12, md: 6, lg: 4 }}>
                    <Paper variant="outlined" sx={{ p: 1.2, borderRadius: 2, height: '100%' }}>
                      <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 1 }}>
                        <Box sx={{ minWidth: 0 }}>
                          <Typography variant="subtitle2" sx={{ fontWeight: 700 }} noWrap>
                            {docType}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {existingDoc ? `Saved as: ${existingDoc.name || existingDoc.fileName || 'Document'}` : 'Not uploaded yet'}
                          </Typography>
                        </Box>

                        <Stack direction="row" spacing={0.5} flexWrap="wrap" justifyContent="flex-end">
                          <Button
                            component="label"
                            size="small"
                            variant={existingDoc ? 'outlined' : 'contained'}
                            startIcon={<CloudUpload />}
                            disabled={busy}
                          >
                            {existingDoc ? 'Replace' : 'Upload'}
                            <input
                              type="file"
                              hidden
                              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                              onChange={(event) => handleProfileDocumentUpload(docType, event)}
                            />
                          </Button>

                          {existingDoc && (
                            <>
                              <IconButton
                                size="small"
                                color="primary"
                                disabled={busy}
                                onClick={() => openDocumentBlob(existingDoc)}
                                title="Open print preview"
                              >
                                <OpenInNew fontSize="small" />
                              </IconButton>
                              <IconButton
                                size="small"
                                color="error"
                                disabled={busy}
                                onClick={() => deleteProfileDocumentMutation.mutate(existingDoc.id || existingDoc._id)}
                                title="Delete document"
                              >
                                <Delete fontSize="small" />
                              </IconButton>
                            </>
                          )}
                        </Stack>
                      </Box>
                    </Paper>
                  </Grid>
                );
              })}
            </Grid>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1, mb: 0.25 }}>
            <School sx={{ fontSize: 24, color: 'primary.main' }} />
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              Academic Information
            </Typography>
          </Box>
          <Divider sx={{ mb: 0.5 }} />
        </Grid>

        {/* Education Timeline */}
        <Grid size={{ xs: 12 }}>
          <EducationTimeline
            education={student?.education || {}}
            onUpdate={updateEducationMutation.mutate}
            isLoading={updateEducationMutation.isPending}
          />
        </Grid>

        {/* Skills Section */}
        <Grid size={{ xs: 12 }}>
          <SkillsManager
            skills={student?.skills || []}
            onSkillsChange={(skills) => updateSkillsMutation.mutate(skills)}
          />
        </Grid>

        {/* Professional Section Header */}
        <Grid size={{ xs: 12 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1.25, mb: 0.25 }}>
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              Professional Experience
            </Typography>
          </Box>
          <Divider sx={{ mb: 0.5 }} />
        </Grid>

        {/* Projects Section */}
        <Grid size={{ xs: 12 }}>
          <ProjectsSection
            projects={student?.projects || []}
            onAdd={addProjectMutation.mutate}
            onUpdate={(id, data) => updateProjectMutation.mutate({ id, data })}
            onDelete={deleteProjectMutation.mutate}
            isLoading={addProjectMutation.isPending || updateProjectMutation.isPending || deleteProjectMutation.isPending}
          />
        </Grid>

        {/* Experience Section */}
        <Grid size={{ xs: 12 }}>
          <ExperienceSection
            experience={student?.experience || []}
            onAdd={addExperienceMutation.mutate}
            onUpdate={(id, data) => updateExperienceMutation.mutate({ id, data })}
            onDelete={deleteExperienceMutation.mutate}
            isLoading={addExperienceMutation.isPending || updateExperienceMutation.isPending || deleteExperienceMutation.isPending}
          />
        </Grid>

        {/* Achievements Section Header */}
        <Grid size={{ xs: 12 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1.25, mb: 0.25 }}>
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              Achievements & Recognition
            </Typography>
          </Box>
          <Divider sx={{ mb: 0.5 }} />
        </Grid>

        {/* Achievements & Certifications */}
        <Grid size={{ xs: 12 }}>
          <AchievementsCertifications
            achievements={student?.achievements || []}
            certifications={student?.certifications || []}
            onAddAchievement={addAchievementMutation.mutate}
            onUpdateAchievement={(id, data) => updateAchievementMutation.mutate({ id, data })}
            onDeleteAchievement={deleteAchievementMutation.mutate}
            onAddCertification={addCertificationMutation.mutate}
            onUpdateCertification={(id, data) => updateCertificationMutation.mutate({ id, data })}
            onDeleteCertification={deleteCertificationMutation.mutate}
            isLoading={
              addAchievementMutation.isPending ||
              updateAchievementMutation.isPending ||
              deleteAchievementMutation.isPending ||
              addCertificationMutation.isPending ||
              updateCertificationMutation.isPending ||
              deleteCertificationMutation.isPending
            }
          />
        </Grid>
      </Grid>

      {/* Dialogs */}
      <ProfileEdit
        open={editDialogOpen}
        onClose={() => setEditDialogOpen(false)}
        profile={student}
        onSave={updateMutation.mutate}
        isLoading={updateMutation.isPending}
      />

      <ResumeUpload
        open={resumeDialogOpen}
        onClose={() => setResumeDialogOpen(false)}
        onUpload={(formData) => uploadResumeMutation.mutate(formData)}
        isLoading={uploadResumeMutation.isPending}
      />

      <ProfilePhotoUpload
        open={photoDialogOpen}
        onClose={() => setPhotoDialogOpen(false)}
        onUpload={(formData) => uploadPhotoMutation.mutate(formData)}
        isLoading={uploadPhotoMutation.isPending}
        currentPhoto={student?.profilePhoto}
        userName={`${student?.firstName} ${student?.lastName}`}
      />
      </Box>
    </Box>
  );
};

export default ProfileView;
