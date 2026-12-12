import { useMemo, useState } from 'react';
import {
  Box,
  Typography,
  Chip,
  useTheme,
  MenuItem,
  Alert,
  Menu,
  IconButton,
  Tooltip,
  Button,
  Stack,
} from '@mui/material';
import { Work as WorkIcon, Download, ArrowBack } from '@mui/icons-material';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { downloadCounselorOfficialWorkbook } from '../../services/officialWorkbookExports';
import ApplicationsList from '../../components/applications/ApplicationsList';
import EmptyState from '../../components/common/EmptyState';
import {
  getAssignedStudents,
  getCounselorStudentApplications,
  getStudentDetails,
  getCounselorStudentRoundResults,
} from '../../services/counselorService';
import {
  pageBackgroundStyle,
  pageShellSx,
  heroSectionStyle,
} from '../../theme/designSystem';

const mapApp = (app) => ({
  id: app?.id,
  driveId: app?.driveId || app?.driveInfo?.driveId || null,
  company: app?.companyName || 'Unknown Company',
  position: app?.role || 'N/A',
  package: app?.package || 'N/A',
  status: app?.status || 'pending',
  appliedDate: app?.appliedDate || app?.createdAt,
  appliedAt: app?.appliedDate || app?.createdAt,
  driveInfo: app?.driveInfo || {},
  eligibilityCriteria: app?.driveInfo?.eligibilityCriteria || {},
  applyMode: app?.applyMode || (app?.driveInfo?.applyType === 'EXTERNAL' ? 'external' : 'internal'),
  externalTrackStatus: app?.externalTrackStatus || null,
  externalApplyUrl: app?.externalApplyUrl || app?.driveInfo?.externalApplyUrl || '',
});

