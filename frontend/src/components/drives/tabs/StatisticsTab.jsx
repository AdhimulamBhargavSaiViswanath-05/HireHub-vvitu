import { Box, Typography, Grid, Card, CardContent, Chip, LinearProgress, Alert, useTheme } from '@mui/material';
import Group from '@mui/icons-material/Group';
import Send from '@mui/icons-material/Send';
import CheckCircle from '@mui/icons-material/CheckCircle';
import TrendingUp from '@mui/icons-material/TrendingUp';
import Assessment from '@mui/icons-material/Assessment';
import { useQuery } from '@tanstack/react-query';
import { driveService } from '../../../services/driveService';
import { elevatedSurfaceStyle, interactiveLiftStyle } from '../../../theme/designSystem';

const StatisticsTab = ({ drive }) => {
  const theme = useTheme();
  // Fetch drive statistics
  const { data: driveStats, isLoading } = useQuery({
    queryKey: ['driveStats', drive.id],
    queryFn: () => driveService.getDriveStats(drive.id),
    enabled: !!drive.id
  });

  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}>
        <Typography variant="body2">Loading...</Typography>
      </Box>
    );
  }

  if (!driveStats) {
    return (
      <Alert severity="info" sx={{ py: 1 }}>
        <Typography variant="body2">Statistics available once applications start</Typography>
      </Alert>
    );
  }

  const {
    totalEligible = 0,
    totalApplied = 0,
    shortlisted = 0,
    interviewed = 0,
    selected = 0,
    applicationRate = 0,
    selectionRate = 0
  } = driveStats;

  return (
    <Box>
      {/* Compact Statistics Cards */}
      <Grid container spacing={1.5}>
        <Grid item xs={6} sm={3}>
          <Card sx={{ ...elevatedSurfaceStyle(theme), ...interactiveLiftStyle(theme), background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white' }}>
            <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}>
              <Group sx={{ fontSize: 24, mb: 0.5, opacity: 0.9 }} />
              <Typography variant="h5" sx={{ fontWeight: 'bold' }}>{totalEligible}</Typography>
              <Typography variant="caption" sx={{ opacity: 0.9 }}>Eligible</Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={6} sm={3}>
          <Card sx={{ ...elevatedSurfaceStyle(theme), ...interactiveLiftStyle(theme), background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)', color: 'white' }}>
            <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}>
              <Send sx={{ fontSize: 24, mb: 0.5, opacity: 0.9 }} />
              <Typography variant="h5" sx={{ fontWeight: 'bold' }}>{totalApplied}</Typography>
              <Typography variant="caption" sx={{ opacity: 0.9 }}>Applied ({applicationRate}%)</Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={6} sm={3}>
          <Card sx={{ ...elevatedSurfaceStyle(theme), ...interactiveLiftStyle(theme), background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)', color: 'white' }}>
            <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}>
              <TrendingUp sx={{ fontSize: 24, mb: 0.5, opacity: 0.9 }} />
              <Typography variant="h5" sx={{ fontWeight: 'bold' }}>{shortlisted}</Typography>
              <Typography variant="caption" sx={{ opacity: 0.9 }}>Shortlisted</Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={6} sm={3}>
          <Card sx={{ ...elevatedSurfaceStyle(theme), ...interactiveLiftStyle(theme), background: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)', color: 'white' }}>
            <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}>
              <CheckCircle sx={{ fontSize: 24, mb: 0.5, opacity: 0.9 }} />
              <Typography variant="h5" sx={{ fontWeight: 'bold' }}>{selected}</Typography>
              <Typography variant="caption" sx={{ opacity: 0.9 }}>Selected</Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Selection Funnel with Clear Labels */}
      <Box sx={{ mt: 2 }}>
        <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1, display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <Assessment fontSize="small" /> Selection Funnel Progress
        </Typography>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          <Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
              <Typography variant="body2" sx={{ fontWeight: 500 }}>Applications Received</Typography>
              <Typography variant="body2" sx={{ fontWeight: 700, color: 'primary.main' }}>
                {totalApplied} of {totalEligible} eligible
              </Typography>
            </Box>
            <LinearProgress 
              variant="determinate" 
              value={(totalApplied / totalEligible) * 100 || 0} 
              sx={{ height: 6, borderRadius: 3 }} 
              color="primary" 
            />
            <Typography variant="caption" color="text.secondary" sx={{ mt: 0.3, display: 'block' }}>
              {totalEligible > 0 ? `${Math.round((totalApplied / totalEligible) * 100)}%` : '0%'} of eligible students applied
            </Typography>
          </Box>

          <Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
              <Typography variant="body2" sx={{ fontWeight: 500 }}>Shortlisted for Interview</Typography>
              <Typography variant="body2" sx={{ fontWeight: 700, color: 'info.main' }}>
                {shortlisted} of {totalApplied} applicants
              </Typography>
            </Box>
            <LinearProgress 
              variant="determinate" 
              value={totalApplied > 0 ? (shortlisted / totalApplied) * 100 : 0} 
              sx={{ height: 6, borderRadius: 3 }} 
              color="info" 
            />
            <Typography variant="caption" color="text.secondary" sx={{ mt: 0.3, display: 'block' }}>
              {totalApplied > 0 ? `${Math.round((shortlisted / totalApplied) * 100)}%` : '0%'} shortlist rate
            </Typography>
          </Box>

          <Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
              <Typography variant="body2" sx={{ fontWeight: 500 }}>Final Selection</Typography>
              <Typography variant="body2" sx={{ fontWeight: 700, color: 'success.main' }}>
                {selected} of {shortlisted} interviewed
              </Typography>
            </Box>
            <LinearProgress 
              variant="determinate" 
              value={shortlisted > 0 ? (selected / shortlisted) * 100 : 0} 
              sx={{ height: 6, borderRadius: 3 }} 
              color="success" 
            />
            <Typography variant="caption" color="text.secondary" sx={{ mt: 0.3, display: 'block' }}>
              {shortlisted > 0 ? `${Math.round((selected / shortlisted) * 100)}%` : '0%'} selection rate from interviews
            </Typography>
          </Box>
        </Box>
      </Box>

      {/* Compact Insights */}
      {totalApplied > 0 && (
        <Alert severity="info" sx={{ mt: 2, py: 0.5 }}>
          <Typography variant="caption" sx={{ fontWeight: 600 }}>💡 Insights: </Typography>
          <Typography variant="caption">
            {applicationRate < 50 && 'Low competition - good chances!'}
            {applicationRate >= 50 && applicationRate < 80 && 'Moderate competition - apply early.'}
            {applicationRate >= 80 && 'High competition - strong profile needed.'}
            {selectionRate > 0 && ` Selection: ${selectionRate}%.`}
          </Typography>
        </Alert>
      )}
    </Box>
  );
};

export default StatisticsTab;
