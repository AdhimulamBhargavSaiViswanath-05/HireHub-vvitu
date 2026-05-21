import { useMemo, useState, useEffect } from 'react';
import { Box, Typography, Chip, useTheme, MenuItem, TextField, Alert, Menu, IconButton, Tooltip } from '@mui/material';
import WorkIcon from '@mui/icons-material/Work';
import Download from '@mui/icons-material/Download';
import { useQuery } from '@tanstack/react-query';
import { useLocation } from 'react-router-dom';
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
  eligibilityCriteria: app?.driveInfo?.eligibilityCriteria || {},
});

export default function CounselorApplications() {
  const theme = useTheme();
  const location = useLocation();
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [downloadAnchorEl, setDownloadAnchorEl] = useState(null);

  const { data: studentsResponse, isLoading: loadingStudents } = useQuery({
    queryKey: ['counselor-assigned-students-for-applications'],
    queryFn: getAssignedStudents,
  });

  const students = useMemo(() => {
    const raw = Array.isArray(studentsResponse?.students) ? studentsResponse.students : [];
    return raw.map((s) => ({
      id: s?.id,
      name: `${s?.firstName || ''} ${s?.lastName || ''}`.trim() || s?.email || 'Student',
      rollNumber: s?.rollNumber || 'N/A',
    }));
  }, [studentsResponse]);

  useEffect(() => {
    if (students.length === 0) {
      return;
    }

    const queryStudentId = new URLSearchParams(location.search).get('studentId');
    const hasQueryMatch = queryStudentId && students.some((s) => String(s.id) === String(queryStudentId));

    if (hasQueryMatch) {
      setSelectedStudentId(queryStudentId);
      return;
    }

    if (!selectedStudentId) {
      setSelectedStudentId(students[0].id);
    }
  }, [students, selectedStudentId, location.search]);

  const {
    data: applicationsResponse,
    isLoading: loadingApplications,
    isError: applicationsError,
  } = useQuery({
    queryKey: ['counselor-student-applications', selectedStudentId],
    queryFn: () => getCounselorStudentApplications(selectedStudentId),
    enabled: Boolean(selectedStudentId),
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

  const selectedStudent = students.find((s) => s.id === selectedStudentId);

  const handleDownloadMenuOpen = (event) => {
    setDownloadAnchorEl(event.currentTarget);
  };

  const handleDownloadMenuClose = () => {
    setDownloadAnchorEl(null);
  };

  const handleExportOfficialCsv = async () => {
    try {
      const selectedStudentData = await getStudentDetails(selectedStudentId);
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
    <Box sx={pageBackgroundStyle(theme)}>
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

          <Box sx={{ flex: 1 }}>
            <Typography variant="h4" sx={{ fontWeight: 700, color: '#fff', mb: 1 }}>
              Student Applications
            </Typography>
            <Typography variant="body1" sx={{ color: 'rgba(255, 255, 255, 0.9)' }}>
              Track one assigned student at a time with full application progress.
            </Typography>

            <Box sx={{ mt: 1.5, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              <Chip label={`Total: ${stats.total}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
              <Chip label={`Shortlisted: ${stats.shortlisted}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
              <Chip label={`Interviews: ${stats.interview}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
              <Chip label={`Selected: ${stats.selected}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
            </Box>
          </Box>

          <Box sx={{ minWidth: { xs: '100%', md: 360 } }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <TextField
                select
                fullWidth
                label="Selected Student"
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                disabled={loadingStudents || students.length === 0}
                sx={{
                  '& .MuiInputLabel-root': {
                    color: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.9)'
                  },
                  '& .MuiOutlinedInput-root': {
                    bgcolor: theme.palette.mode === 'dark' ? 'rgba(26, 31, 46, 0.6)' : 'rgba(255, 255, 255, 0.12)',
                    color: theme.palette.mode === 'dark' ? '#fff' : '#fff',
                    backdropFilter: 'blur(10px)',
                    '& fieldset': {
                      borderColor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.3)'
                    },
                    '&:hover fieldset': {
                      borderColor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.5)' : 'rgba(255,255,255,0.5)'
                    }
                  },
                }}
                SelectProps={{
                  MenuProps: {
                    PaperProps: {
                      sx: {
                        maxHeight: 360,
                      },
                    },
                  },
                }}
              >
                {students.map((student) => (
                  <MenuItem key={student.id} value={student.id}>
                    {student.name} ({student.rollNumber})
                  </MenuItem>
                ))}
              </TextField>

              <Tooltip title="Download">
                <span>
                  <IconButton
                    onClick={handleDownloadMenuOpen}
                    disabled={!selectedStudentId || loadingApplications}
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
            {selectedStudent && (
              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.9)', mt: 0.8, display: 'block' }}>
                Showing applications for {selectedStudent.name}
              </Typography>
            )}
          </Box>
        </Box>
      </Box>

      {!loadingStudents && students.length === 0 ? (
        <EmptyState title="No Assigned Students" message="Assign students to this counselor to view applications." />
      ) : applicationsError ? (
        <Alert severity="error" sx={{ mt: 2 }}>
          Failed to load applications for selected student.
        </Alert>
      ) : !loadingApplications && scopedApplications.length === 0 ? (
        <EmptyState
          title="No Applications Found"
          message="No applied drives found yet for the selected student."
        />
      ) : (
        <ApplicationsList
          applications={scopedApplications}
          isLoading={loadingStudents || loadingApplications}
          mode="parent"
          roundResultsFetcher={(driveId) => getCounselorStudentRoundResults(selectedStudentId, driveId)}
        />
      )}
    </Box>
  );
}
