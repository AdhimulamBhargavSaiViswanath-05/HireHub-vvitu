import { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Box, Typography, Chip, useTheme, MenuItem, TextField, Alert, Menu, IconButton, Tooltip } from '@mui/material';
import WorkIcon from '@mui/icons-material/Work';
import Download from '@mui/icons-material/Download';
import toast from 'react-hot-toast';
import { downloadHodOfficialWorkbook } from '../../services/officialWorkbookExports';
import ApplicationsList from '../../components/applications/ApplicationsList';
import EmptyState from '../../components/common/EmptyState';
import {
  getDepartmentStudents,
  getStudentDetails,
  getHODDrivesWithSchedules,
  getHODStudentRoundResults,
} from '../../services/hodService';
import { pageBackgroundStyle, heroSectionStyle } from '../../theme/designSystem';

const normalizeStatus = (value) =>
  String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[-\s]+/g, '_');

const cleanDriveId = (value) => {
  const text = String(value || '').trim();
  if (!text || text.toLowerCase() === 'none' || text.toLowerCase() === 'null') {
    return null;
  }
  return text;
};

const mapApplication = (app, driveMap) => {
  const driveId = cleanDriveId(app?.driveId);
  const drive = driveId ? driveMap.get(String(driveId)) : null;

  return {
    id: app?.id,
    driveId,
    company: drive?.companyName || drive?.company || app?.companyName || `Drive ${driveId || 'N/A'}`,
    position: drive?.role || app?.role || 'N/A',
    package: drive?.ctc || app?.package || 'N/A',
    status: normalizeStatus(app?.status || 'pending'),
    appliedDate: app?.appliedDate || app?.createdAt,
    appliedAt: app?.appliedDate || app?.createdAt,
    eligibilityCriteria: drive?.eligibilityCriteria || app?.eligibilityCriteria || {},
  };
};

