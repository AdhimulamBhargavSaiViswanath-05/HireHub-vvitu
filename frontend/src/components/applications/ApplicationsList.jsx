import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Typography,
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
  Menu,
  ListItemIcon,
  ListItemText,
  InputAdornment
} from '@mui/material';
import { ExpandMore, ExpandLess, CheckCircle, RadioButtonUnchecked, EmojiEvents as EmojiEventsIcon, OpenInNew, Download, Close, PictureAsPdf, TableChart, Search as SearchIcon } from '@mui/icons-material';
import { useLocation, useNavigate } from 'react-router-dom';
import { alpha } from '@mui/material/styles';
import AdvancedApplicationsSortPopover from './AdvancedApplicationsSortPopover';
import FinalResultsDialog from '../drives/FinalResultsDialog';
import QueryChatDialog from '../drives/QueryChatDialog';
import { Loading } from '../common/Loading';
import EmptyState from '../common/EmptyState';
import { StatusBadge } from '../common/StatusBadge';
import { formatDate } from '../../utils/dateFormatter';
import { useDebounce } from '../../utils/hooks/useDebounce';
import { useUIPreferences } from '../../context/UIPreferencesContext';
import { applicationService } from '../../services/applicationService';
import { driveService } from '../../services/driveService';
import { documentService } from '../../services/documentService';
import { PAGE_CONTENT_MAX_WIDTH } from '../../theme/designSystem';
import { APP_CONFIG, BRANCHES } from '../../utils/constants';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import ExcelJS from 'exceljs';
import toast from 'react-hot-toast';

