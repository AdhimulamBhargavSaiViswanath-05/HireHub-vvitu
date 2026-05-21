import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Typography,
  Tabs,
  Tab,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  TextField,
  Paper,
  Stack,
  Chip,
  Button,
  Pagination,
  useMediaQuery,
  useTheme,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Divider,
  Collapse,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Tooltip,
  RadioGroup,
  FormControlLabel,
  Radio,
  Alert
} from '@mui/material';
import ExpandMore from '@mui/icons-material/ExpandMore';
import ExpandLess from '@mui/icons-material/ExpandLess';
import CheckCircle from '@mui/icons-material/CheckCircle';
import RadioButtonUnchecked from '@mui/icons-material/RadioButtonUnchecked';
import OpenInNew from '@mui/icons-material/OpenInNew';
import Download from '@mui/icons-material/Download';
import Close from '@mui/icons-material/Close';
import WarningAmber from '@mui/icons-material/WarningAmber';
import { useLocation, useNavigate } from 'react-router-dom';
import { alpha } from '@mui/material/styles';
import AdvancedApplicationsSortPopover from './AdvancedApplicationsSortPopover';
import { Loading } from '../common/Loading';
import EmptyState from '../common/EmptyState';
import { StatusBadge } from '../common/StatusBadge';
import { formatDate } from '../../utils/dateFormatter';
import { useDebounce } from '../../utils/hooks/useDebounce';
import { useUIPreferences } from '../../context/UIPreferencesContext';
import { applicationService } from '../../services/applicationService';
import { documentService } from '../../services/documentService';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import ExcelJS from 'exceljs';
import toast from 'react-hot-toast';

