import { useState, useEffect } from 'react';
import { useTheme } from '@mui/material/styles';
import {
  Box,
  Typography,
  Grid,
  Card,
  CardContent,
  Chip,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  TextField,
  InputAdornment,
  CircularProgress,
  Stack,
  Avatar,
  Divider,
  Tooltip,
  Button,
  Snackbar,
  Alert,
  Pagination,
  useMediaQuery
} from '@mui/material';
import WorkIcon from '@mui/icons-material/Work';
import LightbulbIcon from '@mui/icons-material/Lightbulb';
import BusinessIcon from '@mui/icons-material/Business';
import EventIcon from '@mui/icons-material/Event';
import SearchIcon from '@mui/icons-material/Search';
import ThumbUpIcon from '@mui/icons-material/ThumbUp';
import ThumbUpAltOutlinedIcon from '@mui/icons-material/ThumbUpAltOutlined';
import VerifiedIcon from '@mui/icons-material/Verified';
import ForumIcon from '@mui/icons-material/Forum';
import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutline';
import ShareOutlinedIcon from '@mui/icons-material/ShareOutlined';
import BookmarkBorderIcon from '@mui/icons-material/BookmarkBorder';
import SendIcon from '@mui/icons-material/Send';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import { format, parseISO } from 'date-fns';
import { fetchClient } from '../../services/apiClient';
import { reactToPost, commentOnPost, sharePostAction, trackPostView } from '../../services/alumniService';
import { heroSectionStyle, pageBackgroundStyle, elevatedSurfaceStyle, interactiveLiftStyle } from '../../theme/designSystem';
import { useLocation, useNavigate } from 'react-router-dom';

const POST_TYPE_CONFIG = {
  career_advice: { 
    label: 'Career Advice', 
    icon: <LightbulbIcon />, 
    color: 'info'
  },
  success_story: { 
    label: 'Success Story', 
    icon: <WorkIcon />, 
    color: 'success'
  },
  industry_insights: { 
    label: 'Industry Insights', 
    icon: <BusinessIcon />, 
    color: 'warning'
  },
  q_and_a: { 
    label: 'Q&A', 
    icon: <EventIcon />, 
    color: 'error'
  }
};

const escapeHtml = (value) => String(value || '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

const applyInlineMarkdown = (line) => {
  let out = line;
  out = out.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
  out = out.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/\*(.+?)\*/g, '<em>$1</em>');
  return out;
};

const markdownToHtml = (value) => {
  const safe = escapeHtml(value);
  const lines = safe.split('\n');
  const html = [];
  let inList = false;

  lines.forEach((rawLine) => {
    const line = rawLine.trim();

    if (line.startsWith('- ')) {
      if (!inList) {
        html.push('<ul>');
        inList = true;
      }
      html.push(`<li>${applyInlineMarkdown(line.slice(2))}</li>`);
      return;
    }

    if (inList) {
      html.push('</ul>');
      inList = false;
    }

    if (!line) {
      html.push('<br/>');
    } else {
      html.push(`<p>${applyInlineMarkdown(line)}</p>`);
    }
  });

  if (inList) {
    html.push('</ul>');
  }

  return html.join('');
};

