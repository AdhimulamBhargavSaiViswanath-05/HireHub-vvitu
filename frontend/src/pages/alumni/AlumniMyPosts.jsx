import { useEffect, useMemo, useState } from 'react';
import { useTheme } from '@mui/material/styles';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  FormControl,
  Grid,
  IconButton,
  InputAdornment,
  InputLabel,
  MenuItem,
  Pagination,
  Select,
  Stack,
  TextField,
  Typography
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import ArticleIcon from '@mui/icons-material/Article';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import ThumbUpIcon from '@mui/icons-material/ThumbUp';
import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutline';
import SendIcon from '@mui/icons-material/Send';
import WorkIcon from '@mui/icons-material/Work';
import LightbulbIcon from '@mui/icons-material/Lightbulb';
import BusinessIcon from '@mui/icons-material/Business';
import EventIcon from '@mui/icons-material/Event';
import { format } from 'date-fns';
import {
  commentOnPost,
  deletePost,
  getMyPosts,
  likePost,
  replyToComment
} from '../../services/alumniService';
import { elevatedSurfaceStyle, heroSectionStyle, interactiveLiftStyle, pageBackgroundStyle } from '../../theme/designSystem';
import { useNavigate } from 'react-router-dom';

const typeOptions = [
  { value: 'all', label: 'All Types' },
  { value: 'career_advice', label: 'Career Advice' },
  { value: 'success_story', label: 'Success Story' },
  { value: 'industry_insights', label: 'Industry Insights' },
  { value: 'q_and_a', label: 'Q&A' }
];

const sortOptions = [
  { value: 'newest', label: 'Newest' },
  { value: 'mostViewed', label: 'Most Viewed' },
  { value: 'mostLiked', label: 'Most Liked' }
];

