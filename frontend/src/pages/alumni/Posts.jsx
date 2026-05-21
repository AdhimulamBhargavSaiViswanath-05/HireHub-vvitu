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
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  Grid,
  IconButton,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
  useMediaQuery
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import AddCircleIcon from '@mui/icons-material/AddCircle';
import ArticleIcon from '@mui/icons-material/Article';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import EventIcon from '@mui/icons-material/Event';
import FormatBoldIcon from '@mui/icons-material/FormatBold';
import FormatItalicIcon from '@mui/icons-material/FormatItalic';
import FormatListBulletedIcon from '@mui/icons-material/FormatListBulleted';
import LightbulbIcon from '@mui/icons-material/Lightbulb';
import BusinessIcon from '@mui/icons-material/Business';
import WorkIcon from '@mui/icons-material/Work';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import { useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import {
  getMyPosts,
  createPost,
  updatePost,
  deletePost
} from '../../services/alumniService';
import { elevatedSurfaceStyle, heroSectionStyle, interactiveLiftStyle, pageBackgroundStyle } from '../../theme/designSystem';

const POST_TYPE_OPTIONS = [
  { value: 'career_advice', label: 'Career Advice', icon: <LightbulbIcon />, color: 'info' },
  { value: 'success_story', label: 'Success Story', icon: <WorkIcon />, color: 'success' },
  { value: 'industry_insights', label: 'Industry Insights', icon: <BusinessIcon />, color: 'warning' },
  { value: 'q_and_a', label: 'Q&A', icon: <EventIcon />, color: 'error' }
];

const createInitialFormData = () => ({
  title: '',
  postType: '',
  topic: '',
  advice: '',
  currentCompany: '',
  currentPosition: '',
  salary: '',
  story: '',
  keyLearnings: '',
  industry: '',
  trends: '',
  skills: '',
  insights: '',
  futureOutlook: '',
  question: '',
  answer: '',
  tags: '',
  content: '',
  mentions: '',
  uploadedImages: [],
  referenceLink: ''
});

const DRAFT_STORAGE_KEY = 'alumni_create_post_draft_v1';
const DRAFT_POST_ID_KEY = 'alumni_create_post_draft_id_v1';

const normalizePostToForm = (post) => ({
  title: post.topic || post.question || post.industry || '',
  postType: post.postType || '',
  topic: post.topic || '',
  advice: post.advice || '',
  currentCompany: post.currentCompany || '',
  currentPosition: post.currentPosition || '',
  salary: post.salary || '',
  story: post.story || '',
  keyLearnings: Array.isArray(post.keyLearnings) ? post.keyLearnings.join(', ') : '',
  industry: post.industry || '',
  trends: Array.isArray(post.trends) ? post.trends.join(', ') : '',
  skills: Array.isArray(post.skills) ? post.skills.join(', ') : '',
  insights: post.insights || '',
  futureOutlook: post.futureOutlook || '',
  question: post.question || '',
  answer: post.answer || '',
  tags: Array.isArray(post.tags) ? post.tags.join(', ') : '',
  content: post.content || '',
  mentions: Array.isArray(post.mentions) ? post.mentions.join(', ') : '',
  uploadedImages: Array.isArray(post.mediaLinks) ? post.mediaLinks : [],
  referenceLink: post.referenceLink || ''
});

const AlumniPosts = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const location = useLocation();
  const navigate = useNavigate();
  const isMyPosts = location.pathname.includes('my-posts');

  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openDialog, setOpenDialog] = useState(false);
  const [editingPost, setEditingPost] = useState(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [postToDelete, setPostToDelete] = useState(null);
  const [formData, setFormData] = useState(createInitialFormData());
  const [imageUploadError, setImageUploadError] = useState('');
  const [validationTouched, setValidationTouched] = useState(false);
  const [lastDraftSavedAt, setLastDraftSavedAt] = useState('');
  const [restoredDraft, setRestoredDraft] = useState(false);
  const [submittedDraftPostId, setSubmittedDraftPostId] = useState('');

  const stats = useMemo(() => {
    const totalPosts = Array.isArray(posts) ? posts.length : 0;
    const totalViews = Array.isArray(posts)
      ? posts.reduce((sum, post) => {
          const views = parseInt(post?.views, 10) || 0;
          return sum + Math.max(0, views);
        }, 0)
      : 0;
    const totalLikes = Array.isArray(posts)
      ? posts.reduce((sum, post) => {
          const likes = parseInt(post?.likes, 10) || 0;
          return sum + Math.max(0, likes);
        }, 0)
      : 0;
    return { totalPosts, totalViews, totalLikes };
  }, [posts]);

  useEffect(() => {
    fetchMyPosts();
  }, [isMyPosts]);

  // Do not auto-restore old drafts when opening Create Post.
  // Draft loading is only triggered by explicit edit navigation from My Posts.

  useEffect(() => {
    if (isMyPosts) return;
    const editPostFromState = location.state?.editPost;
    if (!editPostFromState?._id) return;

    const normalized = normalizePostToForm(editPostFromState);
    setFormData(normalized);
    setSubmittedDraftPostId(editPostFromState._id);
    setRestoredDraft(true);
    setValidationTouched(false);
    localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(normalized));
    localStorage.setItem(DRAFT_POST_ID_KEY, editPostFromState._id);

    navigate(location.pathname, { replace: true, state: {} });
  }, [isMyPosts, location.pathname, location.state, navigate]);

  useEffect(() => {
    if (isMyPosts) return;
    const hasContent = Object.values(formData).some((value) => {
      if (Array.isArray(value)) return value.length > 0;
      return String(value || '').trim().length > 0;
    });
    if (!hasContent) return;

    const timer = setTimeout(() => {
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(formData));
      if (submittedDraftPostId) {
        localStorage.setItem(DRAFT_POST_ID_KEY, submittedDraftPostId);
      }
      setLastDraftSavedAt(new Date().toISOString());
    }, 600);

    return () => clearTimeout(timer);
  }, [formData, isMyPosts, submittedDraftPostId]);

  const getValidationIssues = () => {
    const issues = [];
    if (!formData.postType) issues.push('Post type is required');
    if (!formData.title && formData.postType !== 'success_story') issues.push('Post title is required');
    if (formData.postType === 'career_advice' && !(formData.topic || formData.title)) issues.push('Career advice topic is required');
    if (formData.postType === 'career_advice' && !(formData.advice || formData.content)) issues.push('Career advice content is required');
    if (formData.postType === 'success_story' && !formData.currentCompany) issues.push('Current company is required');
    if (formData.postType === 'success_story' && !(formData.story || formData.content)) issues.push('Success story content is required');
    if (formData.postType === 'industry_insights' && !formData.industry) issues.push('Industry is required');
    if (formData.postType === 'industry_insights' && !(formData.insights || formData.content)) issues.push('Insights content is required');
    if (formData.postType === 'q_and_a' && !(formData.question || formData.title)) issues.push('Question is required');
    if (formData.postType === 'q_and_a' && !(formData.answer || formData.content)) issues.push('Answer content is required');
    return issues;
  };

  const fetchMyPosts = async () => {
    try {
      setLoading(true);
      const data = await getMyPosts();
      setPosts(data.posts || []);
    } catch (err) {
      console.error('Failed to fetch posts:', err);
      toast.error('Failed to load your posts');
    } finally {
      setLoading(false);
    }
  };

  const getAvatarFallback = (name) => {
    const value = String(name || 'Alumni').trim();
    const parts = value.split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'A';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0] || 'A'}${parts[parts.length - 1][0] || ''}`.toUpperCase();
  };

  const updateField = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const appendRichToken = (token) => {
    setFormData((prev) => ({
      ...prev,
      content: `${prev.content || ''}${prev.content ? '\n' : ''}${token}`
    }));
  };

  const buildPayload = () => {
    const tags = formData.tags.split(',').map((item) => item.trim()).filter(Boolean);
    const mentions = formData.mentions.split(',').map((item) => item.trim()).filter(Boolean);

    const payload = {
      postType: formData.postType,
      tags,
      content: formData.content,
      mentions,
      mediaLinks: Array.isArray(formData.uploadedImages) ? formData.uploadedImages : [],
      referenceLink: formData.referenceLink || null,
      topic: formData.topic || formData.title || undefined
    };

    if (formData.postType === 'career_advice') {
      payload.topic = formData.topic || formData.title;
      payload.advice = formData.advice || formData.content;
    } else if (formData.postType === 'success_story') {
      payload.currentCompany = formData.currentCompany;
      payload.currentPosition = formData.currentPosition;
      payload.salary = formData.salary;
      payload.story = formData.story || formData.content;
      payload.keyLearnings = formData.keyLearnings.split(',').map((s) => s.trim()).filter(Boolean);
    } else if (formData.postType === 'industry_insights') {
      payload.industry = formData.industry;
      payload.trends = formData.trends.split(',').map((s) => s.trim()).filter(Boolean);
      payload.skills = formData.skills.split(',').map((s) => s.trim()).filter(Boolean);
      payload.insights = formData.insights || formData.content;
      payload.futureOutlook = formData.futureOutlook;
    } else if (formData.postType === 'q_and_a') {
      payload.question = formData.question || formData.title;
      payload.answer = formData.answer || formData.content;
    }

    return payload;
  };

  const validateForm = () => {
    setValidationTouched(true);
    if (!formData.postType) {
      toast.error('Select a post type');
      return false;
    }
    if (!formData.title && formData.postType !== 'success_story') {
      toast.error('Add a post title');
      return false;
    }

    if (formData.postType === 'career_advice' && (!(formData.topic || formData.title) || !(formData.advice || formData.content))) {
      toast.error('Career advice needs a topic and content');
      return false;
    }
    if (formData.postType === 'success_story' && (!formData.currentCompany || !(formData.story || formData.content))) {
      toast.error('Success story needs current company and story');
      return false;
    }
    if (formData.postType === 'industry_insights' && (!formData.industry || !(formData.insights || formData.content))) {
      toast.error('Industry insights need industry and insights');
      return false;
    }
    if (formData.postType === 'q_and_a' && (!(formData.question || formData.title) || !(formData.answer || formData.content))) {
      toast.error('Q&A needs question and answer');
      return false;
    }

    return true;
  };

  const handleCreateSubmit = async () => {
    if (!validateForm()) return;

    try {
      await createPost(buildPayload());
      toast.success('Post published successfully');
      localStorage.removeItem(DRAFT_STORAGE_KEY);
      localStorage.removeItem(DRAFT_POST_ID_KEY);
      setSubmittedDraftPostId('');
      setFormData(createInitialFormData());
      setValidationTouched(false);
      setRestoredDraft(false);
      setLastDraftSavedAt('');
      fetchMyPosts();
      navigate('/alumni/my-posts');
    } catch (err) {
      console.error('Failed to create post:', err);
      toast.error(err.message || 'Failed to create post');
    }
  };

  const handleUpdateSubmittedDraft = async () => {
    if (!submittedDraftPostId) {
      toast.error('No submitted draft available to update');
      return;
    }
    if (!validateForm()) return;

    try {
      await updatePost(submittedDraftPostId, buildPayload());
      toast.success('Post updated successfully');
      localStorage.removeItem(DRAFT_STORAGE_KEY);
      localStorage.removeItem(DRAFT_POST_ID_KEY);
      setSubmittedDraftPostId('');
      setFormData(createInitialFormData());
      setRestoredDraft(false);
      setValidationTouched(false);
      fetchMyPosts();
      navigate('/alumni/my-posts');
    } catch (err) {
      console.error('Failed to update submitted draft:', err);
      toast.error(err.message || 'Failed to update post');
    }
  };

  const handleOpenEdit = (post) => {
    setEditingPost(post);
    setFormData(normalizePostToForm(post));
    setOpenDialog(true);
  };

  const handleUpdateSubmit = async () => {
    if (!editingPost?._id) return;
    if (!validateForm()) return;

    try {
      await updatePost(editingPost._id, buildPayload());
      toast.success('Post updated');
      setOpenDialog(false);
      setEditingPost(null);
      setFormData(createInitialFormData());
      fetchMyPosts();
    } catch (err) {
      console.error('Failed to update post:', err);
      toast.error(err.message || 'Failed to update post');
    }
  };

  const handleDeleteClick = (post) => {
    setPostToDelete(post);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!postToDelete?._id) {
      setDeleteDialogOpen(false);
      return;
    }

    try {
      await deletePost(postToDelete._id);
      toast.success('Post deleted');
      setDeleteDialogOpen(false);
      setPostToDelete(null);
      fetchMyPosts();
    } catch (err) {
      console.error('Failed to delete post:', err);
      toast.error('Failed to delete post');
    }
  };

  const handleImageUpload = (event) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    setImageUploadError('');
    const newImages = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];

      // Validate file type
      if (!file.type.startsWith('image/')) {
        setImageUploadError('Only image files are allowed');
        continue;
      }

      // Validate file size (5MB max)
      if (file.size > 5 * 1024 * 1024) {
        setImageUploadError('Image size must be less than 5MB');
        continue;
      }

      // Convert to data URL for preview/storage
      const reader = new FileReader();
      reader.onload = (e) => {
        setFormData((prev) => ({
          ...prev,
          uploadedImages: [...(prev.uploadedImages || []), e.target.result]
        }));
        toast.success(`Image "${file.name}" uploaded`);
      };
      reader.readAsDataURL(file);
    }
  };

  const removeImage = (index) => {
    setFormData((prev) => ({
      ...prev,
      uploadedImages: prev.uploadedImages.filter((_, i) => i !== index)
    }));
    toast.success('Image removed');
  };

  const renderTypeSpecificFields = () => (
    <>
      {formData.postType === 'career_advice' && (
        <>
          <TextField
            label="Topic"
            fullWidth
            value={formData.topic}
            onChange={(e) => updateField('topic', e.target.value)}
            placeholder="e.g., Transitioning to Product Management"
          />
          <TextField
            label="Advice Notes"
            fullWidth
            multiline
            rows={4}
            value={formData.advice}
            onChange={(e) => updateField('advice', e.target.value)}
            placeholder="Write specific guidance, outcomes, and practical steps"
          />
        </>
      )}

      {formData.postType === 'success_story' && (
        <>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <TextField
                label="Current Company"
                fullWidth
                value={formData.currentCompany}
                onChange={(e) => updateField('currentCompany', e.target.value)}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                label="Current Position"
                fullWidth
                value={formData.currentPosition}
                onChange={(e) => updateField('currentPosition', e.target.value)}
              />
            </Grid>
          </Grid>
          <TextField
            label="Compensation (optional)"
            fullWidth
            value={formData.salary}
            onChange={(e) => updateField('salary', e.target.value)}
            placeholder="e.g., ₹35 LPA"
          />
          <TextField
            label="Story Notes"
            fullWidth
            multiline
            rows={4}
            value={formData.story}
            onChange={(e) => updateField('story', e.target.value)}
            placeholder="Describe your path, key decisions, and outcomes"
          />
          <TextField
            label="Key Learnings (comma-separated)"
            fullWidth
            value={formData.keyLearnings}
            onChange={(e) => updateField('keyLearnings', e.target.value)}
          />
        </>
      )}

      {formData.postType === 'industry_insights' && (
        <>
          <TextField
            label="Industry"
            fullWidth
            value={formData.industry}
            onChange={(e) => updateField('industry', e.target.value)}
            placeholder="e.g., AI, Cloud, Product"
          />
          <TextField
            label="Insights Notes"
            fullWidth
            multiline
            rows={4}
            value={formData.insights}
            onChange={(e) => updateField('insights', e.target.value)}
          />
          <TextField
            label="Trends (comma-separated)"
            fullWidth
            value={formData.trends}
            onChange={(e) => updateField('trends', e.target.value)}
          />
          <TextField
            label="Skills (comma-separated)"
            fullWidth
            value={formData.skills}
            onChange={(e) => updateField('skills', e.target.value)}
          />
          <TextField
            label="Future Outlook"
            fullWidth
            multiline
            rows={3}
            value={formData.futureOutlook}
            onChange={(e) => updateField('futureOutlook', e.target.value)}
          />
        </>
      )}

      {formData.postType === 'q_and_a' && (
        <>
          <TextField
            label="Question"
            fullWidth
            value={formData.question}
            onChange={(e) => updateField('question', e.target.value)}
            placeholder="What should students know about this topic?"
          />
          <TextField
            label="Answer Notes"
            fullWidth
            multiline
            rows={4}
            value={formData.answer}
            onChange={(e) => updateField('answer', e.target.value)}
          />
        </>
      )}
    </>
  );

  const renderAdvancedFields = () => (
    <>
      <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" sx={{ mt: 0.5 }}>
        <Chip icon={<FormatBoldIcon />} label="Bold" size="small" onClick={() => appendRichToken('**bold text**')} />
        <Chip icon={<FormatItalicIcon />} label="Italic" size="small" onClick={() => appendRichToken('*italic text*')} />
        <Chip icon={<FormatListBulletedIcon />} label="Bullet" size="small" onClick={() => appendRichToken('- bullet point')} />
      </Stack>
      <TextField
        label="Rich Content"
        fullWidth
        multiline
        rows={6}
        value={formData.content}
        onChange={(e) => updateField('content', e.target.value)}
        placeholder="Write your post in detail. You can use simple markdown-style formatting."
      />
      <TextField
        label="Mentions (comma-separated)"
        fullWidth
        value={formData.mentions}
        onChange={(e) => updateField('mentions', e.target.value)}
        placeholder="@mentor1, @hiring_manager"
      />
      
      {/* Image Upload Section */}
      <Box>
        <Typography variant="subtitle2" sx={{ mb: 1 }}>Upload Images</Typography>
        <input
          accept="image/*"
          style={{ display: 'none' }}
          id="image-upload-input"
          multiple
          type="file"
          onChange={handleImageUpload}
        />
        <label htmlFor="image-upload-input" style={{ display: 'block' }}>
          <Button
            variant="outlined"
            component="span"
            startIcon={<CloudUploadIcon />}
            fullWidth
            sx={{ mb: 1.5 }}
          >
            Click to Upload Images
          </Button>
        </label>
        {imageUploadError && (
          <Alert severity="error" sx={{ mb: 1.5 }}>
            {imageUploadError}
          </Alert>
        )}
        {Array.isArray(formData.uploadedImages) && formData.uploadedImages.length > 0 && (
          <Stack spacing={1} sx={{ mb: 2 }}>
            <Typography variant="caption" color="text.secondary">
              {formData.uploadedImages.length} image(s) added
            </Typography>
            <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
              {formData.uploadedImages.map((img, idx) => (
                <Box
                  key={idx}
                  sx={{
                    position: 'relative',
                    width: 80,
                    height: 80,
                    borderRadius: 1,
                    overflow: 'hidden',
                    border: '1px solid',
                    borderColor: 'divider'
                  }}
                >
                  <img
                    src={img}
                    alt={`preview-${idx}`}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover'
                    }}
                  />
                  <IconButton
                    size="small"
                    onClick={() => removeImage(idx)}
                    sx={{
                      position: 'absolute',
                      top: -8,
                      right: -8,
                      bgcolor: 'rgba(0,0,0,0.6)',
                      color: 'white',
                      '&:hover': { bgcolor: 'rgba(0,0,0,0.8)' }
                    }}
                  >
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                </Box>
              ))}
            </Stack>
          </Stack>
        )}
      </Box>

      <TextField
        label="Reference Link"
        fullWidth
        value={formData.referenceLink}
        onChange={(e) => updateField('referenceLink', e.target.value)}
        placeholder="https://example.com"
      />
    </>
  );

  const renderPostForm = () => (
    <Stack spacing={2.25}>
      <TextField
        label="Post Title"
        fullWidth
        required={formData.postType !== 'success_story'}
        value={formData.title}
        onChange={(e) => updateField('title', e.target.value)}
        placeholder="Give your post a clear, scannable title"
        error={validationTouched && !formData.title && formData.postType !== 'success_story'}
        helperText={validationTouched && !formData.title && formData.postType !== 'success_story' ? 'Post title is required' : ''}
      />

      <FormControl fullWidth required error={validationTouched && !formData.postType}>
        <InputLabel>Post Type</InputLabel>
        <Select
          value={formData.postType}
          label="Post Type"
          onChange={(e) => updateField('postType', e.target.value)}
        >
          {POST_TYPE_OPTIONS.map((opt) => (
            <MenuItem key={opt.value} value={opt.value}>
              <Stack direction="row" spacing={1} alignItems="center">
                {opt.icon}
                <span>{opt.label}</span>
              </Stack>
            </MenuItem>
          ))}
        </Select>
      </FormControl>

      {validationTouched && getValidationIssues().length > 0 && (
        <Alert severity="warning">
          {getValidationIssues()[0]}
        </Alert>
      )}

      {renderTypeSpecificFields()}
      {renderAdvancedFields()}

      <TextField
        label="Tags (comma-separated)"
        fullWidth
        value={formData.tags}
        onChange={(e) => updateField('tags', e.target.value)}
        placeholder="career, placements, interview, mentorship"
      />
    </Stack>
  );

  const getPostTypeConfig = (type) => {
    return POST_TYPE_OPTIONS.find((opt) => opt.value === type) || POST_TYPE_OPTIONS[0];
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh' }}>
        <CircularProgress />
      </Box>
    );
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
              {isMyPosts ? <ArticleIcon sx={{ fontSize: 40, color: '#fff' }} /> : <AddCircleIcon sx={{ fontSize: 40, color: '#fff' }} />}
            </Box>
            <Box sx={{ flex: 1 }}>
              <Typography variant="h4" fontWeight="bold" gutterBottom sx={{ color: '#fff' }}>
                {isMyPosts ? 'My Posts' : 'Create Post'}
              </Typography>
              <Typography variant="body1" sx={{ opacity: 0.9, color: '#fff' }}>
                {isMyPosts
                  ? 'Review and manage your posts in a feed-style layout'
                  : 'Compose and publish a rich alumni post with media and references'}
              </Typography>
              <Stack direction="row" spacing={1} sx={{ mt: 1.25 }} useFlexGap flexWrap="wrap">
                <Chip size="small" label={`Posts: ${stats.totalPosts}`} sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: '#fff' }} />
                <Chip size="small" label={`Views: ${stats.totalViews}`} sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: '#fff' }} />
                <Chip size="small" label={`Likes: ${stats.totalLikes}`} sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: '#fff' }} />
              </Stack>
            </Box>
          </Box>
        </Box>

        {!isMyPosts && (
          <Card sx={{ ...elevatedSurfaceStyle(theme), mb: 2 }}>
            <CardContent sx={{ p: { xs: 2, md: 2.5 } }}>
              <Typography variant="h6" fontWeight={700} sx={{ mb: 1.5 }}>
                Post Creation Form
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Complete required fields and use advanced sections for richer posts.
              </Typography>

              <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" sx={{ mb: 1.5 }}>
                {restoredDraft && <Chip size="small" color="info" label="Draft restored" />}
                {lastDraftSavedAt && (
                  <Chip
                    size="small"
                    variant="outlined"
                    label={`Last saved ${format(new Date(lastDraftSavedAt), 'hh:mm a')}`}
                  />
                )}
              </Stack>

              {renderPostForm()}

              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25} sx={{ mt: 2.5 }}>
                <Button
                  variant="contained"
                  startIcon={<AddIcon />}
                  onClick={submittedDraftPostId ? handleUpdateSubmittedDraft : handleCreateSubmit}
                >
                  {submittedDraftPostId ? 'Update Submitted Post' : 'Publish Post'}
                </Button>
                <Button
                  variant="outlined"
                  onClick={() => {
                    setFormData(createInitialFormData());
                    setValidationTouched(false);
                    setRestoredDraft(false);
                    setLastDraftSavedAt('');
                    setSubmittedDraftPostId('');
                    localStorage.removeItem(DRAFT_STORAGE_KEY);
                    localStorage.removeItem(DRAFT_POST_ID_KEY);
                  }}
                >
                  Reset Form
                </Button>
                {submittedDraftPostId && (
                  <Button
                    variant="text"
                    onClick={() => {
                      setSubmittedDraftPostId('');
                      localStorage.removeItem(DRAFT_POST_ID_KEY);
                      toast.success('Now creating a new post draft');
                    }}
                  >
                    Start New Post
                  </Button>
                )}
                <Button variant="text" onClick={() => navigate('/alumni/my-posts')}>
                  Go to My Posts
                </Button>
              </Stack>
            </CardContent>
          </Card>
        )}

        {isMyPosts && (
          <>
            <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 1.25 }}>
              <Button variant="contained" startIcon={<AddIcon />} onClick={() => navigate('/alumni/posts')}>
                Create New Post
              </Button>
            </Box>

            {posts.length === 0 ? (
              <Alert severity="info">You have not created any posts yet.</Alert>
            ) : (
              <Stack spacing={1.35}>
                {posts.map((post) => {
                  const typeConfig = getPostTypeConfig(post.postType);
                  const body = post.content || post.advice || post.story || post.insights || post.answer || '';

                  return (
                    <Card key={post._id} sx={{ ...elevatedSurfaceStyle(theme), ...interactiveLiftStyle(theme) }}>
                      <CardContent>
                        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={2}>
                          <Stack direction="row" spacing={1.25} alignItems="center" sx={{ minWidth: 0, flex: 1 }}>
                            <Avatar src={post.authorPhoto || undefined} sx={{ width: 42, height: 42, bgcolor: 'primary.main' }}>
                              {getAvatarFallback(post.authorName)}
                            </Avatar>
                            <Box sx={{ minWidth: 0, flex: 1 }}>
                              <Typography variant="subtitle1" fontWeight={700} noWrap>
                                {post.authorName || 'Alumni'}
                              </Typography>
                              <Typography variant="body2" color="text.secondary" noWrap>
                                {[post.authorPosition, post.authorCompany].filter(Boolean).join(' • ') || 'Alumni'}
                              </Typography>
                            </Box>
                          </Stack>

                          <Stack direction="row" spacing={0.25}>
                            <IconButton size="small" onClick={() => handleOpenEdit(post)}>
                              <EditIcon fontSize="small" />
                            </IconButton>
                            <IconButton size="small" color="error" onClick={() => handleDeleteClick(post)}>
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </Stack>
                        </Stack>

                        <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" sx={{ mt: 1.25, mb: 1.1 }}>
                          <Chip size="small" color={typeConfig.color} icon={typeConfig.icon} label={typeConfig.label} />
                          {post.topic && <Chip size="small" variant="outlined" label={post.topic} />}
                          {post.industry && <Chip size="small" variant="outlined" label={post.industry} />}
                        </Stack>

                        <Typography variant="body1" sx={{ whiteSpace: 'pre-line' }}>
                          {String(body).slice(0, 320)}{String(body).length > 320 ? '...' : ''}
                        </Typography>

                        {Array.isArray(post.mediaLinks) && post.mediaLinks.length > 0 && (
                          <Stack spacing={1} sx={{ mt: 2 }}>
                            <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
                              {post.mediaLinks.slice(0, 4).map((link, idx) => {
                                const isDataUrl = link.startsWith('data:');
                                const isImageUrl = link.match(/\.(jpg|jpeg|png|gif|webp)$/i);
                                const isImage = isDataUrl || isImageUrl;

                                return isImage ? (
                                  <Box
                                    key={`${post._id}-media-${idx}`}
                                    component="img"
                                    src={link}
                                    alt={`Post image ${idx + 1}`}
                                    sx={{
                                      maxWidth: { xs: '100%', sm: '200px' },
                                      maxHeight: 240,
                                      borderRadius: 1.5,
                                      objectFit: 'cover',
                                      border: '1px solid',
                                      borderColor: 'divider',
                                      cursor: 'pointer',
                                      transition: 'transform 0.2s, box-shadow 0.2s',
                                      '&:hover': {
                                        transform: 'scale(1.02)',
                                        boxShadow: 2
                                      }
                                    }}
                                    onClick={() => window.open(link, '_blank')}
                                  />
                                ) : (
                                  <Chip
                                    key={`${post._id}-media-${idx}`}
                                    size="small"
                                    variant="outlined"
                                    label={`File ${idx + 1}`}
                                    component="a"
                                    href={link}
                                    target="_blank"
                                    clickable
                                  />
                                );
                              })}
                            </Stack>
                          </Stack>
                        )}

                        {!!post.referenceLink && (
                          <Typography variant="body2" sx={{ mt: 1 }}>
                            Reference: <a href={post.referenceLink} target="_blank" rel="noreferrer">{post.referenceLink}</a>
                          </Typography>
                        )}

                        <Divider sx={{ my: 1.25 }} />
                        <Stack direction="row" spacing={2}>
                          <Typography variant="caption" color="text.secondary">{post.views || 0} views</Typography>
                          <Typography variant="caption" color="text.secondary">{post.likes || 0} likes</Typography>
                          <Typography variant="caption" color="text.secondary">
                            {post.createdAt ? format(new Date(post.createdAt), 'MMM dd, yyyy') : ''}
                          </Typography>
                        </Stack>
                      </CardContent>
                    </Card>
                  );
                })}
              </Stack>
            )}
          </>
        )}

        <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="md" fullWidth fullScreen={isMobile}>
          <DialogTitle>Edit Post</DialogTitle>
          <DialogContent>
            <Box sx={{ mt: 1 }}>{renderPostForm()}</Box>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpenDialog(false)}>Cancel</Button>
            <Button variant="contained" onClick={handleUpdateSubmit}>Save Changes</Button>
          </DialogActions>
        </Dialog>

        <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
          <DialogTitle>Delete Post</DialogTitle>
          <DialogContent>
            <Typography>Are you sure you want to delete this post? This action cannot be undone.</Typography>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
            <Button variant="contained" color="error" onClick={handleDeleteConfirm}>Delete</Button>
          </DialogActions>
        </Dialog>
      </Box>
    </Box>
  );
};

export default AlumniPosts;
