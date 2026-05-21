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
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Divider,
  Badge,
  Tooltip,
  Chip,
  Menu,
  MenuItem
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import SendIcon from '@mui/icons-material/Send';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import PersonIcon from '@mui/icons-material/Person';
import HistoryIcon from '@mui/icons-material/History';
import DoneAllIcon from '@mui/icons-material/DoneAll';
import ChatIcon from '@mui/icons-material/Chat';
import ForumIcon from '@mui/icons-material/Forum';
import CalendarIcon from '@mui/icons-material/CalendarToday';
import UpdateIcon from '@mui/icons-material/Update';
import BusinessIcon from '@mui/icons-material/Business';
import EmojiIcon from '@mui/icons-material/SentimentSatisfiedAlt';
import AttachIcon from '@mui/icons-material/AttachFile';
import ImageIcon from '@mui/icons-material/Image';
import FileIcon from '@mui/icons-material/Description';
import queryService from '../../services/queryService';
import { formatDate } from '../../utils/dateFormatter';
import toast from 'react-hot-toast';

import { documentService } from '../../services/documentService';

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
          {message.attachments && message.attachments.map((url, idx) => (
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
                      // Internal logic for cross-role downloading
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
            {message.timestamp ? new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
          </Typography>
          {isMe && <CheckCircleIcon sx={{ fontSize: '0.7rem', ml: 0.5 }} />}
        </Box>
      </Paper>
    </Box>
  );
};

const CoordinatorQueryDialog = ({ open, onClose, drive }) => {
  const theme = useTheme();
  const [queries, setQueries] = useState([]);
  const [selectedQuery, setSelectedQuery] = useState(null);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [emojiAnchor, setEmojiAnchor] = useState(null);
  const scrollRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    let interval;
    if (open) {
      fetchQueries();
      // Poll for new messages every 5 seconds while dialog is open
      interval = setInterval(fetchQueries, 5000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [open, drive, selectedQuery?.id]); // Adding selectedQuery.id ensures it updates active chat

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [selectedQuery?.messages]);

  const fetchQueries = async () => {
    // Note: Removed setLoading(true) from here to prevent flickering during polling
    try {
      const response = await queryService.getCoordinatorQueries();
      const allQueries = Array.isArray(response.data) ? response.data : [];
      
      const driveIdStr = drive?.id?.toString() || drive?._id?.toString() || (typeof drive === 'string' ? drive : null);
      
      console.log("Drive filtering logic:", {
        target: driveIdStr,
        receivedTotal: allQueries.length,
        sampleQueryDriveId: allQueries[0]?.drive_id
      });

      // Find queries for this drive
      const driveQueries = allQueries.filter(q => {
        // Handle various drive_id formats (string, object, etc.)
        const qDriveId = (typeof q.drive_id === 'object' && q.drive_id?.$oid) 
          ? q.drive_id.$oid.toString() 
          : q.drive_id?.toString();
          
        const targetDriveId = (typeof drive?.id === 'object' && drive.id?.$oid)
          ? drive.id.$oid.toString()
          : (drive?.id?.toString() || drive?._id?.toString());

        return qDriveId === targetDriveId;
      });
      
      console.log(`Drive Matcher: Target ${drive?.id || drive?._id} vs Dataset length ${allQueries.length}. Matches found: ${driveQueries.length}`);

      // Ensure messages are properly initialized for every query in the sidebar list
      const sanitizedQueries = driveQueries.map(q => ({
        ...q,
        messages: Array.isArray(q.messages) ? q.messages : []
      }));

      setQueries(sanitizedQueries);
      
      // Update selectedQuery history from the ENTIRE list (allQueries) searching by student email
      if (selectedQuery) {
        const studentId = selectedQuery.student_id || selectedQuery.student_email;
        const currentQueryId = selectedQuery.id || selectedQuery._id;
        
        const updated = allQueries.find(q => 
          (q.id && q.id === currentQueryId) || 
          (q._id && q._id === currentQueryId) ||
          (q.student_id === studentId && q.drive_id === (drive?.id || drive?._id))
        );
        
        if (updated) {
          // ENSURE MESSAGES IS ARRAY AND PULLED FROM THE CORRECT PROPERTY
          const messages = Array.isArray(updated.messages) ? updated.messages : [];
          
          // Debugging log to confirm message arrival
          if (messages.length !== (selectedQuery.messages?.length || 0)) {
            console.log(`NEW MESSAGE DETECTED for student: ${studentId}. Count: ${messages.length}`);
          }
          
          setSelectedQuery({
            ...updated,
            messages: messages
          });
        }
      }
    } catch (err) {
      console.error("Fetch queries error:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSend = async () => {
    if (!input.trim() || !selectedQuery) return;
    
    setSending(true);
    const msgData = input;
    setInput('');
    try {
      const qId = selectedQuery.id || selectedQuery._id;
      await queryService.coordinatorReply(qId, msgData);
      
      // Refresh the queries list which will also update the selectedQuery
      await fetchQueries();
      
      toast.success("Reply sent", { duration: 1000 });
    } catch (err) {
      toast.error("Failed to send reply");
      setInput(msgData);
    } finally {
      setSending(false);
    }
  };

  const handleEmojiClick = (emoji) => {
    setInput(prev => prev + emoji);
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (file && selectedQuery) {
      setSending(true);
      try {
        const loadingToast = toast.loading(`Uploading ${file.name}...`);
        
        const response = await documentService.uploadDocument({ 
          file, 
          type: 'query_attachment' 
        });
        
        toast.dismiss(loadingToast);
        
        if (response?.url) {
          const qId = selectedQuery.id || selectedQuery._id;
          await queryService.coordinatorReply(qId, `Sent an attachment: ${file.name}`, [response.url]);
          toast.success("File sent successfully");
          fetchQueries();
        }
      } catch (err) {
        console.error("Upload error:", err);
        toast.error("Failed to upload file");
      } finally {
        setSending(false);
        if (e.target) e.target.value = '';
      }
    }
  };

  const handleResolve = async (queryId) => {
    try {
      await queryService.resolveQuery(queryId);
      toast.success("Query marked as resolved");
      fetchQueries();
      if (selectedQuery?.id === queryId) {
        setSelectedQuery(null);
      }
    } catch (err) {
      toast.error("Failed to resolve query");
    }
  };

  return (
    <Dialog 
      open={open} 
      onClose={onClose}
      maxWidth="md"
      fullWidth
      fullScreen={false} // Match screen size dynamically via PaperProps
      PaperProps={{
        sx: { 
          borderRadius: 3, 
          height: '90vh', // Increased slightly for better fit
          maxHeight: '800px',
          width: '95vw',
          maxWidth: '1000px'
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
          <BusinessIcon />
          <Box>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
              Drive Queries Dashboard
            </Typography>
            <Typography variant="caption" sx={{ opacity: 0.8 }}>
              Resolving queries for: {drive?.company}
            </Typography>
          </Box>
        </Box>
        <IconButton onClick={onClose} size="small" sx={{ color: '#fff' }}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      {/* High-Fidelity Drive Details Banner for Coordinators */}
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

        {/* Coordinator-Specific Metadata Grid */}
        <Box sx={{ display: 'flex', gap: 3, flex: 1 }}>
          <Box>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 500, fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: 0.5 }}>
              Announced By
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
              Active Queries
            </Typography>
            <Typography variant="body2" sx={{ fontWeight: 600, fontSize: '0.75rem', color: queries.length > 0 ? 'error.main' : 'text.primary', display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <ForumIcon sx={{ fontSize: 13, opacity: 0.7 }} />
              {queries.length} Students
            </Typography>
          </Box>

          <Box>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 500, fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: 0.5 }}>
              Posted On
            </Typography>
            <Typography variant="body2" sx={{ fontWeight: 600, fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <CalendarIcon sx={{ fontSize: 13, opacity: 0.7 }} />
              {formatDate(drive?.postedDate || drive?.createdAt)}
            </Typography>
          </Box>
        </Box>

        <Box sx={{ ml: 'auto', textAlign: 'right' }}>
          <Chip 
            label={drive?.status || 'Active'} 
            size="small" 
            color="success" 
            sx={{ fontWeight: 700, borderRadius: 1.5, px: 1 }}
          />
          <Typography variant="caption" sx={{ display: 'block', fontSize: '0.6rem', color: 'text.disabled', mt: 0.5 }}>
            DRIVE ID: {drive?.id || drive?._id || "N/A"}
          </Typography>
        </Box>
      </Box>

      <DialogContent sx={{ p: 0, display: 'flex', overflow: 'hidden', bgcolor: '#f8f9fa' }}>
        {/* Left Sidebar: Student List */}
        <Box sx={{ width: 280, borderRight: `1px solid ${theme.palette.divider}`, bgcolor: '#fff', display: 'flex', flexDirection: 'column' }}>
          <Box sx={{ p: 2, borderBottom: `1px solid ${theme.palette.divider}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 800, color: 'primary.main' }}>
              Student Queries
            </Typography>
            <Chip label={queries.length} size="small" color="primary" sx={{ height: 20, fontSize: '0.7rem' }} />
          </Box>
          <List sx={{ flex: 1, overflowY: 'auto', p: 1 }}>
            {loading && queries.length === 0 ? (
               <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
                 <CircularProgress size={24} />
               </Box>
            ) : queries.length === 0 ? (
              <Box sx={{ p: 3, textAlign: 'center', opacity: 0.6 }}>
                <Typography variant="body2">No queries yet</Typography>
              </Box>
            ) : (
              queries.map((q, idx) => {
                const isSelected = selectedQuery?.id === q.id || selectedQuery?._id === q._id;
                const lastMsg = Array.isArray(q.messages) && q.messages.length > 0 ? q.messages[q.messages.length - 1] : null;
                const hasUnread = q.status !== 'read' && lastMsg?.sender_role === 'student';

                return (
                  <React.Fragment key={q.id || idx}>
                    <ListItem 
                      component="div"
                      onClick={() => setSelectedQuery(q)}
                      sx={{
                        cursor: 'pointer',
                        borderRadius: 2,
                        mb: 1,
                        py: 1.5,
                        bgcolor: isSelected ? alpha(theme.palette.primary.main, 0.08) : 'transparent',
                        border: isSelected ? `1px solid ${theme.palette.primary.main}` : '1px solid transparent',
                        '&:hover': {
                          bgcolor: isSelected ? alpha(theme.palette.primary.main, 0.12) : alpha(theme.palette.action.hover, 0.04),
                        }
                      }}
                    >
                      <ListItemAvatar>
                        <Badge 
                          color="error" 
                          variant="dot" 
                          invisible={!hasUnread || (Array.isArray(q.messages) && q.messages.length === 0)}
                          sx={{ '& .MuiBadge-badge': { top: 2, right: 2 } }}
                        >
                          <Avatar sx={{ 
                            bgcolor: isSelected ? 'primary.main' : alpha(theme.palette.primary.main, 0.1), 
                            color: isSelected ? '#fff' : 'primary.main',
                            width: 40,
                            height: 40
                          }}>
                            {q.student_name?.[0] || <PersonIcon />}
                          </Avatar>
                        </Badge>
                      </ListItemAvatar>
                      <ListItemText 
                        primary={
                          <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                            <Typography variant="body2" sx={{ fontWeight: hasUnread ? 800 : 700, noWrap: true, overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100px' }}>
                              {q.student_name || q.student_id}
                            </Typography>
                            {lastMsg && (
                              <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.65rem' }}>
                                {new Date(lastMsg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </Typography>
                            )}
                          </Box>
                        } 
                        secondary={
                          <Typography variant="caption" sx={{ 
                            display: 'block', 
                            noWrap: true, 
                            overflow: 'hidden', 
                            textOverflow: 'ellipsis',
                            color: hasUnread ? 'primary.main' : 'text.secondary',
                            fontWeight: hasUnread ? 600 : 400
                          }}>
                            {lastMsg?.content || "Tap to chat"}
                          </Typography>
                        }
                      />
                    </ListItem>
                  </React.Fragment>
                );
              })
            )}
          </List>
        </Box>

        {/* Right Area: Chat Window */}
        <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', bgcolor: '#f8f9fa' }}>
          {!selectedQuery ? (
            <Box sx={{ 
              flex: 1, 
              display: 'flex', 
              flexDirection: 'column', 
              alignItems: 'center', 
              justifyContent: 'center', 
              p: 4, 
              textAlign: 'center',
              backgroundImage: 'radial-gradient(#d1d1d1 0.5px, transparent 0.5px)',
              backgroundSize: '20px 20px'
            }}>
              <Avatar sx={{ width: 80, height: 80, bgcolor: alpha(theme.palette.primary.main, 0.1), color: 'primary.main', mb: 3 }}>
                <ForumIcon sx={{ fontSize: 40 }} />
              </Avatar>
              <Typography variant="h6" color="primary" gutterBottom sx={{ fontWeight: 800 }}>
                Select a Query to Resolve
              </Typography>
              <Typography 
                variant="body1" 
                sx={{ 
                  maxWidth: 500, 
                  color: 'text.secondary', 
                  fontStyle: 'italic',
                  lineHeight: 1.6,
                  mt: 2,
                  px: 3,
                  py: 1.5,
                  borderLeft: `4px solid ${theme.palette.primary.main}`,
                  bgcolor: alpha(theme.palette.primary.main, 0.02)
                }}
              >
                "Efficiency is doing things right; effectiveness is doing the right things. Resolve queries to help students reach their goals."
              </Typography>
            </Box>
          ) : (
            <>
              <Box sx={{ 
                p: 2, 
                borderBottom: `1px solid ${theme.palette.divider}`, 
                display: 'flex', 
                justifyContent: 'space-between', 
                alignItems: 'center', 
                bgcolor: '#fff',
                boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
              }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                  <Avatar sx={{ bgcolor: 'primary.main', color: '#fff', width: 40, height: 40 }}>
                    {selectedQuery.student_name?.[0] || <PersonIcon />}
                  </Avatar>
                  <Box>
                    <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>{selectedQuery.student_name || selectedQuery.student_email}</Typography>
                    <Typography variant="caption" color="text.secondary">{selectedQuery.student_id}</Typography>
                  </Box>
                </Box>
                <Chip label="In Progress" size="small" color="primary" variant="outlined" sx={{ fontWeight: 700 }} />
              </Box>

              <Box 
                ref={scrollRef}
                sx={{ 
                  flex: 1, 
                  overflowY: 'auto', 
                  p: 2.5, 
                  display: 'flex',
                  flexDirection: 'column',
                  backgroundImage: 'radial-gradient(#d1d1d1 0.5px, transparent 0.5px)',
                  backgroundSize: '20px 20px',
                  minHeight: '400px'
                }}
              >
                {(!selectedQuery.messages || selectedQuery.messages.length === 0) ? (
                  <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', opacity: 0.5 }}>
                    <Typography variant="body2">No messages in this conversation</Typography>
                  </Box>
                ) : (
                  selectedQuery.messages.map((msg, idx) => (
                    <MessageBubble 
                      key={idx} 
                      message={msg} 
                      isMe={msg.sender_role === 'cdc_member'} 
                    />
                  ))
                )}
              </Box>

              <Box sx={{ p: 2, borderTop: `1px solid ${theme.palette.divider}`, bgcolor: theme.palette.background.paper }}>
                <Stack direction="row" spacing={1} sx={{ width: '100%', alignItems: 'center' }}>
                  <IconButton size="small" onClick={() => fileInputRef.current?.click()}>
                    <AttachIcon fontSize="small" />
                  </IconButton>

                  <TextField
                    fullWidth
                    size="small"
                    placeholder="Type your reply..."
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                    disabled={sending}
                    sx={{ 
                      '& .MuiOutlinedInput-root': {
                        borderRadius: 4,
                        bgcolor: alpha(theme.palette.action.hover, 0.02)
                      }
                    }}
                  />

                  <IconButton size="small" onClick={(e) => setEmojiAnchor(e.currentTarget)}>
                    <EmojiIcon fontSize="small" />
                  </IconButton>

                  <Button 
                    variant="contained" 
                    color="primary"
                    disabled={sending || !input.trim()}
                    onClick={handleSend}
                    sx={{ 
                      minWidth: 44, 
                      width: 44, 
                      height: 44, 
                      borderRadius: '50%', 
                      p: 0,
                      bgcolor: '#075e54', // WhatsApp dark green
                      '&:hover': { bgcolor: '#128c7e' }
                    }}
                  >
                    {sending ? <CircularProgress size={20} color="inherit" /> : <SendIcon fontSize="small" />}
                  </Button>
                </Stack>

                {/* Emoji Menu */}
                <Menu
                  anchorEl={emojiAnchor}
                  open={Boolean(emojiAnchor)}
                  onClose={() => setEmojiAnchor(null)}
                  PaperProps={{ sx: { p: 1, maxWidth: 220 } }}
                >
                  <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 1 }}>
                    {['👍', '🙏', '😊', '👌', '🤝', '✅', '❌', '❓', '❗', '📍', '📆', '💼'].map(emoji => (
                      <IconButton key={emoji} size="small" onClick={() => { handleEmojiClick(emoji); setEmojiAnchor(null); }}>
                        <Typography variant="h6">{emoji}</Typography>
                      </IconButton>
                    ))}
                  </Box>
                </Menu>

                <input type="file" hidden ref={fileInputRef} onChange={handleFileUpload} multiple />
              </Box>
            </>
          )}
        </Box>
      </DialogContent>
    </Dialog>
  );
};

export default CoordinatorQueryDialog;

