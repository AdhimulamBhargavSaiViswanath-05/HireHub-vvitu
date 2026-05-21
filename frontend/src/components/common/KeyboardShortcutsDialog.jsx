import {
  Dialog,
  DialogTitle,
  DialogContent,
  Box,
  Typography,
  Chip,
  IconButton,
  Divider,
  Stack
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import Keyboard from '@mui/icons-material/Keyboard';

const KeyboardShortcutsDialog = ({ open, onClose }) => {
  const shortcuts = [
    {
      category: 'Navigation',
      items: [
        { keys: ['Ctrl', 'K'], description: 'Open global search' },
        { keys: ['G', 'D'], description: 'Go to Dashboard' },
        { keys: ['G', 'P'], description: 'Go to Placement Drives' },
        { keys: ['G', 'A'], description: 'Go to My Applications' },
        { keys: ['G', 'C'], description: 'Go to Calendar' },
        { keys: ['G', 'N'], description: 'Go to Notifications' },
        { keys: ['?'], description: 'Show keyboard shortcuts' }
      ]
    },
    {
      category: 'Actions',
      items: [
        { keys: ['N'], description: 'Create new application' },
        { keys: ['R'], description: 'Refresh current page' },
        { keys: ['Esc'], description: 'Close modal/dialog' },
        { keys: ['Ctrl', 'F'], description: 'Search on current page' }
      ]
    },
    {
      category: 'UI Controls',
      items: [
        { keys: ['Ctrl', 'D'], description: 'Toggle density mode' },
        { keys: ['Ctrl', 'B'], description: 'Toggle sidebar' },
        { keys: ['Ctrl', 'Shift', 'T'], description: 'Toggle dark mode' }
      ]
    },
    {
      category: 'List Navigation',
      items: [
        { keys: ['↑', '↓'], description: 'Navigate items' },
        { keys: ['Enter'], description: 'Open selected item' },
        { keys: ['Ctrl', 'A'], description: 'Select all (bulk actions)' },
        { keys: ['Shift', 'Click'], description: 'Select multiple items' }
      ]
    }
  ];

  return (
    <Dialog 
      open={open} 
      onClose={onClose}
      maxWidth="md"
      fullWidth
    >
      <DialogTitle>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Keyboard color="primary" />
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              Keyboard Shortcuts
            </Typography>
          </Box>
          <IconButton onClick={onClose} size="small" aria-label="Close shortcuts dialog">
            <CloseIcon />
          </IconButton>
        </Box>
      </DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Use these shortcuts to navigate faster and boost your productivity
        </Typography>

        <Stack spacing={3}>
          {shortcuts.map((category, idx) => (
            <Box key={idx}>
              <Typography 
                variant="subtitle2" 
                color="primary" 
                sx={{ fontWeight: 600, mb: 1.5 }}
              >
                {category.category}
              </Typography>
              <Stack spacing={1}>
                {category.items.map((shortcut, index) => (
                  <Box
                    key={index}
                    sx={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      p: 1,
                      borderRadius: 1,
                      '&:hover': { bgcolor: 'action.hover' }
                    }}
                  >
                    <Typography variant="body2">
                      {shortcut.description}
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 0.5 }}>
                      {shortcut.keys.map((key, keyIdx) => (
                        <Chip
                          key={keyIdx}
                          label={key}
                          size="small"
                          sx={{
                            bgcolor: 'background.paper',
                            border: 1,
                            borderColor: 'divider',
                            fontFamily: 'monospace',
                            fontSize: '0.75rem',
                            fontWeight: 600
                          }}
                        />
                      ))}
                    </Box>
                  </Box>
                ))}
              </Stack>
              {idx < shortcuts.length - 1 && <Divider sx={{ mt: 2 }} />}
            </Box>
          ))}
        </Stack>
      </DialogContent>
    </Dialog>
  );
};

export default KeyboardShortcutsDialog;
