import { useState, useEffect, useMemo } from 'react';
import {
  Box,
  Paper,
  Typography,
  Chip,
  IconButton,
  Button,
  TextField,
  InputAdornment,
  Stack,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Grid,
  useTheme,
  alpha,
  ToggleButtonGroup,
  ToggleButton,
  Card,
  CardContent,
  Collapse,
  CircularProgress,
  Alert,
  TableContainer,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Pagination,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Popover,
  Checkbox,
  FormControlLabel,
  Badge,
  Avatar
} from '@mui/material';
import {
  Visibility as VisibilityIcon,
  Edit as EditIcon,
  Close as CloseIcon,
  Search as SearchIcon,
  Add as AddIcon,
  Business as BusinessIcon,
  Info as InfoIcon,
  CalendarToday as CalendarTodayIcon,
  ViewList,
  TableChart,
  TrendingUp as TrendingUpIcon,
  TrendingDown as TrendingDownIcon,
  Schedule as ScheduleIcon,
  FiberNew as FiberNewIcon,
  History as HistoryIcon,
  PostAdd as PostAddIcon,
  FilterList as FilterListIcon,
  Clear as ClearIcon,
  KeyboardArrowDown as KeyboardArrowDownIcon,
  QuestionAnswer as QuestionAnswerIcon,
  FileUpload as FileUploadIcon,
  FileDownload as FileDownloadIcon
} from '@mui/icons-material';
import { useQuery } from '@tanstack/react-query';
import queryService from '../../services/queryService';
import CoordinatorQueryDialog from '../../components/drives/CoordinatorQueryDialog';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import {
  getAllNotifications,
  getNotificationApplicants,
  getNotificationStats,
  addNotificationUpdate,
  bulkUpdateApplicants,
  changeNotificationStatus,
  getExternalFunnel,
  importExternalCompanyList,
} from '../../services/jobNotificationService';
import {
  pageContainerStyle,
  pageBackgroundStyle,
  pageShellSx,
  heroSectionStyle,
  elevatedSurfaceStyle,
  interactiveLiftStyle,
  SPACING,
  BORDERS,
  TYPOGRAPHY_SCALE,
  PAGE_CONTENT_MAX_WIDTH
} from '../../theme/designSystem';
import { ACADEMIC_YEARS, BRANCHES } from '../../utils/constants';
import { formatDate, formatDeadline } from '../../utils/dateFormatter';
import EmptyState from '../../components/common/EmptyState';
import FinalResultsDialog from '../../components/drives/FinalResultsDialog';
import { fetchClient } from '../../services/apiClient';

const applicantColumnWidth = (percentage) => `calc(${percentage}% - ${percentage * 0.36}px)`;

