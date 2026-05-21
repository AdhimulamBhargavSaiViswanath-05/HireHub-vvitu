import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Box,
  Typography,
  Paper,
  Grid,
  Avatar,
  Divider,
  Chip,
  Stack,
  Link,
  Button,
  CircularProgress,
  Alert,
  useTheme,
} from '@mui/material';
import Email from '@mui/icons-material/Email';
import Phone from '@mui/icons-material/Phone';
import School from '@mui/icons-material/School';
import LocationOn from '@mui/icons-material/LocationOn';
import LinkedIn from '@mui/icons-material/LinkedIn';
import GitHub from '@mui/icons-material/GitHub';
import Language from '@mui/icons-material/Language';
import Twitter from '@mui/icons-material/Twitter';
import Code from '@mui/icons-material/Code';
import YouTube from '@mui/icons-material/YouTube';
import Description from '@mui/icons-material/Description';
import OpenInNew from '@mui/icons-material/OpenInNew';
import Download from '@mui/icons-material/Download';
import { getChildProfile, downloadChildProfileDocument } from '../../services/parentService';
import { downloadParentOfficialWorkbook } from '../../services/officialWorkbookExports';
import EducationTimeline from '../../components/profile/EducationTimeline';
import SkillsManager from '../../components/profile/SkillsManager';
import ProjectsSection from '../../components/profile/ProjectsSection';
import ExperienceSection from '../../components/profile/ExperienceSection';
import AchievementsCertifications from '../../components/profile/AchievementsCertifications';
import {
  pageBackgroundStyle,
  heroSectionStyle,
  elevatedSurfaceStyle,
  interactiveLiftStyle,
} from '../../theme/designSystem';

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

const normalizeUrl = (url) => {
  if (!url) return '';
  const val = String(url).trim();
  if (!val) return '';
  return val.startsWith('http') ? val : `https://${val}`;
};

const noop = () => {};

