import { useState } from 'react';
import { Box, Button, Popover, Typography, Paper } from '@mui/material';
import ArrowDownward from '@mui/icons-material/ArrowDownward';
import ArrowUpward from '@mui/icons-material/ArrowUpward';
import Person from '@mui/icons-material/Person';
import FiberNew from '@mui/icons-material/FiberNew';
import History from '@mui/icons-material/History';
import KeyboardArrowDown from '@mui/icons-material/KeyboardArrowDown';

const AdvancedDriveUpdatesSortPopover = ({ currentSort, onSortChange }) => {
  const [anchorEl, setAnchorEl] = useState(null);

  const handleClick = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleSortSelect = (sortValue) => {
    onSortChange(sortValue);
    handleClose();
  };

  const open = Boolean(anchorEl);

  const sortOptions = [
    // Row 1 - Date sorting
    { 
      value: 'date-desc', 
      label: 'Newest', 
      sublabel: 'First',
      icon: <FiberNew />,
      color: '#1976d2'
    },
    { 
      value: 'date-asc', 
      label: 'Oldest', 
      sublabel: 'First',
      icon: <History />,
      color: '#1976d2'
    },
    // Row 2 - Author sorting
    { 
      value: 'author', 
      label: 'Author', 
      sublabel: 'Name A-Z',
      icon: <Person />,
      color: '#2e7d32'
    },
  ];

  // Get current label
  const currentOption = sortOptions.find(opt => opt.value === currentSort) || sortOptions[0];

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
          borderColor: 'primary.main',
          color: 'primary.main',
          '&:hover': {
            borderColor: 'primary.dark',
            bgcolor: 'primary.lighter'
          }
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          {currentOption.icon}
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            Sort | {currentOption.label}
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
        <Paper sx={{ p: 2, minWidth: 280 }}>
          <Box sx={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(2, 1fr)', 
            gap: 1.5 
          }}>
            {sortOptions.map((option) => {
              const isActive = currentSort === option.value;
              return (
                <Button
                  key={option.value}
                  onClick={() => handleSortSelect(option.value)}
                  variant={isActive ? 'contained' : 'outlined'}
                  sx={{
                    height: 70,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    alignItems: 'center',
                    gap: 0.5,
                    textTransform: 'none',
                    bgcolor: isActive ? 'primary.main' : 'transparent',
                    color: isActive ? 'white' : 'text.primary',
                    borderColor: isActive ? 'primary.main' : 'divider',
                    gridColumn: option.value === 'author' ? 'span 2' : 'span 1',
                    '&:hover': {
                      bgcolor: isActive ? 'primary.dark' : 'action.hover',
                      borderColor: isActive ? 'primary.dark' : 'primary.main',
                    }
                  }}
                >
                  <Box sx={{ 
                    color: isActive ? 'white' : option.color,
                    display: 'flex',
                    alignItems: 'center'
                  }}>
                    {option.icon}
                  </Box>
                  <Typography variant="body2" sx={{ fontWeight: 700, fontSize: '0.875rem' }}>
                    {option.label}
                  </Typography>
                  <Typography variant="caption" sx={{ fontSize: '0.7rem', opacity: 0.9 }}>
                    {option.sublabel}
                  </Typography>
                </Button>
              );
            })}
          </Box>
        </Paper>
      </Popover>
    </Box>
  );
};

export default AdvancedDriveUpdatesSortPopover;
