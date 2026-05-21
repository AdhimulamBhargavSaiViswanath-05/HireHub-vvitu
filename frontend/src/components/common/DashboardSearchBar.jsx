import { 
  Paper, 
  InputBase, 
  IconButton, 
  Box,
  CircularProgress,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  ListItemIcon,
  Typography,
  Chip,
  Divider,
  Popper,
  ClickAwayListener
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import BusinessIcon from '@mui/icons-material/Business';
import CloseIcon from '@mui/icons-material/Close';
import TrendingIcon from '@mui/icons-material/TrendingUp';
import { useState, useRef, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { driveService } from '../../services/driveService';
import { useNavigate } from 'react-router-dom';

const DashboardSearchBar = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [open, setOpen] = useState(false);
  const searchRef = useRef(null);
  const navigate = useNavigate();

  const { data: drives, isLoading } = useQuery({
    queryKey: ['active-drives'],
    queryFn: driveService.getActiveDrives,
    staleTime: 5 * 60 * 1000
  });

  const activeDrives = Array.isArray(drives) ? drives : (drives?.items || []);

  // Filter drives based on search
  const filteredDrives = activeDrives.filter(drive => {
    if (!searchTerm) return false;
    const term = searchTerm.toLowerCase();
    
    // Handle location as string or object
    const locationStr = typeof drive.location === 'string' 
      ? drive.location 
      : drive.location?.city || drive.location?.state || '';
    
    return (
      drive.company?.toLowerCase().includes(term) ||
      drive.role?.toLowerCase().includes(term) ||
      locationStr.toLowerCase().includes(term)
    );
  }).slice(0, 5); // Show max 5 results

  const handleSearch = (e) => {
    const value = e.target.value;
    setSearchTerm(value);
    setOpen(value.length > 0);
  };

  const handleSelectDrive = () => {
    // Navigate to drives list with search term instead of individual drive
    navigate(`/student/drives?search=${encodeURIComponent(searchTerm)}`);
    setSearchTerm('');
    setOpen(false);
  };

  const handleClear = () => {
    setSearchTerm('');
    setOpen(false);
  };

  const handleViewAll = () => {
    navigate(`/student/drives?search=${searchTerm}`);
    setSearchTerm('');
    setOpen(false);
  };

  return (
    <ClickAwayListener onClickAway={() => setOpen(false)}>
      <Box sx={{ position: 'relative', width: '100%', maxWidth: 600, mx: 'auto' }}>
        <Paper
          ref={searchRef}
          sx={{
            p: '2px 4px',
            display: 'flex',
            alignItems: 'center',
            boxShadow: 2,
            transition: 'box-shadow 0.3s',
            '&:focus-within': {
              boxShadow: 4
            }
          }}
        >
          <IconButton sx={{ p: '10px' }} aria-label="search">
            <SearchIcon />
          </IconButton>
          <InputBase
            sx={{ ml: 1, flex: 1 }}
            placeholder="Search companies, roles, locations..."
            value={searchTerm}
            onChange={handleSearch}
            onFocus={() => searchTerm && setOpen(true)}
          />
          {isLoading && <CircularProgress size={20} sx={{ mr: 1 }} />}
          {searchTerm && (
            <IconButton sx={{ p: '10px' }} onClick={handleClear} aria-label="clear search">
              <CloseIcon />
            </IconButton>
          )}
        </Paper>

        {/* Search Results Dropdown */}
        {open && (
          <Paper
            sx={{
              position: 'absolute',
              top: '100%',
              left: 0,
              right: 0,
              mt: 1,
              maxHeight: 400,
              overflow: 'auto',
              zIndex: 1300,
              boxShadow: 4
            }}
          >
            {filteredDrives.length > 0 ? (
              <>
                <List sx={{ py: 0 }}>
                  {filteredDrives.map((drive) => {
                    const daysLeft = Math.ceil((new Date(drive.deadline) - new Date()) / (1000 * 60 * 60 * 24));
                    return (
                      <ListItem key={drive.id} disablePadding>
                        <ListItemButton onClick={handleSelectDrive}>
                          <ListItemIcon>
                            <BusinessIcon color="primary" />
                          </ListItemIcon>
                          <ListItemText
                            primary={
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                  {drive.company}
                                </Typography>
                                <Chip 
                                  label={`₹${drive.ctc}L`} 
                                  size="small" 
                                  color="primary" 
                                  variant="outlined"
                                  sx={{ height: 20, fontSize: '0.7rem' }}
                                />
                              </Box>
                            }
                            secondary={
                              <span style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}>
                                <Typography component="span" variant="caption" color="text.secondary">
                                  {drive.role}
                                </Typography>
                                <Typography component="span" variant="caption">•</Typography>
                                <Typography 
                                  component="span"
                                  variant="caption" 
                                  color={daysLeft <= 2 ? 'error.main' : daysLeft <= 7 ? 'warning.main' : 'success.main'}
                                >
                                  {daysLeft}d left
                                </Typography>
                              </span>
                            }
                          />
                        </ListItemButton>
                      </ListItem>
                    );
                  })}
                </List>
                {activeDrives.filter(d => {
                  const term = searchTerm.toLowerCase();
                  const locationStr = typeof d.location === 'string' 
                    ? d.location 
                    : d.location?.city || d.location?.state || '';
                  return d.company?.toLowerCase().includes(term) || 
                         d.role?.toLowerCase().includes(term) || 
                         locationStr.toLowerCase().includes(term);
                }).length > 5 && (
                  <>
                    <Divider />
                    <ListItem>
                      <ListItemButton onClick={handleViewAll}>
                        <ListItemText
                          primary={
                            <Typography variant="body2" color="primary" sx={{ fontWeight: 600, textAlign: 'center' }}>
                              View all results →
                            </Typography>
                          }
                        />
                      </ListItemButton>
                    </ListItem>
                  </>
                )}
              </>
            ) : (
              <Box sx={{ p: 3, textAlign: 'center' }}>
                <Typography variant="body2" color="text.secondary">
                  No drives found for "{searchTerm}"
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Try searching by company name, role, or location
                </Typography>
              </Box>
            )}
          </Paper>
        )}
      </Box>
    </ClickAwayListener>
  );
};

export default DashboardSearchBar;
