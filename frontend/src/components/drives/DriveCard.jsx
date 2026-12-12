import { useEffect, useMemo, useState } from 'react';
import { Card, CardContent, Typography, Chip, Button, Box, Stack, Divider, Grid, Paper, FormControl, InputLabel, Select, MenuItem, TextField, InputAdornment, Pagination, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, IconButton, Tooltip, Dialog, DialogTitle, DialogContent, DialogActions, RadioGroup, FormControlLabel, Radio, Badge, Link, Collapse } from '@mui/material';
import { Business, LocationOn, CalendarToday, CheckCircle, Cancel, People, Visibility, Send, School, ExpandMore, ExpandLess, Search, Download, Description, QuestionAnswer as QuestionAnswerIcon, NotificationsActive as UnreadIcon } from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { formatDate, formatDateShort } from '../../utils/dateFormatter';
import { BRANCHES } from '../../utils/constants';
import { checkEligibility } from '../../utils/eligibilityChecker';
import { studentService } from '../../services/studentService';
import { driveService } from '../../services/driveService';
import { documentService } from '../../services/documentService';
import queryService from '../../services/queryService';
import ApplyModal from './ApplyModal';
import ExternalConfirmModal from './ExternalConfirmModal';
import QueryChatDialog from './QueryChatDialog';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { elevatedSurfaceStyle, interactiveLiftStyle, PAGE_CONTENT_MAX_WIDTH } from '../../theme/designSystem';
import { getAppUrl } from '../../config/apiBase';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import ExcelJS from 'exceljs';

