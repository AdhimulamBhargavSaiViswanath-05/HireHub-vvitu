import { Box, Typography, Paper, Grid, Card, CardContent, Alert, LinearProgress, Chip, CircularProgress, useTheme } from '@mui/material';
import TrendingUp from '@mui/icons-material/TrendingUp';
import Business from '@mui/icons-material/Business';
import School from '@mui/icons-material/School';
import EmojiEvents from '@mui/icons-material/EmojiEvents';
import Assessment from '@mui/icons-material/Assessment';
import Psychology from '@mui/icons-material/Psychology';
import TrendingDown from '@mui/icons-material/TrendingDown';
import ShowChart from '@mui/icons-material/ShowChart';
import Schedule from '@mui/icons-material/Schedule';
import HourglassEmpty from '@mui/icons-material/HourglassEmpty';
import BarChartIcon from '@mui/icons-material/BarChart';
import AttachMoney from '@mui/icons-material/AttachMoney';
import { useQuery } from '@tanstack/react-query';
import analyticsService from '../../../services/analyticsService';
import { 
  BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, 
  ResponsiveContainer, LineChart, Line, RadarChart, PolarGrid, PolarAngleAxis, 
  PolarRadiusAxis, Radar, AreaChart, Area 
} from 'recharts';
import Loading from '../../../components/common/Loading';
import EmptyState from '../../../components/common/EmptyState';
import {
  pageBackgroundStyle,
  heroSectionStyle,
  elevatedSurfaceStyle
} from '../../../theme/designSystem';

// Custom Tooltip for charts
const CustomTooltip = ({ active, payload, label, theme }) => {
  if (active && payload && payload.length) {
    return (
      <Paper sx={{ p: 1.5, bgcolor: theme.palette.mode === 'dark' ? 'rgba(26, 31, 46, 0.95)' : 'rgba(255, 255, 255, 0.95)', border: 1, borderColor: 'divider' }}>
        <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.5 }}>{label}</Typography>
        {payload.map((entry, index) => (
          <Typography key={index} variant="caption" sx={{ display: 'block', color: entry.color }}>
            {entry.name}: {entry.value}
          </Typography>
        ))}
      </Paper>
    );
  }
  return null;
};

