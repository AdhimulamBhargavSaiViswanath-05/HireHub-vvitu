import { useState } from 'react';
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
  Link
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
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { studentService } from '../../../services/studentService';
import { useAuth } from '../../../context/AuthContext';
import ProfileEdit from '../../../components/profile/ProfileEdit';
import ResumeUpload from '../../../components/profile/ResumeUpload';
import SkillsManager from '../../../components/profile/SkillsManager';
import { documentService } from '../../../services/documentService';

import Loading from '../../../components/common/Loading';
import toast from 'react-hot-toast';

const ProfileView = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [resumeDialogOpen, setResumeDialogOpen] = useState(false);

  const { data: student, isLoading } = useQuery({
    queryKey: ['student-profile'],
    queryFn: studentService.getProfile
  });

  const updateMutation = useMutation({
    mutationFn: studentService.updateProfile,
    onSuccess: () => {
      queryClient.invalidateQueries(['student-profile']);
      toast.success('Profile updated successfully');
      setEditDialogOpen(false);
    },
    onError: () => {
      toast.error('Failed to update profile');
    }
  });

  const uploadResumeMutation = useMutation({
    mutationFn: documentService.uploadDocumentFormData,
    onSuccess: () => {
      queryClient.invalidateQueries(['student-profile']);
      queryClient.invalidateQueries(['documents']);
      queryClient.invalidateQueries(['has-resume']);
      toast.success('Resume uploaded successfully');
      setResumeDialogOpen(false);
    },
    onError: (err) => {
      console.error(err);
      toast.error('Failed to upload resume');
    }
  });


  const updateSkillsMutation = useMutation({
    mutationFn: (skills) => studentService.updateProfile({ skills }),
    onSuccess: () => {
      queryClient.invalidateQueries(['student-profile']);
      toast.success('Skills updated');
    }
  });
  const { data: hasResume = false } = useQuery({
    queryKey: ['has-resume'],
    queryFn: documentService.hasResume
  });


  if (isLoading) return <Loading />;

  const InfoRow = ({ icon: Icon, label, value }) => (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
      <Icon sx={{ color: 'text.secondary', fontSize: 20 }} />
      <Typography variant="body2" color="text.secondary" sx={{ minWidth: 100 }}>
        {label}:
      </Typography>
      <Typography variant="body2">{value || 'N/A'}</Typography>
    </Box>
  );

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" sx={{ fontWeight: 700 }}>
          My Profile
        </Typography>
        <Button
          variant="contained"
          startIcon={<Edit />}
          onClick={() => setEditDialogOpen(true)}
        >
          Edit Profile
        </Button>
      </Box>

      <Grid container spacing={3}>
        {/* Profile Header */}
        <Grid size={{ xs: 12 }}>
          <Paper sx={{ p: 3 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 3 }}>
              <Avatar
                sx={{
                  width: 100,
                  height: 100,
                  bgcolor: 'primary.main',
                  fontSize: 40
                }}
              >
                {student?.firstName?.[0]}{student?.lastName?.[0]}
              </Avatar>
              <Box sx={{ flexGrow: 1 }}>
                <Typography variant="h5" gutterBottom>
                  {student?.firstName} {student?.lastName}
                </Typography>
                <Typography variant="body1" color="text.secondary" gutterBottom>
                  {student?.branch} • {student?.year}
                </Typography>
                <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                  <Chip
                    label={`CGPA: ${student?.cgpa || 'N/A'}`}
                    color="primary"
                    size="small"
                  />
                  <Chip
                    label={`Backlogs: ${student?.backlogs || 0}`}
                    color={student?.backlogs > 0 ? 'error' : 'success'}
                    size="small"
                  />
                </Stack>
              </Box>
              <Box>
                <Button
                  variant="outlined"
                  startIcon={<CloudUpload />}
                  onClick={() => setResumeDialogOpen(true)}
                  disabled={hasResume}
                  sx={{ mb: 1 }}
                  fullWidth>
                  {hasResume ? 'Resume Already Uploaded' : 'Upload Resume'}
                </Button>

                {student?.resume && (
                  <Button
                    variant="text"
                    startIcon={<Download />}
                    size="small"
                    fullWidth
                  >
                    Download Resume
                  </Button>
                )}
              </Box>
            </Box>
          </Paper>
        </Grid>

        {/* Contact Information */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Paper sx={{ p: 3, height: '100%', minHeight: '280px', display: 'flex', flexDirection: 'column' }}>
            <Typography variant="h6" gutterBottom sx={{ fontWeight: 600, mb: 1 }}>
              Contact Information
            </Typography>
            <Divider sx={{ mb: 2.5 }} />
            <Box sx={{ flex: 1 }}>
              <InfoRow icon={Email} label="Email" value={student?.email} />
              <InfoRow icon={Phone} label="Phone" value={student?.phone} />
              <InfoRow icon={School} label="Roll Number" value={student?.rollNumber} />
              <InfoRow
                icon={LocationOn}
                label="Address"
                value={student?.address ? 
                  `${student.address.city}, ${student.address.state}` : 
                  null
                }
              />
            </Box>
          </Paper>
        </Grid>

        {/* Academic Information */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Paper sx={{ p: 3, height: '100%', minHeight: '280px', display: 'flex', flexDirection: 'column' }}>
            <Typography variant="h6" gutterBottom sx={{ fontWeight: 600, mb: 1 }}>
              Academic Information
            </Typography>
            <Divider sx={{ mb: 2.5 }} />
            <Box sx={{ flex: 1 }}>
              <InfoRow icon={School} label="Branch" value={student?.branch} />
              <InfoRow icon={School} label="Year" value={student?.year} />
              <InfoRow icon={School} label="CGPA" value={student?.cgpa} />
              <InfoRow icon={School} label="Active Backlogs" value={student?.backlogs || 0} />
            </Box>
          </Paper>
        </Grid>

        {/* Social Links */}
        {student?.socialLinks && (
          <Grid size={{ xs: 12 }}>
            <Paper sx={{ p: 3 }}>
              <Typography variant="h6" gutterBottom sx={{ fontWeight: 600 }}>
                Social Links
              </Typography>
              <Divider sx={{ mb: 2 }} />
              <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap>
                {student.socialLinks.linkedin && (
                  <Link
                    href={student.socialLinks.linkedin}
                    target="_blank"
                    sx={{ display: 'flex', alignItems: 'center', gap: 1 }}
                  >
                    <LinkedIn color="primary" />
                    <Typography>LinkedIn</Typography>
                  </Link>
                )}
                {student.socialLinks.github && (
                  <Link
                    href={student.socialLinks.github}
                    target="_blank"
                    sx={{ display: 'flex', alignItems: 'center', gap: 1 }}
                  >
                    <GitHub color="primary" />
                    <Typography>GitHub</Typography>
                  </Link>
                )}
                {student.socialLinks.portfolio && (
                  <Link
                    href={student.socialLinks.portfolio}
                    target="_blank"
                    sx={{ display: 'flex', alignItems: 'center', gap: 1 }}
                  >
                    <Language color="primary" />
                    <Typography>Portfolio</Typography>
                  </Link>
                )}
              </Stack>
            </Paper>
          </Grid>
        )}

        {/* Skills Section */}
        <Grid size={{ xs: 12 }}>
          <SkillsManager
            skills={student?.skills || []}
            onSkillsChange={(skills) => updateSkillsMutation.mutate(skills)}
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


    </Box>
  );
};

export default ProfileView;
