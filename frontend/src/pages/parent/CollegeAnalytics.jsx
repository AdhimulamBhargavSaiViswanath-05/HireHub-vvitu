import React, { useEffect, useMemo, useState } from 'react';
import { useTheme } from '@mui/material/styles';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Stack,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper
} from '@mui/material';
import AssessmentIcon from '@mui/icons-material/Assessment';
import DownloadIcon from '@mui/icons-material/Download';
import toast from 'react-hot-toast';
import { getCollegeAnalytics } from '../../services/parentService';
import { downloadParentOfficialWorkbook } from '../../services/officialWorkbookExports';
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

const CollegeAnalytics = () => {
  const theme = useTheme();
  const [loading, setLoading] = useState(true);
  const [analyticsData, setAnalyticsData] = useState(null);
  const [error, setError] = useState('');
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const response = await getCollegeAnalytics();
        if (response?.success) {
          setAnalyticsData(response);
          setError('');
        }
      } catch (err) {
        setError(err?.message || 'Unable to load college analytics');
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const overallStats = analyticsData?.overallStats || {};
  const departmentAnalytics = Array.isArray(analyticsData?.departmentAnalytics) ? analyticsData.departmentAnalytics : [];
  const packageDistribution = analyticsData?.packageDistribution || {};
  const topRecruiters = Array.isArray(analyticsData?.topRecruiters) ? analyticsData.topRecruiters : [];

  const departmentChartData = useMemo(
    () => departmentAnalytics.slice(0, 8).map((dept) => ({
      name: String(dept.department || 'Dept').slice(0, 10),
      placementRate: Number(dept.placementRate || 0),
      avgPackage: Number(dept.averagePackage || 0),
    })),
    [departmentAnalytics]
  );

  const packageDistributionData = useMemo(() => [
    { name: '0-5 LPA', value: Number(packageDistribution.range_0_5 || 0) },
    { name: '5-10 LPA', value: Number(packageDistribution.range_5_10 || 0) },
    { name: '10+ LPA', value: Number(packageDistribution.range_10_plus || 0) },
  ], [packageDistribution]);

  const recruiterChartData = useMemo(
    () => topRecruiters.slice(0, 8).map((row) => ({
      name: String(row.company || 'Company').slice(0, 14),
      placements: Number(row.placementsCount || 0),
    })),
    [topRecruiters]
  );

  const pieColors = ['#60a5fa', '#f59e0b', '#34d399'];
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

  const handleExportWorkbook = async () => {
    try {
      setIsExporting(true);
      const result = await downloadParentOfficialWorkbook();
      toast.success(`Export downloaded: ${result.fileName}`);
    } catch (err) {
      toast.error(err.message || 'Failed to export BI workbook');
    } finally {
      setIsExporting(false);
    }
  };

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

  return (
    <Box sx={{ ...pageBackgroundStyle(theme), py: { xs: 1, md: 1.75 } }}>
      <Box sx={{ maxWidth: 1440, mx: 'auto', px: { xs: 1.5, md: 2.5 }, pb: 4 }}>
        <Box sx={heroSectionStyle(theme)}>
          <Stack direction="row" spacing={2} alignItems="center" justifyContent="space-between" useFlexGap flexWrap="wrap">
            <Stack direction="row" spacing={2} alignItems="center">
              <AssessmentIcon sx={{ color: '#fff', fontSize: 36 }} />
              <Box>
                <Typography variant="h4" fontWeight={700} sx={{ color: '#fff' }}>College Placement Analytics</Typography>
                <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.9)' }}>
                  Alumni-style analytics view adapted for parent insights.
                </Typography>
                <Stack direction="row" spacing={1} sx={{ mt: 1.4 }} useFlexGap flexWrap="wrap">
                  <Chip size="small" label={`Students: ${overallStats.totalStudents || 0}`} sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: '#fff' }} />
                  <Chip size="small" label={`Placed: ${overallStats.placedStudents || 0}`} sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: '#fff' }} />
                  <Chip size="small" label={`Placement Rate: ${overallStats.placementRate || 0}%`} sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: '#fff' }} />
                  <Chip size="small" label={`Avg Package: ${overallStats.averagePackage || 0} LPA`} sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: '#fff' }} />
                  <Chip size="small" label={`Highest: ${overallStats.highestPackage || 0} LPA`} sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: '#fff' }} />
                </Stack>
              </Box>
            </Stack>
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

        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(12, minmax(0, 1fr))', gap: { xs: 1.5, md: 2 } }}>
          <Box sx={{ gridColumn: { xs: 'span 12', xl: 'span 7' } }}>
            <Card sx={panelSx}>
              <CardContent>
                <Typography variant="h6" fontWeight={700} sx={{ mb: 1.2 }}>Department Placement Trends</Typography>
                <Box sx={{ width: '100%', height: 340 }}>
                  <ResponsiveContainer>
                    <BarChart data={departmentChartData} margin={{ top: 10, right: 8, left: -8, bottom: 8 }}>
                      <CartesianGrid stroke={gridColor} strokeDasharray="3 3" />
                      <XAxis dataKey="name" tick={{ fill: axisColor, fontSize: 12 }} />
                      <YAxis tick={{ fill: axisColor, fontSize: 12 }} />
                      <Tooltip contentStyle={tooltipStyle} cursor={false} />
                      <Legend wrapperStyle={{ color: axisColor }} />
                      <Bar dataKey="placementRate" name="Placement Rate %" fill="#60a5fa" radius={[4, 4, 0, 0]} activeBar={false} />
                      <Bar dataKey="avgPackage" name="Avg Package LPA" fill="#34d399" radius={[4, 4, 0, 0]} activeBar={false} />
                    </BarChart>
                  </ResponsiveContainer>
                </Box>
              </CardContent>
            </Card>
          </Box>

          <Box sx={{ gridColumn: { xs: 'span 12', xl: 'span 5' } }}>
            <Card sx={panelSx}>
              <CardContent>
                <Typography variant="h6" fontWeight={700} sx={{ mb: 1.2 }}>Package Distribution</Typography>
                <Box sx={{ width: '100%', height: 320, mb: 1.1 }}>
                  <ResponsiveContainer>
                    <PieChart>
                      <Pie data={packageDistributionData} dataKey="value" nameKey="name" outerRadius={88} label>
                        {packageDistributionData.map((entry, index) => (
                          <Cell key={`${entry.name}-${index}`} fill={pieColors[index % pieColors.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={tooltipStyle} cursor={false} />
                      <Legend wrapperStyle={{ color: axisColor }} />
                    </PieChart>
                  </ResponsiveContainer>
                </Box>
                <Typography variant="body2" color="text.secondary">Unplaced students: <strong>{overallStats.unplacedStudents || 0}</strong></Typography>
              </CardContent>
            </Card>
          </Box>

          <Box sx={{ gridColumn: { xs: 'span 12', xl: 'span 6' } }}>
            <Card sx={panelSx}>
              <CardContent>
                <Typography variant="h6" fontWeight={700} sx={{ mb: 1.2 }}>Top Recruiters (Chart)</Typography>
                <Box sx={{ width: '100%', height: 320 }}>
                  <ResponsiveContainer>
                    <BarChart data={recruiterChartData} margin={{ top: 10, right: 8, left: -8, bottom: 8 }}>
                      <CartesianGrid stroke={gridColor} strokeDasharray="3 3" />
                      <XAxis dataKey="name" tick={{ fill: axisColor, fontSize: 12 }} />
                      <YAxis tick={{ fill: axisColor, fontSize: 12 }} />
                      <Tooltip contentStyle={tooltipStyle} cursor={false} />
                      <Legend wrapperStyle={{ color: axisColor }} />
                      <Bar dataKey="placements" name="Placements" fill="#a78bfa" radius={[4, 4, 0, 0]} activeBar={false} />
                    </BarChart>
                  </ResponsiveContainer>
                </Box>
              </CardContent>
            </Card>
          </Box>

          <Box sx={{ gridColumn: { xs: 'span 12', xl: 'span 6' } }}>
            <Card sx={panelSx}>
              <CardContent>
                <Typography variant="h6" fontWeight={700} sx={{ mb: 1.2 }}>Top Recruiters</Typography>
                <Stack spacing={1.1}>
                  {topRecruiters.slice(0, 8).map((recruiter, idx) => (
                    <Box key={`${recruiter.company}-${idx}`} sx={{ p: 1.2, border: '1px solid', borderColor: 'divider', borderRadius: 1.2, display: 'flex', justifyContent: 'space-between', gap: 1 }}>
                      <Typography fontWeight={700}>{idx + 1}. {recruiter.company}</Typography>
                      <Chip size="small" label={`${recruiter.placementsCount || 0} Placements`} />
                    </Box>
                  ))}
                  {topRecruiters.length === 0 && (
                    <Typography variant="body2" color="text.secondary">No recruiter data available.</Typography>
                  )}
                </Stack>
              </CardContent>
            </Card>
          </Box>

          <Box sx={{ gridColumn: 'span 12' }}>
            <Card sx={panelSx}>
              <CardContent>
                <Typography variant="h6" fontWeight={700} sx={{ mb: 1.2 }}>Department Leaderboard</Typography>
                <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2 }}>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell><strong>Department</strong></TableCell>
                        <TableCell align="right"><strong>Placement %</strong></TableCell>
                        <TableCell align="right"><strong>Avg Package</strong></TableCell>
                        <TableCell align="right"><strong>Highest</strong></TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {departmentAnalytics.slice(0, 10).map((dept) => (
                        <TableRow key={dept.department} hover>
                          <TableCell>{dept.department}</TableCell>
                          <TableCell align="right">{dept.placementRate}%</TableCell>
                          <TableCell align="right">{dept.averagePackage} LPA</TableCell>
                          <TableCell align="right">{dept.highestPackage} LPA</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </CardContent>
            </Card>
          </Box>
        </Box>
      </Box>
    </Box>
  );
};

export default CollegeAnalytics;
