import { useEffect, useState } from 'react';
import { useTheme } from '@mui/material/styles';
import { Alert, Box, Button, Card, CardContent, Chip, CircularProgress, Grid, Stack, Typography } from '@mui/material';
import BarChartIcon from '@mui/icons-material/BarChart';
import { getMyPostAnalytics } from '../../services/alumniService';
import { elevatedSurfaceStyle, heroSectionStyle, pageBackgroundStyle } from '../../theme/designSystem';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import DownloadIcon from '@mui/icons-material/Download';
import toast from 'react-hot-toast';
import { downloadAlumniOfficialWorkbook } from '../../services/officialWorkbookExports';

const AlumniAnalytics = () => {
  const theme = useTheme();
  const [loading, setLoading] = useState(true);
  const [analytics, setAnalytics] = useState(null);
  const [error, setError] = useState('');
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const data = await getMyPostAnalytics();
        setAnalytics(data.analytics || null);
      } catch (err) {
        setError(err.message || 'Unable to load analytics');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return <Alert severity="error">{error}</Alert>;
  }

  const handleExportAnalyticsCsv = async () => {
    try {
      setIsExporting(true);
      const result = await downloadAlumniOfficialWorkbook();
      toast.success(`Export downloaded: ${result.fileName}`);
    } catch (err) {
      toast.error(err.message || 'Failed to export analytics');
    } finally {
      setIsExporting(false);
    }
  };

  const typeBreakdownData = Object.entries(analytics?.postTypeBreakdown || {}).map(([type, count]) => ({
    name: type.replaceAll('_', ' '),
    value: Number(count || 0)
  }));

  const topPostsData = (analytics?.topPosts || []).map((post) => ({
    name: String(post.title || 'Post').slice(0, 18),
    views: Number(post.views || 0),
    likes: Number(post.likes || 0),
    comments: Number(post.comments || 0)
  }));

  const pieColors = ['#60a5fa', '#34d399', '#f59e0b', '#f472b6', '#a78bfa'];
  const isDark = theme.palette.mode === 'dark';
  const axisColor = isDark ? 'rgba(226, 232, 240, 0.92)' : '#334155';
  const gridColor = isDark ? 'rgba(148, 163, 184, 0.22)' : 'rgba(148, 163, 184, 0.3)';
  const tooltipStyle = {
    backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
    border: isDark ? '1px solid #334155' : '1px solid #CBD5E1',
    color: isDark ? '#E2E8F0' : '#0F172A',
    borderRadius: '8px',
  };

  const panelSx = {
    ...elevatedSurfaceStyle(theme),
    p: { xs: 1.5, md: 2 },
    borderRadius: 3,
    height: '100%',
    minWidth: 0,
  };

  return (
    <Box sx={{ ...pageBackgroundStyle(theme), py: { xs: 1, md: 1.75 } }}>
      <Box sx={{ maxWidth: 1440, mx: 'auto', px: { xs: 1.5, md: 2.5 }, pb: 4 }}>
        <Box sx={heroSectionStyle(theme)}>
          <Stack direction="row" spacing={2} alignItems="center" justifyContent="space-between" useFlexGap flexWrap="wrap">
            <Stack direction="row" spacing={2} alignItems="center">
            <BarChartIcon sx={{ color: '#fff', fontSize: 36 }} />
            <Box>
              <Typography variant="h4" fontWeight={700} sx={{ color: '#fff' }}>My Post Analytics</Typography>
              <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.9)' }}>
                Track your post performance and engagement trends.
              </Typography>
              <Stack direction="row" spacing={1} sx={{ mt: 1.4 }} useFlexGap flexWrap="wrap">
                <Chip size="small" label={`Posts: ${analytics?.totalPosts || 0}`} sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: '#fff' }} />
                <Chip size="small" label={`Views: ${analytics?.totalViews || 0}`} sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: '#fff' }} />
                <Chip size="small" label={`Likes: ${analytics?.totalLikes || 0}`} sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: '#fff' }} />
                <Chip size="small" label={`Comments: ${analytics?.totalComments || 0}`} sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: '#fff' }} />
              </Stack>
            </Box>
            </Stack>

            <Button
              variant="contained"
              color="inherit"
              startIcon={<DownloadIcon />}
              onClick={handleExportAnalyticsCsv}
              disabled={isExporting}
              sx={{ color: '#0F172A', fontWeight: 700 }}
            >
              {isExporting ? 'Exporting...' : 'Export BI Workbook'}
            </Button>
          </Stack>
        </Box>

        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(12, minmax(0, 1fr))', gap: { xs: 1.5, md: 2 } }}>
          <Box sx={{ gridColumn: { xs: 'span 12', xl: 'span 5' } }}>
            <Card sx={panelSx}>
              <CardContent>
                <Typography variant="h6" fontWeight={700} sx={{ mb: 1.2 }}>Post Type Breakdown</Typography>
                <Box sx={{ width: '100%', height: 320, mb: 1.1 }}>
                  <ResponsiveContainer>
                    <PieChart>
                      <Pie data={typeBreakdownData} dataKey="value" nameKey="name" outerRadius={88} label>
                        {typeBreakdownData.map((entry, index) => (
                          <Cell key={`${entry.name}-${index}`} fill={pieColors[index % pieColors.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={tooltipStyle} cursor={false} />
                      <Legend wrapperStyle={{ color: axisColor }} />
                    </PieChart>
                  </ResponsiveContainer>
                </Box>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
                  Avg views per post: <strong>{analytics?.averageViewsPerPost || 0}</strong>
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Engagement rate: <strong>{analytics?.engagementRate || 0}%</strong>
                </Typography>
              </CardContent>
            </Card>
          </Box>

          <Box sx={{ gridColumn: { xs: 'span 12', xl: 'span 7' } }}>
            <Card sx={panelSx}>
              <CardContent>
                <Typography variant="h6" fontWeight={700} sx={{ mb: 1.2 }}>Top Performing Posts (Chart)</Typography>
                <Box sx={{ width: '100%', height: 340, mb: 1.5 }}>
                  <ResponsiveContainer>
                    <BarChart data={topPostsData} margin={{ top: 10, right: 8, left: -8, bottom: 8 }}>
                      <CartesianGrid stroke={gridColor} strokeDasharray="3 3" />
                      <XAxis dataKey="name" tick={{ fill: axisColor, fontSize: 12 }} />
                      <YAxis tick={{ fill: axisColor, fontSize: 12 }} />
                      <Tooltip contentStyle={tooltipStyle} cursor={false} />
                      <Legend wrapperStyle={{ color: axisColor }} />
                      <Bar dataKey="views" fill="#60a5fa" radius={[4, 4, 0, 0]} activeBar={false} />
                      <Bar dataKey="likes" fill="#34d399" radius={[4, 4, 0, 0]} activeBar={false} />
                      <Bar dataKey="comments" fill="#f59e0b" radius={[4, 4, 0, 0]} activeBar={false} />
                    </BarChart>
                  </ResponsiveContainer>
                </Box>

                <Typography variant="subtitle2" sx={{ mb: 0.8 }}>Top Posts Snapshot</Typography>
                <Stack spacing={1.1}>
                  {(analytics?.topPosts || []).slice(0, 3).map((post) => (
                    <Box key={post.id} sx={{ p: 1.2, border: '1px solid', borderColor: 'divider', borderRadius: 1.2 }}>
                      <Typography fontWeight={700}>{post.title}</Typography>
                      <Stack direction="row" spacing={1} sx={{ mt: 0.6 }}>
                        <Chip size="small" label={`${post.views} views`} />
                        <Chip size="small" label={`${post.likes} likes`} />
                        <Chip size="small" label={`${post.comments} comments`} />
                      </Stack>
                    </Box>
                  ))}
                </Stack>
              </CardContent>
            </Card>
          </Box>
        </Box>
      </Box>
    </Box>
  );
};

export default AlumniAnalytics;
