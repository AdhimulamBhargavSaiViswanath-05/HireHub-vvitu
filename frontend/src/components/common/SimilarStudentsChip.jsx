import { Chip, Tooltip } from '@mui/material';
import PeopleIcon from '@mui/icons-material/People';

const SimilarStudentsChip = ({ count, compact = false }) => {
  if (!count || count === 0) return null;

  const tooltipText = `${count} ${count === 1 ? 'student has' : 'students have'} applied to this drive from your batch`;

  if (compact) {
    return (
      <Tooltip title={tooltipText} arrow>
        <Chip
          icon={<PeopleIcon sx={{ fontSize: '0.875rem' }} />}
          label={count}
          size="small"
          variant="outlined"
          sx={{
            height: 20,
            fontSize: '0.7rem',
            fontWeight: 600,
            borderColor: 'info.main',
            color: 'info.main',
            '& .MuiChip-icon': {
              color: 'info.main'
            }
          }}
        />
      </Tooltip>
    );
  }

  return (
    <Tooltip title={tooltipText} arrow>
      <Chip
        icon={<PeopleIcon />}
        label={`${count} students applied`}
        size="small"
        color="info"
        variant="outlined"
        sx={{
          fontWeight: 500,
          fontSize: '0.75rem'
        }}
      />
    </Tooltip>
  );
};

export default SimilarStudentsChip;