const MyPerformanceContent = ({ data }) => {
  const theme = useTheme();
  
  if (!data || !data.userStats || !data.branchStats) {
    return <EmptyState title="No performance data available" />;
  }

  const { userStats, branchStats, branch, insights } = data;

  const comparisonData = [
    { name: 'You', applications: userStats.totalApplications || 0, shortlisted: userStats.shortlisted || 0, selected: userStats.selected || 0 },
    { name: `${branch || 'Branch'} Avg`, applications: branchStats.avgApplications || 0, shortlisted: branchStats.avgShortlisted || 0, selected: branchStats.avgSelected || 0 }
  ];

  return (
    <Box>
      {insights && insights.length > 0 && (
        <Box sx={{ mb: 3 }}>
          {insights.map((insight, idx) => (
            <Alert 
              key={idx} 
              severity="info" 
              sx={{ 
                mb: 1.5,
                bgcolor: theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.1)' : undefined,
                borderLeft: theme.palette.mode === 'dark' ? '4px solid #60A5FA' : undefined
              }}
            >
              <Typography variant="body2">{insight}</Typography>
            </Alert>
          ))}
        </Box>
      )}

      <Paper 
        sx={{ 
          p: 3, 
          bgcolor: theme.palette.mode === 'dark' ? 'rgba(26, 31, 46, 0.6)' : 'background.paper',
          border: theme.palette.mode === 'dark' ? '1px solid rgba(96, 165, 250, 0.1)' : '1px solid',
          borderColor: 'divider',
          boxShadow: theme.palette.mode === 'dark' 
            ? '0 4px 20px rgba(0, 0, 0, 0.3)'
            : '0 2px 8px rgba(0, 0, 0, 0.08)'
        }}
      >
        <Typography variant="h6" sx={{ mb: 3, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1 }}>
          <ShowChart sx={{ color: 'primary.main' }} />
          Performance Comparison
        </Typography>
        <ResponsiveContainer width="100%" height={320}>
          <AreaChart data={comparisonData}>
            <defs>
              <linearGradient id="colorApplications" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={theme.palette.mode === 'dark' ? '#60A5FA' : '#667eea'} stopOpacity={0.3}/>
                <stop offset="95%" stopColor={theme.palette.mode === 'dark' ? '#60A5FA' : '#667eea'} stopOpacity={0}/>
              </linearGradient>
              <linearGradient id="colorShortlisted" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={theme.palette.mode === 'dark' ? '#34D399' : '#f093fb'} stopOpacity={0.3}/>
                <stop offset="95%" stopColor={theme.palette.mode === 'dark' ? '#34D399' : '#f093fb'} stopOpacity={0}/>
              </linearGradient>
              <linearGradient id="colorSelected" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={theme.palette.mode === 'dark' ? '#10B981' : '#4facfe'} stopOpacity={0.3}/>
                <stop offset="95%" stopColor={theme.palette.mode === 'dark' ? '#10B981' : '#4facfe'} stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.1)'} />
            <XAxis 
              dataKey="name" 
              stroke={theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.5)' : 'rgba(0, 0, 0, 0.6)'}
              style={{ fontSize: '13px', fontWeight: 500 }}
            />
            <YAxis 
              stroke={theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.5)' : 'rgba(0, 0, 0, 0.6)'}
              style={{ fontSize: '12px' }}
            />
            <Tooltip content={<CustomTooltip theme={theme} />} />
            <Legend wrapperStyle={{ paddingTop: '20px' }} />
            <Area 
              type="monotone" 
              dataKey="applications" 
              stroke={theme.palette.mode === 'dark' ? '#60A5FA' : '#667eea'}
              strokeWidth={3}
              fillOpacity={1}
              fill="url(#colorApplications)" 
              name="Applications" 
            />
            <Area 
              type="monotone" 
              dataKey="shortlisted" 
              stroke={theme.palette.mode === 'dark' ? '#34D399' : '#f093fb'}
              strokeWidth={3}
              fillOpacity={1}
              fill="url(#colorShortlisted)" 
              name="Shortlisted" 
            />
            <Area 
              type="monotone" 
              dataKey="selected" 
              stroke={theme.palette.mode === 'dark' ? '#10B981' : '#4facfe'}
              strokeWidth={3}
              fillOpacity={1}
              fill="url(#colorSelected)" 
              name="Selected" 
            />
          </AreaChart>
        </ResponsiveContainer>
      </Paper>
    </Box>
  );
};

