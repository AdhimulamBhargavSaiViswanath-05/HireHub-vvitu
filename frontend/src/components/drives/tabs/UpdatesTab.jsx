// Updates Tab - Drive announcements and notifications
import { useState, useMemo } from 'react';
import { Box, Typography, Chip, FormControl, Select, MenuItem, CircularProgress, Alert, TextField, InputAdornment, Grid, Dialog, DialogTitle, DialogContent, IconButton, Stack, Button, ToggleButtonGroup, ToggleButton, Tooltip, useTheme } from '@mui/material';
import Campaign from '@mui/icons-material/Campaign';
import Search from '@mui/icons-material/Search';
import CalendarToday from '@mui/icons-material/CalendarToday';
import LocationOn from '@mui/icons-material/LocationOn';
import PriorityHigh from '@mui/icons-material/PriorityHigh';
import School from '@mui/icons-material/School';
import Work from '@mui/icons-material/Work';
import Warning from '@mui/icons-material/Warning';
import Info from '@mui/icons-material/Info';
import Close from '@mui/icons-material/Close';
import AccessTime from '@mui/icons-material/AccessTime';
import Person from '@mui/icons-material/Person';
import Visibility from '@mui/icons-material/Visibility';
import ViewModule from '@mui/icons-material/ViewModule';
import ViewList from '@mui/icons-material/ViewList';
import { useQuery } from '@tanstack/react-query';
import { driveService } from '../../../services/driveService';
import { formatDate, formatTimeAgo } from '../../../utils/dateFormatter';
import { softInsetStyle, interactiveLiftStyle } from '../../../theme/designSystem';

