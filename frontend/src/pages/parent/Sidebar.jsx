import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Box,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Divider,
  Typography,
  Avatar,
  useTheme,
  alpha,
  Collapse
} from '@mui/material';
import DashboardIcon from '@mui/icons-material/Dashboard';
import PersonIcon from '@mui/icons-material/Person';
import AssignmentIcon from '@mui/icons-material/Assignment';
import AssessmentIcon from '@mui/icons-material/Assessment';
import CalendarIcon from '@mui/icons-material/CalendarMonth';
import ExpandLess from '@mui/icons-material/ExpandLess';
import ExpandMore from '@mui/icons-material/ExpandMore';

export default function ParentSidebar() {
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();
  const userName = sessionStorage.getItem('userName') || 'Parent';
  const userEmail = sessionStorage.getItem('userEmail') || '';
  const childEmail = sessionStorage.getItem('childEmail') || '';

  const handleNavClick = (path) => {
    navigate(path);
  };

  const isActive = (path) => {
    return location.pathname === path || location.pathname.startsWith(path + '/');
  };

  const menuItems = [
    {
      title: 'Dashboard',
      icon: <DashboardIcon />,
      path: '/parent/dashboard'
    },
    {
      title: 'My Child Profile',
      icon: <PersonIcon />,
      path: '/parent/child-profile'
    },
    {
      title: 'Applications',
      icon: <AssignmentIcon />,
      path: '/parent/applications'
    },
    {
      title: 'Calendar',
      icon: <CalendarIcon />,
      path: '/parent/calendar'
    },
    {
      title: 'College Analytics',
      icon: <AssessmentIcon />,
      path: '/parent/analytics'
    }
  ];

  return (
    <Box
      sx={{
        width: 280,
        height: '100vh',
        position: 'fixed',
        left: 0,
        top: 0,
        bgcolor: theme.palette.mode === 'dark' ? 'background.paper' : '#FFFFFF',
        borderRight: `1px solid ${theme.palette.divider}`,
        display: 'flex',
        flexDirection: 'column',
        zIndex: 1200,
        boxShadow: theme.palette.mode === 'dark' 
          ? 'none' 
          : '2px 0 8px rgba(0, 0, 0, 0.05)'
      }}
    >
      {/* Header */}
      <Box
        sx={{
          p: 3,
          background: theme.palette.mode === 'dark'
            ? 'linear-gradient(135deg, rgba(96, 165, 250, 0.15) 0%, rgba(52, 211, 153, 0.15) 100%)'
            : 'linear-gradient(135deg, #1B365D 0%, #2C5F8D 100%)',
          color: '#fff'
        }}
      >
        <Typography variant="h5" fontWeight={700} sx={{ mb: 0.5 }}>
          HireHub
        </Typography>
        <Typography variant="body2" sx={{ opacity: 0.9 }}>
          Parent Portal
        </Typography>
      </Box>

      {/* User Profile */}
      <Box sx={{ p: 2, bgcolor: alpha(theme.palette.primary.main, 0.05) }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Avatar
            sx={{
              width: 48,
              height: 48,
              bgcolor: theme.palette.primary.main,
              fontSize: '1.2rem',
              fontWeight: 600
            }}
          >
            {userName.charAt(0).toUpperCase()}
          </Avatar>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="body1" fontWeight={600} noWrap>
              {userName}
            </Typography>
            <Typography variant="caption" color="text.secondary" noWrap>
              {userEmail}
            </Typography>
            {childEmail && (
              <Typography variant="caption" color="primary" display="block" noWrap>
                Child: {childEmail}
              </Typography>
            )}
          </Box>
        </Box>
      </Box>

      <Divider />

      {/* Navigation Menu */}
      <Box sx={{ flex: 1, overflowY: 'auto', py: 1 }}>
        <List>
          {menuItems.map((item) => {
            const active = isActive(item.path);
            
            return (
              <ListItem key={item.title} disablePadding sx={{ px: 1 }}>
                <ListItemButton
                  onClick={() => handleNavClick(item.path)}
                  sx={{
                    borderRadius: 2,
                    mb: 0.5,
                    bgcolor: active 
                      ? alpha(theme.palette.primary.main, 0.15)
                      : 'transparent',
                    color: active 
                      ? theme.palette.primary.main
                      : theme.palette.text.primary,
                    '&:hover': {
                      bgcolor: active
                        ? alpha(theme.palette.primary.main, 0.2)
                        : alpha(theme.palette.action.hover, 0.08)
                    }
                  }}
                >
                  <ListItemIcon
                    sx={{
                      color: 'inherit',
                      minWidth: 40
                    }}
                  >
                    {item.icon}
                  </ListItemIcon>
                  <ListItemText
                    primary={item.title}
                    primaryTypographyProps={{
                      fontWeight: active ? 600 : 500,
                      fontSize: '0.95rem'
                    }}
                  />
                </ListItemButton>
              </ListItem>
            );
          })}
        </List>
      </Box>

      <Divider />

      {/* Footer */}
      <Box sx={{ p: 2 }}>
        <Typography variant="caption" color="text.secondary" align="center" display="block">
          © 2025 HireHub
        </Typography>
        <Typography variant="caption" color="text.secondary" align="center" display="block">
          Parent Portal v2.0
        </Typography>
      </Box>
    </Box>
  );
}