const DriveCard = ({ drive, appliedDrives = [], applications = [], viewMode = 'grid', isExpanded = false, onToggle }) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [externalConfirmOpen, setExternalConfirmOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [liveViewedCount, setLiveViewedCount] = useState(null);
  const isExternalDrive = String(drive?.applyType || '').toUpperCase() === 'EXTERNAL';
  const displayCompanyName = String(drive?.company || '')
    .replace(/\s*\(External\)\s*$/i, '')
    .trim();
  const externalChipSx = {
    height: 20,
    bgcolor: '#F5C542',
    color: '#111111',
    fontWeight: 700,
    border: 'none',
    '& .MuiChip-label': { px: 0.85, color: '#111111', fontWeight: 700 },
  };
  const isDeadlinePassed = (() => {
    if (drive?.isExpired) return true;
    const raw = drive?.deadline || drive?.applicationDeadline || drive?.driveDate;
    if (!raw) return false;
    const dt = new Date(raw);
    if (Number.isNaN(dt.getTime())) return false;
    const end = new Date(dt);
    end.setHours(23, 59, 59, 999);
    return Date.now() > end.getTime();
  })();
  const deadlineDisableReason = 'Application deadline has passed. You can no longer apply to this drive.';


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

  const driveTypeLabel = drive.driveCategory || drive.driveType || '—';
  const genderLabel = formatGenderEligibility(drive.eligibilityCriteria?.genderEligibility);

  const renderDetailsWithLinks = (text) => {
    const content = String(text || '');
    const urlPattern = /(https?:\/\/[^\s<>")\]]+)/g;
    const segments = [];
    let lastIndex = 0;
    let match;

    while ((match = urlPattern.exec(content)) !== null) {
      if (match.index > lastIndex) {
        segments.push(content.slice(lastIndex, match.index));
      }

      const url = match[0];
      segments.push(
        <Link
          key={`${match.index}-${url}`}
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          underline="always"
          sx={{ wordBreak: 'break-word', fontWeight: 700 }}
        >
          {url}
        </Link>
      );
      lastIndex = match.index + url.length;
    }

    if (lastIndex < content.length) {
      segments.push(content.slice(lastIndex));
    }

    return segments.length > 0 ? segments : content;
  };

  // Fetch chat history to show unread/reply status
  const { data: chatData } = useQuery({
    queryKey: ['student-chat-history', drive.id],
    queryFn: async () => {
      const res = await queryService.getStudentChatHistory(drive.id);
      return res.data || null;
    },
    enabled: !!drive.id,
    refetchInterval: 30000,
    staleTime: 10000
  });

  const chatHistory = useMemo(() => chatData?.messages || [], [chatData]);

  const hasNewReply = useMemo(() => {
    // 1. Both users must have participated (at least 2 messages)
    // OR at least one message exists.
    // 2. The LATEST message must be from the OTHER person (the coordinator).
    // 3. The current user (student) has not marked it as 'read' yet.
    if (!chatHistory || chatHistory.length === 0) return false;
    
    const lastMessage = chatHistory[chatHistory.length - 1];
    
    // Check if the last message is from a CDC member and status is NOT read
    const isUnreadReply = lastMessage.sender_role === 'cdc_member' && chatData?.status !== 'read';
    
    return isUnreadReply;
  }, [chatHistory, chatData]);

  const [hasSyncedViewCount, setHasSyncedViewCount] = useState(false);
  const [studentSearch, setStudentSearch] = useState('');
  const [studentFilter, setStudentFilter] = useState('all');
  const [studentSort, setStudentSort] = useState('name');
  const [listBranchFilter, setListBranchFilter] = useState('All');
  const [listSectionFilter, setListSectionFilter] = useState('All');
  const [listStudentSort, setListStudentSort] = useState('nameAsc');
  const [studentPage, setStudentPage] = useState(1);
  const [updateSearch, setUpdateSearch] = useState('');
  const [updateSort, setUpdateSort] = useState('newest');
  const [selectedTimelineId, setSelectedTimelineId] = useState('');
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [exportFormat, setExportFormat] = useState('pdf');
  const [isExporting, setIsExporting] = useState(false);

  // Fetch student profile once; React Query will cache across cards
  const { data: profile } = useQuery({
    queryKey: ['student-profile'],
    queryFn: studentService.getProfile,
  });

  const isApplied = appliedDrives?.some(id => id === drive.id);

  // Check eligibility with full profile fields (gender/years/backlogs)
  const student = {
    branch: profile?.branch,
    cgpa: profile?.cgpa,
    backlogs: profile?.backlogs ?? profile?.totalBacklogs ?? 0,
    activeBacklogs: profile?.activeBacklogs ?? 0,
    year: profile?.currentYear || profile?.year,
    currentYear: profile?.currentYear || profile?.year,
    gender: profile?.gender || profile?.sex,
    sex: profile?.sex || profile?.gender,
    rollNumber: profile?.rollNo || profile?.rollNumber || profile?.rollno,
    rollNo: profile?.rollNo || profile?.rollNumber || profile?.rollno,
  };

  const eligibility = checkEligibility(student, drive.eligibilityCriteria);

  const eligibleCount = drive.transparencyMetrics?.eligibleCount || 0;
  const viewedCount = liveViewedCount ?? (drive.transparencyMetrics?.viewCount ?? drive.transparencyMetrics?.viewedCount ?? 0);
  const appliedCount = drive.transparencyMetrics?.appliedCount || 0;

  const { data: eligibleStudentsData, isFetching: isEligibleStudentsLoading } = useQuery({
    queryKey: ['drive-eligible-students', drive.id],
    queryFn: () => driveService.getEligibleStudents(drive.id),
    enabled: viewMode === 'list' && Boolean(drive?.id)
  });

  const { data: driveUpdatesData, isFetching: isDriveUpdatesLoading } = useQuery({
    queryKey: ['drive-updates', drive.id],
    queryFn: () => driveService.getDriveUpdates(drive.id),
    enabled: isExpanded && viewMode === 'list'
  });

  const { data: driveDocumentsData } = useQuery({
    queryKey: ['drive-documents', drive.id],
    queryFn: () => documentService.getDocumentsForDrive(drive.id),
    enabled: isExpanded && viewMode === 'list' && Boolean(drive?.id)
  });

  const { data: myDocumentsData } = useQuery({
    queryKey: ['student-documents'],
    queryFn: documentService.getMyDocuments,
    enabled: isExpanded && viewMode === 'list'
  });

  const eligibleStudents = Array.isArray(eligibleStudentsData?.students) ? eligibleStudentsData.students : [];
  const driveDocuments = Array.isArray(driveDocumentsData) ? driveDocumentsData : [];
  const myDocuments = Array.isArray(myDocumentsData) ? myDocumentsData : [];
  const ownResumeForDrive = useMemo(() => {
    const resumeDocs = driveDocuments.filter((doc) => {
      const type = String(doc.documentType || '').toLowerCase();
      return type.includes('resume') || type.includes('cv');
    });
    if (resumeDocs.length === 0) return null;
    return [...resumeDocs].sort((a, b) => {
      const aTime = a.uploadedAt ? new Date(a.uploadedAt).getTime() : 0;
      const bTime = b.uploadedAt ? new Date(b.uploadedAt).getTime() : 0;
      return bTime - aTime;
    })[0];
  }, [driveDocuments]);

  const ownResumeAny = useMemo(() => {
    const resumeDocs = myDocuments.filter((doc) => {
      const type = String(doc.documentType || '').toLowerCase();
      return type.includes('resume') || type.includes('cv');
    });

    if (resumeDocs.length === 0) return null;
    return [...resumeDocs].sort((a, b) => {
      const aTime = a.uploadedAt ? new Date(a.uploadedAt).getTime() : 0;
      const bTime = b.uploadedAt ? new Date(b.uploadedAt).getTime() : 0;
      return bTime - aTime;
    })[0];
  }, [myDocuments]);

  // For applied student: use drive resume first, fallback to latest own resume.
  const ownResumeDocument = ownResumeForDrive || ownResumeAny;

  const criteriaBranches = useMemo(() => {
    const rawBranches = drive.eligibilityCriteria?.branches;
    let list = [];
    if (Array.isArray(rawBranches)) {
      list = rawBranches.map((branch) => String(branch || '').trim()).filter(Boolean);
    } else if (typeof rawBranches === 'string') {
      list = rawBranches.split(',').map((branch) => branch.trim()).filter(Boolean);
    }
    // Dedupe (e.g. CSM appearing twice after legacy AIML aliasing)
    const seen = new Set();
    return list.filter((branch) => {
      const key = branch.toUpperCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [drive.eligibilityCriteria?.branches]);

  const criteriaBranchSet = useMemo(() => {
    return new Set(criteriaBranches.map((branch) => branch.toUpperCase()));
  }, [criteriaBranches]);

  // Department-wise metrics for eligible students (filtered by job criteria branches)
  const deptWiseEligible = useMemo(() => {
    const deptMap = {};

    eligibleStudents.forEach((student) => {
      const studentBranch = (student.branch || '').toUpperCase();
      // Only count if branch matches job criteria
      if (criteriaBranchSet.size === 0 || criteriaBranchSet.has(studentBranch)) {
        const dept = student.branch || 'Other';
        deptMap[dept] = (deptMap[dept] || 0) + 1;
      }
    });
    return deptMap;
  }, [eligibleStudents, criteriaBranchSet]);

  // Department-wise metrics for viewed using deterministic distribution.
  // When expanded, reserve one view for the current student's branch (unique viewer behavior).
  const deptWiseViewed = useMemo(() => {
    const totalEligible = Object.values(deptWiseEligible).reduce((sum, count) => sum + count, 0);
    if (totalEligible === 0 || viewedCount === 0) return {};

    const deptMap = {};
    const deptEntries = Object.entries(deptWiseEligible);
    const studentBranch = (profile?.branch || '').trim();
    const canAssignStudentBranch = isExpanded && Boolean(studentBranch) && deptWiseEligible[studentBranch] > 0;

    const reservedForStudentBranch = canAssignStudentBranch && viewedCount > 0 ? 1 : 0;
    const distributableViews = Math.max(0, viewedCount - reservedForStudentBranch);

    let allocated = 0;
    deptEntries.forEach(([dept, count], index) => {
      const exactShare = (count / totalEligible) * distributableViews;
      const assigned = index === deptEntries.length - 1
        ? Math.max(0, distributableViews - allocated)
        : Math.floor(exactShare);
      deptMap[dept] = assigned;
      allocated += assigned;
    });

    if (reservedForStudentBranch) {
      deptMap[studentBranch] = (deptMap[studentBranch] || 0) + 1;
    }

    return deptMap;
  }, [deptWiseEligible, viewedCount, isExpanded, profile?.branch]);

  // Department-wise metrics for applied (from hasApplied flag)
  const deptWiseApplied = useMemo(() => {
    const deptMap = {};
    eligibleStudents.forEach((student) => {
      const studentBranch = (student.branch || '').toUpperCase();
      if (student.hasApplied && (criteriaBranchSet.size === 0 || criteriaBranchSet.has(studentBranch))) {
        const dept = student.branch || 'Other';
        deptMap[dept] = (deptMap[dept] || 0) + 1;
      }
    });
    return deptMap;
  }, [eligibleStudents, criteriaBranchSet]);

  // Get department columns: include all criteria branches plus detected eligible branches.
  const allDepartments = useMemo(() => {
    const merged = new Set();
    criteriaBranches.forEach((branch) => merged.add(branch));
    Object.keys(deptWiseEligible).sort().forEach((branch) => merged.add(branch));
    return Array.from(merged);
  }, [deptWiseEligible, criteriaBranches]);

  // Create table-ready data structure
  const metricsTableData = useMemo(() => {
    return {
      eligible: {
        label: 'Eligible',
        data: allDepartments.reduce((acc, dept) => {
          acc[dept] = deptWiseEligible[dept] || 0;
          return acc;
        }, {}),
        total: Object.values(deptWiseEligible).reduce((sum, count) => sum + count, 0)
      },
      viewed: {
        label: 'Viewed',
        data: allDepartments.reduce((acc, dept) => {
          acc[dept] = deptWiseViewed[dept] || 0;
          return acc;
        }, {}),
        total: Object.values(deptWiseViewed).reduce((sum, count) => sum + count, 0)
      },
      applied: {
        label: 'Applied',
        data: allDepartments.reduce((acc, dept) => {
          acc[dept] = deptWiseApplied[dept] || 0;
          return acc;
        }, {}),
        total: Object.values(deptWiseApplied).reduce((sum, count) => sum + count, 0)
      }
    };
  }, [allDepartments, deptWiseEligible, deptWiseViewed, deptWiseApplied]);

  const normalizedUpdates = useMemo(() => {
    const source = Array.isArray(driveUpdatesData) ? driveUpdatesData : (Array.isArray(drive?.updates) ? drive.updates : []);

    return source
      .map((update, index) => {
        const updateId = update?.id || update?._id || `local-update-${index}`;
        const createdAt = update?.createdAt || update?.timestamp || null;
        const content = update?.content || update?.description || '';
        const title = update?.title || '';

        return {
          id: String(updateId),
          createdAt,
          content,
          title,
          label: createdAt ? new Date(createdAt).toLocaleDateString('en-GB') : `Update ${index + 1}`
        };
      })
      .sort((a, b) => {
        const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return bTime - aTime;
      });
  }, [driveUpdatesData, drive?.updates]);

  const filteredSortedUpdates = useMemo(() => {
    const search = updateSearch.trim().toLowerCase();
    const filtered = normalizedUpdates.filter((item) => {
      if (!search) return true;
      return (item.title || '').toLowerCase().includes(search) || (item.content || '').toLowerCase().includes(search);
    });

    return [...filtered].sort((a, b) => {
      const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return updateSort === 'oldest' ? aTime - bTime : bTime - aTime;
    });
  }, [normalizedUpdates, updateSearch, updateSort]);

  const filteredAndSortedStudents = useMemo(() => {
    const search = studentSearch.trim().toLowerCase();
    const filtered = eligibleStudents.filter((studentRow) => {
      const matchesSearch = !search
        || (studentRow.name || '').toLowerCase().includes(search)
        || (studentRow.rollno || '').toLowerCase().includes(search);
      if (!matchesSearch) return false;

      if (studentFilter === 'applied') return !!studentRow.hasApplied || !!studentRow.isCurrentUser;
      if (studentFilter === 'not-applied') return !studentRow.hasApplied;
      return true;
    });

    const sorted = [...filtered].sort((a, b) => {
      if (!!a.isCurrentUser !== !!b.isCurrentUser) return a.isCurrentUser ? -1 : 1;
      if (!!a.hasApplied !== !!b.hasApplied) return a.hasApplied ? -1 : 1;
      if (studentSort === 'rollno') return (a.rollno || '').localeCompare(b.rollno || '');
      if (studentSort === 'branch') return (a.branch || '').localeCompare(b.branch || '');
      if (studentSort === 'status') return Number(!!b.hasApplied) - Number(!!a.hasApplied);
      return (a.name || '').localeCompare(b.name || '');
    });

    return sorted;
  }, [eligibleStudents, studentSearch, studentFilter, studentSort]);

  const listBranchOptions = useMemo(
    () => ['All', ...Array.from(new Set(eligibleStudents.map((studentRow) => studentRow.branch).filter(Boolean))).sort()],
    [eligibleStudents]
  );
  const listSectionOptions = useMemo(
    () => ['All', ...Array.from(new Set(eligibleStudents.map((studentRow) => studentRow.section).filter(Boolean))).sort()],
    [eligibleStudents]
  );
  const listStudents = useMemo(() => {
    const filtered = filteredAndSortedStudents.filter((studentRow) => (
      (listBranchFilter === 'All' || studentRow.branch === listBranchFilter)
      && (listSectionFilter === 'All' || studentRow.section === listSectionFilter)
    ));

    return [...filtered].sort((a, b) => {
      if (!!a.isCurrentUser !== !!b.isCurrentUser) return a.isCurrentUser ? -1 : 1;
      if (!!a.hasApplied !== !!b.hasApplied) return a.hasApplied ? -1 : 1;

      switch (listStudentSort) {
        case 'nameDesc':
          return String(b.name || '').localeCompare(String(a.name || ''));
        case 'regAsc':
          return String(a.rollno || '').localeCompare(String(b.rollno || ''));
        case 'regDesc':
          return String(b.rollno || '').localeCompare(String(a.rollno || ''));
        case 'nameAsc':
        default:
          return String(a.name || '').localeCompare(String(b.name || ''));
      }
    });
  }, [filteredAndSortedStudents, listBranchFilter, listSectionFilter, listStudentSort]);

  const rowsPerPage = 5;
  const paginatedStudents = listStudents.slice((studentPage - 1) * rowsPerPage, studentPage * rowsPerPage);
  const emptyStudentRows = Math.max(0, rowsPerPage - paginatedStudents.length);

  const createdTimelineDate = drive.postedDate || drive.driveDate || drive.deadline;
  const timelineItems = useMemo(() => {
    const createdItem = {
      id: 'created',
      kind: 'created',
      createdAt: createdTimelineDate,
      label: createdTimelineDate ? new Date(createdTimelineDate).toLocaleDateString('en-GB') : 'N/A'
    };

    const updateItems = filteredSortedUpdates.map((item, index) => ({
      ...item,
      kind: 'update',
      label: `${item.createdAt ? new Date(item.createdAt).toLocaleDateString('en-GB') : `Update ${index + 1}`}`
    }));

    if (updateSort === 'oldest') {
      return [createdItem, ...updateItems];
    }

    return [...updateItems, createdItem];
  }, [createdTimelineDate, filteredSortedUpdates, updateSort]);

  const selectedTimelineItem = timelineItems.find((item) => item.id === selectedTimelineId) || timelineItems[0] || null;
  const detailsContent = selectedTimelineItem?.kind === 'update'
    ? (selectedTimelineItem.content || 'No content available for this update.')
    : (drive.description || 'No job description available.');

  useEffect(() => {
    setLiveViewedCount(null);
    setHasSyncedViewCount(false);
  }, [drive.id]);

  useEffect(() => {
    if (viewMode !== 'list' || !isExpanded || hasSyncedViewCount) {
      return;
    }

    let cancelled = false;

    const syncViewMetric = async () => {
      try {
        const latestDrive = await driveService.getDriveById(drive.id);
        const latestCount = latestDrive?.transparencyMetrics?.viewCount ?? latestDrive?.transparencyMetrics?.viewedCount;

        if (!cancelled && typeof latestCount === 'number') {
          setLiveViewedCount(latestCount);
          queryClient.invalidateQueries(['drives']);
        }
      } catch {
        // Keep current metric if sync fails.
      } finally {
        if (!cancelled) {
          setHasSyncedViewCount(true);
        }
      }
    };

    syncViewMetric();

    return () => {
      cancelled = true;
    };
  }, [viewMode, isExpanded, hasSyncedViewCount, drive.id, queryClient]);

  useEffect(() => {
    if (!isExpanded) {
      setSelectedTimelineId('');
      setStudentPage(1);
      return;
    }

    if (isDriveUpdatesLoading) {
      return;
    }

    if (timelineItems.length === 0) {
      setSelectedTimelineId('created');
      return;
    }

    const hasCurrent = selectedTimelineId && timelineItems.some((item) => item.id === selectedTimelineId);
    if (!hasCurrent) {
      setSelectedTimelineId(timelineItems[0].id);
    }
  }, [isExpanded, timelineItems, selectedTimelineId, isDriveUpdatesLoading, updateSort]);

  const createdDateDisplay = formatDate(drive.postedDate || drive.driveDate || drive.deadline);
  const updatedDateDisplay = normalizedUpdates[0]?.createdAt
    ? formatDate(normalizedUpdates[0].createdAt)
    : formatDate(drive.updatedAt || drive.postedDate || drive.driveDate || drive.deadline);

  const eligibleBranches = (criteriaBranches.length > 0 && !criteriaBranches.includes('__ALL__'))
    ? criteriaBranches.join(', ')
    : Object.values(BRANCHES).join(', ');

  const minCgpa = drive.eligibilityCriteria?.minCGPA ?? drive.eligibilityCriteria?.minCgpa ?? drive.eligibilityCriteria?.cgpa ?? null;
  const hasMinCgpa = minCgpa !== null && minCgpa !== undefined && minCgpa !== '';
  const contactName = drive.contactPerson?.name || drive.contactName || 'N/A';
  const contactEmail = drive.contactPerson?.email || drive.contactEmail || 'N/A';
  const contactPhone = drive.contactPerson?.phone || drive.contactPhone || 'N/A';
  const contactRole = drive.contactPerson?.role || drive.contactDesignation || '';
  const deadlineDisplay = formatDateShort(drive.deadline || drive.driveDate);

  // Get primary location
  const primaryLocation = Array.isArray(drive.location) ? drive.location[0] : drive.location;
  const locationCount = Array.isArray(drive.location) ? drive.location.length : 1;

  // Application mutation - Fixed to use correct endpoint
  const applyMutation = useMutation({
    mutationFn: ({ driveId, ...applicationData }) => driveService.applyToDrive(driveId, applicationData),
    onSuccess: async (data) => {
      toast.success('Application submitted successfully!');
      setApplyModalOpen(false);

      // Refetch queries immediately to ensure fresh data BEFORE redirect
      const driveId = data?.driveId || drive?.id;
      
      // Use Promise.all to wait for all refetches to complete
      await Promise.all([
        queryClient.refetchQueries({ queryKey: ['myApplications'] }),
        queryClient.refetchQueries({ queryKey: ['applicationStats'] }),
        queryClient.refetchQueries({ queryKey: ['drives'] }),
      ]);

      // Redirect to My Applications with drive param to auto-expand AFTER data is fetched
      if (driveId) {
        navigate(`/student/applications?openDrive=${driveId}`, { replace: true });
      }
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to submit application');
    }
  });

  const externalRedirectMutation = useMutation({
    mutationFn: (driveId) => driveService.logExternalRedirect(driveId),
    onError: (error) => {
      toast.error(error.message || 'Failed to log company-site redirect');
    },
  });

  const externalConfirmMutation = useMutation({
    mutationFn: ({ driveId, ...payload }) => driveService.confirmExternalApplication(driveId, payload),
    onSuccess: async (data) => {
      setExternalConfirmOpen(false);
      const status = data?.data?.currentStatus || '';
      if (status === 'DISMISSED') {
        toast.success('Marked as not applying');
      } else if (status === 'LINK_CLICKED_PENDING') {
        toast('Come back and confirm after you finish on the company site');
      } else {
        toast.success('External application confirmed in HireHub');
      }
      await Promise.all([
        queryClient.refetchQueries({ queryKey: ['myApplications'] }),
        queryClient.refetchQueries({ queryKey: ['applicationStats'] }),
        queryClient.refetchQueries({ queryKey: ['drives'] }),
      ]);
      if (status === 'SELF_REPORTED_APPLIED' || status === 'PROOF_SUBMITTED' || status === 'COMPANY_CONFIRMED') {
        navigate(`/student/applications?openDrive=${drive.id}`, { replace: true });
      }
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to save confirmation');
    },
  });

  const handleApply = () => {
    setApplyModalOpen(true);
  };

  const handleExternalApply = async () => {
    const url = (drive.externalApplyUrl || '').trim();
    if (!url) {
      toast.error('Company application URL is missing for this drive');
      return;
    }
    let openUrl = url;
    try {
      const res = await externalRedirectMutation.mutateAsync(drive.id);
      openUrl =
        res?.data?.trackedExternalUrl ||
        res?.data?.externalApplyUrl ||
        url;
    } catch {
      // still open the link so student can apply; track may fail offline
    }
    window.open(openUrl, '_blank', 'noopener,noreferrer');
    setExternalConfirmOpen(true);
  };

  const handleConfirmApply = (applicationData) => {
    applyMutation.mutate(applicationData);
  };

  const externalTrackStatus = (() => {
    const app = applications?.find((a) => a.driveId === drive.id);
    return app?.externalTrackStatus || null;
  })();

  const rollHint = user?.rollNo || user?.rollNumber || '';

  const handleToggleExpansion = () => {
    if (onToggle) {
      onToggle(drive.id);
    }
  };

  const handlePreviewResume = async (documentId) => {
    try {
      const response = await documentService.downloadDocument(documentId, { raw: true });
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const previewWindow = window.open(url, '_blank', 'noopener,noreferrer');

      if (!previewWindow) {
        URL.revokeObjectURL(url);
        toast.error('Popup blocked. Please allow popups to preview resume.');
        return;
      }

      // Release the blob URL after preview window has enough time to load it.
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (error) {
      toast.error(error.message || 'Failed to open resume preview');
    }
  };

  const handleExportDriveData = async () => {
    setIsExporting(true);
    try {
      const getLogoDataUrl = async () => {
        try {
          const response = await fetch(`${import.meta.env.BASE_URL}logo.png`);
          if (!response.ok) return null;
          const blob = await response.blob();
          return await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(blob);
          });
        } catch {
          return null;
        }
      };

      const summaryRows = [
        ['Company', drive.company || 'N/A'],
        ['Role', drive.role || 'N/A'],
        ['Deadline', deadlineDisplay || 'N/A'],
        ['Created', createdDateDisplay || 'N/A'],
        ['Updated', updatedDateDisplay || 'N/A'],
        ['Minimum CGPA', hasMinCgpa ? String(minCgpa) : 'N/A'],
        ['Eligible Branches', eligibleBranches || 'All Branches'],
        ['Eligible Count', String(metricsTableData.eligible.total)],
        ['Viewed Count', String(metricsTableData.viewed.total)],
        ['Applied Count', String(metricsTableData.applied.total)]
      ];

      const metricsHeader = ['Metrics', ...allDepartments, 'Total'];
      const metricsRows = ['eligible', 'viewed', 'applied'].map((metricKey) => {
        const metric = metricsTableData[metricKey];
        return [
          metric.label,
          ...allDepartments.map((dept) => metric.data[dept] || 0),
          metric.total
        ];
      });

      const studentsRows = eligibleStudents.map((studentRow) => [
        studentRow.name || '-',
        studentRow.rollno || '-',
        studentRow.branch || '-',
        studentRow.hasApplied ? 'Applied' : 'Not Applied'
      ]);

      const jobDescriptionText = String(drive.description || '').trim() || 'No job description available currently.';

      const updatesRows = normalizedUpdates.map((item) => [
        item.label || '-',
        item.title || 'Update',
        item.content || '-'
      ]);

      const updatesRowsForExport = updatesRows.length > 0
        ? updatesRows
        : [['-', 'No Updates', 'No updates are there currently for this drive.']];

      const studentsRowsForExport = studentsRows.length > 0
        ? studentsRows
        : [['-', '-', '-', 'No eligible students found currently.']];

      const logoDataUrl = await getLogoDataUrl();
      const brandTitle = 'HireHub';
      const brandCaption = 'Campus Placement Intelligence Report';

      if (exportFormat === 'excel') {
        const workbook = new ExcelJS.Workbook();
        workbook.creator = 'HireHub';

        const styleHeader = (sheet, title, subtitle, totalCols) => {
          const endCol = String.fromCharCode(64 + Math.max(totalCols, 2));
          sheet.mergeCells(`A1:${endCol}1`);
          sheet.mergeCells(`A2:${endCol}2`);
          sheet.getCell('A1').value = title;
          sheet.getCell('A2').value = subtitle;
          sheet.getCell('A1').font = { bold: true, size: 16, color: { argb: 'FFFFFFFF' } };
          sheet.getCell('A2').font = { size: 11, color: { argb: 'FFD8E8FF' } };
          sheet.getCell('A1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF10243F' } };
          sheet.getCell('A2').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1B3A5E' } };
          sheet.getCell('A1').alignment = { vertical: 'middle', horizontal: 'left' };
          sheet.getCell('A2').alignment = { vertical: 'middle', horizontal: 'left' };
          sheet.getRow(1).height = 24;
          sheet.getRow(2).height = 20;
        };

        const styleTableHeaderRow = (row) => {
          row.eachCell((cell) => {
            cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E4B7A' } };
            cell.alignment = { vertical: 'middle', horizontal: 'center' };
            cell.border = {
              top: { style: 'thin', color: { argb: 'FFD0D8E2' } },
              left: { style: 'thin', color: { argb: 'FFD0D8E2' } },
              bottom: { style: 'thin', color: { argb: 'FFD0D8E2' } },
              right: { style: 'thin', color: { argb: 'FFD0D8E2' } }
            };
          });
        };

        const styleBodyRows = (sheet, from, to, options = {}) => {
          const { defaultAlign = 'left', centerCols = [] } = options;
          for (let i = from; i <= to; i += 1) {
            const row = sheet.getRow(i);
            row.eachCell((cell, colNumber) => {
              cell.border = {
                top: { style: 'thin', color: { argb: 'FFE1E7EF' } },
                left: { style: 'thin', color: { argb: 'FFE1E7EF' } },
                bottom: { style: 'thin', color: { argb: 'FFE1E7EF' } },
                right: { style: 'thin', color: { argb: 'FFE1E7EF' } }
              };
              const align = centerCols.includes(colNumber) ? 'center' : defaultAlign;
              cell.alignment = { vertical: 'middle', horizontal: align, wrapText: true };
            });
          }
        };

        const summarySheet = workbook.addWorksheet('Summary');
        styleHeader(summarySheet, brandTitle, brandCaption, 2);
        summarySheet.addRow([]);
        summarySheet.addRow(['Field', 'Value']);
        summaryRows.forEach((row) => summarySheet.addRow(row));
        styleTableHeaderRow(summarySheet.getRow(4));
        styleBodyRows(summarySheet, 5, 4 + summaryRows.length);
        summarySheet.columns = [{ width: 24 }, { width: 54 }];

        const descriptionSheet = workbook.addWorksheet('Job Description');
        styleHeader(descriptionSheet, brandTitle, `${brandCaption} - Job Description`, 1);
        descriptionSheet.addRow([]);
        descriptionSheet.addRow(['Description']);
        descriptionSheet.addRow([jobDescriptionText]);
        styleTableHeaderRow(descriptionSheet.getRow(4));
        styleBodyRows(descriptionSheet, 5, 5);
        descriptionSheet.columns = [{ width: 110 }];
        descriptionSheet.getRow(5).height = 120;

        const metricsSheet = workbook.addWorksheet('Metrics');
        styleHeader(metricsSheet, brandTitle, `${brandCaption} - Metrics`, metricsHeader.length);
        metricsSheet.addRow([]);
        metricsSheet.addRow(metricsHeader);
        metricsRows.forEach((row) => metricsSheet.addRow(row));
        styleTableHeaderRow(metricsSheet.getRow(4));
        styleBodyRows(metricsSheet, 5, 4 + metricsRows.length, {
          defaultAlign: 'left',
          centerCols: Array.from({ length: Math.max(0, metricsHeader.length - 1) }, (_, idx) => idx + 2)
        });
        metricsSheet.columns = metricsHeader.map(() => ({ width: 14 }));

        const studentsSheet = workbook.addWorksheet('Eligible Students');
        styleHeader(studentsSheet, brandTitle, `${brandCaption} - Students`, 4);
        studentsSheet.addRow([]);
        studentsSheet.addRow(['Name', 'Roll No', 'Branch', 'Status']);
        studentsRowsForExport.forEach((row) => studentsSheet.addRow(row));
        styleTableHeaderRow(studentsSheet.getRow(4));
        styleBodyRows(studentsSheet, 5, 4 + studentsRowsForExport.length, {
          defaultAlign: 'left',
          centerCols: [2, 3, 4]
        });
        studentsSheet.columns = [
          { width: 28 },
          { width: 16 },
          { width: 14 },
          { width: 16 }
        ];

        const updatesSheet = workbook.addWorksheet('Updates');
        styleHeader(updatesSheet, brandTitle, `${brandCaption} - Updates`, 3);
        updatesSheet.addRow([]);
        updatesSheet.addRow(['Date', 'Title', 'Content']);
        updatesRowsForExport.forEach((row) => updatesSheet.addRow(row));
        styleTableHeaderRow(updatesSheet.getRow(4));
        styleBodyRows(updatesSheet, 5, 4 + updatesRowsForExport.length, {
          defaultAlign: 'left',
          centerCols: [1]
        });
        updatesSheet.columns = [
          { width: 14 },
          { width: 28 },
          { width: 60 }
        ];

        if (logoDataUrl) {
          const imageId = workbook.addImage({ base64: logoDataUrl, extension: 'png' });
          [summarySheet, descriptionSheet, metricsSheet, studentsSheet, updatesSheet].forEach((sheet) => {
            sheet.addImage(imageId, {
              tl: { col: 0.05, row: 0.1 },
              ext: { width: 48, height: 48 }
            });
          });
        }

        const buffer = await workbook.xlsx.writeBuffer();
        const blob = new Blob(
          [buffer],
          { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }
        );
        const fileUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = fileUrl;
        const safeCompany = String(drive.company || 'Drive').replace(/[^a-z0-9]/gi, '_');
        link.download = `${safeCompany}_${drive.id}_report.xlsx`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(fileUrl);
      } else {
        const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
        const themedPages = new Set();

        const drawPdfTheme = () => {
          const pageInfo = doc.getCurrentPageInfo ? doc.getCurrentPageInfo() : doc.internal.getCurrentPageInfo?.();
          const currentPage = pageInfo?.pageNumber || doc.internal.getNumberOfPages();
          if (themedPages.has(currentPage)) {
            return;
          }

          const pageWidth = doc.internal.pageSize.getWidth();
          const pageHeight = doc.internal.pageSize.getHeight();

          doc.setFillColor(9, 24, 45);
          doc.rect(0, 0, pageWidth, pageHeight, 'F');
          doc.setFillColor(20, 52, 90);
          doc.rect(0, 0, pageWidth, 86, 'F');
          doc.setFillColor(37, 91, 143);
          doc.rect(0, 76, pageWidth, 10, 'F');

          if (logoDataUrl) {
            doc.addImage(logoDataUrl, 'PNG', 34, 18, 42, 42);
          }

          doc.setTextColor(255, 255, 255);
          doc.setFontSize(20);
          doc.text(brandTitle, 86, 38);
          doc.setFontSize(10);
          doc.text(brandCaption, 86, 56);
          doc.setFontSize(11);
          doc.text(`Drive Report - ${drive.company || 'N/A'} | Generated: ${new Date().toLocaleString()}`, 34, 73);

          themedPages.add(currentPage);
        };

        drawPdfTheme();

        const sharedTableOptions = {
          margin: { left: 34, right: 34, top: 100 },
          styles: { fontSize: 8, cellPadding: 4, textColor: [24, 36, 56] },
          headStyles: { fillColor: [33, 78, 129], textColor: [255, 255, 255] },
          alternateRowStyles: { fillColor: [239, 246, 255] },
          willDrawPage: drawPdfTheme
        };

        const getSafeSectionY = (candidateY, requiredSpace = 130) => {
          const pageHeight = doc.internal.pageSize.getHeight();
          const bottomMargin = 34;
          if (candidateY + requiredSpace > pageHeight - bottomMargin) {
            doc.addPage();
            drawPdfTheme();
            return 100;
          }
          return candidateY;
        };

        const addSectionHeading = (y, text) => {
          const safeY = getSafeSectionY(y, 46);
          doc.setTextColor(225, 238, 255);
          doc.setFontSize(11);
          doc.text(text, 34, safeY);
          return safeY + 8;
        };

        const summaryStartY = addSectionHeading(95, 'Drive Summary');

        autoTable(doc, {
          ...sharedTableOptions,
          startY: summaryStartY,
          head: [['Field', 'Value']],
          body: summaryRows,
          columnStyles: { 0: { cellWidth: 140 }, 1: { cellWidth: 600 } }
        });

        const descriptionStartY = addSectionHeading(doc.lastAutoTable.finalY + 18, 'Job Description');

        autoTable(doc, {
          ...sharedTableOptions,
          startY: getSafeSectionY(descriptionStartY, 120),
          head: [['Description']],
          body: [[jobDescriptionText]],
          headStyles: { fillColor: [99, 66, 160], textColor: [255, 255, 255] },
          styles: { fontSize: 8, textColor: [24, 36, 56], cellPadding: 5 },
          columnStyles: { 0: { cellWidth: 740 } }
        });

        const metricsStartY = addSectionHeading(doc.lastAutoTable.finalY + 18, 'Department-wise Metrics');

        autoTable(doc, {
          ...sharedTableOptions,
          startY: getSafeSectionY(metricsStartY, 120),
          head: [metricsHeader],
          body: metricsRows,
          headStyles: { fillColor: [24, 122, 97], textColor: [255, 255, 255] },
          columnStyles: Object.fromEntries(metricsHeader.map((_, idx) => [
            idx,
            idx === 0 ? { cellWidth: 100, halign: 'left' } : { halign: 'center' }
          ]))
        });

        const studentsStartY = addSectionHeading(doc.lastAutoTable.finalY + 18, 'Eligible Students');

        autoTable(doc, {
          ...sharedTableOptions,
          startY: getSafeSectionY(studentsStartY, 120),
          head: [['Name', 'Roll No', 'Branch', 'Status']],
          body: studentsRowsForExport,
          headStyles: { fillColor: [46, 87, 164], textColor: [255, 255, 255] },
          columnStyles: {
            0: { cellWidth: 250, halign: 'left' },
            1: { halign: 'center' },
            2: { halign: 'center' },
            3: { halign: 'center' }
          }
        });

        const updatesStartY = addSectionHeading(doc.lastAutoTable.finalY + 18, 'Drive Updates');

        autoTable(doc, {
          ...sharedTableOptions,
          startY: getSafeSectionY(updatesStartY, 120),
          head: [['Date', 'Title', 'Content']],
          body: updatesRowsForExport,
          headStyles: { fillColor: [98, 60, 142], textColor: [255, 255, 255] },
          styles: { fontSize: 7, textColor: [24, 36, 56], cellPadding: 4 },
          alternateRowStyles: { fillColor: [245, 240, 255] },
          columnStyles: {
            0: { cellWidth: 80, halign: 'center' },
            1: { cellWidth: 170, halign: 'left' },
            2: { cellWidth: 490, halign: 'left' }
          }
        });

        const safeCompany = String(drive.company || 'Drive').replace(/[^a-z0-9]/gi, '_');
        doc.save(`${safeCompany}_${drive.id}_report.pdf`);
      }

      toast.success(`Drive report exported as ${exportFormat.toUpperCase()}`);
      setExportDialogOpen(false);
    } catch (error) {
      toast.error(error.message || 'Failed to export drive data');
    } finally {
      setIsExporting(false);
    }
  };

  const renderListHeader = (expanded = false) => (
    <CardContent
      sx={(theme) => ({
        py: 0,
        px: 0,
        '&:last-child': { pb: 0 },
        borderBottom: expanded ? 1 : 0,
        borderColor: 'divider',
        bgcolor: theme.palette.mode === 'dark' ? 'rgba(29, 34, 43, 0.86)' : 'rgba(255,255,255,0.98)'
      })}
    >
      <Box
        sx={(theme) => ({
          borderBottom: expanded ? 0 : 1,
          borderColor: 'divider',
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', lg: '1fr 1.1fr 1.35fr auto' },
          minHeight: { xs: 'auto', lg: 92 },
          alignItems: 'stretch'
        })}
      >
        {/* COLUMN 1: Timeline Info (Inline Format) */}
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
          }}
        >
          <Box sx={{ width: 'fit-content', maxWidth: '100%', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', justifyContent: 'flex-start', textAlign: 'left', gap: 0.55 }}>
            <Typography variant="body2" sx={{ width: 'fit-content', maxWidth: '100%', overflowWrap: 'anywhere', textAlign: 'left', fontWeight: 700, color: 'text.primary' }}>
              Created: <Box component="span" sx={{ fontWeight: 500 }}>{createdDateDisplay}</Box>
            </Typography>
            <Typography variant="body2" sx={{ width: 'fit-content', maxWidth: '100%', overflowWrap: 'anywhere', textAlign: 'left', fontWeight: 700, color: 'text.primary' }}>
              Updated: <Box component="span" sx={{ fontWeight: 500 }}>{updatedDateDisplay}</Box>
            </Typography>
            <Typography variant="body2" sx={{ width: 'fit-content', maxWidth: '100%', overflowWrap: 'anywhere', textAlign: 'left', fontWeight: 700, color: 'error.main' }}>
              Deadline: <Box component="span" sx={{ fontWeight: 700, color: 'error.main' }}>{deadlineDisplay}</Box>
            </Typography>
          </Box>
        </Box>

        {/* COLUMN 2: Job Details (Inline Format) */}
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
          }}
        >
          <Box sx={{ width: 'fit-content', maxWidth: '100%', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', justifyContent: 'flex-start', textAlign: 'left', gap: 0.55 }}>
            <Typography variant="body2" sx={{ width: 'fit-content', maxWidth: '100%', overflowWrap: 'anywhere', textAlign: 'left', fontWeight: 700, color: 'text.primary' }}>
              JobProvider: <Box component="span" sx={{ color: 'primary.main', fontWeight: 700 }}>{displayCompanyName || drive.company}</Box>
            </Typography>

            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-start', flexWrap: 'wrap', gap: 0.6, width: 'fit-content', maxWidth: '100%' }}>
              <Typography variant="body2" sx={{ width: 'fit-content', maxWidth: '100%', overflowWrap: 'anywhere', textAlign: 'left', fontWeight: 700, color: 'text.primary' }}>
                Role: <Box component="span" sx={{ color: 'text.secondary', fontWeight: 600 }}>{drive.role || 'N/A'}</Box>
              </Typography>
              {isExternalDrive && (
                <Chip size="small" label="External" sx={externalChipSx} />
              )}
            </Box>

            <Typography variant="body2" sx={{ width: 'fit-content', maxWidth: '100%', overflowWrap: 'anywhere', textAlign: 'left', fontWeight: 700, color: 'text.primary' }}>
              Criteria: <Box component="span" sx={{ fontWeight: 500 }}>CGPA ≥ {hasMinCgpa ? minCgpa : 'N/A'} | {eligibleBranches}</Box>
            </Typography>
          </Box>
        </Box>

        {/* COLUMN 3: Department-wise Metrics Table */}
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
            minWidth: 0,
            overflow: 'hidden'
          }}
        >
          <TableContainer sx={{ width: '100%', maxWidth: '100%', mx: 'auto', overflow: 'visible', border: '1px solid rgba(100, 116, 139, 0.35)', borderRadius: 1 }}>
            <Table size="small" sx={{ width: '100%', tableLayout: 'fixed', borderCollapse: 'separate', borderSpacing: 0 }}>
              <TableHead>
                <TableRow>
                  <TableCell
                    sx={(theme) => ({
                      width: '28%',
                      textTransform: 'uppercase',
                      bgcolor: theme.palette.mode === 'dark' ? '#1e293b' : '#e8f1fb',
                      color: 'primary.dark',
                      fontSize: '0.68rem',
                      fontWeight: 700,
                      py: 0.45,
                      px: 0.35,
                      textAlign: 'center',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    })}
                  >
                    Metrics
                  </TableCell>
                  {allDepartments.map((dept) => (
                    <TableCell
                      key={dept}
                      align="center"
                      sx={(theme) => ({
                        width: `${72 / (allDepartments.length + 1)}%`,
                        bgcolor: theme.palette.mode === 'dark' ? '#1e293b' : '#e8f1fb',
                        color: 'primary.dark',
                        fontSize: '0.68rem',
                        fontWeight: 700,
                        py: 0.45,
                        px: 0.35,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      })}
                    >
                      <Tooltip title={dept}>
                        <Box component="span" sx={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis' }}>{dept}</Box>
                      </Tooltip>
                    </TableCell>
                  ))}
                  <TableCell
                    sx={(theme) => ({
                      width: `${72 / (allDepartments.length + 1)}%`,
                      textTransform: 'uppercase',
                      whiteSpace: 'nowrap',
                      bgcolor: theme.palette.mode === 'dark' ? '#1e293b' : '#e8f1fb',
                      color: 'primary.dark',
                      fontSize: '0.68rem',
                      fontWeight: 700,
                      py: 0.45,
                      px: 0.35,
                      textAlign: 'center',
                    })}
                    align="center"
                  >
                    Total
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {['eligible', 'viewed', 'applied'].map((metricKey) => {
                  const metric = metricsTableData[metricKey];
                  const colorMap = { eligible: 'primary.main', viewed: 'info.main', applied: 'success.main' };
                  const color = colorMap[metricKey];

                  return (
                    <TableRow key={metricKey} hover>
                      <TableCell
                        sx={{
                          width: '28%',
                          px: 0.35,
                          py: 0.45,
                          fontWeight: 600,
                          fontSize: '0.68rem',
                          textAlign: 'center',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          color,
                          borderColor: 'divider',
                          textTransform: 'capitalize'
                        }}
                        align="center"
                      >
                        <Tooltip title={metric.label}>
                          <Box component="span" sx={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis' }}>{metric.label}</Box>
                        </Tooltip>
                      </TableCell>
                      {allDepartments.map((dept) => (
                        <TableCell
                          key={`${metricKey}-${dept}`}
                          align="center"
                          sx={{
                            width: `${72 / (allDepartments.length + 1)}%`,
                            px: 0.35,
                            py: 0.45,
                            fontWeight: 600,
                            fontSize: '0.68rem',
                            color,
                            borderColor: 'divider'
                          }}
                        >
                          {metric.data[dept] || 0}
                        </TableCell>
                      ))}
                      <TableCell
                        align="center"
                        sx={{
                          width: `${72 / (allDepartments.length + 1)}%`,
                          px: 0.35,
                          py: 0.45,
                          fontWeight: 700,
                          fontSize: '0.68rem',
                          color,
                          borderColor: 'divider'
                        }}
                      >
                        {metric.total}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>

        {/* COLUMN 4: Action */}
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
          <Tooltip title="Export this drive data (PDF/Excel)">
            <IconButton
              size="small"
              color="primary"
              onClick={() => setExportDialogOpen(true)}
              sx={{ border: 1, borderColor: 'divider' }}
            >
              <Download fontSize="small" />
            </IconButton>
          </Tooltip>
          <Button
            variant="outlined"
            size="small"
            color="inherit"
            onClick={handleToggleExpansion}
            endIcon={expanded ? <ExpandLess sx={{ fontSize: '0.85rem' }} /> : <ExpandMore sx={{ fontSize: '0.85rem' }} />}
            sx={{
              minWidth: 106,
              px: 1.5,
              fontWeight: 600,
              textTransform: 'none',
              borderRadius: 1,
              transition: 'all 0.2s ease'
            }}
          >
            {expanded ? 'Collapse' : 'Details'}
          </Button>
        </Box>
      </Box>
    </CardContent>
  );

  // List view mode - strict header + 3-column expanded layout
  if (viewMode === 'list') {
    return (
      <Card
        id={`drive-${drive.id}`}
        variant="outlined"
        sx={(theme) => ({
          width: '100%',
          maxWidth: PAGE_CONTENT_MAX_WIDTH,
          mx: 'auto',
          ...elevatedSurfaceStyle(theme),
          ...interactiveLiftStyle(theme),
          '&:hover': {
            ...interactiveLiftStyle(theme)['&:hover'],
            transform: 'none',
            boxShadow: 2
          },
          opacity: drive.isExpired ? 0.7 : 1
        })}
      >
        {/* ========== COLLAPSED STATE ========== */}
        {!isExpanded && (
          renderListHeader(false)
        )}

        {/* ========== EXPANDED STATE ========== */}
        <Collapse in={isExpanded} timeout="auto" unmountOnExit>
          <Box>
            {renderListHeader(true)}

            <Box
              sx={{
                p: 1.5,
                borderTop: 1,
                borderColor: 'divider',
                bgcolor: 'background.default',
              }}
            >
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: { xs: '1fr', md: '1fr 1fr', lg: '1.35fr 0.8fr 0.85fr' },
                  gap: 1.5,
                  alignItems: 'stretch',
                  minHeight: { lg: 440 }
                }}
              >
                <Paper
                  variant="outlined"
                  sx={(theme) => ({
                    p: 1.5,
                    display: 'flex',
                    flexDirection: 'column',
                    minHeight: { xs: 360, lg: 440 },
                    minWidth: 0,
                    bgcolor: theme.palette.mode === 'dark' ? 'rgba(19,27,38,0.72)' : 'rgba(247,251,255,0.9)',
                    borderRadius: 2,
                    overflow: 'hidden'
                  })}
                >
                  <Box sx={{ pb: 1.2, borderBottom: 1, borderColor: 'divider', flexShrink: 0 }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Eligible Students</Typography>
                  </Box>

                  <Box sx={{ py: 1.2, borderBottom: 1, borderColor: 'divider', display: 'grid', gap: 1, flexShrink: 0 }}>
                    <TextField
                      size="small"
                      label="Search"
                      placeholder="Search name or roll number"
                      fullWidth
                      value={studentSearch}
                      onChange={(event) => {
                        setStudentSearch(event.target.value);
                        setStudentPage(1);
                      }}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <Search sx={{ fontSize: 16, color: 'text.secondary' }} />
                          </InputAdornment>
                        )
                      }}
                    />
                    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, minmax(0, 1fr))' }, gap: 1 }}>
                      <FormControl size="small" fullWidth sx={{ minWidth: 0 }}>
                        <InputLabel>Branch</InputLabel>
                        <Select
                          label="Branch"
                          value={listBranchFilter}
                          onChange={(event) => {
                            setListBranchFilter(event.target.value);
                            setStudentPage(1);
                          }}
                        >
                          {listBranchOptions.map((branch) => <MenuItem key={branch} value={branch}>{branch}</MenuItem>)}
                        </Select>
                      </FormControl>
                      <FormControl size="small" fullWidth sx={{ minWidth: 0 }}>
                        <InputLabel>Section</InputLabel>
                        <Select
                          label="Section"
                          value={listSectionFilter}
                          onChange={(event) => {
                            setListSectionFilter(event.target.value);
                            setStudentPage(1);
                          }}
                        >
                          {listSectionOptions.map((section) => <MenuItem key={section} value={section}>{section}</MenuItem>)}
                        </Select>
                      </FormControl>
                      <FormControl size="small" fullWidth sx={{ minWidth: 0 }}>
                        <InputLabel>Sort By</InputLabel>
                        <Select
                          label="Sort By"
                          value={listStudentSort}
                          onChange={(event) => {
                            setListStudentSort(event.target.value);
                            setStudentPage(1);
                          }}
                        >
                          <MenuItem value="nameAsc">Name (A–Z)</MenuItem>
                          <MenuItem value="nameDesc">Name (Z–A)</MenuItem>
                          <MenuItem value="regAsc">Reg No (Asc)</MenuItem>
                          <MenuItem value="regDesc">Reg No (Desc)</MenuItem>
                        </Select>
                      </FormControl>
                    </Box>
                  </Box>

                  <TableContainer
                    sx={{
                      flex: 1,
                      minHeight: 280,
                      width: '100%',
                      overflow: 'visible',
                      '& .MuiTable-root': {
                        borderCollapse: 'separate',
                        borderSpacing: 0
                      },
                      '& .MuiTableCell-root': {
                        borderColor: 'divider'
                      }
                    }}
                  >
                    <Table
                      size="small"
                      sx={(theme) => ({
                        width: '100%',
                        tableLayout: 'fixed',
                        borderRadius: 1.2,
                        overflow: 'hidden',
                        '& .MuiTableCell-root': {
                          fontSize: '0.75rem',
                          lineHeight: 1.35,
                          py: 0.65,
                          px: 0.75,
                          whiteSpace: 'nowrap',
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
                      })}
                    >
                      <TableHead>
                        <TableRow>
                          <TableCell sx={{ width: '8%', fontWeight: 700 }}>S.No</TableCell>
                          <TableCell sx={{ width: '32%', fontWeight: 700 }}>Name</TableCell>
                          <TableCell sx={{ width: '20%', fontWeight: 700 }}>Roll No</TableCell>
                          <TableCell sx={{ width: '15%', fontWeight: 700 }}>Branch</TableCell>
                          <TableCell sx={{ width: '15%', fontWeight: 700 }}>Status</TableCell>
                          <TableCell sx={{ width: '10%', fontWeight: 700 }}>Resume</TableCell>
                        </TableRow>
                      </TableHead>

                      <TableBody>
                        {isEligibleStudentsLoading ? (
                          <TableRow sx={{ height: 40 }}>
                            <TableCell colSpan={6}>
                              <Typography variant="caption" color="text.secondary">Loading eligible students...</Typography>
                            </TableCell>
                          </TableRow>
                        ) : paginatedStudents.length > 0 ? (
                          <>
                            {paginatedStudents.map((studentRow, index) => (
                              <TableRow
                                key={`${studentRow.rollno}-${studentRow.name}`}
                                hover
                                sx={{ bgcolor: studentRow.isCurrentUser ? 'action.selected' : undefined }}
                              >
                                <TableCell>{(studentPage - 1) * rowsPerPage + index + 1}</TableCell>
                                <TableCell sx={{ width: '32%', overflow: 'hidden' }}>
                                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, minWidth: 0 }}>
                                    <Tooltip title={studentRow.name || '-'}>
                                      <Typography variant="body2" sx={{ minWidth: 0, fontWeight: studentRow.isCurrentUser ? 700 : 600 }} noWrap>
                                        {studentRow.name || '-'}
                                      </Typography>
                                    </Tooltip>
                                    {studentRow.isCurrentUser && (
                                      <Chip size="small" label="You" color="primary" sx={{ height: 20, fontWeight: 700 }} />
                                    )}
                                  </Box>
                                </TableCell>
                                <TableCell>{studentRow.rollno || '-'}</TableCell>
                                <TableCell>{studentRow.branch || '-'}</TableCell>
                                <TableCell>
                                  <Chip
                                    size="small"
                                    color={studentRow.hasApplied ? 'success' : 'default'}
                                    label={studentRow.hasApplied ? 'Applied' : 'Not Applied'}
                                    sx={{ fontWeight: 600, minWidth: 92 }}
                                  />
                                </TableCell>
                                <TableCell>
                                  {studentRow.isCurrentUser ? (
                                    studentRow.hasApplied && ownResumeDocument ? (
                                      <Tooltip title="Open your resume preview">
                                        <IconButton
                                          size="small"
                                          color="primary"
                                          onClick={() => handlePreviewResume(ownResumeDocument.id)}
                                        >
                                          <Description fontSize="small" />
                                        </IconButton>
                                      </Tooltip>
                                    ) : (
                                      <Typography variant="caption" color="text.secondary">-</Typography>
                                    )
                                  ) : (
                                    <Typography variant="caption" color="text.secondary">-</Typography>
                                  )}
                                </TableCell>
                              </TableRow>
                            ))}

                            {Array.from({ length: emptyStudentRows }).map((_, idx) => (
                              <TableRow key={`empty-row-${idx}`} sx={{ height: 40 }}>
                                <TableCell colSpan={6} />
                              </TableRow>
                            ))}
                          </>
                        ) : (
                          <TableRow sx={{ height: 40 }}>
                            <TableCell colSpan={6}>
                              <Typography variant="caption" color="text.secondary">No students found for this filter.</Typography>
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </TableContainer>

                  {listStudents.length > rowsPerPage && (
                    <Box sx={{ pt: 1, borderTop: 1, borderColor: 'divider', display: 'flex', justifyContent: 'center' }}>
                      <Pagination
                        count={Math.ceil(listStudents.length / rowsPerPage)}
                        page={studentPage}
                        size="small"
                        onChange={(_, page) => setStudentPage(page)}
                      />
                    </Box>
                  )}
                </Paper>

                <Paper variant="outlined" sx={(theme) => ({
                  p: 1.5,
                  display: 'flex',
                  flexDirection: 'column',
                  minHeight: { xs: 360, lg: 440 },
                  minWidth: 0,
                  bgcolor: theme.palette.mode === 'dark' ? 'rgba(22,31,44,0.72)' : 'rgba(250,252,255,0.95)',
                  borderRadius: 2,
                  overflow: 'hidden'
                })}>
                  <Box sx={{ pb: 1.2, borderBottom: 1, borderColor: 'divider', flexShrink: 0 }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Updates Timeline</Typography>
                  </Box>

                  <Box sx={{ py: 1.2, borderBottom: 1, borderColor: 'divider', display: 'grid', gap: 1, flexShrink: 0 }}>
                    <TextField
                      size="small"
                      label="Search updates"
                      placeholder="Search updates"
                      fullWidth
                      value={updateSearch}
                      onChange={(event) => setUpdateSearch(event.target.value)}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <Search sx={{ fontSize: 16, color: 'text.secondary' }} />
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

                  <Box sx={{ pt: 1.2, overflowY: 'auto', flex: 1, minHeight: 0 }}>
                    {isDriveUpdatesLoading ? (
                      <Typography variant="caption" color="text.secondary">Loading update dates...</Typography>
                    ) : (
                      <Stack spacing={0.7}>
                        {timelineItems.map((item) => {
                          const isActive = selectedTimelineId === item.id;
                          return (
                            <Button
                              key={item.id}
                              variant={isActive ? 'contained' : 'outlined'}
                              color={isActive ? 'primary' : 'inherit'}
                              sx={(theme) => ({
                                width: '100%',
                                minWidth: 0,
                                justifyContent: 'space-between',
                                gap: 1,
                                textTransform: 'none',
                                fontSize: '0.76rem',
                                fontWeight: isActive ? 700 : 500,
                                borderColor: theme.palette.mode === 'dark' ? 'rgba(118,145,176,0.45)' : 'rgba(34,69,107,0.2)',
                                transition: 'border-color 160ms ease, background-color 160ms ease, transform 160ms ease',
                                '&:hover': { borderColor: 'primary.main', transform: 'translateY(-1px)' }
                              })}
                              onClick={() => setSelectedTimelineId(item.id)}
                            >
                              <Box component="span" sx={{ minWidth: 0, flex: 1, textAlign: 'left', overflowWrap: 'anywhere' }}>
                                {item.label}
                              </Box>
                              <Chip
                                size="small"
                                label={item.kind === 'created' ? 'Created' : 'Update'}
                                color={isActive ? 'secondary' : 'default'}
                                variant={isActive ? 'filled' : 'outlined'}
                                sx={(theme) => ({
                                  ml: 0.8,
                                  height: 18,
                                  fontSize: '0.62rem',
                                  fontWeight: 700,
                                  flexShrink: 0,
                                  bgcolor: isActive
                                    ? undefined
                                    : (theme.palette.mode === 'dark' ? 'rgba(90,109,130,0.22)' : 'rgba(18,66,128,0.08)'),
                                  borderColor: theme.palette.mode === 'dark' ? 'rgba(122,146,170,0.45)' : 'rgba(34,69,107,0.25)'
                                })}
                              />
                            </Button>
                          );
                        })}
                      </Stack>
                    )}
                  </Box>
                </Paper>

                <Paper variant="outlined" sx={(theme) => ({
                  p: 1.5,
                  display: 'flex',
                  flexDirection: 'column',
                  minHeight: { xs: 360, lg: 440 },
                  minWidth: 0,
                  bgcolor: theme.palette.mode === 'dark' ? 'rgba(21,29,41,0.82)' : 'rgba(255,255,255,0.98)',
                  borderRadius: 2,
                  overflow: 'hidden'
                })}>
                  <Box sx={{ pb: 1.2, borderBottom: 1, borderColor: 'divider', flexShrink: 0 }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Drive Details & Actions</Typography>
                  </Box>

                  <Box sx={{ pt: 1.2, overflowY: 'auto', flex: 1, minHeight: 0 }}>
                    <Box
                      key={selectedTimelineItem?.id || 'default-details'}
                      sx={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 0.75,
                        '@keyframes detailsMorphIn': {
                          '0%': { opacity: 0, transform: 'translateY(10px) scale(0.99)', filter: 'blur(1px)' },
                          '60%': { opacity: 0.9, transform: 'translateY(0px) scale(1.003)', filter: 'blur(0.2px)' },
                          '100%': { opacity: 1, transform: 'translateY(0px) scale(1)', filter: 'blur(0px)' }
                        },
                        animation: 'detailsMorphIn 280ms cubic-bezier(0.22, 1, 0.36, 1)'
                      }}
                    >
                      <Typography variant="subtitle1" sx={{ fontWeight: 700, overflowWrap: 'anywhere' }}>
                        {selectedTimelineItem?.title || (selectedTimelineItem?.kind === 'created' ? 'Drive created' : 'Drive update')}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {formatDate(selectedTimelineItem?.createdAt || createdTimelineDate)}
                      </Typography>
                      <Typography
                        variant="body2"
                        sx={{
                          whiteSpace: 'pre-wrap',
                          overflowWrap: 'anywhere',
                          wordBreak: 'break-word',
                          lineHeight: 1.55
                        }}
                      >
                        {renderDetailsWithLinks(detailsContent)}
                      </Typography>
                    </Box>
                  </Box>

                  <Box
                    sx={{
                      p: 1.25,
                      borderTop: 1,
                      borderColor: 'divider',
                      flexShrink: 0,
                      mt: 'auto',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 1.25
                    }}
                  >
                    <Box>
                      <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, display: 'block', mb: 0.4 }}>
                        Eligibility Status
                      </Typography>
                      <Chip
                        size="small"
                        label={eligibility.isEligible ? 'Eligible' : 'Not Eligible'}
                        color={eligibility.isEligible ? 'success' : 'error'}
                      />
                      {!eligibility.isEligible && eligibility.reasons?.length > 0 && (
                        <Typography variant="caption" color="error.main" sx={{ display: 'block', mt: 0.5 }}>
                          {eligibility.reasons[0]}
                        </Typography>
                      )}
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75, mt: 0.9 }}>
                        <Chip
                          label={`Drive Type: ${driveTypeLabel}`}
                          size="small"
                          variant="outlined"
                          sx={{ fontWeight: 700, fontSize: '0.72rem' }}
                        />
                        <Chip
                          label={`Gender: ${genderLabel}`}
                          size="small"
                          variant="outlined"
                          sx={{ fontWeight: 700, fontSize: '0.72rem' }}
                        />
                        <Chip
                          label={`Eligibility: ${eligibility.isEligible ? 'Eligible' : 'Not Eligible'}`}
                          size="small"
                          color={eligibility.isEligible ? 'success' : 'error'}
                          variant="outlined"
                          sx={{ fontWeight: 700, fontSize: '0.72rem' }}
                        />
                      </Box>
                    </Box>

                    <Box>
                      <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, display: 'block', mb: 0.5 }}>
                        Contact Information
                      </Typography>
                      <Stack spacing={0.35} sx={{ minWidth: 0 }}>
                        {contactRole ? (
                          <Typography variant="body2" sx={{ fontSize: '0.8rem', overflowWrap: 'anywhere', wordBreak: 'break-word' }}>
                            Role: {contactRole}
                          </Typography>
                        ) : null}
                        <Typography variant="body2" sx={{ fontSize: '0.8rem', overflowWrap: 'anywhere', wordBreak: 'break-word' }}>
                          HR: {contactName}
                        </Typography>
                        <Typography variant="body2" sx={{ fontSize: '0.8rem', overflowWrap: 'anywhere', wordBreak: 'break-word' }}>
                          Email: {contactEmail}
                        </Typography>
                        <Typography variant="body2" sx={{ fontSize: '0.8rem', overflowWrap: 'anywhere', wordBreak: 'break-word' }}>
                          Phone: {contactPhone}
                        </Typography>
                      </Stack>
                    </Box>

                    <Box
                      sx={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        justifyContent: 'flex-end',
                        gap: 1
                      }}
                    >
                      {eligibility.isEligible && !isApplied && (
                        <Tooltip title={isDeadlinePassed ? deadlineDisableReason : ''} disableHoverListener={!isDeadlinePassed}>
                          <span>
                            <Button
                              variant="contained"
                              size="small"
                              onClick={isExternalDrive ? handleExternalApply : handleApply}
                              endIcon={<Send />}
                              disabled={isDeadlinePassed || (isExternalDrive && externalRedirectMutation.isPending)}
                            >
                              Apply Now
                            </Button>
                          </span>
                        </Tooltip>
                      )}
                      {isExternalDrive && externalTrackStatus === 'LINK_CLICKED_PENDING' && !isDeadlinePassed && (
                        <Button size="small" variant="text" onClick={() => setExternalConfirmOpen(true)}>
                          Confirm I applied
                        </Button>
                      )}

                      {(isApplied || ['SELF_REPORTED_APPLIED', 'PROOF_SUBMITTED', 'COMPANY_CONFIRMED'].includes(externalTrackStatus)) && !drive.isExpired && (
                        <Button
                          variant="outlined"
                          size="small"
                          onClick={() => {
                            const application = applications?.find(app => app.driveId === drive.id);
                            window.location.href = getAppUrl(application
                              ? `/student/applications?openApplication=${application.id}&openDrive=${drive.id}`
                              : `/student/applications?openDrive=${drive.id}`);
                          }}
                        >
                          View Application
                        </Button>
                      )}

                      {isExternalDrive && externalTrackStatus && (
                        <Chip
                          size="small"
                          label={
                            externalTrackStatus === 'LINK_CLICKED_PENDING'
                              ? 'Clicked — confirm apply'
                              : externalTrackStatus === 'SELF_REPORTED_APPLIED'
                                ? 'Self-reported applied'
                                : externalTrackStatus === 'PROOF_SUBMITTED'
                                  ? 'Proof submitted'
                                  : externalTrackStatus === 'COMPANY_CONFIRMED'
                                    ? 'Company confirmed'
                                    : externalTrackStatus === 'DISMISSED'
                                      ? 'Will not apply'
                                      : 'External'
                          }
                          color={externalTrackStatus === 'COMPANY_CONFIRMED' ? 'success' : 'warning'}
                          variant="outlined"
                        />
                      )}

                      <Tooltip title={hasNewReply ? "Coordinator has replied!" : ""}>
                        <Badge
                          color="error"
                          variant="dot"
                          invisible={!hasNewReply}
                          sx={{
                            ml: 'auto',
                            '& .MuiBadge-badge': {
                              top: 2,
                              right: 2,
                              height: 10,
                              minWidth: 10,
                              borderRadius: '50%'
                            }
                          }}
                        >
                          <Button
                            variant="outlined"
                            size="small"
                            color="primary"
                            startIcon={<QuestionAnswerIcon sx={{ fontSize: 16 }} />}
                            onClick={(e) => {
                              e.stopPropagation();
                              setChatOpen(true);
                            }}
                            sx={{
                              borderRadius: '12px',
                              textTransform: 'none',
                              fontSize: '0.75rem',
                              height: '28px'
                            }}
                          >
                            Ask a Query
                          </Button>
                        </Badge>
                      </Tooltip>
                    </Box>
                  </Box>
                </Paper>
              </Box>
            </Box>
          </Box>
        </Collapse>

        {/* Apply Modal */}
        <ApplyModal
          open={applyModalOpen}
          onClose={() => setApplyModalOpen(false)}
          drive={drive}
          onApply={handleConfirmApply}
          isLoading={applyMutation.isPending}
        />
        <ExternalConfirmModal
          open={externalConfirmOpen}
          onClose={() => setExternalConfirmOpen(false)}
          drive={drive}
          requiresProof={Boolean(drive.requiresProof)}
          isSubmitting={externalConfirmMutation.isPending}
          onConfirm={(payload) =>
            externalConfirmMutation.mutate({ driveId: drive.id, ...payload })
          }
        />

        {/* Query Chat Dialog */}
        <QueryChatDialog
          open={chatOpen}
          onClose={() => setChatOpen(false)}
          drive={drive}
        />

        <Dialog open={exportDialogOpen} onClose={() => !isExporting && setExportDialogOpen(false)} maxWidth="xs" fullWidth>
          <DialogTitle>Export Drive Report</DialogTitle>
          <DialogContent dividers>
            <Typography variant="body2" sx={{ mb: 1.2 }}>
              Choose export format for this drive's full data (summary, metrics, eligible students, updates).
            </Typography>
            <RadioGroup value={exportFormat} onChange={(event) => setExportFormat(event.target.value)}>
              <FormControlLabel value="pdf" control={<Radio />} label="PDF (.pdf)" />
              <FormControlLabel value="excel" control={<Radio />} label="Excel (.xlsx)" />
            </RadioGroup>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setExportDialogOpen(false)} disabled={isExporting}>Cancel</Button>
            <Button variant="contained" onClick={handleExportDriveData} disabled={isExporting} startIcon={<Download />}>
              {isExporting ? 'Exporting...' : 'Download'}
            </Button>
          </DialogActions>
        </Dialog>
      </Card>
    );
  }

  // Grid view mode - UNCHANGED
  return (
    <Card
      id={`drive-${drive.id}`}
      sx={(theme) => ({
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        ...elevatedSurfaceStyle(theme),
        ...interactiveLiftStyle(theme),
        '&:hover': {
          ...interactiveLiftStyle(theme)['&:hover'],
          transform: 'translateY(-2px)',
          boxShadow: 4
        },
        position: 'relative',
        opacity: drive.isExpired ? 0.6 : 1
      })}
    >
      {/* Applied Badge - Top Right */}
      {isApplied && !drive.isExpired && (
        <Chip
          label="✓ Applied"
          color="success"
          size="small"
          sx={{ position: 'absolute', top: 12, right: 12, zIndex: 1, fontWeight: 600 }}
        />
      )}

      {/* Expired Badge */}
      {drive.isExpired && (
        <Chip
          label="Expired"
          color="error"
          size="small"
          sx={{ position: 'absolute', top: 12, right: 12, zIndex: 1 }}
        />
      )}

      <CardContent sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', gap: 1.5, pb: 2 }}>
        {/* Company Name & Role */}
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
            <Business color="primary" sx={{ fontSize: 20 }} />
            <Typography variant="h6" component="h3" sx={{ fontWeight: 700, fontSize: '1.1rem' }}>
              {drive.company}
            </Typography>
          </Box>
          <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500, ml: 3.5 }}>
            {drive.role}
          </Typography>
          {/* Drive Type and Gender are now shown near the top and inline with criteria */}
        </Box>

        {/* CTC & Location - Primary Info */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 0.5 }}>
          <Typography variant="h5" color="primary" sx={{ fontWeight: 700 }}>
            ₹{drive.ctc}L
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <LocationOn fontSize="small" color="action" />
            <Typography variant="body2" color="text.secondary">
              {primaryLocation}
              {locationCount > 1 && ` +${locationCount - 1}`}
            </Typography>
          </Box>
        </Box>

        {/* Deadline */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <CalendarToday fontSize="small" color="action" sx={{ fontSize: 16 }} />
          <Typography variant="body2" sx={{ fontWeight: 500 }}>
            {formatDate(drive.deadline)}
          </Typography>
        </Box>

        <Divider sx={{ my: 0.5 }} />

        {/* Eligibility Status - CLEAR & SIMPLE */}
        <Box>
          {eligibility.isEligible ? (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <CheckCircle sx={{ color: 'success.main', fontSize: 20 }} />
              <Typography variant="body2" sx={{ color: 'success.main', fontWeight: 600 }}>
                You're Eligible
              </Typography>
            </Box>
          ) : (
            <Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                <Cancel sx={{ color: 'error.main', fontSize: 20 }} />
                <Typography variant="body2" sx={{ color: 'error.main', fontWeight: 600 }}>
                  Not Eligible
                </Typography>
              </Box>
              {eligibility.reasons.length > 0 && (
                <Typography variant="caption" color="error" sx={{ display: 'block', ml: 3.5 }}>
                  {eligibility.reasons[0]}
                </Typography>
              )}
            </Box>
          )}
        </Box>

        {/* Action Buttons - Compact Layout */}
        <Stack direction="row" spacing={1} sx={{ mt: 'auto', pt: 1 }}>
          {/* Apply Button - Not Applied & Eligible */}
          {eligibility.isEligible && !isApplied && (
            <Tooltip title={isDeadlinePassed ? deadlineDisableReason : ''} disableHoverListener={!isDeadlinePassed}>
              <span style={{ flex: 1, display: 'flex' }}>
                <Button
                  variant="contained"
                  onClick={isExternalDrive ? handleExternalApply : handleApply}
                  endIcon={<Send />}
                  sx={{ flex: 1 }}
                  disabled={isDeadlinePassed || (isExternalDrive && externalRedirectMutation.isPending)}
                >
                  Apply
                </Button>
              </span>
            </Tooltip>
          )}

          {/* View Application - Already Applied */}
          {(isApplied || ['SELF_REPORTED_APPLIED', 'PROOF_SUBMITTED', 'COMPANY_CONFIRMED'].includes(externalTrackStatus)) && !drive.isExpired && (
            <Button
              variant="outlined"
              onClick={() => {
                const application = applications?.find(app => app.driveId === drive.id);
                window.location.href = getAppUrl(application
                  ? `/student/applications?openApplication=${application.id}&openDrive=${drive.id}`
                  : `/student/applications?openDrive=${drive.id}`);
              }}
              sx={{ flex: 1 }}
            >
              View Application
            </Button>
          )}

          {isExternalDrive && externalTrackStatus === 'LINK_CLICKED_PENDING' && (
            <Button variant="outlined" onClick={() => setExternalConfirmOpen(true)} sx={{ flex: 1 }}>
              Confirm I applied
            </Button>
          )}

          {/* Not Eligible - Disabled */}
          {!drive.isExpired && !eligibility.isEligible && (
            <Button
              variant="outlined"
              disabled
              sx={{ flex: 1 }}
            >
              Not Eligible
            </Button>
          )}

          {/* Expired */}
          {drive.isExpired && (
            <Button
              variant="outlined"
              disabled
              sx={{ flex: 1 }}
            >
              Expired
            </Button>
          )}

          {/* Details Button - Always visible */}
          <Button
            variant="outlined"
            onClick={handleToggleExpansion}
            endIcon={isExpanded ? <ExpandLess /> : <ExpandMore />}
          >
            Details
          </Button>
        </Stack>
      </CardContent>

      {/* Expandable Details Panel - Shows ALL the complex info */}
      {isExpanded && (
        <Box sx={{ borderTop: 1, borderColor: 'divider', bgcolor: 'background.default' }}>
          <CardContent>
            {/* Full Location List */}
            {drive.location && Array.isArray(drive.location) && drive.location.length > 1 && (
              <Box sx={{ mb: 2 }}>
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, display: 'block', mb: 0.5 }}>
                  Locations:
                </Typography>
                <Typography variant="body2">
                  {drive.location.join(', ')}
                </Typography>
              </Box>
            )}

            {/* Eligibility Criteria Details */}
            {drive.eligibilityCriteria && (
              <Box sx={{ mb: 2 }}>
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, display: 'block', mb: 0.5 }}>
                  Eligibility Criteria:
                </Typography>
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  {Array.isArray(drive.eligibilityCriteria.branches) && drive.eligibilityCriteria.branches.length > 0 && !drive.eligibilityCriteria.branches.includes('__ALL__') && (
                    <Chip
                      label={`${drive.eligibilityCriteria.branches.join(', ')}`}
                      size="small"
                      variant="outlined"
                      icon={<School />}
                    />
                  )}
                  {hasMinCgpa && (
                    <Chip
                      label={`CGPA ≥ ${minCgpa}`}
                      size="small"
                      variant="outlined"
                      color={profile?.cgpa >= minCgpa ? 'success' : 'error'}
                    />
                  )}
                  {drive.eligibilityCriteria.maxBacklogs !== undefined && (
                    <Chip
                      label={`Max ${drive.eligibilityCriteria.maxBacklogs} backlogs`}
                      size="small"
                      variant="outlined"
                      color={(profile?.backlogs || 0) <= drive.eligibilityCriteria.maxBacklogs ? 'success' : 'error'}
                    />
                  )}
                </Box>
              </Box>
            )}

            {/* Application Statistics */}
            {drive.transparencyMetrics && (
              <Box sx={{ mb: 2 }}>
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, display: 'block', mb: 0.5 }}>
                  Application Statistics:
                </Typography>
                <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', mb: 1 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <People fontSize="small" color="primary" />
                    <Typography variant="caption">
                      {eligibleCount} eligible
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <Visibility fontSize="small" color="info" />
                    <Typography variant="caption">
                      {viewedCount} viewed
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <Send fontSize="small" color="success" />
                    <Typography variant="caption">
                      {appliedCount} applied
                    </Typography>
                  </Box>
                </Box>
              </Box>
            )}

            {/* CTC Breakdown if available */}
            {drive.ctcBreakdown && (
              <Box sx={{ mb: 2 }}>
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, display: 'block', mb: 0.5 }}>
                  CTC Breakdown:
                </Typography>
                <Typography variant="body2">
                  Base: ₹{drive.ctcBreakdown.base}L | Bonus: ₹{drive.ctcBreakdown.bonus}L
                </Typography>
              </Box>
            )}

            {/* Full deadline */}
            <Box>
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, display: 'block', mb: 0.5 }}>
                Application Deadline:
              </Typography>
              <Typography variant="body2">
                {formatDateShort(drive.deadline)}
              </Typography>
            </Box>
          </CardContent>
        </Box>
      )}

      {/* Apply Modal */}
      <ApplyModal
        open={applyModalOpen}
        onClose={() => setApplyModalOpen(false)}
        drive={drive}
        onApply={handleConfirmApply}
        isLoading={applyMutation.isPending}
      />
      <ExternalConfirmModal
        open={externalConfirmOpen}
        onClose={() => setExternalConfirmOpen(false)}
        drive={drive}
        requiresProof={Boolean(drive.requiresProof)}
        isSubmitting={externalConfirmMutation.isPending}
        onConfirm={(payload) =>
          externalConfirmMutation.mutate({ driveId: drive.id, ...payload })
        }
      />
    </Card>
  );
};

export default DriveCard;
