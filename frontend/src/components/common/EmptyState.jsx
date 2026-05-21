import { Box, Typography, Paper } from '@mui/material';
import InboxIcon from '@mui/icons-material/InboxOutlined';
import SearchOffIcon from '@mui/icons-material/SearchOff';
import AssignmentLateIcon from '@mui/icons-material/AssignmentLate';
import EventBusyIcon from '@mui/icons-material/EventBusy';

const ICON_MAP = {
  inbox: InboxIcon,
  search: SearchOffIcon,
  assignment: AssignmentLateIcon,
  event: EventBusyIcon
};

const EmptyState = ({
  title = 'No data available',
  message = 'There are no items to display at the moment.',
  icon = 'inbox',
  action
}) => {
  const IconComponent = ICON_MAP[icon] || InboxIcon;

  return (
    <Paper
      sx={{
        p: 6,
        textAlign: 'center',
        bgcolor: 'background.paper'
      }}
    >
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 2
        }}
      >
        <IconComponent
          sx={{
            fontSize: 80,
            color: 'text.disabled'
          }}
        />
        <Box>
          <Typography variant="h6" gutterBottom sx={{ fontWeight: 600 }}>
            {title}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 400 }}>
            {message}
          </Typography>
        </Box>
        {action && <Box sx={{ mt: 2 }}>{action}</Box>}
      </Box>
    </Paper>
  );
};

export default EmptyState;