export default function CounselorApplicationDetail() {
  const theme = useTheme();
  const navigate = useNavigate();
  const { studentKey: rawStudentKey } = useParams();
  const studentKey = decodeURIComponent(String(rawStudentKey || '').trim());
  const [downloadAnchorEl, setDownloadAnchorEl] = useState(null);

  const { data: studentsResponse, isLoading: loadingStudents } = useQuery({
    queryKey: ['counselor-assigned-students-for-applications'],
    queryFn: getAssignedStudents,
  });

  const students = useMemo(() => {
    const raw = Array.isArray(studentsResponse?.students) ? studentsResponse.students : [];
    return raw.map((s) => ({
      id: s?.id,
      name: `${s?.firstName || ''} ${s?.lastName || ''}`.trim() || s?.name || s?.email || 'Student',
      rollNumber: s?.rollNumber || '',
      email: s?.email || '',
      year: s?.year || '',
      branch: s?.branchName || s?.programCode || s?.branch || '',
      section: s?.section || '',
    }));
  }, [studentsResponse]);

  const rosterMatch = useMemo(() => {
    if (!studentKey) return null;
    const key = studentKey.toLowerCase();
    return (
      students.find((s) => String(s.rollNumber || '').toLowerCase() === key) ||
      students.find((s) => String(s.id || '').toLowerCase() === key) ||
      null
    );
  }, [students, studentKey]);

  const {
    data: applicationsResponse,
    isLoading: loadingApplications,
    isError: applicationsError,
  } = useQuery({
    queryKey: ['counselor-student-applications', studentKey],
    queryFn: () => getCounselorStudentApplications(studentKey),
    enabled: Boolean(studentKey),
  });

  const applications = useMemo(() => {
    const raw = Array.isArray(applicationsResponse?.applications) ? applicationsResponse.applications : [];
    return raw.map(mapApp);
  }, [applicationsResponse]);

  const scopedApplications = useMemo(() => {
    return applications.filter((app) => {
      const status = String(app?.status || '').toLowerCase().trim();
      return !['not_applied', 'unapplied', 'eligible'].includes(status);
    });
  }, [applications]);

  const stats = {
    total: scopedApplications.length,
    shortlisted: scopedApplications.filter((app) => String(app.status || '').toLowerCase() === 'shortlisted').length,
    interview: scopedApplications.filter((app) => {
      const status = String(app.status || '').toLowerCase();
      return status === 'interview' || status === 'interview_scheduled';
    }).length,
    selected: scopedApplications.filter((app) => String(app.status || '').toLowerCase() === 'selected').length,
  };

  const displayName = rosterMatch?.name || applicationsResponse?.student?.name || studentKey || 'Student';
  const rollLabel = rosterMatch?.rollNumber || studentKey;
  const metaBits = [
    rosterMatch?.branch,
    rosterMatch?.year,
    rosterMatch?.section ? `Sec ${rosterMatch.section}` : '',
    rollLabel ? `Roll ${rollLabel}` : '',
  ].filter(Boolean);

  const handleDownloadMenuOpen = (event) => {
    setDownloadAnchorEl(event.currentTarget);
  };

  const handleDownloadMenuClose = () => {
    setDownloadAnchorEl(null);
  };

  const handleExportOfficialCsv = async () => {
    try {
      const selectedStudentData = await getStudentDetails(studentKey);
      await downloadCounselorOfficialWorkbook({
        title: 'Counselor Applications BI Workbook',
        selectedStudentData,
        students,
        fetchStudentDetails: getStudentDetails,
        fetchRoundResults: getCounselorStudentRoundResults,
      });
      toast.success('Assigned students BI workbook downloaded');
    } catch (err) {
      console.error('Failed to export assigned students Excel:', err);
      toast.error(err.message || 'Failed to export assigned students workbook');
    } finally {
      handleDownloadMenuClose();
    }
  };

  return (
    <Box sx={{ ...pageBackgroundStyle(theme), ...pageShellSx }}>
      <Box sx={heroSectionStyle(theme)}>
        <Box sx={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', gap: 3, flexWrap: 'wrap' }}>
          <Box
            sx={{
              width: 80,
              height: 80,
              borderRadius: '50%',
              background: theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.2)' : 'rgba(255, 255, 255, 0.25)',
              backdropFilter: 'blur(10px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: theme.palette.mode === 'dark' ? '2px solid rgba(96, 165, 250, 0.3)' : '2px solid rgba(255, 255, 255, 0.3)',
            }}
          >
            <WorkIcon sx={{ fontSize: 40, color: '#fff' }} />
          </Box>

          <Box sx={{ flex: 1, minWidth: 220 }}>
            <Button
              size="small"
              startIcon={<ArrowBack />}
              onClick={() => navigate('/counselor/applications')}
              sx={{ color: 'rgba(255,255,255,0.92)', mb: 0.75, px: 0, minWidth: 0 }}
            >
              Back to applications list
            </Button>
            <Typography variant="h4" sx={{ fontWeight: 700, color: '#fff', mb: 0.5 }}>
              {displayName}
            </Typography>
            <Typography variant="body1" sx={{ color: 'rgba(255, 255, 255, 0.9)' }}>
              {metaBits.length > 0 ? metaBits.join(' • ') : 'Application progress for this counselee'}
            </Typography>

            <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" sx={{ mt: 1.5 }}>
              <Chip label={`Total: ${stats.total}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
              <Chip label={`Shortlisted: ${stats.shortlisted}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
              <Chip label={`Interviews: ${stats.interview}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
              <Chip label={`Selected: ${stats.selected}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
            </Stack>
          </Box>

          <Tooltip title="Download">
            <span>
              <IconButton
                onClick={handleDownloadMenuOpen}
                disabled={!studentKey || loadingApplications}
                sx={{
                  color: '#fff',
                  bgcolor: 'rgba(255,255,255,0.16)',
                  border: '1px solid rgba(255,255,255,0.35)',
                  '&:hover': { bgcolor: 'rgba(255,255,255,0.24)' },
                }}
              >
                <Download />
              </IconButton>
            </span>
          </Tooltip>
          <Menu
            anchorEl={downloadAnchorEl}
            open={Boolean(downloadAnchorEl)}
            onClose={handleDownloadMenuClose}
          >
            <MenuItem onClick={handleExportOfficialCsv}>Export BI Workbook</MenuItem>
          </Menu>
        </Box>
      </Box>

      {!studentKey ? (
        <Alert severity="error" sx={{ mt: 2 }}>
          Missing student roll number in the URL.
        </Alert>
      ) : applicationsError ? (
        <Alert severity="error" sx={{ mt: 2 }}>
          Failed to load applications for this student.
        </Alert>
      ) : !loadingStudents && students.length > 0 && !rosterMatch && !loadingApplications ? (
        <EmptyState
          title="Student not in your roster"
          message="This roll number is not among your verified counselees."
        />
      ) : !loadingApplications && scopedApplications.length === 0 ? (
        <EmptyState
          title="No Applications Found"
          message="No applied drives found yet for this student."
        />
      ) : (
        <ApplicationsList
          applications={scopedApplications}
          isLoading={loadingApplications}
          mode="parent"
          roundResultsFetcher={(driveId) => getCounselorStudentRoundResults(studentKey, driveId)}
        />
      )}
    </Box>
  );
}
