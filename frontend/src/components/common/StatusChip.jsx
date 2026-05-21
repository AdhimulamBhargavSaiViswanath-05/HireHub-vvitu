import { Chip, Tooltip, Box } from '@mui/material';
import CheckIcon from '@mui/icons-material/CheckCircle';
import ScheduleIcon from '@mui/icons-material/Schedule';
import PendingIcon from '@mui/icons-material/Pending';
import CancelIcon from '@mui/icons-material/Cancel';
import ReviewIcon from '@mui/icons-material/Visibility';
import ShortlistIcon from '@mui/icons-material/StarHalf';
import InterviewIcon from '@mui/icons-material/Event';
import SelectedIcon from '@mui/icons-material/EmojiEvents';
import WithdrawnIcon from '@mui/icons-material/RemoveCircle';

const STATUS_CONFIG = {
  applied: {
    label: 'Applied',
    color: '#2196f3',
    bgColor: '#e3f2fd',
    icon: CheckIcon,
    description: 'Application submitted successfully'
  },
  pending: {
    label: 'Pending',
    color: '#ff9800',
    bgColor: '#fff3e0',
    icon: PendingIcon,
    description: 'Waiting for review'
  },
  under_review: {
    label: 'Under Review',
    color: '#9c27b0',
    bgColor: '#f3e5f5',
    icon: ReviewIcon,
    description: 'Application is being reviewed'
  },
  shortlisted: {
    label: 'Shortlisted',
    color: '#ff9800',
    bgColor: '#fff3e0',
    icon: ShortlistIcon,
    description: 'Congratulations! You\'re shortlisted'
  },
  interview: {
    label: 'Interview',
    color: '#3f51b5',
    bgColor: '#e8eaf6',
    icon: InterviewIcon,
    description: 'Interview scheduled'
  },
  interview_scheduled: {
    label: 'Interview',
    color: '#3f51b5',
    bgColor: '#e8eaf6',
    icon: InterviewIcon,
    description: 'Interview date confirmed'
  },
  selected: {
    label: 'Selected',
    color: '#4caf50',
    bgColor: '#e8f5e9',
    icon: SelectedIcon,
    description: 'Congratulations! You\'re selected'
  },
  rejected: {
    label: 'Rejected',
    color: '#f44336',
    bgColor: '#ffebee',
    icon: CancelIcon,
    description: 'Not selected this time'
  },
  withdrawn: {
    label: 'Withdrawn',
    color: '#9e9e9e',
    bgColor: '#f5f5f5',
    icon: WithdrawnIcon,
    description: 'Application withdrawn'
  }
};

const StatusChip = ({ status, size = 'small', showIcon = true, variant = 'filled' }) => {
  const normalizedStatus = (status || 'pending').toLowerCase().trim();
  const config = STATUS_CONFIG[normalizedStatus] || STATUS_CONFIG.pending;
  const IconComponent = config.icon;

  return (
    <Tooltip title={config.description} arrow>
      <Chip
        icon={showIcon ? <IconComponent sx={{ fontSize: '1rem' }} /> : undefined}
        label={config.label}
        size={size}
        sx={{
          bgcolor: variant === 'filled' ? config.bgColor : 'transparent',
          color: config.color,
          border: variant === 'outlined' ? `1.5px solid ${config.color}` : 'none',
          fontWeight: 600,
          fontSize: size === 'small' ? '0.7rem' : '0.8rem',
          '& .MuiChip-icon': {
            color: config.color
          }
        }}
      />
    </Tooltip>
  );
};

export default StatusChip;
export { STATUS_CONFIG };