const ChildProfile = () => {
  const theme = useTheme();
  const {
    data: profileData,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['parent-child-profile'],
    queryFn: getChildProfile,
    refetchInterval: 15000,
    refetchOnWindowFocus: true,
  });

  const profile = profileData?.profile || {};
  const profileDocuments = Array.isArray(profileData?.profileDocuments) ? profileData.profileDocuments : [];
  const [isExporting, setIsExporting] = useState(false);

  const initials = useMemo(() => {
    const parts = String(profile.name || '').trim().split(/\s+/).filter(Boolean);
    return `${parts[0]?.[0] || ''}${parts[1]?.[0] || ''}`.toUpperCase() || 'SP';
  }, [profile.name]);

  const socialLinks = [
    { key: 'linkedin', label: 'LinkedIn', value: profile.linkedinUrl || profile.socialLinks?.linkedin, icon: LinkedIn, cta: 'View Profile' },
    { key: 'github', label: 'GitHub', value: profile.githubUrl || profile.socialLinks?.github, icon: GitHub, cta: 'View Profile' },
    { key: 'portfolio', label: 'Portfolio', value: profile.portfolioUrl || profile.socialLinks?.portfolio, icon: Language, cta: 'Visit Website' },
    { key: 'twitter', label: 'Twitter/X', value: profile.socialLinks?.twitter, icon: Twitter, cta: 'View Profile' },
    { key: 'leetcode', label: 'LeetCode', value: profile.socialLinks?.leetcode, icon: Code, cta: 'View Profile' },
    { key: 'youtube', label: 'YouTube', value: profile.socialLinks?.youtube, icon: YouTube, cta: 'View Channel' },
  ]
    .map((item) => ({ ...item, value: normalizeUrl(item.value) }))
    .filter((item) => !!item.value);

  const profileCompletionPercent = Math.min(
    100,
    Math.round(
      ((Array.isArray(profile.skills) && profile.skills.length > 0 ? 55 : 35) +
        (Array.isArray(profile.projects) ? profile.projects.length * 8 : 0) +
        (Array.isArray(profile.experience) ? profile.experience.length * 8 : 0))
    )
  );

  const openProfileDocument = async (doc) => {
    const docId = doc?.id || doc?._id;
    if (!docId) return;

    try {
      const response = await downloadChildProfileDocument(docId);
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      window.open(blobUrl, '_blank', 'noopener,noreferrer');
      window.setTimeout(() => window.URL.revokeObjectURL(blobUrl), 60000);
    } catch {
      // Keep this silent to preserve read-only browsing experience.
    }
  };

  const handleExportChildProgress = async () => {
    try {
      setIsExporting(true);
      const result = await downloadParentOfficialWorkbook({ profileData });
      // Keep silent UX for parent; this mirrors existing read-only style with minimal toast noise.
      console.info('Parent export downloaded:', result.fileName);
    } catch (err) {
      console.error('Failed to export child progress:', err);
    } finally {
      setIsExporting(false);
    }
  };

  if (isLoading) {
    return (
      <Box sx={pageBackgroundStyle(theme)}>
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      </Box>
    );
  }

  return (
    <Box sx={pageBackgroundStyle(theme)}>
      <Box sx={{ maxWidth: '1400px', mx: 'auto', px: { xs: 2, md: 3 }, pb: 5 }}>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error?.message || 'Failed to load profile'}
          </Alert>
        )}

        <Box sx={heroSectionStyle(theme)}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: { xs: 'flex-start', md: 'center' }, gap: 2, flexWrap: 'wrap' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.2, flexWrap: 'wrap' }}>
              <Avatar
                src={profile.profilePhoto || ''}
                sx={{
                  width: 84,
                  height: 84,
                  fontSize: 34,
                  border: '2px solid rgba(255,255,255,0.45)',
                  bgcolor: 'rgba(255,255,255,0.2)',
                }}
              >
                {initials}
              </Avatar>

              <Box>
                <Typography variant="h4" sx={{ fontWeight: 800, color: '#fff', mb: 0.3 }}>
                  {profile.name || 'Student Profile'}
                </Typography>
                <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.92)', mb: 1 }}>
                  {profile.branch || 'Branch'} • {profile.year || 'Year'}
                </Typography>
                <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
                  <Chip label={`CGPA: ${profile.cgpa || 'N/A'}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
                  <Chip label={`Backlogs: ${profile.activeBacklogs || profile.backlogs || 0}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
                  <Chip label={`Profile Completion: ${profileCompletionPercent}%`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
                  <Chip label="Read-only" size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
                </Stack>
              </Box>
            </Box>

            <Button
              variant="contained"
              color="inherit"
              startIcon={<Download />}
              onClick={handleExportChildProgress}
              disabled={isExporting}
              sx={{
                color: '#0F172A',
                fontWeight: 700,
                px: 2,
              }}
            >
              {isExporting ? 'Exporting...' : 'Export BI Workbook'}
            </Button>
          </Box>
        </Box>

        <Grid container spacing={2}>
          <Grid size={{ xs: 12 }}>
            <Paper sx={{ ...elevatedSurfaceStyle(theme), ...interactiveLiftStyle(theme), p: { xs: 2, md: 2.5 }, borderRadius: 3 }}>
              <Grid container spacing={2} alignItems="stretch">
                <Grid size={{ xs: 12, lg: 5 }}>
                  <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                    <Typography variant="h6" gutterBottom sx={{ fontWeight: 600, mb: 0.5 }}>
                      Contact Information
                    </Typography>
                    <Divider sx={{ mb: 1.5 }} />
                    <Box sx={{ flex: 1 }}>
                      <InfoRow icon={Email} label="Email" value={profile.email} />
                      <InfoRow icon={Phone} label="Phone" value={profile.phone} />
                      <InfoRow icon={School} label="Roll Number" value={profile.rollNumber} />
                      <InfoRow
                        icon={LocationOn}
                        label="Address"
                        value={
                          profile?.address
                            ? `${profile.address.city || ''}${profile.address.city && profile.address.state ? ', ' : ''}${profile.address.state || ''}`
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
                      {socialLinks.length > 0 ? socialLinks.map(({ key, label, value, icon: Icon, cta }) => (
                        <Link
                          key={key}
                          href={value}
                          target="_blank"
                          rel="noopener noreferrer"
                          sx={{ display: 'flex', alignItems: 'center', gap: 1.2, textDecoration: 'none', p: 1.1, borderRadius: 2, border: '1px solid', borderColor: 'divider' }}
                        >
                          <Icon color="primary" />
                          <Box>
                            <Typography variant="caption" color="text.secondary" display="block">
                              {label}
                            </Typography>
                            <Typography variant="body2">{cta}</Typography>
                          </Box>
                        </Link>
                      )) : (
                        <Typography variant="body2" color="text.secondary">No social links added yet</Typography>
                      )}
                    </Box>
                  </Box>
                </Grid>
              </Grid>
            </Paper>
          </Grid>

          <Grid size={{ xs: 12 }}>
            <Paper sx={{ ...elevatedSurfaceStyle(theme), ...interactiveLiftStyle(theme), p: { xs: 2, md: 2.5 }, borderRadius: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
                <Typography variant="h6" sx={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Description color="primary" />
                  Profile Documents
                </Typography>
                <Chip size="small" label="Read-only" color="info" variant="outlined" />
              </Box>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1.8 }}>
                Documents uploaded in student profile. During apply, these can be reused as defaults.
              </Typography>
              <Divider sx={{ mb: 1.8 }} />

              <Grid container spacing={1.2}>
                {profileDocuments.length > 0 ? profileDocuments.map((doc) => (
                  <Grid key={doc.id || doc._id} size={{ xs: 12, md: 6, lg: 4 }}>
                    <Paper variant="outlined" sx={{ p: 1.2, borderRadius: 2, height: '100%' }}>
                      <Typography variant="subtitle2" sx={{ fontWeight: 700 }} noWrap>
                        {doc.documentType || 'Document'}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.1 }}>
                        {doc.name || doc.fileName || 'Profile Document'}
                      </Typography>
                      <Button
                        size="small"
                        variant="outlined"
                        startIcon={<OpenInNew fontSize="small" />}
                        onClick={() => openProfileDocument(doc)}
                      >
                        View
                      </Button>
                    </Paper>
                  </Grid>
                )) : (
                  <Grid size={{ xs: 12 }}>
                    <Typography variant="body2" color="text.secondary">
                      No profile documents available yet. Once the student uploads documents, they will appear here for view.
                    </Typography>
                  </Grid>
                )}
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

          <Grid size={{ xs: 12 }}>
            <EducationTimeline education={profile.education || {}} readOnly />
          </Grid>

          <Grid size={{ xs: 12 }}>
            <SkillsManager skills={profile.skills || []} onSkillsChange={noop} readOnly />
          </Grid>

          <Grid size={{ xs: 12 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1.25, mb: 0.25 }}>
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                Professional Experience
              </Typography>
            </Box>
            <Divider sx={{ mb: 0.5 }} />
          </Grid>

          <Grid size={{ xs: 12 }}>
            <ProjectsSection projects={profile.projects || []} onAdd={noop} onUpdate={noop} onDelete={noop} readOnly />
          </Grid>

          <Grid size={{ xs: 12 }}>
            <ExperienceSection experience={profile.experience || []} onAdd={noop} onUpdate={noop} onDelete={noop} readOnly />
          </Grid>

          <Grid size={{ xs: 12 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1.25, mb: 0.25 }}>
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                Achievements & Recognition
              </Typography>
            </Box>
            <Divider sx={{ mb: 0.5 }} />
          </Grid>

          <Grid size={{ xs: 12 }}>
            <AchievementsCertifications
              achievements={profile.achievements || []}
              certifications={profile.certifications || []}
              onAddAchievement={noop}
              onUpdateAchievement={noop}
              onDeleteAchievement={noop}
              onAddCertification={noop}
              onUpdateCertification={noop}
              onDeleteCertification={noop}
              readOnly
            />
          </Grid>
        </Grid>
      </Box>
    </Box>
  );
};

export default ChildProfile;
