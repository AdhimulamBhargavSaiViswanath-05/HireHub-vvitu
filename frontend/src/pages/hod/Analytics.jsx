import { useEffect, useMemo, useState } from 'react';
import {
  Box,
  Button,
  Grid,
  Card,
  CardContent,
  Typography,
  Chip,
  CircularProgress,
  Alert,
  useTheme,
  Stack,
} from '@mui/material';
import AssessmentIcon from '@mui/icons-material/Assessment';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import SchoolIcon from '@mui/icons-material/School';
import BusinessIcon from '@mui/icons-material/Business';
import TimelineIcon from '@mui/icons-material/Timeline';
import DownloadIcon from '@mui/icons-material/Download';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import toast from 'react-hot-toast';
import { getDepartmentStudents, getHODAnalytics } from '../../services/hodService';
import { downloadHodOfficialWorkbook } from '../../services/officialWorkbookExports';
import {
  pageBackgroundStyle,
  heroSectionStyle,
  elevatedSurfaceStyle,
  interactiveLiftStyle,
} from '../../theme/designSystem';

const STATUS_COLORS = {
  placed: '#16a34a',
  selected: '#16a34a',
  shortlisted: '#f59e0b',
  interview: '#3b82f6',
  active: '#8b5cf6',
  unplaced: '#ef4444',
  other: '#64748b',
};

const PACKAGE_COLORS = ['#1d4ed8', '#0ea5e9', '#10b981', '#f59e0b'];

const normalizeStatus = (value) =>
  String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[-\s]+/g, '_');

const formatNumber = (value) => Number(value || 0).toFixed(1);

