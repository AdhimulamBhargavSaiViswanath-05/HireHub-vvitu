import { Card, CardContent, Typography, Box, Button, Chip } from '@mui/material';
import Business from '@mui/icons-material/Business';
import CalendarToday from '@mui/icons-material/CalendarToday';
import ArrowForward from '@mui/icons-material/ArrowForward';
import Feedback from '@mui/icons-material/Feedback';
import { useNavigate } from 'react-router-dom';
import { formatDate } from '../../utils/dateFormatter';
import { StatusBadge } from '../common/StatusBadge';

const ApplicationCard = ({ application }) => {
  const navigate = useNavigate();

  const handleViewDetails = () => {
    navigate(`/student/applications/${application.id}`);
  };

  const hasFeedback = application.feedback && Object.keys(application.feedback).length > 0;

  return (
    <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <CardContent sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Business color="primary" />
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              {application.company}
            </Typography>
          </Box>
          <StatusBadge status={application.status} />
        </Box>

        <Typography color="text.secondary">
          {application.position}
        </Typography>

        <Typography variant="h6" color="primary">
          ₹{application.package} LPA
        </Typography>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <CalendarToday fontSize="small" />
          <Typography variant="body2" color="text.secondary">
            Applied on {formatDate(application.appliedDate)}
          </Typography>
        </Box>

        {hasFeedback && (
          <Chip 
            icon={<Feedback />} 
            label="Feedback Available" 
            color="primary" 
            size="small"
            sx={{ width: 'fit-content' }}
          />
        )}

        <Button
          variant="outlined"
          fullWidth
          endIcon={<ArrowForward />}
          onClick={handleViewDetails}
          sx={{ mt: 'auto' }}
        >
          View Details
        </Button>
      </CardContent>
    </Card>
  );
};

export default ApplicationCard;