const ViewJobNotifications = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const theme = useTheme();
  const [notifications, setNotifications] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [viewMode, setViewMode] = useState('list');
  const [sortBy, setSortBy] = useState('deadline');
  const [jobTypeFilter, setJobTypeFilter] = useState('All');
  const [sortAnchor, setSortAnchor] = useState(null);
  const [filterPanelOpen, setFilterPanelOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [expandedNotificationId, setExpandedNotificationId] = useState(null);
  const [expandedDetails, setExpandedDetails] = useState({});
  const [loadingExpandedId, setLoadingExpandedId] = useState(null);
  const [updateDialogOpen, setUpdateDialogOpen] = useState(false);
  const [finalResultsOpen, setFinalResultsOpen] = useState(false);
  const [finalResultsDrive, setFinalResultsDrive] = useState(null);
  const [finalResultsRows, setFinalResultsRows] = useState([]);
  const [finalResultsLoading, setFinalResultsLoading] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [updateTargetId, setUpdateTargetId] = useState(null);
  const [updateTitle, setUpdateTitle] = useState('');
  const [updateDescription, setUpdateDescription] = useState('');
  const [updateType, setUpdateType] = useState('announcement');
  const [statusActionLoadingId, setStatusActionLoadingId] = useState(null);
  const [externalFunnelById, setExternalFunnelById] = useState({});
  const [proofPreview, setProofPreview] = useState({ open: false, url: '', name: '', note: '', refId: '' });
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [importTargetId, setImportTargetId] = useState(null);
  const [importListType, setImportListType] = useState('applicants');
  const [importCsvText, setImportCsvText] = useState('rollNo,email,mobile,status,round\n');
  const [importLoading, setImportLoading] = useState(false);
  const itemsPerPage = 9;

  // Fetch queries to show pending counts
  const { data: allQueriesData = [] } = useQuery({
    queryKey: ['coordinator-queries'],
    queryFn: async () => {
      const res = await queryService.getCoordinatorQueries();
      return res.data || [];
    },
    refetchInterval: 10000 // Refresh every 10s for more responsiveness
  });

  const allQueries = useMemo(() => Array.isArray(allQueriesData) ? allQueriesData : [], [allQueriesData]);

  const getPendingCount = (driveId) => {
    if (!driveId || !allQueries || allQueries.length === 0) return 0;
    const driveIdStr = driveId.toString();
    
    return allQueries.filter(q => {
      // Check both drive_id string and drive_id.$oid if it's a mongo object
      const qDriveId = typeof q.drive_id === 'object' && q.drive_id?.$oid 
        ? q.drive_id.$oid.toString() 
        : q.drive_id?.toString();
        
      return qDriveId === driveIdStr && (q.status === 'pending' || q.status === 'unread');
    }).length;
  };

  const hasUnreadMessages = (driveId) => {
    if (!driveId || !allQueries || allQueries.length === 0) return false;
    const driveIdStr = driveId.toString();
    
    return allQueries.some(q => {
      const qDriveId = typeof q.drive_id === 'object' && q.drive_id?.$oid 
        ? q.drive_id.$oid.toString() 
        : q.drive_id?.toString();
        
      if (qDriveId !== driveIdStr) return false;
      
      const messages = Array.isArray(q.messages) ? q.messages : [];
      if (messages.length === 0) return false;
      
      const lastMsg = messages[messages.length - 1];
      // CDC unread = last message from student and status not read
      return lastMsg.sender_role === 'student' && q.status !== 'read';
    });
  };

  // Fetch notifications from API
  useEffect(() => {
    fetchNotifications();
  }, []);

  const normalizeStatus = (status) => {
    const statusMap = {
      'Pending': 'Pending Approval',
      'Approved': 'Active',
      'Completed': 'Closed',
      'Active': 'Active',
      'Pending Approval': 'Pending Approval',
      'Closed': 'Closed',
      'Draft': 'Draft',
      'Rejected': 'Rejected'
    };
    return statusMap[status] || status;
  };

  const getDriveStatusPresentation = (notification) => {
    const status = normalizeStatus(notification?.status);
    const reason = String(notification?.rejectionReason || '').trim();
    const needsResubmit = Boolean(notification?.needsResubmit) || Boolean(reason) || status === 'Rejected';

    // Director reject must never look like "Pending for Approval"
    if (status === 'Rejected' || (needsResubmit && status === 'Pending Approval')) {
      return {
        label: 'Rejected — Needs Resubmit',
        color: 'error',
        helper: reason || 'Director rejected this drive',
        emphasize: true,
      };
    }
    if (needsResubmit && status === 'Active') {
      const context = String(notification?.rejectionContext || '').toLowerCase();
      return {
        label: context === 'close' ? 'Active — Close Rejected' : 'Active — Needs Correction',
        color: 'error',
        helper: reason || 'Director rejected the last change',
        emphasize: true,
      };
    }
    if (status === 'Pending Approval') {
      return {
        label: 'Pending for Approval',
        color: 'warning',
        helper: notification?.pendingAction === 'update'
          ? 'Edit awaiting director approval'
          : notification?.pendingAction === 'close'
            ? 'Close request awaiting director approval'
            : 'Awaiting director approval',
        emphasize: false,
      };
    }
    if (status === 'Draft') {
      return { label: 'Draft', color: 'default', helper: 'Not submitted yet', emphasize: false };
    }
    if (status === 'Closed') {
      return { label: 'Closed', color: 'default', helper: '', emphasize: false };
    }
    return { label: status || 'Active', color: 'success', helper: '', emphasize: false };
  };

  const formatShortDate = (value) => {
    if (!value) return '-';
    const parsedDate = new Date(value);
    if (Number.isNaN(parsedDate.getTime())) return '-';
    return parsedDate.toLocaleDateString('en-GB');
  };

  const fetchNotifications = async () => {
    setIsLoading(true);
    setError(null);
    try {
      // CDC members need the full lifecycle view (Pending / Rejected / Draft / Active / Closed).
      // Students only see Active drives via the student drives API.
      const response = await getAllNotifications({ limit: 1000 });
      const notificationsList = response?.data?.notifications || [];
      const normalizedNotifications = Array.isArray(notificationsList)
        ? notificationsList.map(n => ({
            ...n,
            status: normalizeStatus(n.status)
          }))
        : [];
      setNotifications(normalizedNotifications);
    } catch (err) {
      setError(err.message || 'Failed to load notifications');
      toast.error(`Failed to load notifications: ${err.message}`);
      setNotifications([]);
    } finally {
      setIsLoading(false);
    }
  };

  const preloadNotificationStats = async (notificationList = []) => {
    const targets = notificationList
      .map((item) => ({
        id: String(item?.id || item?._id || ''),
        updates: Array.isArray(item?.updates) ? item.updates : []
      }))
      .filter((item) => {
        if (!item.id) return false;
        const cached = expandedDetails[item.id];
        return !cached?.applicantsLoaded;
      });

    if (!targets.length) return;

    const preloadResults = await Promise.allSettled(
      targets.map(async (target) => {
        const [statsRes, applicantsRes] = await Promise.allSettled([
          getNotificationStats(target.id),
          getNotificationApplicants(target.id)
        ]);

        const statsPayload = statsRes.status === 'fulfilled'
          ? (statsRes.value?.data || statsRes.value || {})
          : null;

        let applicants = [];
        let applicantsLoaded = false;
        if (applicantsRes.status === 'fulfilled') {
          const applicantsPayload = applicantsRes.value?.data || applicantsRes.value || {};
          applicants = Array.isArray(applicantsPayload?.applicants)
            ? applicantsPayload.applicants
            : Array.isArray(applicantsPayload)
              ? applicantsPayload
              : [];
          applicantsLoaded = true;
        }

        return {
          id: target.id,
          updates: target.updates,
          statsPayload,
          applicants,
          applicantsLoaded
        };
      })
    );

    setExpandedDetails((prev) => {
      const next = { ...prev };
      preloadResults.forEach((result) => {
        if (result.status !== 'fulfilled') return;
        const target = result.value;

        const existing = next[target.id] || { applicants: [], stats: {}, updates: [] };
        next[target.id] = {
          ...existing,
          applicants: target.applicantsLoaded ? target.applicants : existing.applicants,
          stats: Object.keys(existing.stats || {}).length > 0
            ? existing.stats
            : (target.statsPayload || {}),
          updates: existing.updates?.length > 0 ? existing.updates : target.updates,
          applicantsLoaded: existing.applicantsLoaded || target.applicantsLoaded
        };
      });
      return next;
    });
  };

  const handleViewDetails = (notification) => {
    handleToggleExpand(notification);
  };

  const handleEditDrive = (notification) => {
    const driveId = notification?.id || notification?._id;
    if (!driveId) {
      toast.error('Unable to open edit page for this drive');
      return;
    }
    const editBase = user?.role === 'cdc_director' ? '/director' : '/cdc';
    navigate(`${editBase}/edit-job-notification/${driveId}`, {
      state: { source: 'cdc-jobs', ts: Date.now() }
    });
  };

  const handleStatusFilterChange = (event, newValue) => {
    if (newValue) {
      setStatusFilter(newValue);
    }
  };

  // Sort Options
  const sortOptions = [
    { value: 'deadline', label: 'Deadline', sublabel: 'Early First', icon: <ScheduleIcon />, color: '#1976d2' },
    { value: 'deadlineLate', label: 'Deadline', sublabel: 'Late First', icon: <ScheduleIcon />, color: '#1976d2' },
    { value: 'recent', label: 'Newest', sublabel: 'First', icon: <FiberNewIcon />, color: '#ed6c02' },
    { value: 'oldest', label: 'Oldest', sublabel: 'First', icon: <HistoryIcon />, color: '#ed6c02' },
  ];

  // Sorting function
  const sortNotifications = (toSort) => {
    const sorted = [...toSort];
    switch(sortBy) {
      case 'deadline':
        return sorted.sort((a, b) => new Date(a.applicationDeadline) - new Date(b.applicationDeadline));
      case 'deadlineLate':
        return sorted.sort((a, b) => new Date(b.applicationDeadline) - new Date(a.applicationDeadline));
      case 'recent':
        return sorted.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      case 'oldest':
        return sorted.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
      default:
        return sorted;
    }
  };

  // Filter and sort notifications
  const filteredNotifications = useMemo(() => {
    let filtered = notifications.filter(notification => {
      const matchesSearch =
        !searchQuery ||
        notification.company?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        notification.jobRole?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        notification.location?.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesStatus = (() => {
        if (statusFilter === 'All') return true;
        if (statusFilter === 'Rejected') {
          return notification.status === 'Rejected' || Boolean(notification.rejectionReason);
        }
        if (statusFilter === 'Active') {
          // Keep Active filter clean: exclude drives currently flagged with a rejection reason
          return notification.status === 'Active' && !notification.rejectionReason;
        }
        if (statusFilter === 'Pending Approval') {
          return notification.status === 'Pending Approval' && !notification.rejectionReason;
        }
        return notification.status === statusFilter;
      })();
      const matchesJobType = jobTypeFilter === 'All' || notification.jobType === jobTypeFilter;

      return matchesSearch && matchesStatus && matchesJobType;
    });

    return sortNotifications(filtered);
  }, [notifications, searchQuery, statusFilter, sortBy, jobTypeFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredNotifications.length / itemsPerPage));
  const paginatedNotifications = useMemo(() => {
    const start = (page - 1) * itemsPerPage;
    return filteredNotifications.slice(start, start + itemsPerPage);
  }, [filteredNotifications, page]);

  useEffect(() => {
    if (paginatedNotifications.length > 0) {
      preloadNotificationStats(paginatedNotifications);
    }
  }, [paginatedNotifications]);

  useEffect(() => {
    setPage(1);
  }, [searchQuery, statusFilter, jobTypeFilter, sortBy]);

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  // Get unique job types for filtering
  const uniqueJobTypes = useMemo(() => {
    const types = [...new Set(notifications.map(n => n.jobType).filter(Boolean))];
    return ['All', ...types.sort()];
  }, [notifications]);

  // Count active filters
  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (searchQuery) count++;
    if (statusFilter !== 'All') count++;
    if (jobTypeFilter !== 'All') count++;
    if (sortBy !== 'deadline') count++;
    return count;
  }, [searchQuery, statusFilter, jobTypeFilter, sortBy]);

  const dashboardMetrics = useMemo(() => {
    const applicantsTotal = notifications.reduce((sum, notification) => {
      const value = Array.isArray(notification.applicants)
        ? notification.applicants.length
        : Number(notification.applicants || 0);
      return sum + (Number.isFinite(value) ? value : 0);
    }, 0);

    return {
      total: notifications.length,
      active: notifications.filter((notification) => notification.status === 'Active').length,
      pending: notifications.filter((notification) => notification.status === 'Pending Approval' && !notification.rejectionReason).length,
      closed: notifications.filter((notification) => notification.status === 'Closed').length,
      draft: notifications.filter((notification) => notification.status === 'Draft').length,
      rejected: notifications.filter((notification) => notification.status === 'Rejected' || Boolean(notification.rejectionReason)).length,
      applicants: applicantsTotal
    };
  }, [notifications]);

  const handleClearFilters = () => {
    setSearchQuery('');
    setStatusFilter('All');
    setJobTypeFilter('All');
    setSortBy('deadline');
  };

  const handleSortClick = (event) => {
    setSortAnchor(event.currentTarget);
  };

  const handleSortClose = () => {
    setSortAnchor(null);
  };

  const handleSortSelect = (value) => {
    setSortBy(value);
    handleSortClose();
  };

  const normalizeApplicantStatusForDisplay = (status) => {
    const displayMap = {
      applied: 'Applied',
      shortlisted: 'Shortlisted',
      interview: 'Interview',
      selected: 'Selected',
      rejected: 'Rejected',
      Applied: 'Applied',
      Shortlisted: 'Shortlisted',
      Interview: 'Interview',
      Selected: 'Selected',
      Rejected: 'Rejected'
    };

    return displayMap[status] || 'Applied';
  };

  const normalizeSelectionRounds = (selectionProcess) => {
    const defaults = ['Applied', 'Shortlisted', 'Interview', 'HR Interview', 'Selected'];
    if (Array.isArray(selectionProcess)) {
      const rounds = selectionProcess
        .map((round, index) => {
          if (typeof round === 'string') return round.trim();
          if (round && typeof round === 'object') return round.round || round.name || round.title || `Round ${index + 1}`;
          return '';
        })
        .filter(Boolean);
      return rounds.length > 0 ? rounds : defaults;
    }

    if (typeof selectionProcess === 'string') {
      const rounds = selectionProcess
        .split(/[,→>|]/)
        .map((round) => round.trim())
        .filter(Boolean);
      return rounds.length > 0 ? rounds : defaults;
    }

    return defaults;
  };

  const formatGenderEligibility = (genderEligibility) => {
    if (Array.isArray(genderEligibility)) {
      return genderEligibility.length > 0 ? genderEligibility.join(', ') : 'All Genders';
    }

    const normalized = String(genderEligibility || '').trim();
    if (!normalized || normalized.toLowerCase() === 'all') {
      return 'All Genders';
    }

    return normalized;
  };

  const formatDriveCategory = (value) => {
    const normalized = String(value || '').trim().toLowerCase();
    if (!normalized || normalized === 'all') return 'On-Campus';
    if (normalized === 'on-campus' || normalized === 'on campus') return 'On-Campus';
    if (normalized === 'off-campus' || normalized === 'off campus') return 'Off-Campus';
    return String(value).replace(/\s+/g, '-');
  };

  const loadExpandedDetails = async (notificationId, { force = false } = {}) => {
    const cacheKey = String(notificationId || '');
    if (!cacheKey) return;
    if (!force && expandedDetails[cacheKey]?.applicantsLoaded) return;

    setLoadingExpandedId(cacheKey);
    try {
      const notificationSource =
        notifications.find((item) => String(item.id) === cacheKey) || {};
      const isExternal = String(notificationSource.applyType || '').toUpperCase() === 'EXTERNAL';

      const [applicantsRes, statsRes, funnelRes] = await Promise.all([
        getNotificationApplicants(cacheKey),
        getNotificationStats(cacheKey).catch(() => null),
        isExternal ? getExternalFunnel(cacheKey).catch(() => null) : Promise.resolve(null),
      ]);

      const applicantsPayload = applicantsRes?.data || applicantsRes || {};
      const statsPayload = statsRes?.data || statsRes || {};

      const applicants = Array.isArray(applicantsPayload?.applicants)
        ? applicantsPayload.applicants
        : Array.isArray(applicantsPayload?.data?.applicants)
          ? applicantsPayload.data.applicants
          : Array.isArray(applicantsPayload)
            ? applicantsPayload
            : [];

      if (funnelRes?.data || funnelRes?.success) {
        setExternalFunnelById((prev) => ({
          ...prev,
          [cacheKey]: funnelRes.data || funnelRes,
        }));
      }

      setExpandedDetails((prev) => ({
        ...prev,
        [cacheKey]: {
          ...(prev[cacheKey] || {}),
          applicants,
          stats: statsPayload || prev[cacheKey]?.stats || {},
          updates: Array.isArray(notificationSource.updates)
            ? notificationSource.updates
            : (prev[cacheKey]?.updates || []),
          applicantsLoaded: true,
        },
      }));
    } catch (err) {
      toast.error(`Failed to load students: ${err.message || 'Unknown error'}`);
      // Allow retry on next expand
      setExpandedDetails((prev) => ({
        ...prev,
        [cacheKey]: {
          ...(prev[cacheKey] || {}),
          applicants: prev[cacheKey]?.applicants || [],
          applicantsLoaded: false,
        },
      }));
    } finally {
      setLoadingExpandedId(null);
    }
  };

  const parseImportCsv = (text) => {
    const lines = String(text || '')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) return [];
    const headers = lines[0].split(',').map((h) => h.trim());
    return lines.slice(1).map((line) => {
      const cols = line.split(',').map((c) => c.trim());
      const row = {};
      headers.forEach((h, idx) => {
        row[h] = cols[idx] || '';
      });
      return row;
    });
  };

  const getDriveById = (notificationId) =>
    notifications.find((item) => String(item.id) === String(notificationId)) || {};

  const isExternalDrive = (notification) =>
    String(notification?.applyType || '').toUpperCase() === 'EXTERNAL';

  const downloadTextFile = (filename, content) => {
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const handleExportApplicantsCsv = (notification) => {
    const details = expandedDetails[notification.id] || {};
    const applicants = Array.isArray(details.applicants) ? details.applicants : [];
    const header = ['rollNo', 'email', 'name', 'branch', 'section', 'status', 'round'];
    const lines = [header.join(',')];
    applicants.forEach((app) => {
      const row = [
        app.rollNo || app.rollno || '',
        app.email || '',
        app.studentName || app.name || '',
        app.branch || '',
        app.section || '',
        normalizeApplicantStatusForDisplay(app.status) || '',
        app.currentRound || '',
      ].map((cell) => {
        const value = String(cell ?? '');
        return value.includes(',') || value.includes('"')
          ? `"${value.replace(/"/g, '""')}"`
          : value;
      });
      lines.push(row.join(','));
    });
    const safeCompany = String(notification.company || 'drive').replace(/[^a-zA-Z0-9_-]+/g, '_');
    downloadTextFile(`${safeCompany}_applicants.csv`, lines.join('\n'));
    toast.success(`Exported ${applicants.length} students`);
  };

  const handleOpenImportDialog = (notificationId) => {
    setImportTargetId(notificationId);
    setImportListType('round_update');
    setImportCsvText('rollNo,email,status,round\n');
    setImportDialogOpen(true);
  };

  const handleImportSubmit = async () => {
    if (!importTargetId) return;
    const rows = parseImportCsv(importCsvText);
    if (!rows.length) {
      toast.error('Paste at least one data row (with header)');
      return;
    }
    const drive = getDriveById(importTargetId);
    setImportLoading(true);
    try {
      if (isExternalDrive(drive)) {
        const res = await importExternalCompanyList(importTargetId, {
          listType: importListType,
          rows,
        });
        const data = res?.data || res || {};
        toast.success(
          `Import done — matched ${data.matched || 0}, unmatched ${data.unmatchedCount || 0}`
        );
        if (data.funnel) {
          setExternalFunnelById((prev) => ({ ...prev, [importTargetId]: data.funnel }));
        }
      } else {
        const resolveApplicantId = (applicant) =>
          String(
            applicant.id ||
              applicant._id ||
              applicant.applicationId ||
              applicant.rollNo ||
              applicant.rollno ||
              applicant.email ||
              ''
          );
        const inferStatusFromRound = (roundName) => {
          const normalized = String(roundName || '').toLowerCase();
          if (normalized.includes('select') || normalized.includes('offer') || normalized.includes('final')) {
            return 'selected';
          }
          if (normalized.includes('reject')) return 'rejected';
          if (normalized.includes('interview') || normalized.includes('hr')) return 'interview';
          if (normalized.includes('applied') || normalized.includes('apply')) return 'applied';
          return 'shortlisted';
        };

        const details = expandedDetails[importTargetId] || {};
        const applicants = Array.isArray(details.applicants) ? details.applicants : [];
        const byRoll = new Map();
        const byEmail = new Map();
        applicants.forEach((app) => {
          const id = resolveApplicantId(app);
          const roll = String(app.rollNo || app.rollno || '').trim().toLowerCase();
          const email = String(app.email || '').trim().toLowerCase();
          if (roll) byRoll.set(roll, { id, app });
          if (email) byEmail.set(email, { id, app });
        });

        const grouped = new Map(); // key = status|round
        let matched = 0;
        let unmatched = 0;
        rows.forEach((row) => {
          const roll = String(row.rollNo || row.rollno || row.RegNo || '').trim().toLowerCase();
          const email = String(row.email || '').trim().toLowerCase();
          const hit = (roll && byRoll.get(roll)) || (email && byEmail.get(email));
          if (!hit) {
            unmatched += 1;
            return;
          }
          matched += 1;
          const round = String(row.round || row.currentRound || '').trim();
          const statusRaw = String(row.status || '').trim().toLowerCase();
          const status = statusRaw || inferStatusFromRound(round) || 'shortlisted';
          const key = `${status}||${round}`;
          if (!grouped.has(key)) grouped.set(key, { status, round, ids: [] });
          grouped.get(key).ids.push(hit.id);
        });

        for (const group of grouped.values()) {
          if (!group.ids.length) continue;
          await bulkUpdateApplicants(importTargetId, {
            applicantIds: group.ids,
            currentRound: group.round || undefined,
            status: group.status,
            rejectOthersInRound: false,
          });
        }
        toast.success(`Import done — matched ${matched}, unmatched ${unmatched}`);
      }

      setExpandedDetails((prev) => ({
        ...prev,
        [importTargetId]: {
          ...(prev[importTargetId] || {}),
          applicantsLoaded: false,
        },
      }));
      await loadExpandedDetails(importTargetId);
      setImportDialogOpen(false);
    } catch (err) {
      toast.error(err.message || 'Import failed');
    } finally {
      setImportLoading(false);
    }
  };

  const handleToggleExpand = async (notification) => {
    const notificationId = String(notification.id || notification._id || '');
    if (!notificationId) return;
    if (String(expandedNotificationId) === notificationId) {
      setExpandedNotificationId(null);
      return;
    }
    setExpandedNotificationId(notificationId);
    await loadExpandedDetails(notificationId, { force: true });
  };

  const handleOpenUpdateDialog = (notificationId) => {
    setUpdateTargetId(notificationId);
    setUpdateTitle('');
    setUpdateDescription('');
    setUpdateType('announcement');
    setUpdateDialogOpen(true);
  };

  const handlePostUpdate = async () => {
    if (!updateTargetId) return;
    if (!updateTitle.trim() || !updateDescription.trim()) {
      toast.error('Please enter both title and description');
      return;
    }

    try {
      await addNotificationUpdate(updateTargetId, {
        title: updateTitle.trim(),
        description: updateDescription.trim(),
        type: updateType
      });

      setExpandedDetails((prev) => {
        const existing = prev[updateTargetId] || { applicants: [], stats: {}, updates: [] };
        return {
          ...prev,
          [updateTargetId]: {
            ...existing,
            updates: [
              {
                title: updateTitle.trim(),
                description: updateDescription.trim(),
                type: updateType,
                timestamp: new Date().toISOString()
              },
              ...existing.updates
            ]
          }
        };
      });

      toast.success('Update posted successfully');
      setUpdateDialogOpen(false);
    } catch (err) {
      toast.error(`Failed to post update: ${err.message || 'Unknown error'}`);
    }
  };

  const handleCloseDrive = async (notificationId) => {
    try {
      setStatusActionLoadingId(notificationId);
      await changeNotificationStatus(notificationId, 'Closed');
      setNotifications((prev) =>
        prev.map((n) => (n.id === notificationId ? { ...n, status: 'Closed' } : n))
      );
      toast.success('Drive closed successfully');
    } catch (err) {
      toast.error(`Failed to close drive: ${err.message || 'Unknown error'}`);
    } finally {
      setStatusActionLoadingId(null);
    }
  };

  // Job Card Component - Student-style expandable structure with CDC actions

  const openFinalResults = async (notification) => {
    setFinalResultsDrive(notification);
    setFinalResultsOpen(true);
    setFinalResultsLoading(true);
    setFinalResultsRows([]);
    try {
      const applicantsRes = await getNotificationApplicants(notification.id);
      const payload = applicantsRes?.data || applicantsRes || {};
      const applicants = Array.isArray(payload?.applicants)
        ? payload.applicants
        : Array.isArray(payload)
          ? payload
          : [];
      const selected = (applicants || [])
        .filter((row) => String(row.status || '').toLowerCase() === 'selected')
        .map((row) => ({
          regdNo: row.regdNo || row.rollNo || row.rollno || row.registrationNo || '',
          name: row.name || row.studentName || '',
          branch: row.branch || row.department || '',
          section: row.section || row.division || '',
        }));
      setFinalResultsRows(selected);
    } catch (err) {
      toast.error(err.message || 'Failed to load final selected students');
      setFinalResultsRows([]);
    } finally {
      setFinalResultsLoading(false);
    }
  };

  const JobCard = ({ notification }) => {
    const details = expandedDetails[String(notification.id)] || expandedDetails[notification.id] || { applicants: [], stats: {}, updates: [] };
    const isExpanded = String(expandedNotificationId) === String(notification.id);
    const isLoadingExpanded = String(loadingExpandedId) === String(notification.id);
    const applicantRowsPerPage = 5;
    const [updateSearch, setUpdateSearch] = useState('');
    const [updateSort, setUpdateSort] = useState('newest');
    const [selectedUpdateId, setSelectedUpdateId] = useState('');
    const [progressRound, setProgressRound] = useState('');
    const [applicantSearch, setApplicantSearch] = useState('');
    const [applicantBranchFilter, setApplicantBranchFilter] = useState('All');
    const [applicantSectionFilter, setApplicantSectionFilter] = useState('All');
    const [applicantSortBy, setApplicantSortBy] = useState('nameAsc');
    const [applicantPage, setApplicantPage] = useState(1);
    const [selectedApplicantIds, setSelectedApplicantIds] = useState([]);
    const [isBulkSaving, setIsBulkSaving] = useState(false);
    const [rejectOthersInRound, setRejectOthersInRound] = useState(false);
    const selectionRoundOptions = useMemo(
      () => normalizeSelectionRounds(notification.selectionProcess),
      [notification.selectionProcess]
    );

    const getApplicantId = (applicant) => String(applicant.id || applicant._id || applicant.applicationId || applicant.rollNo || applicant.rollno || applicant.email || '');

    const inferBulkStatusFromRound = (roundName) => {
      const normalized = String(roundName || '').toLowerCase();
      const lastRound = selectionRoundOptions[selectionRoundOptions.length - 1] || '';
      if (normalized && normalized === String(lastRound).toLowerCase()) return 'selected';
      if (normalized.includes('interview')) return 'interview';
      return 'shortlisted';
    };

    const applicantCount = details.applicants.length > 0
      ? details.applicants.length
      : (Array.isArray(notification.applicants)
        ? notification.applicants.length
        : Number(notification.applicants || 0));

    const eligibleBranches = Array.isArray(notification.eligibilityCriteria?.branches)
      ? notification.eligibilityCriteria.branches
      : [];
    // Determine branches display: if none or contains '__ALL__' or 'All', show full branch list
    let displayBranches = '';
    if (Array.isArray(notification.eligibilityCriteria?.branches)) {
      const raw = notification.eligibilityCriteria.branches || [];
      if (raw.length === 0 || raw.includes('__ALL__') || raw.includes('All')) {
        displayBranches = Object.values(BRANCHES).join(', ');
      } else {
        const seen = new Set();
        displayBranches = raw
          .map((b) => String(b || '').trim())
          .filter((b) => {
            const key = b.toUpperCase();
            if (!b || seen.has(key)) return false;
            seen.add(key);
            return true;
          })
          .join(', ');
      }
    } else {
      displayBranches = Object.values(BRANCHES).join(', ');
    }
    const minCgpa = notification.eligibilityCriteria?.minCGPA ?? notification.eligibilityCriteria?.minCgpa ?? notification.eligibilityCriteria?.cgpa ?? 'N/A';
    let allowedYears = '';
    const rawYear = notification.eligibilityCriteria?.year;
    if (Array.isArray(rawYear)) {
      allowedYears = rawYear.length > 0 ? rawYear.join(', ') : Object.values(ACADEMIC_YEARS).join(', ');
    } else {
      // rawYear may be a string like 'All' or a specific year
      allowedYears = (!rawYear || String(rawYear).toLowerCase() === 'all') ? Object.values(ACADEMIC_YEARS).join(', ') : String(rawYear);
    }
    const metricBranchColumns = useMemo(() => {
      const branches = Array.from(new Set([
        ...eligibleBranches,
        ...details.applicants.map((applicant) => applicant.branch).filter(Boolean),
        ...Object.keys(details.stats?.branchBreakdown || {})
      ])).sort();
      return branches.length > 0 ? branches : ['All'];
    }, [eligibleBranches, details.applicants, details.stats]);

    const roundMetricsRows = useMemo(() => {
      return selectionRoundOptions.map((roundName, roundIndex) => {
        const normalizedRoundName = String(roundName || '').toLowerCase();

        const branchCounts = metricBranchColumns.reduce((acc, branch) => {
          const count = details.applicants.filter((applicant) => {
            const branchName = String(applicant.branch || '');
            if (branch !== 'All' && branchName !== branch) return false;

            const roundProgress = Array.isArray(applicant.roundProgress) ? applicant.roundProgress : [];
            const matchingProgress = roundProgress.find((entry) => Number(entry.roundIndex) === roundIndex);
            if (matchingProgress) {
              const result = String(matchingProgress.result || '').toLowerCase();
              return result !== 'rejected' && result !== 'withdrawn';
            }

            const currentRound = String(applicant.currentRound || '').trim().toLowerCase();
            return currentRound === normalizedRoundName;
          }).length;

          acc[branch] = count;
          return acc;
        }, {});

        const total = Object.values(branchCounts).reduce((sum, value) => sum + Number(value || 0), 0);
        return { roundName, branchCounts, total };
      });
    }, [details.applicants, metricBranchColumns, selectionRoundOptions]);

    const timelineUpdates = useMemo(() => {
      const createdEntry = {
        id: 'created',
        title: 'Created',
        description: notification.jobDescription || notification.jobRole || 'Drive created',
        content: notification.jobDescription || notification.jobRole || 'Drive created',
        type: 'created',
        createdAt: notification.createdAt,
        timestamp: notification.createdAt,
        __sortTime: notification.createdAt ? new Date(notification.createdAt).getTime() : 0
      };

      const normalizedUpdates = (details.updates || []).map((update, index) => {
        const createdAt = update.timestamp || update.createdAt || notification.updatedAt || notification.createdAt || null;
        return {
          ...update,
          id: String(update.id || update._id || `update-${index}`),
          title: update.title || 'Update',
          description: update.description || update.content || '',
          content: update.description || update.content || '',
          createdAt,
          timestamp: update.timestamp || createdAt,
          type: 'update',
          __sortTime: createdAt ? new Date(createdAt).getTime() : index + 1
        };
      });

      const searchedUpdates = [createdEntry, ...normalizedUpdates].filter((update) => {
        const searchText = updateSearch.trim().toLowerCase();
        if (!searchText) return true;
        return String(update.title || '').toLowerCase().includes(searchText) || String(update.description || update.content || '').toLowerCase().includes(searchText);
      });

      searchedUpdates.sort((a, b) => {
        return updateSort === 'oldest'
          ? a.__sortTime - b.__sortTime
          : b.__sortTime - a.__sortTime;
      });

      return searchedUpdates;
    }, [details.updates, notification.createdAt, notification.jobDescription, notification.jobRole, notification.updatedAt, updateSearch, updateSort]);

    const selectedUpdate = useMemo(() => {
      if (!timelineUpdates.length) return null;

      if (!selectedUpdateId) return timelineUpdates[0];

      return timelineUpdates.find((update) => String(update.id || update._id || update.timestamp || update.createdAt) === selectedUpdateId) || timelineUpdates[0];
    }, [selectedUpdateId, timelineUpdates]);

    useEffect(() => {
      if (!timelineUpdates.length) {
        setSelectedUpdateId('');
        return;
      }

      const firstUpdateId = String(timelineUpdates[0].id || timelineUpdates[0]._id || timelineUpdates[0].timestamp || timelineUpdates[0].createdAt);
      if (!selectedUpdateId) {
        setSelectedUpdateId(firstUpdateId);
      }
    }, [timelineUpdates, selectedUpdateId]);

    useEffect(() => {
      if (!progressRound && selectionRoundOptions.length > 0) {
        setProgressRound(selectionRoundOptions[0]);
      }
      if (progressRound && selectionRoundOptions.length > 0) {
        const exists = selectionRoundOptions.some((round) => String(round).toLowerCase() === String(progressRound).toLowerCase());
        if (!exists) {
          setProgressRound(selectionRoundOptions[0]);
        }
      }
    }, [progressRound, selectionRoundOptions]);

    const allBranchOptions = useMemo(
      () => ['All', ...Array.from(new Set(details.applicants.map((item) => item.branch).filter(Boolean))).sort()],
      [details.applicants]
    );

    const allSectionOptions = useMemo(
      () => ['All', ...Array.from(new Set(details.applicants.map((item) => item.section).filter(Boolean))).sort()],
      [details.applicants]
    );

    const filteredApplicants = useMemo(() => {
      const searched = details.applicants.filter((applicant) => {
        const searchText = applicantSearch.trim().toLowerCase();
        const studentName = String(applicant.studentName || applicant.name || '').toLowerCase();
        const rollNo = String(applicant.rollNo || applicant.rollno || '').toLowerCase();
        const matchesSearch = !searchText || studentName.includes(searchText) || rollNo.includes(searchText);
        const matchesBranch = applicantBranchFilter === 'All' || applicant.branch === applicantBranchFilter;
        const matchesSection = applicantSectionFilter === 'All' || applicant.section === applicantSectionFilter;
        return matchesSearch && matchesBranch && matchesSection;
      });

      const sorted = [...searched];
      switch (applicantSortBy) {
        case 'nameDesc':
          return sorted.sort((a, b) => String(b.studentName || b.name || '').localeCompare(String(a.studentName || a.name || '')));
        case 'regAsc':
          return sorted.sort((a, b) => String(a.rollNo || a.rollno || '').localeCompare(String(b.rollNo || b.rollno || '')));
        case 'regDesc':
          return sorted.sort((a, b) => String(b.rollNo || b.rollno || '').localeCompare(String(a.rollNo || a.rollno || '')));
        case 'nameAsc':
        default:
          return sorted.sort((a, b) => String(a.studentName || a.name || '').localeCompare(String(b.studentName || b.name || '')));
      }
    }, [details.applicants, applicantSearch, applicantBranchFilter, applicantSectionFilter, applicantSortBy]);

    const paginatedApplicants = useMemo(() => {
      const start = (applicantPage - 1) * applicantRowsPerPage;
      return filteredApplicants.slice(start, start + applicantRowsPerPage);
    }, [filteredApplicants, applicantPage]);

    const paddedPaginatedApplicants = useMemo(() => {
      if (paginatedApplicants.length >= applicantRowsPerPage) {
        return paginatedApplicants;
      }

      const placeholders = Array.from({ length: applicantRowsPerPage - paginatedApplicants.length }, (_, index) => ({
        __placeholder: true,
        __placeholderKey: `empty-applicant-${applicantPage}-${index}`
      }));

      return [...paginatedApplicants, ...placeholders];
    }, [paginatedApplicants, applicantPage]);

    const totalApplicantPages = Math.max(1, Math.ceil(filteredApplicants.length / applicantRowsPerPage));

    useEffect(() => {
      setApplicantPage(1);
    }, [applicantSearch, applicantBranchFilter, applicantSectionFilter, applicantSortBy, progressRound]);

    useEffect(() => {
      if (applicantPage > totalApplicantPages) {
        setApplicantPage(totalApplicantPages);
      }
    }, [applicantPage, totalApplicantPages]);

    useEffect(() => {
      if (!progressRound) {
        setSelectedApplicantIds([]);
        return;
      }

      const defaultSelected = details.applicants
        .filter((applicant) => String(applicant.currentRound || '').toLowerCase() === String(progressRound).toLowerCase())
        .map((applicant) => getApplicantId(applicant))
        .filter(Boolean);

      setSelectedApplicantIds(defaultSelected);
    }, [details.applicants, progressRound]);

    const baselineSelectedIds = useMemo(
      () => new Set(
        details.applicants
          .filter((applicant) => String(applicant.currentRound || '').toLowerCase() === String(progressRound || '').toLowerCase())
          .map((applicant) => getApplicantId(applicant))
          .filter(Boolean)
      ),
      [details.applicants, progressRound]
    );

    const hasUnsavedSelectionChanges = useMemo(() => {
      if (!progressRound) return false;
      const currentSet = new Set(selectedApplicantIds);
      if (currentSet.size !== baselineSelectedIds.size) return true;
      for (const id of baselineSelectedIds) {
        if (!currentSet.has(id)) return true;
      }
      return false;
    }, [selectedApplicantIds, baselineSelectedIds, progressRound]);

    const visibleApplicantIds = paginatedApplicants.map((item) => getApplicantId(item)).filter(Boolean);
    const selectedVisibleCount = visibleApplicantIds.filter((id) => selectedApplicantIds.includes(id)).length;
    const allVisibleSelected = visibleApplicantIds.length > 0 && selectedVisibleCount === visibleApplicantIds.length;
    const someVisibleSelected = selectedVisibleCount > 0 && !allVisibleSelected;

    const handleToggleSingleApplicant = (applicantId) => {
      setSelectedApplicantIds((prev) => (
        prev.includes(applicantId)
          ? prev.filter((id) => id !== applicantId)
          : [...prev, applicantId]
      ));
    };

    const handleToggleAllVisibleApplicants = (checked) => {
      setSelectedApplicantIds((prev) => {
        if (checked) {
          return Array.from(new Set([...prev, ...visibleApplicantIds]));
        }
        return prev.filter((id) => !visibleApplicantIds.includes(id));
      });
    };

    const handleBulkRoundSave = async () => {
      if (!progressRound) {
        toast.error('Select Type of Progress first');
        return;
      }
      if (selectedApplicantIds.length === 0) {
        toast.error('Select at least one student to save');
        return;
      }

      const nextStatus = inferBulkStatusFromRound(progressRound);
      try {
        setIsBulkSaving(true);
        await bulkUpdateApplicants(notification.id, {
          applicantIds: selectedApplicantIds,
          currentRound: progressRound,
          status: nextStatus,
          rejectOthersInRound,
        });

        const selectedSet = new Set(selectedApplicantIds);
        setExpandedDetails((prev) => {
          const existing = prev[notification.id] || { applicants: [], stats: {}, updates: [] };
          return {
            ...prev,
            [notification.id]: {
              ...existing,
              applicants: existing.applicants.map((applicant) => {
                const candidateId = getApplicantId(applicant);
                if (!selectedSet.has(candidateId)) return applicant;
                return {
                  ...applicant,
                  currentRound: progressRound,
                  status: normalizeApplicantStatusForDisplay(nextStatus)
                };
              })
            }
          };
        });

        try {
          const applicantsResponse = await getNotificationApplicants(notification.id);
          const applicantsPayload = applicantsResponse?.data || applicantsResponse || {};
          const refreshedApplicants = Array.isArray(applicantsPayload?.applicants)
            ? applicantsPayload.applicants
            : Array.isArray(applicantsPayload)
              ? applicantsPayload
              : [];
          setExpandedDetails((prev) => {
            const existing = prev[notification.id] || { applicants: [], stats: {}, updates: [] };
            return {
              ...prev,
              [notification.id]: {
                ...existing,
                applicants: refreshedApplicants,
              },
            };
          });
        } catch (refreshError) {
          console.error('Round progress saved, but applicant refresh failed:', refreshError);
          toast.error('Progress was saved, but the applicant list could not be refreshed.');
        }

        try {
          const statsResponse = await getNotificationStats(notification.id);
          const latestStats = statsResponse?.data || statsResponse || {};
          setExpandedDetails((prev) => {
            const existing = prev[notification.id] || { applicants: [], stats: {}, updates: [] };
            return {
              ...prev,
              [notification.id]: {
                ...existing,
                stats: latestStats
              }
            };
          });
        } catch {
          // Keep optimistic UI state even if stats refresh fails.
        }

        toast.success(`${selectedApplicantIds.length} students moved to ${progressRound}`);
      } catch (err) {
        toast.error(`Failed to save round progress: ${err.message || 'Unknown error'}`);
      } finally {
        setIsBulkSaving(false);
      }
    };

    const statusUi = getDriveStatusPresentation(notification);
    const isRejectedEmphasis = Boolean(statusUi.emphasize);
    const isPendingEmphasis = !isRejectedEmphasis && normalizeStatus(notification?.status) === 'Pending Approval';
    const cardBorder = isRejectedEmphasis
      ? `2px solid ${theme.palette.error.main}`
      : isPendingEmphasis
        ? `2px solid ${theme.palette.warning.main}`
        : `1px solid ${alpha(theme.palette.primary.main, 0.16)}`;
    const cardGlow = isRejectedEmphasis
      ? `0 0 0 1px ${alpha(theme.palette.error.main, 0.18)}`
      : isPendingEmphasis
        ? `0 0 0 1px ${alpha(theme.palette.warning.main, 0.18)}`
        : undefined;

    return (
      <Card
        variant="outlined"
        sx={{
          width: '100%',
          maxWidth: PAGE_CONTENT_MAX_WIDTH,
          mx: 'auto',
          mb: 2,
          overflow: 'hidden',
          ...elevatedSurfaceStyle(theme),
          ...interactiveLiftStyle(theme),
          border: cardBorder,
          boxShadow: cardGlow,
          '&:hover': {
            ...interactiveLiftStyle(theme)['&:hover'],
            boxShadow: isRejectedEmphasis
              ? `0 0 0 1px ${alpha(theme.palette.error.main, 0.28)}`
              : isPendingEmphasis
                ? `0 0 0 1px ${alpha(theme.palette.warning.main, 0.28)}`
                : 2,
            transform: 'none'
          }
        }}
      >
        <CardContent sx={{ p: 0, '&:last-child': { pb: 0 } }}>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', lg: '1fr 1.1fr 1.35fr auto' },
              minHeight: { xs: 'auto', lg: 92 },
              alignItems: 'stretch',
              borderBottom: isExpanded ? 1 : 0,
              borderColor: 'divider'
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
                alignItems: 'center'
              }}
            >
              <Box sx={{ width: 'fit-content', maxWidth: '100%', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', justifyContent: 'flex-start', textAlign: 'left', gap: 0.55 }}>
                <Typography variant="body2" sx={{ width: 'fit-content', maxWidth: '100%', overflowWrap: 'anywhere', textAlign: 'left', fontWeight: 700 }}>Created: <Box component="span" sx={{ fontWeight: 500 }}>{formatDate(notification.createdAt)}</Box></Typography>
                <Typography variant="body2" sx={{ width: 'fit-content', maxWidth: '100%', overflowWrap: 'anywhere', textAlign: 'left', fontWeight: 700 }}>Updated: <Box component="span" sx={{ fontWeight: 500 }}>{formatDate(notification.updatedAt || notification.createdAt)}</Box></Typography>
                <Typography variant="body2" sx={{ width: 'fit-content', maxWidth: '100%', overflowWrap: 'anywhere', textAlign: 'left', fontWeight: 700, color: 'error.main' }}>Deadline: <Box component="span" sx={{ fontWeight: 600, color: 'error.main' }}>{formatDate(notification.applicationDeadline)}</Box></Typography>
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
                gap: 0.5
              }}
            >
              <Box sx={{ width: 'fit-content', maxWidth: '100%', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', justifyContent: 'flex-start', textAlign: 'left', gap: 0.55 }}>
                <Typography variant="body2" sx={{ width: 'fit-content', maxWidth: '100%', overflowWrap: 'anywhere', textAlign: 'left', fontWeight: 700 }}>
                  JobProvider: <Box component="span" sx={{ color: 'primary.main', fontWeight: 700 }}>{String(notification.company || 'N/A').replace(/\s*\(External\)\s*$/i, '').trim() || 'N/A'}</Box>
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-start', flexWrap: 'wrap', gap: 0.6, width: 'fit-content', maxWidth: '100%' }}>
                  <Typography variant="body2" sx={{ width: 'fit-content', maxWidth: '100%', overflowWrap: 'anywhere', textAlign: 'left', fontWeight: 700 }}>
                    Role: <Box component="span" sx={{ color: 'text.secondary', fontWeight: 600 }}>{notification.jobRole || 'N/A'}</Box>
                  </Typography>
                  {String(notification.applyType || '').toUpperCase() === 'EXTERNAL' && (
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
                </Box>
                <Typography variant="body2" sx={{ width: 'fit-content', maxWidth: '100%', overflowWrap: 'anywhere', textAlign: 'left', fontWeight: 700 }}>
                  Criteria: <Box component="span" sx={{ fontWeight: 500 }}>CGPA {minCgpa} | {displayBranches}</Box>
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
                alignItems: 'center',
                justifyContent: 'center',
                minWidth: 0
              }}
            >
              <TableContainer sx={{ width: '100%', maxWidth: '100%', mx: 'auto', overflow: 'visible', border: `1px solid ${alpha(theme.palette.divider, 0.6)}`, borderRadius: 1 }}>
                <Table size="small" sx={{ width: '100%', tableLayout: 'fixed', borderCollapse: 'separate', borderSpacing: 0 }}>
                  <TableHead>
                    <TableRow>
                      <TableCell
                        sx={{
                          width: '28%',
                          py: 0.45,
                          px: 0.35,
                          fontSize: '0.68rem',
                          fontWeight: 700,
                          bgcolor: theme.palette.mode === 'dark' ? '#1e293b' : '#e8f1fb',
                          color: 'primary.dark',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                        align="center"
                      >
                        RoundName
                      </TableCell>
                      {metricBranchColumns.map((branch) => (
                        <TableCell
                          key={branch}
                          sx={{
                            width: `${72 / (metricBranchColumns.length + 1)}%`,
                            py: 0.45,
                            px: 0.35,
                            fontSize: '0.68rem',
                            fontWeight: 700,
                            bgcolor: theme.palette.mode === 'dark' ? '#1e293b' : '#e8f1fb',
                            color: 'primary.dark',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                          align="center"
                        >
                          <Tooltip title={branch}>
                            <Box component="span" sx={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis' }}>{branch}</Box>
                          </Tooltip>
                        </TableCell>
                      ))}
                      <TableCell
                        sx={{
                          width: `${72 / (metricBranchColumns.length + 1)}%`,
                          py: 0.45,
                          px: 0.35,
                          fontSize: '0.68rem',
                          fontWeight: 700,
                          bgcolor: theme.palette.mode === 'dark' ? '#1e293b' : '#e8f1fb',
                          color: 'primary.dark',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                        align="center"
                      >
                        TOTAL
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {roundMetricsRows.map((row) => (
                      <TableRow key={row.roundName} hover>
                        <TableCell align="center" sx={{ width: '28%', py: 0.45, px: 0.35, fontSize: '0.68rem', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          <Tooltip title={row.roundName}>
                            <Box component="span" sx={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis' }}>{row.roundName}</Box>
                          </Tooltip>
                        </TableCell>
                        {metricBranchColumns.map((branch) => (
                          <TableCell key={`${row.roundName}-${branch}`} sx={{ width: `${72 / (metricBranchColumns.length + 1)}%`, py: 0.45, px: 0.35, fontSize: '0.68rem', whiteSpace: 'nowrap' }} align="center">
                            {row.branchCounts[branch] || 0}
                          </TableCell>
                        ))}
                        <TableCell sx={{ width: `${72 / (metricBranchColumns.length + 1)}%`, py: 0.45, px: 0.35, fontSize: '0.68rem', fontWeight: 700, whiteSpace: 'nowrap' }} align="center">{row.total}</TableCell>
                      </TableRow>
                    ))}
                    {roundMetricsRows.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={Math.max(metricBranchColumns.length + 2, 3)} align="center" sx={{ py: 0.45, px: 0.35, fontSize: '0.68rem' }}>
                          <Typography variant="caption" color="text.secondary">No round metrics yet.</Typography>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            </Box>

            <Box sx={{ px: 1, py: 1.2, width: '100%', minWidth: 0, display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 0.7, flexWrap: 'wrap' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.3 }}>
                <Tooltip title="Edit">
                  <IconButton size="small" onClick={() => handleEditDrive(notification)}>
                    <EditIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Close Drive">
                  <IconButton
                    size="small"
                    color="error"
                    onClick={() => handleCloseDrive(notification.id)}
                    disabled={notification.status === 'Closed' || statusActionLoadingId === notification.id}
                  >
                    <CloseIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              </Box>
              <Button variant="contained" size="small" startIcon={<KeyboardArrowDownIcon />} onClick={() => handleViewDetails(notification)} sx={{ minWidth: 106, textTransform: 'none', px: 1.5 }}>
                {isExpanded ? 'Collapse' : 'Details'}
              </Button>
            </Box>
          </Box>

          <Collapse in={isExpanded} timeout="auto" unmountOnExit>
            <Box sx={{ p: 1.5, bgcolor: 'background.default' }}>
              {isLoadingExpanded ? (
                <Box sx={{ py: 3, display: 'flex', justifyContent: 'center' }}>
                  <CircularProgress size={28} />
                </Box>
              ) : (
                <Box
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: { xs: '1fr', md: '1fr 1fr', lg: '1.35fr 0.8fr 0.85fr' },
                    gap: 1.5,
                    alignItems: 'stretch',
                    minHeight: { lg: 440 }
                  }}
                >
                  <Paper variant="outlined" sx={{ p: 1.5, display: 'flex', flexDirection: 'column', minHeight: { xs: 440, lg: 440 }, minWidth: 0, borderRadius: 2 }}>
                    <Box sx={{ pb: 1.2, mb: 1.2, borderBottom: 1, borderColor: 'divider' }}>
                      <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                        Main Task: Round Qualification
                        <Box component="span" sx={{ ml: 1, fontWeight: 600, color: 'text.secondary', fontSize: '0.78rem' }}>
                          ({details.applicants.length} student{details.applicants.length === 1 ? '' : 's'})
                        </Box>
                      </Typography>
                    </Box>
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
                      Select students → choose Type of Progress → click Update progress.
                    </Typography>

                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 1, alignItems: 'center' }}>
                      <FormControl size="small" sx={{ minWidth: 180, flex: '1 1 180px' }}>
                        <InputLabel>Type of Progress</InputLabel>
                        <Select
                          value={progressRound}
                          label="Type of Progress"
                          onChange={(event) => setProgressRound(event.target.value)}
                        >
                          {selectionRoundOptions.map((round) => (
                            <MenuItem key={round} value={round}>{round}</MenuItem>
                          ))}
                        </Select>
                      </FormControl>

                      <TextField
                        size="small"
                        sx={{ minWidth: 180, flex: '1 1 220px' }}
                        label="Search"
                        value={applicantSearch}
                        onChange={(event) => setApplicantSearch(event.target.value)}
                        InputProps={{
                          startAdornment: (
                            <InputAdornment position="start">
                              <SearchIcon fontSize="small" />
                            </InputAdornment>
                          )
                        }}
                      />

                      <Box sx={{ display: 'flex', gap: 0.5, ml: 'auto' }}>
                        <Tooltip title={isExternalDrive(notification) ? 'Import company / round CSV' : 'Import round progress CSV'}>
                          <IconButton
                            size="small"
                            color="primary"
                            onClick={() => handleOpenImportDialog(notification.id)}
                            aria-label="Import CSV"
                            sx={{ border: 1, borderColor: 'divider', borderRadius: 1 }}
                          >
                            <FileUploadIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Export applicants CSV for round updates">
                          <IconButton
                            size="small"
                            color="primary"
                            onClick={() => handleExportApplicantsCsv(notification)}
                            aria-label="Export CSV"
                            sx={{ border: 1, borderColor: 'divider', borderRadius: 1 }}
                          >
                            <FileDownloadIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </Box>
                    <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 1, mb: 1 }}>
                      <FormControl size="small" fullWidth sx={{ minWidth: 0 }}>
                        <InputLabel>Branch</InputLabel>
                        <Select value={applicantBranchFilter} label="Branch" onChange={(event) => setApplicantBranchFilter(event.target.value)}>
                          {allBranchOptions.map((branch) => <MenuItem key={branch} value={branch}>{branch}</MenuItem>)}
                        </Select>
                      </FormControl>
                      <FormControl size="small" fullWidth sx={{ minWidth: 0 }}>
                        <InputLabel>Section</InputLabel>
                        <Select value={applicantSectionFilter} label="Section" onChange={(event) => setApplicantSectionFilter(event.target.value)}>
                          {allSectionOptions.map((section) => <MenuItem key={section} value={section}>{section}</MenuItem>)}
                        </Select>
                      </FormControl>
                      <FormControl size="small" fullWidth sx={{ minWidth: 0 }}>
                        <InputLabel>Sort By</InputLabel>
                        <Select value={applicantSortBy} label="Sort By" onChange={(event) => setApplicantSortBy(event.target.value)}>
                          <MenuItem value="nameAsc">Name (A–Z)</MenuItem>
                          <MenuItem value="nameDesc">Name (Z–A)</MenuItem>
                          <MenuItem value="regAsc">Reg No (Asc)</MenuItem>
                          <MenuItem value="regDesc">Reg No (Desc)</MenuItem>
                        </Select>
                      </FormControl>
                    </Box>

                    <TableContainer sx={{ flex: 1, minHeight: 280, width: '100%', overflow: 'visible' }}>
                      <Table
                        size="small"
                        sx={{
                          width: '100%',
                          tableLayout: 'fixed',
                          '& .MuiTableCell-root': {
                            fontSize: '0.75rem',
                            lineHeight: 1.35,
                            py: 0.65,
                            px: 0.75,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          },
                          '& thead .MuiTableCell-root': {
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            py: 0.65,
                            px: 0.75,
                            whiteSpace: 'nowrap',
                            bgcolor: theme.palette.mode === 'dark' ? '#1e293b' : '#e8f1fb',
                            color: 'primary.dark',
                          },
                          '& tbody .MuiTypography-root': {
                            fontSize: '0.75rem',
                            lineHeight: 1.35,
                          },
                          '& tbody .MuiChip-label': {
                            fontSize: '0.75rem',
                          },
                        }}
                      >
                        <TableHead>
                          <TableRow>
                            <TableCell padding="checkbox" sx={{ width: 36, p: 0, fontSize: '0.75rem', fontWeight: 700, bgcolor: theme.palette.mode === 'dark' ? '#1e293b' : '#e8f1fb', color: 'primary.dark' }}>
                              <Checkbox
                                size="small"
                                checked={allVisibleSelected}
                                indeterminate={someVisibleSelected}
                                onChange={(event) => handleToggleAllVisibleApplicants(event.target.checked)}
                              />
                            </TableCell>
                            <TableCell sx={{ width: applicantColumnWidth(isExternalDrive(notification) ? 16 : 19), fontWeight: 700, bgcolor: theme.palette.mode === 'dark' ? '#1e293b' : '#e8f1fb', color: 'primary.dark' }}>RegNo</TableCell>
                            <TableCell sx={{ width: applicantColumnWidth(isExternalDrive(notification) ? 28 : 35), fontWeight: 700, bgcolor: theme.palette.mode === 'dark' ? '#1e293b' : '#e8f1fb', color: 'primary.dark' }}>Name</TableCell>
                            <TableCell sx={{ width: applicantColumnWidth(isExternalDrive(notification) ? 11 : 12), fontWeight: 700, bgcolor: theme.palette.mode === 'dark' ? '#1e293b' : '#e8f1fb', color: 'primary.dark' }}>Branch</TableCell>
                            <TableCell sx={{ width: applicantColumnWidth(isExternalDrive(notification) ? 8 : 10), fontWeight: 700, bgcolor: theme.palette.mode === 'dark' ? '#1e293b' : '#e8f1fb', color: 'primary.dark' }}>Section</TableCell>
                            <TableCell sx={{ width: applicantColumnWidth(isExternalDrive(notification) ? 20 : 24), fontWeight: 700, bgcolor: theme.palette.mode === 'dark' ? '#1e293b' : '#e8f1fb', color: 'primary.dark' }}>Status</TableCell>
                            {isExternalDrive(notification) && (
                              <TableCell sx={{ width: applicantColumnWidth(17), fontWeight: 700, bgcolor: theme.palette.mode === 'dark' ? '#1e293b' : '#e8f1fb', color: 'primary.dark' }}>Proof</TableCell>
                            )}
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {paddedPaginatedApplicants.map((applicant) => {
                            if (applicant.__placeholder) {
                              return (
                                <TableRow key={applicant.__placeholderKey} hover sx={{ height: 40 }}>
                                  <TableCell padding="checkbox" sx={{ width: 36, p: 0 }}>&nbsp;</TableCell>
                                  <TableCell>&nbsp;</TableCell>
                                  <TableCell>&nbsp;</TableCell>
                                  <TableCell>&nbsp;</TableCell>
                                  <TableCell>&nbsp;</TableCell>
                                  <TableCell>&nbsp;</TableCell>
                                  {isExternalDrive(notification) && <TableCell>&nbsp;</TableCell>}
                                </TableRow>
                              );
                            }

                            const applicantId = getApplicantId(applicant);
                            const checked = selectedApplicantIds.includes(applicantId);
                            return (
                            <TableRow key={applicantId || applicant.rollNo || applicant.email} hover>
                              <TableCell padding="checkbox" sx={{ width: 36, p: 0 }}>
                                <Checkbox
                                  size="small"
                                  checked={checked}
                                  onChange={() => handleToggleSingleApplicant(applicantId)}
                                />
                              </TableCell>
                              <TableCell sx={{ width: applicantColumnWidth(isExternalDrive(notification) ? 16 : 19) }}>
                                <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>{applicant.rollNo || applicant.rollno || '-'}</Typography>
                              </TableCell>
                              <TableCell sx={{ width: applicantColumnWidth(isExternalDrive(notification) ? 28 : 35), overflow: 'hidden' }}>
                                <Tooltip title={applicant.studentName || applicant.name || '-'}>
                                  <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>{applicant.studentName || applicant.name || '-'}</Typography>
                                </Tooltip>
                              </TableCell>
                              <TableCell sx={{ width: applicantColumnWidth(isExternalDrive(notification) ? 11 : 12) }}>
                                <Typography variant="body2" noWrap>{applicant.branch || '-'}</Typography>
                              </TableCell>
                              <TableCell sx={{ width: applicantColumnWidth(isExternalDrive(notification) ? 8 : 10) }}>
                                <Typography variant="body2" noWrap>{applicant.section || '-'}</Typography>
                              </TableCell>
                              <TableCell sx={{ width: applicantColumnWidth(isExternalDrive(notification) ? 20 : 24) }}>
                                <Typography variant="caption" sx={{ fontWeight: 700 }}>{normalizeApplicantStatusForDisplay(applicant.status)}</Typography>
                                <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                                  {applicant.currentRound || 'Applied'}
                                </Typography>
                              </TableCell>
                              {isExternalDrive(notification) && (
                                <TableCell sx={{ width: applicantColumnWidth(17) }}>
                                  {applicant.proofImageUrl || applicant.proofImage || applicant.hasProofImage ? (
                                    <Button
                                      size="small"
                                      variant="outlined"
                                      sx={{ textTransform: 'none', minWidth: 0, px: 1 }}
                                      onClick={async () => {
                                        try {
                                          const endpoint = applicant.proofImageUrl || applicant.proofImage;
                                          if (!endpoint) {
                                            toast.error('No proof image available');
                                            return;
                                          }
                                          if (String(endpoint).startsWith('data:')) {
                                            const opened = window.open('', '_blank', 'noopener,noreferrer');
                                            if (opened) {
                                              opened.document.write(
                                                `<title>Proof</title><img src="${endpoint}" style="max-width:100%;height:auto;" alt="Application proof" />`
                                              );
                                            }
                                            return;
                                          }
                                          const res = await fetchClient(endpoint);
                                          const blob = res instanceof Response ? await res.blob() : null;
                                          if (!blob) {
                                            toast.error('Could not load proof image');
                                            return;
                                          }
                                          const objectUrl = URL.createObjectURL(blob);
                                          const opened = window.open(objectUrl, '_blank', 'noopener,noreferrer');
                                          if (!opened) {
                                            toast.error('Popup blocked — allow popups to view proof');
                                            URL.revokeObjectURL(objectUrl);
                                            return;
                                          }
                                          // Revoke later so the new tab can load the blob
                                          setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
                                        } catch (err) {
                                          toast.error(err.message || 'Failed to open proof');
                                        }
                                      }}
                                    >
                                      View
                                    </Button>
                                  ) : (
                                    <Typography variant="caption" color="text.secondary">—</Typography>
                                  )}
                                </TableCell>
                              )}
                            </TableRow>
                          )})}
                          {filteredApplicants.length === 0 && (
                            <TableRow sx={{ height: 40 }}>
                              <TableCell colSpan={isExternalDrive(notification) ? 7 : 6}>
                                <Typography variant="caption" color="text.secondary">No matching students found.</Typography>
                              </TableCell>
                            </TableRow>
                          )}
                        </TableBody>
                      </Table>
                    </TableContainer>

                    <Box sx={{ mt: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                      <Typography variant="caption" color={hasUnsavedSelectionChanges ? 'warning.main' : 'text.secondary'} sx={{ fontWeight: 600 }}>
                        Selected for {progressRound || 'round'}: {selectedApplicantIds.length}
                        {hasUnsavedSelectionChanges ? ' | Unsaved changes' : ''}
                      </Typography>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <FormControlLabel
                          control={
                            <Checkbox
                              size="small"
                              checked={rejectOthersInRound}
                              onChange={(e) => setRejectOthersInRound(e.target.checked)}
                            />
                          }
                          label="Reject others in this round"
                          sx={{ mr: 1, '& .MuiFormControlLabel-label': { fontSize: 12 } }}
                        />
                        <Pagination
                          size="small"
                          color="primary"
                          count={totalApplicantPages}
                          page={applicantPage}
                          onChange={(_event, value) => setApplicantPage(value)}
                        />
                        <Button
                          size="small"
                          variant="contained"
                          color="primary"
                          onClick={handleBulkRoundSave}
                          disabled={isBulkSaving || selectedApplicantIds.length === 0 || !progressRound}
                          sx={{ textTransform: 'none', minWidth: 140, fontWeight: 700 }}
                        >
                          {isBulkSaving ? 'Saving...' : 'Update progress'}
                        </Button>
                      </Box>
                    </Box>

                    <Box sx={{ mt: 1.2, pt: 1.2, borderTop: 1, borderColor: 'divider', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>Final Result</Typography>
                      <Button
                        size="small"
                        variant="outlined"
                        onClick={() => openFinalResults(notification)}
                        sx={{ textTransform: 'none' }}
                      >
                        View Final Results
                      </Button>
                    </Box>

                  </Paper>

                  <Paper variant="outlined" sx={{ p: 1.5, display: 'flex', flexDirection: 'column', minHeight: { xs: 440, lg: 440 }, minWidth: 0, borderRadius: 2 }}>
                    <Box sx={{ pb: 1.2, mb: 1.2, borderBottom: 1, borderColor: 'divider', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
                      <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Updates Timeline</Typography>
                      <Button size="small" startIcon={<PostAddIcon />} onClick={() => handleOpenUpdateDialog(notification.id)}>
                        Post Update
                      </Button>
                    </Box>
                    <Box sx={{ display: 'grid', gridTemplateColumns: '1fr', gap: 1, mb: 1 }}>
                      <TextField
                        size="small"
                        label="Search updates"
                        fullWidth
                        value={updateSearch}
                        onChange={(event) => setUpdateSearch(event.target.value)}
                        InputProps={{
                          startAdornment: (
                            <InputAdornment position="start">
                              <SearchIcon fontSize="small" />
                            </InputAdornment>
                          )
                        }}
                      />
                      <FormControl size="small" fullWidth>
                        <InputLabel>Sort By</InputLabel>
                        <Select
                          label="Sort By"
                          value={updateSort}
                          onChange={(event) => setUpdateSort(event.target.value)}
                        >
                          <MenuItem value="newest">Newest First</MenuItem>
                          <MenuItem value="oldest">Oldest First</MenuItem>
                        </Select>
                      </FormControl>
                    </Box>
                    <Stack spacing={0.8} sx={{ flex: 1, minHeight: 0, overflowY: 'auto' }}>
                      {timelineUpdates.slice(0, 8).map((update, index) => (
                        <Paper
                          key={`${update.id || update.timestamp || index}`}
                          variant="outlined"
                          onClick={() => setSelectedUpdateId(String(update.id || update._id || update.timestamp || update.createdAt))}
                          sx={(currentTheme) => {
                            const updateId = String(update.id || update._id || update.timestamp || update.createdAt);
                            const isActive = selectedUpdateId ? selectedUpdateId === updateId : index === 0;
                            return {
                            px: 1.1,
                            py: 0.95,
                            cursor: 'pointer',
                            borderColor: isActive ? 'primary.main' : 'divider',
                            bgcolor: isActive ? alpha(currentTheme.palette.primary.main, 0.06) : undefined,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 1,
                            minWidth: 0,
                            minHeight: 54,
                            transition: 'border-color 160ms ease, background-color 160ms ease, transform 160ms ease',
                            '&:hover': { borderColor: 'primary.main', transform: 'translateY(-1px)' }
                          };
                          }}
                        >
                          <Typography variant="body2" sx={{ minWidth: 0, fontWeight: 700, letterSpacing: 0.1, overflowWrap: 'anywhere' }}>
                            {formatShortDate(update.timestamp || update.createdAt || new Date().toISOString())}
                          </Typography>
                          <Chip
                            size="small"
                            label={update.type === 'created' ? 'Created' : 'Update'}
                            color={update.type === 'created' ? 'default' : 'primary'}
                            sx={{ height: 22, flexShrink: 0, '& .MuiChip-label': { px: 0.8, fontSize: 11 } }}
                          />
                        </Paper>
                      ))}
                    </Stack>
                  </Paper>

                  <Paper variant="outlined" sx={{ p: 1.5, display: 'flex', flexDirection: 'column', minHeight: { xs: 440, lg: 440 }, minWidth: 0, borderRadius: 2 }}>
                    <Box sx={{ pb: 1.2, mb: 1.2, borderBottom: 1, borderColor: 'divider' }}>
                      <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Drive Details & Actions</Typography>
                    </Box>
                    {!selectedUpdate ? (
                      <Typography variant="caption" color="text.secondary">Select an update from the middle column to view full content.</Typography>
                    ) : (
                      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, flex: 1, minHeight: 0, overflowY: 'auto' }}>
                        <Typography variant="subtitle1" sx={{ fontWeight: 700, overflowWrap: 'anywhere' }}>
                          {selectedUpdate.title || (selectedUpdate.type === 'created' ? 'Drive created' : 'Drive update')}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {formatDate(selectedUpdate.timestamp || selectedUpdate.createdAt)}
                        </Typography>
                        <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', wordBreak: 'break-word', fontWeight: 500 }}>
                          {selectedUpdate.description || selectedUpdate.content || '-'}
                        </Typography>
                        
                        <Box sx={{ mt: 'auto', pt: 2 }}>
                          <Box sx={{ display: 'flex', justifyContent: 'flex-start', flexWrap: 'wrap', gap: 0.75, mb: 1 }}>
                            <Chip
                              label={`Drive Type: ${formatDriveCategory(notification.driveCategory || notification.driveType || 'On-Campus')}`}
                              size="small"
                              variant="outlined"
                              sx={{ fontWeight: 700, fontSize: '0.72rem' }}
                            />
                            <Chip
                              label={`Gender: ${formatGenderEligibility(notification.eligibilityCriteria?.genderEligibility)}`}
                              size="small"
                              variant="outlined"
                              sx={{ fontWeight: 700, fontSize: '0.72rem' }}
                            />
                            <Chip
                              label={`Eligibility: CGPA ${notification.eligibilityCriteria?.minCGPA ?? notification.eligibilityCriteria?.minCgpa ?? 'N/A'}`}
                              size="small"
                              variant="outlined"
                              sx={{ fontWeight: 700, fontSize: '0.72rem' }}
                            />
                          </Box>
                          <Badge 
                            badgeContent={getPendingCount(notification.id)} 
                            color="error"
                            invisible={!hasUnreadMessages(notification.id)}
                            sx={{ 
                              '& .MuiBadge-badge': {
                                top: 5,
                                right: 5,
                                animation: hasUnreadMessages(notification.id) ? 'pulse-red 2s infinite' : 'none',
                                '@keyframes pulse-red': {
                                  '0%': { boxShadow: '0 0 0 0 rgba(211, 47, 47, 0.4)' },
                                  '70%': { boxShadow: '0 0 0 10px rgba(211, 47, 47, 0)' },
                                  '100%': { boxShadow: '0 0 0 0 rgba(211, 47, 47, 0)' }
                                }
                              }
                            }}
                          >
                            <Button 
                              variant="contained" 
                              color={hasUnreadMessages(notification.id) ? "error" : "info"}
                              size="small"
                              startIcon={<QuestionAnswerIcon />}
                              onClick={() => {
                                setUpdateTargetId(notification.id);
                                setChatOpen(true);
                              }}
                              sx={{ 
                                width: { xs: '100%', sm: 'auto' },
                                borderRadius: 2,
                                fontWeight: 700,
                                ...(hasUnreadMessages(notification.id) && {
                                  bgcolor: '#d32f2f',
                                  '&:hover': { bgcolor: '#b71c1c' }
                                })
                              }}
                            >
                              Resolve Queries
                            </Button>
                          </Badge>
                        </Box>
                      </Box>
                    )}
                  </Paper>
                </Box>
              )}
            </Box>
          </Collapse>
        </CardContent>
      </Card>
    );
  };

  // Table View Component
  const TableView = () => (
    <TableContainer component={Paper} sx={{ maxHeight: 600, ...elevatedSurfaceStyle(theme) }}>
      <Table stickyHeader>
        <TableHead>
          <TableRow>
            <TableCell sx={{ bgcolor: 'primary.main', color: 'primary.contrastText', fontWeight: 600, py: 1 }}>Company</TableCell>
            <TableCell sx={{ bgcolor: 'primary.main', color: 'primary.contrastText', fontWeight: 600, py: 1 }}>Position</TableCell>
            <TableCell sx={{ bgcolor: 'primary.main', color: 'primary.contrastText', fontWeight: 600, py: 1 }}>Job Type</TableCell>
            <TableCell sx={{ bgcolor: 'primary.main', color: 'primary.contrastText', fontWeight: 600, py: 1 }}>Drive Type</TableCell>
            <TableCell sx={{ bgcolor: 'primary.main', color: 'primary.contrastText', fontWeight: 600, py: 1 }}>Gender</TableCell>
            <TableCell sx={{ bgcolor: 'primary.main', color: 'primary.contrastText', fontWeight: 600, py: 1 }}>Salary</TableCell>
            <TableCell sx={{ bgcolor: 'primary.main', color: 'primary.contrastText', fontWeight: 600, py: 1 }}>Deadline</TableCell>
            <TableCell sx={{ bgcolor: 'primary.main', color: 'primary.contrastText', fontWeight: 600, py: 1 }}>Location</TableCell>
            <TableCell sx={{ bgcolor: 'primary.main', color: 'primary.contrastText', fontWeight: 600, py: 1 }}>Status</TableCell>
            <TableCell align="right" sx={{ bgcolor: 'primary.main', color: 'primary.contrastText', fontWeight: 600, py: 1 }}>Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {paginatedNotifications.map((notification) => {
            const statusUi = getDriveStatusPresentation(notification);
            const isRejected = Boolean(statusUi.emphasize);
            const isPending = !isRejected && normalizeStatus(notification?.status) === 'Pending Approval';
            return (
            <TableRow
              key={notification.id}
              hover
              sx={
                isRejected
                  ? {
                      borderLeft: `4px solid ${theme.palette.error.main}`,
                      bgcolor: alpha(theme.palette.error.main, 0.04),
                    }
                  : isPending
                    ? {
                        borderLeft: `4px solid ${theme.palette.warning.main}`,
                        bgcolor: alpha(theme.palette.warning.main, 0.04),
                      }
                    : undefined
              }
            >
              <TableCell>{notification.company}</TableCell>
              <TableCell>{notification.jobRole}</TableCell>
              <TableCell>{notification.jobType}</TableCell>
              <TableCell>{formatDriveCategory(notification.driveCategory || notification.driveType || 'On-Campus')}</TableCell>
              <TableCell>
                {Array.isArray(notification.eligibilityCriteria?.genderEligibility)
                  ? (notification.eligibilityCriteria.genderEligibility.length > 0 ? notification.eligibilityCriteria.genderEligibility.join(', ') : 'All Genders')
                  : (notification.eligibilityCriteria?.genderEligibility || 'All Genders')}
              </TableCell>
              <TableCell>{notification.salaryRange}</TableCell>
              <TableCell>{formatDate(notification.applicationDeadline)}</TableCell>
              <TableCell>{notification.location || 'N/A'}</TableCell>
              <TableCell>
                <Typography variant="body2" sx={{ fontWeight: 600, fontSize: '0.8rem' }}>
                  {normalizeStatus(notification.status)}
                </Typography>
              </TableCell>
              <TableCell align="right">
                <Tooltip title="View Details">
                  <IconButton
                    size="small"
                    onClick={() => handleViewDetails(notification)}
                  >
                    <VisibilityIcon />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Edit">
                  <IconButton
                    size="small"
                    onClick={() => handleEditDrive(notification)}
                  >
                    <EditIcon />
                  </IconButton>
                </Tooltip>
              </TableCell>
            </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableContainer>
  );

  if (isLoading) {
    return (
      <Box sx={{ ...pageBackgroundStyle(theme), ...pageShellSx, py: 6, display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
          <CircularProgress size={60} />
      </Box>
    );
  }

  return (
    <Box sx={{ ...pageBackgroundStyle(theme), ...pageShellSx }}>
      {/* Hero Section */}
      <Box sx={heroSectionStyle(theme)}>
        <Box sx={{ position: 'relative', zIndex: 1 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 3 }}>
              <Box
                sx={{
                  width: 80,
                  height: 80,
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  bgcolor: theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.2)' : 'rgba(255, 255, 255, 0.2)',
                  backdropFilter: 'blur(10px)',
                  border: theme.palette.mode === 'dark' ? '2px solid rgba(96, 165, 250, 0.3)' : '2px solid rgba(255, 255, 255, 0.3)'
                }}
              >
                <BusinessIcon sx={{ fontSize: 48, color: theme.palette.mode === 'dark' ? '#60A5FA' : '#fff' }} />
              </Box>
              <Box>
                <Typography
                  variant="h3"
                  sx={{
                    fontWeight: 800,
                    color: theme.palette.mode === 'dark' ? '#fff' : '#fff',
                    textShadow: theme.palette.mode === 'dark' ? '0 2px 10px rgba(0,0,0,0.3)' : '0 2px 10px rgba(0,0,0,0.2)',
                    mb: 1
                  }}
                >
                  Placement Drives
                </Typography>
                <Typography
                  variant="h6"
                  sx={{
                    color: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.95)',
                    fontWeight: 400
                  }}
                >
                  Browse, review, and manage placement drives
                </Typography>
                <Box sx={{ mt: 1.5, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  <Chip label={`Total: ${dashboardMetrics.total}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
                  <Chip label={`Active: ${dashboardMetrics.active}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
                  <Chip label={`Pending: ${dashboardMetrics.pending}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
                  <Chip label={`Closed: ${dashboardMetrics.closed}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
                  <Chip label={`Rejected: ${dashboardMetrics.rejected}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
                </Box>
              </Box>
            </Box>

            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => navigate(user?.role === 'cdc_director' ? '/director/create-job' : '/cdc/create-job')}
              aria-label="Create new drive"
              sx={{
                bgcolor: theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.9)' : 'rgba(255, 255, 255, 0.95)',
                color: theme.palette.mode === 'dark' ? '#0A0E1A' : 'primary.main',
                borderRadius: 2,
                textTransform: 'none',
                fontWeight: 700,
                px: 3,
                '&:hover': {
                  bgcolor: theme.palette.mode === 'dark' ? '#60A5FA' : '#fff',
                  transform: 'translateY(-2px)',
                  boxShadow: '0 8px 24px rgba(0, 0, 0, 0.15)'
                }
              }}
            >
              Create Drive
            </Button>
          </Box>
        </Box>
      </Box>

      <Box sx={{ pb: 6 }}>
        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}

        {/* Search and Advanced Filters */}
        {filterPanelOpen && (
        <Paper
          sx={{ p: 3, mb: 4, ...elevatedSurfaceStyle(theme) }}
        >
          {/* Filter Header */}
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2.5 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <FilterListIcon color="primary" sx={{ fontSize: 24 }} />
              <Typography variant="h6" fontWeight={600}>Filters</Typography>
              {activeFilterCount > 0 && (
                <Chip
                  label={`${activeFilterCount} active`}
                  size="small"
                  color="primary"
                  sx={{ fontWeight: 500 }}
                />
              )}
            </Box>
            {activeFilterCount > 0 && (
              <Button
                variant="outlined"
                size="small"
                startIcon={<ClearIcon />}
                onClick={handleClearFilters}
                sx={{ borderRadius: 1.5 }}
              >
                Clear All
              </Button>
            )}
          </Box>

          {/* Search Field - Full Width */}
          <TextField
            fullWidth
            placeholder="Search by company name, position, or location..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon />
                </InputAdornment>
              )
            }}
            sx={{
              mb: 3,
              '& .MuiOutlinedInput-root': {
                borderRadius: 2,
                bgcolor: theme.palette.mode === 'dark' ? 'rgba(10, 14, 26, 0.4)' : 'grey.50'
              }
            }}
          />

          {/* Filter Chips Grid */}
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 2 }}>
            {/* Status Filter */}
            <Box>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1, fontWeight: 600 }}>
                Status
              </Typography>
              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                {['All', 'Active', 'Pending Approval', 'Draft', 'Rejected', 'Closed'].map(status => (
                  <Chip
                    key={status}
                    label={status}
                    onClick={() => setStatusFilter(status)}
                    color={statusFilter === status ? 'primary' : 'default'}
                    variant={statusFilter === status ? 'filled' : 'outlined'}
                    size="small"
                    sx={{ fontSize: '0.75rem' }}
                  />
                ))}
              </Box>
            </Box>

            {/* Job Type Filter */}
            <Box>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1, fontWeight: 600 }}>
                Job Type
              </Typography>
              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                {uniqueJobTypes.map(type => (
                  <Chip
                    key={type}
                    label={type}
                    onClick={() => setJobTypeFilter(type)}
                    color={jobTypeFilter === type ? 'primary' : 'default'}
                    variant={jobTypeFilter === type ? 'filled' : 'outlined'}
                    size="small"
                    sx={{ fontSize: '0.75rem' }}
                  />
                ))}
              </Box>
            </Box>
          </Box>
        </Paper>
        )}

        {/* Controls - Sort and View Mode */}
        <Box sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          mb: 3,
          flexWrap: 'wrap',
          gap: 2
        }}>
          <Typography variant="body1" color="text.secondary">
            {filteredNotifications.length === 0
              ? 'Showing 0 drives'
              : `Showing ${(page - 1) * itemsPerPage + 1}-${Math.min(page * itemsPerPage, filteredNotifications.length)} of ${filteredNotifications.length} drives`}
          </Typography>

          <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
            {/* Filter Button */}
            <Button
              variant={filterPanelOpen ? 'contained' : 'outlined'}
              startIcon={<FilterListIcon />}
              onClick={() => setFilterPanelOpen(!filterPanelOpen)}
              sx={{
                textTransform: 'none',
                fontWeight: 600,
                borderColor: 'primary.main',
                color: filterPanelOpen ? '#fff' : 'primary.main',
                backgroundColor: filterPanelOpen ? 'primary.main' : 'transparent',
                '&:hover': {
                  backgroundColor: filterPanelOpen ? 'primary.dark' : 'action.hover',
                  borderColor: 'primary.main'
                }
              }}
            >
              Filters
              {activeFilterCount > 0 && (
                <Chip
                  label={activeFilterCount}
                  size="small"
                  sx={{
                    ml: 1,
                    height: 20,
                    bgcolor: filterPanelOpen ? 'rgba(255,255,255,0.3)' : 'primary.light',
                    color: filterPanelOpen ? '#fff' : 'primary.main',
                    fontWeight: 700
                  }}
                />
              )}
            </Button>

            {/* Sort Button */}
            <Box>
              <Button
                variant="outlined"
                onClick={handleSortClick}
                endIcon={<KeyboardArrowDownIcon />}
                sx={{
                  minWidth: 200,
                  justifyContent: 'space-between',
                  textTransform: 'none',
                  fontWeight: 600,
                  borderColor: 'primary.main',
                  color: 'primary.main'
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  {sortOptions.find(opt => opt.value === sortBy)?.icon}
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    Sort By | {sortOptions.find(opt => opt.value === sortBy)?.label}
                  </Typography>
                </Box>
              </Button>

              <Popover
                open={Boolean(sortAnchor)}
                anchorEl={sortAnchor}
                onClose={handleSortClose}
                anchorOrigin={{
                  vertical: 'bottom',
                  horizontal: 'left',
                }}
                transformOrigin={{
                  vertical: 'top',
                  horizontal: 'left',
                }}
                sx={{ mt: 1 }}
              >
                <Paper sx={{ p: 2, minWidth: 300, ...elevatedSurfaceStyle(theme) }}>
                  <Box sx={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, 1fr)',
                    gap: 1.5
                  }}>
                    {sortOptions.map((option) => {
                      const isActive = sortBy === option.value;
                      return (
                        <Button
                          key={option.value}
                          onClick={() => handleSortSelect(option.value)}
                          variant={isActive ? 'contained' : 'outlined'}
                          sx={{
                            height: 70,
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'center',
                            alignItems: 'center',
                            gap: 0.5,
                            textTransform: 'none',
                            bgcolor: isActive ? 'primary.main' : 'transparent',
                            color: isActive ? 'white' : 'text.primary',
                            borderColor: isActive ? 'primary.main' : 'divider',
                            '&:hover': {
                              bgcolor: isActive ? 'primary.dark' : 'action.hover',
                              borderColor: isActive ? 'primary.dark' : 'primary.main',
                            }
                          }}
                        >
                          <Box sx={{
                            color: isActive ? 'white' : option.color,
                            display: 'flex',
                            alignItems: 'center'
                          }}>
                            {option.icon}
                          </Box>
                          <Typography variant="body2" sx={{ fontWeight: 700, fontSize: '0.875rem' }}>
                            {option.label}
                          </Typography>
                          <Typography variant="caption" sx={{ fontSize: '0.7rem', opacity: 0.9 }}>
                            {option.sublabel}
                          </Typography>
                        </Button>
                      );
                    })}
                  </Box>
                </Paper>
              </Popover>
            </Box>

            {/* View Mode Toggle */}
            <ToggleButtonGroup
              value={viewMode}
              exclusive
              onChange={(e, newMode) => newMode && setViewMode(newMode)}
              size="small"
            >
              <ToggleButton value="list">
                <Tooltip title="Card View">
                  <ViewList />
                </Tooltip>
              </ToggleButton>
              <ToggleButton value="table">
                <Tooltip title="Table View">
                  <TableChart />
                </Tooltip>
              </ToggleButton>
            </ToggleButtonGroup>
          </Box>
        </Box>

        {/* Drives List */}
        {filteredNotifications.length === 0 ? (
          <EmptyState
            icon="assignment"
            title={searchQuery ? "No Drives Found" : "No Drives Created"}
            message={searchQuery ? "No placement drives match your search. Try adjusting your filters." : "Create a new placement drive to get started."}
          />
        ) : viewMode === 'list' ? (
          paginatedNotifications.map(notification => (
            <JobCard key={notification.id} notification={notification} />
          ))
        ) : (
          <TableView />
        )}

        {filteredNotifications.length > itemsPerPage && (
          <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3 }}>
            <Pagination
              count={totalPages}
              page={page}
              onChange={(_event, nextPage) => setPage(nextPage)}
              color="primary"
              size="large"
            />
          </Box>
        )}
      </Box>

      <Dialog open={updateDialogOpen} onClose={() => setUpdateDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Post Drive Update</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="Update Title"
              fullWidth
              value={updateTitle}
              onChange={(e) => setUpdateTitle(e.target.value)}
            />
            <FormControl fullWidth>
              <InputLabel>Update Type</InputLabel>
              <Select
                value={updateType}
                label="Update Type"
                onChange={(e) => setUpdateType(e.target.value)}
              >
                <MenuItem value="announcement">Announcement</MenuItem>
                <MenuItem value="deadline_change">Deadline Change</MenuItem>
                <MenuItem value="status_change">Status Change</MenuItem>
                <MenuItem value="result">Result</MenuItem>
              </Select>
            </FormControl>
            <TextField
              label="Update Description"
              fullWidth
              multiline
              minRows={4}
              value={updateDescription}
              onChange={(e) => setUpdateDescription(e.target.value)}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setUpdateDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handlePostUpdate}>Post Update</Button>
        </DialogActions>
      </Dialog>
      {/* Query Dialog for CDC */}
      <CoordinatorQueryDialog 
        open={chatOpen} 
        onClose={() => setChatOpen(false)} 
        drive={notifications.find(n => n.id === updateTargetId)} 
      />

      <FinalResultsDialog
        open={finalResultsOpen}
        onClose={() => {
          setFinalResultsOpen(false);
          setFinalResultsDrive(null);
          setFinalResultsRows([]);
        }}
        drive={finalResultsDrive || {}}
        rows={finalResultsRows}
        allowDownload
        loading={finalResultsLoading}
      />

      
      <Dialog
        open={Boolean(proofPreview?.open)}
        onClose={() => {
          if (proofPreview?.revokeUrl) {
            try { URL.revokeObjectURL(proofPreview.revokeUrl); } catch (_) { /* ignore */ }
          }
          setProofPreview({ open: false, url: '', name: '', note: '', refId: '' });
        }}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: 700 }}>External application proof — {proofPreview?.name || 'Student'}</DialogTitle>
        <DialogContent>
          <Stack spacing={1.5} sx={{ mt: 0.5 }}>
            {proofPreview?.refId ? (
              <Typography variant="body2"><strong>Ref ID:</strong> {proofPreview.refId}</Typography>
            ) : null}
            {proofPreview?.note ? (
              <Typography variant="body2"><strong>Note:</strong> {proofPreview.note}</Typography>
            ) : null}
            {proofPreview?.url ? (
              <Box
                component="img"
                src={proofPreview.url}
                alt="Application proof"
                sx={{ width: '100%', maxHeight: 480, objectFit: 'contain', borderRadius: 1, border: 1, borderColor: 'divider' }}
              />
            ) : (
              <Typography variant="body2" color="text.secondary">No proof image available.</Typography>
            )}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => {
              if (proofPreview?.revokeUrl) {
                try { URL.revokeObjectURL(proofPreview.revokeUrl); } catch (_) { /* ignore */ }
              }
              setProofPreview({ open: false, url: '', name: '', note: '', refId: '' });
            }}
          >
            Close
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={importDialogOpen} onClose={() => !importLoading && setImportDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Import students CSV</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <Alert severity="info">
              Paste CSV with header `rollNo,email,status,round`. Matching uses Roll No then Email. Use Export first, edit rounds, then Import.
            </Alert>
            {isExternalDrive(getDriveById(importTargetId)) && (
            <FormControl fullWidth size="small">
              <InputLabel>List type</InputLabel>
              <Select
                value={importListType}
                label="List type"
                onChange={(e) => setImportListType(e.target.value)}
              >
                <MenuItem value="applicants">Applicants</MenuItem>
                <MenuItem value="shortlist">Shortlist</MenuItem>
                <MenuItem value="round_update">Round update</MenuItem>
                <MenuItem value="selected">Final selected</MenuItem>
                <MenuItem value="rejected">Rejected</MenuItem>
              </Select>
            </FormControl>
            )}
            <TextField
              label="CSV content"
              value={importCsvText}
              onChange={(e) => setImportCsvText(e.target.value)}
              fullWidth
              multiline
              minRows={8}
              placeholder="rollNo,email,status,round"
            />          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setImportDialogOpen(false)} disabled={importLoading}>Cancel</Button>
          <Button variant="contained" onClick={handleImportSubmit} disabled={importLoading}>
            {importLoading ? 'Importing…' : 'Import & reconcile'}
          </Button>
        </DialogActions>
      </Dialog>

    </Box>
  );
};

export default ViewJobNotifications;