const BranchInsightsContent = ({ data }) => {
  const theme = useTheme();
  
  if (!data || !data.branches || data.branches.length === 0) {
    return <EmptyState title="No branch data available" />;
  }

  const branches = data.branches;

  const branchColors = [
    { main: theme.palette.mode === 'dark' ? '#60A5FA' : '#667eea', light: 'rgba(96, 165, 250, 0.1)' },
    { main: theme.palette.mode === 'dark' ? '#34D399' : '#4facfe', light: 'rgba(52, 211, 153, 0.1)' },
    { main: theme.palette.mode === 'dark' ? '#F59E0B' : '#f093fb', light: 'rgba(245, 158, 11, 0.1)' },
    { main: theme.palette.mode === 'dark' ? '#A78BFA' : '#fa709a', light: 'rgba(167, 139, 250, 0.1)' }
  ];

  return (
    <Box>
      <Grid container spacing={2.5}>
        {branches.slice(0, 4).map((branch, idx) => {
          const color = branchColors[idx % branchColors.length];
          const placementRate = branch.placementRate || 0;
          
          return (
            <Grid size={{ xs: 12, sm: 6 }} key={idx}>
              <Card 
                sx={{ 
                  height: '100%',
                  border: theme.palette.mode === 'dark' ? '1px solid rgba(96, 165, 250, 0.1)' : '1px solid',
                  borderColor: 'divider',
                  bgcolor: theme.palette.mode === 'dark' ? 'rgba(26, 31, 46, 0.4)' : 'background.paper',
                  boxShadow: theme.palette.mode === 'dark'
                    ? '0 4px 16px rgba(0, 0, 0, 0.3)'
                    : '0 2px 8px rgba(0, 0, 0, 0.08)',
                  transition: 'all 0.3s ease',
                  '&:hover': {
                    transform: 'translateY(-4px)',
                    boxShadow: theme.palette.mode === 'dark'
                      ? '0 8px 24px rgba(0, 0, 0, 0.4)'
                      : '0 4px 16px rgba(0, 0, 0, 0.12)'
                  }
                }}
              >
                <CardContent>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                    <Typography 
                      variant="h6" 
                      sx={{ 
                        fontWeight: 700,
                        color: color.main,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 1
                      }}
                    >
                      <School sx={{ fontSize: 24 }} />
                      {branch.branch}
                    </Typography>
                    <Chip 
                      label={`${placementRate}%`}
                      size="small"
                      sx={{
                        bgcolor: placementRate > 70 ? 'rgba(52, 211, 153, 0.15)' : placementRate > 50 ? 'rgba(245, 158, 11, 0.15)' : 'rgba(248, 113, 113, 0.15)',
                        color: placementRate > 70 ? theme.palette.mode === 'dark' ? '#34D399' : '#059669' : placementRate > 50 ? theme.palette.mode === 'dark' ? '#F59E0B' : '#D97706' : theme.palette.mode === 'dark' ? '#F87171' : '#DC2626',
                        fontWeight: 700
                      }}
                    />
                  </Box>

                  <Grid container spacing={1.5} sx={{ mb: 2 }}>
                    <Grid size={{ xs: 6 }}>
                      <Box sx={{ p: 1.5, bgcolor: color.light, borderRadius: 1.5 }}>
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                          Students
                        </Typography>
                        <Typography variant="h6" sx={{ fontWeight: 700, color: color.main }}>
                          {branch.totalStudents}
                        </Typography>
                      </Box>
                    </Grid>
                    <Grid size={{ xs: 6 }}>
                      <Box sx={{ p: 1.5, bgcolor: color.light, borderRadius: 1.5 }}>
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                          Applications
                        </Typography>
                        <Typography variant="h6" sx={{ fontWeight: 700, color: color.main }}>
                          {branch.totalApplications}
                        </Typography>
                      </Box>
                    </Grid>
                    <Grid size={{ xs: 12 }}>
                      <Box sx={{ p: 1.5, bgcolor: color.light, borderRadius: 1.5 }}>
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                          Avg Package
                        </Typography>
                        <Typography variant="h6" sx={{ fontWeight: 700, color: color.main }}>
                          ₹{branch.avgPackage} LPA
                        </Typography>
                      </Box>
                    </Grid>
                  </Grid>

                  <Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                        Placement Progress
                      </Typography>
                      <Typography variant="caption" sx={{ fontWeight: 700, color: color.main }}>
                        {placementRate}%
                      </Typography>
                    </Box>
                    <LinearProgress 
                      variant="determinate" 
                      value={placementRate}
                      sx={{ 
                        height: 8, 
                        borderRadius: 1,
                        bgcolor: theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.08)',
                        '& .MuiLinearProgress-bar': {
                          borderRadius: 1,
                          background: placementRate > 70 
                            ? 'linear-gradient(90deg, #34D399 0%, #10B981 100%)'
                            : placementRate > 50
                            ? 'linear-gradient(90deg, #F59E0B 0%, #D97706 100%)'
                            : 'linear-gradient(90deg, #F87171 0%, #EF4444 100%)'
                        }
                      }} 
                    />
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          );
        })}
      </Grid>
    </Box>
  );
};

