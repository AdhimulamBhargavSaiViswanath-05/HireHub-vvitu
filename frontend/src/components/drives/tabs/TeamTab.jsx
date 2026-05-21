import { Box, Typography, Paper, Grid } from '@mui/material';
import Person from '@mui/icons-material/Person';
import Email from '@mui/icons-material/Email';
import Phone from '@mui/icons-material/Phone';
import CalendarToday from '@mui/icons-material/CalendarToday';
import Update from '@mui/icons-material/Update';
import { formatDate } from '../../../utils/dateFormatter';

const TeamTab = ({ drive }) => {
  return (
    <Box>
      <Typography variant="subtitle2" sx={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 0.5, mb: 1 }}>
        <Person fontSize="small" /> Placement Team
      </Typography>

      <Grid container spacing={1.5}>
        {/* Announced By */}
        <Grid size={{ xs: 12, sm: 6 }}>
          <Box sx={{ p: 1.5, bgcolor: 'background.paper', borderRadius: 1, border: 1, borderColor: 'divider' }}>
            <Typography variant="caption" color="text.secondary">Announced By</Typography>
            <Typography variant="body2" sx={{ fontWeight: 600, mt: 0.5 }}>
              {drive.announcedBy || 'Dr. R. Kumar'}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {drive.announcerTitle || 'T&P Officer'}
            </Typography>
          </Box>
        </Grid>

        {/* Contact Information */}
        <Grid size={{ xs: 12, sm: 6 }}>
          <Box sx={{ p: 1.5, bgcolor: 'background.paper', borderRadius: 1, border: 1, borderColor: 'divider' }}>
            <Typography variant="caption" color="text.secondary">Contact</Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.5 }}>
              <Email sx={{ fontSize: 14 }} color="primary" />
              <Typography variant="caption">{drive.contactEmail || 'placement@vvit.ac.in'}</Typography>
            </Box>
            {drive.contactPhone && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.5 }}>
                <Phone sx={{ fontSize: 14 }} color="primary" />
                <Typography variant="caption">{drive.contactPhone}</Typography>
              </Box>
            )}
          </Box>
        </Grid>

        {/* Timeline */}
        <Grid size={{ xs: 12, sm: 6 }}>
          <Box sx={{ p: 1.5, bgcolor: 'background.paper', borderRadius: 1, border: 1, borderColor: 'divider' }}>
            <Typography variant="caption" color="text.secondary">Timeline</Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.5 }}>
              <CalendarToday sx={{ fontSize: 14 }} color="action" />
              <Typography variant="caption">Posted: {formatDate(drive.postedDate || drive.openingDate || new Date())}</Typography>
            </Box>
            {drive.lastUpdated && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.5 }}>
                <Update sx={{ fontSize: 14 }} color="action" />
                <Typography variant="caption">Updated: {formatDate(drive.lastUpdated)}</Typography>
              </Box>
            )}
          </Box>
        </Grid>

        {/* Coordinator */}
        {drive.coordinator && (
          <Grid size={{ xs: 12, sm: 6 }}>
            <Box sx={{ p: 1.5, bgcolor: 'background.paper', borderRadius: 1, border: 1, borderColor: 'divider' }}>
              <Typography variant="caption" color="text.secondary">Dept. Coordinator</Typography>
              <Typography variant="body2" sx={{ fontWeight: 600, mt: 0.5 }}>{drive.coordinator.name}</Typography>
              {drive.coordinator.department && (
                <Typography variant="caption" color="text.secondary">{drive.coordinator.department}</Typography>
              )}
              {drive.coordinator.email && (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.5 }}>
                  <Email sx={{ fontSize: 14 }} color="primary" />
                  <Typography variant="caption">{drive.coordinator.email}</Typography>
                </Box>
              )}
            </Box>
          </Grid>
        )}
      </Grid>

      <Paper sx={{ p: 1, mt: 1.5, bgcolor: 'info.lighter', border: 1, borderColor: 'info.main' }}>
        <Typography variant="caption" color="info.dark">
          <strong>Help:</strong> Contact placement team for queries. Response within 24hrs.
        </Typography>
      </Paper>
    </Box>
  );
};

export default TeamTab;