const UpdatesTab = ({ drive }) => {
  const theme = useTheme();
  const [sortOrder, setSortOrder] = useState('latest');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUpdate, setSelectedUpdate] = useState(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [viewMode, setViewMode] = useState('list'); // DEFAULT: list view, grid is optional

  // Fetch updates from API
  const { data: updatesData, isLoading, error } = useQuery({
    queryKey: ['drive-updates', drive.id],
    queryFn: () => driveService.getDriveUpdates(drive.id),
    enabled: !!drive.id
  });

  const defaultUpdates = [{
    content: `${drive.company} placement drive is now open. Review eligibility and apply before deadline.`,
    postedBy: { name: 'Placement Team', role: 'Placement Team' },
    createdAt: drive.openingDate || new Date().toISOString(),
    priority: 'normal'
  }];

  const updates = (updatesData && updatesData.length > 0) ? updatesData : defaultUpdates;
  
  // Filter and sort updates
  const filteredAndSortedUpdates = useMemo(() => {
    let result = [...updates];
    
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(update => 
        update.content?.toLowerCase().includes(query) ||
        update.postedBy?.name?.toLowerCase().includes(query)
      );
    }
    
    result.sort((a, b) => {
      const dateA = new Date(a.createdAt);
      const dateB = new Date(b.createdAt);
      
      if (sortOrder === 'latest') return dateB - dateA;
      if (sortOrder === 'oldest') return dateA - dateB;
      if (sortOrder === 'important') {
        const priorityA = a.priority === 'high' ? 1 : 0;
        const priorityB = b.priority === 'high' ? 1 : 0;
        if (priorityA !== priorityB) return priorityB - priorityA;
        return dateB - dateA;
      }
      return 0;
    });
    
    return result;
  }, [updates, searchQuery, sortOrder]);

  const handleViewDetails = (update) => {
    setSelectedUpdate(update);
    setDetailsOpen(true);
  };

  const handleCloseDetails = () => {
    setDetailsOpen(false);
    setSelectedUpdate(null);
  };

  const legendContainerSx = {
    mb: 2,
    p: 1.5,
    ...softInsetStyle(theme),
    borderRadius: 1,
    display: 'flex',
    gap: 3,
    flexWrap: 'wrap',
    alignItems: 'center'
  };

  const listUpdateCardSx = (priorityColor) => ({
    display: 'flex',
    alignItems: 'center',
    gap: 2,
    p: 1.5,
    border: 1,
    borderColor: priorityColor,
    borderLeft: 3,
    borderRadius: 1,
    ...interactiveLiftStyle(theme),
    '&:hover': {
      ...interactiveLiftStyle(theme)['&:hover'],
      bgcolor: 'action.hover',
      transform: 'none',
      cursor: 'pointer'
    },
    transition: 'all 0.2s'
  });

  const gridUpdateCardSx = (priorityColor) => ({
    border: 2,
    borderColor: priorityColor,
    borderRadius: 1,
    overflow: 'hidden',
    transition: 'all 0.2s',
    ...interactiveLiftStyle(theme),
    '&:hover': {
      ...interactiveLiftStyle(theme)['&:hover'],
      boxShadow: 3,
      transform: 'translateY(-2px)'
    },
    height: '100%',
    display: 'flex',
    flexDirection: 'column'
  });

  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
        <CircularProgress size={24} />
      </Box>
    );
  }

  if (error) {
    return <Alert severity="error">Failed to load updates. Please try again.</Alert>;
  }

  return (
    <Box>
      {/* Top Bar - Compact (No Title) */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, flexWrap: 'wrap', gap: 1.5 }}>
        <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.875rem' }}>
          {filteredAndSortedUpdates.length} update{filteredAndSortedUpdates.length !== 1 ? 's' : ''}
        </Typography>

        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
          <TextField
            size="small"
            placeholder="Search updates..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search fontSize="small" />
                </InputAdornment>
              ),
            }}
            sx={{ width: 200 }}
          />

          <FormControl size="small" sx={{ minWidth: 130 }}>
            <Select value={sortOrder} onChange={(e) => setSortOrder(e.target.value)}>
              <MenuItem value="latest">Latest First</MenuItem>
              <MenuItem value="oldest">Oldest First</MenuItem>
              <MenuItem value="important">Important First</MenuItem>
            </Select>
          </FormControl>

          {/* View Toggle */}
          <ToggleButtonGroup
            value={viewMode}
            exclusive
            onChange={(e, newMode) => newMode && setViewMode(newMode)}
            size="small"
          >
            <ToggleButton value="grid">
              <Tooltip title="Card View">
                <ViewModule fontSize="small" />
              </Tooltip>
            </ToggleButton>
            <ToggleButton value="list">
              <Tooltip title="List View">
                <ViewList fontSize="small" />
              </Tooltip>
            </ToggleButton>
          </ToggleButtonGroup>
        </Box>
      </Box>

      {/* Visual Legend */}
      <Box sx={legendContainerSx}>
        <Typography variant="caption" sx={{ fontWeight: 600, fontSize: '0.75rem', mr: 1 }}>
          Priority Legend:
        </Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <Box sx={{ width: 14, height: 14, borderRadius: '50%', bgcolor: 'error.main' }} />
          <Typography variant="caption" sx={{ fontSize: '0.7rem' }}>Urgent/Important</Typography>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <Box sx={{ width: 14, height: 14, borderRadius: '50%', bgcolor: 'warning.main' }} />
          <Typography variant="caption" sx={{ fontSize: '0.7rem' }}>Action Required</Typography>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <Box sx={{ width: 14, height: 14, borderRadius: '50%', bgcolor: 'primary.main' }} />
          <Typography variant="caption" sx={{ fontSize: '0.7rem' }}>General Info</Typography>
        </Box>
      </Box>

      {/* Updates Display */}
      {filteredAndSortedUpdates.length === 0 ? (
        <Alert severity="info">
          <Typography variant="body2">
            {searchQuery ? 'No updates match your search' : 'No updates available'}
          </Typography>
        </Alert>
      ) : viewMode === 'list' ? (
        /* LIST VIEW - Enhanced with more info */
        <Stack spacing={1.5}>
          {filteredAndSortedUpdates.map((update, index) => {
            const isImportant = update.priority === 'high' || 
                                update.content?.toLowerCase().includes('important') ||
                                update.content?.toLowerCase().includes('urgent');
            const isMandatory = update.content?.toLowerCase().includes('mandatory');
            
            let priorityColor = isImportant ? 'error.main' : isMandatory ? 'warning.main' : 'primary.main';
            let statusBadge = update.actionRequired?.length > 0 ? 'ACTION REQUIRED' : 'NO ACTION NEEDED';
            let statusColor = update.actionRequired?.length > 0 ? 'warning' : 'success';
            
            return (
              <Box
                key={update.id || index}
                sx={listUpdateCardSx(priorityColor)}
                onClick={() => handleViewDetails(update)}
              >
                {/* Icon */}
                <Box sx={{ 
                  width: 40, 
                  height: 40, 
                  borderRadius: '50%', 
                  bgcolor: priorityColor,
                  color: 'white',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  {isImportant ? '🔴' : isMandatory ? '🟡' : '🔵'}
                </Box>

                {/* Content */}
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  {/* Title - 2 lines instead of cut-off */}
                  <Typography 
                    variant="body2" 
                    sx={{ 
                      fontWeight: 600, 
                      fontSize: '0.85rem', 
                      mb: 0.5,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical'
                    }}
                  >
                    {update.title || update.content?.slice(0, 100) || 'Update'}
                  </Typography>
                  
                  {/* Info Row */}
                  <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center', flexWrap: 'wrap' }}>
                    <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem' }}>
                      {formatDate(update.createdAt)}
                    </Typography>
                    
                    {/* Status Badge */}
                    <Chip 
                      label={statusBadge} 
                      size="small" 
                      color={statusColor}
                      sx={{ height: 18, fontSize: '0.65rem', fontWeight: 600 }}
                    />
                    
                    {/* Quick Action Preview */}
                    {update.actionRequired && update.actionRequired.length > 0 && (
                      <Chip 
                        label={`⚠ ${update.actionRequired[0].slice(0, 30)}...`}
                        size="small"
                        color="warning"
                        variant="outlined"
                        sx={{ fontSize: '0.6rem', height: 18 }}
                      />
                    )}
                  </Box>
                </Box>

                {/* View Button */}
                <Button
                  size="small"
                  variant="outlined"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleViewDetails(update);
                  }}
                  sx={{ flexShrink: 0 }}
                >
                  View
                </Button>
              </Box>
            );
          })}
        </Stack>
      ) : (
        /* GRID VIEW - Enhanced badges */
        <Grid container spacing={2}>
          {filteredAndSortedUpdates.map((update, index) => {
            const isImportant = update.priority === 'high' || 
                                update.content?.toLowerCase().includes('important') ||
                                update.content?.toLowerCase().includes('urgent');
            const isMandatory = update.content?.toLowerCase().includes('mandatory');
            
            let priorityColor = isImportant ? 'error.main' : isMandatory ? 'warning.main' : 'primary.main';
            let priorityBadge = isImportant ? 'URGENT' : isMandatory ? 'ACTION REQUIRED' : 'INFO';
            
            return (
              <Grid key={update.id || index} size={{ xs: 12, sm: 6, md: 4 }}>
                <Box
                  sx={gridUpdateCardSx(priorityColor)}
                >
                  {/* Header */}
                  <Box sx={{ bgcolor: priorityColor, color: 'white', p: 1.5 }}>
                    {/* Title - 2 lines */}
                    <Typography 
                      variant="h6" 
                      sx={{ 
                        fontWeight: 700, 
                        fontSize: '0.9rem', 
                        mb: 0.5, 
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        minHeight: '2.4em'
                      }}
                    >
                      {isImportant && '🔴 '}
                      {isMandatory && '🟡 '}
                      {!isImportant && !isMandatory && '🔵 '}
                      {update.title || update.content?.slice(0, 60) || `${drive.company} Update`}
                    </Typography>
                    <Chip 
                      label={priorityBadge}
                      size="small"
                      sx={{ 
                        bgcolor: 'rgba(255,255,255,0.25)',
                        color: 'white',
                        fontWeight: 600,
                        fontSize: '0.65rem',
                        height: 18
                      }}
                    />
                  </Box>

                  {/* Content */}
                  <Box sx={{ p: 1.5, flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
                    {/* Date/Time/Location */}
                    <Stack spacing={0.5} sx={{ mb: 1.5 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        <CalendarToday sx={{ fontSize: 14, color: 'action.active' }} />
                        <Typography variant="caption" sx={{ fontSize: '0.7rem', fontWeight: 600 }}>
                          {formatDate(update.createdAt)}
                        </Typography>
                      </Box>
                      {update.eventDate && (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                          <AccessTime sx={{ fontSize: 14, color: 'action.active' }} />
                          <Typography variant="caption" sx={{ fontSize: '0.7rem' }}>
                            {update.eventDate}
                          </Typography>
                        </Box>
                      )}
                      {update.location && (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                          <LocationOn sx={{ fontSize: 14, color: 'action.active' }} />
                          <Typography variant="caption" sx={{ fontSize: '0.7rem' }}>
                            {update.location}
                          </Typography>
                        </Box>
                      )}
                    </Stack>

                    {/* NEW: Who Should Attend (Quick Preview) */}
                    {update.whoShouldAttend && update.whoShouldAttend.length > 0 && (
                      <Box sx={{ mb: 1, p: 1, bgcolor: 'action.hover', borderRadius: 0.5 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.5 }}>
                          <Person sx={{ fontSize: 14, color: 'primary.main' }} />
                          <Typography variant="caption" sx={{ fontSize: '0.65rem', fontWeight: 600, color: 'text.secondary' }}>
                            For:
                          </Typography>
                        </Box>
                        <Typography variant="caption" sx={{ fontSize: '0.7rem', lineHeight: 1.3 }}>
                          {update.whoShouldAttend[0]}
                          {update.whoShouldAttend.length > 1 && ` +${update.whoShouldAttend.length - 1} more`}
                        </Typography>
                      </Box>
                    )}

                    {/* NEW: Quick Action Preview */}
                    {update.actionRequired && update.actionRequired.length > 0 && (
                      <Box sx={{ mb: 1, p: 1, bgcolor: 'warning.lighter', borderRadius: 0.5, border: 1, borderColor: 'warning.main' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.5 }}>
                          <Warning sx={{ fontSize: 14, color: 'warning.main' }} />
                          <Typography variant="caption" sx={{ fontSize: '0.65rem', fontWeight: 600, color: 'warning.dark' }}>
                            Action Needed:
                          </Typography>
                        </Box>
                        <Typography variant="caption" sx={{ fontSize: '0.7rem', lineHeight: 1.3, color: 'text.primary' }}>
                          {update.actionRequired[0]}
                        </Typography>
                      </Box>
                    )}

                    {/* Action Status Chip */}
                    <Box sx={{ mt: 'auto' }}>
                      {isImportant || isMandatory ? (
                        <Chip 
                          label="⚠ Action Needed"
                          size="small"
                          color="warning"
                          sx={{ fontSize: '0.7rem', fontWeight: 600, mb: 1 }}
                        />
                      ) : (
                        <Chip 
                          label="ℹ No Action"
                          size="small"
                          variant="outlined"
                          sx={{ fontSize: '0.7rem', mb: 1 }}
                        />
                      )}
                    </Box>

                    {/* View Details Button */}
                    <Button
                      variant="outlined"
                      size="small"
                      fullWidth
                      onClick={() => handleViewDetails(update)}
                      endIcon={<Visibility />}
                      sx={{ fontSize: '0.75rem' }}
                    >
                      View Full Details
                    </Button>
                  </Box>
                </Box>
              </Grid>
            );
          })}
        </Grid>
      )}

      {/* Expanded Details Modal */}
      <Dialog
        open={detailsOpen}
        onClose={handleCloseDetails}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          sx: { borderRadius: 2 }
        }}
      >
        {selectedUpdate && (
          <>
            {/* Modal Header */}
            <DialogTitle
              sx={{
                bgcolor: selectedUpdate.priority === 'high' ? 'error.main' : 'primary.main',
                color: 'white',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                p: 2
              }}
            >
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 700, fontSize: '1rem', mb: 0.5 }}>
                  {selectedUpdate.priority === 'high' && <PriorityHigh sx={{ fontSize: 18, mr: 0.5, verticalAlign: 'middle' }} />}
                  {selectedUpdate.title || selectedUpdate.content?.slice(0, 100) || `${drive.company} Update`}
                </Typography>
                {/* Better badge */}
                <Chip
                  label={
                    selectedUpdate.actionRequired?.length > 0 
                      ? 'ACTION REQUIRED' 
                      : selectedUpdate.priority === 'high' 
                      ? 'URGENT' 
                      : 'GENERAL INFO'
                  }
                  size="small"
                  sx={{
                    bgcolor: 'rgba(255,255,255,0.25)',
                    color: 'white',
                    fontWeight: 600,
                    fontSize: '0.65rem',
                    height: 18
                  }}
                />
              </Box>
              <IconButton onClick={handleCloseDetails} sx={{ color: 'white' }}>
                <Close />
              </IconButton>
            </DialogTitle>

            <DialogContent sx={{ p: 2.5 }}>
              <Stack spacing={2}>
                {/* Date/Time/Location */}
                {(selectedUpdate.eventDate || selectedUpdate.location) && (
                  <Box sx={{ p: 1.5, bgcolor: 'action.hover', borderRadius: 1 }}>
                    <Grid container spacing={1}>
                      {selectedUpdate.eventDate && (
                        <Grid size={{ xs: 12, sm: 6 }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            <CalendarToday sx={{ fontSize: 16, color: 'primary.main' }} />
                            <Typography variant="body2" sx={{ fontSize: '0.8rem', fontWeight: 600 }}>
                              {selectedUpdate.eventDate}
                            </Typography>
                          </Box>
                        </Grid>
                      )}
                      {selectedUpdate.location && (
                        <Grid size={{ xs: 12, sm: 6 }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            <LocationOn sx={{ fontSize: 16, color: 'primary.main' }} />
                            <Typography variant="body2" sx={{ fontSize: '0.8rem', fontWeight: 600 }}>
                              {selectedUpdate.location}
                            </Typography>
                          </Box>
                        </Grid>
                      )}
                    </Grid>
                  </Box>
                )}

                {/* Main Content */}
                <Typography variant="body2" sx={{ lineHeight: 1.6, whiteSpace: 'pre-line' }}>
                  {selectedUpdate.content}
                </Typography>

                {/* Who Should Attend */}
                {selectedUpdate.whoShouldAttend && selectedUpdate.whoShouldAttend.length > 0 && (
                  <Box>
                    <Typography variant="body2" sx={{ fontWeight: 700, mb: 1, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <Person sx={{ fontSize: 18, color: 'primary.main' }} /> WHO SHOULD ATTEND
                    </Typography>
                    <Stack spacing={0.5}>
                      {selectedUpdate.whoShouldAttend.map((item, idx) => (
                        <Typography key={idx} variant="body2" sx={{ fontSize: '0.85rem', pl: 2 }}>
                          • {item}
                        </Typography>
                      ))}
                    </Stack>
                  </Box>
                )}

                {/* Benefits */}
                {selectedUpdate.whatYouWillGain && selectedUpdate.whatYouWillGain.length > 0 && (
                  <Box>
                    <Typography variant="body2" sx={{ fontWeight: 700, mb: 1, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <Work sx={{ fontSize: 18, color: 'success.main' }} /> WHAT YOU WILL GAIN
                    </Typography>
                    <Stack spacing={0.5}>
                      {selectedUpdate.whatYouWillGain.map((item, idx) => (
                        <Typography key={idx} variant="body2" sx={{ fontSize: '0.85rem', pl: 2 }}>
                          • {item}
                        </Typography>
                      ))}
                    </Stack>
                  </Box>
                )}

                {/* Topics */}
                {selectedUpdate.topics && selectedUpdate.topics.length > 0 && (
                  <Box>
                    <Typography variant="body2" sx={{ fontWeight: 700, mb: 1, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <School sx={{ fontSize: 18, color: 'info.main' }} /> TOPICS COVERED
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                      {selectedUpdate.topics.map((topic, idx) => (
                        <Chip
                          key={idx}
                          label={topic}
                          size="small"
                          color="info"
                          variant="outlined"
                          sx={{ fontSize: '0.7rem', height: 22 }}
                        />
                      ))}
                    </Box>
                  </Box>
                )}

                {/* Action Required */}
                {selectedUpdate.actionRequired && selectedUpdate.actionRequired.length > 0 && (
                  <Alert severity="warning" icon={<Warning />}>
                    <Typography variant="body2" sx={{ fontWeight: 700, mb: 0.5 }}>
                      ⚠ ACTION REQUIRED
                    </Typography>
                    <Stack spacing={0.5}>
                      {selectedUpdate.actionRequired.map((item, idx) => (
                        <Typography key={idx} variant="body2" sx={{ fontSize: '0.85rem' }}>
                          • {item}
                        </Typography>
                      ))}
                    </Stack>
                  </Alert>
                )}

                {/* Footer */}
                <Box sx={{ pt: 1.5, borderTop: 1, borderColor: 'divider' }}>
                  <Stack direction="row" spacing={2} sx={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <Info sx={{ fontSize: 14, color: 'action.active' }} />
                      <Typography variant="caption" sx={{ fontSize: '0.7rem', color: 'text.secondary' }}>
                        Posted by <strong>{selectedUpdate.postedBy?.name || 'Placement Team'}</strong>
                      </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <AccessTime sx={{ fontSize: 14, color: 'action.active' }} />
                      <Typography variant="caption" sx={{ fontSize: '0.7rem', color: 'text.secondary' }}>
                        {formatTimeAgo(selectedUpdate.createdAt)}
                      </Typography>
                    </Box>
                  </Stack>
                </Box>
              </Stack>
            </DialogContent>
          </>
        )}
      </Dialog>
    </Box>
  );
};

export default UpdatesTab;
