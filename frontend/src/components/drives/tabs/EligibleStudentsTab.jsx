import { useState, useMemo } from 'react';
import { Box, Typography, Chip, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, FormControl, Select, MenuItem, InputAdornment, TextField, CircularProgress, Alert } from '@mui/material';
import Search from '@mui/icons-material/Search';
import People from '@mui/icons-material/People';
import CheckCircle from '@mui/icons-material/CheckCircle';
import ArrowUpward from '@mui/icons-material/ArrowUpward';
import { useQuery } from '@tanstack/react-query';
import { driveService } from '../../../services/driveService';
import { elevatedSurfaceStyle, softInsetStyle } from '../../../theme/designSystem';

const EligibleStudentsTab = ({ drive }) => {
  const [sortBy, setSortBy] = useState('name');
  const [filterBranch, setFilterBranch] = useState('all');
  const [filterStatus, setFilterStatus] = useState('applied');
  const [searchQuery, setSearchQuery] = useState('');
  
  const { data: eligibleStudentsData, isLoading: studentsLoading } = useQuery({
    queryKey: ['eligible-students', drive.id],
    queryFn: () => driveService.getEligibleStudents(drive.id),
    enabled: !!drive.id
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
        if (filterStatus === 'applied' && !student.hasApplied) return false;
        if (filterStatus === 'not-applied' && student.hasApplied) return false;
        return true;
      })
      .sort((a, b) => {
        switch (sortBy) {
          case 'name': return (a.name || '').localeCompare(b.name || '');
          case 'cgpa': return (b.cgpa || 0) - (a.cgpa || 0);
          case 'branch': return (a.branch || '').localeCompare(b.branch || '');
          default: return 0;
        }
      });
  }, [eligibleStudents, searchQuery, sortBy, filterBranch, filterStatus]);

  return (
    <Box>
      <Typography variant="subtitle2" sx={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 0.5, mb: 1 }}>
        <People fontSize="small" /> Eligible Students {eligibleStudents.length > 0 && `(${eligibleStudents.length})`}
      </Typography>

      {studentsLoading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}><CircularProgress size={24} /></Box>
      ) : eligibleStudents.length === 0 ? (
        <Alert severity="info" sx={{ py: 0.5 }}>
          <Typography variant="caption" sx={{ fontWeight: 600 }}>No eligible students found</Typography>
        </Alert>
      ) : (
        <>
          {/* Compact Filters */}
          <Box sx={{ display: 'flex', gap: 1, mb: 1.5, flexWrap: 'wrap' }}>
            <TextField size="small" placeholder="Search..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
              sx={{ flex: 1, minWidth: 150, '& .MuiInputBase-root': { fontSize: '0.75rem' } }}
              InputProps={{ startAdornment: <InputAdornment position="start"><Search fontSize="small" /></InputAdornment> }}
            />
            <FormControl size="small" sx={{ minWidth: 100 }}>
              <Select value={sortBy} onChange={(e) => setSortBy(e.target.value)} sx={{ fontSize: '0.75rem' }}>
                <MenuItem value="name">Name</MenuItem>
                <MenuItem value="cgpa">CGPA</MenuItem>
                <MenuItem value="branch">Branch</MenuItem>
              </Select>
            </FormControl>
            <FormControl size="small" sx={{ minWidth: 100 }}>
              <Select value={filterBranch} onChange={(e) => setFilterBranch(e.target.value)} sx={{ fontSize: '0.75rem' }}>
                <MenuItem value="all">All Branches</MenuItem>
                {uniqueBranches.map(branch => <MenuItem key={branch} value={branch}>{branch}</MenuItem>)}
              </Select>
            </FormControl>
            <FormControl size="small" sx={{ minWidth: 100 }}>
              <Select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} sx={{ fontSize: '0.75rem' }}>
                <MenuItem value="all">All Status</MenuItem>
                <MenuItem value="applied">Applied</MenuItem>
                <MenuItem value="not-applied">Not Applied</MenuItem>
              </Select>
            </FormControl>
          </Box>

          {/* Compact Table */}
          <TableContainer component={Paper} variant="outlined" sx={(theme) => ({ ...elevatedSurfaceStyle(theme), ...softInsetStyle(theme), maxHeight: 300 })}>
            <Table size="small" stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ bgcolor: 'primary.main', color: 'primary.contrastText', fontWeight: 600, fontSize: '0.75rem', py: 0.5 }}>#</TableCell>
                  <TableCell sx={{ bgcolor: 'primary.main', color: 'primary.contrastText', fontWeight: 600, fontSize: '0.75rem', py: 0.5 }}>Roll Number</TableCell>
                  <TableCell sx={{ bgcolor: 'primary.main', color: 'primary.contrastText', fontWeight: 600, fontSize: '0.75rem', py: 0.5 }}>Name</TableCell>
                  <TableCell sx={{ bgcolor: 'primary.main', color: 'primary.contrastText', fontWeight: 600, fontSize: '0.75rem', py: 0.5 }}>Branch</TableCell>
                  <TableCell sx={{ bgcolor: 'primary.main', color: 'primary.contrastText', fontWeight: 600, fontSize: '0.75rem', py: 0.5 }}>CGPA</TableCell>
                  <TableCell sx={{ bgcolor: 'primary.main', color: 'primary.contrastText', fontWeight: 600, fontSize: '0.75rem', py: 0.5 }}>Status</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredStudents.length === 0 ? (
                  <TableRow><TableCell colSpan={6} align="center" sx={{ py: 2 }}>
                    <Typography variant="caption" color="text.secondary">No students found</Typography>
                  </TableCell></TableRow>
                ) : (
                  filteredStudents.slice(0, 50).map((student, index) => (
                    <TableRow key={student.rollno || index} hover sx={{ bgcolor: student.isCurrentUser ? 'success.lighter' : 'inherit' }}>
                      <TableCell sx={{ fontSize: '0.7rem', py: 0.5 }}>{index + 1}</TableCell>
                      <TableCell sx={{ fontSize: '0.7rem', py: 0.5 }}>{student.rollno || 'N/A'}</TableCell>
                      <TableCell sx={{ fontSize: '0.7rem', py: 0.5, fontWeight: student.isCurrentUser ? 600 : 400 }}>
                        {student.name || 'N/A'}
                        {student.isCurrentUser && <Chip label="You" size="small" color="success" sx={{ ml: 0.5, height: 16, fontSize: '0.6rem' }} />}
                      </TableCell>
                      <TableCell sx={{ fontSize: '0.7rem', py: 0.5 }}><Chip label={student.branch || 'N/A'} size="small" sx={{ height: 16, fontSize: '0.6rem' }} /></TableCell>
                      <TableCell sx={{ fontSize: '0.7rem', py: 0.5 }}>
                        <Chip label={student.cgpa || 'N/A'} size="small" color={(student.cgpa >= 8.5) ? 'success' : (student.cgpa >= 7.0) ? 'primary' : 'default'} sx={{ height: 16, fontSize: '0.6rem' }} />
                      </TableCell>
                      <TableCell sx={{ fontSize: '0.7rem', py: 0.5 }}>
                        {student.hasApplied ? <Chip label="Applied" size="small" color="success" sx={{ height: 16, fontSize: '0.6rem' }} /> : <Chip label="Pending" size="small" variant="outlined" sx={{ height: 16, fontSize: '0.6rem' }} />}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>

          {filteredStudents.length > 0 && (
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
              Showing {Math.min(filteredStudents.length, 50)} of {eligibleStudents.length} students
            </Typography>
          )}
        </>
      )}
    </Box>
  );
};

export default EligibleStudentsTab;
