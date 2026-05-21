import React, { useState, useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Container,
  Typography,
  Box,
  Grid,
  Card,
  CardContent,
  Avatar,
  Chip,
  Button,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Paper,
  Divider,
  TextField,
  InputAdornment,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Stack,
  Alert,
  IconButton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  useTheme,
  alpha,
} from '@mui/material';
import Phone from '@mui/icons-material/Phone';
import Email from '@mui/icons-material/Email';
import Schedule from '@mui/icons-material/Schedule';
import Person from '@mui/icons-material/Person';
import Business from '@mui/icons-material/Business';
import ContactSupport from '@mui/icons-material/ContactSupport';
import Search from '@mui/icons-material/Search';
import WhatsApp from '@mui/icons-material/WhatsApp';
import HelpOutline from '@mui/icons-material/HelpOutline';
import ExpandMore from '@mui/icons-material/ExpandMore';
import Close from '@mui/icons-material/Close';
import ViewModule from '@mui/icons-material/ViewModule';
import ViewList from '@mui/icons-material/ViewList';
import TableRows from '@mui/icons-material/TableRows';
import FilterList from '@mui/icons-material/FilterList';
import SupportAgent from '@mui/icons-material/SupportAgent';
import QuestionAnswer from '@mui/icons-material/QuestionAnswer';
import { supportService } from '../services/supportService';
import { Loading } from '../components/common/Loading';
import {
  pageBackgroundStyle,
  heroSectionStyle,
  emptyStateStyle,
  elevatedSurfaceStyle,
  interactiveLiftStyle,
  softInsetStyle
} from '../theme/designSystem';

// Mermaid Chart Component
const MermaidChart = () => {
  const chartRef = useRef(null);
  const [chartLoaded, setChartLoaded] = useState(false);

  useEffect(() => {
    let script;
    
    const loadAndRenderMermaid = async () => {
      // Check if mermaid is already loaded
      if (window.mermaid) {
        renderChart();
        return;
      }

      // Load mermaid script
      script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.min.js';
      script.async = true;
      
      script.onload = () => {
        setChartLoaded(true);
        renderChart();
      };
      
      script.onerror = () => {
        console.error('Failed to load Mermaid');
        if (chartRef.current) {
          chartRef.current.innerHTML = '<p style="color: gray; text-align: center;">Chart could not be loaded</p>';
        }
      };
      
      document.body.appendChild(script);
    };

    const renderChart = () => {
      if (!chartRef.current || !window.mermaid) return;

      // Create a unique ID for this chart instance
      const chartId = 'mermaid-chart-' + Date.now();
      
      // Create div with mermaid class and content
      chartRef.current.innerHTML = `<div class="mermaid" id="${chartId}">${chartDefinition}</div>`;
      
      // Initialize mermaid with config
      window.mermaid.initialize({ 
        startOnLoad: true,
        theme: 'default',
        securityLevel: 'loose',
        flowchart: { 
          useMaxWidth: true,
          htmlLabels: true,
          curve: 'basis'
        }
      });
      
      // Run mermaid on the specific element
      window.mermaid.run({
        querySelector: `#${chartId}`
      }).catch(err => {
        console.error('Mermaid render error:', err);
      });
    };

    loadAndRenderMermaid();

    return () => {
      // Cleanup: remove script if component unmounts
      if (script && script.parentNode) {
        script.parentNode.removeChild(script);
      }
    };
  }, []);

  const chartDefinition = `
    graph TD
      A["👔 Director<br/>Training & Placement Officer<br/>Overall supervision & policy"]
      
      A --> B["🎓 Department HOD<br/>Academic Head<br/>Eligibility & department coordination"]
      A --> C["📋 Placement Coordinator<br/>Drive Management<br/>Scheduling & registration"]
      
      C --> D["👤 Student Coordinators<br/>Peer Support<br/>Resume help & resources"]
      
      B --> E["Students<br/>Final Year"]
      C --> E
      D --> E
      
      style A fill:#ff6b6b,stroke:#c92a2a,color:#fff
      style B fill:#fab005,stroke:#f08c00,color:#fff
      style C fill:#1971c2,stroke:#1864ab,color:#fff
      style D fill:#37b24d,stroke:#2b8a3e,color:#fff
      style E fill:#868e96,stroke:#495057,color:#fff
  `;

  return (
    <Box 
      ref={chartRef} 
      sx={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center',
        minHeight: 300,
        '& svg': {
          maxWidth: '100%',
          height: 'auto'
        }
      }}
    />
  );
};

