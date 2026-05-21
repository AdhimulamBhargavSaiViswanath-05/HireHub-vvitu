import React, { useState, useEffect, useRef } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Box,
  Typography,
  IconButton,
  TextField,
  Button,
  Avatar,
  Paper,
  Stack,
  alpha,
  useTheme,
  CircularProgress,
  Tooltip,
  Divider,
  Chip,
  Menu,
  MenuItem
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import SendIcon from '@mui/icons-material/Send';
import AttachIcon from '@mui/icons-material/AttachFile';
import EmojiIcon from '@mui/icons-material/SentimentSatisfiedAlt';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import HistoryIcon from '@mui/icons-material/History';
import PersonIcon from '@mui/icons-material/Person';
import ChatIcon from '@mui/icons-material/Chat';
import ImageIcon from '@mui/icons-material/Image';
import FileIcon from '@mui/icons-material/Description';
import CalendarIcon from '@mui/icons-material/CalendarToday';
import InfoIcon from '@mui/icons-material/Info';
import UpdateIcon from '@mui/icons-material/Update';
import BusinessIcon from '@mui/icons-material/Business';
import queryService from '../../services/queryService';
import { formatDate } from '../../utils/dateFormatter';
import toast from 'react-hot-toast';

import { documentService } from '../../services/documentService';

const EMOJIS = ['👍', '🙏', '😊', '👌', '🤝', '✅', '❌', '❓', '❗', '📍', '📆', '💼'];

const MessageBubble = ({ message, isMe }) => {
  const theme = useTheme();
  
  const isImage = (url) => {
    if (!url) return false;
    const ext = url.split('.').pop().split('?')[0].toLowerCase();
    return ['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext);
  };

  const getFileName = (url) => {
    if (!url) return 'Attachment';
    return url.split('/').pop().split('-').slice(1).join('-') || 'File';
  };

  return (
    <Box sx={{ 
      display: 'flex', 
      flexDirection: 'column',
      alignItems: isMe ? 'flex-end' : 'flex-start',
      mb: 2,
      px: 1
    }}>
      <Paper sx={{
        p: '10px 14px',
        maxWidth: '80%',
        borderRadius: isMe ? '18px 18px 2px 18px' : '18px 18px 18px 2px',
        bgcolor: isMe ? theme.palette.primary.main : '#f0f2f5',
        color: isMe ? '#fff' : 'text.primary',
        boxShadow: '0 2px 4px rgba(0,0,0,0.05)',
        position: 'relative',
        transition: 'transform 0.2s',
        '&:hover': {
          transform: 'translateY(-1px)',
          boxShadow: '0 4px 8px rgba(0,0,0,0.1)'
        }
      }}>
        {message.content && (
          <Typography variant="body2" sx={{ 
            fontSize: '0.92rem', 
            lineHeight: 1.5, 
            wordBreak: 'break-word',
            mb: message.attachments?.length ? 1 : 0 
          }}>
            {message.content}
          </Typography>
        )}
        
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            {message.attachments.map((url, idx) => (
              <Box key={idx} sx={{ mt: 1, mb: 0.5 }}>
                {isImage(url) ? (
                  <Box 
                    component="img" 
                    src={url} 
                    alt="attachment"
                    sx={{ 
                      maxWidth: '100%', 
                      maxHeight: 250, 
                      borderRadius: 1.5,
                      display: 'block',
                      cursor: 'pointer',
                      border: isMe ? '1px solid rgba(255,255,255,0.2)' : '1px solid rgba(0,0,0,0.05)'
                    }}
                    onClick={() => window.open(url, '_blank')}
                  />
                ) : (
                  <Button
                    variant="contained"
                    size="small"
                    disableElevation
                    startIcon={<FileIcon />}
                    onClick={async () => {
                      try {
                        const parts = url.split('/');
                        const docId = parts[parts.length - 2];
                        if (docId && docId.length === 24) {
                          await documentService.downloadDocument(docId);
                        } else {
                          window.open(url, '_blank');
                        }
                      } catch (err) {
                        window.open(url, '_blank');
                      }
                    }}
                    sx={{ 
                      textTransform: 'none', 
                      fontSize: '0.75rem',
                      borderRadius: '10px',
                      bgcolor: isMe ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.06)',
                      color: isMe ? '#fff' : 'text.primary',
                      '&:hover': {
                        bgcolor: isMe ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.1)'
                      }
                    }}
                  >
                    {getFileName(url)}
                  </Button>
                )}
              </Box>
            ))}
          </Box>

        <Box sx={{ 
          display: 'flex', 
          justifyContent: 'flex-end', 
          alignItems: 'center',
          mt: 0.5,
          opacity: 0.7
        }}>
          <Typography variant="caption" sx={{ fontSize: '0.65rem' }}>
            {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </Typography>
          {isMe && <CheckCircleIcon sx={{ fontSize: '0.7rem', ml: 0.5 }} />}
        </Box>
      </Paper>
    </Box>
  );
};

