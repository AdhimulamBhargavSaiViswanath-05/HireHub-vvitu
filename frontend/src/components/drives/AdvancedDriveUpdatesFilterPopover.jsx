import { useState } from 'react';
import { Box, Button, Popover, Typography, Paper, Chip } from '@mui/material';
import FilterList from '@mui/icons-material/FilterList';
import KeyboardArrowDown from '@mui/icons-material/KeyboardArrowDown';
import CheckCircle from '@mui/icons-material/CheckCircle';

const AdvancedDriveUpdatesFilterPopover = ({ currentFilter, onFilterChange, roles = [] }) => {
  const [anchorEl, setAnchorEl] = useState(null);

  const handleClick = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleFilterSelect = (filterValue) => {
    onFilterChange(filterValue);
    handleClose();
  };

  const open = Boolean(anchorEl);

  // Build filter options
  const filterOptions = [
    { value: 'all', label: 'All Roles', color: '#1976d2' },
    ...roles.map(role => ({ 
      value: role, 
      label: role,
      color: '#2e7d32'
    }))
  ];

  // Get current label
  const currentOption = filterOptions.find(opt => opt.value === currentFilter) || filterOptions[0];

  return (
    <Box>
      <Button
        variant="outlined"
        onClick={handleClick}
        endIcon={<KeyboardArrowDown />}
        sx={{
          minWidth: 180,
          justifyContent: 'space-between',
          textTransform: 'none',
          fontWeight: 600,
          borderColor: 'divider',
          color: 'text.primary',
          '&:hover': {
            borderColor: 'primary.main',
            bgcolor: 'action.hover'
          }
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <FilterList fontSize="small" />
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {currentOption.label}
          </Typography>
        </Box>
      </Button>

      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={handleClose}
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
        <Paper sx={{ p: 2, minWidth: 280, maxWidth: 350 }}>
          <Typography variant="subtitle2" sx={{ mb: 1.5, color: 'text.secondary', fontWeight: 600 }}>
            Filter by Posted By
          </Typography>
          <Box sx={{ 
            display: 'flex',
            flexDirection: 'column',
            gap: 1
          }}>
            {filterOptions.map((option) => {
              const isActive = currentFilter === option.value;
              return (
                <Button
                  key={option.value}
                  onClick={() => handleFilterSelect(option.value)}
                  variant={isActive ? 'contained' : 'outlined'}
                  fullWidth
                  sx={{
                    justifyContent: 'flex-start',
                    textTransform: 'none',
                    bgcolor: isActive ? 'primary.main' : 'transparent',
                    color: isActive ? 'white' : 'text.primary',
                    borderColor: isActive ? 'primary.main' : 'divider',
                    py: 1,
                    '&:hover': {
                      bgcolor: isActive ? 'primary.dark' : 'action.hover',
                      borderColor: isActive ? 'primary.dark' : 'primary.main',
                    }
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, width: '100%' }}>
                    <Typography variant="body2" sx={{ fontWeight: 600, flexGrow: 1, textAlign: 'left' }}>
                      {option.label}
                    </Typography>
                    {isActive && (
                      <CheckCircle fontSize="small" />
                    )}
                  </Box>
                </Button>
              );
            })}
          </Box>
        </Paper>
      </Popover>
    </Box>
  );
};

export default AdvancedDriveUpdatesFilterPopover;