const FINAL_SELECTION_KEY = 'final-selection';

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
  const [sortBy, setSortBy] = useState('recent');
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [expandedId, setExpandedId] = useState('');
  const [selectedRoundByApp, setSelectedRoundByApp] = useState({});
  const [roundBranchFilterByApp, setRoundBranchFilterByApp] = useState({});
  const [roundSectionFilterByApp, setRoundSectionFilterByApp] = useState({});
  const [roundSortByApp, setRoundSortByApp] = useState({});
  const [roundCandidatePageByApp, setRoundCandidatePageByApp] = useState({});
  const [driveUpdatesByDrive, setDriveUpdatesByDrive] = useState({});
  const [loadingDriveUpdatesByDrive, setLoadingDriveUpdatesByDrive] = useState({});
  const [updateSearchByApp, setUpdateSearchByApp] = useState({});
  const [updateSortByApp, setUpdateSortByApp] = useState({});
  const [selectedUpdateByApp, setSelectedUpdateByApp] = useState({});
  const [finalResultsOpenByApp, setFinalResultsOpenByApp] = useState({});
  const [queryDriveByApp, setQueryDriveByApp] = useState({});
  const [finalBranchFilterByApp, setFinalBranchFilterByApp] = useState({});
  const [finalSectionFilterByApp, setFinalSectionFilterByApp] = useState({});
  const [finalSortByApp, setFinalSortByApp] = useState({});
  const [finalSearchByApp, setFinalSearchByApp] = useState({});
  const [finalExportAnchor, setFinalExportAnchor] = useState(null);
  const [finalExportAppId, setFinalExportAppId] = useState(null);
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

  const fetchDriveUpdates = useCallback(async (driveId) => {
    if (!driveId || driveUpdatesByDrive[driveId] || loadingDriveUpdatesByDrive[driveId]) return;

    try {
      setLoadingDriveUpdatesByDrive((previous) => ({ ...previous, [driveId]: true }));
      const updates = await driveService.getDriveUpdates(driveId);
      setDriveUpdatesByDrive((previous) => ({ ...previous, [driveId]: Array.isArray(updates) ? updates : [] }));
    } catch (error) {
      console.error(`Failed to fetch drive updates for ${driveId}:`, error);
      toast.error(error?.message || 'Failed to load drive updates');
    } finally {
      setLoadingDriveUpdatesByDrive((previous) => ({ ...previous, [driveId]: false }));
    }
  }, [driveUpdatesByDrive, loadingDriveUpdatesByDrive]);

  const fetchRoundData = useCallback(async (driveId, forceRefresh = false) => {
    if (!driveId) return;
    // Skip if already loaded or currently loading
    if (!forceRefresh && (roundsDataByDrive[driveId] || loadingRoundsByDrive[driveId])) return;

    try {
      setLoadingRoundsByDrive((prev) => ({ ...prev, [driveId]: true }));
      const data = await effectiveRoundFetcher(driveId);
      setRoundsDataByDrive((prev) => ({ ...prev, [driveId]: data }));
    } catch (error) {
      console.error(`Failed to fetch round data for drive ${driveId}:`, error);
    } finally {
      setLoadingRoundsByDrive((prev) => ({ ...prev, [driveId]: false }));
    }
  }, [effectiveRoundFetcher, loadingRoundsByDrive, roundsDataByDrive]);

  let filtered = applications || [];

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
  }, [fetchRoundData, paginatedData]);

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
      fetchDriveUpdates(target.driveId);
    }
    setAutoOpenHandled(true);
  }, [autoOpenHandled, fetchDriveUpdates, fetchRoundData, sorted, location.search, itemsPerPage]);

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

  if (sorted.length === 0) {
    return <EmptyState title="No Applications Found" />;
  }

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

  const normalizeSelectionProcessRounds = (selectionProcess) => {
    if (!selectionProcess) return [];
    if (Array.isArray(selectionProcess)) {
      return selectionProcess
        .map((item, index) => {
          if (typeof item === 'string') return item.trim();
          if (item && typeof item === 'object') {
            return String(item.round || item.name || item.title || item.roundName || `Round ${index + 1}`).trim();
          }
          return '';
        })
        .filter(Boolean);
    }
    if (typeof selectionProcess === 'string') {
      return selectionProcess
        .split(/\s*(?:→|->)\s*/)
        .map((s) => s.trim())
        .filter(Boolean);
    }
    return [];
  };

  // Prefer application.selectionProcess, then fetched rounds data; never invent fake rounds
  const getRoundsForDrive = (app) => {
    const fromApp = normalizeSelectionProcessRounds(
      app?.selectionProcess || app?.drive?.selectionProcess || app?.driveSelectionProcess
    );
    if (fromApp.length > 0) return fromApp;

    const roundData = roundsDataByDrive[app?.driveId];
    if (roundData?.rounds?.length) {
      return roundData.rounds.map((r) => r.roundName).filter(Boolean);
    }
    return [];
  };

  const getFinalSelectedRows = (app) => {
    const rounds = roundsDataByDrive[app.driveId]?.rounds || [];
    if (rounds.length === 0) return [];
    return (rounds[rounds.length - 1]?.candidates || []).filter(
      (row) => String(row.applicationStatus || row.status || '').trim().toLowerCase() === 'selected'
    );
  };

  // Get real round-wise candidates from backend data or return empty
  const getRoundRows = (app, roundIndex) => {
    if (roundIndex === FINAL_SELECTION_KEY) return getFinalSelectedRows(app);
    const roundData = roundsDataByDrive[app.driveId];
    if (roundData?.rounds?.[roundIndex]?.candidates) {
      return roundData.rounds[roundIndex].candidates;
    }
    return [];
  };

  const getRoundFilterOptions = (app, roundIndex) => {
    const rows = getRoundRows(app, roundIndex);
    return {
      branches: [...new Set(rows.map((row) => row.branch).filter(Boolean))].sort(),
      sections: [...new Set(rows.map((row) => row.section).filter((section) => section && section !== 'N/A'))].sort(),
    };
  };

  const getProcessedRoundRows = (app, roundIndex) => {
    const branchFilter = roundBranchFilterByApp[app.id] || 'all';
    const sectionFilter = roundSectionFilterByApp[app.id] || 'all';
    const sortMode = roundSortByApp[app.id] || 'regAsc';

    let rows = [...getRoundRows(app, roundIndex)];
    if (branchFilter !== 'all') {
      rows = rows.filter((row) => String(row.branch || '') === branchFilter);
    }
    if (sectionFilter !== 'all') {
      rows = rows.filter((row) => String(row.section || '') === sectionFilter);
    }

    rows.sort((a, b) => {
      if (sortMode === 'nameAsc') return String(a.name || '').localeCompare(String(b.name || ''));
      if (sortMode === 'nameDesc') return String(b.name || '').localeCompare(String(a.name || ''));
      const aRegNo = String(a.regdNo || a.regNo || a.registrationNo || '');
      const bRegNo = String(b.regdNo || b.regNo || b.registrationNo || '');
      if (sortMode === 'regDesc') return bRegNo.localeCompare(aRegNo);
      return aRegNo.localeCompare(bRegNo);
    });

    return rows.map((row, idx) => ({ ...row, sNo: idx + 1 }));
  };

  const getRoundMeta = (app, roundIndex) => {
    return roundsDataByDrive[app.driveId]?.rounds?.[roundIndex] || {};
  };

  const getLatestPublishedRoundIndex = (app) => {
    const rounds = roundsDataByDrive[app?.driveId]?.rounds || [];
    let latestIndex = -1;

    rounds.slice(0, -1).forEach((round, index) => {
      const candidateCount = Math.max(
        Array.isArray(round?.candidates) ? round.candidates.length : 0,
        Number(round?.totalCandidates || 0)
      );
      if (candidateCount > 0) latestIndex = index;
    });

    return latestIndex;
  };

  const isFinalSelectionPublished = (app) => {
    const rounds = roundsDataByDrive[app.driveId]?.rounds || [];
    if (rounds.length === 0) return false;
    const finalRound = rounds[rounds.length - 1];
    if (getFinalSelectedRows(app).length > 0) return true;
    return (finalRound?.candidates || []).some((row) =>
      ['rejected', 'failed', 'withdrawn', 'not selected'].includes(
        String(row.status || '').trim().toLowerCase()
      )
    );
  };

  const getProcessedFinalRows = (app) => {
    const branchFilter = finalBranchFilterByApp[app.id] || 'all';
    const sectionFilter = finalSectionFilterByApp[app.id] || 'all';
    const sortMode = finalSortByApp[app.id] || 'regd';
    const search = String(finalSearchByApp[app.id] || '').trim().toLowerCase();

    let rows = [...getFinalSelectedRows(app)];

    if (branchFilter !== 'all') {
      rows = rows.filter((row) => String(row.branch || '') === branchFilter);
    }
    if (sectionFilter !== 'all') {
      rows = rows.filter((row) => String(row.section || '') === sectionFilter);
    }
    if (search) {
      rows = rows.filter((row) => {
        const hay = `${row.regdNo || ''} ${row.name || ''} ${row.branch || ''} ${row.section || ''}`.toLowerCase();
        return hay.includes(search);
      });
    }

    rows.sort((a, b) => {
      if (sortMode === 'name') return String(a.name || '').localeCompare(String(b.name || ''));
      if (sortMode === 'branch') return String(a.branch || '').localeCompare(String(b.branch || ''));
      if (sortMode === 'section') return String(a.section || '').localeCompare(String(b.section || ''));
      return String(a.regdNo || '').localeCompare(String(b.regdNo || ''));
    });

    return rows;
  };

  const getFinalFilterOptions = (app) => {
    const rows = getFinalSelectedRows(app);
    const branches = [...new Set(rows.map((r) => r.branch).filter(Boolean))].sort();
    const sections = [...new Set(rows.map((r) => r.section).filter((s) => s && s !== 'N/A'))].sort();
    return { branches, sections };
  };

  const downloadFinalResultsPdf = async (app) => {
    const rows = getProcessedFinalRows(app);
    const criteria = getCriteriaSummary(app);
    const doc = new jsPDF();
    let y = 14;

    doc.setFontSize(13);
    doc.text('Final Selected Students', 14, y);
    y += 7;
    doc.setFontSize(10);
    doc.text(`${APP_CONFIG.COLLEGE} (VVIT)`, 14, y);
    y += 6;
    doc.text(`Drive: ${app.company || '-'} — ${app.position || app.role || '-'}`, 14, y);
    y += 5;
    doc.text(
      `Package: ${app.package || app.ctc || 'N/A'}  |  Location: ${Array.isArray(app.location) ? app.location.join(', ') : (app.location || 'N/A')}`,
      14,
      y
    );
    y += 5;
    doc.text(`Eligibility: CGPA ≥ ${criteria.minCgpa}  |  Branches: ${criteria.branches}`, 14, y);
    y += 8;

    autoTable(doc, {
      startY: y,
      head: [['S.No', 'Regd No', 'Name', 'Branch', 'Section']],
      body: rows.map((row, idx) => [
        idx + 1,
        row.regdNo || '-',
        row.name || '-',
        row.branch || '-',
        row.section && row.section !== 'N/A' ? row.section : '-',
      ]),
      styles: { fontSize: 9 },
      headStyles: { fillColor: [41, 98, 255] },
    });

    doc.save(`${app.company || 'drive'}_final_selected.pdf`);
    toast.success('Final results PDF downloaded');
  };

  const downloadFinalResultsExcel = async (app) => {
    const rows = getProcessedFinalRows(app);
    const criteria = getCriteriaSummary(app);
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Final Selected');

    sheet.addRow(['Final Selected Students']);
    sheet.addRow([APP_CONFIG.COLLEGE, 'VVIT']);
    sheet.addRow([`Company: ${app.company || '-'}`]);
    sheet.addRow([`Role: ${app.position || app.role || '-'}`]);
    sheet.addRow([`Package: ${app.package || app.ctc || 'N/A'}`]);
    sheet.addRow([`Location: ${Array.isArray(app.location) ? app.location.join(', ') : (app.location || 'N/A')}`]);
    sheet.addRow([`Eligibility CGPA: ${criteria.minCgpa}`, `Branches: ${criteria.branches}`]);
    sheet.addRow([]);
    sheet.addRow(['S.No', 'Regd No', 'Name', 'Branch', 'Section']);
    rows.forEach((row, idx) => {
      sheet.addRow([
        idx + 1,
        row.regdNo || '-',
        row.name || '-',
        row.branch || '-',
        row.section && row.section !== 'N/A' ? row.section : '-',
      ]);
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${app.company || 'drive'}_final_selected.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Final results Excel downloaded');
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
    const minCgpa = criteria.minCGPA ?? criteria.minCgpa ?? criteria.cgpa ?? null;
    const hasMinCgpa = minCgpa !== null && minCgpa !== undefined && minCgpa !== '';

    const rawBranches = criteria.branches;
    let list = [];
    if (Array.isArray(rawBranches)) {
      list = rawBranches.map((branch) => String(branch || '').trim()).filter(Boolean);
    } else if (typeof rawBranches === 'string') {
      list = rawBranches.split(',').map((branch) => branch.trim()).filter(Boolean);
    }

    const seen = new Set();
    const deduped = list.filter((branch) => {
      const key = branch.toUpperCase();
      if (seen.has(key) || key === '__ALL__' || key === 'ALL') return false;
      seen.add(key);
      return true;
    });

    const branchesLabel =
      deduped.length > 0 ? deduped.join(', ') : Object.values(BRANCHES).join(', ');

    return {
      minCgpa: hasMinCgpa ? minCgpa : 'N/A',
      branches: branchesLabel,
      line: `CGPA ≥ ${hasMinCgpa ? minCgpa : 'N/A'} | ${branchesLabel}`,
    };
  };

  const cdcTableHeaderCellSx = {
    py: 0.65,
    px: 0.75,
    fontSize: '0.75rem',
    fontWeight: 700,
    bgcolor: theme.palette.mode === 'dark' ? '#1e293b' : '#e8f1fb',
    color: 'primary.dark',
    borderColor: 'divider',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis'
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
      <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap', alignItems: 'center' }}>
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
          const roundNames = getRoundsForDrive(app);
          const latestPublishedRoundIndex = getLatestPublishedRoundIndex(app);
          const finalSelectedRows = getFinalSelectedRows(app);
          const finalSelectionPublished = isFinalSelectionPublished(app);
          const defaultRound = finalSelectedRows.length > 0
            ? FINAL_SELECTION_KEY
            : latestPublishedRoundIndex >= 0 ? latestPublishedRoundIndex : 0;
          const selectedRound = selectedRoundByApp[app.id] ?? defaultRound;
          const isFinalSelection = selectedRound === FINAL_SELECTION_KEY;
          const progressValue = app.status || 'applied';
          const roundRows = getProcessedRoundRows(app, selectedRound);
          const roundCandidatePage = Math.min(
            roundCandidatePageByApp[app.id] || 1,
            Math.max(1, Math.ceil(roundRows.length / 5))
          );
          const paginatedRoundRows = roundRows.slice((roundCandidatePage - 1) * 5, roundCandidatePage * 5);
          const activeRoundIndex = isFinalSelection ? roundNames.length - 1 : selectedRound;
          const roundMeta = getRoundMeta(app, activeRoundIndex);
          const finalRoundMeta = getRoundMeta(app, roundNames.length - 1);
          const currentStudentRow = getRoundRows(app, selectedRound).find((row) => row.isCurrentStudent);
          const currentStudentRoundStatus = String(
            roundMeta?.currentStudent?.status
              || (isFinalSelection ? finalRoundMeta?.currentStudent?.status : '')
              || currentStudentRow?.status
              || ''
          ).trim().toLowerCase();
          const hasPublishedRoundCandidates = isFinalSelection
            ? finalSelectionPublished
            : getRoundRows(app, selectedRound).length > 0 || Number(roundMeta?.totalCandidates || 0) > 0;
          const isCurrentStudentListed = Boolean(
            (isFinalSelection ? finalRoundMeta?.currentStudent?.isListed : roundMeta?.currentStudent?.isListed)
              || currentStudentRow
          );
          const isCurrentStudentFinalSelected = finalSelectedRows.some((row) => row.isCurrentStudent)
            || String(finalRoundMeta?.currentStudent?.status || '').toLowerCase() === 'selected';
          const isCurrentStudentRejected = ['rejected', 'withdrawn', 'not selected', 'failed'].includes(currentStudentRoundStatus);
          const isLoadingRoundData = Boolean(loadingRoundsByDrive[app.driveId]);
          const currentStudentStatusLabel = isLoadingRoundData
            ? 'Loading...'
            : !hasPublishedRoundCandidates
              ? 'Upcoming / Pending'
              : isFinalSelection
                ? (isCurrentStudentFinalSelected ? 'Selected' : 'Not Selected')
                : isCurrentStudentListed && !isCurrentStudentRejected
                  ? 'Shortlisted'
                  : 'Not Selected';
          const currentStudentStatusColor = currentStudentStatusLabel === 'Selected' || currentStudentStatusLabel === 'Shortlisted'
            ? 'success'
            : currentStudentStatusLabel === 'Not Selected'
              ? 'error'
              : 'default';
          const currentStudentStatusPrefix = isFinalSelection
            ? 'Final Outcome'
            : isParentMode ? 'Student Status' : 'Your Status';
          const displayedCandidateTotal = isFinalSelection
            ? finalSelectedRows.length
            : roundsDataByDrive[app.driveId]?.rounds?.[selectedRound]?.totalCandidates ?? roundRows.length;

          const companyName = app.company || app.companyName || 'Unknown Company';
          const roleName = app.position || app.role || 'N/A';
          const criteriaSummary = getCriteriaSummary(app);
          const appliedDateDisplay = formatDate(app.appliedAt || app.appliedDate);
          const updatedDateDisplay = formatDate(app.driveUpdatedAt || app.updatedAt || app.appliedAt || app.appliedDate);
          const announcedDateDisplay = formatDate(app.drivePostedAt || app.createdAt || app.appliedAt || app.appliedDate);
          const metrics = getRoundBranchMetrics(app);
          const metricBranches = metrics.topBranches.length > 0 ? metrics.topBranches : ['Branch 1', 'Branch 2', 'Branch 3'];
          const metricGridColumns = `28% repeat(${metricBranches.length + 1}, minmax(0, 1fr))`;
          const updateSearch = updateSearchByApp[app.id] || '';
          const updateSort = updateSortByApp[app.id] || 'newest';
          const driveUpdates = driveUpdatesByDrive[app.driveId] || [];
          const createdDriveItem = app.driveInfo?.driveDate
            ? [{
              id: 'drive-created',
              title: 'Drive posted',
              content: app.driveInfo.jobDescription || '',
              createdAt: app.driveInfo.driveDate,
              type: 'created',
            }]
            : [];
          const timelineItems = [...createdDriveItem, ...driveUpdates.map((update, index) => ({
            ...update,
            id: String(update.id || update._id || `drive-update-${index}`),
            title: update.title || 'Update',
            content: update.content || update.description || '',
            createdAt: update.createdAt || update.timestamp || null,
            type: 'update',
          }))]
            .filter((update) => {
              const query = updateSearch.trim().toLowerCase();
              return !query
                || String(update.title || '').toLowerCase().includes(query)
                || String(update.content || '').toLowerCase().includes(query);
            })
            .sort((a, b) => {
              const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
              const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
              return updateSort === 'oldest' ? aTime - bTime : bTime - aTime;
            });
          const selectedUpdate = timelineItems.find((update) => update.id === selectedUpdateByApp[app.id]) || timelineItems[0] || null;
          const roundFilterOptions = getRoundFilterOptions(app, selectedRound);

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
                width: '100%',
                maxWidth: PAGE_CONTENT_MAX_WIDTH,
                mx: 'auto',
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
                  gridTemplateColumns: { xs: '1fr', lg: '1fr 1.1fr 1.35fr auto' },
                  gap: 0,
                  alignItems: 'stretch',
                  minHeight: { xs: 'auto', lg: 92 }
                }}
              >
                <Box
                  sx={{
                    px: 1.25,
                    py: 1.2,
                    borderRight: { lg: 1 },
                    borderColor: 'divider',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    alignItems: 'center',
                    textAlign: 'left',
                    gap: 0.55
                  }}
                >
                  <Box sx={{ width: 'fit-content', maxWidth: '100%', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', justifyContent: 'flex-start', textAlign: 'left', gap: 0.55 }}>
                    <Typography variant="body2" sx={{ width: 'fit-content', maxWidth: '100%', overflowWrap: 'anywhere', textAlign: 'left', fontWeight: 700, color: 'text.primary' }}>
                      Applied On: <Box component="span" sx={{ fontWeight: 500 }}>{appliedDateDisplay}</Box>
                    </Typography>
                    <Typography variant="body2" sx={{ width: 'fit-content', maxWidth: '100%', overflowWrap: 'anywhere', textAlign: 'left', fontWeight: 700, color: 'text.primary' }}>
                      Announced: <Box component="span" sx={{ fontWeight: 500 }}>{announcedDateDisplay}</Box>
                    </Typography>
                    <Typography variant="body2" sx={{ width: 'fit-content', maxWidth: '100%', overflowWrap: 'anywhere', textAlign: 'left', fontWeight: 700, color: 'text.primary' }}>
                      Updated: <Box component="span" sx={{ fontWeight: 500 }}>{updatedDateDisplay}</Box>
                    </Typography>
                  </Box>
                </Box>

                <Box
                  sx={{
                    px: 1.5,
                    py: 1.2,
                    borderRight: { lg: 1 },
                    borderColor: 'divider',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    alignItems: 'center',
                    textAlign: 'left',
                    gap: 0.55
                  }}
                >
                  <Box sx={{ width: 'fit-content', maxWidth: '100%', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', justifyContent: 'flex-start', textAlign: 'left', gap: 0.55 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-start', flexWrap: 'wrap', gap: 0.6, width: 'fit-content', maxWidth: '100%' }}>
                      <Typography variant="body2" sx={{ width: 'fit-content', maxWidth: '100%', overflowWrap: 'anywhere', textAlign: 'left', fontWeight: 700, color: 'text.primary' }}>
                        JobProvider: <Box component="span" sx={{ color: 'primary.main', fontWeight: 700 }}>{companyName}</Box>
                      </Typography>
                      {String(app.applyMode || '').toLowerCase() === 'external' && (
                        <Chip
                          size="small"
                          label="External"
                          sx={{
                            height: 20,
                            bgcolor: '#F5C542',
                            color: '#111111',
                            fontWeight: 700,
                            border: 'none',
                            '& .MuiChip-label': { px: 0.85, color: '#111111', fontWeight: 700 }
                          }}
                        />
                      )}
                      {app.externalTrackStatus && (
                        <Chip
                          size="small"
                          variant="outlined"
                          sx={{ height: 20 }}
                          color={app.externalTrackStatus === 'COMPANY_CONFIRMED' ? 'success' : 'default'}
                          label={
                            app.externalTrackStatus === 'LINK_CLICKED_PENDING'
                              ? 'Clicked — confirm'
                              : app.externalTrackStatus === 'SELF_REPORTED_APPLIED'
                                ? 'Self-reported'
                                : app.externalTrackStatus === 'PROOF_SUBMITTED'
                                  ? 'Proof submitted'
                                  : app.externalTrackStatus === 'COMPANY_CONFIRMED'
                                    ? 'Company confirmed'
                                    : app.externalTrackStatus === 'DISMISSED'
                                      ? 'Will not apply'
                                      : app.externalTrackStatus
                          }
                        />
                      )}
                      {app.externalTrackStatus === 'LINK_CLICKED_PENDING' && app.externalApplyUrl && (
                        <Button
                          size="small"
                          variant="text"
                          onClick={(e) => {
                            e.stopPropagation();
                            window.open(app.externalApplyUrl, '_blank', 'noopener,noreferrer');
                          }}
                        >
                          Open company link
                        </Button>
                      )}
                    </Box>
                    <Typography variant="body2" sx={{ width: 'fit-content', maxWidth: '100%', overflowWrap: 'anywhere', textAlign: 'left', fontWeight: 700, color: 'text.primary' }}>
                      Role: <Box component="span" sx={{ color: 'text.secondary', fontWeight: 600 }}>{roleName}</Box>
                    </Typography>
                    <Typography variant="body2" sx={{ width: 'fit-content', maxWidth: '100%', overflowWrap: 'anywhere', textAlign: 'left', fontWeight: 700, color: 'text.primary' }}>
                      Criteria: <Box component="span" sx={{ fontWeight: 500 }}>{criteriaSummary.line}</Box>
                    </Typography>
                  </Box>
                </Box>

                <Box
                  sx={{
                    px: 1.1,
                    py: 1,
                    borderRight: { lg: 1 },
                    borderColor: 'divider',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    alignItems: 'center',
                    minWidth: 0
                  }}
                >
                  <Box sx={{ width: '100%', maxWidth: '100%', mx: 'auto', overflow: 'visible', border: `1px solid ${alpha(theme.palette.divider, 0.6)}`, borderRadius: 1 }}>
                      <Box
                        sx={{
                          display: 'grid',
                          gridTemplateColumns: metricGridColumns,
                          minHeight: 28,
                          borderBottom: `1px solid ${alpha(theme.palette.divider, 0.5)}`
                        }}
                      >
                        <Box sx={{ ...cdcTableHeaderCellSx, minWidth: 0, py: 0.45, px: 0.35, fontSize: '0.68rem', textAlign: 'center', textTransform: 'uppercase' }}>
                          Metrics
                        </Box>
                        {metricBranches.map((branch) => (
                          <Box
                            key={branch}
                            sx={{
                              ...cdcTableHeaderCellSx,
                              minWidth: 0,
                              py: 0.45,
                              px: 0.35,
                              fontSize: '0.68rem',
                              textAlign: 'center',
                              textTransform: 'uppercase',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis'
                            }}
                          >
                            <Tooltip title={branch}>
                              <Box component="span" sx={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis' }}>{branch}</Box>
                            </Tooltip>
                          </Box>
                        ))}
                        <Box sx={{ ...cdcTableHeaderCellSx, minWidth: 0, py: 0.45, px: 0.35, fontSize: '0.68rem', textAlign: 'center', textTransform: 'uppercase' }}>
                          Total
                        </Box>
                      </Box>

                      {metrics.rows.length === 0 ? (
                        <Box sx={{ gridColumn: '1 / -1', py: 0.45, px: 0.35, width: '100%', fontSize: '0.68rem', color: 'text.secondary', textAlign: 'center' }}>
                          {loadingRoundsByDrive[app.driveId] ? 'Loading round metrics...' : 'Round metrics are not available for this drive yet.'}
                        </Box>
                      ) : (
                        metrics.rows.map((row, rowIndex) => (
                          <Box
                            key={`${app.id}-metric-${rowIndex}-${row.label}-${row.total}`}
                            sx={{
                              display: 'grid',
                              gridTemplateColumns: metricGridColumns,
                              minHeight: 28,
                              borderBottom: rowIndex === metrics.rows.length - 1 ? 'none' : `1px solid ${alpha(theme.palette.divider, 0.35)}`
                            }}
                          >
                            <Box sx={{ minWidth: 0, px: 0.35, py: 0.45, fontSize: '0.68rem', fontWeight: 600, textAlign: 'center', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              <Tooltip title={row.label}>
                                <Box component="span" sx={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis' }}>{row.label}</Box>
                              </Tooltip>
                            </Box>
                            {metricBranches.map((branch, branchIndex) => (
                              <Box
                                key={`${app.id}-metric-${rowIndex}-branch-${branchIndex}-${branch}`}
                                sx={{
                                  minWidth: 0,
                                  px: 0.35,
                                  py: 0.45,
                                  fontSize: '0.68rem',
                                  textAlign: 'center',
                                  whiteSpace: 'nowrap'
                                }}
                              >
                                {row.data[branch] || 0}
                              </Box>
                            ))}
                            <Box sx={{ minWidth: 0, px: 0.35, py: 0.45, fontSize: '0.68rem', fontWeight: 700, textAlign: 'center', whiteSpace: 'nowrap' }}>
                              {row.total}
                            </Box>
                          </Box>
                        ))
                      )}
                  </Box>
                </Box>

                <Box
                  sx={{
                    px: 1,
                    py: 1.2,
                    width: '100%',
                    minWidth: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 0.7,
                    flexWrap: 'wrap'
                  }}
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
                        setRoundCandidatePageByApp((prev) => ({ ...prev, [app.id]: 1 }));
                        setSelectedRoundByApp((prev) => {
                          if (!(app.id in prev)) return prev;
                          const next = { ...prev };
                          delete next[app.id];
                          return next;
                        });
                        fetchRoundData(app.driveId, true);
                        fetchDriveUpdates(app.driveId);
                      }
                      setExpandedId((prev) => (prev === app.id ? '' : app.id));
                    }}
                    endIcon={isExpanded ? <ExpandLess sx={{ fontSize: '0.85rem' }} /> : <ExpandMore sx={{ fontSize: '0.85rem' }} />}
                    sx={{ minWidth: 106, px: 1.5, fontWeight: 600, textTransform: 'none', borderRadius: 1 }}
                  >
                    {isExpanded ? 'Collapse' : 'Details'}
                  </Button>
                </Box>
              </Box>

              <Collapse in={isExpanded} timeout={animationsEnabled ? 260 : 0} unmountOnExit>
                <Divider />
                <Box sx={{ p: 1.5, display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr', lg: '1.25fr 0.85fr 0.9fr' }, gap: 1.5, alignItems: 'stretch' }}>
                  <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2, minHeight: { xs: 440, lg: 440 }, display: 'flex', flexDirection: 'column', minWidth: 0, overflow: 'hidden' }}>
                    <Box sx={{ pb: 1.2, borderBottom: 1, borderColor: 'divider', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
                      <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Application Process</Typography>
                      <Stack direction="row" spacing={0.75} useFlexGap flexWrap="wrap" alignItems="center">
                        <StatusBadge status={progressValue} />
                        <Chip size="small" label={`Applied: ${formatDate(app.appliedAt || app.appliedDate)}`} />
                      </Stack>
                    </Box>
                    <Box
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 0.75,
                        overflowX: 'auto',
                        overflowY: 'hidden',
                        py: 0.75,
                        minHeight: 40,
                        flexShrink: 0,
                        '&::-webkit-scrollbar': { height: 4 },
                      }}
                    >
                      {loadingRoundsByDrive[app.driveId] ? (
                        <CircularProgress size={22} />
                      ) : roundNames.length === 0 ? (
                        <Typography variant="caption" color="text.secondary">Rounds not available</Typography>
                      ) : (
                        <>
                          {roundNames.map((round, index) => {
                            const roundMeta = getRoundMeta(app, index);
                            const listed = Boolean(roundMeta?.currentStudent?.isListed);
                            const isLatestUpdate = index === latestPublishedRoundIndex;
                            return (
                              <Chip
                                key={`${app.id}-${round}`}
                                clickable
                                size="small"
                                color={selectedRound === index ? 'primary' : 'default'}
                                variant={selectedRound === index ? 'filled' : 'outlined'}
                                icon={
                                  <Tooltip title={listed ? 'Listed in this round' : 'Not listed in this round'}>
                                    <span>{listed ? <CheckCircle color="success" sx={{ fontSize: 17 }} /> : <RadioButtonUnchecked sx={{ fontSize: 17 }} />}</span>
                                  </Tooltip>
                                }
                                label={
                                  <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.6 }}>
                                    <span>{`Step ${index + 1}: ${round.replace(' Results', '')}`}</span>
                                    {isLatestUpdate && (
                                      <Tooltip title="Latest Update">
                                        <Box
                                          component="span"
                                          aria-label="Latest Update"
                                          sx={{
                                            width: 7,
                                            height: 7,
                                            borderRadius: '50%',
                                            bgcolor: 'success.main',
                                            flexShrink: 0,
                                          }}
                                        />
                                      </Tooltip>
                                    )}
                                  </Box>
                                }
                                onClick={() => {
                                  setSelectedRoundByApp((prev) => ({ ...prev, [app.id]: index }));
                                  setRoundCandidatePageByApp((prev) => ({ ...prev, [app.id]: 1 }));
                                }}
                                sx={{ height: 32, flexShrink: 0, '& .MuiChip-label': { px: 1 } }}
                              />
                            );
                          })}
                          <Tooltip title={finalSelectionPublished ? 'Published final selection list' : 'Final selection list not published yet'}>
                            <Chip
                              clickable
                              size="small"
                              color={finalSelectionPublished ? 'success' : isFinalSelection ? 'primary' : 'default'}
                              variant={isFinalSelection ? 'filled' : 'outlined'}
                              icon={<EmojiEventsIcon sx={{ fontSize: 17, color: finalSelectionPublished ? 'success.main' : undefined }} />}
                              label="Final Selection"
                              onClick={() => {
                                setSelectedRoundByApp((prev) => ({ ...prev, [app.id]: FINAL_SELECTION_KEY }));
                                setRoundCandidatePageByApp((prev) => ({ ...prev, [app.id]: 1 }));
                              }}
                              sx={(currentTheme) => ({
                                height: 32,
                                flexShrink: 0,
                                '& .MuiChip-label': { px: 1 },
                                ...(finalSelectionPublished && {
                                  borderColor: 'success.main',
                                  bgcolor: isFinalSelection
                                    ? alpha(currentTheme.palette.success.main, 0.14)
                                    : alpha(currentTheme.palette.success.main, 0.06),
                                }),
                              })}
                            />
                          </Tooltip>
                        </>
                      )}
                    </Box>
                    <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.2, pb: 0.5 }}>
                      Check = listed in round; dot = Latest Update.
                    </Typography>
                    <Divider sx={{ my: 1.2 }} />
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap', mb: 1 }}>
                      <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                        {isFinalSelection ? 'Final Selection' : `${roundNames[selectedRound] || `Step ${selectedRound + 1}`} Candidates`}
                      </Typography>
                      <Chip
                        size="small"
                        label={`${currentStudentStatusPrefix}: ${currentStudentStatusLabel}`}
                        color={currentStudentStatusColor}
                        variant={currentStudentStatusLabel === 'Upcoming / Pending' || currentStudentStatusLabel === 'Loading...' ? 'outlined' : 'filled'}
                      />
                    </Box>
                    <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 0.75, mb: 1 }}>
                      <FormControl size="small" fullWidth sx={{ minWidth: 0 }}>
                        <InputLabel>Branch</InputLabel>
                        <Select
                          label="Branch"
                          value={roundBranchFilterByApp[app.id] || 'all'}
                          onChange={(event) => {
                            setRoundBranchFilterByApp((prev) => ({ ...prev, [app.id]: event.target.value }));
                            setRoundCandidatePageByApp((prev) => ({ ...prev, [app.id]: 1 }));
                          }}
                          sx={{ fontSize: 12 }}
                        >
                          <MenuItem value="all">All</MenuItem>
                          {roundFilterOptions.branches.map((branch) => <MenuItem key={branch} value={branch}>{branch}</MenuItem>)}
                        </Select>
                      </FormControl>
                      <FormControl size="small" fullWidth sx={{ minWidth: 0 }}>
                        <InputLabel>Section</InputLabel>
                        <Select
                          label="Section"
                          value={roundSectionFilterByApp[app.id] || 'all'}
                          onChange={(event) => {
                            setRoundSectionFilterByApp((prev) => ({ ...prev, [app.id]: event.target.value }));
                            setRoundCandidatePageByApp((prev) => ({ ...prev, [app.id]: 1 }));
                          }}
                          sx={{ fontSize: 12 }}
                        >
                          <MenuItem value="all">All</MenuItem>
                          {roundFilterOptions.sections.map((section) => <MenuItem key={section} value={section}>{section}</MenuItem>)}
                        </Select>
                      </FormControl>
                      <FormControl size="small" fullWidth sx={{ minWidth: 0 }}>
                        <InputLabel>Sort By</InputLabel>
                        <Select
                          label="Sort By"
                          value={roundSortByApp[app.id] || 'regAsc'}
                          onChange={(event) => {
                            setRoundSortByApp((prev) => ({ ...prev, [app.id]: event.target.value }));
                            setRoundCandidatePageByApp((prev) => ({ ...prev, [app.id]: 1 }));
                          }}
                          sx={{ fontSize: 12 }}
                        >
                          <MenuItem value="nameAsc">Name (A–Z)</MenuItem>
                          <MenuItem value="nameDesc">Name (Z–A)</MenuItem>
                          <MenuItem value="regAsc">Reg No (Asc)</MenuItem>
                          <MenuItem value="regDesc">Reg No (Desc)</MenuItem>
                        </Select>
                      </FormControl>
                    </Box>
                    <TableContainer sx={{ flex: 1, minHeight: 320, width: '100%', overflow: 'visible', border: `1px solid ${alpha(theme.palette.divider, 0.6)}`, borderRadius: 1 }}>
                      <Table size="small" sx={{ width: '100%', tableLayout: 'fixed' }}>
                        <TableHead>
                          <TableRow>
                            <TableCell sx={{ ...cdcTableHeaderCellSx, width: '6%' }}>No.</TableCell>
                            <TableCell sx={{ ...cdcTableHeaderCellSx, width: '19%' }}><Tooltip title="Registration No"><Box component="span">Registration No</Box></Tooltip></TableCell>
                            <TableCell sx={{ ...cdcTableHeaderCellSx, width: '35%' }}>Name</TableCell>
                            <TableCell sx={{ ...cdcTableHeaderCellSx, width: '12%' }}>Branch</TableCell>
                            <TableCell sx={{ ...cdcTableHeaderCellSx, width: '10%' }}>Section</TableCell>
                            <TableCell sx={{ ...cdcTableHeaderCellSx, width: '18%' }}><Tooltip title="Round Result"><Box component="span">Round Result</Box></Tooltip></TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {loadingRoundsByDrive[app.driveId] ? (
                            <TableRow><TableCell colSpan={6} align="center" sx={{ py: 0.65, px: 0.75, fontSize: '0.75rem' }}><CircularProgress size={28} /></TableCell></TableRow>
                          ) : roundRows.length === 0 ? (
                            <TableRow>
                              <TableCell colSpan={6} align="center" sx={{ py: 0.65, px: 0.75, fontSize: '0.75rem', color: 'text.secondary' }}>
                                {isFinalSelection && !finalSelectionPublished
                                  ? 'Final selection list will be published after the final round is completed.'
                                  : isFinalSelection
                                    ? 'No students were selected in the final selection list.'
                                    : 'No candidates available for this step'}
                              </TableCell>
                            </TableRow>
                          ) : paginatedRoundRows.map((row) => (
                            <TableRow
                              key={`${app.id}-${selectedRound}-${row.sNo}`}
                              hover
                              sx={row.isCurrentStudent ? {
                                bgcolor: alpha(theme.palette.success.main, 0.08),
                                '&:hover': { bgcolor: alpha(theme.palette.success.main, 0.14) },
                              } : undefined}
                            >
                              <TableCell sx={{ width: '6%', py: 0.65, px: 0.75, fontSize: '0.75rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{row.sNo}</TableCell>
                              <TableCell sx={{ width: '19%', py: 0.65, px: 0.75, fontSize: '0.75rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{row.regdNo || row.regNo || row.registrationNo || 'N/A'}</TableCell>
                              <TableCell sx={{ width: '35%', py: 0.65, px: 0.75, fontSize: '0.75rem', overflow: 'hidden' }}>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, minWidth: 0 }}>
                                  <Tooltip title={row.name || row.studentName || 'Unknown Student'}>
                                    <Box component="span" sx={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                      {row.name || row.studentName || 'Unknown Student'}
                                    </Box>
                                  </Tooltip>
                                  {row.isCurrentStudent && (
                                    <Chip size="small" color="success" variant="outlined" label={isParentMode ? 'Student' : 'You'} sx={{ height: 20, fontSize: 10 }} />
                                  )}
                                </Box>
                              </TableCell>
                              <TableCell sx={{ width: '12%', py: 0.65, px: 0.75, fontSize: '0.75rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{row.branch || row.department || 'N/A'}</TableCell>
                              <TableCell sx={{ width: '10%', py: 0.65, px: 0.75, fontSize: '0.75rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{row.section || '-'}</TableCell>
                              <TableCell sx={{ width: '18%', py: 0.65, px: 0.75, fontSize: '0.75rem', whiteSpace: 'nowrap', overflow: 'hidden' }}>
                                <Chip
                                  size="small"
                                  label={getRoundStatusLabel(row.status)}
                                  color={row.status === 'Selected' ? 'success' : row.status === 'Rejected' ? 'error' : row.status === 'Appeared' ? 'primary' : 'default'}
                                  variant={row.status === 'Not Applied' || row.status === 'Withdrawn' ? 'outlined' : 'filled'}
                                  sx={{ maxWidth: '100%', '& .MuiChip-label': { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }}
                                />
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </TableContainer>
                    {roundRows.length > 0 && (
                      <Pagination
                        count={Math.max(1, Math.ceil(roundRows.length / 5))}
                        page={Math.min(roundCandidatePage, Math.max(1, Math.ceil(roundRows.length / 5)))}
                        onChange={(_, nextPage) => setRoundCandidatePageByApp((prev) => ({ ...prev, [app.id]: nextPage }))}
                        size="small"
                        sx={{ alignSelf: 'center', mt: 1 }}
                      />
                    )}
                    <Typography variant="caption" color="text.secondary" sx={{ pt: 0.75 }}>
                      {displayedCandidateTotal} candidate{displayedCandidateTotal !== 1 ? 's' : ''}
                    </Typography>
                  </Paper>

                  <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2, minHeight: { xs: 440, lg: 440 }, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                    <Box sx={{ pb: 1.2, mb: 1.2, borderBottom: 1, borderColor: 'divider' }}>
                      <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Updates Timeline</Typography>
                    </Box>
                    <Stack spacing={1} sx={{ pb: 1.2 }}>
                      <TextField
                        size="small"
                        label="Search updates"
                        fullWidth
                        value={updateSearch}
                        onChange={(event) => setUpdateSearchByApp((prev) => ({ ...prev, [app.id]: event.target.value }))}
                        InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> }}
                      />
                      <FormControl size="small" fullWidth>
                        <InputLabel>Sort By</InputLabel>
                        <Select
                          label="Sort By"
                          value={updateSort}
                          onChange={(event) => setUpdateSortByApp((prev) => ({ ...prev, [app.id]: event.target.value }))}
                        >
                          <MenuItem value="newest">Newest First</MenuItem>
                          <MenuItem value="oldest">Oldest First</MenuItem>
                        </Select>
                      </FormControl>
                    </Stack>
                    <Stack spacing={0.8} sx={{ overflowY: 'auto', flex: 1, minHeight: 0 }}>
                      {loadingDriveUpdatesByDrive[app.driveId] ? (
                        <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}><CircularProgress size={28} /></Box>
                      ) : timelineItems.length === 0 ? (
                        <Typography variant="body2" color="text.secondary">No matching updates.</Typography>
                      ) : timelineItems.map((update) => {
                        const updateId = String(update.id || update._id || update.createdAt);
                        const isActive = selectedUpdate?.id === updateId;
                        return (
                          <Button
                            key={updateId}
                            variant={isActive ? 'contained' : 'outlined'}
                            color={isActive ? 'primary' : 'inherit'}
                            aria-pressed={isActive}
                            onClick={() => setSelectedUpdateByApp((prev) => ({ ...prev, [app.id]: updateId }))}
                            sx={(currentTheme) => ({
                              width: '100%',
                              minWidth: 0,
                              justifyContent: 'space-between',
                              gap: 1,
                              textTransform: 'none',
                              borderColor: currentTheme.palette.mode === 'dark' ? 'rgba(118,145,176,0.45)' : 'rgba(34,69,107,0.2)',
                              transition: 'border-color 160ms ease, background-color 160ms ease, transform 160ms ease',
                              '&:hover': { borderColor: 'primary.main', transform: 'translateY(-1px)' },
                            })}
                          >
                            <Typography variant="body2" sx={{ minWidth: 0, flex: 1, textAlign: 'left', fontWeight: 700, overflowWrap: 'anywhere' }}>
                              {formatDate(update.createdAt)}
                            </Typography>
                            <Chip size="small" label={update.type === 'created' ? 'Created' : 'Update'} color={isActive ? 'secondary' : 'default'} sx={{ flexShrink: 0 }} />
                          </Button>
                        );
                      })}
                    </Stack>
                  </Paper>

                  <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2, minHeight: { xs: 360, lg: 440 }, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                    <Box sx={{ pb: 1.2, mb: 1.2, borderBottom: 1, borderColor: 'divider' }}>
                      <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Drive Details & Actions</Typography>
                    </Box>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75, minHeight: 0, overflowY: 'auto' }}>
                      <Typography variant="subtitle1" sx={{ fontWeight: 700, overflowWrap: 'anywhere' }}>
                        {selectedUpdate?.title || `${companyName} — ${roleName}`}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {formatDate(selectedUpdate?.createdAt || app.driveInfo?.driveDate || app.drivePostedAt || app.appliedAt)}
                      </Typography>
                      <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', wordBreak: 'break-word', lineHeight: 1.55 }}>
                        {selectedUpdate?.content || app.driveInfo?.jobDescription || 'No drive description available.'}
                      </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75, mt: 1.2 }}>
                      <Chip size="small" variant="outlined" label={`Drive Type: ${String(app.driveInfo?.applyType || app.applyMode || 'Internal').toUpperCase()}`} />
                      <Chip size="small" variant="outlined" label={`Gender: ${app.eligibilityCriteria?.genderEligibility || 'All Genders'}`} />
                      <Chip
                        size="small"
                        variant="outlined"
                        label={`Eligibility: ${criteriaSummary.line}`}
                        sx={{ maxWidth: '100%', height: 'auto', '& .MuiChip-label': { whiteSpace: 'normal', display: 'block', py: 0.5 } }}
                      />
                    </Box>
                    <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, justifyContent: 'flex-end', gap: 1, mt: 'auto', pt: 1.5 }}>
                      <Button
                        size="small"
                        variant="outlined"
                        fullWidth={isMobile}
                        onClick={async () => {
                          await fetchRoundData(app.driveId, true);
                          setFinalResultsOpenByApp((prev) => ({ ...prev, [app.id]: true }));
                        }}
                      >
                        View Final Results
                      </Button>
                      {!isParentMode && (
                        <Button
                          size="small"
                          variant="outlined"
                          fullWidth={isMobile}
                          disabled={!app.driveId}
                          onClick={() => setQueryDriveByApp((prev) => ({
                            ...prev,
                            [app.id]: { id: app.driveId, company: companyName, role: roleName },
                          }))}
                        >
                          Ask a Query
                        </Button>
                      )}
                    </Box>
                  </Paper>
                </Box>

                <FinalResultsDialog
                  open={Boolean(finalResultsOpenByApp[app.id])}
                  onClose={() => {
                    setFinalResultsOpenByApp((prev) => ({ ...prev, [app.id]: false }));
                    setFinalExportAnchor(null);
                    setFinalExportAppId(null);
                  }}
                  drive={{
                    company: app.company,
                    role: app.position || app.role,
                    package: app.package || app.ctc,
                    location: app.location,
                    eligibilityCriteria: app.eligibilityCriteria,
                  }}
                  rows={getProcessedFinalRows(app).map((row) => ({
                    regdNo: row.regdNo,
                    name: row.name,
                    branch: row.branch,
                    section: row.section,
                  }))}
                  allowDownload={false}
                />

                <QueryChatDialog
                  open={Boolean(queryDriveByApp[app.id])}
                  onClose={() => setQueryDriveByApp((prev) => ({ ...prev, [app.id]: null }))}
                  drive={queryDriveByApp[app.id]}
                />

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
