import { 
  Menu, 
  MenuItem, 
  ListItemIcon, 
  ListItemText,
  Divider,
  Typography,
  Box,
  Switch,
  FormControlLabel
} from '@mui/material';
import ViewCompact from '@mui/icons-material/ViewCompact';
import ViewCozy from '@mui/icons-material/ViewCozy';
import Animation from '@mui/icons-material/Animation';
import Keyboard from '@mui/icons-material/Keyboard';
import Help from '@mui/icons-material/Help';
import { useUIPreferences } from '../../context/UIPreferencesContext';

const DensityMenu = ({ anchorEl, open, onClose, onShowShortcuts, onShowHelp }) => {
  const { density, setDensity, animationsEnabled, setAnimationsEnabled } = useUIPreferences();

  const handleDensityChange = (newDensity) => {
    setDensity(newDensity);
  };

  return (
    <Menu
      anchorEl={anchorEl}
      open={open}
      onClose={onClose}
      transformOrigin={{ horizontal: 'right', vertical: 'top' }}
      anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
      slotProps={{
        paper: {
          sx: { minWidth: 240 }
        }
      }}
    >
      <Box sx={{ px: 2, py: 1 }}>
        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
          VIEW DENSITY
        </Typography>
      </Box>
      
      <MenuItem 
        selected={density === 'compact'}
        onClick={() => handleDensityChange('compact')}
      >
        <ListItemIcon>
          <ViewCompact fontSize="small" />
        </ListItemIcon>
        <ListItemText 
          primary="Compact" 
          secondary="More items, less spacing"
          secondaryTypographyProps={{ variant: 'caption' }}
        />
      </MenuItem>

      <MenuItem 
        selected={density === 'normal'}
        onClick={() => handleDensityChange('normal')}
      >
        <ListItemIcon>
          <ViewCozy fontSize="small" />
        </ListItemIcon>
        <ListItemText 
          primary="Normal" 
          secondary="Balanced view (default)"
          secondaryTypographyProps={{ variant: 'caption' }}
        />
      </MenuItem>

      <MenuItem 
        selected={density === 'comfortable'}
        onClick={() => handleDensityChange('comfortable')}
      >
        <ListItemIcon>
          <ViewCozy fontSize="small" />
        </ListItemIcon>
        <ListItemText 
          primary="Comfortable" 
          secondary="More spacing, easier to read"
          secondaryTypographyProps={{ variant: 'caption' }}
        />
      </MenuItem>

      <Divider sx={{ my: 1 }} />

      <Box sx={{ px: 2, py: 1 }}>
        <FormControlLabel
          control={
            <Switch 
              checked={animationsEnabled}
              onChange={(e) => setAnimationsEnabled(e.target.checked)}
              size="small"
            />
          }
          label={
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Animation fontSize="small" />
              <Typography variant="body2">Animations</Typography>
            </Box>
          }
        />
      </Box>

      <Divider sx={{ my: 1 }} />

      <MenuItem onClick={() => { onClose(); onShowShortcuts(); }}>
        <ListItemIcon>
          <Keyboard fontSize="small" />
        </ListItemIcon>
        <ListItemText primary="Keyboard Shortcuts" secondary="Ctrl + ?" secondaryTypographyProps={{ variant: 'caption' }} />
      </MenuItem>

      {onShowHelp && (
        <MenuItem onClick={() => { onClose(); onShowHelp(); }}>
          <ListItemIcon>
            <Help fontSize="small" />
          </ListItemIcon>
          <ListItemText primary="Help & Tips" />
        </MenuItem>
      )}
    </Menu>
  );
};

export default DensityMenu;