const AlumniTalksPublic = ({ audience }) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const location = useLocation();
  const navigate = useNavigate();
  const isParentView = audience === 'parent' || location.pathname.startsWith('/parent');
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('latest');
  const [savedOnly, setSavedOnly] = useState(false);
  const [savedPostIds, setSavedPostIds] = useState(() => {
    try {
      const raw = localStorage.getItem('alumni_saved_posts');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [toast, setToast] = useState({ open: false, message: '', severity: 'success' });
  const [expandedComments, setExpandedComments] = useState({});
  const [commentDrafts, setCommentDrafts] = useState({});
  const [submittingCommentId, setSubmittingCommentId] = useState('');
  const [viewedPostIds, setViewedPostIds] = useState(() => new Set());
  const [expandedPostContent, setExpandedPostContent] = useState({});
  const [page, setPage] = useState(1);

  useEffect(() => {
    fetchPosts();
  }, []);

  useEffect(() => {
    localStorage.setItem('alumni_saved_posts', JSON.stringify(savedPostIds));
  }, [savedPostIds]);

  useEffect(() => {
    setPage(1);
  }, [searchQuery, filterType, sortBy, savedOnly]);

  const fetchPosts = async () => {
    try {
      setLoading(true);
      const response = await fetchClient('/api/alumni/posts', {
        method: 'GET'
      });
      
      if (response.success) {
        setPosts(response.posts || []);
      }
    } catch (error) {
      console.error('Error fetching posts:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredPosts = posts.filter(post => {
    const matchesType = filterType === 'all' || post.postType === filterType;
    
    const matchesSearch = !searchQuery || 
      post.topic?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      post.advice?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      post.story?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      post.industry?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      post.insights?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      post.question?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      post.answer?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      post.authorName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      post.authorCompany?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      post.currentCompany?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesSaved = !savedOnly || savedPostIds.includes(post._id);

    return matchesType && matchesSearch && matchesSaved;
  });

  const sortedPosts = [...filteredPosts].sort((a, b) => {
    if (sortBy === 'popular') {
      const aLikes = Number(a.likes ?? a.reactions?.likes ?? 0);
      const bLikes = Number(b.likes ?? b.reactions?.likes ?? 0);
      return bLikes - aLikes;
    }
    if (sortBy === 'mostViewed') {
      return (b.views || 0) - (a.views || 0);
    }
    return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
  });

  const verifiedCount = filteredPosts.filter((post) => post.isVerified).length;
  const successStoriesCount = filteredPosts.filter((post) => post.postType === 'success_story').length;
  const adviceCount = filteredPosts.filter((post) => post.postType === 'career_advice').length;

  const postsPerPage = isMobile ? 4 : 6;
  const totalPages = Math.max(1, Math.ceil(sortedPosts.length / postsPerPage));
  const paginatedPosts = sortedPosts.slice((page - 1) * postsPerPage, page * postsPerPage);

  const quickFilters = [
    { label: 'All Posts', value: 'all' },
    { label: 'Career Advice', value: 'career_advice' },
    { label: 'Success Stories', value: 'success_story' },
    { label: 'Industry Insights', value: 'industry_insights' },
    { label: 'Q&A', value: 'q_and_a' },
  ];

  const extractTakeaway = (post) => {
    if (post.postType === 'career_advice') return `${post.topic || 'Advice'} - ${post.advice || ''}`;
    if (post.postType === 'success_story') return post.story || '';
    if (post.postType === 'industry_insights') return post.insights || '';
    if (post.postType === 'q_and_a') return `${post.question || ''} ${post.answer || ''}`;
    return post.content || '';
  };

  const getLikeCount = (post) => Number(post.likes ?? post.reactions?.likes ?? 0);
  const getCommentCount = (post) => {
    if (Array.isArray(post.comments)) return post.comments.length;
    return Number(post.commentsCount ?? post.comments ?? 0);
  };
  const getShareCount = (post) => Number(post.shares ?? 0);

  const getCommentAuthor = (comment) => {
    if (typeof comment === 'string') return 'User';
    return comment?.userName || comment?.authorName || comment?.name || 'User';
  };

  const getCommentText = (comment) => {
    if (typeof comment === 'string') return comment;
    if (typeof comment?.comment === 'string') return comment.comment;
    if (typeof comment?.text === 'string') return comment.text;
    return '';
  };

  const getCommentTime = (comment) => {
    const raw = comment?.createdAt || comment?.timestamp;
    if (!raw) return '';
    try {
      return format(parseISO(raw), 'MMM dd, yyyy');
    } catch {
      return '';
    }
  };

  const trackViewOnce = async (postId) => {
    if (!postId || viewedPostIds.has(postId)) return;

    setViewedPostIds((prev) => {
      const next = new Set(prev);
      next.add(postId);
      return next;
    });

    setPosts((prev) => prev.map((p) => (
      p._id === postId ? { ...p, views: Number(p.views || 0) + 1 } : p
    )));

    try {
      await trackPostView(postId);
    } catch {
      setPosts((prev) => prev.map((p) => (
        p._id === postId ? { ...p, views: Math.max(0, Number(p.views || 0) - 1) } : p
      )));
      setViewedPostIds((prev) => {
        const next = new Set(prev);
        next.delete(postId);
        return next;
      });
    }
  };

  const toggleLike = async (post) => {
    const postId = post._id;
    const previous = posts;
    const locallyLiked = !!post.__locallyLiked;

    setPosts((prev) => prev.map((p) => (
      p._id === postId
        ? {
          ...p,
          __locallyLiked: !locallyLiked,
          likes: Math.max(0, getLikeCount(p) + (locallyLiked ? -1 : 1)),
        }
        : p
    )));

    try {
      await reactToPost(postId, 'like');
    } catch {
      setPosts(previous);
      setToast({ open: true, message: 'Unable to update like right now.', severity: 'error' });
    }
  };

  const toggleComments = (postId) => {
    setExpandedComments((prev) => ({ ...prev, [postId]: !prev[postId] }));
  };

  const addComment = async (post) => {
    const postId = post._id;
    const message = (commentDrafts[postId] || '').trim();
    if (!message) return;

    setSubmittingCommentId(postId);
    try {
      await commentOnPost(postId, message);
      setCommentDrafts((prev) => ({ ...prev, [postId]: '' }));
      await fetchPosts();
      setExpandedComments((prev) => ({ ...prev, [postId]: true }));
      setToast({ open: true, message: 'Comment posted.', severity: 'success' });
    } catch {
      setToast({ open: true, message: 'Unable to post comment.', severity: 'error' });
    } finally {
      setSubmittingCommentId('');
    }
  };

  const sharePost = async (post) => {
    const shareText = `${post.topic || post.industry || 'Alumni insight'} - ${post.authorName}`;
    const roleBase = location.pathname.startsWith('/alumni') ? '/alumni' : location.pathname.startsWith('/parent') ? '/parent' : '/student';
    const shareUrl = `${window.location.origin}${roleBase}/alumni-talks`;

    setPosts((prev) => prev.map((p) => (
      p._id === post._id ? { ...p, shares: getShareCount(p) + 1 } : p
    )));

    if (navigator.share) {
      try {
        await navigator.share({ title: 'HireHub Alumni Talks', text: shareText, url: shareUrl });
        await sharePostAction(post._id, 'native');
        setToast({ open: true, message: 'Post shared.', severity: 'success' });
        return;
      } catch {
        // fallback to clipboard
      }
    }

    try {
      await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
      await sharePostAction(post._id, 'clipboard');
      setToast({ open: true, message: 'Share link copied.', severity: 'success' });
    } catch {
      setToast({ open: true, message: 'Unable to share right now.', severity: 'error' });
      setPosts((prev) => prev.map((p) => (
        p._id === post._id ? { ...p, shares: Math.max(0, getShareCount(p) - 1) } : p
      )));
    }
  };

  const toggleSaved = (postId) => {
    setSavedPostIds((prev) => (
      prev.includes(postId) ? prev.filter((id) => id !== postId) : [...prev, postId]
    ));
  };

  const copyTakeaway = async (post) => {
    const text = extractTakeaway(post).trim();
    if (!text) {
      setToast({ open: true, message: 'No takeaway text found for this post.', severity: 'warning' });
      return;
    }

    try {
      await navigator.clipboard.writeText(text.slice(0, 350));
      setToast({ open: true, message: 'Takeaway copied to clipboard.', severity: 'success' });
    } catch {
      setToast({ open: true, message: 'Unable to copy right now. Try again.', severity: 'error' });
    }
  };

  const renderExpandableText = (postId, text, maxLen = 220) => {
    const expanded = !!expandedPostContent[postId];
    const normalized = String(text || '');
    const displayText = expanded ? normalized : normalized.slice(0, maxLen);
    const isTrimmed = normalized.length > maxLen;

    return (
      <>
        <Box
          sx={{
            '& p': { my: 0.5 },
            '& ul': { pl: 2.5, my: 0.5 },
            '& li': { my: 0.2 },
            '& a': { color: 'primary.main' }
          }}
          dangerouslySetInnerHTML={{ __html: markdownToHtml(displayText) }}
        />
        {isTrimmed && (
          <Button
            size="small"
            sx={{ mt: 0.8, p: 0, minWidth: 0, textTransform: 'none' }}
            onClick={() => setExpandedPostContent((prev) => ({ ...prev, [postId]: !prev[postId] }))}
          >
            {expanded ? 'Show less' : 'Read more'}
          </Button>
        )}
      </>
    );
  };

  const getAvatarFallback = (name) => {
    const value = String(name || 'Alumni').trim();
    const parts = value.split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'A';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0] || 'A'}${parts[parts.length - 1][0] || ''}`.toUpperCase();
  };

  const renderPostContent = (post) => {
    const config = POST_TYPE_CONFIG[post.postType] || {};
    const isSaved = savedPostIds.includes(post._id);
    const isLiked = !!post.__locallyLiked;
    const commentsList = Array.isArray(post.comments) ? post.comments : [];
    const postId = post._id;
    const postTitle = post.topic || post.question || post.industry || post.currentCompany || 'Alumni Post';
    const postBody = post.advice || post.story || post.insights || post.answer || post.content || extractTakeaway(post) || '';

    const renderMedia = (link, idx) => {
      const value = String(link || '');
      const lower = value.toLowerCase();
      const isImage = value.startsWith('data:image/') || /\.(png|jpe?g|gif|webp|bmp|svg)(\?|#|$)/i.test(lower);
      const isVideo = value.startsWith('data:video/') || /\.(mp4|webm|ogg|mov|m4v)(\?|#|$)/i.test(lower);

      if (isImage) {
        return (
          <Box
            key={`${post._id}-media-img-${idx}`}
            component="img"
            src={value}
            alt={`media-${idx + 1}`}
            sx={{
              width: { xs: '100%', sm: 210 },
              height: 150,
              objectFit: 'cover',
              borderRadius: 1.5,
              border: '1px solid',
              borderColor: 'divider'
            }}
          />
        );
      }

      if (isVideo) {
        return (
          <Box
            key={`${post._id}-media-video-${idx}`}
            component="video"
            src={value}
            controls
            preload="metadata"
            sx={{
              width: { xs: '100%', sm: 240 },
              maxHeight: 180,
              borderRadius: 1.5,
              border: '1px solid',
              borderColor: 'divider',
              bgcolor: 'black'
            }}
          />
        );
      }

      return (
        <Chip
          key={`${post._id}-media-link-${idx}`}
          label={`Media ${idx + 1}`}
          component="a"
          href={value}
          target="_blank"
          clickable
          variant="outlined"
          size="small"
        />
      );
    };
    
    return (
      <Card 
        key={post._id} 
        sx={{ 
          ...elevatedSurfaceStyle(theme),
          ...interactiveLiftStyle(theme),
          mb: 0,
          width: '100%',
          borderRadius: 3,
          '&:hover': {
            ...interactiveLiftStyle(theme)['&:hover'],
            transform: 'translateY(-1px)'
          }
        }}
        onMouseEnter={() => trackViewOnce(post._id)}
        onFocus={() => trackViewOnce(post._id)}
      >
        <CardContent sx={{ p: { xs: 1.75, md: 2 }, '&:last-child': { pb: { xs: 1.75, md: 2 } } }}>
          {/* Header */}
          <Stack direction="row" alignItems="flex-start" justifyContent="space-between" mb={1.75}>
            <Stack direction="row" spacing={2} alignItems="center" flex={1}>
              <Avatar
                src={post.authorPhoto || undefined}
                alt={post.authorName || 'Alumni'}
                sx={{ bgcolor: config.color + '.main', width: 42, height: 42, fontSize: '0.78rem', fontWeight: 700 }}
              >
                {getAvatarFallback(post.authorName)}
              </Avatar>
              
              <Box flex={1}>
                <Stack direction="row" alignItems="center" spacing={1}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
                    {post.authorName}
                  </Typography>
                  {post.isVerified && (
                    <Tooltip title="Verified Alumni">
                      <VerifiedIcon color="primary" fontSize="small" />
                    </Tooltip>
                  )}
                </Stack>
                
                <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                  {post.authorPosition && (
                    <Typography variant="body2" color="text.secondary">
                      {post.authorPosition}
                    </Typography>
                  )}
                  {post.authorCompany && (
                    <>
                      <Typography variant="body2" color="text.secondary">•</Typography>
                      <Typography variant="body2" color="text.secondary" fontWeight={500}>
                        {post.authorCompany}
                      </Typography>
                    </>
                  )}
                  <Typography variant="caption" color="text.secondary">
                    • {post.createdAt ? format(parseISO(post.createdAt), 'MMM dd, yyyy') : 'Recently'}
                  </Typography>
                </Stack>
              </Box>
            </Stack>
            
            <Chip 
              label={config.label} 
              color={config.color}
              size="small"
              icon={config.icon}
            />
          </Stack>

          <Divider sx={{ my: 2 }} />

          <Box>
            <Typography variant="h6" fontWeight="bold" gutterBottom sx={{ lineHeight: 1.22, fontSize: { xs: '1.03rem', md: '1.12rem' } }}>
              {postTitle}
            </Typography>

            {(post.currentCompany || post.salary || post.industry) && (
              <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" sx={{ mb: 1.2 }}>
                {post.currentCompany && <Chip size="small" label={post.currentCompany} variant="outlined" />}
                {post.salary && <Chip size="small" label={post.salary} color="success" variant="outlined" />}
                {post.industry && <Chip size="small" label={post.industry} color="info" variant="outlined" />}
              </Stack>
            )}

            {renderExpandableText(post._id, postBody, 130)}

            {post.currentPosition && (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.8 }}>
                Position: {post.currentPosition}
              </Typography>
            )}

            {Array.isArray(post.keyLearnings) && post.keyLearnings.length > 0 && (
              <Box sx={{ mt: 1.1 }}>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.6 }}>
                  Key Learnings
                </Typography>
                <Stack direction="row" spacing={0.8} useFlexGap flexWrap="wrap">
                  {post.keyLearnings.slice(0, 4).map((item, idx) => (
                    <Chip key={`${post._id}-learning-${idx}`} size="small" label={item} variant="outlined" />
                  ))}
                  {post.keyLearnings.length > 4 && <Chip size="small" label={`+${post.keyLearnings.length - 4}`} />}
                </Stack>
              </Box>
            )}

            {Array.isArray(post.trends) && post.trends.length > 0 && (
              <Box sx={{ mt: 1.1 }}>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.6 }}>
                  Trends
                </Typography>
                <Stack direction="row" spacing={0.8} useFlexGap flexWrap="wrap">
                  {post.trends.slice(0, 4).map((item, idx) => (
                    <Chip key={`${post._id}-trend-${idx}`} size="small" label={item} color="info" variant="outlined" />
                  ))}
                  {post.trends.length > 4 && <Chip size="small" label={`+${post.trends.length - 4}`} />}
                </Stack>
              </Box>
            )}

            {Array.isArray(post.skills) && post.skills.length > 0 && (
              <Box sx={{ mt: 1.1 }}>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.6 }}>
                  Skills
                </Typography>
                <Stack direction="row" spacing={0.8} useFlexGap flexWrap="wrap">
                  {post.skills.slice(0, 4).map((item, idx) => (
                    <Chip key={`${post._id}-skill-${idx}`} size="small" label={item} color="secondary" variant="outlined" />
                  ))}
                  {post.skills.length > 4 && <Chip size="small" label={`+${post.skills.length - 4}`} />}
                </Stack>
              </Box>
            )}

            {post.futureOutlook && (
              <Box sx={{ mt: 1.1 }}>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.35 }}>
                  Future Outlook
                </Typography>
                <Typography variant="body2" sx={{ whiteSpace: 'pre-line' }}>{post.futureOutlook}</Typography>
              </Box>
            )}

            {Array.isArray(post.mentions) && post.mentions.length > 0 && (
              <Stack direction="row" spacing={0.8} useFlexGap flexWrap="wrap" sx={{ mt: 1.2 }}>
                {post.mentions.slice(0, 4).map((mention, idx) => (
                  <Chip key={`${post._id}-mention-${idx}`} size="small" label={`@${mention}`} variant="outlined" />
                ))}
                {post.mentions.length > 4 && <Chip size="small" label={`+${post.mentions.length - 4}`} />}
              </Stack>
            )}

            {post.referenceLink && (
              <Box sx={{ mt: 1.2 }}>
                <Button
                  component="a"
                  href={post.referenceLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  size="small"
                  variant="outlined"
                  sx={{ textTransform: 'none' }}
                >
                  Open Reference Link
                </Button>
              </Box>
            )}

            {Array.isArray(post.mediaLinks) && post.mediaLinks.length > 0 && (
              <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" sx={{ mt: 1.25 }}>
                {post.mediaLinks.slice(0, 4).map((link, idx) => renderMedia(link, idx))}
              </Stack>
            )}

            {Array.isArray(post.tags) && post.tags.length > 0 && (
              <Stack direction="row" spacing={0.8} useFlexGap flexWrap="wrap" sx={{ mt: 1.2 }}>
                {post.tags.slice(0, 3).map((tag, idx) => (
                  <Chip key={idx} label={tag} size="small" variant="outlined" sx={{ borderColor: `${config.color}.main`, color: `${config.color}.main` }} />
                ))}
                {post.tags.length > 3 && <Chip size="small" label={`+${post.tags.length - 3}`} />}
              </Stack>
            )}
          </Box>

          {/* Footer */}
          <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }} mt={2.5} pt={1.75} borderTop={1} borderColor="divider" spacing={1.1}>
            <Stack direction="row" spacing={2} flexWrap="wrap">
              <Stack direction="row" spacing={0.5} alignItems="center">
                <ThumbUpIcon fontSize="small" color="action" />
                <Typography variant="body2" color="text.secondary">
                  {getLikeCount(post)} likes
                </Typography>
              </Stack>

              <Stack direction="row" spacing={0.5} alignItems="center">
                <ChatBubbleOutlineIcon fontSize="small" color="action" />
                <Typography variant="body2" color="text.secondary">
                  {getCommentCount(post)} comments
                </Typography>
              </Stack>

              {post.views !== undefined && (
                <Typography variant="body2" color="text.secondary">
                  {post.views} views
                </Typography>
              )}
              <Typography variant="body2" color="text.secondary">
                {getShareCount(post)} shares
              </Typography>
            </Stack>
            
            <Stack direction="row" spacing={0.6} alignItems="center" flexWrap="wrap">
              <Button
                size="small"
                variant="text"
                startIcon={isLiked ? <ThumbUpIcon fontSize="small" /> : <ThumbUpAltOutlinedIcon fontSize="small" />}
                onClick={() => toggleLike(post)}
                color={isLiked ? 'primary' : 'inherit'}
                sx={{ textTransform: 'none', borderRadius: 2, px: 1.1, minWidth: 0 }}
              >
                {isLiked ? 'Liked' : 'Like'}
              </Button>
              <Button
                size="small"
                variant="text"
                startIcon={<ChatBubbleOutlineIcon fontSize="small" />}
                onClick={() => toggleComments(postId)}
                color={expandedComments[postId] ? 'primary' : 'inherit'}
                sx={{ textTransform: 'none', borderRadius: 2, px: 1.1, minWidth: 0 }}
              >
                Comment
              </Button>
              <Button
                size="small"
                variant="text"
                startIcon={<ShareOutlinedIcon fontSize="small" />}
                onClick={() => sharePost(post)}
                sx={{ textTransform: 'none', borderRadius: 2, px: 1.1, minWidth: 0 }}
              >
                Share
              </Button>
              <Button
                size="small"
                variant="text"
                startIcon={<BookmarkBorderIcon fontSize="small" />}
                onClick={() => toggleSaved(post._id)}
                color={isSaved ? 'primary' : 'inherit'}
                sx={{ textTransform: 'none', borderRadius: 2, px: 1.1, minWidth: 0 }}
              >
                {isSaved ? 'Saved' : 'Save'}
              </Button>
            </Stack>
          </Stack>

          {expandedComments[postId] && (
            <Box mt={2} pt={2} borderTop={1} borderColor="divider">
              <Stack direction="row" spacing={1} alignItems="center">
                <TextField
                  fullWidth
                  size="small"
                  placeholder="Write a comment..."
                  value={commentDrafts[postId] || ''}
                  onChange={(e) => setCommentDrafts((prev) => ({ ...prev, [postId]: e.target.value }))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addComment(post);
                    }
                  }}
                />
                <Button
                  variant="contained"
                  size="small"
                  startIcon={<SendIcon fontSize="small" />}
                  disabled={submittingCommentId === postId}
                  onClick={() => addComment(post)}
                >
                  Post
                </Button>
              </Stack>

              <Stack spacing={1} mt={1.5} sx={{ maxHeight: 132, overflowY: 'auto', pr: 0.4 }}>
                {commentsList.length === 0 ? (
                  <Typography variant="body2" color="text.secondary">No comments yet.</Typography>
                ) : commentsList.slice(-3).reverse().map((comment, idx) => (
                  <Box key={`${postId}-comment-${idx}`} sx={{ p: 1.1, borderRadius: 2, bgcolor: theme.palette.mode === 'dark' ? 'rgba(148, 163, 184, 0.12)' : 'rgba(148, 163, 184, 0.12)' }}>
                    <Stack direction="row" spacing={1} alignItems="flex-start">
                      <Avatar sx={{ width: 28, height: 28, fontSize: 12 }}>
                        {getCommentAuthor(comment).charAt(0).toUpperCase()}
                      </Avatar>
                      <Box sx={{ flex: 1 }}>
                        <Stack direction="row" spacing={0.8} alignItems="center" useFlexGap flexWrap="wrap">
                          <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                            {getCommentAuthor(comment)}
                          </Typography>
                          {getCommentTime(comment) && (
                            <Typography variant="caption" color="text.secondary">
                              {getCommentTime(comment)}
                            </Typography>
                          )}
                        </Stack>
                        <Typography variant="body2">{getCommentText(comment) || 'Comment posted.'}</Typography>
                      </Box>
                    </Stack>
                  </Box>
                ))}
              </Stack>
            </Box>
          )}
        </CardContent>
      </Card>
    );
  };

  return (
    <Box sx={{ ...pageBackgroundStyle(theme), py: { xs: 0.75, md: 1.25 } }}>
      <Box sx={{ maxWidth: 1280, mx: 'auto', px: { xs: 1.5, md: 2.5 } }}>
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
              <ForumIcon sx={{ fontSize: 40, color: '#fff' }} />
            </Box>
            <Box sx={{ flex: 1 }}>
              <Typography variant="h4" fontWeight="bold" gutterBottom sx={{ color: '#fff', mb: 1 }}>
                Alumni Talks
              </Typography>
              <Typography variant="body1" sx={{ opacity: 0.9, color: '#fff' }}>
                {isParentView
                  ? 'Follow alumni insights, success stories, and career advice for your child\'s awareness'
                  : 'Career insights, success stories, and advice from alumni'}
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.8, mt: 0.5, color: '#fff' }}>
                {isParentView ? 'Understand current industry expectations and placement journeys' : 'Learn from industry leaders and grow your career'}
              </Typography>
              <Stack direction="row" spacing={1} sx={{ mt: 1.4 }} useFlexGap flexWrap="wrap">
                <Chip size="small" label={`Posts: ${filteredPosts.length}`} sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: '#fff' }} />
                <Chip size="small" label={`Verified Alumni: ${verifiedCount}`} sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: '#fff' }} />
                <Chip size="small" label={`Success Stories: ${successStoriesCount}`} sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: '#fff' }} />
                <Chip size="small" label={`Career Advice: ${adviceCount}`} sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: '#fff' }} />
              </Stack>
            </Box>
          </Box>
        </Box>

        <Box sx={{ display: 'flex', flexDirection: 'column', gap: { xs: 1.5, md: 2 } }}>
          {/* Composer */}
          {!isParentView && (
          <Card sx={{ ...elevatedSurfaceStyle(theme), ...interactiveLiftStyle(theme), mb: 1.25, borderRadius: 3 }}>
            <CardContent sx={{ p: { xs: 1.75, md: 2.25 }, '&:last-child': { pb: { xs: 1.75, md: 2.25 } } }}>
              <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1.5 }}>
                <Avatar sx={{ width: 48, height: 48, bgcolor: 'primary.main' }}>
                  <ForumIcon />
                </Avatar>
                <Box>
                  <Typography variant="subtitle1" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
                    Share with the alumni network
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.35 }}>
                    Ask, share, or highlight a win. Keep it short, specific, and useful.
                  </Typography>
                </Box>
              </Stack>

              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.15 }}>
                Tip: use Search + Sort below to scan posts quickly.
              </Typography>
              {location.pathname.startsWith('/alumni') && (
                <Button
                  variant="outlined"
                  size="small"
                  sx={{ mt: 1.25 }}
                  onClick={() => navigate('/alumni/posts')}
                >
                  Create a Post
                </Button>
              )}
            </CardContent>
          </Card>
          )}

            {/* Filters */}
            <Card sx={{ ...elevatedSurfaceStyle(theme), mb: 1.25, p: { xs: 1.25, md: 1.75 }, borderRadius: 3 }}>
              <Grid container spacing={2} alignItems="center">
                <Grid item xs={12} md={5}>
                  <TextField
                    fullWidth
                    placeholder="Search posts, authors, companies..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <SearchIcon />
                        </InputAdornment>
                      ),
                    }}
                  />
                </Grid>

                <Grid item xs={12} md={4}>
                  <FormControl fullWidth>
                    <InputLabel>Filter by Type</InputLabel>
                    <Select
                      value={filterType}
                      onChange={(e) => setFilterType(e.target.value)}
                      label="Filter by Type"
                    >
                      {quickFilters.map((item) => (
                        <MenuItem key={item.value} value={item.value}>{item.label}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>

                <Grid item xs={12} md={3}>
                  <FormControl fullWidth>
                    <InputLabel>Sort</InputLabel>
                    <Select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                      label="Sort"
                    >
                      <MenuItem value="latest">Latest</MenuItem>
                      <MenuItem value="popular">Most Liked</MenuItem>
                      <MenuItem value="mostViewed">Most Viewed</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>

                <Grid item xs={12}>
                  <Stack direction="row" spacing={1} justifyContent="flex-start" useFlexGap flexWrap="wrap">
                    <Chip
                      label={savedOnly ? 'Saved Only' : 'All Posts'}
                      color={savedOnly ? 'primary' : 'default'}
                      variant={savedOnly ? 'filled' : 'outlined'}
                      onClick={() => setSavedOnly((prev) => !prev)}
                    />
                    <Chip label={`Saved: ${savedPostIds.length}`} variant="outlined" />
                    <Chip label={`Showing: ${sortedPosts.length}`} variant="outlined" />
                  </Stack>
                </Grid>
              </Grid>
            </Card>

            {/* Posts */}
            {loading ? (
              <Box display="flex" justifyContent="center" py={5}>
                <CircularProgress />
              </Box>
            ) : filteredPosts.length === 0 ? (
              <Card>
                <CardContent sx={{ p: { xs: 2, md: 2.25 } }}>
                  <Typography variant="h6" textAlign="center" color="text.secondary" sx={{ mb: 1 }}>
                    {searchQuery || filterType !== 'all' 
                      ? 'No posts found matching your filters' 
                      : 'No alumni posts yet'}
                  </Typography>
                  {(searchQuery || filterType !== 'all' || savedOnly) && (
                    <Stack direction="row" justifyContent="center">
                      <Button
                        size="small"
                        onClick={() => {
                          setSearchQuery('');
                          setFilterType('all');
                          setSavedOnly(false);
                        }}
                      >
                        Reset Filters
                      </Button>
                    </Stack>
                  )}
                </CardContent>
              </Card>
            ) : (
              <>
                <Typography variant="body2" color="text.secondary" mb={1.25}>
                  Showing {paginatedPosts.length} of {sortedPosts.length} {sortedPosts.length === 1 ? 'post' : 'posts'}
                </Typography>

                <Grid container spacing={{ xs: 1.1, md: 1.35 }} alignItems="stretch">
                  {paginatedPosts.map((post) => (
                    <Grid item xs={12} key={post._id} sx={{ display: 'flex', width: '100%' }}>
                      {renderPostContent(post)}
                    </Grid>
                  ))}
                </Grid>

                {totalPages > 1 && (
                  <Box sx={{ mt: 2.5, display: 'flex', justifyContent: 'center' }}>
                    <Pagination
                      count={totalPages}
                      page={page}
                      onChange={(_, value) => setPage(value)}
                      color="primary"
                      shape="rounded"
                    />
                  </Box>
                )}
              </>
            )}
        </Box>
      </Box>

      <Snackbar
        open={toast.open}
        autoHideDuration={2200}
        onClose={() => setToast((prev) => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          severity={toast.severity}
          onClose={() => setToast((prev) => ({ ...prev, open: false }))}
          variant="filled"
          sx={{ width: '100%' }}
        >
          {toast.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default AlumniTalksPublic;
