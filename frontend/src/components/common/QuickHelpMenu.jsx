import { 
  Menu, 
  MenuItem, 
  ListItemIcon, 
  ListItemText,
  Divider,
  Typography,
  Box
} from '@mui/material';
import HelpIcon from '@mui/icons-material/Help';
import ApplicationIcon from '@mui/icons-material/Assignment';
import EligibilityIcon from '@mui/icons-material/CheckCircle';
import TrackIcon from '@mui/icons-material/Timeline';
import ContactIcon from '@mui/icons-material/ContactSupport';
import FaqIcon from '@mui/icons-material/QuestionAnswer';
import VideoIcon from '@mui/icons-material/VideoLibrary';

const QuickHelpMenu = ({ anchorEl, open, onClose, onNavigate }) => {
  const handleMenuClick = (action) => {
    onClose();
    if (action) action();
  };

  const helpItems = [
    {
      icon: <ApplicationIcon fontSize="small" />,
      label: 'How to apply to drives?',
      description: 'Step-by-step application guide',
      action: () => window.open('https://youtu.be/dQw4w9WgXcQ', '_blank') // Replace with actual guide
    },
    {
      icon: <EligibilityIcon fontSize="small" />,
      label: 'What makes me eligible?',
      description: 'Understanding eligibility criteria',
      action: () => onNavigate('/student/drives')
    },
    {
      icon: <TrackIcon fontSize="small" />,
      label: 'How to track applications?',
      description: 'Monitor your application status',
      action: () => onNavigate('/student/applications')
    },
    {
      divider: true
    },
    {
      icon: <VideoIcon fontSize="small" />,
      label: 'Video Tutorials',
      description: 'Watch how-to videos',
      action: () => window.open('https://www.youtube.com', '_blank') // Replace with actual tutorials
    },
    {
      icon: <FaqIcon fontSize="small" />,
      label: 'FAQs',
      description: 'Frequently asked questions',
      action: () => onNavigate('/support')
    },
    {
      divider: true
    },
    {
      icon: <ContactIcon fontSize="small" />,
      label: 'Contact Placement Office',
      description: 'Get help from placement cell',
      action: () => onNavigate('/support')
    }
  ];

  return (
    <Menu
      anchorEl={anchorEl}
      open={open}
      onClose={onClose}
      transformOrigin={{ horizontal: 'right', vertical: 'top' }}
      anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
      slotProps={{
        paper: {
          sx: { minWidth: 320, maxWidth: 360 }
        }
      }}
    >
      <Box sx={{ px: 2, py: 1.5, bgcolor: 'primary.main', color: 'white' }}>
        <Typography variant="subtitle2" sx={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 1 }}>
          <HelpIcon fontSize="small" />
          Quick Help
        </Typography>
        <Typography variant="caption" sx={{ opacity: 0.9 }}>
          Get answers to common questions
        </Typography>
      </Box>
      <Divider />
      {helpItems.map((item, index) => {
        if (item.divider) {
          return <Divider key={`divider-${index}`} sx={{ my: 0.5 }} />;
        }
        return (
          <MenuItem 
            key={index}
            onClick={() => handleMenuClick(item.action)}
            sx={{ py: 1.5 }}
          >
            <ListItemIcon>
              {item.icon}
            </ListItemIcon>
            <ListItemText 
              primary={item.label}
              secondary={item.description}
              primaryTypographyProps={{ fontWeight: 500, fontSize: '0.875rem' }}
              secondaryTypographyProps={{ fontSize: '0.75rem' }}
            />
          </MenuItem>
        );
      })}
    </Menu>
  );
};

export default QuickHelpMenu;