const SupportDirectory = () => {
  const theme = useTheme();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIssue, setSelectedIssue] = useState('all');
  const [viewMode, setViewMode] = useState('grid'); // grid, list, table

  const { data: contacts = [], isLoading: contactsLoading } = useQuery({
    queryKey: ['supportContacts'],
    queryFn: supportService.getContacts
  });

  const { data: hierarchy, isLoading: hierarchyLoading } = useQuery({
    queryKey: ['placementHierarchy'],
    queryFn: supportService.getHierarchy
  });

  if (contactsLoading || hierarchyLoading) return <Loading />;

  // Issue-based quick filters with contact mapping
  const issueFilters = [
    { label: 'All', value: 'all', icon: '📋', roles: [], color: theme.palette.mode === 'dark' ? '#60A5FA' : '#1976D2' },
    { label: 'Drive Registration', value: 'drive', icon: '📝', roles: ['Placement Coordinator'], color: theme.palette.mode === 'dark' ? '#34D399' : '#2E7D32' },
    { label: 'Eligibility Issues', value: 'eligibility', icon: '✅', roles: ['Training & Placement Officer', 'HOD'], color: theme.palette.mode === 'dark' ? '#F59E0B' : '#ED6C02' },
    { label: 'Document Help', value: 'documents', icon: '📄', roles: ['Placement Coordinator'], color: theme.palette.mode === 'dark' ? '#A78BFA' : '#7B1FA2' },
    { label: 'Interview Prep', value: 'interview', icon: '💼', roles: ['Student Coordinator'], color: theme.palette.mode === 'dark' ? '#60A5FA' : '#0288D1' },
    { label: 'Technical Issues', value: 'technical', icon: '💻', roles: ['Student Coordinator'], color: theme.palette.mode === 'dark' ? '#F87171' : '#D32F2F' },
    { label: 'General Query', value: 'general', icon: '❓', roles: ['Student Coordinator', 'Placement Coordinator'], color: theme.palette.mode === 'dark' ? '#34D399' : '#00897B' }
  ];

  // FAQs
  const faqs = [
    {
      question: "Who do I contact for eligibility and backlog issues?",
      answer: "Contact the Training & Placement Officer (TPO) or your Department HOD for eligibility criteria and backlog-related queries."
    },
    {
      question: "How do I register for a placement drive?",
      answer: "Contact the Placement Coordinator. They manage drive scheduling and student registrations."
    },
    {
      question: "I need help with resume preparation. Who can help?",
      answer: "Student Coordinators provide peer guidance for resumes, interview prep, and general doubts."
    },
    {
      question: "What's the escalation path if my issue isn't resolved?",
      answer: "Follow this path: Student Coordinator → Placement Coordinator → HOD → TPO"
    },
    {
      question: "Can I get interview experiences from previous students?",
      answer: "Yes! Contact Student Coordinators who manage experience sharing and resource distribution."
    }
  ];

  const getRoleColor = (role) => {
    if (role.includes('Officer')) return 'error';
    if (role.includes('Coordinator')) return 'primary';
    if (role.includes('HOD')) return 'warning';
    return 'info';
  };

  const getRoleIcon = (role) => {
    if (role.includes('Officer')) return '👔';
    if (role.includes('Coordinator') && !role.includes('Student')) return '📋';
    if (role.includes('HOD')) return '🎓';
    if (role.includes('Student')) return '👤';
    return '👤';
  };

  // Filter contacts based on search and issue type
  const filteredContacts = contacts.filter(contact => {
    const matchesSearch = searchQuery === '' || 
      contact.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      contact.role.toLowerCase().includes(searchQuery.toLowerCase()) ||
      contact.responsibilities.some(r => r.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesIssue = selectedIssue === 'all' || 
      issueFilters.find(f => f.value === selectedIssue)?.roles.some(role => 
        contact.role.includes(role)
      );

    return matchesSearch && matchesIssue;
  });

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
              ? 'radial-gradient(circle at 20% 50%, rgba(96, 165, 250, 0.1) 0%, transparent 50%)'
              : 'radial-gradient(circle at 20% 50%, rgba(255, 255, 255, 0.1) 0%, transparent 50%)',
            pointerEvents: 'none'
          }
        }}
      >
        <Container maxWidth="lg" sx={{ position: 'relative', zIndex: 1 }}>
          <Box sx={{ textAlign: 'center' }}>
            <Box 
              sx={{ 
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: 80,
                height: 80,
                borderRadius: '50%',
                bgcolor: theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.15)' : 'rgba(255, 255, 255, 0.2)',
                mb: 2,
                backdropFilter: 'blur(10px)'
              }}
            >
              <SupportAgent sx={{ fontSize: 48, color: theme.palette.mode === 'dark' ? '#60A5FA' : '#fff' }} />
            </Box>
            <Typography 
              variant="h3" 
              sx={{ 
                fontWeight: 800, 
                mb: 2,
                color: theme.palette.mode === 'dark' ? '#fff' : '#fff',
                textShadow: theme.palette.mode === 'dark' ? 'none' : '0 2px 10px rgba(0,0,0,0.1)'
              }}
            >
              Need Help? We're Here! 💬
            </Typography>
            <Typography 
              variant="h6" 
              sx={{ 
                color: theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.8)' : 'rgba(255, 255, 255, 0.95)',
                maxWidth: 600,
                mx: 'auto',
                fontWeight: 400
              }}
            >
              Connect with the right person to resolve your placement queries quickly
            </Typography>
          </Box>
        </Container>
      </Box>

      <Container maxWidth="lg" sx={{ pb: 6 }}>
        {/* Quick Help Alert */}
        <Alert 
          severity="info" 
          icon={<QuestionAnswer />}
          sx={{ 
            mb: 3,
            borderRadius: 2,
            bgcolor: theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.1)' : 'rgba(2, 136, 209, 0.1)',
            border: theme.palette.mode === 'dark' ? '1px solid rgba(96, 165, 250, 0.2)' : '1px solid rgba(2, 136, 209, 0.3)',
            '& .MuiAlert-icon': {
              color: theme.palette.mode === 'dark' ? '#60A5FA' : theme.palette.info.main
            }
          }}
        >
          <Typography variant="body2" sx={{ fontWeight: 500 }}>
            <strong>Quick Tip:</strong> Use the filters below to find the right contact or check our FAQ section for instant answers!
          </Typography>
        </Alert>

        {/* FAQ Section */}
        <Paper 
          sx={{ 
            p: 4, 
            mb: 4,
            ...elevatedSurfaceStyle(theme)
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
            <Box 
              sx={{ 
                p: 1.5, 
                borderRadius: 2,
                bgcolor: theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.15)' : alpha(theme.palette.primary.main, 0.1)
              }}
            >
              <HelpOutline sx={{ fontSize: 32, color: 'primary.main' }} />
            </Box>
            <Box>
              <Typography variant="h5" sx={{ fontWeight: 700 }}>
                Frequently Asked Questions
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Quick answers to common queries
              </Typography>
            </Box>
          </Box>
          {faqs.map((faq, idx) => (
            <Accordion 
              key={idx}
              sx={{ 
                mb: 1.5,
                borderRadius: 2,
                ...softInsetStyle(theme),
                '&:before': { display: 'none' },
                boxShadow: 'none',
                '&:hover': {
                  bgcolor: theme.palette.mode === 'dark' ? 'rgba(26, 31, 46, 0.6)' : 'grey.100'
                }
              }}
            >
              <AccordionSummary 
                expandIcon={<ExpandMore sx={{ color: 'primary.main' }} />}
                sx={{ 
                  '& .MuiAccordionSummary-content': { my: 1.5 }
                }}
              >
                <Typography variant="body1" sx={{ fontWeight: 600 }}>
                  {faq.question}
                </Typography>
              </AccordionSummary>
              <AccordionDetails sx={{ pt: 0, pb: 2 }}>
                <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.7 }}>
                  {faq.answer}
                </Typography>
              </AccordionDetails>
            </Accordion>
          ))}
        </Paper>

        {/* Contact Cards Section */}
        <Paper 
          sx={{ 
            p: 3, 
            mb: 3,
            ...elevatedSurfaceStyle(theme)
          }}
        >
          <TextField
            fullWidth
            placeholder="Search by name, role, or issue..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search sx={{ color: 'primary.main' }} />
                </InputAdornment>
              ),
              endAdornment: searchQuery && (
                <InputAdornment position="end">
                  <IconButton size="small" onClick={() => setSearchQuery('')}>
                    <Close fontSize="small" />
                  </IconButton>
                </InputAdornment>
              )
            }}
            sx={{ 
              mb: 3,
              '& .MuiOutlinedInput-root': {
                borderRadius: 2,
                bgcolor: theme.palette.mode === 'dark' ? 'rgba(26, 31, 46, 0.4)' : 'grey.50',
                '&:hover': {
                  bgcolor: theme.palette.mode === 'dark' ? 'rgba(26, 31, 46, 0.6)' : 'grey.100'
                }
              }
            }}
          />

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
            <Box 
              sx={{ 
                p: 1, 
                borderRadius: 1.5,
                bgcolor: theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.15)' : alpha(theme.palette.primary.main, 0.1)
              }}
            >
              <FilterList sx={{ fontSize: 20, color: 'primary.main' }} />
            </Box>
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              I need help with:
            </Typography>
          </Box>

          <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
            {issueFilters.map((filter) => (
              <Chip
                key={filter.value}
                label={`${filter.icon} ${filter.label}`}
                onClick={() => setSelectedIssue(filter.value)}
                color={selectedIssue === filter.value ? 'primary' : 'default'}
                variant={selectedIssue === filter.value ? 'filled' : 'outlined'}
                sx={{ 
                  borderRadius: 2,
                  fontWeight: 500,
                  px: 0.5,
                  transition: 'all 0.2s',
                  ...(selectedIssue === filter.value && {
                    bgcolor: theme.palette.mode === 'dark' ? filter.color : 'rgba(96, 165, 250, 0.2)',
                    color: theme.palette.mode === 'dark' ? '#fff' : filter.color,
                    borderColor: filter.color
                  }),
                  '&:hover': {
                    bgcolor: theme.palette.mode === 'dark' 
                      ? 'rgba(96, 165, 250, 0.3)'
                      : 'rgba(96, 165, 250, 0.15)',
                    borderColor: filter.color,
                    transform: 'translateY(-2px)',
                    boxShadow: theme.palette.mode === 'dark'
                      ? '0 4px 12px rgba(96, 165, 250, 0.3)'
                      : '0 4px 12px rgba(96, 165, 250, 0.3)'
                  }
                }}
              />
            ))}
          </Box>
        </Paper>

        {/* Contact Cards */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 600, display: 'inline' }}>
            {selectedIssue === 'all' ? 'All Contacts' : `Contacts for ${issueFilters.find(f => f.value === selectedIssue)?.label}`}
          </Typography>
          <Chip 
            label={filteredContacts.length} 
            size="small" 
            sx={{ 
              ml: 1,
              bgcolor: theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.2)' : alpha(theme.palette.primary.main, 0.15),
              color: 'primary.main',
              fontWeight: 600
            }} 
          />
        </Box>
        <Stack direction="row" spacing={0.5}>
          <IconButton 
            onClick={() => setViewMode('grid')} 
            color={viewMode === 'grid' ? 'primary' : 'default'}
            size="small"
            sx={{
              border: viewMode === 'grid' ? '1px solid' : '1px solid transparent',
              borderColor: 'primary.main',
              borderRadius: 1.5,
              bgcolor: viewMode === 'grid' 
                ? theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.15)' : alpha(theme.palette.primary.main, 0.1)
                : 'transparent'
            }}
          >
            <ViewModule />
          </IconButton>
          <IconButton 
            onClick={() => setViewMode('list')} 
            color={viewMode === 'list' ? 'primary' : 'default'}
            size="small"
            sx={{
              border: viewMode === 'list' ? '1px solid' : '1px solid transparent',
              borderColor: 'primary.main',
              borderRadius: 1.5,
              bgcolor: viewMode === 'list' 
                ? theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.15)' : alpha(theme.palette.primary.main, 0.1)
                : 'transparent'
            }}
          >
            <ViewList />
          </IconButton>
          <IconButton 
            onClick={() => setViewMode('table')} 
            color={viewMode === 'table' ? 'primary' : 'default'}
            size="small"
            sx={{
              border: viewMode === 'table' ? '1px solid' : '1px solid transparent',
              borderColor: 'primary.main',
              borderRadius: 1.5,
              bgcolor: viewMode === 'table' 
                ? theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.15)' : alpha(theme.palette.primary.main, 0.1)
                : 'transparent'
            }}
          >
            <TableRows />
          </IconButton>
        </Stack>
      </Box>

      {filteredContacts.length === 0 ? (
        <Paper 
          sx={{ 
            ...emptyStateStyle(theme),
            ...elevatedSurfaceStyle(theme)
          }}
        >
          <Typography variant="h6" color="text.secondary" sx={{ mb: 1 }}>
            No contacts found
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Try adjusting your filters or search query.
          </Typography>
        </Paper>
      ) : (
        <Box>
          {/* Grid View */}
          {viewMode === 'grid' && (
            <Grid container spacing={3}>
              {filteredContacts.map((contact) => (
                <Grid size={{ xs: 12, md: 6 }} key={contact.id}>
                  <Card 
                    sx={{ 
                      height: '100%',
                      ...elevatedSurfaceStyle(theme),
                      ...interactiveLiftStyle(theme)
                    }}
                  >
                    <CardContent>
                      {/* Header with Avatar */}
                      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2, mb: 2 }}>
                        <Avatar 
                          sx={{ 
                            background: theme.palette.mode === 'dark'
                              ? 'linear-gradient(135deg, rgba(96, 165, 250, 0.3) 0%, rgba(52, 211, 153, 0.3) 100%)'
                              : 'linear-gradient(135deg, rgba(25, 118, 210, 0.8) 0%, rgba(52, 211, 153, 0.8) 100%)',
                            width: 56, 
                            height: 56, 
                            fontSize: '1.5rem',
                            boxShadow: theme.palette.mode === 'dark'
                              ? '0 4px 12px rgba(96, 165, 250, 0.3)'
                              : 3
                          }}
                        >
                          {getRoleIcon(contact.role)}
                        </Avatar>
                        <Box sx={{ flexGrow: 1 }}>
                          <Typography variant="h6" sx={{ fontWeight: 600 }}>
                            {contact.name}
                          </Typography>
                          <Chip
                            label={contact.role}
                            size="small"
                            color={getRoleColor(contact.role)}
                            sx={{ mt: 0.5 }}
                          />
                          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                            {contact.department}
                          </Typography>
                        </Box>
                      </Box>

                      <Divider sx={{ my: 2, opacity: 0.5 }} />

                      {/* Contact Information */}
                      <List dense>
                        <ListItem sx={{ px: 0 }}>
                          <ListItemIcon sx={{ minWidth: 40 }}>
                            <Email sx={{ color: 'primary.main' }} />
                          </ListItemIcon>
                          <ListItemText
                            primary={
                              <a 
                                href={`mailto:${contact.email}`} 
                                style={{ 
                                  textDecoration: 'none', 
                                  color: 'inherit',
                                  fontSize: '0.875rem'
                                }}
                              >
                                {contact.email}
                              </a>
                            }
                          />
                        </ListItem>
                        <ListItem sx={{ px: 0 }}>
                          <ListItemIcon sx={{ minWidth: 40 }}>
                            <Phone sx={{ color: 'primary.main' }} />
                          </ListItemIcon>
                          <ListItemText
                            primary={
                              <a 
                                href={`tel:${contact.phone}`} 
                                style={{ 
                                  textDecoration: 'none', 
                                  color: 'inherit',
                                  fontSize: '0.875rem'
                                }}
                              >
                                {contact.phone}
                              </a>
                            }
                          />
                        </ListItem>
                        <ListItem sx={{ px: 0 }}>
                          <ListItemIcon sx={{ minWidth: 40 }}>
                            <Schedule sx={{ color: 'primary.main' }} />
                          </ListItemIcon>
                          <ListItemText 
                            primary={contact.officeHours}
                            primaryTypographyProps={{ fontSize: '0.875rem' }}
                          />
                        </ListItem>
                      </List>

                      {/* Responsibilities */}
                      {contact.responsibilities && contact.responsibilities.length > 0 && (
                        <Box 
                          sx={{ 
                            mt: 2, 
                            p: 1.5, 
                            bgcolor: theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.1)' : 'rgba(25, 118, 210, 0.05)',
                            border: theme.palette.mode === 'dark' ? '1px solid rgba(96, 165, 250, 0.2)' : '1px solid rgba(25, 118, 210, 0.1)',
                            borderRadius: 2
                          }}
                        >
                          <Typography variant="caption" sx={{ fontWeight: 600, display: 'block', mb: 1, color: 'primary.main' }}>
                            Can help with:
                          </Typography>
                          <Stack spacing={0.5}>
                            {contact.responsibilities.map((resp, idx) => (
                              <Typography key={idx} variant="caption" color="text.secondary">
                                • {resp}
                              </Typography>
                            ))}
                          </Stack>
                        </Box>
                      )}

                      {/* Action Buttons */}
                      <Box sx={{ mt: 2, display: 'flex', gap: 1 }}>
                        <Button
                          variant="contained"
                          size="small"
                          startIcon={<WhatsApp />}
                          href={`https://wa.me/${contact.phone.replace(/[^0-9]/g, '')}`}
                          target="_blank"
                          sx={{ 
                            flex: 1,
                            bgcolor: '#25D366',
                            borderRadius: 2,
                            textTransform: 'none',
                            fontWeight: 600,
                            '&:hover': { 
                              bgcolor: '#128C7E',
                              transform: 'translateY(-2px)',
                              boxShadow: '0 4px 12px rgba(37, 211, 102, 0.4)'
                            }
                          }}
                        >
                          WhatsApp
                        </Button>
                        <Button
                          variant="outlined"
                          size="small"
                          startIcon={<Email />}
                          href={`mailto:${contact.email}`}
                          sx={{ 
                            flex: 1,
                            borderRadius: 2,
                            textTransform: 'none',
                            fontWeight: 600,
                            borderWidth: 2,
                            '&:hover': {
                              borderWidth: 2,
                              transform: 'translateY(-2px)',
                              boxShadow: theme.palette.mode === 'dark'
                                ? '0 4px 12px rgba(96, 165, 250, 0.3)'
                                : '0 4px 12px rgba(25, 118, 210, 0.3)'
                            }
                          }}
                        >
                          Email
                        </Button>
                        <Button
                          variant="outlined"
                          size="small"
                          startIcon={<Phone />}
                          href={`tel:${contact.phone}`}
                          sx={{ 
                            flex: 1,
                            borderRadius: 2,
                            textTransform: 'none',
                            fontWeight: 600,
                            borderWidth: 2,
                            '&:hover': {
                              borderWidth: 2,
                              transform: 'translateY(-2px)',
                              boxShadow: theme.palette.mode === 'dark'
                                ? '0 4px 12px rgba(96, 165, 250, 0.3)'
                                : '0 4px 12px rgba(25, 118, 210, 0.3)'
                            }
                          }}
                        >
                          Call
                        </Button>
                      </Box>
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>
          )}

          {/* List View */}
          {viewMode === 'list' && (
            <Stack spacing={2}>
              {filteredContacts.map((contact) => (
                <Card 
                  key={contact.id} 
                  sx={{ 
                    ...elevatedSurfaceStyle(theme),
                    ...interactiveLiftStyle(theme),
                    '&:hover': {
                      ...interactiveLiftStyle(theme)['&:hover'],
                      transform: 'translateY(-2px)'
                    }
                  }}
                >
                  <CardContent>
                    <Box sx={{ display: 'flex', gap: 3, flexWrap: 'wrap', alignItems: 'center' }}>
                      {/* Left - Avatar & Basic Info */}
                      <Box sx={{ display: 'flex', gap: 2, flex: '0 0 auto', alignItems: 'center' }}>
                        <Avatar 
                          sx={{ 
                            background: theme.palette.mode === 'dark'
                              ? 'linear-gradient(135deg, rgba(96, 165, 250, 0.3) 0%, rgba(52, 211, 153, 0.3) 100%)'
                              : 'linear-gradient(135deg, rgba(25, 118, 210, 0.8) 0%, rgba(52, 211, 153, 0.8) 100%)',
                            width: 56, 
                            height: 56, 
                            fontSize: '1.5rem',
                            boxShadow: theme.palette.mode === 'dark'
                              ? '0 4px 12px rgba(96, 165, 250, 0.3)'
                              : 3
                          }}
                        >
                          {getRoleIcon(contact.role)}
                        </Avatar>
                        <Box>
                          <Typography variant="h6" sx={{ fontWeight: 600 }}>
                            {contact.name}
                          </Typography>
                          <Box sx={{ display: 'flex', gap: 1, mt: 0.5, flexWrap: 'wrap', alignItems: 'center' }}>
                            <Chip
                              label={contact.role}
                              size="small"
                              color={getRoleColor(contact.role)}
                            />
                            <Typography variant="body2" color="text.secondary">
                              • {contact.department}
                            </Typography>
                          </Box>
                        </Box>
                      </Box>

                      <Divider orientation="vertical" flexItem sx={{ mx: 1, display: { xs: 'none', md: 'block' } }} />

                      {/* Middle - Contact Info */}
                      <Box sx={{ flex: '1 1 280px' }}>
                        <Stack spacing={1}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Email fontSize="small" sx={{ color: 'primary.main' }} />
                            <Typography variant="body2" fontSize="0.875rem">
                              <a href={`mailto:${contact.email}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                                {contact.email}
                              </a>
                            </Typography>
                          </Box>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Phone fontSize="small" sx={{ color: 'primary.main' }} />
                            <Typography variant="body2" fontSize="0.875rem">
                              <a href={`tel:${contact.phone}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                                {contact.phone}
                              </a>
                            </Typography>
                          </Box>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Schedule fontSize="small" sx={{ color: 'primary.main' }} />
                            <Typography variant="body2" fontSize="0.875rem">{contact.officeHours}</Typography>
                          </Box>
                        </Stack>
                      </Box>

                      {/* Right - Actions */}
                      <Box sx={{ display: 'flex', gap: 1, flex: '0 0 auto', ml: 'auto' }}>
                        <Button
                          variant="contained"
                          size="small"
                          startIcon={<WhatsApp />}
                          href={`https://wa.me/${contact.phone.replace(/[^0-9]/g, '')}`}
                          target="_blank"
                          sx={{ 
                            bgcolor: '#25D366',
                            borderRadius: 2,
                            textTransform: 'none',
                            fontWeight: 600,
                            '&:hover': { 
                              bgcolor: '#128C7E',
                              transform: 'translateY(-2px)',
                              boxShadow: '0 4px 12px rgba(37, 211, 102, 0.4)'
                            }
                          }}
                        >
                          WhatsApp
                        </Button>
                        <Button
                          variant="outlined"
                          size="small"
                          startIcon={<Email />}
                          href={`mailto:${contact.email}`}
                          sx={{ 
                            borderRadius: 2,
                            textTransform: 'none',
                            fontWeight: 600,
                            borderWidth: 2,
                            '&:hover': {
                              borderWidth: 2,
                              transform: 'translateY(-2px)',
                              boxShadow: theme.palette.mode === 'dark'
                                ? '0 4px 12px rgba(96, 165, 250, 0.3)'
                                : '0 4px 12px rgba(25, 118, 210, 0.3)'
                            }
                          }}
                        >
                          Email
                        </Button>
                        <Button
                          variant="outlined"
                          size="small"
                          startIcon={<Phone />}
                          href={`tel:${contact.phone}`}
                          sx={{ 
                            borderRadius: 2,
                            textTransform: 'none',
                            fontWeight: 600,
                            borderWidth: 2,
                            '&:hover': {
                              borderWidth: 2,
                              transform: 'translateY(-2px)',
                              boxShadow: theme.palette.mode === 'dark'
                                ? '0 4px 12px rgba(96, 165, 250, 0.3)'
                                : '0 4px 12px rgba(25, 118, 210, 0.3)'
                            }
                          }}
                        >
                          Call
                        </Button>
                      </Box>
                    </Box>

                    {/* Responsibilities below */}
                    {contact.responsibilities && contact.responsibilities.length > 0 && (
                      <Box 
                        sx={{ 
                          mt: 2, 
                          p: 1.5, 
                          bgcolor: theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.1)' : 'rgba(25, 118, 210, 0.05)',
                          border: theme.palette.mode === 'dark' ? '1px solid rgba(96, 165, 250, 0.2)' : '1px solid rgba(25, 118, 210, 0.1)',
                          borderRadius: 2
                        }}
                      >
                        <Typography variant="caption" sx={{ fontWeight: 600, display: 'block', mb: 1, color: 'primary.main' }}>
                          Can help with:
                        </Typography>
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                          {contact.responsibilities.map((resp, idx) => (
                            <Chip 
                              key={idx} 
                              label={resp} 
                              size="small" 
                              variant="outlined"
                              sx={{
                                borderColor: theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.3)' : 'primary.light',
                                color: 'text.secondary',
                                fontWeight: 500
                              }}
                            />
                          ))}
                        </Box>
                      </Box>
                    )}
                  </CardContent>
                </Card>
              ))}
            </Stack>
          )}

          {/* Table View */}
          {viewMode === 'table' && (
            <TableContainer 
              component={Paper}
              sx={{
                ...elevatedSurfaceStyle(theme)
              }}
            >
              <Table>
                <TableHead>
                  <TableRow 
                    sx={{ 
                      bgcolor: theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.05)' : 'grey.50'
                    }}
                  >
                    <TableCell sx={{ fontWeight: 700, fontSize: '0.875rem' }}>Contact</TableCell>
                    <TableCell sx={{ fontWeight: 700, fontSize: '0.875rem' }}>Role</TableCell>
                    <TableCell sx={{ fontWeight: 700, fontSize: '0.875rem' }}>Email</TableCell>
                    <TableCell sx={{ fontWeight: 700, fontSize: '0.875rem' }}>Phone</TableCell>
                    <TableCell sx={{ fontWeight: 700, fontSize: '0.875rem' }}>Office Hours</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700, fontSize: '0.875rem' }}>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredContacts.map((contact, index) => (
                    <TableRow 
                      key={contact.id} 
                      hover
                      sx={{
                        '&:hover': {
                          bgcolor: theme.palette.mode === 'dark' 
                            ? 'rgba(96, 165, 250, 0.08)' 
                            : 'rgba(25, 118, 210, 0.04)'
                        },
                        ...(index % 2 === 1 && {
                          bgcolor: theme.palette.mode === 'dark' ? 'rgba(26, 31, 46, 0.3)' : 'grey.50'
                        })
                      }}
                    >
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                          <Avatar 
                            sx={{ 
                              background: theme.palette.mode === 'dark'
                                ? 'linear-gradient(135deg, rgba(96, 165, 250, 0.3) 0%, rgba(52, 211, 153, 0.3) 100%)'
                                : 'linear-gradient(135deg, rgba(25, 118, 210, 0.8) 0%, rgba(52, 211, 153, 0.8) 100%)',
                              width: 40, 
                              height: 40
                            }}
                          >
                            {getRoleIcon(contact.role)}
                          </Avatar>
                          <Box>
                            <Typography variant="body2" sx={{ fontWeight: 600 }}>
                              {contact.name}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {contact.department}
                            </Typography>
                          </Box>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={contact.role}
                          size="small"
                          color={getRoleColor(contact.role)}
                        />
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" fontSize="0.875rem">
                          <a href={`mailto:${contact.email}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                            {contact.email}
                          </a>
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" fontSize="0.875rem">
                          <a href={`tel:${contact.phone}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                            {contact.phone}
                          </a>
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" fontSize="0.875rem">{contact.officeHours}</Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'flex-end' }}>
                          <IconButton
                            size="small"
                            href={`https://wa.me/${contact.phone.replace(/[^0-9]/g, '')}`}
                            target="_blank"
                            sx={{ 
                              color: '#25D366',
                              bgcolor: theme.palette.mode === 'dark' ? 'rgba(37, 211, 102, 0.1)' : alpha('#25D366', 0.1),
                              '&:hover': {
                                bgcolor: theme.palette.mode === 'dark' ? 'rgba(37, 211, 102, 0.2)' : alpha('#25D366', 0.2),
                                transform: 'scale(1.1)'
                              }
                            }}
                          >
                            <WhatsApp fontSize="small" />
                          </IconButton>
                          <IconButton
                            size="small"
                            href={`mailto:${contact.email}`}
                            color="primary"
                            sx={{
                              bgcolor: theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.1)' : alpha(theme.palette.primary.main, 0.1),
                              '&:hover': {
                                bgcolor: theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.2)' : alpha(theme.palette.primary.main, 0.2),
                                transform: 'scale(1.1)'
                              }
                            }}
                          >
                            <Email fontSize="small" />
                          </IconButton>
                          <IconButton
                            size="small"
                            href={`tel:${contact.phone}`}
                            color="primary"
                            sx={{
                              bgcolor: theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.1)' : alpha(theme.palette.primary.main, 0.1),
                              '&:hover': {
                                bgcolor: theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.2)' : alpha(theme.palette.primary.main, 0.2),
                                transform: 'scale(1.1)'
                              }
                            }}
                          >
                            <Phone fontSize="small" />
                          </IconButton>
                        </Box>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Box>
      )}

        {/* Organizational Chart Section - Mermaid */}
        <Paper 
          sx={{ 
            p: 4, 
            mb: 4,
            ...elevatedSurfaceStyle(theme)
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
            <Box 
              sx={{ 
                p: 1.5, 
                borderRadius: 2,
                bgcolor: theme.palette.mode === 'dark' ? 'rgba(96, 165, 250, 0.15)' : alpha(theme.palette.primary.main, 0.1)
              }}
            >
              <Business sx={{ fontSize: 32, color: 'primary.main' }} />
            </Box>
            <Box>
              <Typography variant="h5" sx={{ fontWeight: 700 }}>
                Placement Cell Organizational Chart
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Understanding the hierarchy helps you reach the right person faster
              </Typography>
            </Box>
          </Box>
          <Box 
            sx={{ 
              p: 2,
              borderRadius: 2,
              ...softInsetStyle(theme),
              overflow: 'auto'
            }}
          >
            <MermaidChart />
          </Box>
        </Paper>
      </Container>
    </Box>
  );
};

export default SupportDirectory;
