import { Chip } from '@mui/material';
import CheckCircle from '@mui/icons-material/CheckCircle';
import AccessTime from '@mui/icons-material/AccessTime';
import Cancel from '@mui/icons-material/Cancel';
import Schedule from '@mui/icons-material/Schedule';
import EmojiEvents from '@mui/icons-material/EmojiEvents';
import PendingActions from '@mui/icons-material/PendingActions';
import Block from '@mui/icons-material/Block';
import { APPLICATION_STATUS_COLORS, APPLICATION_STATUS_LABELS } from '../../utils/constants';

// Icon mapping for different statuses (for accessibility - not color-dependent)
const STATUS_ICONS = {
  'applied': <AccessTime sx={{ fontSize: '0.875rem' }} />,
  'shortlisted': <PendingActions sx={{ fontSize: '0.875rem' }} />,
  'interview_scheduled': <Schedule sx={{ fontSize: '0.875rem' }} />,
  'selected': <EmojiEvents sx={{ fontSize: '0.875rem' }} />,
  'rejected': <Cancel sx={{ fontSize: '0.875rem' }} />,
  'withdrawn': <Block sx={{ fontSize: '0.875rem' }} />
};

// Status badge for applications (with icons for accessibility)
export const StatusBadge = ({ status, size = 'small' }) => {
  const color = APPLICATION_STATUS_COLORS[status] || 'default';
  const label = APPLICATION_STATUS_LABELS[status] || status;
  const icon = STATUS_ICONS[status];

  return (
    <Chip
      label={label}
      color={color}
      size={size}
      icon={icon}
      sx={{
        fontWeight: 500,
        textTransform: 'capitalize'
      }}
    />
  );
};

// Eligibility badge (with icon)
export const EligibilityBadge = ({ eligible, size = 'small' }) => {
  return (
    <Chip
      label={eligible ? 'Eligible' : 'Not Eligible'}
      color={eligible ? 'success' : 'error'}
      size={size}
      icon={eligible ? <CheckCircle sx={{ fontSize: '0.875rem' }} /> : <Cancel sx={{ fontSize: '0.875rem' }} />}
      sx={{ fontWeight: 500 }}
    />
  );
};


// Priority badge (with icon)
export const PriorityBadge = ({ priority, size = 'small' }) => {
  const colorMap = {
    high: 'error',
    medium: 'warning',
    low: 'info'
  };

  return (
    <Chip
      label={priority}
      color={colorMap[priority] || 'default'}
      size={size}
      sx={{
        fontWeight: 500,
        textTransform: 'uppercase'
      }}
    />
  );
};

// Verification status badge (with icon)
export const VerificationBadge = ({ status, size = 'small' }) => {
  const colorMap = {
    verified: 'success',
    pending: 'warning',
    rejected: 'error'
  };

  const labelMap = {
    verified: 'Verified',
    pending: 'Pending',
    rejected: 'Rejected'
  };
  
  const iconMap = {
    verified: <CheckCircle sx={{ fontSize: '0.875rem' }} />,
    pending: <AccessTime sx={{ fontSize: '0.875rem' }} />,
    rejected: <Cancel sx={{ fontSize: '0.875rem' }} />
  };

  return (
    <Chip
      label={labelMap[status] || status}
      color={colorMap[status] || 'default'}
      size={size}
      icon={iconMap[status]}
      sx={{ fontWeight: 500 }}
    />
  );
};

export default StatusBadge;