export default function Applications() {
  const theme = useTheme();
  const location = useLocation();
  const [loadingStudents, setLoadingStudents] = useState(true);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [loadingDrives, setLoadingDrives] = useState(true);
  const [students, setStudents] = useState([]);
  const [driveMap, setDriveMap] = useState(new Map());
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [selectedStudentData, setSelectedStudentData] = useState(null);
  const [error, setError] = useState(null);
  const [currentTime] = useState(new Date());
  const [lastRefreshAt, setLastRefreshAt] = useState(new Date());
  const [downloadAnchorEl, setDownloadAnchorEl] = useState(null);

  useEffect(() => {
    let intervalId;

    const fetchBootstrapData = async () => {
      try {
        setLoadingStudents((prev) => prev || students.length === 0);
        setLoadingDrives((prev) => prev || driveMap.size === 0);

        const [studentsResponse, drivesResponse] = await Promise.all([
          getDepartmentStudents(),
          getHODDrivesWithSchedules(),
        ]);

        const list = Array.isArray(studentsResponse?.students) ? studentsResponse.students : [];
        setStudents(list);

        const driveEntries = Array.isArray(drivesResponse?.drives) ? drivesResponse.drives : [];
        const lookup = new Map();
        driveEntries.forEach((drive) => {
          const driveKey = drive?.id || drive?._id;
          if (driveKey) {
            lookup.set(String(driveKey), drive);
          }
        });
        setDriveMap(lookup);

        setError(null);
        setLastRefreshAt(new Date());

        if (list.length > 0) {
          const queryStudentId = new URLSearchParams(location.search).get('studentId');
          const hasQueryMatch = queryStudentId && list.some((s) => String(s.id) === String(queryStudentId));
          if (hasQueryMatch) {
            setSelectedStudentId(queryStudentId);
          } else {
            setSelectedStudentId((current) => current || list[0].id);
          }
        }
      } catch (err) {
        console.error('Failed to load HOD applications data:', err);
        setError(err.message || 'Failed to load applications data');
        toast.error('Failed to load applications data');
      } finally {
        setLoadingStudents(false);
        setLoadingDrives(false);
      }
    };

    fetchBootstrapData();

    intervalId = window.setInterval(fetchBootstrapData, 30000);
    return () => window.clearInterval(intervalId);
  }, [location.search]);

  useEffect(() => {
    const fetchStudentDetails = async () => {
      if (!selectedStudentId) {
        setSelectedStudentData(null);
        return;
      }

      try {
        setLoadingDetails(true);
        const response = await getStudentDetails(selectedStudentId);
        setSelectedStudentData(response);
        setError(null);
      } catch (err) {
        console.error('Failed to load student details:', err);
        setError(err.message || 'Failed to load student applications');
        toast.error('Failed to load student applications');
      } finally {
        setLoadingDetails(false);
      }
    };

    fetchStudentDetails();
  }, [selectedStudentId]);

  const selectedStudent = selectedStudentData?.student || {};
  const applications = useMemo(() => {
    const rawApplications = Array.isArray(selectedStudentData?.applications) ? selectedStudentData.applications : [];
    return rawApplications.map((app) => mapApplication(app, driveMap));
  }, [selectedStudentData, driveMap]);

  const scopedApplications = useMemo(() => {
    return applications.filter((app) => {
      const status = String(app?.status || '').toLowerCase().trim();
      return !['not_applied', 'unapplied', 'eligible'].includes(status);
    });
  }, [applications]);

  const stats = useMemo(() => {
    const normalized = scopedApplications.map((app) => normalizeStatus(app.status));
    return {
      total: scopedApplications.length,
      shortlisted: normalized.filter((status) => status === 'shortlisted').length,
      interview: normalized.filter((status) => status === 'interview' || status === 'interview_scheduled').length,
      selected: normalized.filter((status) => status === 'selected').length,
      active: normalized.filter((status) => ['applied', 'pending', 'in_review', 'active'].includes(status)).length,
    };
  }, [scopedApplications]);

  const studentOptions = useMemo(() => {
    return students.map((student) => ({
      id: student.id,
      name: `${student.firstName || ''} ${student.lastName || ''}`.trim() || 'Student',
      rollNumber: student.rollNumber || 'N/A',
    }));
  }, [students]);

  const handleDownloadMenuOpen = (event) => {
    setDownloadAnchorEl(event.currentTarget);
  };

  const handleDownloadMenuClose = () => {
    setDownloadAnchorEl(null);
  };

  const handleExportOfficialCsv = async () => {
    try {
      await downloadHodOfficialWorkbook({
        title: 'HOD Department Applications BI Workbook',
        selectedStudentData,
        students,
        fetchStudentDetails: getStudentDetails,
        fetchRoundResults: getHODStudentRoundResults,
      });
      toast.success('Department applications BI workbook downloaded');
    } catch (err) {
      console.error('Failed to export department Excel:', err);
      toast.error(err.message || 'Failed to export department workbook');
    } finally {
      handleDownloadMenuClose();
    }
  };

  if ((loadingStudents || loadingDrives) && students.length === 0) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
        <Box sx={{ textAlign: 'center' }}>
          <Typography variant="body1" color="text.secondary">Loading applications...</Typography>
        </Box>
      </Box>
    );
  }

  return (
    <Box sx={pageBackgroundStyle(theme)}>
      <Box sx={{ maxWidth: '1400px', mx: 'auto', px: { xs: 2, md: 3 }, pb: 5 }}>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
            {error}
          </Alert>
        )}

        <Box sx={heroSectionStyle(theme)}>
          <Box sx={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', gap: 3, flexWrap: 'wrap' }}>
            <Box
              sx={{
                width: { xs: 64, md: 80 },
                height: { xs: 64, md: 80 },
                borderRadius: '50%',
                background: theme.palette.mode === 'dark'
                  ? 'rgba(96, 165, 250, 0.2)'
                  : 'rgba(255, 255, 255, 0.25)',
                backdropFilter: 'blur(10px)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: theme.palette.mode === 'dark'
                  ? '2px solid rgba(96, 165, 250, 0.3)'
                  : '2px solid rgba(255, 255, 255, 0.3)',
              }}
            >
              <WorkIcon sx={{ fontSize: { xs: 32, md: 40 }, color: '#fff' }} />
            </Box>
            <Box sx={{ flex: 1 }}>
              <Typography variant="h4" sx={{ fontWeight: 700, color: '#fff', mb: 1 }}>
                Department Applications
              </Typography>
              <Typography variant="body1" sx={{ color: 'rgba(255, 255, 255, 0.9)' }}>
                Track applications for a student in your department • {currentTime.toLocaleDateString('en-IN', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })}
              </Typography>

              <Box sx={{ mt: 1.5, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                <Chip label={`Total: ${stats.total}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
                <Chip label={`Active: ${stats.active}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
                <Chip label={`Shortlisted: ${stats.shortlisted}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
                <Chip label={`Interviews: ${stats.interview}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
                <Chip label={`Selected: ${stats.selected}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
                <Chip label={`Last Sync: ${lastRefreshAt.toLocaleTimeString('en-IN')}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
              </Box>
            </Box>

            <Box sx={{ minWidth: { xs: '100%', md: 360 } }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <TextField
                  select
                  fullWidth
                  label="Department Student"
                  value={selectedStudentId}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                  disabled={studentOptions.length === 0}
                  sx={{
                    '& .MuiInputLabel-root': {
                      color: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.9)'
                    },
                    '& .MuiOutlinedInput-root': {
                      bgcolor: theme.palette.mode === 'dark' ? 'rgba(26, 31, 46, 0.6)' : 'rgba(255, 255, 255, 0.12)',
                      color: '#fff',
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
                        sx: { maxHeight: 360 },
                      },
                    },
                  }}
                >
                  {studentOptions.map((student) => (
                    <MenuItem key={student.id} value={student.id}>
                      {student.name} ({student.rollNumber})
                    </MenuItem>
                  ))}
                </TextField>

                <Tooltip title="Download">
                  <span>
                    <IconButton
                      onClick={handleDownloadMenuOpen}
                      disabled={!selectedStudentId || loadingDetails}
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
              {selectedStudentId && (
                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.9)', mt: 0.8, display: 'block' }}>
                  Showing applications for {selectedStudent.firstName || ''} {selectedStudent.lastName || ''}
                </Typography>
              )}
            </Box>
          </Box>
        </Box>

        {!loadingStudents && students.length === 0 ? (
          <EmptyState title="No Department Students" message="No students were found for this department." />
        ) : (
          <ApplicationsList
            applications={scopedApplications}
            isLoading={loadingStudents || loadingDetails || loadingDrives}
            mode="parent"
            roundResultsFetcher={(driveId) => getHODStudentRoundResults(selectedStudentId, driveId)}
          />
        )}
      </Box>
    </Box>
  );
}
