import {
  Box,
  Paper,
  TextField,
  Autocomplete,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Slider,
  FormControlLabel,
  Checkbox,
  Button,
  Typography,
  Chip,
  Stack,
  Collapse,
} from '@mui/material';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import dayjs from 'dayjs';
import Clear from '@mui/icons-material/Clear';
import { elevatedSurfaceStyle, softInsetStyle } from '../../theme/designSystem';

const DriveFilters = ({ filters, onFilterChange, onClearFilters, locations: propLocations, showFilters = true }) => {

  const branches = ['All', 'CSE', 'ECE', 'EEE', 'MECH', 'CIVIL', 'IT'];
  const defaultLocations = ['All', 'Hyderabad', 'Bangalore', 'Chennai', 'Pune', 'Mumbai', 'Delhi', 'Remote'];
  const locations = (Array.isArray(propLocations) && propLocations.length > 0)
    ? ['All', ...Array.from(new Set(propLocations.map(l => String(l).trim()).filter(Boolean)))]
    : defaultLocations;

  const handleChange = (field, value) => {
    onFilterChange({ ...filters, [field]: value });
  };

  const getActiveFilterCount = () => {
    let count = 0;
    if (filters.search) count++;
    if (filters.branch !== 'All') count++;
    if (filters.location !== 'All') count++;
    if (filters.minCtc > 0) count++;
    if (filters.maxCtc < 50) count++;
    if (filters.showOnlyEligible) count++;
    if (filters.showExpired) count++;
    if (filters.applicationStatus && filters.applicationStatus !== 'all') count++;
    if (filters.sortBy && filters.sortBy !== 'deadline') count++;
    if (filters.datePosted && filters.datePosted !== 'all') count++;
    return count;
  };

  const activeFilters = getActiveFilterCount();

  if (!showFilters) {
    return null;
  }

  return (
    <Paper sx={(theme) => ({ ...elevatedSurfaceStyle(theme), p: 1.5, mb: 1.5, borderRadius: 2 })} elevation={2}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Typography variant="body2" fontWeight={600}>Filters</Typography>
          {activeFilters > 0 && <Chip label={`${activeFilters} active`} size="small" color="primary" sx={{ fontWeight: 500 }} />}
        </Box>
        {activeFilters > 0 && (
          <Button variant="text" size="small" startIcon={<Clear />} onClick={onClearFilters} sx={{ minWidth: 'auto', px: 1 }}>
            Clear
          </Button>
        )}
      </Box>

      <Collapse in={showFilters}>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
            gap: 2,
            alignItems: 'center',
          }}
        >
          <Box sx={{ gridColumn: '1 / -1' }}>
            <TextField
              fullWidth
              label="Search Company or Role"
              placeholder="Search companies, roles, locations..."
              value={filters.search}
              onChange={(e) => handleChange('search', e.target.value)}
              size="medium"
              sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2, bgcolor: 'background.default' } }}
            />
          </Box>

          <Box sx={{ display: 'flex' }}>
            <FormControl fullWidth size="medium" sx={{ minWidth: 160, width: '100%' }}>
              <InputLabel>Application Status</InputLabel>
              <Select
                value={filters.applicationStatus || 'all'}
                label="Application Status"
                onChange={(e) => handleChange('applicationStatus', e.target.value)}
                sx={{ borderRadius: 2, bgcolor: 'background.default' }}
              >
                <MenuItem value="all">All Drives</MenuItem>
                <MenuItem value="applied">Applied</MenuItem>
                <MenuItem value="notApplied">Not Applied</MenuItem>
              </Select>
            </FormControl>
          </Box>

          <Box sx={{ display: 'flex' }}>
            <FormControl fullWidth size="medium" sx={{ minWidth: 140, width: '100%' }}>
              <InputLabel>Posted Date</InputLabel>
              <Select
                value={filters.datePosted || 'all'}
                label="Posted Date"
                onChange={(e) => {
                  const val = e.target.value;
                  if (val !== 'custom') {
                    handleChange('dateFrom', null);
                    handleChange('dateTo', null);
                  }
                  handleChange('datePosted', val);
                }}
                sx={{ borderRadius: 2, bgcolor: 'background.default' }}
              >
                <MenuItem value="all">Any Time</MenuItem>
                <MenuItem value="today">Today</MenuItem>
                <MenuItem value="lastWeek">Last 7 Days</MenuItem>
                <MenuItem value="lastMonth">Last 30 Days</MenuItem>
                <MenuItem value="custom">Custom Range...</MenuItem>
              </Select>
            </FormControl>
          </Box>

          {filters.datePosted === 'custom' && (
            <Box sx={{ gridColumn: '1 / -1' }}>
              <LocalizationProvider dateAdapter={AdapterDayjs}>
                <Box sx={{ display: 'flex', gap: 2, width: '100%' }}>
                  <Box sx={{ flex: 1 }}>
                    <DatePicker
                      label="From"
                      value={filters.dateFrom ? dayjs(filters.dateFrom) : null}
                      onChange={(newVal) => handleChange('dateFrom', newVal ? newVal.toISOString() : null)}
                      slotProps={{ textField: { size: 'small', fullWidth: true } }}
                    />
                  </Box>
                  <Box sx={{ flex: 1 }}>
                    <DatePicker
                      label="To"
                      value={filters.dateTo ? dayjs(filters.dateTo) : null}
                      onChange={(newVal) => handleChange('dateTo', newVal ? newVal.toISOString() : null)}
                      slotProps={{ textField: { size: 'small', fullWidth: true } }}
                    />
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <Button
                      variant="outlined"
                      onClick={() => {
                        handleChange('dateFrom', null);
                        handleChange('dateTo', null);
                        handleChange('datePosted', 'all');
                      }}
                    >
                      Clear
                    </Button>
                  </Box>
                </Box>
              </LocalizationProvider>
            </Box>
          )}

          <Box sx={{ display: 'flex' }}>
            <FormControl fullWidth size="medium" sx={{ minWidth: 120, width: '100%' }}>
              <InputLabel>Branch</InputLabel>
              <Select
                value={filters.branch}
                label="Branch"
                onChange={(e) => handleChange('branch', e.target.value)}
                sx={{ borderRadius: 2, bgcolor: 'background.default' }}
              >
                {branches.map(branch => (
                  <MenuItem key={branch} value={branch}>{branch}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>

          <Box sx={{ display: 'flex' }}>
            <Autocomplete
              freeSolo
              disableClearable={false}
              options={locations.filter(l => l !== 'All')}
              inputValue={filters.location === 'All' ? '' : filters.location}
              onInputChange={(e, newInput) => handleChange('location', newInput ? newInput : 'All')}
              onChange={(e, newValue) => handleChange('location', newValue ? newValue : 'All')}
              sx={{ width: '100%' }}
              renderInput={(params) => (
                <TextField
                  {...params}
                  fullWidth
                  label="Location"
                  placeholder="Type a city or location..."
                  size="medium"
                  sx={{ borderRadius: 2, bgcolor: 'background.default' }}
                />
              )}
            />
          </Box>

          <Box sx={{ gridColumn: { xs: '1 / -1', md: 'span 2' } }}>
            <Box sx={{ px: 1, display: 'flex', flexDirection: 'column', gap: 1 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.secondary' }}>
                  CTC Range
                </Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                  ₹{filters.minCtc}L - {filters.maxCtc < 50 ? `₹${filters.maxCtc}L` : '₹50L+'}
                </Typography>
              </Box>
              <Slider
                value={[filters.minCtc, filters.maxCtc]}
                onChange={(e, newValue) => {
                  handleChange('minCtc', newValue[0]);
                  handleChange('maxCtc', newValue[1]);
                }}
                valueLabelDisplay="auto"
                min={0}
                max={50}
                step={1}
                marks={[
                  { value: 0, label: '₹0L' },
                  { value: 10, label: '₹10L' },
                  { value: 20, label: '₹20L' },
                  { value: 30, label: '₹30L' },
                  { value: 50, label: '₹50L+' },
                ]}
              />
            </Box>
          </Box>

          <Box sx={{ display: 'flex', justifyContent: { xs: 'flex-start', md: 'flex-end' } }}>
            <Stack direction="row" spacing={2}>
              <FormControlLabel
                control={
                  <Checkbox
                    checked={filters.showOnlyEligible}
                    onChange={(e) => handleChange('showOnlyEligible', e.target.checked)}
                  />
                }
                label={<Typography variant="body2" fontWeight={500}>Only Eligible</Typography>}
              />
              <FormControlLabel
                control={
                  <Checkbox
                    checked={filters.showExpired}
                    onChange={(e) => handleChange('showExpired', e.target.checked)}
                  />
                }
                label={<Typography variant="body2" fontWeight={500}>Show Completed Drives</Typography>}
              />
            </Stack>
          </Box>
        </Box>
      </Collapse>
    </Paper>
  );
};

export default DriveFilters;
