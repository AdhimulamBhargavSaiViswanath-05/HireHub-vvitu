import React, { useState, useMemo } from 'react';
import { 
  Box, 
  Typography, 
  Paper, 
  Container,
  Stack,
  useTheme,
  Grid,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Button,
  Card,
  CardContent,
  Divider,
  IconButton,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  CircularProgress,
  Tooltip as MuiTooltip,
  LinearProgress
} from '@mui/material';
import AnalyticsIcon from '@mui/icons-material/Analytics';
import DescriptionIcon from '@mui/icons-material/Description';
import DownloadIcon from '@mui/icons-material/GetApp';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import FilterListIcon from '@mui/icons-material/FilterList';
import RefreshIcon from '@mui/icons-material/Refresh';
import TableIcon from '@mui/icons-material/TableChart';
import ExportIcon from '@mui/icons-material/GetApp';
import SuccessIcon from '@mui/icons-material/FileDownloadDone';
import PieChartIcon from '@mui/icons-material/PieChart';
import DashboardIcon from '@mui/icons-material/ViewQuilt';
import PdfIcon from '@mui/icons-material/PictureAsPdf';
import ExcelIcon from '@mui/icons-material/TableRows';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell as RechartsCell
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import { useQuery } from '@tanstack/react-query';
import api from '../services/api'; 
import toast from 'react-hot-toast';
import {
  pageContainerStyle,
  pageBackgroundStyle,
  elevatedSurfaceStyle,
  interactiveLiftStyle,
  heroSectionStyle,
  TYPOGRAPHY_SCALE
} from '../theme/designSystem';

