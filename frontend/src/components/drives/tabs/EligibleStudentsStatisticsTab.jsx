// Eligible Students & Process Tab
import { useState, useMemo } from 'react';
import { Box, Typography, Chip, FormControl, Select, MenuItem, InputAdornment, TextField, CircularProgress, Alert, Grid, Stack, useTheme } from '@mui/material';
import { Search } from '@mui/icons-material';
import { alpha } from '@mui/material/styles';
import { useQuery } from '@tanstack/react-query';
import { driveService } from '../../../services/driveService';
import { softInsetStyle } from '../../../theme/designSystem';

const defaultProcess = [
  { name: 'Online Test', description: 'Aptitude + Technical + Coding' },
  { name: 'Technical Interview', description: 'Deep-dive technical discussion' },
  { name: 'HR Interview', description: 'Behavioral & cultural fit' },
  { name: 'Offer Discussion', description: 'Final compensation & role' }
];

const EligibleStudentsStatisticsTab = ({ drive }) => {
  const theme = useTheme();
  const [sortBy, setSortBy] = useState('name');
  const [filterBranch, setFilterBranch] = useState('all');
  const [filterStatus, setFilterStatus] = useState('applied');
  const [searchQuery, setSearchQuery] = useState('');
  
  const { data: eligibleStudentsData, isLoading: studentsLoading, isError, error } = useQuery({
    queryKey: ['eligible-students', drive.id],
    queryFn: () => driveService.getEligibleStudents(drive.id),
    enabled: !!drive.id,
    retry: 2,
    staleTime: 0, // Always refetch when tab is opened to show latest applied status
    refetchOnMount: 'always', // Ensure fresh data when component mounts
  });

  const eligibleStudents = useMemo(() => eligibleStudentsData?.students || [], [eligibleStudentsData]);
  const uniqueBranches = useMemo(() => [...new Set(eligibleStudents.map(s => s.branch).filter(Boolean))].sort(), [eligibleStudents]);

  const filteredStudents = useMemo(() => {
    return eligibleStudents
      .filter(student => {
        if (searchQuery) {
          const search = searchQuery.toLowerCase();
          const matchesSearch = (
            student.name?.toLowerCase().includes(search) ||
            student.rollno?.toLowerCase().includes(search) ||
            student.branch?.toLowerCase().includes(search)
          );
          if (!matchesSearch) return false;
        }
        if (filterBranch !== 'all' && student.branch !== filterBranch) return false;
        if (filterStatus === 'applied' && !student.hasApplied && !student.isCurrentUser) return false;
        if (filterStatus === 'not-applied' && student.hasApplied) return false;
        return true;
      })
      .sort((a, b) => {
        // Priority 1: Current user who applied first
        if (a.isCurrentUser && a.hasApplied) return -1;
        if (b.isCurrentUser && b.hasApplied) return 1;
        
        // Priority 2: Current user (even if not applied)
        if (a.isCurrentUser) return -1;
        if (b.isCurrentUser) return 1;
        
        // Priority 3: Applied students
        if (a.hasApplied && !b.hasApplied) return -1;
        if (!a.hasApplied && b.hasApplied) return 1;
        
        // Priority 4: Sort by selected criteria
        switch (sortBy) {
          case 'name': return (a.name || '').localeCompare(b.name || '');
          case 'branch': return (a.branch || '').localeCompare(b.branch || '');
          default: return 0;
        }
      });
  }, [eligibleStudents, searchQuery, sortBy, filterBranch, filterStatus]);

  // Process/Selection rounds
  // Normalize selectionProcess to array of objects
  const process = useMemo(() => {
    const sp = drive.selectionProcess;
    
    if (!sp) return defaultProcess;
    
    // If it's a string, split by arrow and convert to objects
    if (typeof sp === 'string') {
      const rounds = sp.split('→').map(s => s.trim()).filter(Boolean);
      if (rounds.length === 0) return defaultProcess;
      return rounds.map(name => ({ name, description: '' }));
    }
    
    // If it's already an array
    if (Array.isArray(sp)) {
      if (sp.length === 0) return defaultProcess;
      // Check if items are objects or strings
      return sp.map(item => {
        if (typeof item === 'string') {
          return { name: item.trim(), description: '' };
        }
        return { name: item.name || item, description: item.description || '' };
      });
    }
    
    return defaultProcess;
  }, [drive.selectionProcess]);

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', gap: { xs: 1, sm: 1.25, md: 1.5 } }}>
      {/* Students Table - Full Width */}
      <Box sx={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
        {studentsLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', flex: 1, py: 4 }}>
            <CircularProgress />
          </Box>
        ) : isError ? (
          <Alert severity="error">
            <Typography variant="body2">Failed to load eligible students data</Typography>
            <Typography variant="caption" color="text.secondary">{error?.message || 'Unknown error'}</Typography>
          </Alert>
        ) : eligibleStudents.length === 0 ? (
          <Alert severity="info">
            <Typography variant="body2">No eligible students found for this drive</Typography>
          </Alert>
        ) : (
          <Box sx={{ display: 'flex', flexDirection: 'column', flex: 1, gap: 1 }}>
            {/* Header with Title */}
            <Typography variant="h6" sx={{ fontWeight: 700, color: 'primary.main', fontSize: { xs: '0.95rem', sm: '1rem' }, m: 0 }}>
              Eligible Students
            </Typography>

            {/* Compact Filter Row - Single line matching table width */}
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={0.75} sx={{ width: '100%', display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '2fr 1fr 1fr 1fr' }, gap: { xs: 0.75, sm: 0.75 } }}>
              <TextField
                size="small"
                placeholder="Search..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Search fontSize="small" />
                    </InputAdornment>
                  )
                }}
                sx={{ width: '100%', fontSize: '0.75rem' }}
              />
              <FormControl size="small" sx={{ width: '100%' }}>
                <Select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  sx={{ fontSize: '0.75rem' }}
                >
                  <MenuItem value="name" sx={{ fontSize: '0.75rem' }}>Sort by Name</MenuItem>
                  <MenuItem value="branch" sx={{ fontSize: '0.75rem' }}>Sort by Branch</MenuItem>
                </Select>
              </FormControl>
              <FormControl size="small" sx={{ width: '100%' }}>
                <Select
                  value={filterBranch}
                  onChange={(e) => setFilterBranch(e.target.value)}
                  sx={{ fontSize: '0.75rem' }}
                >
                  <MenuItem value="all" sx={{ fontSize: '0.75rem' }}>All Branches</MenuItem>
                  {uniqueBranches.map(branch => (
                    <MenuItem key={branch} value={branch} sx={{ fontSize: '0.75rem' }}>{branch}</MenuItem>
                  ))}
                </Select>
              </FormControl>
              <FormControl size="small" sx={{ width: '100%' }}>
                <Select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  sx={{ fontSize: '0.75rem' }}
                >
                  <MenuItem value="all" sx={{ fontSize: '0.75rem' }}>All Status</MenuItem>
                  <MenuItem value="applied" sx={{ fontSize: '0.75rem' }}>Applied</MenuItem>
                  <MenuItem value="not-applied" sx={{ fontSize: '0.75rem' }}>Not Applied</MenuItem>
                </Select>
              </FormControl>
            </Stack>

            {/* Student Table - Responsive Height */}
            <Box sx={{
              ...softInsetStyle(theme),
              border: `1px solid ${alpha(theme.palette.divider, 0.6)}`,
              borderRadius: 1,
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              maxHeight: '350px',
              minHeight: '250px'
            }}>
              {/* Table Header */}
              <Box sx={{ 
                display: 'grid', 
                gridTemplateColumns: '0.4fr 2fr 1.5fr 1fr 1fr',
                gap: 2, 
                py: 0.55,
                px: 0.8,
                bgcolor: alpha(theme.palette.primary.main, 0.12),
                color: 'primary.dark',
                fontWeight: 700
              }}>
                <Typography variant="body2" sx={{ fontWeight: 700, fontSize: 10 }}>S.No</Typography>
                <Typography variant="body2" sx={{ fontWeight: 700, fontSize: 10 }}>Student Name</Typography>
                <Typography variant="body2" sx={{ fontWeight: 700, fontSize: 10 }}>Roll Number</Typography>
                <Typography variant="body2" sx={{ fontWeight: 700, fontSize: 10 }}>Branch</Typography>
                <Typography variant="body2" sx={{ fontWeight: 700, textAlign: 'center', fontSize: 10 }}>Status</Typography>
              </Box>
              
              {/* Table Body - Scrollable */}
              <Box sx={{ overflowY: 'auto', flex: 1 }}>
                {filteredStudents.length === 0 ? (
                  <Box sx={{ p: 3, textAlign: 'center' }}>
                    <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.75rem' }}>
                      No students match your filters
                    </Typography>
                  </Box>
                ) : (
                  filteredStudents.map((student, index) => (
                    <Box
                      key={student._id || index}
                      sx={{
                        display: 'grid',
                        gridTemplateColumns: '0.4fr 2fr 1.5fr 1fr 1fr',
                        gap: 2,
                        py: 0.45,
                        px: 0.8,
                        borderBottom: 1,
                        borderColor: 'divider',
                        '&:hover': { bgcolor: 'action.hover' },
                        '&:last-child': { borderBottom: 0 },
                        bgcolor: student.isCurrentUser ? alpha(theme.palette.primary.main, 0.08) : 'inherit'
                      }}
                    >
                      <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.75rem' }}>
                        {index + 1}
                      </Typography>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        <Typography variant="body2" sx={{ fontWeight: student.isCurrentUser ? 600 : 400, fontSize: '0.75rem' }}>
                          {student.name}
                        </Typography>
                        {student.isCurrentUser && (
                          <Chip label="You" size="small" color="primary" sx={{ height: 18, fontSize: '0.65rem' }} />
                        )}
                      </Box>
                      <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.75rem' }}>
                        {student.rollno || 'N/A'}
                      </Typography>
                      <Chip
                        label={student.branch || 'N/A'}
                        size="small"
                        variant="outlined"
                        sx={{ width: 'fit-content', fontSize: '0.65rem', height: 20 }}
                      />
                      <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                        {student.hasApplied ? (
                          <Chip 
                            label="✓ Applied" 
                            size="small" 
                            color="success"
                            sx={{ fontWeight: 600, fontSize: '0.65rem', height: 20 }}
                          />
                        ) : (
                          <Chip 
                            label="Not Applied" 
                            size="small" 
                            variant="outlined"
                            color="default"
                            sx={{ fontSize: '0.65rem', height: 20 }}
                          />
                        )}
                      </Box>
                    </Box>
                  ))
                )}
              </Box>
              
              {/* Table Footer */}
              <Box sx={{ ...softInsetStyle(theme), p: 0.75, borderTop: 1, borderColor: 'divider', textAlign: 'center' }}>
                <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem' }}>
                  Showing {filteredStudents.length} of {eligibleStudents.length} eligible students
                </Typography>
              </Box>
            </Box>
          </Box>
        )}
      </Box>

      {/* Selection Process - Horizontal Timeline */}
      <Box>
        <Typography variant="h6" sx={{ fontWeight: 700, mb: { xs: 1, sm: 1.25, md: 1.5 }, color: 'primary.main', fontSize: { xs: '0.95rem', sm: '1rem' } }}>
          Selection Process
        </Typography>
        
        {/* Horizontal Stepper/Timeline - COMPACT */}
        <Box sx={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: 0.5,
          overflowX: 'auto',
          pb: 1
        }}>
          {process.map((round, index) => {
            const roundInfo = typeof round === 'string' ? { name: round, description: '' } : round;
            return (
              <Box key={index} sx={{ display: 'flex', alignItems: 'center', minWidth: 'fit-content' }}>
                {/* Round Circle with Number - SMALLER */}
                <Box sx={{ 
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 0.5,
                  minWidth: 100
                }}>
                  <Box sx={{
                    width: 32,
                    height: 32,
                    borderRadius: '50%',
                    bgcolor: index === 0 ? 'primary.main' : ((theme) => theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.12)' : 'grey.300'),
                    color: index === 0 ? 'white' : ((theme) => theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.7)' : 'grey.600'),
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 700,
                    fontSize: '0.875rem',
                    boxShadow: index === 0 ? 1 : 0
                  }}>
                    {index + 1}
                  </Box>
                  <Box sx={{ textAlign: 'center' }}>
                    <Typography 
                      variant="body2" 
                      sx={{ 
                        fontWeight: 600,
                        fontSize: '0.75rem',
                        mb: 0.25
                      }}
                    >
                      {roundInfo.name}
                    </Typography>
                    {roundInfo.description && (
                      <Typography 
                        variant="caption" 
                        color="text.secondary"
                        sx={{ fontSize: '0.65rem' }}
                      >
                        {roundInfo.description}
                      </Typography>
                    )}
                  </Box>
                </Box>
                
                {/* Arrow Connector - SHORTER */}
                {index < process.length - 1 && (
                  <Box sx={{ 
                    width: 40,
                    height: 2,
                    bgcolor: (theme) => theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.12)' : 'grey.300',
                    mx: 0.5,
                    flexShrink: 0
                  }} />
                )}
              </Box>
            );
          })}
        </Box>
      </Box>
    </Box>
  );
};

export default EligibleStudentsStatisticsTab;
