import { useMemo, useState } from 'react';
import { Box, Typography, Chip, useTheme, Button } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import WorkIcon from '@mui/icons-material/Work';
import DownloadIcon from '@mui/icons-material/Download';
import toast from 'react-hot-toast';
import { getChildApplications, getChildApplicationRoundResults } from '../../services/parentService';
import { downloadParentOfficialWorkbook } from '../../services/officialWorkbookExports';
import ApplicationsList from '../../components/applications/ApplicationsList';
import EmptyState from '../../components/common/EmptyState';
import {
  pageBackgroundStyle,
  heroSectionStyle,
} from '../../theme/designSystem';

const mapParentApplication = (app) => ({
  id: app?.id,
  driveId: app?.driveId || app?.driveInfo?.driveId || null,
  company: app?.companyName || 'Unknown Company',
  position: app?.role || 'N/A',
  package: app?.package || 'N/A',
  status: app?.status || 'pending',
  appliedDate: app?.appliedDate || app?.createdAt,
  appliedAt: app?.appliedDate || app?.createdAt,
  eligibilityCriteria: app?.driveInfo?.eligibilityCriteria || {},
});

const ParentApplications = () => {
  const theme = useTheme();
  const [isExporting, setIsExporting] = useState(false);

  const { data: applications = [], isLoading } = useQuery({
    queryKey: ['parent-child-applications'],
    queryFn: async () => {
      const response = await getChildApplications();
      const rawApps = Array.isArray(response?.applications) ? response.applications : [];
      return rawApps.map(mapParentApplication);
    }
  });

  const scopedApplications = useMemo(() => {
    return applications.filter((app) => {
      const status = String(app?.status || '').toLowerCase().trim();
      return !['not_applied', 'unapplied', 'eligible'].includes(status);
    });
  }, [applications]);

  const stats = {
    total: scopedApplications.length,
    shortlisted: scopedApplications.filter((app) => String(app.status || '').toLowerCase() === 'shortlisted').length,
    interview: scopedApplications.filter((app) => {
      const status = String(app.status || '').toLowerCase();
      return status === 'interview' || status === 'interview_scheduled';
    }).length,
    selected: scopedApplications.filter((app) => String(app.status || '').toLowerCase() === 'selected').length,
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

  return (
    <Box sx={pageBackgroundStyle(theme)}>
      <Box sx={heroSectionStyle(theme)}>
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
              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
            }}
          >
            <WorkIcon sx={{ fontSize: 40, color: '#fff' }} />
          </Box>
          <Box sx={{ flex: 1 }}>
            <Typography variant="h4" sx={{ fontWeight: 700, color: '#fff', mb: 1 }}>
              Child Applications
            </Typography>
            <Typography variant="body1" sx={{ color: 'rgba(255, 255, 255, 0.9)' }}>
              Parent-friendly tracking in read-only mode, focused on applied-drive progress onward.
            </Typography>
            <Box sx={{ mt: 1.5, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              <Chip label={`Total: ${stats.total}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
              <Chip label={`Shortlisted: ${stats.shortlisted}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
              <Chip label={`Interviews: ${stats.interview}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
              <Chip label={`Selected: ${stats.selected}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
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

      {!isLoading && scopedApplications.length === 0 ? (
        <EmptyState
          title="No Applications Found"
          message="No applied drives found yet for your child."
        />
      ) : (
        <ApplicationsList
          applications={scopedApplications}
          isLoading={isLoading}
          mode="parent"
          roundResultsFetcher={getChildApplicationRoundResults}
        />
      )}
    </Box>
  );
};

export default ParentApplications;