const POST_TYPE_CONFIG = {
  career_advice: { label: 'Career Advice', icon: <LightbulbIcon />, color: 'info' },
  success_story: { label: 'Success Story', icon: <WorkIcon />, color: 'success' },
  industry_insights: { label: 'Industry Insights', icon: <BusinessIcon />, color: 'warning' },
  q_and_a: { label: 'Q&A', icon: <EventIcon />, color: 'error' }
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

const AlumniMyPosts = () => {
  const theme = useTheme();
  const navigate = useNavigate();
  const [posts, setPosts] = useState([]);
  const [search, setSearch] = useState('');
  const [postType, setPostType] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState({});
  const [commentsExpanded, setCommentsExpanded] = useState({});
  const [commentDrafts, setCommentDrafts] = useState({});
  const [replyDrafts, setReplyDrafts] = useState({});

  const fetchPosts = async () => {
    setLoading(true);
    try {
      const data = await getMyPosts();
      setPosts(data.posts || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, []);

  useEffect(() => {
    setPage(1);
  }, [search, postType, sortBy]);

  const filteredSortedPosts = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    let result = posts.filter((post) => {
      const typeMatch = postType === 'all' || post.postType === postType;
      const textBody = [
        post.content,
        post.topic,
        post.advice,
        post.story,
        post.question,
        post.answer,
        post.industry,
        post.insights,
        post.createdAt ? format(new Date(post.createdAt), 'yyyy-MM-dd') : ''
      ].join(' ').toLowerCase();
      const searchMatch = !normalizedSearch || textBody.includes(normalizedSearch);
      return typeMatch && searchMatch;
    });

    if (sortBy === 'mostViewed') {
      result = result.sort((a, b) => Number(b.views || 0) - Number(a.views || 0));
    } else if (sortBy === 'mostLiked') {
      result = result.sort((a, b) => Number(b.likes || 0) - Number(a.likes || 0));
    } else {
      result = result.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
    }

    return result;
  }, [posts, postType, search, sortBy]);

  const stats = useMemo(() => ({
    totalPosts: filteredSortedPosts.length,
    totalViews: filteredSortedPosts.reduce((sum, post) => sum + Number(post.views || 0), 0),
    totalLikes: filteredSortedPosts.reduce((sum, post) => sum + Number(post.likes || 0), 0)
  }), [filteredSortedPosts]);

  const pageSize = 10;
  const totalPages = Math.max(1, Math.ceil(filteredSortedPosts.length / pageSize));
  const paginatedPosts = filteredSortedPosts.slice((page - 1) * pageSize, page * pageSize);

  const handleLike = async (postId) => {
    const backup = posts;
    setPosts((prev) => prev.map((p) => (
      p._id === postId
        ? { ...p, __liked: !p.__liked, likes: Math.max(0, Number(p.likes || 0) + (p.__liked ? -1 : 1)) }
        : p
    )));
    try {
      await likePost(postId);
    } catch {
      setPosts(backup);
    }
  };

  const handleComment = async (postId) => {
    const value = (commentDrafts[postId] || '').trim();
    if (!value) return;
    await commentOnPost(postId, value);
    setCommentDrafts((prev) => ({ ...prev, [postId]: '' }));
    fetchPosts();
    setCommentsExpanded((prev) => ({ ...prev, [postId]: true }));
  };

  const handleReply = async (postId, commentId) => {
    const key = `${postId}-${commentId}`;
    const value = (replyDrafts[key] || '').trim();
    if (!value) return;
    await replyToComment(postId, commentId, value);
    setReplyDrafts((prev) => ({ ...prev, [key]: '' }));
    fetchPosts();
    setCommentsExpanded((prev) => ({ ...prev, [postId]: true }));
  };

  const handleDelete = async (postId) => {
    await deletePost(postId);
    fetchPosts();
  };

  const handleEdit = (post) => {
    navigate('/alumni/posts', {
      state: {
        editPost: post,
        fromMyPosts: true
      }
    });
  };

  if (loading) {
    return <Box sx={{ py: 8, textAlign: 'center' }}><Typography>Loading posts...</Typography></Box>;
  }

  return (
    <Box sx={{ ...pageBackgroundStyle(theme), py: { xs: 1, md: 1.75 } }}>
      <Box sx={{ maxWidth: 1280, mx: 'auto', px: { xs: 1.5, md: 2.5 } }}>
        <Box sx={heroSectionStyle(theme)}>
          <Box sx={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', gap: 3, flexWrap: 'wrap' }}>
            <Box
              sx={{
                width: { xs: 64, md: 80 },
                height: { xs: 64, md: 80 },
                borderRadius: '50%',
                background: theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.2)' : 'rgba(255, 255, 255, 0.25)',
                backdropFilter: 'blur(10px)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: theme.palette.mode === 'dark' ? '2px solid rgba(96, 165, 250, 0.3)' : '2px solid rgba(255, 255, 255, 0.3)'
              }}
            >
              <ArticleIcon sx={{ fontSize: 40, color: '#fff' }} />
            </Box>
            <Box sx={{ flex: 1 }}>
              <Typography variant="h4" fontWeight={700} sx={{ color: '#fff' }}>My Posts</Typography>
              <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.9)' }}>
                Search, filter, and manage your posts with analytics-ready engagement insights.
              </Typography>
              <Stack direction="row" spacing={1} sx={{ mt: 1.5 }}>
                <Chip size="small" label={`Posts: ${stats.totalPosts}`} sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: '#fff' }} />
                <Chip size="small" label={`Views: ${stats.totalViews}`} sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: '#fff' }} />
                <Chip size="small" label={`Likes: ${stats.totalLikes}`} sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: '#fff' }} />
              </Stack>
            </Box>
          </Box>
        </Box>

        <Card sx={{ ...elevatedSurfaceStyle(theme), mb: 2 }}>
          <CardContent>
            <Grid container spacing={1.2}>
              <Grid item xs={12} md={4.5}>
                <TextField
                  fullWidth
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by content, type, or date"
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment>
                    )
                  }}
                />
              </Grid>
              <Grid item xs={12} md={3.5}>
                <FormControl fullWidth>
                  <InputLabel>Post Type</InputLabel>
                  <Select value={postType} label="Post Type" onChange={(e) => setPostType(e.target.value)}>
                    {typeOptions.map((opt) => <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>)}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} md={4}>
                <FormControl fullWidth>
                  <InputLabel>Sort By</InputLabel>
                  <Select value={sortBy} label="Sort By" onChange={(e) => setSortBy(e.target.value)}>
                    {sortOptions.map((opt) => <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>)}
                  </Select>
                </FormControl>
              </Grid>
            </Grid>
          </CardContent>
        </Card>

        {paginatedPosts.length === 0 ? (
          <Alert severity="info">No posts match your filters.</Alert>
        ) : (
          <Stack spacing={1.35}>
            {paginatedPosts.map((post) => {
              const config = POST_TYPE_CONFIG[post.postType] || { label: post.postType || 'Post', icon: <ArticleIcon />, color: 'primary' };
              const body = post.content || post.advice || post.story || post.insights || post.answer || '';
              const previewText = expanded[post._id] ? body : String(body || '').slice(0, 240);
              const isTrimmed = String(body || '').length > 240;
              const comments = Array.isArray(post.comments) ? post.comments : [];
              const showAllComments = !!commentsExpanded[post._id];
              const visibleComments = showAllComments ? comments : comments.slice(0, 3);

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
                <Card key={post._id} sx={{ ...elevatedSurfaceStyle(theme), ...interactiveLiftStyle(theme), borderRadius: 3 }}>
                  <CardContent sx={{ p: { xs: 1.75, md: 2 }, '&:last-child': { pb: { xs: 1.75, md: 2 } } }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={2} mb={1.75}>
                      <Stack direction="row" spacing={2} alignItems="center" sx={{ minWidth: 0, flex: 1 }}>
                        <Avatar src={post.authorPhoto || undefined} sx={{ width: 42, height: 42, bgcolor: `${config.color}.main` }}>{String(post.authorName || 'A').slice(0, 1)}</Avatar>
                        <Box sx={{ minWidth: 0, flex: 1 }}>
                          <Typography variant="subtitle1" fontWeight={700} noWrap>{post.authorName || 'Alumni'}</Typography>
                          <Typography variant="body2" color="text.secondary" noWrap>
                            {[post.authorPosition, post.authorCompany].filter(Boolean).join(' • ') || 'Alumni'}
                          </Typography>
                        </Box>
                      </Stack>
                      <Stack direction="row" spacing={0.25}>
                        <IconButton size="small" onClick={() => handleEdit(post)}><EditIcon fontSize="small" /></IconButton>
                        <IconButton size="small" color="error" onClick={() => handleDelete(post._id)}><DeleteIcon fontSize="small" /></IconButton>
                      </Stack>
                    </Stack>

                    <Chip size="small" icon={config.icon} color={config.color} label={config.label} sx={{ mb: 1.2 }} />

                    <Typography variant="h6" fontWeight="bold" gutterBottom sx={{ lineHeight: 1.22, fontSize: { xs: '1.03rem', md: '1.12rem' } }}>
                      {post.topic || post.question || post.industry || post.currentCompany || 'Alumni Post'}
                    </Typography>

                    <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" sx={{ mb: 1.1 }}>
                      {post.topic && <Chip size="small" variant="outlined" label={post.topic} />}
                      {post.industry && <Chip size="small" variant="outlined" label={post.industry} />}
                      {post.question && <Chip size="small" variant="outlined" label="Question" />}
                    </Stack>

                    <Box
                      sx={{
                        '& p': { my: 0.5 },
                        '& ul': { pl: 2.5, my: 0.5 },
                        '& li': { my: 0.2 },
                        '& a': { color: 'primary.main' }
                      }}
                      dangerouslySetInnerHTML={{ __html: markdownToHtml(previewText) }}
                    />
                    {isTrimmed && (
                      <Button size="small" sx={{ mt: 0.4, p: 0, minWidth: 0, textTransform: 'none' }} onClick={() => setExpanded((prev) => ({ ...prev, [post._id]: !prev[post._id] }))}>
                        {expanded[post._id] ? 'Read less' : 'Read more'}
                      </Button>
                    )}

                    {Array.isArray(post.mediaLinks) && post.mediaLinks.length > 0 && (
                      <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" sx={{ mt: 1 }}>
                        {post.mediaLinks.slice(0, 4).map((link, idx) => (
                          <Box key={`${post._id}-${idx}`} component="img" src={link} alt={`media-${idx}`} sx={{ width: { xs: '100%', sm: 180 }, height: 130, objectFit: 'cover', borderRadius: 1.2 }} />
                        ))}
                      </Stack>
                    )}

                    <Divider sx={{ my: 1.2 }} />
                    <Stack direction="row" spacing={1.2} alignItems="center">
                      <Button size="small" startIcon={<ThumbUpIcon />} onClick={() => handleLike(post._id)}>{post.__liked ? 'Unlike' : 'Like'}</Button>
                      <Typography variant="caption" color="text.secondary">{post.likes || 0} likes</Typography>
                      {Array.isArray(post.likeUsers) && post.likeUsers.length > 0 && (
                        <Typography variant="caption" color="text.secondary">
                          Liked by {post.likeUsers.slice(0, 2).map((u) => u.userName).join(', ')}{post.likeUsers.length > 2 ? ` +${post.likeUsers.length - 2}` : ''}
                        </Typography>
                      )}
                      <Button size="small" startIcon={<ChatBubbleOutlineIcon />} onClick={() => setCommentsExpanded((prev) => ({ ...prev, [post._id]: !prev[post._id] }))}>Comments</Button>
                      <Typography variant="caption" color="text.secondary">{post.commentsCount || comments.length || 0}</Typography>
                      <Typography variant="caption" color="text.secondary">{post.views || 0} views</Typography>
                      <Typography variant="caption" color="text.secondary">{post.createdAt ? format(new Date(post.createdAt), 'MMM dd, yyyy') : ''}</Typography>
                    </Stack>

                    {!!commentsExpanded[post._id] && (
                      <Stack spacing={1} sx={{ mt: 1 }}>
                        {visibleComments.map((c) => (
                          <Card key={c.id || c.createdAt} variant="outlined" sx={{ p: 1.1, borderRadius: 2 }}>
                            <Typography variant="subtitle2">{c.userName || 'User'}</Typography>
                            <Typography variant="body2">{c.comment}</Typography>
                            <Stack spacing={0.4} sx={{ mt: 0.6, pl: 1, borderLeft: '2px solid', borderColor: 'divider' }}>
                              {(c.replies || []).map((r) => (
                                <Typography key={r.id || r.createdAt} variant="caption"><strong>{r.userName || 'User'}:</strong> {r.reply}</Typography>
                              ))}
                            </Stack>
                            <Stack direction="row" spacing={0.8} sx={{ mt: 0.8 }}>
                              <TextField
                                size="small"
                                fullWidth
                                placeholder="Reply to this comment"
                                value={replyDrafts[`${post._id}-${c.id}`] || ''}
                                onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [`${post._id}-${c.id}`]: e.target.value }))}
                              />
                              <IconButton color="primary" onClick={() => handleReply(post._id, c.id)}><SendIcon fontSize="small" /></IconButton>
                            </Stack>
                          </Card>
                        ))}
                        {comments.length > 3 && (
                          <Button size="small" onClick={() => setCommentsExpanded((prev) => ({ ...prev, [post._id]: !prev[post._id] }))}>
                            {showAllComments ? 'Show less comments' : 'View all comments'}
                          </Button>
                        )}
                        <Stack direction="row" spacing={1}>
                          <TextField
                            size="small"
                            fullWidth
                            placeholder="Add comment"
                            value={commentDrafts[post._id] || ''}
                            onChange={(e) => setCommentDrafts((prev) => ({ ...prev, [post._id]: e.target.value }))}
                          />
                          <Button variant="contained" onClick={() => handleComment(post._id)}>Post</Button>
                        </Stack>
                      </Stack>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </Stack>
        )}

        {totalPages > 1 && (
          <Stack sx={{ mt: 2 }} alignItems="center">
            <Pagination page={page} count={totalPages} onChange={(_, value) => setPage(value)} color="primary" />
          </Stack>
        )}
      </Box>
    </Box>
  );
};

export default AlumniMyPosts;
