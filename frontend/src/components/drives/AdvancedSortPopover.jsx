import { useState } from 'react';
import { Box, Button, Popover, Typography, Paper } from '@mui/material';
import Schedule from '@mui/icons-material/Schedule';
import TrendingUp from '@mui/icons-material/TrendingUp';
import TrendingDown from '@mui/icons-material/TrendingDown';
import FiberNew from '@mui/icons-material/FiberNew';
import History from '@mui/icons-material/History';
import KeyboardArrowDown from '@mui/icons-material/KeyboardArrowDown';

const AdvancedSortPopover = ({ currentSort, onSortChange }) => {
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
    // Row 1 - Deadline
    { 
      value: 'deadline', 
      label: 'Deadline', 
      sublabel: 'Early First',
      icon: <Schedule />,
      color: '#1976d2'
    },
    { 
      value: 'deadlineLate', 
      label: 'Deadline', 
      sublabel: 'Late First',
      icon: <Schedule />,
      color: '#1976d2'
    },
    // Row 2 - Salary
    { 
      value: 'ctcHigh', 
      label: 'Salary', 
      sublabel: 'High to Low',
      icon: <TrendingUp />,
      color: '#2e7d32'
    },
    { 
      value: 'ctcLow', 
      label: 'Salary', 
      sublabel: 'Low to High',
      icon: <TrendingDown />,
      color: '#2e7d32'
    },
    // Row 3 - Posted Date
    { 
      value: 'recent', 
      label: 'Newest', 
      sublabel: 'First',
      icon: <FiberNew />,
      color: '#ed6c02'
    },
    { 
      value: 'oldest', 
      label: 'Oldest', 
      sublabel: 'First',
      icon: <History />,
      color: '#ed6c02'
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
          minWidth: 200,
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
            Sort By | {currentOption.label}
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
        <Paper sx={{ p: 2, minWidth: 380 }}>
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

export default AdvancedSortPopover;
