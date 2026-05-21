import { useState, useEffect } from 'react';
import { useTheme } from '@mui/material/styles';
import {
  Box,
  Typography,
  Grid,
  Card,
  CardContent,
  CircularProgress,
  Alert,
  Stack,
  Chip,
  Divider,
  Button
} from '@mui/material';
import ForumIcon from '@mui/icons-material/Forum';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import ArticleIcon from '@mui/icons-material/Article';
import DashboardIcon from '@mui/icons-material/Dashboard';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { getAlumniDashboard } from '../../services/alumniService';
import { format, parseISO } from 'date-fns';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { heroSectionStyle, pageBackgroundStyle, elevatedSurfaceStyle } from '../../theme/designSystem';

const AlumniDashboard = () => {
  const theme = useTheme();
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentTime] = useState(new Date());
  const navigate = useNavigate();
  
  const alumniName = sessionStorage.getItem('userName') || 
                     dashboardData?.userInfo?.firstName || 
                     'Alumni';

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const response = await getAlumniDashboard();
      if (response.success) {
        setDashboardData(response);
      }
    } catch (err) {
      console.error('Failed to fetch dashboard data:', err);
      setError('Failed to load dashboard data');
      toast.error('Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  const getGreeting = () => {
    const hour = currentTime.getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
        <CircularProgress size={60} />
      </Box>
    );
  }

  const stats = dashboardData?.stats || {};
  const recentPosts = dashboardData?.recentPosts || [];
  const likeToViewRate = stats.totalViews > 0
    ? ((Number(stats.totalLikes || 0) / Number(stats.totalViews)) * 100)
    : 0;
  const avgLikesPerPost = stats.totalPosts > 0
    ? (Number(stats.totalLikes || 0) / Number(stats.totalPosts))
    : 0;

  const postTypeLabels = {
    career_advice: 'Career Advice',
    success_story: 'Success Story',
    industry_insights: 'Industry Insight',
    q_and_a: 'Q&A'
  };

  return (
    <Box sx={{ ...pageBackgroundStyle(theme), py: { xs: 1, md: 1.75 } }}>
      <Box sx={{ maxWidth: 1280, mx: 'auto', px: { xs: 1.5, md: 2.5 } }}>
        {/* Error Alert */}
        {error && (
          <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>
            {error}
          </Alert>
        )}

        {/* Hero Section */}
        <Box sx={heroSectionStyle(theme)}>
          <Box sx={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', gap: 3, flexWrap: 'wrap' }}>
            <Box
              sx={{
                width: { xs: 64, md: 80 },
                height: { xs: 64, md: 80 },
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
                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)'
              }}
            >
              <DashboardIcon sx={{ fontSize: 40, color: '#fff' }} />
            </Box>
            <Box sx={{ flex: 1 }}>
              <Typography variant="h4" fontWeight="bold" gutterBottom sx={{ color: '#fff' }}>
                {getGreeting()}, {alumniName}!
              </Typography>
              <Typography variant="body1" sx={{ opacity: 0.9, color: '#fff' }}>
                {currentTime.toLocaleDateString('en-IN', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })} • {currentTime.toLocaleTimeString('en-IN')}
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.8, mt: 1, color: '#fff' }}>
                Welcome back! Share your expertise with our community
              </Typography>
              <Box sx={{ mt: 1.5, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                <Chip label={`Total Posts: ${stats.totalPosts || 0}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
                <Chip label={`Engagement: ${stats.avgEngagementRate || 0}%`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
                <Chip label={`Success Rate: ${likeToViewRate.toFixed(1)}%`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
                <Chip label={`Avg Likes/Post: ${avgLikesPerPost.toFixed(1)}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} />
              </Box>
            </Box>
          </Box>
        </Box>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: '1fr',
              sm: 'repeat(2, minmax(0, 1fr))',
              lg: 'repeat(3, minmax(0, 1fr))'
            },
            gap: 2
          }}
        >
          <Box>
            <Card sx={{ ...elevatedSurfaceStyle(theme), height: '100%' }}>
              <CardContent>
                <Stack direction="row" spacing={1.1} alignItems="center" mb={1.5}>
                  <AddCircleOutlineIcon color="primary" fontSize="small" />
                  <Typography variant="h6" fontWeight="bold">Create Post</Typography>
                </Stack>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  Share guidance, insights, and opportunities with students and alumni.
                </Typography>
                <Button variant="contained" endIcon={<ArrowForwardIcon />} onClick={() => navigate('/alumni/posts')}>
                  Open Post Creator
                </Button>
              </CardContent>
            </Card>
          </Box>

          <Box>
            <Card sx={{ ...elevatedSurfaceStyle(theme), height: '100%' }}>
              <CardContent>
                <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1.25}>
                  <Stack direction="row" spacing={1.1} alignItems="center">
                    <ArticleIcon color="primary" fontSize="small" />
                    <Typography variant="h6" fontWeight="bold">Recent Posts</Typography>
                  </Stack>
                  <Button size="small" onClick={() => navigate('/alumni/my-posts')}>View All</Button>
                </Stack>
                <Divider sx={{ mb: 1.25 }} />
                {recentPosts.length === 0 ? (
                  <Typography variant="body2" color="text.secondary">No posts yet.</Typography>
                ) : (
                  <Stack spacing={1.1}>
                    {recentPosts.slice(0, 3).map((post) => (
                      <Box key={post._id} sx={{ p: 1.1, borderRadius: 2, border: 1, borderColor: 'divider' }}>
                        <Typography variant="subtitle2" fontWeight={600}>
                          {post.topic || post.question || post.industry || 'Post'}
                        </Typography>
                        <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 0.4 }}>
                          <Chip size="small" variant="outlined" label={postTypeLabels[post.postType] || post.postType} />
                          {post.createdAt && (
                            <Typography variant="caption" color="text.secondary">
                              {format(parseISO(post.createdAt), 'MMM dd')}
                            </Typography>
                          )}
                        </Stack>
                      </Box>
                    ))}
                  </Stack>
                )}
              </CardContent>
            </Card>
          </Box>

          <Box sx={{ gridColumn: { xs: '1 / -1', sm: '1 / -1', lg: 'auto' } }}>
            <Card sx={{ ...elevatedSurfaceStyle(theme), height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <CardContent>
                <Stack direction="row" spacing={1.1} alignItems="center" mb={1.3}>
                  <ForumIcon color="primary" fontSize="small" />
                  <Typography variant="h6" fontWeight="bold">Alumni Talks</Typography>
                </Stack>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1.3 }}>
                  Read and contribute to alumni experiences, interview tips, and discussions.
                </Typography>
                <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
                  <Chip size="small" label="Advice" />
                  <Chip size="small" label="Stories" />
                  <Chip size="small" label="Q&A" />
                </Stack>
                <Button
                  sx={{ mt: 2 }}
                  variant="contained"
                  startIcon={<ForumIcon />}
                  onClick={() => navigate('/alumni/alumni-talks')}
                >
                  Open Alumni Talks
                </Button>
              </CardContent>
            </Card>
          </Box>
        </Box>
      </Box>
    </Box>
  );
};

export default AlumniDashboard;