const QueryChatDialog = ({ open, onClose, drive, isCDC = false }) => {
  const theme = useTheme();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [queryId, setQueryId] = useState(null);
  const [emojiAnchor, setEmojiAnchor] = useState(null);
  const [attachAnchor, setAttachAnchor] = useState(null);
  const scrollRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (open && drive) {
      fetchHistory();
      // Mark as read when student opens the chat
      queryService.markAsRead(drive.id || drive._id).catch(console.error);
    }
  }, [open, drive]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      let response;
      if (isCDC) {
        // For CDC, we expect queryId to be passed or derived
        // If we only have drive.id, we might need a list first, 
        // but let's assume coordinator view passes the context correctly
        if (queryId) {
          // This would be a specific query history API if added later, 
          // for now we use the general fetch within components that manage query lists
        }
      } else {
        response = await queryService.getStudentChatHistory(drive.id || drive._id);
      }
      
      if (response?.data) {
        setMessages(response.data.messages || []);
        setQueryId(response.data.id);
      }
    } catch (err) {
      console.error("Failed to load chat history", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSend = async () => {
    if (!input.trim()) return;
    
    setLoading(true);
    const tempInput = input;
    setInput('');
    
    try {
      if (isCDC) {
        if (!queryId) {
          toast.error("No active query to reply to");
          return;
        }
        await queryService.coordinatorReply(queryId, tempInput);
      } else {
        await queryService.studentSendMessage(drive.id || drive._id, tempInput);
      }
      fetchHistory();
    } catch (err) {
      toast.error("Failed to send message");
      setInput(tempInput);
    } finally {
      setLoading(false);
    }
  };

  const handleEmojiClick = (emoji) => {
    setInput(prev => prev + emoji);
    setEmojiAnchor(null);
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (file) {
      setLoading(true);
      try {
        const loadingToast = toast.loading(`Uploading ${file.name}...`);
        
        // Use the existing documentService to upload
        // We can label it as 'query_attachment'
        const response = await documentService.uploadDocument({ 
          file, 
          type: 'query_attachment' 
        });
        
        toast.dismiss(loadingToast);
        
        if (response?.url) {
          // Immediately send a message with this attachment
          if (isCDC) {
            await queryService.coordinatorReply(queryId, `Sent an attachment: ${file.name}`, [response.url]);
          } else {
            await queryService.studentSendMessage(drive.id || drive._id, `Sent an attachment: ${file.name}`, [response.url]);
          }
          toast.success("File sent successfully");
          fetchHistory();
        } else {
          toast.error("Upload failed: No URL returned");
        }
      } catch (err) {
        console.error("Upload error:", err);
        toast.error("Failed to upload file");
      } finally {
        setLoading(false);
        setAttachAnchor(null);
        if (e.target) e.target.value = ''; // Reset input
      }
    }
  };

  return (
    <Dialog 
      open={open} 
      onClose={onClose}
      maxWidth="md" // Matching coordinator size
      fullWidth
      PaperProps={{
        sx: { 
          borderRadius: 3, 
          height: '90vh',
          maxHeight: '800px',
          width: '95vw',
          maxWidth: '1000px' // Matching coordinator width
        }
      }}
    >
      <DialogTitle sx={{ 
        p: 2, 
        bgcolor: 'primary.main', 
        color: '#fff',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <HistoryIcon />
          <Box>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
              Drive Query Box
            </Typography>
            <Typography variant="caption" sx={{ opacity: 0.8 }}>
              Drive: {drive?.jobRole || drive?.company || "Drive Query"}
            </Typography>
          </Box>
        </Box>
        <IconButton onClick={onClose} size="small" sx={{ color: '#fff' }}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      {/* High-Fidelity Drive Details Banner */}
      <Box sx={{ 
        bgcolor: alpha(theme.palette.primary.main, 0.05), 
        borderBottom: `1px solid ${theme.palette.divider}`,
        px: 2.5, 
        py: 1.5,
        display: 'flex',
        gap: 2.5,
        flexWrap: 'wrap',
        alignItems: 'center',
        boxShadow: 'inset 0 -2px 10px rgba(0,0,0,0.02)'
      }}>
        {/* Company & Role */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Avatar 
            variant="rounded"
            sx={{ 
              width: 44, 
              height: 44, 
              bgcolor: 'primary.main', 
              fontSize: '1.2rem', 
              fontWeight: 800,
              boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
            }}
          >
            {drive?.company?.[0] || 'D'}
          </Avatar>
          <Box>
            <Typography variant="subtitle2" sx={{ fontWeight: 800, color: 'text.primary', lineHeight: 1.1 }}>
              {drive?.company}
            </Typography>
            <Typography variant="caption" sx={{ fontWeight: 600, color: 'primary.main', display: 'block' }}>
              {drive?.jobRole || drive?.jobTitle || "Job Notification"}
            </Typography>
          </Box>
        </Box>
        
        <Divider orientation="vertical" flexItem sx={{ height: 35, my: 'auto', opacity: 0.6 }} />

        {/* Info Grid */}
        <Box sx={{ display: 'flex', gap: 3, flex: 1 }}>
          <Box>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 500, fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: 0.5 }}>
              Posted By
            </Typography>
            <Box sx={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 0.5, fontSize: '0.75rem' }}>
              <Avatar sx={{ width: 14, height: 14, fontSize: '0.5rem', bgcolor: 'secondary.main' }}>
                {drive?.announcedBy?.[0] || 'C'}
              </Avatar>
              <Typography variant="body2" component="span" sx={{ fontWeight: 600, fontSize: '0.75rem' }}>
                {drive?.announcedBy || "CDC Member"}
              </Typography>
            </Box>
          </Box>

          <Box>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 500, fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: 0.5 }}>
              Created On
            </Typography>
            <Typography variant="body2" sx={{ fontWeight: 600, fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <CalendarIcon sx={{ fontSize: 13, opacity: 0.7 }} />
              {formatDate(drive?.createdAt || drive?.postedDate)}
            </Typography>
          </Box>

          <Box>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 500, fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: 0.5 }}>
              Last Update
            </Typography>
            <Typography variant="body2" sx={{ fontWeight: 600, fontSize: '0.75rem', color: 'success.main', display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <HistoryIcon sx={{ fontSize: 13, opacity: 0.7 }} />
              {formatDate(drive?.updatedAt || drive?.createdAt)}
            </Typography>
          </Box>
        </Box>

        <Box sx={{ ml: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 0.5 }}>
          <Chip 
            label={drive?.status || 'Active'} 
            size="small" 
            color="success" 
            sx={{ fontWeight: 700, borderRadius: 1.5, px: 1 }}
          />
          <Typography variant="caption" sx={{ fontSize: '0.6rem', color: 'text.disabled' }}>
            ID: {drive?.drive_id || drive?.id || "N/A"}
          </Typography>
        </Box>
      </Box>

      <DialogContent sx={{ 
        p: 0, 
        display: 'flex', 
        flexDirection: 'column', 
        bgcolor: '#f8f9fa', // Subtle light grey background for chat area
        backgroundImage: 'radial-gradient(#d1d1d1 0.5px, transparent 0.5px)', // Very subtle pattern
        backgroundSize: '20px 20px'
      }}>
        <Box 
          ref={scrollRef}
          sx={{ 
            flex: 1, 
            overflowY: 'auto', 
            px: 2, 
            pt: 2,
            pb: 1,
            display: 'flex',
            flexDirection: 'column'
          }}
        >
          {loading && messages.length === 0 ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
              <CircularProgress size={24} />
            </Box>
          ) : messages.length === 0 ? (
            <Box sx={{ textAlign: 'center', mt: 4, opacity: 0.5 }}>
              <Typography variant="body2">No messages yet. Start the conversation!</Typography>
            </Box>
          ) : (
            messages.map((msg, idx) => (
              <MessageBubble 
                key={idx} 
                message={msg} 
                isMe={isCDC ? msg.sender_role === 'cdc_member' : msg.sender_role === 'student'} 
              />
            ))
          )}

          {messages.length > 0 && (
            <Box sx={{ display: 'flex', justifyContent: 'center', my: 2 }}>
              <Chip 
                label={`End of conversation - ${messages.length} messages`} 
                variant="outlined" 
                size="small" 
                sx={{ 
                  fontSize: '0.65rem', 
                  opacity: 0.5, 
                  borderStyle: 'dashed',
                  bgcolor: 'rgba(0,0,0,0.02)' 
                }} 
              />
            </Box>
          )}
        </Box>
      </DialogContent>

      <DialogActions sx={{ p: 2, bgcolor: theme.palette.background.paper }}>
        <Stack direction="row" spacing={1} sx={{ width: '100%', alignItems: 'center' }}>
          <IconButton size="small" onClick={(e) => setAttachAnchor(e.currentTarget)}>
            <AttachIcon fontSize="small" />
          </IconButton>
          
          <TextField
            fullWidth
            size="small"
            placeholder="Type your query..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSend()}
            sx={{ 
              '& .MuiOutlinedInput-root': {
                borderRadius: 4,
                bgcolor: alpha(theme.palette.action.hover, 0.05)
              }
            }}
          />

          <IconButton size="small" onClick={(e) => setEmojiAnchor(e.currentTarget)}>
            <EmojiIcon fontSize="small" />
          </IconButton>

          <Button 
            variant="contained" 
            color="primary"
            disabled={loading || !input.trim()}
            onClick={handleSend}
            sx={{ minWidth: 0, width: 40, height: 40, borderRadius: '50%', p: 0 }}
          >
            {loading ? <CircularProgress size={20} color="inherit" /> : <SendIcon fontSize="small" />}
          </Button>
        </Stack>

        {/* Emoji Menu */}
        <Menu
          anchorEl={emojiAnchor}
          open={Boolean(emojiAnchor)}
          onClose={() => setEmojiAnchor(null)}
          PaperProps={{ sx: { p: 1, maxWidth: 200 } }}
        >
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 1 }}>
            {EMOJIS.map(emoji => (
              <IconButton key={emoji} size="small" onClick={() => handleEmojiClick(emoji)}>
                <Typography variant="h6">{emoji}</Typography>
              </IconButton>
            ))}
          </Box>
        </Menu>

        {/* Attachment Menu */}
        <Menu
          anchorEl={attachAnchor}
          open={Boolean(attachAnchor)}
          onClose={() => setAttachAnchor(null)}
        >
          <MenuItem onClick={() => fileInputRef.current.click()}>
            <ImageIcon sx={{ mr: 1, fontSize: 18 }} /> Image
          </MenuItem>
          <MenuItem onClick={() => fileInputRef.current.click()}>
            <FileIcon sx={{ mr: 1, fontSize: 18 }} /> Document
          </MenuItem>
        </Menu>

        {/* Hidden File Input */}
        <input
          type="file"
          hidden
          ref={fileInputRef}
          onChange={handleFileUpload}
        />
      </DialogActions>
    </Dialog>
  );
};

export default QueryChatDialog;