const CompanyInsightsContent = ({ data }) => {
  const theme = useTheme();
  
  if (!data || !data.companies || data.companies.length === 0) {
    return <EmptyState title="No company data available" />;
  }

  const companies = data.companies;

  return (
    <Box>
      <Paper 
        sx={{ 
          p: 3, 
          mb: 3,
          bgcolor: theme.palette.mode === 'dark' ? 'rgba(26, 31, 46, 0.4)' : 'background.paper',
          border: theme.palette.mode === 'dark' ? '1px solid rgba(96, 165, 250, 0.1)' : '1px solid',
          borderColor: 'divider',
          boxShadow: theme.palette.mode === 'dark'
            ? '0 4px 16px rgba(0, 0, 0, 0.3)'
            : '0 2px 8px rgba(0, 0, 0, 0.08)'
        }}
      >
        <Typography variant="h6" sx={{ mb: 3, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1 }}>
          <Business sx={{ color: 'primary.main' }} />
          Top Companies by Success Rate
        </Typography>
        <ResponsiveContainer width="100%" height={350}>
          <BarChart data={companies.slice(0, 8)} layout="vertical">
            <defs>
              <linearGradient id="companyGradient" x1="0" y1="0" x2="1" y2="0">
                <stop offset="5%" stopColor={theme.palette.mode === 'dark' ? '#60A5FA' : '#667eea'} stopOpacity={0.8}/>
                <stop offset="95%" stopColor={theme.palette.mode === 'dark' ? '#34D399' : '#4facfe'} stopOpacity={0.8}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.1)'} />
            <XAxis 
              type="number" 
              domain={[0, 100]}
              stroke={theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.5)' : 'rgba(0, 0, 0, 0.6)'}
              style={{ fontSize: '12px' }}
            />
            <YAxis 
              dataKey="company" 
              type="category" 
              width={120}
              stroke={theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.5)' : 'rgba(0, 0, 0, 0.6)'}
              style={{ fontSize: '12px', fontWeight: 500 }}
            />
            <Tooltip content={<CustomTooltip theme={theme} />} />
            <Bar 
              dataKey="successRate" 
              fill="url(#companyGradient)"
              radius={[0, 8, 8, 0]}
              name="Success Rate (%)"
            />
          </BarChart>
        </ResponsiveContainer>
      </Paper>

      <Grid container spacing={2.5}>
        {companies.slice(0, 6).map((company, idx) => {
          const successRate = company.successRate || 0;
          const colorScheme = 
            successRate > 25 ? { main: '#34D399', bg: 'rgba(52, 211, 153, 0.1)' } :
            successRate > 15 ? { main: '#60A5FA', bg: 'rgba(96, 165, 250, 0.1)' } :
            successRate > 8 ? { main: '#F59E0B', bg: 'rgba(245, 158, 11, 0.1)' } :
            { main: '#F87171', bg: 'rgba(248, 113, 113, 0.1)' };

          return (
            <Grid size={{ xs: 12, sm: 6, md: 4 }} key={idx}>
              <Card 
                sx={{ 
                  height: '100%',
                  border: theme.palette.mode === 'dark' ? '1px solid rgba(96, 165, 250, 0.1)' : '1px solid',
                  borderColor: 'divider',
                  bgcolor: theme.palette.mode === 'dark' ? 'rgba(26, 31, 46, 0.4)' : 'background.paper',
                  boxShadow: theme.palette.mode === 'dark'
                    ? '0 4px 16px rgba(0, 0, 0, 0.3)'
                    : '0 2px 8px rgba(0, 0, 0, 0.08)',
                  transition: 'all 0.3s ease',
                  '&:hover': {
                    transform: 'translateY(-4px)',
                    boxShadow: theme.palette.mode === 'dark'
                      ? '0 8px 24px rgba(0, 0, 0, 0.4)'
                      : '0 4px 16px rgba(0, 0, 0, 0.12)',
                    borderColor: colorScheme.main
                  }
                }}
              >
                <CardContent>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                    <Typography 
                      variant="h6" 
                      sx={{ 
                        fontWeight: 700,
                        fontSize: '1rem',
                        color: colorScheme.main
                      }}
                    >
                      {company.company}
                    </Typography>
                    <Chip 
                      label={`${successRate}%`}
                      size="small"
                      sx={{
                        bgcolor: colorScheme.bg,
                        color: colorScheme.main,
                        fontWeight: 700
                      }}
                    />
                  </Box>

                  <Grid container spacing={1}>
                    <Grid size={{ xs: 6 }}>
                      <Box sx={{ p: 1, bgcolor: colorScheme.bg, borderRadius: 1 }}>
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                          Applications
                        </Typography>
                        <Typography variant="body1" sx={{ fontWeight: 700, color: colorScheme.main }}>
                          {company.totalApplications}
                        </Typography>
                      </Box>
                    </Grid>
                    <Grid size={{ xs: 6 }}>
                      <Box sx={{ p: 1, bgcolor: 'rgba(52, 211, 153, 0.1)', borderRadius: 1 }}>
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                          Selected
                        </Typography>
                        <Typography variant="body1" sx={{ fontWeight: 700, color: theme.palette.mode === 'dark' ? '#34D399' : '#059669' }}>
                          {company.selected}
                        </Typography>
                      </Box>
                    </Grid>
                    <Grid size={{ xs: 12 }}>
                      <Box sx={{ p: 1, bgcolor: 'rgba(96, 165, 250, 0.1)', borderRadius: 1 }}>
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                          Package
                        </Typography>
                        <Typography variant="body1" sx={{ fontWeight: 700, color: theme.palette.mode === 'dark' ? '#60A5FA' : '#2563EB' }}>
                          ₹{company.avgPackage || 0} LPA
                        </Typography>
                      </Box>
                    </Grid>
                  </Grid>
                </CardContent>
              </Card>
            </Grid>
          );
        })}
      </Grid>
    </Box>
  );
};

