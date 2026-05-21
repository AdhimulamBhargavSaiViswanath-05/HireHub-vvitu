import { useEffect, useMemo, useState } from 'react';
import {
  Box,
  Button,
  Grid,
  Paper,
  Typography,
  Chip,
  CircularProgress,
  Alert,
  useTheme,
} from '@mui/material';
import AssessmentIcon from '@mui/icons-material/Assessment';
import DownloadIcon from '@mui/icons-material/Download';
import {
  ResponsiveContainer,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  BarChart,
  Bar,
  LineChart,
  Line,
} from 'recharts';
import { getCounselorAnalytics } from '../../services/counselorService';
import toast from 'react-hot-toast';
import { downloadCounselorOfficialWorkbook } from '../../services/officialWorkbookExports';

export default function CounselorAnalytics() {
  const theme = useTheme();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isExporting, setIsExporting] = useState(false);

  const chartTooltipProps = {
    cursor: false,
    contentStyle: {
      background: 'rgba(255, 255, 255, 0.96)',
      border: `1px solid ${theme.palette.divider}`,
      borderRadius: 12,
      boxShadow: '0 8px 24px rgba(0, 0, 0, 0.12)',
    },
    labelStyle: {
      fontWeight: 700,
      color: theme.palette.text.primary,
    },
  };

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const response = await getCounselorAnalytics();
        if (response?.success) {
          setAnalytics(response);
          setError(null);
        } else {
          setError('Unable to load analytics data');
        }
      } catch (err) {
        setError(err.message || 'Failed to load analytics');
        toast.error('Failed to load analytics');
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, []);

  const overall = analytics?.overallStats || {};

  const studentStatsChart = useMemo(
    () => [
      { metric: 'Assigned', value: Number(overall.assignedStudents || 0) },
      { metric: 'Applied', value: Number(overall.activeApplications || 0) },
      { metric: 'Shortlisted', value: Number(overall.shortlisted || 0) },
      { metric: 'Interview', value: Number(overall.interviews || 0) },
      { metric: 'Selected', value: Number(overall.selected || 0) },
    ],
    [overall]
  );

  const topCompanies = analytics?.topCompanies || [];
  const placementTrend = analytics?.placementTrends || [];

  const handleExportWorkbook = async () => {
    try {
      setIsExporting(true);
      const result = await downloadCounselorOfficialWorkbook();
      toast.success(`Export downloaded: ${result.fileName}`);
    } catch (err) {
      toast.error(err.message || 'Failed to export BI workbook');
    } finally {
      setIsExporting(false);
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
        <CircularProgress size={56} />
      </Box>
    );
  }

  return (
    <Box sx={{ width: '100%', p: 3 }}>
      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      <Paper
        sx={{
          p: { xs: 2.5, md: 3 },
          borderRadius: 3,
          mb: 3,
          border: '1px solid',
          borderColor: 'divider',
          bgcolor: 'background.paper',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1.5, flexWrap: 'wrap', mb: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <AssessmentIcon color="primary" />
            <Typography variant="h5" sx={{ fontWeight: 800 }}>
              Counselor Analytics
            </Typography>
          </Box>
          <Button
            variant="contained"
            startIcon={<DownloadIcon />}
            onClick={handleExportWorkbook}
            disabled={isExporting}
          >
            {isExporting ? 'Exporting...' : 'Export BI Workbook'}
          </Button>
        </Box>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
          Focused view with only the required visualizations
        </Typography>
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          <Chip size="small" color="primary" variant="outlined" label={`Assigned: ${overall.assignedStudents || 0}`} />
          <Chip size="small" color="success" variant="outlined" label={`Placed: ${overall.placedStudents || 0}`} />
          <Chip size="small" color="warning" variant="outlined" label={`Placement Rate: ${overall.placementRate || 0}%`} />
        </Box>
      </Paper>

      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12 }}>
          <Paper sx={{ p: 2.5, borderRadius: 3, border: '1px solid', borderColor: 'divider' }}>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.5 }}>
              Counseling Students and Key Statistics
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Assigned students and pipeline outcomes
            </Typography>
            <ResponsiveContainer width="100%" height={320}>
              <BarChart data={studentStatsChart} margin={{ top: 6, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={theme.palette.divider} />
                <XAxis dataKey="metric" />
                <YAxis allowDecimals={false} />
                <Tooltip {...chartTooltipProps} />
                <Bar dataKey="value" fill={theme.palette.primary.main} radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, lg: 6 }}>
          <Paper sx={{ p: 2.5, borderRadius: 3, border: '1px solid', borderColor: 'divider' }}>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.5 }}>
              Top Recruiting Companies
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Companies driving selections in your assigned student group
            </Typography>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={topCompanies} margin={{ top: 6, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={theme.palette.divider} />
                <XAxis dataKey="company" interval={0} angle={-16} textAnchor="end" height={64} />
                <YAxis allowDecimals={false} />
                <Tooltip {...chartTooltipProps} />
                <Bar dataKey="placements" fill={theme.palette.success.main} radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, lg: 6 }}>
          <Paper sx={{ p: 2.5, borderRadius: 3, border: '1px solid', borderColor: 'divider' }}>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.5 }}>
              Placement Trend (Last 6 Months)
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Trend of selected outcomes month by month
            </Typography>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={placementTrend} margin={{ top: 6, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={theme.palette.divider} />
                <XAxis dataKey="month" />
                <YAxis allowDecimals={false} />
                <Tooltip {...chartTooltipProps} />
                <Line
                  type="monotone"
                  dataKey="placements"
                  stroke={theme.palette.info.main}
                  strokeWidth={3}
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}
