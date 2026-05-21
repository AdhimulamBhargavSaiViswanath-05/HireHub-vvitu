import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  alpha,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Stack,
  Typography,
  useTheme,
} from '@mui/material';
import AssessmentIcon from '@mui/icons-material/Assessment';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import DownloadIcon from '@mui/icons-material/Download';
import PendingActionsIcon from '@mui/icons-material/PendingActions';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import WorkspacesIcon from '@mui/icons-material/Workspaces';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Funnel,
  FunnelChart,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import toast from 'react-hot-toast';
import {
  elevatedSurfaceStyle,
  heroSectionStyle,
  pageBackgroundStyle,
} from '../../theme/designSystem';
import { getDirectorAnalyticsOverview } from '../../services/directorDashboardService';
import { downloadDirectorOfficialWorkbook } from '../../services/officialWorkbookExports';

const STATUS_COLORS = {
  Active: '#2563eb',
  'Pending Approval': '#f59e0b',
  Closed: '#475569',
  Rejected: '#dc2626',
  Draft: '#0ea5e9',
  Other: '#64748b',
};

const FUNNEL_COLORS = ['#1d4ed8', '#0ea5e9', '#14b8a6', '#16a34a'];
const TREND_COLORS = {
  drives: '#2563eb',
  applications: '#0891b2',
  selections: '#16a34a',
};

const formatNumber = (value) => Number(value || 0).toLocaleString('en-IN');
const formatPercent = (value) => `${Number(value || 0).toFixed(1)}%`;
const formatHours = (value) => `${Number(value || 0).toFixed(1)}h`;