const SkillsContent = ({ data }) => {
  const theme = useTheme();
  
  if (!data || !data.skills || data.skills.length === 0) {
    return <EmptyState title="No skills data available" />;
  }

  const topSkills = data.skills.slice(0, 8).map(skill => ({
    skill: skill.skill.length > 15 ? skill.skill.substring(0, 12) + '...' : skill.skill,
    fullName: skill.skill,
    value: skill.percentageInSelected,
    count: skill.countInSelected
  }));

  return (
    <Box>
      {/* Main Radar Chart */}
      <Paper 
        sx={{ 
          p: 2.5, 
          mb: 2.5,
          bgcolor: theme.palette.mode === 'dark' ? 'rgba(26, 31, 46, 0.4)' : 'rgba(247, 250, 252, 0.6)',
          border: theme.palette.mode === 'dark' ? '1px solid rgba(96, 165, 250, 0.1)' : '1px solid',
          borderColor: 'divider',
          boxShadow: 'none'
        }}
      >
        <ResponsiveContainer width="100%" height={320}>
          <RadarChart data={topSkills}>
            <PolarGrid stroke={theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'} />
            <PolarAngleAxis 
              dataKey="skill" 
              stroke={theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.7)' : 'rgba(0, 0, 0, 0.7)'}
              style={{ fontSize: '12px', fontWeight: 600 }}
            />
            <PolarRadiusAxis 
              angle={90} 
              domain={[0, 100]}
              stroke={theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.3)' : 'rgba(0, 0, 0, 0.3)'}
              style={{ fontSize: '11px' }}
            />
            <Radar 
              name="Prevalence %" 
              dataKey="value" 
              stroke={theme.palette.mode === 'dark' ? '#60A5FA' : '#667eea'}
              fill={theme.palette.mode === 'dark' ? '#60A5FA' : '#667eea'}
              fillOpacity={0.4}
              strokeWidth={3}
            />
            <Tooltip content={<CustomTooltip theme={theme} />} />
            <Legend />
          </RadarChart>
        </ResponsiveContainer>
      </Paper>

      {/* Top 4 Skills Summary - Simple Cards */}
      <Grid container spacing={2}>
        {data.skills.slice(0, 4).map((skill, idx) => {
          const percentage = skill.percentageInSelected || 0;
          const colorScheme = 
            percentage > 70 ? { main: '#34D399', bg: 'rgba(52, 211, 153, 0.1)' } :
            percentage > 50 ? { main: '#60A5FA', bg: 'rgba(96, 165, 250, 0.1)' } :
            percentage > 30 ? { main: '#F59E0B', bg: 'rgba(245, 158, 11, 0.1)' } :
            { main: '#A78BFA', bg: 'rgba(167, 139, 250, 0.1)' };

          return (
            <Grid size={{ xs: 6, sm: 3 }} key={idx}>
              <Card 
                sx={{ 
                  height: '100%',
                  border: theme.palette.mode === 'dark' ? '1px solid rgba(96, 165, 250, 0.1)' : '1px solid',
                  borderColor: 'divider',
                  bgcolor: theme.palette.mode === 'dark' ? 'rgba(26, 31, 46, 0.4)' : 'background.paper',
                  boxShadow: 'none',
                  transition: 'all 0.2s ease',
                  '&:hover': {
                    transform: 'translateY(-2px)',
                    boxShadow: theme.palette.mode === 'dark'
                      ? '0 4px 12px rgba(0, 0, 0, 0.3)'
                      : '0 4px 12px rgba(0, 0, 0, 0.08)',
                    borderColor: colorScheme.main
                  }
                }}
              >
                <CardContent sx={{ p: 2 }}>
                  <Box sx={{ textAlign: 'center' }}>
                    <Typography 
                      variant="h6" 
                      sx={{ 
                        fontWeight: 700,
                        color: colorScheme.main,
                        mb: 1,
                        fontSize: '0.95rem'
                      }}
                    >
                      {skill.skill}
                    </Typography>
                    <Typography 
                      variant="h4" 
                      sx={{ 
                        fontWeight: 800,
                        color: colorScheme.main,
                        mb: 0.5
                      }}
                    >
                      {percentage}%
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {skill.countInSelected} / {data.totalSelectedStudents} placed
                    </Typography>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          );
        })}
      </Grid>
    </Box>
  );
};

const AnalyticsPage = () => {
  const theme = useTheme();

  const dashboardSectionSx = (themeValue) => ({
    ...elevatedSurfaceStyle(themeValue),
    p: 3
  });
  
  const { data: personalData, isLoading: personalLoading } = useQuery({
    queryKey: ['analytics-personal'],
    queryFn: analyticsService.getPersonalAnalytics
  });

  const { data: branchData, isLoading: branchLoading } = useQuery({
    queryKey: ['analytics-branch'],
    queryFn: analyticsService.getBranchAnalytics
  });

  const { data: companyData, isLoading: companyLoading } = useQuery({
    queryKey: ['analytics-company'],
    queryFn: analyticsService.getCompanyAnalytics
  });

  const { data: skillsData, isLoading: skillsLoading } = useQuery({
    queryKey: ['analytics-skills'],
    queryFn: analyticsService.getSkillsAnalytics
  });

  if (personalLoading && branchLoading && companyLoading && skillsLoading) {
    return <Loading fullScreen />;
  }

  const userStats = personalData?.userStats || {};
  const branchStats = personalData?.branchStats || {};
  const branchName = personalData?.branch || 'Branch';

  return (
    <Box sx={pageBackgroundStyle(theme)}>
      {/* Hero Header with Gradient */}
      <Box 
        sx={{ 
          ...heroSectionStyle(theme),
          '&::before': {
            content: '""',
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: theme.palette.mode === 'dark'
              ? 'radial-gradient(circle at 50% 50%, rgba(96, 165, 250, 0.1) 0%, transparent 50%)'
              : 'radial-gradient(circle at 50% 50%, rgba(255, 255, 255, 0.1) 0%, transparent 50%)',
            pointerEvents: 'none'
          }
        }}
      >
        <Box sx={{ maxWidth: 'lg', mx: 'auto', px: 3, position: 'relative', zIndex: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 3 }}>
            <Box 
              sx={{ 
                width: 80, 
                height: 80, 
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                bgcolor: theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.2)' : 'rgba(255, 255, 255, 0.2)',
                backdropFilter: 'blur(10px)',
                border: theme.palette.mode === 'dark' ? '2px solid rgba(96, 165, 250, 0.3)' : '2px solid rgba(255, 255, 255, 0.3)'
              }}
            >
              <Assessment sx={{ fontSize: 48, color: theme.palette.mode === 'dark' ? '#60A5FA' : '#fff' }} />
            </Box>
            <Box>
              <Typography 
                variant="h3" 
                sx={{ 
                  fontWeight: 800,
                  color: theme.palette.mode === 'dark' ? '#fff' : '#fff',
                  textShadow: theme.palette.mode === 'dark' ? '0 2px 10px rgba(0,0,0,0.3)' : '0 2px 10px rgba(0,0,0,0.2)',
                  mb: 1
                }}
              >
                Analytics Dashboard
              </Typography>
              <Typography 
                variant="h6" 
                sx={{ 
                  color: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.95)',
                  fontWeight: 400
                }}
              >
                Track your placement journey and compare with peers
              </Typography>
              <Box sx={{ mt: 1.5, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                <Chip label={`Applications: ${userStats.totalApplications || 0}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
                <Chip label={`Shortlisted: ${userStats.shortlisted || 0}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
                <Chip label={`Interview: ${userStats.interview || 0}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
                <Chip label={`Selected: ${userStats.selected || 0}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
                <Chip label={`${branchName} Avg Apps: ${branchStats.avgApplications || 0}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
              </Box>
            </Box>
          </Box>
        </Box>
      </Box>

      <Box sx={{ maxWidth: 'lg', mx: 'auto', px: 3, pb: 6 }}>
      {/* Dashboard Layout */}
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
        
        {/* Section 1: My Performance - Most Important */}
        <Paper 
          sx={dashboardSectionSx}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 3 }}>
            <Assessment color="primary" />
            <Typography variant="h5" sx={{ fontWeight: 700 }}>
              My Performance
            </Typography>
          </Box>
          {personalLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
              <CircularProgress />
            </Box>
          ) : (
            <MyPerformanceContent data={personalData} />
          )}
        </Paper>

        {/* Section 2: Company Insights - Students care most about which companies to target */}
        <Paper 
          sx={dashboardSectionSx}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 3 }}>
            <Business color="primary" />
            <Typography variant="h5" sx={{ fontWeight: 700 }}>
              Company Success Rates
            </Typography>
            <Chip 
              label="Know which companies to apply" 
              size="small" 
              sx={{ ml: 'auto', fontWeight: 600 }}
              color="primary"
              variant="outlined"
            />
          </Box>
          {companyLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
              <CircularProgress />
            </Box>
          ) : (
            <CompanyInsightsContent data={companyData} />
          )}
        </Paper>

        {/* Section 3: Two Column Layout - Branch Stats & Skills */}
        <Grid container spacing={3}>
          {/* Branch Stats - Keep it simple */}
          <Grid size={{ xs: 12, lg: 5 }}>
            <Paper 
              sx={(themeValue) => ({
                ...dashboardSectionSx(themeValue),
                height: '100%'
              })}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 3 }}>
                <School color="primary" />
                <Typography variant="h5" sx={{ fontWeight: 700 }}>
                  Branch Stats
                </Typography>
              </Box>
              {branchLoading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                  <CircularProgress />
                </Box>
              ) : (
                <BranchInsightsContent data={branchData} />
              )}
            </Paper>
          </Grid>
          
          {/* Skills Overview - Simplified */}
          <Grid size={{ xs: 12, lg: 7 }}>
            <Paper 
              sx={(themeValue) => ({
                ...dashboardSectionSx(themeValue),
                height: '100%'
              })}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 3 }}>
                <Psychology color="primary" />
                <Typography variant="h5" sx={{ fontWeight: 700 }}>
                  Top Skills in Demand
                </Typography>
                <Chip 
                  label="Build these skills" 
                  size="small" 
                  sx={{ ml: 'auto', fontWeight: 600 }}
                  color="secondary"
                  variant="outlined"
                />
              </Box>
              {skillsLoading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                  <CircularProgress />
                </Box>
              ) : (
                <SkillsContent data={skillsData} />
              )}
            </Paper>
          </Grid>
        </Grid>

      </Box>
      </Box>
    </Box>
  );
};

export default AnalyticsPage;
