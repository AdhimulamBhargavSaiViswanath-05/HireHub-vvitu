import { useState } from 'react';
import { Box, Typography, Button, Chip, Stack, Divider, Grid } from '@mui/material';
import Business from '@mui/icons-material/Business';
import LocationOn from '@mui/icons-material/LocationOn';
import CalendarToday from '@mui/icons-material/CalendarToday';
import AttachMoney from '@mui/icons-material/AttachMoney';
import { formatDate } from '../../../utils/dateFormatter';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { driveService } from '../../../services/driveService';
import ApplyModal from '../ApplyModal';

const DetailsTab = ({ drive }) => {
  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const queryClient = useQueryClient();

  // Apply mutation
  const applyMutation = useMutation({
    mutationFn: (data) => driveService.applyToDrive(drive.id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['drives']);
      queryClient.invalidateQueries(['myApplications']);
      queryClient.invalidateQueries(['eligible-students', drive.id]);
      setApplyModalOpen(false);
    }
  });

  const handleApply = () => {
    setApplyModalOpen(true);
  };

  const handleConfirmApply = (applicationData) => {
    applyMutation.mutate(applicationData);
  };

  return (
    <Box>
      {/* Compact Grid Layout */}
      <Grid container spacing={2}>
        {/* Left Column */}
        <Grid item xs={12} md={6}>
          {/* Purpose & Description Combined */}
          {(drive.purpose || drive.description) && (
            <Box sx={{ mb: 2 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.5 }}>
                <Business fontSize="small" /> {drive.purpose ? 'Purpose' : 'Description'}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {drive.purpose || drive.description}
              </Typography>
            </Box>
          )}

          {/* Role */}
          <Box sx={{ mb: 2 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 0.5 }}>Role</Typography>
            <Typography variant="body2" color="text.secondary">{drive.role}</Typography>
          </Box>

          {/* CTC Breakdown - Compact */}
          <Box sx={{ mb: 2 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.5 }}>
              <AttachMoney fontSize="small" /> CTC
            </Typography>
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              <Chip label={`₹${drive.ctc}L`} color="primary" size="small" sx={{ fontWeight: 600 }} />
              {drive.ctcBreakdown && (
                <>
                  <Chip label={`Base: ₹${drive.ctcBreakdown.base}L`} variant="outlined" size="small" />
                  <Chip label={`Bonus: ₹${drive.ctcBreakdown.bonus}L`} variant="outlined" size="small" />
                </>
              )}
            </Box>
          </Box>
        </Grid>

        {/* Right Column */}
        <Grid item xs={12} md={6}>
          {/* Locations - Compact */}
          <Box sx={{ mb: 2 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.5 }}>
              <LocationOn fontSize="small" /> Locations
            </Typography>
            <Stack direction="row" spacing={0.5} flexWrap="wrap" sx={{ gap: 0.5 }}>
              {Array.isArray(drive.location) ? (
                drive.location.map((loc, index) => (
                  <Chip key={index} label={loc} size="small" />
                ))
              ) : (
                <Chip label={drive.location} size="small" />
              )}
            </Stack>
          </Box>

          {/* Important Dates - Compact */}
          <Box sx={{ mb: 2 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.5 }}>
              <CalendarToday fontSize="small" /> Important Dates
            </Typography>
            <Box>
              {drive.openingDate && (
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                  <Typography variant="caption" color="text.secondary">Opening:</Typography>
                  <Typography variant="caption" fontWeight={600}>{formatDate(drive.openingDate)}</Typography>
                </Box>
              )}
              {drive.deadline && (
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="caption" color="text.secondary">Deadline:</Typography>
                  <Typography variant="caption" fontWeight={600} color={drive.isExpired ? 'error' : 'primary'}>
                    {formatDate(drive.deadline)}
                  </Typography>
                </Box>
              )}
            </Box>
          </Box>
        </Grid>
      </Grid>

      {/* Apply Modal */}
      <ApplyModal
        open={applyModalOpen}
        onClose={() => setApplyModalOpen(false)}
        drive={drive}
        onApply={handleConfirmApply}
        isLoading={applyMutation.isPending}
      />
    </Box>
  );
};

export default DetailsTab;