const Statistics = () => {
  const theme = useTheme();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [analytics, setAnalytics] = useState(null);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    const fetchStatistics = async () => {
      setLoading(true);
      setError('');
      try {
        const response = await getDirectorAnalyticsOverview();
        const payload = response?.data || response || {};
        setAnalytics(payload);
      } catch (err) {
        const message = err.message || 'Failed to load director analytics';
        setError(message);
        toast.error(message);
      } finally {
        setLoading(false);
      }
    };

    fetchStatistics();
  }, []);

  const chartTooltipStyle = useMemo(
    () => ({
      borderRadius: 10,
      border: `1px solid ${theme.palette.divider}`,
      background: theme.palette.background.paper,
      boxShadow: theme.shadows[3],
    }),
    [theme]
  );

  const kpis = analytics?.kpis || {};
  const drivesByStatus = Array.isArray(analytics?.drivesByStatus) ? analytics.drivesByStatus : [];
  const funnel = Array.isArray(analytics?.funnel) ? analytics.funnel : [];
  const monthlyTrends = Array.isArray(analytics?.monthlyTrends) ? analytics.monthlyTrends : [];
  const branchOutcomes = Array.isArray(analytics?.branchOutcomes) ? analytics.branchOutcomes.slice(0, 8) : [];
  const companyPerformance = Array.isArray(analytics?.companyPerformance) ? analytics.companyPerformance.slice(0, 8) : [];
  const drivePerformance = Array.isArray(analytics?.drivePerformance) ? analytics.drivePerformance.slice(0, 10) : [];

  const handleExportWorkbook = async () => {
    try {
      setIsExporting(true);
      const result = await downloadDirectorOfficialWorkbook();
      toast.success(`Export downloaded: ${result.fileName}`);
    } catch (err) {
      toast.error(err.message || 'Failed to export BI workbook');
    } finally {
      setIsExporting(false);
    }
  };

  if (loading) {
    return (
      <Box sx={pageBackgroundStyle(theme)}>
        <Box sx={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <CircularProgress size={56} />
        </Box>
      </Box>
    );
  }

  return (
    <Box sx={pageBackgroundStyle(theme)}>
      <Box sx={{ maxWidth: 1600, mx: 'auto', px: { xs: 2, md: 3 }, pb: 5 }}>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        <Box sx={{ ...heroSectionStyle(theme), px: { xs: 2, md: 4 } }}>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ alignItems: { md: 'center' } }}>
            <Box
              sx={{
                width: 72,
                height: 72,
                borderRadius: '50%',
                background: 'rgba(255,255,255,0.18)',
                border: '1px solid rgba(255,255,255,0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <AssessmentIcon sx={{ color: '#fff', fontSize: 36 }} />
            </Box>
            <Box sx={{ flex: 1 }}>
              <Typography variant="h4" sx={{ color: '#fff', fontWeight: 700, mb: 0.5 }}>
                CDC Director Analytics
              </Typography>
              <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.9)' }}>
                Approval efficiency, placement funnel, historical trends, and branch outcomes.
              </Typography>
              <Stack direction="row" spacing={1} sx={{ mt: 1.5, flexWrap: 'wrap' }}>
                <Chip size="small" icon={<WorkspacesIcon sx={{ color: '#fff !important' }} />} label={`Total Drives: ${formatNumber(kpis.totalDrives)}`} sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
                <Chip size="small" icon={<TrendingUpIcon sx={{ color: '#fff !important' }} />} label={`Active Drives: ${formatNumber(kpis.activeDrives)}`} sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
                <Chip size="small" icon={<PendingActionsIcon sx={{ color: '#fff !important' }} />} label={`Pending Approval: ${formatNumber(kpis.pendingApprovals)}`} sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
                <Chip size="small" icon={<AssessmentIcon sx={{ color: '#fff !important' }} />} label={`Applications: ${formatNumber(kpis.totalApplications)}`} sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
                <Chip size="small" icon={<CheckCircleIcon sx={{ color: '#fff !important' }} />} label={`Selections: ${formatNumber(kpis.totalSelections)}`} sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
                <Chip size="small" icon={<CheckCircleIcon sx={{ color: '#fff !important' }} />} label={`Selection Rate: ${formatPercent(kpis.selectionRate)}`} sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
                <Chip size="small" icon={<CheckCircleIcon sx={{ color: '#fff !important' }} />} label={`Placement Rate: ${formatPercent(kpis.placementRate)}`} sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
                <Chip size="small" icon={<PendingActionsIcon sx={{ color: '#fff !important' }} />} label={`Avg Approval Time: ${formatHours(kpis.avgApprovalHours)}`} sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
                <Chip size="small" icon={<AssessmentIcon sx={{ color: '#fff !important' }} />} label={`Rejection Rate: ${formatPercent(kpis.rejectionRate)}`} sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
              </Stack>
            </Box>
            <Button
              variant="contained"
              color="inherit"
              startIcon={<DownloadIcon />}
              onClick={handleExportWorkbook}
              disabled={isExporting}
              sx={{ color: '#0F172A', fontWeight: 700 }}
            >
              {isExporting ? 'Exporting...' : 'Export BI Workbook'}
            </Button>
          </Stack>
        </Box>

        <Box
          sx={{
            display: 'grid',
            gap: 2.2,
            gridTemplateColumns: {
              xs: '1fr',
              lg: 'repeat(2, minmax(0, 1fr))',
            },
          }}
        >
          <Box>
            <Card elevation={0} sx={{ ...elevatedSurfaceStyle(theme), borderRadius: 3, height: '100%', minHeight: 430 }}>
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>Drive Status Mix</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>Current distribution of drive lifecycle states.</Typography>
                <ResponsiveContainer width="100%" height={320}>
                  <PieChart>
                    <Pie data={drivesByStatus} dataKey="count" nameKey="status" cx="50%" cy="50%" outerRadius={104} label>
                      {drivesByStatus.map((item) => (
                        <Cell key={item.status} fill={STATUS_COLORS[item.status] || STATUS_COLORS.Other} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={chartTooltipStyle} cursor={false} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </Box>

          <Box>
            <Card elevation={0} sx={{ ...elevatedSurfaceStyle(theme), borderRadius: 3, height: '100%', minHeight: 430 }}>
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>Placement Funnel</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>Progression from applied candidates to final selections.</Typography>
                <ResponsiveContainer width="100%" height={320}>
                  <FunnelChart>
                    <Tooltip contentStyle={chartTooltipStyle} cursor={false} />
                    <Funnel data={funnel} dataKey="count" nameKey="stage" isAnimationActive>
                      {funnel.map((entry, index) => (
                        <Cell key={entry.stage} fill={FUNNEL_COLORS[index % FUNNEL_COLORS.length]} />
                      ))}
                    </Funnel>
                  </FunnelChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </Box>

          <Box sx={{ gridColumn: { xs: 'auto', lg: 'span 2' } }}>
            <Card elevation={0} sx={{ ...elevatedSurfaceStyle(theme), borderRadius: 3, height: '100%', minHeight: 430 }}>
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>Monthly Trend</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>Drives, applications, and selections over the last six months.</Typography>
                <ResponsiveContainer width="100%" height={320}>
                  <LineChart data={monthlyTrends}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis allowDecimals={false} />
                    <Tooltip contentStyle={chartTooltipStyle} cursor={false} />
                    <Legend />
                    <Line type="monotone" dataKey="drives" stroke={TREND_COLORS.drives} strokeWidth={2.2} dot={false} />
                    <Line type="monotone" dataKey="applications" stroke={TREND_COLORS.applications} strokeWidth={2.2} dot={false} />
                    <Line type="monotone" dataKey="selections" stroke={TREND_COLORS.selections} strokeWidth={2.2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </Box>

          <Box>
            <Card elevation={0} sx={{ ...elevatedSurfaceStyle(theme), borderRadius: 3, height: '100%', minHeight: 430 }}>
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>Top Companies by Outcomes</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>Applied vs selected candidates across major recruiters.</Typography>
                <ResponsiveContainer width="100%" height={320}>
                  <BarChart data={companyPerformance} layout="vertical" margin={{ left: 12, right: 12 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" allowDecimals={false} />
                    <YAxis type="category" dataKey="company" width={110} />
                    <Tooltip contentStyle={chartTooltipStyle} cursor={false} />
                    <Legend />
                    <Bar dataKey="applied" fill="#2563eb" radius={[0, 8, 8, 0]} />
                    <Bar dataKey="selected" fill="#16a34a" radius={[0, 8, 8, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </Box>

          <Box>
            <Card elevation={0} sx={{ ...elevatedSurfaceStyle(theme), borderRadius: 3, height: '100%', minHeight: 430 }}>
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>Branch Outcomes</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>Pipeline status split by branch.</Typography>
                <ResponsiveContainer width="100%" height={320}>
                  <BarChart data={branchOutcomes} margin={{ left: 8, right: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="branch" />
                    <YAxis allowDecimals={false} />
                    <Tooltip contentStyle={chartTooltipStyle} cursor={false} />
                    <Legend />
                    <Bar dataKey="applied" stackId="status" fill="#2563eb" />
                    <Bar dataKey="shortlisted" stackId="status" fill="#0ea5e9" />
                    <Bar dataKey="interview" stackId="status" fill="#f59e0b" />
                    <Bar dataKey="selected" stackId="status" fill="#16a34a" />
                    <Bar dataKey="rejected" stackId="status" fill="#dc2626" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </Box>

          <Box sx={{ gridColumn: { xs: 'auto', lg: 'span 2' } }}>
            <Card elevation={0} sx={{ ...elevatedSurfaceStyle(theme), borderRadius: 3 }}>
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>Drive Conversion Table</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>Top drives by applications with conversion to selected candidates.</Typography>
                <Box sx={{ overflowX: 'auto' }}>
                  <Box sx={{ minWidth: 860 }}>
                    <Box sx={{ display: 'grid', gridTemplateColumns: '1.5fr 1.8fr 1fr 1fr 1fr', gap: 1, px: 1, py: 1.1, borderBottom: `1px solid ${theme.palette.divider}`, bgcolor: alpha(theme.palette.primary.main, 0.08), borderRadius: 1 }}>
                      <Typography variant="caption" sx={{ fontWeight: 700 }}>Company</Typography>
                      <Typography variant="caption" sx={{ fontWeight: 700 }}>Role</Typography>
                      <Typography variant="caption" sx={{ fontWeight: 700, textAlign: 'right' }}>Applied</Typography>
                      <Typography variant="caption" sx={{ fontWeight: 700, textAlign: 'right' }}>Selected</Typography>
                      <Typography variant="caption" sx={{ fontWeight: 700, textAlign: 'right' }}>Conversion</Typography>
                    </Box>
                    {drivePerformance.map((row, index) => (
                      <Box key={`${row.driveId}-${index}`} sx={{ display: 'grid', gridTemplateColumns: '1.5fr 1.8fr 1fr 1fr 1fr', gap: 1, px: 1, py: 1.05, borderBottom: `1px solid ${theme.palette.divider}` }}>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>{row.company}</Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{row.role}</Typography>
                        <Typography variant="body2" sx={{ textAlign: 'right' }}>{formatNumber(row.applied)}</Typography>
                        <Typography variant="body2" sx={{ textAlign: 'right' }}>{formatNumber(row.selected)}</Typography>
                        <Typography variant="body2" sx={{ textAlign: 'right', fontWeight: 700 }}>{formatPercent(row.conversion)}</Typography>
                      </Box>
                    ))}
                    {drivePerformance.length === 0 && (
                      <Typography variant="body2" color="text.secondary" sx={{ px: 1, py: 2 }}>
                        No drive analytics available yet.
                      </Typography>
                    )}
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Box>
        </Box>
      </Box>
    </Box>
  );
};

export default Statistics;
