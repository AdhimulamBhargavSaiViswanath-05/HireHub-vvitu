import { useEffect, useMemo, useState } from 'react';
import {
  Box,
  Typography,
  CircularProgress,
  Alert,
  Stack,
  Card,
  CardContent,
  Chip,
  useTheme,
  Grid,
  Button,
  IconButton,
  Tooltip,
} from '@mui/material';
import { 
  BusinessCenter as BusinessCenterIcon, 
  Visibility as VisibilityIcon,
  LocationOn as LocationOnIcon,
  CalendarToday as CalendarTodayIcon,
  ExpandMore as ExpandMoreIcon,
  ExpandLess as ExpandLessIcon,
} from '@mui/icons-material';
import { driveService } from '../../services/driveService';
import { pageBackgroundStyle, pageShellSx, heroSectionStyle, elevatedSurfaceStyle, interactiveLiftStyle, PAGE_CONTENT_MAX_WIDTH } from '../../theme/designSystem';

const AllDrives = () => {
  const theme = useTheme();
  const [loading, setLoading] = useState(true);
  const [drives, setDrives] = useState([]);
  const [error, setError] = useState(null);
  const [expandedDriveId, setExpandedDriveId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const response = await driveService.getActiveDrives();
        setDrives(Array.isArray(response) ? response : []);
      } catch (err) {
        setError(err?.message || 'Failed to load drives');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const stats = useMemo(() => ({
    total: drives.length,
    active: drives.filter((drive) => !drive?.isExpired).length,
  }), [drives]);

  const filteredDrives = useMemo(() => {
    if (!searchQuery.trim()) return drives;
    const q = searchQuery.toLowerCase();
    return drives.filter(drive =>
      drive.company?.toLowerCase().includes(q) ||
      drive.role?.toLowerCase().includes(q) ||
      drive.location?.toLowerCase().includes(q)
    );
  }, [drives, searchQuery]);

  const handleToggleDrive = (driveId) => {
    setExpandedDriveId(expandedDriveId === driveId ? null : driveId);
  };

  const getDriveStatusColor = (drive) => {
    if (drive?.isExpired) return 'default';
    return 'success';
  };

  return (
    <Box sx={{ ...pageBackgroundStyle(theme), ...pageShellSx, py: { xs: 2, md: 3 } }}>
        {/* Hero Section */}
        <Box sx={{ ...heroSectionStyle(theme) }}>
          <Stack direction="row" spacing={2} alignItems="center" flexWrap="wrap">
            <Box sx={{ width: 72, height: 72, borderRadius: '50%', display: 'grid', placeItems: 'center', bgcolor: 'rgba(255,255,255,0.16)', backdropFilter: 'blur(8px)' }}>
              <BusinessCenterIcon sx={{ fontSize: 40, color: '#fff' }} />
            </Box>
            <Box sx={{ flex: 1 }}>
              <Typography variant="h4" sx={{ color: '#fff', fontWeight: 800, fontSize: { xs: '1.5rem', sm: '1.9rem' } }}>
                All Drives
              </Typography>
              <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.9)', mt: 0.5 }}>
                Browse all active placement drives in your institution.
              </Typography>
              <Stack direction="row" spacing={1} sx={{ mt: 1.5, flexWrap: 'wrap' }}>
                <Chip label={`Total: ${stats.total}`} sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} size="small" />
                <Chip label={`Active: ${stats.active}`} sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} size="small" />
              </Stack>
            </Box>
          </Stack>
        </Box>

        {/* Search Section */}
        <Box sx={{ mb: 2.5 }}>
          <Box
            component="input"
            type="text"
            placeholder="Search by company, role, or location..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            sx={(theme) => ({
              width: '100%',
              p: 1.5,
              borderRadius: 2,
              border: `1px solid ${theme.palette.divider}`,
              bgcolor: theme.palette.mode === 'dark' ? 'rgba(25, 32, 44, 0.6)' : 'rgba(255, 255, 255, 0.8)',
              fontSize: '1rem',
              fontFamily: 'inherit',
              '&:focus': {
                outline: 'none',
                borderColor: theme.palette.primary.main,
                boxShadow: `0 0 0 3px ${theme.palette.primary.light}20`
              },
              transition: 'all 0.3s ease'
            })}
          />
        </Box>

        {/* Content */}
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
            <CircularProgress />
          </Box>
        ) : error ? (
          <Alert severity="error">{error}</Alert>
        ) : filteredDrives.length === 0 ? (
          <Alert severity="info">
            {searchQuery ? 'No drives match your search.' : 'No active drives available.'}
          </Alert>
        ) : (
          <Grid container spacing={2}>
            {filteredDrives.map((drive) => {
              const isExpanded = expandedDriveId === drive.id;
              const deadline = drive.deadline ? new Date(drive.deadline).toLocaleDateString() : 'N/A';
              const location = Array.isArray(drive.location) 
                ? drive.location.join(', ') 
                : (drive.location || 'N/A');

              return (
                <Grid item xs={12} key={drive.id}>
                  <Card
                    id={`drive-${drive.id}`}
                    elevation={0}
                    sx={(theme) => ({
                      ...elevatedSurfaceStyle(theme),
                      ...interactiveLiftStyle(theme),
                      width: '100%',
                      maxWidth: PAGE_CONTENT_MAX_WIDTH,
                      mx: 'auto',
                      height: isExpanded ? 'auto' : '100%',
                      display: 'flex',
                      flexDirection: 'column',
                      transition: 'all 0.3s ease',
                      cursor: 'pointer',
                      '&:hover': {
                        transform: 'translateY(-4px)',
                        boxShadow: 4,
                      },
                      overflow: 'hidden'
                    })}
                  >
                    <CardContent sx={{ pb: 1.5 }}>
                      {/* Header */}
                      <Stack direction="row" spacing={1} alignItems="flex-start" justifyContent="space-between" sx={{ mb: 1.5 }}>
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
                            <Typography variant="h6" sx={{ fontWeight: 700, fontSize: '1.1rem', color: 'primary.main' }} noWrap title={drive.company}>
                              {drive.company || 'Unknown Company'}
                            </Typography>
                            {String(drive.applyType || '').toUpperCase() === 'EXTERNAL' && (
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
                          </Stack>
                          <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 600, mb: 1 }}>
                            {drive.role || 'Position'}
                          </Typography>
                        </Box>
                        <Chip 
                          label={drive.isExpired ? 'Expired' : 'Active'} 
                          size="small" 
                          color={getDriveStatusColor(drive)}
                          variant="filled"
                        />
                      </Stack>

                      {/* Quick Info */}
                      <Stack spacing={1} sx={{ mb: 1.5 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <CalendarTodayIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                          <Typography variant="caption" color="text.secondary">
                            Deadline: {deadline}
                          </Typography>
                        </Box>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <LocationOnIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                          <Typography variant="caption" color="text.secondary" sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {location}
                          </Typography>
                        </Box>
                      </Stack>

                      {/* Metrics */}
                      <Stack direction="row" spacing={0.8} sx={{ mb: 1.5, flexWrap: 'wrap' }}>
                        <Chip 
                          size="small" 
                          icon={<VisibilityIcon sx={{ fontSize: 16 }} />}
                          label={`${drive.transparencyMetrics?.viewCount || 0} views`}
                          variant="outlined"
                        />
                        <Chip 
                          size="small" 
                          label={`${drive.ctc || 0} LPA`}
                          variant="outlined"
                          sx={{ color: 'primary.main', borderColor: 'primary.main', fontWeight: 700 }}
                        />
                      </Stack>

                      {/* Description Preview */}
                      <Typography 
                        variant="body2" 
                        color="text.secondary"
                        sx={{ 
                          mb: 1.5,
                          display: '-webkit-box',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          WebkitLineClamp: isExpanded ? 'unset' : 2,
                          wordBreak: 'break-word'
                        }}
                      >
                        {drive.description || 'No description available'}
                      </Typography>

                      {/* Expanded Details */}
                      {isExpanded && (
                        <Box sx={{ mt: 1.5, pt: 1.5, borderTop: 1, borderColor: 'divider' }}>
                          <Stack spacing={1}>
                            {drive.eligibilityCriteria?.minCGPA && (
                              <Box>
                                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                                  Minimum CGPA:
                                </Typography>
                                <Typography variant="body2">
                                  {drive.eligibilityCriteria.minCGPA}
                                </Typography>
                              </Box>
                            )}
                            {drive.jobType && (
                              <Box>
                                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                                  Job Type:
                                </Typography>
                                <Typography variant="body2">
                                  {drive.jobType}
                                </Typography>
                              </Box>
                            )}
                            {drive.requiredSkills && drive.requiredSkills.length > 0 && (
                              <Box>
                                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                                  Required Skills:
                                </Typography>
                                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 0.5 }}>
                                  {drive.requiredSkills.slice(0, 5).map((skill, idx) => (
                                    <Chip key={idx} label={skill} size="small" variant="outlined" />
                                  ))}
                                  {drive.requiredSkills.length > 5 && (
                                    <Chip label={`+${drive.requiredSkills.length - 5} more`} size="small" />
                                  )}
                                </Box>
                              </Box>
                            )}
                            {drive.contactPerson && (
                              <Box>
                                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                                  Contact:
                                </Typography>
                                <Typography variant="body2">
                                  {drive.contactPerson.name || 'N/A'}
                                </Typography>
                              </Box>
                            )}
                          </Stack>
                        </Box>
                      )}

                      {/* Expand Button */}
                      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 1 }}>
                        <Tooltip title={isExpanded ? 'Show less' : 'Show more'}>
                          <IconButton 
                            size="small" 
                            onClick={() => handleToggleDrive(drive.id)}
                            sx={{ color: 'primary.main' }}
                          >
                            {isExpanded ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </CardContent>
                  </Card>
                </Grid>
              );
            })}
          </Grid>
        )}
    </Box>
  );
};

export default AllDrives;