const COLORS = ['#4F46E5', '#06B6D4', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'];

const Reports = () => {
  const theme = useTheme();
  const { user } = useAuth();

  const getRoleDisplayName = (role) => {
    switch (role) {
      case 'cdc_member': return 'CDC Member';
      case 'cdc_director': return 'CDC Director';
      case 'hod': return 'Head of Department';
      case 'counselor': return 'Counselor';
      case 'parent': return 'Parent';
      case 'alumni': return 'Alumni';
      case 'student': return 'Student';
      default: return 'User';
    }
  };
  
  // State for filters
  const [reportType, setReportType] = useState('');
  const [batch, setBatch] = useState('2024');
  const [branch, setBranch] = useState('');
  const [section, setSection] = useState('');
  const [timePeriod, setTimePeriod] = useState('Last 30 Days');
  const [format, setFormat] = useState('json');
  const [reportData, setReportData] = useState(null);
  const [reportKpis, setReportKpis] = useState([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [viewMode, setViewMode] = useState('table'); // 'table' or 'visual'

  // Fetch report metadata
  const { data: meta, isLoading: metaLoading, error } = useQuery({
    queryKey: ['reports-meta', user?.role],
    queryFn: async () => {
      const response = await api.get('/api/reports/meta');
      const userRole = user?.role || 'student';
      const metaData = response?.data || response;
      return {
        reports: metaData?.reports_all?.[userRole] || [],
        filters: metaData?.filters || {}
      };
    },
    enabled: !!user?.role,
    retry: 1
  });

  const selectedReport = meta?.reports?.find(r => r.id === reportType);

  const chartData = useMemo(() => {
    if (!reportData || reportData.length === 0) return [];
    
    // Auto-detect numeric fields for visualization
    const headers = Object.keys(reportData[0]);
    const labelKey = headers.find(h => h.toLowerCase().includes('name') || h.toLowerCase().includes('company') || h.toLowerCase().includes('branch') || h.toLowerCase().includes('title')) || headers[0];
    const valueKey = headers.find(h => typeof reportData[0][h] === 'number') || headers.find(h => h.toLowerCase().includes('count') || h.toLowerCase().includes('views') || h.toLowerCase().includes('likes')) || null;

    if (!valueKey) return [];

    return reportData.slice(0, 8).map(item => ({
      name: item[labelKey],
      value: item[valueKey]
    }));
  }, [reportData]);

  const handleGenerate = async (targetFormat = 'json') => {
    setIsGenerating(true);
    try {
      const queryParams = new URLSearchParams({
        report_id: reportType,
        batch,
        branch,
        section,
        time_period: timePeriod,
        format: targetFormat
      }).toString();

      if (targetFormat !== 'json') {
        // Trigger file download via browser for CSV/Excel
        const downloadUrl = `${import.meta.env.VITE_API_URL || 'http://localhost:8000'}/api/reports/generate?${queryParams}`;
        window.open(downloadUrl, '_blank');
        toast.success(`Exporting ${targetFormat.toUpperCase()}...`);
        return;
      }

      const response = await api.get(`/api/reports/generate?${queryParams}`);
      const data = response?.data || response;
      setReportData(data?.results || []);
      
      // Calculate dynamic KPIs from the data if not provided by backend
      const calculatedKpis = [
        { label: 'Total Records', value: data?.results?.length || 0 },
        { label: 'Last Updated', value: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }
      ];
      
      // Add a third role-specific KPI
      if (data?.results?.length > 0) {
        const firstRow = data.results[0];
        const numericKey = Object.keys(firstRow).find(k => k.toLowerCase().includes('rate') || k.toLowerCase().includes('cgpa'));
        if (numericKey) {
            calculatedKpis.push({ label: `Avg ${numericKey}`, value: 'Inferred' });
        }
      }

      setReportKpis(data?.kpis?.length > 0 ? data.kpis : calculatedKpis);
      toast.success('Data extracted successfully');
    } catch (err) {
      console.error("Report Generation Error:", err);
      toast.error('Failed to generate report');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = (type) => {
    handleGenerate(type);
  };

  return (
    <Box sx={pageBackgroundStyle(theme)}>
      <Container maxWidth="xl" sx={pageContainerStyle}>
        <Stack spacing={4}>
          
          {/* Enhanced Smart Header */}
          <Box sx={{
            ...heroSectionStyle(theme),
            position: 'relative',
            overflow: 'hidden',
            '&::after': {
              content: '""',
              position: 'absolute',
              top: -50,
              right: -50,
              width: 200,
              height: 200,
              borderRadius: '50%',
              background: 'rgba(255,255,255,0.1)',
            }
          }}>
            <Grid container spacing={2} alignItems="center">
              <Grid item xs={12} md={8}>
                <Stack direction="row" spacing={3} alignItems="center">
                  <Box sx={{
                    bgcolor: 'rgba(255, 255, 255, 0.2)',
                    p: 2,
                    borderRadius: 4,
                    display: 'flex',
                    backdropFilter: 'blur(12px)',
                    boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.37)',
                  }}>
                    <AnalyticsIcon sx={{ fontSize: 48, color: '#fff' }} />
                  </Box>
                  <Box>
                    <Typography variant="h3" sx={{ ...TYPOGRAPHY_SCALE.h3, fontWeight: 800, color: '#fff', letterSpacing: '-0.02em' }}>
                      {getRoleDisplayName(user?.role)} Analytics
                    </Typography>
                    <Typography variant="h6" sx={{ color: 'rgba(255, 255, 255, 0.85)', fontWeight: 400, mt: 0.5 }}>
                      Actionable insights for {selectedReport ? selectedReport.name : 'your academic domain'}
                    </Typography>
                  </Box>
                </Stack>
              </Grid>
              <Grid item xs={12} md={4} sx={{ textAlign: { md: 'right' } }}>
                <Chip 
                  label={`System Status: Operational`} 
                  sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: '#fff', fontWeight: 600, backdropFilter: 'blur(4px)' }} 
                  icon={<SuccessIcon style={{ color: '#fff' }} />}
                />
              </Grid>
            </Grid>
          </Box>

          <Grid container spacing={4}>
            {/* Professional Config Panel */}
            <Grid item xs={12} lg={4}>
              <Paper sx={{ 
                ...elevatedSurfaceStyle(theme), 
                p: 3, 
                height: '100%',
                border: '1px solid',
                borderColor: 'divider',
                background: 'linear-gradient(180deg, #fff 0%, #f9fafb 100%)'
              }}>
                <Stack spacing={3}>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                    <DashboardIcon sx={{ mr: 1.5, color: 'primary.main', fontSize: 28 }} />
                    <Typography variant="h6" sx={{ fontWeight: 800, color: 'text.primary' }}>Report Settings</Typography>
                  </Box>
                  
                  <Divider />

                  <Box>
                    <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', mb: 1, display: 'block', textTransform: 'uppercase' }}>
                      1. Intelligence Target
                    </Typography>
                    <FormControl fullWidth size="medium">
                      <InputLabel id="report-type-label">Select Dataset</InputLabel>
                      <Select
                        labelId="report-type-label"
                        value={reportType}
                        label="Select Dataset"
                        onChange={(e) => {
                          setReportType(e.target.value);
                          setBranch('');
                          setSection('');
                          setReportData(null);
                        }}
                        sx={{ borderRadius: 2, bgcolor: '#fff' }}
                      >
                        {meta?.reports && meta.reports.length > 0 ? (
                          meta.reports.map(report => (
                            <MenuItem key={report.id} value={report.id}>
                              <Stack direction="row" spacing={1} alignItems="center">
                                <DescriptionIcon fontSize="small" color="action" />
                                <Typography variant="body2">{report.name}</Typography>
                              </Stack>
                            </MenuItem>
                          ))
                        ) : (
                          <MenuItem disabled value="">No reports available for {user?.role}</MenuItem>
                        )}
                      </Select>
                    </FormControl>
                  </Box>

                  {selectedReport && (
                    <Stack spacing={2.5}>
                      <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', mb: 0.5, display: 'block', textTransform: 'uppercase' }}>
                        2. Tactical Filters
                      </Typography>
                      
                      {selectedReport?.requires?.includes('batch') && (
                        <FormControl fullWidth size="small">
                          <InputLabel>Select Batch</InputLabel>
                          <Select
                            value={batch}
                            label="Select Batch"
                            onChange={(e) => setBatch(e.target.value)}
                            sx={{ borderRadius: 2 }}
                          >
                            {meta?.filters?.batches?.map(b => (
                              <MenuItem key={b} value={b}>{b}</MenuItem>
                            ))}
                          </Select>
                        </FormControl>
                      )}

                      {(selectedReport?.requires?.includes('branch') || (user?.role?.includes('cdc') && selectedReport)) && (
                        <FormControl fullWidth size="small">
                          <InputLabel>Branch (Optional)</InputLabel>
                          <Select
                            value={branch}
                            label="Branch (Optional)"
                            onChange={(e) => setBranch(e.target.value)}
                            sx={{ borderRadius: 2 }}
                          >
                            <MenuItem value="">All Branches</MenuItem>
                            {meta?.filters?.branches?.map(br => (
                              <MenuItem key={br} value={br}>{br}</MenuItem>
                            ))}
                          </Select>
                        </FormControl>
                      )}

                      {selectedReport?.requires?.includes('section') && (
                        <FormControl fullWidth size="small">
                          <InputLabel>Section</InputLabel>
                          <Select
                            value={section}
                            label="Section"
                            onChange={(e) => setSection(e.target.value)}
                            sx={{ borderRadius: 2 }}
                          >
                            {meta?.filters?.sections?.map(s => (
                              <MenuItem key={s} value={s}>{s}</MenuItem>
                            ))}
                          </Select>
                        </FormControl>
                      )}

                      <FormControl fullWidth size="small">
                        <InputLabel>Time Period</InputLabel>
                        <Select
                          value={timePeriod}
                          label="Time Period"
                          onChange={(e) => setTimePeriod(e.target.value)}
                          sx={{ borderRadius: 2 }}
                        >
                          {meta?.filters?.time_periods?.map(tp => (
                            <MenuItem key={tp} value={tp}>{tp}</MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </Stack>
                  )}

                  <Box>
                    <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', mb: 1, display: 'block', textTransform: 'uppercase' }}>
                      3. Action
                    </Typography>
                    <Button 
                      variant="contained" 
                      fullWidth 
                      size="large"
                      startIcon={isGenerating ? <CircularProgress size={20} color="inherit" /> : <AnalyticsIcon />}
                      onClick={() => handleGenerate('json')}
                      disabled={!reportType || isGenerating}
                      sx={{ 
                        py: 1.5, 
                        fontWeight: 800, 
                        borderRadius: 3,
                        boxShadow: '0 4px 12px rgba(79, 70, 229, 0.4)',
                        textTransform: 'none',
                        '&:hover': {
                          transform: 'translateY(-2px)',
                          boxShadow: '0 6px 16px rgba(79, 70, 229, 0.5)',
                        }
                      }}
                    >
                      {isGenerating ? 'Analyzing...' : 'Generate Insights'}
                    </Button>
                  </Box>

                  {reportData && (
                    <Box>
                      <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', mb: 1, display: 'block', textTransform: 'uppercase' }}>
                        4. Distribution
                      </Typography>
                      <Stack direction="row" spacing={1}>
                        <Button
                          variant="outlined"
                          fullWidth
                          startIcon={<ExcelIcon />}
                          onClick={() => handleDownload('csv')}
                          sx={{ flex: 1, borderRadius: 2, textTransform: 'none', fontWeight: 700 }}
                          color="success"
                        >
                          Excel / CSV
                        </Button>
                        <Button
                          variant="outlined"
                          fullWidth
                          startIcon={<PdfIcon />}
                          onClick={() => handleDownload('pdf')}
                          sx={{ flex: 1, borderRadius: 2, textTransform: 'none', fontWeight: 700 }}
                          color="error"
                        >
                          PDF
                        </Button>
                      </Stack>
                    </Box>
                  )}
                </Stack>
              </Paper>
            </Grid>

            {/* Information & Result Section */}
            <Grid item xs={12} lg={8}>
              <Paper sx={{ 
                ...elevatedSurfaceStyle(theme), 
                p: { xs: 2, md: 4 }, 
                height: '100%', 
                minHeight: '600px', 
                display: 'flex', 
                flexDirection: 'column',
                borderRadius: 4,
                border: '1px solid',
                borderColor: 'divider'
              }}>
                {!reportType ? (
                  <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flexGrow: 1, opacity: 0.8 }}>
                    <Box sx={{ p: 4, bgcolor: 'primary.softBg', borderRadius: '50%', mb: 3 }}>
                      <DescriptionIcon sx={{ fontSize: 80, color: 'primary.main' }} />
                    </Box>
                    <Typography variant="h5" sx={{ fontWeight: 800, mb: 1 }}>Analysis Engine Ready</Typography>
                    <Typography variant="body1" color="text.secondary" align="center" sx={{ maxWidth: 450 }}>
                      Choose a dataset from the left panel to begin extracting recruitment trends and performance metrics.
                    </Typography>
                  </Box>
                ) : isGenerating ? (
                  <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flexGrow: 1 }}>
                    <CircularProgress size={64} thickness={4} sx={{ mb: 3 }} />
                    <Typography variant="h5" sx={{ fontWeight: 800 }}>Crunching Numbers...</Typography>
                    <Typography variant="body1" color="text.secondary" sx={{ mt: 1 }}>Mining 10K+ student data points for insights.</Typography>
                    <Box sx={{ width: '100%', maxWidth: 400, mt: 5 }}>
                      <LinearProgress sx={{ height: 8, borderRadius: 4 }} />
                    </Box>
                  </Box>
                ) : reportData ? (
                  <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                    {/* Header with Visual/Table Toggle */}
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 4 }}>
                      <Box>
                        <Typography variant="h4" sx={{ fontWeight: 900, color: 'text.primary', letterSpacing: '-0.02em' }}>
                          {selectedReport?.name}
                        </Typography>
                        <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 0.5 }}>
                          <Chip label={batch} size="small" variant="outlined" sx={{ fontWeight: 700 }} />
                          {branch && <Chip label={branch} size="small" variant="outlined" sx={{ fontWeight: 700 }} />}
                          <Typography variant="body2" color="text.secondary">
                            — {reportData.length} entries found
                          </Typography>
                        </Stack>
                      </Box>
                      <Stack direction="row" spacing={1} sx={{ bgcolor: 'action.hover', p: 0.5, borderRadius: 3 }}>
                        <Button
                          size="small"
                          onClick={() => setViewMode('table')}
                          startIcon={<TableIcon />}
                          sx={{ 
                            borderRadius: 2.5, 
                            px: 2,
                            textTransform: 'none',
                            fontWeight: 700,
                            bgcolor: viewMode === 'table' ? 'background.paper' : 'transparent',
                            color: viewMode === 'table' ? 'primary.main' : 'text.secondary',
                            boxShadow: viewMode === 'table' ? 2 : 0,
                            '&:hover': { bgcolor: viewMode === 'table' ? 'background.paper' : 'action.selected' }
                          }}
                        >
                          Data Grid
                        </Button>
                        <Button
                          size="small"
                          onClick={() => setViewMode('visual')}
                          startIcon={<PieChartIcon />}
                          disabled={chartData.length === 0}
                          sx={{ 
                            borderRadius: 2.5, 
                            px: 2,
                            textTransform: 'none',
                            fontWeight: 700,
                            bgcolor: viewMode === 'visual' ? 'background.paper' : 'transparent',
                            color: viewMode === 'visual' ? 'primary.main' : 'text.secondary',
                            boxShadow: viewMode === 'visual' ? 2 : 0,
                            '&:hover': { bgcolor: viewMode === 'visual' ? 'background.paper' : 'action.selected' }
                          }}
                        >
                          Visual Trends
                        </Button>
                      </Stack>
                    </Box>

                    {/* KPI Cards */}
                    {reportKpis.length > 0 && (
                      <Grid container spacing={3} sx={{ mb: 4 }}>
                        {reportKpis.map((kpi, idx) => (
                          <Grid item xs={12} sm={4} key={idx}>
                            <Card sx={{ 
                              background: idx % 2 === 0 ? 'linear-gradient(135deg, #4F46E5 0%, #3730A3 100%)' : '#fff',
                              color: idx % 2 === 0 ? '#fff' : 'text.primary',
                              borderRadius: 4,
                              border: idx % 2 !== 0 ? '1px solid' : 'none',
                              borderColor: 'divider',
                              boxShadow: idx % 2 === 0 ? '0 10px 15px -3px rgba(79, 70, 229, 0.4)' : 1
                            }}>
                              <CardContent sx={{ py: 2.5 }}>
                                <Typography variant="caption" sx={{ fontWeight: 700, opacity: 0.8, textTransform: 'uppercase' }}>
                                  {kpi.label}
                                </Typography>
                                <Typography variant="h4" sx={{ fontWeight: 900, mt: 0.5 }}>
                                  {kpi.value}
                                </Typography>
                              </CardContent>
                            </Card>
                          </Grid>
                        ))}
                      </Grid>
                    )}

                    {viewMode === 'table' ? (
                      <TableContainer sx={{ 
                        flexGrow: 1, 
                        borderRadius: 4, 
                        border: '1px solid', 
                        borderColor: 'divider',
                        bgcolor: '#fff',
                        maxHeight: '600px'
                      }}>
                        <Table stickyHeader>
                          <TableHead>
                            <TableRow>
                              {reportData && reportData.length > 0 && Object.keys(reportData[0]).map((header) => (
                                <TableCell key={header} sx={{ fontWeight: 800, bgcolor: 'rgba(0,0,0,0.02)', py: 2, textTransform: 'uppercase', fontSize: '0.75rem', letterSpacing: '0.05em' }}>
                                  {header.replace(/_/g, ' ')}
                                </TableCell>
                              ))}
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {reportData && reportData.map((row, index) => (
                              <TableRow key={index} hover>
                                {Object.keys(row).map((header) => (
                                  <TableCell key={header} sx={{ fontWeight: 500 }}>
                                    {header.toLowerCase().includes('status') ? (
                                      <Chip 
                                        label={row[header]} 
                                        size="small" 
                                        color={
                                          String(row[header]).toLowerCase().includes('select') || String(row[header]).toLowerCase().includes('placed') ? 'success' : 
                                          String(row[header]).toLowerCase().includes('short') ? 'primary' : 
                                          String(row[header]).toLowerCase().includes('reject') ? 'error' : 'default'
                                        }
                                        sx={{ fontWeight: 800, fontSize: '0.65rem' }}
                                      />
                                    ) : (
                                      row[header]
                                    )}
                                  </TableCell>
                                ))}
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </TableContainer>
                    ) : (
                      <Box sx={{ flexGrow: 1, p: 2, bgcolor: 'rgba(0,0,0,0.01)', borderRadius: 4, border: '1px solid', borderColor: 'divider' }}>
                        <Typography variant="subtitle2" sx={{ mb: 3, fontWeight: 800, opacity: 0.6 }}>PRIMARY SELECTION ANALYTICS</Typography>
                        <ResponsiveContainer width="100%" height={450}>
                          <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={theme.palette.divider} />
                            <XAxis 
                              dataKey="name" 
                              fontSize={11} 
                              fontWeight={700}
                              tickLine={false} 
                              axisLine={false}
                              angle={-45}
                              textAnchor="end"
                              height={80}
                            />
                            <YAxis 
                              fontSize={11} 
                              fontWeight={700}
                              tickLine={false} 
                              axisLine={false}
                            />
                            <Tooltip 
                              contentStyle={{ 
                                borderRadius: 16, 
                                border: 'none', 
                                boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
                                padding: '12px 16px'
                              }} 
                            />
                            <Bar dataKey="value" radius={[6, 6, 0, 0]} barSize={50}>
                              {chartData.map((entry, index) => (
                                <RechartsCell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                              ))}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </Box>
                    )}

                    <Box sx={{ mt: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Button 
                        startIcon={<RefreshIcon />} 
                        onClick={() => setReportData(null)}
                        variant="text"
                        size="small"
                        sx={{ fontWeight: 700 }}
                      >
                        Reset Workspace
                      </Button>
                      <Typography variant="caption" sx={{ color: 'text.secondary', bgcolor: 'action.hover', px: 2, py: 0.5, borderRadius: 2, fontWeight: 600 }}>
                        Internal Intel — {new Date().toLocaleTimeString()}
                      </Typography>
                    </Box>
                  </Box>
                ) : (
                  <Box sx={{ py: 2 }}>
                    <Box sx={{ mb: 5, p: 4, bgcolor: 'primary.softBg', borderRadius: 4, position: 'relative', overflow: 'hidden' }}>
                      <Chip label="Ready for Action" color="primary" size="small" sx={{ mb: 2, fontWeight: 900 }} />
                      <Typography variant="h3" sx={{ fontWeight: 950, color: 'primary.main', mb: 1.5, letterSpacing: '-0.03em' }}>
                        {selectedReport?.name}
                      </Typography>
                      <Typography variant="h6" sx={{ color: 'text.secondary', fontWeight: 500, lineHeight: 1.4 }}>
                        {selectedReport?.description}
                      </Typography>
                      <Box sx={{ position: 'absolute', right: -20, bottom: -20, opacity: 0.1 }}>
                        <AnalyticsIcon sx={{ fontSize: 180 }} />
                      </Box>
                    </Box>

                    <Divider sx={{ my: 4 }} />

                    <Typography variant="h6" sx={{ mb: 3, fontWeight: 800, display: 'flex', alignItems: 'center' }}>
                      <DashboardIcon sx={{ mr: 1.5, color: 'primary.main' }} />
                      Intelligence Parameters:
                    </Typography>
                    <Grid container spacing={3}>
                      {selectedReport?.fields?.map(item => (
                        <Grid item xs={12} sm={6} md={4} key={item}>
                          <Paper elevation={0} sx={{ p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 3, bgcolor: 'background.default', display: 'flex', alignItems: 'center' }}>
                            <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: 'primary.main', mr: 2, flexShrink: 0 }} />
                            <Typography variant="body2" sx={{ fontWeight: 700, textTransform: 'capitalize' }}>
                              {item.replace(/_/g, ' ')}
                            </Typography>
                          </Paper>
                        </Grid>
                      ))}
                    </Grid>

                    <Box sx={{ mt: 'auto', pt: 4 }}>
                      <Card sx={{ bgcolor: 'action.hover', border: '1px solid', borderColor: 'divider' }}>
                        <CardContent sx={{ py: 2 }}>
                          <Typography variant="body2" sx={{ fontWeight: 600, display: 'flex', alignItems: 'center' }}>
                            <DownloadIcon sx={{ fontSize: 18, mr: 1 }} />
                            Data Access Information
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            As a {getRoleDisplayName(user?.role)}, your reports are automatically filtered to show only authorized records within your scope.
                          </Typography>
                        </CardContent>
                      </Card>
                    </Box>
                  </Box>
                )}
              </Paper>
            </Grid>
          </Grid>
        </Stack>
      </Container>
    </Box>
  );
};

export default Reports;
