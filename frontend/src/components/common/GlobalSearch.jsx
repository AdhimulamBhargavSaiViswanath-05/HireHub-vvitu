import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  TextField,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  ListItemIcon,
  Typography,
  Box,
  Chip,
  InputAdornment,
  IconButton,
  Divider,
  Stack
} from '@mui/material';
import Search from '@mui/icons-material/Search';
import Close from '@mui/icons-material/Close';
import Business from '@mui/icons-material/Business';
import Assignment from '@mui/icons-material/Assignment';
import Person from '@mui/icons-material/Person';
import Event from '@mui/icons-material/Event';
import HistoryIcon from '@mui/icons-material/History';
import TipsAndUpdates from '@mui/icons-material/TipsAndUpdates';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { driveService } from '../../services/driveService';
import { applicationService } from '../../services/applicationService';
import { useDebounce } from '../../utils/hooks/useDebounce';
import { useAuth } from '../../context/AuthContext';

const RECENT_SEARCHES_KEY = 'globalSearchRecent';
const MAX_RECENT_SEARCHES = 5;

const GlobalSearch = ({ open, onClose }) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [recentSearches, setRecentSearches] = useState([]);
  
  // Debounce search term for better performance (300ms delay)
  const debouncedSearchTerm = useDebounce(searchTerm, 300);

  // Load recent searches from localStorage
  useEffect(() => {
    const saved = localStorage.getItem(RECENT_SEARCHES_KEY);
    if (saved) {
      try {
        setRecentSearches(JSON.parse(saved));
      } catch (e) {
        setRecentSearches([]);
      }
    }
  }, []);

  // Save search to recent searches
  const saveRecentSearch = (term) => {
    if (!term || term.length < 2) return;
    
    const updated = [
      term,
      ...recentSearches.filter(s => s !== term)
    ].slice(0, MAX_RECENT_SEARCHES);
    
    setRecentSearches(updated);
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));
  };

  const clearRecentSearches = () => {
    setRecentSearches([]);
    localStorage.removeItem(RECENT_SEARCHES_KEY);
  };

  const { data: drives = [] } = useQuery({
    queryKey: ['drives'],
    queryFn: driveService.getAllDrives
  });

  // Only fetch student-specific data for students
  const { data: applications = [] } = useQuery({
    queryKey: ['applications'],
    queryFn: applicationService.getMyApplications,
    enabled: user?.role === 'student'
  });

  // Fetch calendar events (mock for now - replace with actual API)
  const { data: calendarEvents = [] } = useQuery({
    queryKey: ['calendar-events'],
    queryFn: async () => {
      // This would be replaced with actual calendar service
      return [];
    },
    enabled: false // Enable when calendar API is ready
  });

  const getIcon = (type) => {
    const icons = {
      drive: <Business color="primary" />,
      application: <Assignment color="info" />,
      calendar: <Event color="warning" />
    };
    return icons[type] || <Business />;
  };

  const searchHints = [
    'Try searching for company names like "Google", "Amazon"',
    'Search skills or roles: "Developer", "Analyst", "Intern"',
    'Find roles: "Software Engineer", "Analyst", "Developer"',
    'Look up locations: "Hyderabad", "Bangalore", "Remote"'
  ];

  // Search across all data (using debounced search term)
  const searchResults = [];

  if (debouncedSearchTerm.length >= 2) {
    const term = debouncedSearchTerm.toLowerCase();

    // Search drives
    drives.forEach(drive => {
      if (!drive) return;
      const company = (drive.company || '').toLowerCase();
      const role = (drive.role || '').toLowerCase();
      const location = Array.isArray(drive.location) 
        ? drive.location.join(', ').toLowerCase() 
        : (drive.location || '').toLowerCase();
      
      if (company.includes(term) || role.includes(term) || location.includes(term)) {
        searchResults.push({
          type: 'drive',
          id: drive.id,
          title: `${drive.company || 'Unknown'} - ${drive.role || 'Unknown Role'}`,
          subtitle: `${Array.isArray(drive.location) ? drive.location.join(', ') : (drive.location || 'Unknown')} • ₹${drive.ctc || 0} LPA`,
          link: `/student/drives?openDrive=${drive.id}`
        });
      }
    });

    // Search applications
    applications.forEach(app => {
      if (!app) return;
      const company = (app.companyName || app.company || '').toLowerCase();
      const position = (app.role || app.position || '').toLowerCase();
      
      if (company.includes(term) || position.includes(term)) {
        searchResults.push({
          type: 'application',
          id: app._id || app.id,
          title: `${app.companyName || app.company || 'Unknown'} - ${app.role || app.position || 'Unknown Role'}`,
          subtitle: `Status: ${app.status || 'Unknown'}`,
          link: `/student/applications`
        });
      }
    });

    // Search calendar events (when API is ready)
    calendarEvents.forEach(event => {
      if (!event) return;
      const title = (event.title || '').toLowerCase();
      const description = (event.description || '').toLowerCase();
      
      if (title.includes(term) || description.includes(term)) {
        searchResults.push({
          type: 'calendar',
          id: event.id,
          title: event.title || 'Unknown Event',
          subtitle: event.date ? new Date(event.date).toLocaleDateString() : 'No date',
          link: `/student/calendar`
        });
      }
    });
  }

  const handleResultClick = (result) => {
    saveRecentSearch(searchTerm);
    navigate(result.link);
    onClose();
    setSearchTerm('');
  };

  const handleRecentSearchClick = (term) => {
    setSearchTerm(term);
  };

  const handleClose = () => {
    onClose();
    setSearchTerm('');
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth="md"
      fullWidth
      disableEnforceFocus
      PaperProps={{
        sx: { position: 'fixed', top: 80 }
      }}
      aria-labelledby="global-search-dialog-title"
      aria-describedby="global-search-dialog-description"
    >
      <DialogTitle sx={{ pb: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant="h6">Search Everything</Typography>
          <IconButton onClick={handleClose} size="small">
            <Close />
          </IconButton>
        </Box>
      </DialogTitle>

      <DialogContent dividers sx={{ p: 0 }}>
        <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
          <TextField
            fullWidth
            placeholder="Search drives, applications, documents, events..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            autoFocus
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search />
                </InputAdornment>
              )
            }}
          />
        </Box>

        <Box sx={{ minHeight: 300, maxHeight: 500, overflow: 'auto' }}>
          {searchTerm.length < 2 ? (
            <Box sx={{ p: 3 }}>
              {/* Recent Searches */}
              {recentSearches.length > 0 && (
                <Box sx={{ mb: 3 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <HistoryIcon sx={{ fontSize: 20, color: 'text.secondary' }} />
                      <Typography variant="subtitle2" color="text.secondary">
                        Recent Searches
                      </Typography>
                    </Box>
                    <IconButton size="small" onClick={clearRecentSearches}>
                      <Close sx={{ fontSize: 16 }} />
                    </IconButton>
                  </Box>
                  <Stack spacing={0.5}>
                    {recentSearches.map((term, idx) => (
                      <Box
                        key={idx}
                        onClick={() => handleRecentSearchClick(term)}
                        sx={{
                          p: 1,
                          borderRadius: 1,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 1,
                          '&:hover': {
                            bgcolor: 'action.hover'
                          }
                        }}
                      >
                        <Search sx={{ fontSize: 16, color: 'text.secondary' }} />
                        <Typography variant="body2">{term}</Typography>
                      </Box>
                    ))}
                  </Stack>
                  <Divider sx={{ my: 2 }} />
                </Box>
              )}

              {/* Search Hints */}
              <Box sx={{ textAlign: 'center', mb: 2 }}>
                <Search sx={{ fontSize: 64, color: 'text.disabled', mb: 2 }} />
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                  Type at least 2 characters to search
                </Typography>
                <Typography variant="caption" color="text.secondary" display="block">
                  Search across drives, applications, documents, and calendar
                </Typography>
              </Box>

              <Divider sx={{ my: 2 }} />

              {/* Helpful Hints */}
              <Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                  <TipsAndUpdates sx={{ fontSize: 20, color: 'primary.main' }} />
                  <Typography variant="subtitle2" color="primary">
                    Search Tips
                  </Typography>
                </Box>
                <Stack spacing={1}>
                  {searchHints.map((hint, idx) => (
                    <Typography key={idx} variant="caption" color="text.secondary" sx={{ pl: 3.5 }}>
                      • {hint}
                    </Typography>
                  ))}
                </Stack>
              </Box>
            </Box>
          ) : searchResults.length === 0 ? (
            <Box sx={{ p: 4, textAlign: 'center' }}>
              <Typography variant="body2" color="text.secondary">
                No results found for "{searchTerm}"
              </Typography>
            </Box>
          ) : (
            <List>
              {searchResults.map((result, index) => (
                <ListItem
                  key={`${result.type}-${result.id}-${index}`}
                  disablePadding
                >
                  <ListItemButton
                    onClick={() => handleResultClick(result)}
                    sx={{
                      '&:hover': {
                        bgcolor: 'action.hover'
                      }
                    }}
                  >
                  <ListItemIcon>
                    {getIcon(result.type)}
                  </ListItemIcon>
                  <ListItemText
                    primary={
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Typography variant="body1">{result.title}</Typography>
                        <Chip
                          label={result.type}
                          size="small"
                          variant="outlined"
                        />
                      </Box>
                    }
                    secondary={result.subtitle}
                  />
                  </ListItemButton>
                </ListItem>
              ))}
            </List>
          )}
        </Box>

        <Box sx={{ p: 1.5, bgcolor: 'background.default', borderTop: 1, borderColor: 'divider' }}>
          <Stack direction="row" spacing={2} alignItems="center" justifyContent="space-between">
            <Typography variant="caption" color="text.secondary">
              {searchTerm.length >= 2 
                ? `${searchResults.length} result${searchResults.length !== 1 ? 's' : ''} found`
                : 'Start typing to search across all content'
              }
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Press Esc to close
            </Typography>
          </Stack>
        </Box>
      </DialogContent>
    </Dialog>
  );
};

export default GlobalSearch;
