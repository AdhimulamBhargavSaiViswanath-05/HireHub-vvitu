import { useState, useMemo, useEffect } from 'react';
import { Typography, Box, Chip, useTheme } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { BusinessCenter as BusinessCenterIcon } from '@mui/icons-material';
import { driveService } from '../../../services/driveService';
import { applicationService } from '../../../services/applicationService';
import { studentService } from '../../../services/studentService';
import { checkEligibility } from '../../../utils/eligibilityChecker';
import DriveList from '../../../components/drives/DriveList';
import DriveFilters from '../../../components/drives/DriveFilters';
import {
  pageBackgroundStyle,
  heroSectionStyle,
  pageShellSx,
} from '../../../theme/designSystem';

const ActiveDrives = () => {
  const theme = useTheme();
  const [searchParams, setSearchParams] = useSearchParams();
  const [initialExpandedDrive, setInitialExpandedDrive] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    branch: 'All',
    driveType: 'All',
    location: 'All',
    minCtc: 0,
    maxCtc: 50,
    showOnlyEligible: false,
    showExpired: false, // Hidden by default for cleaner UI
    applicationStatus: 'all', // all, applied, notApplied
    sortBy: 'deadline', // deadline, ctcHigh, ctcLow, recent
    datePosted: 'all', // all, today, lastWeek, lastMonth, custom
    dateFrom: null,
    dateTo: null
  });

  // Update search filter when URL search param changes
  useEffect(() => {
    const searchParam = searchParams.get('search');
    if (searchParam && searchParam !== filters.search) {
      setFilters(prev => ({ ...prev, search: searchParam }));
    }
  }, [searchParams]);

  // Fetch student profile for accurate eligibility checks
  const { data: profile } = useQuery({
    queryKey: ['student-profile'],
    queryFn: studentService.getProfile,
  });

  // Fetch drives with backend filtering
  const driveParams = useMemo(() => {
    const params = {};
    
    // Backend filters
    if (filters.minCtc > 0) params.min_ctc = filters.minCtc;
    if (filters.maxCtc < 50) params.max_ctc = filters.maxCtc;
    if (filters.location !== 'All') params.location = filters.location;
    if (filters.showOnlyEligible) params.filter_eligible = true;
    
    return params;
  }, [filters]);

  // Fetch ALL drives (without eligibility filter) for accurate total count
  const { data: totalDrivesData = [] } = useQuery({
    queryKey: ['drives-total'],
    queryFn: () => driveService.getAllDrives({}),
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
  });

  const { data: allDrives = [], isLoading: drivesLoading } = useQuery({
    queryKey: ['drives', driveParams],
    queryFn: () => driveService.getAllDrives(driveParams)
  });

  // Fetch applications to show applied status
  const { data: applications = [] } = useQuery({
    queryKey: ['myApplications'],
    queryFn: applicationService.getMyApplications
  });

  const appliedDriveIds = applications.map(app => app.driveId);

  // Student info for eligibility (S2: pass full profile incl. gender/years/backlogs)
  const student = useMemo(() => {
    const p = profile || {};
    return {
      branch: p.branch,
      cgpa: p.cgpa,
      backlogs: p.backlogs ?? p.totalBacklogs ?? 0,
      activeBacklogs: p.activeBacklogs ?? 0,
      year: p.currentYear || p.year,
      currentYear: p.currentYear || p.year,
      gender: p.gender || p.sex,
      sex: p.sex || p.gender,
      rollNumber: p.rollNo || p.rollNumber || p.rollno,
      rollNo: p.rollNo || p.rollNumber || p.rollno,
    };
  }, [profile]);

  // Filter and categorize drives
  const filteredDrives = useMemo(() => {
    let filtered = allDrives.filter(drive => {
      if (!drive) return false;

      // Search filter
      if (filters.search) {
        const search = filters.search.toLowerCase();
        const company = (drive.company || '').toLowerCase();
        const role = (drive.role || '').toLowerCase();
        if (!company.includes(search) && !role.includes(search)) {
          return false;
        }
      }

      // Branch filter
      if (filters.branch !== 'All') {
        const branches = drive.eligibilityCriteria?.branches || [];
        if (!branches.includes(filters.branch)) {
          return false;
        }
      }

        // Drive Type filter (normalized compare: allow 'On Campus' or 'On-Campus')
        if (filters.driveType && filters.driveType !== 'All') {
          const desired = String(filters.driveType || '').toLowerCase().replace('-', ' ');
          const driveTypeVal = String(drive.driveCategory || drive.driveType || '').toLowerCase().replace('-', ' ');
          if (!driveTypeVal || driveTypeVal !== desired) return false;
        }

      // Location filter
      if (filters.location !== 'All') {
        const driveLocations = Array.isArray(drive.location) ? drive.location : [drive.location || ''];
        if (!driveLocations.some(loc => loc === filters.location)) {
          return false;
        }
      }

      // CTC filter
      const ctc = drive.ctc || 0;
      if (ctc < filters.minCtc || (filters.maxCtc < 50 && ctc > filters.maxCtc)) {
        return false;
      }

      // Eligibility filter - SKIP frontend filtering when backend already filtered
      // When showOnlyEligible=true, backend filters via filter_eligible=true
      // So we trust backend results and don't double-filter here
      // (Backend filtering is more reliable as it uses actual profile data from DB)

      // Expired filter
      if (!filters.showExpired && drive.isExpired) {
        return false;
      }

      // Date posted filter
      if (drive.postedDate) {
        const postedDate = new Date(drive.postedDate);
        const now = new Date();

        // Preset filters
        if (filters.datePosted && filters.datePosted !== 'all' && filters.datePosted !== 'custom') {
          const daysDiff = Math.floor((now - postedDate) / (1000 * 60 * 60 * 24));
          if (filters.datePosted === 'today' && daysDiff > 0) return false;
          if (filters.datePosted === 'lastWeek' && daysDiff > 7) return false;
          if (filters.datePosted === 'lastMonth' && daysDiff > 30) return false;
        }

        // Custom date range
        if (filters.dateFrom || filters.dateTo) {
          const from = filters.dateFrom ? new Date(filters.dateFrom) : null;
          const to = filters.dateTo ? new Date(filters.dateTo) : null;
          if (from && postedDate < from) return false;
          if (to && postedDate > to) return false;
        }
      }

      return true;
    });

    // Application status filter
    if (filters.applicationStatus === 'applied') {
      filtered = filtered.filter(d => appliedDriveIds.includes(d.id));
    } else if (filters.applicationStatus === 'notApplied') {
      filtered = filtered.filter(d => !appliedDriveIds.includes(d.id));
    }

    // Sorting
    filtered.sort((a, b) => {
      switch (filters.sortBy) {
        case 'deadline':
          return new Date(a.deadline) - new Date(b.deadline);
        case 'deadlineLate':
          return new Date(b.deadline) - new Date(a.deadline);
        case 'ctcHigh':
          return (b.ctc || 0) - (a.ctc || 0);
        case 'ctcLow':
          return (a.ctc || 0) - (b.ctc || 0);
        case 'recent':
          return new Date(b.postedDate) - new Date(a.postedDate);
        case 'oldest':
          return new Date(a.postedDate) - new Date(b.postedDate);
        default:
          return 0;
      }
    });

    return filtered;
  }, [allDrives, filters, student]);

  // Categorize drives
  const activeDrives = filteredDrives.filter(d => d && !d.isExpired);
  const expiredDrives = filteredDrives.filter(d => d && d.isExpired);

  // Calculate total active drives from totalDrivesData (unfiltered count)
  const totalActiveCount = totalDrivesData.filter(d => d && !d.isExpired).length;

  const eligibleCount = activeDrives.filter(drive => 
    drive && drive.eligibilityCriteria && checkEligibility(student, drive.eligibilityCriteria).isEligible
  ).length;

  // Handle URL parameter for auto-opening a specific drive
  useEffect(() => {
    const openDriveId = searchParams.get('openDrive');
    if (openDriveId && allDrives.length > 0) {
      setInitialExpandedDrive(openDriveId);
      // Clear the parameter after setting it
      searchParams.delete('openDrive');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, allDrives, setSearchParams]);

  const handleClearFilters = () => {
    setFilters({
      search: '',
      branch: 'All',
      driveType: 'All',
      location: 'All',
      minCtc: 0,
      maxCtc: 50,
      showOnlyEligible: false,
      showExpired: false,
      applicationStatus: 'all',
      sortBy: 'deadline',
      datePosted: 'all',
      dateFrom: null,
      dateTo: null,
    });
  };

  // Derive dynamic location suggestions from fetched drives (exclude expired unless showExpired enabled)
  const locationsFromDrives = useMemo(() => {
    const set = new Set();
    if (!Array.isArray(allDrives)) return [];
    allDrives.forEach(drive => {
      if (!drive) return;
      if (!filters.showExpired && drive.isExpired) return; // skip expired when not showing
      const loc = drive.location;
      if (!loc) return;
      if (Array.isArray(loc)) {
        loc.forEach(l => { if (l && String(l).trim()) set.add(String(l).trim()); });
      } else if (typeof loc === 'string') {
        // allow comma-separated locations in a string
        String(loc).split(',').map(s => s.trim()).filter(Boolean).forEach(s => set.add(s));
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [allDrives, filters.showExpired]);

  return (
    <Box sx={{ ...pageBackgroundStyle(theme), ...pageShellSx }}>
      {/* Gradient Hero Section */}
      <Box sx={heroSectionStyle(theme)}>
        <Box sx={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', gap: 3, flexWrap: 'wrap' }}>
          <Box
            sx={{
              width: 80,
              height: 80,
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
              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
            }}
          >
            <BusinessCenterIcon sx={{ fontSize: 40, color: '#fff' }} />
          </Box>
          <Box sx={{ flex: 1, minWidth: 200 }}>
            <Typography variant="h4" sx={{ fontWeight: 700, color: '#fff', mb: 1 }}>
              Placement Drives
            </Typography>
            <Typography variant="body1" sx={{ color: 'rgba(255, 255, 255, 0.9)' }}>
              Browse and apply to placement opportunities
            </Typography>
            <Box sx={{ mt: 1.5, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              <Chip label={`Total Drives: ${totalActiveCount}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
              <Chip label={`Active: ${activeDrives.length}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
              <Chip label={`Eligible: ${eligibleCount}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
              <Chip label={`Applied: ${appliedDriveIds.length}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
            </Box>
          </Box>
        </Box>
      </Box>

      <Box sx={{ width: '100%' }}>
        {/* Filters */}
        <DriveFilters 
          filters={filters} 
          onFilterChange={setFilters}
          onClearFilters={handleClearFilters}
          locations={locationsFromDrives}
          showFilters={showFilters}
        />

        {/* Drive List - Show all filtered drives */}
        <DriveList 
          drives={filteredDrives} 
          appliedDrives={appliedDriveIds}
          applications={applications}
          isLoading={drivesLoading}
          filters={filters}
          onFilterChange={setFilters}
          searchTerm={filters.search}
          initialExpandedDriveId={initialExpandedDrive}
          showFilters={showFilters}
          onToggleFilters={() => setShowFilters((prev) => !prev)}
        />
      </Box>
    </Box>
  );
};

export default ActiveDrives;