export default function Analytics() {
  const theme = useTheme();
  const [loading, setLoading] = useState(true);
  const [analytics, setAnalytics] = useState(null);
  const [students, setStudents] = useState([]);
  const [error, setError] = useState(null);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const fetchAnalytics = async () => {
      setLoading(true);
      try {
        const [analyticsResponse, studentsResponse] = await Promise.all([
          getHODAnalytics(),
          getDepartmentStudents(),
        ]);

        setAnalytics(analyticsResponse);
        setStudents(Array.isArray(studentsResponse?.students) ? studentsResponse.students : []);
        setError(null);
      } catch (err) {
        console.error('Failed to fetch analytics:', err);
        setError(err.message || 'Failed to load analytics');
        toast.error('Failed to load analytics');
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, []);

  const myDepartment = analytics?.myDepartment || {};
  const allDepartmentsComparison = Array.isArray(analytics?.allDepartmentsComparison)
    ? analytics.allDepartmentsComparison
    : [];

  const packageData = useMemo(() => {
    const distribution = myDepartment.packageDistribution || {};
    return [
      { range: '0-5', value: distribution['0-5'] || 0 },
      { range: '5-10', value: distribution['5-10'] || 0 },
      { range: '10-15', value: distribution['10-15'] || 0 },
      { range: '15+', value: distribution['15+'] || 0 },
    ];
  }, [myDepartment]);

  const statusData = useMemo(() => {
    const counts = {
      placed: 0,
      shortlisted: 0,
      interview: 0,
      active: 0,
      unplaced: 0,
      other: 0,
    };

    students.forEach((student) => {
      const status = normalizeStatus(student?.placementStatus);
      if (status === 'placed' || status === 'selected') counts.placed += 1;
      else if (status === 'shortlisted') counts.shortlisted += 1;
      else if (status === 'interview' || status === 'interview_scheduled') counts.interview += 1;
      else if (status === 'active') counts.active += 1;
      else if (status === 'unplaced') counts.unplaced += 1;
      else counts.other += 1;
    });

    return [
      { name: 'Placed', value: counts.placed, color: STATUS_COLORS.placed },
      { name: 'Shortlisted', value: counts.shortlisted, color: STATUS_COLORS.shortlisted },
      { name: 'Interview', value: counts.interview, color: STATUS_COLORS.interview },
      { name: 'Active', value: counts.active, color: STATUS_COLORS.active },
      { name: 'Unplaced', value: counts.unplaced, color: STATUS_COLORS.unplaced },
      { name: 'Other', value: counts.other, color: STATUS_COLORS.other },
    ].filter((item) => item.value > 0);
  }, [students]);

  const recruiterData = useMemo(() => {
    return (myDepartment.topRecruiters || []).slice(0, 6).map((item) => ({
      company: item.company,
      studentsApplied: item.studentsApplied || 0,
    }));
  }, [myDepartment]);

  const benchmarkData = useMemo(() => {
    return [...allDepartmentsComparison]
      .sort((a, b) => (b.placementPercentage || 0) - (a.placementPercentage || 0))
      .slice(0, 8);
  }, [allDepartmentsComparison]);

  const handleExportWorkbook = async () => {
    try {
      setIsExporting(true);
      const result = await downloadHodOfficialWorkbook();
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
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
          <CircularProgress size={60} />
        </Box>
      </Box>
    );
  }

  return (
    <Box sx={pageBackgroundStyle(theme)}>
      <Box sx={{ maxWidth: 'lg', mx: 'auto', px: { xs: 2, md: 3 }, pb: 5 }}>
        {error && (
          <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>
            {error}
          </Alert>
        )}

        <Box sx={{ ...heroSectionStyle(theme), px: { xs: 2, md: 4 }, position: 'relative' }}>
          <Box sx={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', gap: 3, flexWrap: 'wrap' }}>
            <Box
              sx={{
                width: 80,
                height: 80,
                borderRadius: '50%',
                background: theme.palette.mode === 'dark'
                  ? 'rgba(96, 165, 250, 0.2)'
                  : 'rgba(255, 255, 255, 0.25)',
                backdropFilter: 'blur(10px)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: theme.palette.mode === 'dark'
                  ? '2px solid rgba(96, 165, 250, 0.3)'
                  : '2px solid rgba(255, 255, 255, 0.3)',
              }}
            >
              <AssessmentIcon sx={{ fontSize: 40, color: '#fff' }} />
            </Box>
            <Box sx={{ flex: 1 }}>
              <Typography variant="h4" sx={{ fontWeight: 700, color: '#fff', mb: 0.5 }}>
                Department Analytics
              </Typography>
              <Typography variant="body1" sx={{ color: 'rgba(255, 255, 255, 0.9)' }}>
                Placement insights, recruiter activity, and department benchmarks • {currentTime.toLocaleDateString('en-IN', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })}
              </Typography>
              <Box sx={{ mt: 1.5, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                <Chip label={`Students: ${myDepartment.totalStudents || 0}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
                <Chip label={`Placed: ${myDepartment.placedStudents || 0}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
                <Chip label={`Placement: ${formatNumber(myDepartment.placementPercentage)}%`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
                <Chip label={`Avg Package: ${formatNumber(myDepartment.averagePackage)} LPA`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
                <Chip label={`Highest: ${formatNumber(myDepartment.highestPackage)} LPA`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
                <Chip label={`Lowest: ${formatNumber(myDepartment.lowestPackage)} LPA`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
                <Chip label={`Recruiters: ${(myDepartment.topRecruiters || []).length}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
                <Chip label={`Peers Tracked: ${benchmarkData.length}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
              </Box>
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
          </Box>
        </Box>

        <Grid container spacing={3}>
          <Grid size={{ xs: 12, lg: 6 }}>
            <Card
              elevation={0}
              sx={{
                ...elevatedSurfaceStyle(theme),
                ...interactiveLiftStyle(theme),
                borderRadius: 3,
                height: '100%',
              }}
            >
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                  <Box>
                    <Typography variant="h6" sx={{ fontWeight: 700 }}>Package Distribution</Typography>
                    <Typography variant="body2" color="text.secondary">Selected offer spread within your department.</Typography>
                  </Box>
                  <TimelineIcon color="primary" />
                </Box>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={packageData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="range" />
                    <YAxis allowDecimals={false} />
                    <Tooltip cursor={false} />
                    <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                      {packageData.map((entry, index) => (
                        <Cell key={`pkg-${entry.range}`} fill={PACKAGE_COLORS[index % PACKAGE_COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </Grid>

          <Grid size={{ xs: 12, lg: 6 }}>
            <Card
              elevation={0}
              sx={{
                ...elevatedSurfaceStyle(theme),
                ...interactiveLiftStyle(theme),
                borderRadius: 3,
                height: '100%',
              }}
            >
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                  <Box>
                    <Typography variant="h6" sx={{ fontWeight: 700 }}>Student Status Mix</Typography>
                    <Typography variant="body2" color="text.secondary">Placement progress across department students.</Typography>
                  </Box>
                  <TrendingUpIcon color="primary" />
                </Box>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Tooltip />
                    <Legend />
                    <Pie
                      data={statusData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={65}
                      outerRadius={105}
                      paddingAngle={3}
                    >
                      {statusData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </Grid>

          <Grid size={{ xs: 12, lg: 6 }}>
            <Card
              elevation={0}
              sx={{
                ...elevatedSurfaceStyle(theme),
                ...interactiveLiftStyle(theme),
                borderRadius: 3,
                height: '100%',
              }}
            >
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                  <Box>
                    <Typography variant="h6" sx={{ fontWeight: 700 }}>Top Recruiters</Typography>
                    <Typography variant="body2" color="text.secondary">Companies drawing the most department applications.</Typography>
                  </Box>
                  <BusinessIcon color="primary" />
                </Box>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={recruiterData} layout="vertical" margin={{ left: 16 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" allowDecimals={false} />
                    <YAxis type="category" dataKey="company" width={140} />
                    <Tooltip cursor={false} />
                    <Bar dataKey="studentsApplied" radius={[0, 8, 8, 0]} fill="#2563eb" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </Grid>

          <Grid size={{ xs: 12, lg: 6 }}>
            <Card
              elevation={0}
              sx={{
                ...elevatedSurfaceStyle(theme),
                ...interactiveLiftStyle(theme),
                borderRadius: 3,
                height: '100%',
              }}
            >
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                  <Box>
                    <Typography variant="h6" sx={{ fontWeight: 700 }}>Department Benchmark</Typography>
                    <Typography variant="body2" color="text.secondary">Placement percentage across departments, ranked top to bottom.</Typography>
                  </Box>
                  <AssessmentIcon color="primary" />
                </Box>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={benchmarkData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="department" />
                    <YAxis />
                    <Tooltip cursor={false} />
                    <Legend />
                    <Bar dataKey="placementPercentage" name="Placement %" radius={[8, 8, 0, 0]}>
                      {benchmarkData.map((entry) => (
                        <Cell
                          key={entry.department}
                          fill={entry.department === myDepartment.name ? '#0f766e' : '#94a3b8'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Box>
    </Box>
  );
}