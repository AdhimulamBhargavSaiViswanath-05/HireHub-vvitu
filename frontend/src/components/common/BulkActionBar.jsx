import { 
  Checkbox, 
  Box, 
  Button, 
  Menu, 
  MenuItem, 
  Chip,
  Divider,
  Typography
} from '@mui/material';
import { useState } from 'react';
import MoreVert from '@mui/icons-material/MoreVert';
import Delete from '@mui/icons-material/Delete';
import Archive from '@mui/icons-material/Archive';
import CheckCircle from '@mui/icons-material/CheckCircle';
import Download from '@mui/icons-material/Download';

const BulkActionBar = ({ 
  selectedCount, 
  totalCount,
  onSelectAll,
  onDeselectAll,
  onDelete,
  onArchive,
  onMarkAsRead,
  onExport,
  itemType = 'items' // 'applications', 'documents', 'items'
}) => {
  const [anchorEl, setAnchorEl] = useState(null);
  const allSelected = selectedCount === totalCount;
  const someSelected = selectedCount > 0 && selectedCount < totalCount;

  const handleMenuOpen = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleAction = (action) => {
    handleMenuClose();
    action();
  };

  if (selectedCount === 0) {
    return (
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
        <Checkbox
          checked={false}
          indeterminate={false}
          onChange={onSelectAll}
          sx={{ p: 0.5 }}
          inputProps={{ 'aria-label': 'Select all items' }}
        />
        <Typography variant="body2" color="text.secondary">
          Select {itemType} for bulk actions
        </Typography>
      </Box>
    );
  }

  return (
    <Box 
      sx={{ 
        display: 'flex', 
        alignItems: 'center', 
        gap: 1, 
        mb: 2,
        p: 2,
        bgcolor: 'primary.lighter',
        borderRadius: 2,
        border: 1,
        borderColor: 'primary.main'
      }}
    >
      <Checkbox
        checked={allSelected}
        indeterminate={someSelected}
        onChange={allSelected ? onDeselectAll : onSelectAll}
        sx={{ p: 0.5 }}
        inputProps={{ 'aria-label': allSelected ? 'Deselect all' : 'Select all' }}
      />
      
      <Chip 
        label={`${selectedCount} selected`} 
        color="primary" 
        size="small" 
        sx={{ fontWeight: 600 }}
      />

      <Box sx={{ flexGrow: 1 }} />

      {/* Quick Actions */}
      <Box sx={{ display: 'flex', gap: 1 }}>
        {onMarkAsRead && (
          <Button
            size="small"
            startIcon={<CheckCircle />}
            onClick={() => handleAction(onMarkAsRead)}
            variant="outlined"
          >
            Mark Read
          </Button>
        )}
        
        {onExport && (
          <Button
            size="small"
            startIcon={<Download />}
            onClick={() => handleAction(onExport)}
            variant="outlined"
          >
            Export
          </Button>
        )}

        {/* More actions menu */}
        <Button
          size="small"
          endIcon={<MoreVert />}
          onClick={handleMenuOpen}
          variant="outlined"
        >
          Actions
        </Button>
      </Box>

      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleMenuClose}
      >
        {onArchive && (
          <MenuItem onClick={() => handleAction(onArchive)}>
            <Archive sx={{ mr: 1 }} fontSize="small" />
            Archive Selected
          </MenuItem>
        )}
        {onDelete && (
          <>
            <Divider />
            <MenuItem onClick={() => handleAction(onDelete)} sx={{ color: 'error.main' }}>
              <Delete sx={{ mr: 1 }} fontSize="small" />
              Delete Selected
            </MenuItem>
          </>
        )}
      </Menu>
    </Box>
  );
};

export default BulkActionBar;