const ApplicationsList = ({
  applications = [],
  isLoading,
  mode = 'student',
  applicantLabel = 'You',
  roundResultsFetcher,
}) => {
  const navigate = useNavigate();
  const isParentMode = mode === 'parent';
  const location = useLocation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const { density, animationsEnabled } = useUIPreferences();
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('recent');
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [expandedId, setExpandedId] = useState('');
  const [selectedRoundByApp, setSelectedRoundByApp] = useState({});
  const [progressByApp, setProgressByApp] = useState({});
  const [roundStatusFilterByApp, setRoundStatusFilterByApp] = useState({});
  const [roundSortByApp, setRoundSortByApp] = useState({});
  const [finalResultsOpenByApp, setFinalResultsOpenByApp] = useState({});
  const [resumeBusyByApp, setResumeBusyByApp] = useState({});
  const [exportDialogByApp, setExportDialogByApp] = useState({});
  const [exportFormatByApp, setExportFormatByApp] = useState({});
  const [pendingScrollId, setPendingScrollId] = useState('');
  const appCardRefs = useRef({});
  
  // State for round-wise data
  const [roundsDataByDrive, setRoundsDataByDrive] = useState({});
  const [loadingRoundsByDrive, setLoadingRoundsByDrive] = useState({});
  const [autoOpenHandled, setAutoOpenHandled] = useState(false);
  
  const itemsPerPage = density === 'compact' ? 15 : density === 'comfortable' ? 8 : 10;

  // Debounce search query for better performance
  const debouncedSearchQuery = useDebounce(searchQuery, 300);

  // Fetch round-wise data when application is expanded
  const effectiveRoundFetcher = roundResultsFetcher || applicationService.getApplicationRoundResults;

  const fetchRoundData = async (driveId, forceRefresh = false) => {
    if (!driveId) {
      return;
    }

    // Skip if already loaded or currently loading
    if (!forceRefresh && (roundsDataByDrive[driveId] || loadingRoundsByDrive[driveId])) {
      return;
    }

    try {
      setLoadingRoundsByDrive((prev) => ({ ...prev, [driveId]: true }));
      const data = await effectiveRoundFetcher(driveId);
      setRoundsDataByDrive((prev) => ({ ...prev, [driveId]: data }));
    } catch (error) {
      console.error(`Failed to fetch round data for drive ${driveId}:`, error);
    } finally {
      setLoadingRoundsByDrive((prev) => ({ ...prev, [driveId]: false }));
    }
  };

  let filtered = applications || [];

  const normalizeAppStatus = (status) =>
    String(status || '')
      .trim()
      .toLowerCase()
      .replace(/[-\s]+/g, '_');

  const matchesStatusFilter = (status, filter) => {
    const normalizedStatus = normalizeAppStatus(status);
    const normalizedFilter = normalizeAppStatus(filter);

    if (normalizedFilter === 'all') return true;
    if (normalizedFilter === 'interview') {
      return normalizedStatus === 'interview' || normalizedStatus === 'interview_scheduled';
    }
    if (normalizedFilter === 'applied') {
      return normalizedStatus === 'applied' || normalizedStatus === 'pending' || normalizedStatus === 'in_review';
    }
    return normalizedStatus === normalizedFilter;
  };

  if (statusFilter !== 'all') {
    filtered = filtered.filter((app) => matchesStatusFilter(app.status, statusFilter));
  }

  if (debouncedSearchQuery) {
    const q = debouncedSearchQuery.toLowerCase();
    filtered = filtered.filter((app) =>
      String(app.company || '').toLowerCase().includes(q) ||
      String(app.position || '').toLowerCase().includes(q)
    );
  }

  // Date filter
  if (dateFilter !== 'all') {
    const now = new Date();
    const cutoffDays = dateFilter === 'lastWeek' ? 7 : dateFilter === 'lastMonth' ? 30 : 90;
    const cutoffDate = new Date(now.setDate(now.getDate() - cutoffDays));
    filtered = filtered.filter(app => new Date(app.appliedDate) >= cutoffDate);
  }

  const sorted = [...filtered].sort((a, b) => {
    if (sortBy === 'recent') return new Date(b.appliedAt || b.appliedDate) - new Date(a.appliedAt || a.appliedDate);
    if (sortBy === 'oldest') return new Date(a.appliedAt || a.appliedDate) - new Date(b.appliedAt || b.appliedDate);
    if (sortBy === 'company') return String(a.company || '').localeCompare(String(b.company || ''));
    if (sortBy === 'status') return String(a.status || '').localeCompare(String(b.status || ''));
    if (sortBy === 'ctcHigh') return (Number(b.package) || 0) - (Number(a.package) || 0);
    return 0;
  });

  // Pagination
  const totalPages = Math.ceil(sorted.length / itemsPerPage);
  const paginatedData = sorted.slice((page - 1) * itemsPerPage, page * itemsPerPage);

  useEffect(() => {
    paginatedData.forEach((app) => {
      if (app?.driveId) {
        fetchRoundData(app.driveId);
      }
    });
  }, [paginatedData]);

  useEffect(() => {
    if (autoOpenHandled || !Array.isArray(sorted) || sorted.length === 0) {
      return;
    }

    const params = new URLSearchParams(location.search);
    const openDrive = params.get('openDrive');
    const openApplication = params.get('openApplication');
    if (!openDrive && !openApplication) {
      return;
    }

    const target = sorted.find((app) => {
      if (openApplication && String(app.id) === String(openApplication)) return true;
      if (openDrive && String(app.driveId) === String(openDrive)) return true;
      return false;
    });

    if (!target) {
      setAutoOpenHandled(true);
      return;
    }

    const targetIndex = sorted.findIndex((app) => app.id === target.id);
    if (targetIndex >= 0) {
      const targetPage = Math.floor(targetIndex / itemsPerPage) + 1;
      setPage(targetPage);
    }

    setExpandedId(target.id);
    setPendingScrollId(target.id);
    if (target.driveId) {
      fetchRoundData(target.driveId);
    }
    setAutoOpenHandled(true);
  }, [autoOpenHandled, sorted, location.search, itemsPerPage]);

  useEffect(() => {
    if (!pendingScrollId) return;

    const targetOnCurrentPage = paginatedData.some((app) => String(app.id) === String(pendingScrollId));
    if (!targetOnCurrentPage) return;

    const timer = setTimeout(() => {
      const node = appCardRefs.current[pendingScrollId];
      if (node && typeof node.scrollIntoView === 'function') {
        node.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      setPendingScrollId('');
    }, 120);

    return () => clearTimeout(timer);
  }, [pendingScrollId, paginatedData, page]);

  if (isLoading) return <Loading />;

  const handleFilterChange = (setter) => (value) => {
    setter(value);
    setPage(1);
  };

  const counts = {
    all: applications.length,
    applied: applications.filter((a) => ['applied', 'pending', 'in_review'].includes(normalizeAppStatus(a.status))).length,
    shortlisted: applications.filter((a) => normalizeAppStatus(a.status) === 'shortlisted').length,
    interview: applications.filter((a) => ['interview', 'interview_scheduled'].includes(normalizeAppStatus(a.status))).length,
    selected: applications.filter((a) => normalizeAppStatus(a.status) === 'selected').length,
    rejected: applications.filter((a) => normalizeAppStatus(a.status) === 'rejected').length
  };

  const baseRounds = [
    'Online Test / Round 1',
    'Technical Round',
    'Interview',
    'Final Selection'
  ];

  if (sorted.length === 0) {
    return <EmptyState title="No Applications Found" />;
  }

  const getCompletedSteps = (status) => {
    const normalized = normalizeAppStatus(status);
    if (normalized === 'selected') return 4;
    if (normalized === 'interview' || normalized === 'interview_scheduled') return 3;
    if (normalized === 'shortlisted') return 2;
    return 1;
  };

  const getRoundStatusLabel = (status) => {
    const value = String(status || '').toLowerCase();
    if (value === 'appeared') return 'Participated';
    if (value === 'cleared') return 'Passed';
    if (value === 'rejected') return 'Not Selected';
    if (value === 'selected') return 'Selected';
    if (value === 'withdrawn') return 'Withdrawn';
    if (value === 'not applied') return 'Not Applied';
    return status || 'Unknown';
  };

  // Get real rounds from backend data or fall back to defaults
  const getRoundsForDrive = (driveId) => {
    const roundData = roundsDataByDrive[driveId];
    if (roundData?.rounds) {
      return roundData.rounds.map((r) => r.roundName);
    }
    return baseRounds;
  };

  // Get real round-wise candidates from backend data or return empty
  const getRoundRows = (app, roundIndex) => {
    const roundData = roundsDataByDrive[app.driveId];
    if (roundData?.rounds?.[roundIndex]?.candidates) {
      return roundData.rounds[roundIndex].candidates;
    }
    return [];
  };

  const getProcessedRoundRows = (app, roundIndex) => {
    const statusFilter = roundStatusFilterByApp[app.id] || 'all';
    const sortMode = roundSortByApp[app.id] || 'regd';

    let rows = [...getRoundRows(app, roundIndex)];
    if (statusFilter !== 'all') {
      rows = rows.filter((row) => String(row.status || '').toLowerCase() === statusFilter);
    }

    rows.sort((a, b) => {
      if (sortMode === 'name') return String(a.name || '').localeCompare(String(b.name || ''));
      if (sortMode === 'status') return String(a.status || '').localeCompare(String(b.status || ''));
      return String(a.regdNo || '').localeCompare(String(b.regdNo || ''));
    });

    return rows.map((row, idx) => ({ ...row, sNo: idx + 1 }));
  };

  const getRoundMeta = (app, roundIndex) => {
    return roundsDataByDrive[app.driveId]?.rounds?.[roundIndex] || {};
  };

  const getFinalSelectedRows = (app) => {
    const rounds = roundsDataByDrive[app.driveId]?.rounds || [];
    if (rounds.length === 0) return [];
    const finalRound = rounds[rounds.length - 1];
    const selected = (finalRound?.candidates || []).filter(
      (row) => String(row.status || '').toLowerCase() === 'selected'
    );
    return selected;
  };

  const getTopBranchesForMetrics = (rounds = []) => {
    const totals = {};
    rounds.forEach((round) => {
      (round.candidates || []).forEach((candidate) => {
        const branch = String(candidate.branch || 'Other').trim() || 'Other';
        totals[branch] = (totals[branch] || 0) + 1;
      });
    });

    return Object.entries(totals)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([branch]) => branch);
  };

  const getRoundBranchMetrics = (app) => {
    const rounds = roundsDataByDrive[app.driveId]?.rounds || [];
    const topBranches = getTopBranchesForMetrics(rounds);

    const rows = rounds.map((round, index) => {
      const perBranch = {};
      topBranches.forEach((branch) => {
        perBranch[branch] = 0;
      });

      (round.candidates || []).forEach((candidate) => {
        const branch = String(candidate.branch || 'Other').trim() || 'Other';
        if (topBranches.includes(branch)) {
          perBranch[branch] = (perBranch[branch] || 0) + 1;
        }
      });

      return {
        label: String(round.roundName || `Round ${index + 1}`),
        data: perBranch,
        total: round.totalCandidates || (round.candidates || []).length
      };
    });

    return { topBranches, rows };
  };

  const getCriteriaSummary = (app) => {
    const criteria = app.eligibilityCriteria || {};
    const minCgpa = criteria.minCGPA ?? criteria.cgpa ?? 'N/A';
    const rawBranches = criteria.branches;
    const branches = Array.isArray(rawBranches)
      ? rawBranches
      : typeof rawBranches === 'string'
        ? rawBranches.split(',').map((item) => item.trim()).filter(Boolean)
        : [];

    return {
      minCgpa,
      branches: branches.length > 0 ? branches.join(', ') : 'All Branches'
    };
  };

  const cdcTableHeaderCellSx = {
    py: 0.55,
    px: 0.8,
    fontSize: 10,
    fontWeight: 700,
    bgcolor: alpha(theme.palette.primary.main, 0.12),
    color: 'primary.dark',
    borderColor: 'divider'
  };

  const handleExportForApp = async (app) => {
    const format = exportFormatByApp[app.id] || 'pdf';
    if (format === 'excel') {
      await downloadRoundReportExcel(app);
    } else {
      await downloadRoundReportPdf(app);
    }
    setExportDialogByApp((prev) => ({ ...prev, [app.id]: false }));
  };

  const downloadRoundReportPdf = async (app) => {
    await fetchRoundData(app.driveId);
    const rounds = roundsDataByDrive[app.driveId]?.rounds || [];
    const doc = new jsPDF();
    doc.setFontSize(14);
    doc.text(`${app.company} - ${app.position}`, 14, 16);
    doc.setFontSize(10);
    doc.text(`Student Application Round Report`, 14, 22);
    let y = 28;

    if (rounds.length === 0) {
      doc.text('No round data available', 14, y);
      doc.save(`${app.company}_round_report.pdf`);
      return;
    }

    rounds.forEach((round, idx) => {
      autoTable(doc, {
        startY: y,
        head: [[`Step ${idx + 1}: ${round.roundName}`, '', '', '']],
        body: [],
        theme: 'plain',
        styles: { fontStyle: 'bold', textColor: [33, 33, 33] }
      });

      autoTable(doc, {
        startY: doc.lastAutoTable.finalY + 2,
        head: [['S.No', 'Regd No', 'Name', 'Branch', 'Status']],
        body: (round.candidates || []).map((row, rowIdx) => [
          rowIdx + 1,
          row.regdNo || '-',
          row.name || '-',
          row.branch || '-',
          row.status || '-'
        ]),
        styles: { fontSize: 9 },
        headStyles: { fillColor: [41, 98, 255] }
      });

      y = doc.lastAutoTable.finalY + 8;
      if (y > 260 && idx < rounds.length - 1) {
        doc.addPage();
        y = 16;
      }
    });

    doc.save(`${app.company}_round_report.pdf`);
  };

  const downloadRoundReportExcel = async (app) => {
    await fetchRoundData(app.driveId);
    const rounds = roundsDataByDrive[app.driveId]?.rounds || [];
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Round Report');

    sheet.addRow([`${app.company} - ${app.position}`]);
    sheet.addRow(['Student Application Round Report']);
    sheet.addRow([]);

    if (rounds.length === 0) {
      sheet.addRow(['No round data available']);
    } else {
      rounds.forEach((round, idx) => {
        sheet.addRow([`Step ${idx + 1}: ${round.roundName}`]);
        sheet.addRow(['S.No', 'Regd No', 'Name', 'Branch', 'Status']);
        (round.candidates || []).forEach((row, rowIdx) => {
          sheet.addRow([rowIdx + 1, row.regdNo || '-', row.name || '-', row.branch || '-', row.status || '-']);
        });
        sheet.addRow([]);
      });
    }

    sheet.columns = [
      { width: 8 },
      { width: 18 },
      { width: 28 },
      { width: 14 },
      { width: 14 }
    ];

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${app.company}_round_report.xlsx`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const handleResumePreview = async (app) => {
    if (resumeBusyByApp[app.id]) return;

    try {
      setResumeBusyByApp((prev) => ({ ...prev, [app.id]: true }));

      const [driveDocs, myDocs] = await Promise.all([
        documentService.getDocumentsForDrive(app.driveId).catch(() => []),
        documentService.getMyDocuments().catch(() => [])
      ]);

      const isResumeType = (doc) => {
        const type = String(doc?.documentType || '').toLowerCase();
        return type.includes('resume') || type.includes('cv');
      };

      const sortByUploadedAtDesc = (a, b) => {
        const aTs = a?.uploadedAt ? new Date(a.uploadedAt).getTime() : 0;
        const bTs = b?.uploadedAt ? new Date(b.uploadedAt).getTime() : 0;
        return bTs - aTs;
      };

      const driveResume = (Array.isArray(driveDocs) ? driveDocs : []).filter(isResumeType).sort(sortByUploadedAtDesc)[0];
      const ownResume = (Array.isArray(myDocs) ? myDocs : []).filter(isResumeType).sort(sortByUploadedAtDesc)[0];
      const doc = driveResume || ownResume;

      if (!doc) {
        toast.error('No resume found for this application');
        return;
      }

      const downloadData = await documentService.downloadDocument(doc.id || doc._id);
      const previewUrl = downloadData?.downloadUrl || downloadData?.url || doc?.fileUrl || doc?.url;

      if (!previewUrl) {
        toast.error('Unable to open resume preview');
        return;
      }

      const newWindow = window.open(previewUrl, '_blank', 'noopener,noreferrer');
      if (!newWindow) {
        toast.error('Popup blocked. Please allow popups for resume preview.');
        return;
      }

      toast.success('Opened resume preview');
    } catch (error) {
      toast.error(error?.message || 'Failed to load resume');
    } finally {
      setResumeBusyByApp((prev) => ({ ...prev, [app.id]: false }));
    }
  };

  return (
    <Box>
      <Tabs value={statusFilter} onChange={(e, v) => handleFilterChange(setStatusFilter)(v)}>
        <Tab label={`All (${counts.all})`} value="all" />
        <Tab label={`Applied (${counts.applied})`} value="applied" />
        <Tab label={`Shortlisted (${counts.shortlisted})`} value="shortlisted" />
        <Tab label={`Interview (${counts.interview})`} value="interview" />
        <Tab label={`Selected (${counts.selected})`} value="selected" />
        <Tab label={`Rejected (${counts.rejected})`} value="rejected" />
      </Tabs>

      <Box sx={{ display: 'flex', gap: 2, my: 3, flexWrap: 'wrap', alignItems: 'center' }}>
        <TextField
          placeholder="Search company or position..."
          value={searchQuery}
          onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
          size="small"
          sx={{ flexGrow: 1, minWidth: 200 }}
        />

        <FormControl size="small" sx={{ minWidth: 150 }}>
          <InputLabel>Date Range</InputLabel>
          <Select value={dateFilter} onChange={(e) => handleFilterChange(setDateFilter)(e.target.value)} label="Date Range">
            <MenuItem value="all">All Time</MenuItem>
            <MenuItem value="lastWeek">Last 7 Days</MenuItem>
            <MenuItem value="lastMonth">Last 30 Days</MenuItem>
            <MenuItem value="last3Months">Last 3 Months</MenuItem>
          </Select>
        </FormControl>

        <AdvancedApplicationsSortPopover
          currentSort={sortBy}
          onSortChange={(sort) => { setSortBy(sort); setPage(1); }}
        />
      </Box>

      {/* Results count */}
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Showing {paginatedData.length} of {sorted.length} application{sorted.length !== 1 ? 's' : ''}
      </Typography>

      {/* Empty filtered results */}
      {sorted.length === 0 && !isLoading && (
        <EmptyState
          title="No Applications Found"
          message="Try adjusting your filters or search criteria"
          action={
            <Button 
              variant="outlined" 
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('all');
                setDateFilter('all');
                setPage(1);
              }}
            >
              Clear Filters
            </Button>
          }
        />
      )}

      <Stack spacing={density === 'compact' ? 1 : 2}>
        {paginatedData.map((app) => {
          const isExpanded = expandedId === app.id;
          const selectedRound = selectedRoundByApp[app.id] ?? 0;
          const progressValue = progressByApp[app.id] ?? app.status;
          const roundRows = getProcessedRoundRows(app, selectedRound);
          const completedSteps = getCompletedSteps(progressValue);

          const companyName = app.company || app.companyName || 'Unknown Company';
          const roleName = app.position || app.role || 'N/A';
          const criteriaSummary = getCriteriaSummary(app);
          const appliedDateDisplay = formatDate(app.appliedAt || app.appliedDate);
          const updatedDateDisplay = formatDate(app.driveUpdatedAt || app.updatedAt || app.appliedAt || app.appliedDate);
          const announcedDateDisplay = formatDate(app.drivePostedAt || app.createdAt || app.appliedAt || app.appliedDate);
          const metrics = getRoundBranchMetrics(app);

          return (
            <Paper
              key={app.id}
              id={`application-${app.id}`}
              ref={(node) => {
                if (node) {
                  appCardRefs.current[app.id] = node;
                }
              }}
              sx={{
                borderRadius: 2,
                border: `1px solid ${theme.palette.divider}`,
                overflow: 'hidden',
                transition: animationsEnabled ? 'all 240ms ease' : 'none',
                display: 'flex',
                flexDirection: 'column',
                height: '100%',
                position: 'relative'
              }}
            >
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: { xs: '1fr', lg: '0.95fr 1.3fr 2.05fr auto' },
                  gap: 0,
                  alignItems: 'stretch'
                }}
              >
                <Box
                  sx={(themeRef) => ({
                    px: 1.1,
                    py: 1.2,
                    borderRight: { lg: 1 },
                    borderColor: 'divider',
                    bgcolor: themeRef.palette.mode === 'dark' ? 'rgba(36, 43, 56, 0.45)' : 'rgba(248, 251, 255, 0.85)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    gap: 0.55
                  })}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8 }}>
                    <Typography variant="caption" sx={{ fontWeight: 700, fontSize: '0.7rem', color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '0.5px', minWidth: 84 }}>
                      Applied On:
                    </Typography>
                    <Typography variant="body2" sx={{ fontWeight: 600, fontSize: '0.9rem' }}>{appliedDateDisplay}</Typography>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8 }}>
                    <Typography variant="caption" sx={{ fontWeight: 700, fontSize: '0.7rem', color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '0.5px', minWidth: 84 }}>
                      Announced:
                    </Typography>
                    <Typography variant="body2" sx={{ fontWeight: 600, fontSize: '0.9rem' }}>{announcedDateDisplay}</Typography>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8 }}>
                    <Typography variant="caption" sx={{ fontWeight: 700, fontSize: '0.7rem', color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '0.5px', minWidth: 84 }}>
                      Updated:
                    </Typography>
                    <Typography variant="body2" sx={{ fontWeight: 600, fontSize: '0.9rem' }}>{updatedDateDisplay}</Typography>
                  </Box>
                </Box>

                <Box
                  sx={(themeRef) => ({
                    px: 1.5,
                    py: 1.2,
                    borderRight: { lg: 1 },
                    borderColor: 'divider',
                    bgcolor: themeRef.palette.mode === 'dark' ? 'rgba(25, 32, 44, 0.5)' : 'rgba(245, 250, 255, 0.6)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    gap: 0.55
                  })}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8 }}>
                    <Typography variant="caption" sx={{ fontWeight: 700, fontSize: '0.7rem', color: 'primary.main', textTransform: 'uppercase', letterSpacing: '0.5px', minWidth: 95 }}>
                      Job Provider:
                    </Typography>
                    <Typography variant="body2" sx={{ fontWeight: 700, fontSize: '0.95rem', color: 'primary.main' }}>{companyName}</Typography>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8 }}>
                    <Typography variant="caption" sx={{ fontWeight: 700, fontSize: '0.7rem', color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '0.5px', minWidth: 95 }}>
                      Job Role:
                    </Typography>
                    <Typography variant="body2" sx={{ fontWeight: 600, fontSize: '0.9rem' }}>{roleName}</Typography>
                  </Box>
                  {!isParentMode && (
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8 }}>
                      <Typography variant="caption" sx={{ fontWeight: 700, fontSize: '0.7rem', color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '0.5px', minWidth: 95 }}>
                        Applicant:
                      </Typography>
                      <Chip size="small" label={applicantLabel} color="primary" variant="outlined" sx={{ height: 22 }} />
                    </Box>
                  )}
                  <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 0.8 }}>
                    <Typography variant="caption" sx={{ fontWeight: 700, fontSize: '0.7rem', color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '0.5px', minWidth: 95 }}>
                      Criteria:
                    </Typography>
                    <Box>
                      <Typography variant="body2" sx={{ fontWeight: 500, fontSize: '0.85rem' }}>CGPA ≥ {criteriaSummary.minCgpa}</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 500, fontSize: '0.85rem' }}>{criteriaSummary.branches}</Typography>
                    </Box>
                  </Box>
                </Box>

                <Box
                  sx={(themeRef) => ({
                    px: 1,
                    py: 0.8,
                    borderRight: { lg: 1 },
                    borderColor: 'divider',
                    bgcolor: themeRef.palette.mode === 'dark' ? 'rgba(26, 35, 47, 0.5)' : 'rgba(240, 248, 255, 0.6)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    overflow: 'auto'
                  })}
                >
                  <TableContainer sx={{ maxHeight: 'none', overflowX: 'auto', border: `1px solid ${alpha(theme.palette.divider, 0.6)}`, borderRadius: 1 }}>
                    <Table size="small" sx={{ minWidth: 320, width: '100%', tableLayout: 'fixed', borderCollapse: 'collapse' }}>
                      <TableHead>
                        <TableRow>
                          <TableCell sx={{ ...cdcTableHeaderCellSx, width: 66, textTransform: 'uppercase' }}>
                            Metrics
                          </TableCell>
                          {(metrics.topBranches.length > 0 ? metrics.topBranches : ['Branch 1', 'Branch 2', 'Branch 3']).map((branch) => (
                            <TableCell key={branch} title={branch} align="center" sx={{ ...cdcTableHeaderCellSx, minWidth: 38, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {branch}
                            </TableCell>
                          ))}
                          <TableCell sx={{ ...cdcTableHeaderCellSx, width: 44, textTransform: 'uppercase', whiteSpace: 'nowrap' }}>
                            Total
                          </TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {metrics.rows.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={5} sx={{ py: 1.1, fontSize: '0.72rem', color: 'text.secondary' }}>
                              {loadingRoundsByDrive[app.driveId] ? 'Loading round metrics...' : 'Round metrics are not available for this drive yet.'}
                            </TableCell>
                          </TableRow>
                        ) : (
                          metrics.rows.map((row, rowIndex) => (
                            <TableRow key={`${app.id}-metric-${rowIndex}-${row.label}-${row.total}`} hover>
                              <TableCell title={row.label} sx={{ py: 0.45, px: 0.8, fontSize: 10, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {row.label}
                              </TableCell>
                              {(metrics.topBranches.length > 0 ? metrics.topBranches : ['Branch 1', 'Branch 2', 'Branch 3']).map((branch, branchIndex) => (
                                <TableCell key={`${app.id}-metric-${rowIndex}-branch-${branchIndex}-${branch}`} align="center" sx={{ py: 0.45, px: 0.8, fontSize: 10, whiteSpace: 'nowrap' }}>
                                  {row.data[branch] || 0}
                                </TableCell>
                              ))}
                              <TableCell align="center" sx={{ py: 0.45, px: 0.8, fontSize: 10, fontWeight: 700, whiteSpace: 'nowrap' }}>
                                {row.total}
                              </TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Box>

                <Box
                  sx={(themeRef) => ({
                    px: 1,
                    py: 1.2,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 0.7,
                    bgcolor: themeRef.palette.mode === 'dark' ? 'rgba(29, 34, 43, 0.5)' : 'rgba(255, 255, 255, 0.5)'
                  })}
                >
                  {!isParentMode && (
                    <>
                      <Tooltip title="Open this drive in Drives page">
                        <IconButton
                          size="small"
                          color="primary"
                          onClick={() => navigate(`/student/drives?openDrive=${app.driveId}`)}
                          sx={{ border: 1, borderColor: 'divider' }}
                        >
                          <OpenInNew fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Export this application report (PDF/Excel)">
                        <IconButton
                          size="small"
                          color="primary"
                          onClick={() => setExportDialogByApp((prev) => ({ ...prev, [app.id]: true }))}
                          sx={{
                            border: 1,
                            borderColor: 'divider',
                            bgcolor: theme.palette.mode === 'dark' ? 'rgba(41, 98, 255, 0.16)' : 'rgba(41, 98, 255, 0.08)',
                            '&:hover': {
                              bgcolor: theme.palette.mode === 'dark' ? 'rgba(41, 98, 255, 0.24)' : 'rgba(41, 98, 255, 0.14)'
                            }
                          }}
                        >
                          <Download fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </>
                  )}
                  <Button
                    variant="outlined"
                    size="small"
                    color="inherit"
                    onClick={() => {
                      if (!isExpanded) {
                        fetchRoundData(app.driveId, true);
                      }
                      setExpandedId((prev) => (prev === app.id ? '' : app.id));
                    }}
                    endIcon={isExpanded ? <ExpandLess sx={{ fontSize: '0.85rem' }} /> : <ExpandMore sx={{ fontSize: '0.85rem' }} />}
                    sx={{ minWidth: 0, px: 1.2, fontSize: '0.8rem', fontWeight: 600, textTransform: 'none', borderRadius: 1 }}
                  >
                    {isExpanded ? 'Collapse' : 'Details'}
                  </Button>
                </Box>
              </Box>

              <Collapse in={isExpanded} timeout={animationsEnabled ? 260 : 0} unmountOnExit>
                <Divider />
                <Box sx={{ p: 1.5, display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '0.95fr 1.45fr' }, gap: 1.5 }}>
                  <Paper variant="outlined" sx={{ borderRadius: 1.5, minHeight: 360 }}>
                    <Box sx={{ p: 1.2, borderBottom: 1, borderColor: 'divider', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Application Process</Typography>
                      <Chip size="small" label={`Applied: ${formatDate(app.appliedAt || app.appliedDate)}`} />
                    </Box>
                    <Typography variant="caption" color="text.secondary" sx={{ px: 1.2, pt: 1, display: 'block' }}>
                      Green tick means you have reached that step. Hollow circle means not reached yet.
                      Tick is based on your presence in that round list, not eligibility only.
                    </Typography>
                    <Stack spacing={0.6} sx={{ p: 1.2 }}>
                      {loadingRoundsByDrive[app.driveId] ? (
                        <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}>
                          <CircularProgress size={32} />
                        </Box>
                      ) : (
                        getRoundsForDrive(app.driveId).map((round, index) => {
                          const roundMeta = getRoundMeta(app, index);
                          const listed = Boolean(roundMeta?.currentStudent?.isListed);
                          const reachedByOverallStatus = Boolean(roundMeta?.currentStudent?.reachedByOverallStatus);
                        return (
                          <Button
                            key={`${app.id}-${round}`}
                            variant={selectedRound === index ? 'contained' : 'outlined'}
                            color={selectedRound === index ? 'primary' : 'inherit'}
                            onClick={() => setSelectedRoundByApp((prev) => ({ ...prev, [app.id]: index }))}
                            sx={{ justifyContent: 'space-between', textTransform: 'none', borderRadius: 1.5 }}
                          >
                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{`Step ${index + 1}: ${round.replace(' Results', '')}`}</span>
                            {listed ? (
                              <Tooltip title="You are listed in this round">
                                <CheckCircle color="success" sx={{ fontSize: 18 }} />
                              </Tooltip>
                            ) : reachedByOverallStatus ? (
                              <Tooltip title="Your overall status suggests this step, but this round list does not include you yet.">
                                <WarningAmber color="warning" sx={{ fontSize: 18 }} />
                              </Tooltip>
                            ) : (
                              <Tooltip title="You have not reached this step yet">
                                <RadioButtonUnchecked sx={{ fontSize: 18 }} />
                              </Tooltip>
                            )}
                          </Button>
                        );
                      })
                      )}
                    </Stack>
                    <Box sx={{ p: 1.2, borderTop: 1, borderColor: 'divider', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>Final Result</Typography>
                      <Button
                        size="small"
                        variant="outlined"
                        onClick={async () => {
                          await fetchRoundData(app.driveId, true);
                          setFinalResultsOpenByApp((prev) => ({ ...prev, [app.id]: true }));
                        }}
                      >
                        View Final Results
                      </Button>
                    </Box>
                  </Paper>

                  <Paper variant="outlined" sx={{ borderRadius: 1.5, minHeight: 360, display: 'flex', flexDirection: 'column' }}>
                    <Box sx={{ p: 1.2, borderBottom: 1, borderColor: 'divider', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
                      <Typography variant="subtitle2" sx={{ fontWeight: 700, mr: 1 }}>
                        {loadingRoundsByDrive[app.driveId] 
                          ? 'Loading round details...'
                          : `Step ${selectedRound + 1}: ${getRoundsForDrive(app.driveId)[selectedRound] || ''}`
                        }
                      </Typography>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                        <FormControl size="small" sx={{ minWidth: 140 }}>
                          <InputLabel>My Status</InputLabel>
                          <Select
                            label="My Status"
                            value={progressValue}
                            onChange={(event) => {
                              setProgressByApp((prev) => ({ ...prev, [app.id]: event.target.value }));
                            }}
                          >
                            <MenuItem value="applied">Applied</MenuItem>
                            <MenuItem value="shortlisted">Shortlisted</MenuItem>
                            <MenuItem value="interview">Interview</MenuItem>
                            <MenuItem value="selected">Selected</MenuItem>
                            <MenuItem value="rejected">Rejected</MenuItem>
                          </Select>
                        </FormControl>

                        <FormControl size="small" sx={{ minWidth: 130 }}>
                          <InputLabel>Round Result</InputLabel>
                          <Select
                            label="Round Result"
                            value={roundStatusFilterByApp[app.id] || 'all'}
                            onChange={(event) => {
                              setRoundStatusFilterByApp((prev) => ({ ...prev, [app.id]: event.target.value }));
                            }}
                          >
                            <MenuItem value="all">All</MenuItem>
                            <MenuItem value="selected">Selected</MenuItem>
                            <MenuItem value="rejected">Not Selected</MenuItem>
                            <MenuItem value="appeared">Participated</MenuItem>
                            <MenuItem value="cleared">Passed</MenuItem>
                          </Select>
                        </FormControl>

                        <FormControl size="small" sx={{ minWidth: 130 }}>
                          <InputLabel>Sort By</InputLabel>
                          <Select
                            label="Sort By"
                            value={roundSortByApp[app.id] || 'regd'}
                            onChange={(event) => {
                              setRoundSortByApp((prev) => ({ ...prev, [app.id]: event.target.value }));
                            }}
                          >
                            <MenuItem value="regd">Registration No</MenuItem>
                            <MenuItem value="name">Name</MenuItem>
                            <MenuItem value="status">Status</MenuItem>
                          </Select>
                        </FormControl>

                        <StatusBadge status={progressValue} />
                      </Box>
                    </Box>

                    {(() => {
                      const selectedMeta = getRoundMeta(app, selectedRound);
                      const hasMismatch = Boolean(selectedMeta?.currentStudent?.reachedByOverallStatus) && !Boolean(selectedMeta?.currentStudent?.isListed);
                      if (!hasMismatch) return null;

                      return (
                        <Alert severity="warning" sx={{ m: 1.2, mb: 0 }}>
                          Your overall application status indicates this step is reached, but the published candidate list for this round does not include your row yet.
                        </Alert>
                      );
                    })()}

                    <TableContainer sx={{ flex: 1, border: `1px solid ${alpha(theme.palette.divider, 0.6)}`, borderRadius: 1 }}>
                      <Table size="small" stickyHeader>
                        <TableHead>
                          <TableRow>
                            <TableCell sx={cdcTableHeaderCellSx}>No.</TableCell>
                            <TableCell sx={cdcTableHeaderCellSx}>Registration No</TableCell>
                            <TableCell sx={cdcTableHeaderCellSx}>Name</TableCell>
                            <TableCell sx={cdcTableHeaderCellSx}>Branch</TableCell>
                            <TableCell sx={cdcTableHeaderCellSx}>Round Result</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {loadingRoundsByDrive[app.driveId] ? (
                            <TableRow>
                              <TableCell colSpan={5} align="center" sx={{ py: 3 }}>
                                <CircularProgress size={32} />
                              </TableCell>
                            </TableRow>
                          ) : roundRows.length === 0 ? (
                            <TableRow>
                              <TableCell colSpan={5} align="center" sx={{ py: 3, color: 'text.secondary' }}>
                                No candidates available for this round
                              </TableCell>
                            </TableRow>
                          ) : (
                            roundRows.map((row) => (
                              <TableRow key={`${app.id}-${selectedRound}-${row.sNo}`} hover>
                                <TableCell sx={{ py: 0.45, px: 0.8, fontSize: 10 }}>{row.sNo}</TableCell>
                                <TableCell sx={{ py: 0.45, px: 0.8, fontSize: 10 }}>{row.regdNo}</TableCell>
                                <TableCell sx={{ py: 0.45, px: 0.8, fontSize: 10 }}>{row.name}</TableCell>
                                <TableCell sx={{ py: 0.45, px: 0.8, fontSize: 10 }}>{row.branch}</TableCell>
                                <TableCell>
                                  <Chip
                                    size="small"
                                    label={getRoundStatusLabel(row.status)}
                                    color={row.status === 'Selected' ? 'success' : row.status === 'Rejected' ? 'error' : row.status === 'Appeared' ? 'primary' : 'default'}
                                    variant={row.status === 'Not Applied' || row.status === 'Withdrawn' ? 'outlined' : 'filled'}
                                  />
                                </TableCell>
                              </TableRow>
                            ))
                          )}
                        </TableBody>
                      </Table>
                    </TableContainer>

                    <Box sx={{ p: 1, borderTop: 1, borderColor: 'divider', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Typography variant="caption" color="text.secondary">
                        {roundsDataByDrive[app.driveId]?.rounds?.[selectedRound]?.totalCandidates ?? 0} candidate{roundsDataByDrive[app.driveId]?.rounds?.[selectedRound]?.totalCandidates !== 1 ? 's' : ''} in this round
                      </Typography>
                      <Pagination size="small" count={Math.max(1, Math.ceil((roundRows.length || 1) / 5))} page={1} />
                    </Box>
                  </Paper>
                </Box>

                <Dialog
                  open={Boolean(finalResultsOpenByApp[app.id])}
                  onClose={() => setFinalResultsOpenByApp((prev) => ({ ...prev, [app.id]: false }))}
                  maxWidth="md"
                  fullWidth
                >
                  <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Typography variant="h6" sx={{ fontWeight: 700 }}>
                      Final Results - {app.company}
                    </Typography>
                    <IconButton onClick={() => setFinalResultsOpenByApp((prev) => ({ ...prev, [app.id]: false }))}>
                      <Close />
                    </IconButton>
                  </DialogTitle>
                  <DialogContent dividers>
                    {getFinalSelectedRows(app).length === 0 ? (
                      <Typography color="text.secondary">No final selected students yet for this drive.</Typography>
                    ) : (
                      <TableContainer sx={{ border: `1px solid ${alpha(theme.palette.divider, 0.6)}`, borderRadius: 1 }}>
                        <Table size="small">
                          <TableHead>
                            <TableRow>
                              <TableCell sx={cdcTableHeaderCellSx}>S.No</TableCell>
                              <TableCell sx={cdcTableHeaderCellSx}>Regd No</TableCell>
                              <TableCell sx={cdcTableHeaderCellSx}>Name</TableCell>
                              <TableCell sx={cdcTableHeaderCellSx}>Branch</TableCell>
                              <TableCell sx={cdcTableHeaderCellSx}>Status</TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {getFinalSelectedRows(app).map((row, index) => (
                              <TableRow key={`${app.id}-final-${row.regdNo || index}`} hover>
                                <TableCell sx={{ py: 0.45, px: 0.8, fontSize: 10 }}>{index + 1}</TableCell>
                                <TableCell sx={{ py: 0.45, px: 0.8, fontSize: 10 }}>{row.regdNo || '-'}</TableCell>
                                <TableCell sx={{ py: 0.45, px: 0.8, fontSize: 10 }}>{row.name || '-'}</TableCell>
                                <TableCell sx={{ py: 0.45, px: 0.8, fontSize: 10 }}>{row.branch || '-'}</TableCell>
                                <TableCell>
                                  <Chip label="Selected" color="success" size="small" />
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </TableContainer>
                    )}
                  </DialogContent>
                  <DialogActions>
                    <Button onClick={() => setFinalResultsOpenByApp((prev) => ({ ...prev, [app.id]: false }))}>Close</Button>
                  </DialogActions>
                </Dialog>

                <Dialog
                  open={Boolean(exportDialogByApp[app.id])}
                  onClose={() => setExportDialogByApp((prev) => ({ ...prev, [app.id]: false }))}
                  maxWidth="xs"
                  fullWidth
                >
                  <DialogTitle>Download Application Report</DialogTitle>
                  <DialogContent dividers>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                      Choose the format for {app.company} application report.
                    </Typography>
                    <RadioGroup
                      value={exportFormatByApp[app.id] || 'pdf'}
                      onChange={(event) => setExportFormatByApp((prev) => ({ ...prev, [app.id]: event.target.value }))}
                    >
                      <FormControlLabel value="pdf" control={<Radio />} label="PDF" />
                      <FormControlLabel value="excel" control={<Radio />} label="Excel" />
                    </RadioGroup>
                  </DialogContent>
                  <DialogActions>
                    <Button onClick={() => setExportDialogByApp((prev) => ({ ...prev, [app.id]: false }))}>Cancel</Button>
                    <Button variant="contained" startIcon={<Download />} onClick={() => handleExportForApp(app)}>
                      Download
                    </Button>
                  </DialogActions>
                </Dialog>
              </Collapse>
            </Paper>
          );
        })}
      </Stack>

      {/* Pagination */}
      {totalPages > 1 && (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
          <Pagination 
            count={totalPages}
            page={page}
            onChange={(e, value) => setPage(value)}
            color="primary"
            size={isMobile ? 'small' : 'medium'}
            showFirstButton
            showLastButton
          />
        </Box>
      )}
    </Box>
  );
};

export default ApplicationsList;
