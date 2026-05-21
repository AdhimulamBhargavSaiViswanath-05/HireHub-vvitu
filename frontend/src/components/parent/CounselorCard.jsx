import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Avatar,
  Stack,
  Chip,
  CircularProgress,
  Alert,
  Button,
  useTheme,
  Card,
  CardContent,
  alpha
} from '@mui/material';
import PhoneIcon from '@mui/icons-material/Phone';
import EmailIcon from '@mui/icons-material/Email';
import SchoolIcon from '@mui/icons-material/School';
import DepartmentIcon from '@mui/icons-material/WorkOutline';
import { getChildCounselor } from '../../services/parentService';

const CounselorCard = ({ variant = 'default' }) => {
  const theme = useTheme();
  const isHeroCompact = variant === 'hero-compact';
  const [counselor, setCounselor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchCounselor();
  }, []);

  const fetchCounselor = async () => {
    setLoading(true);
    try {
      const response = await getChildCounselor();
      if (response.success && response.counselor) {
        setCounselor(response.counselor);
      } else {
        const rawMessage = String(response?.message || '');
        if (
          rawMessage.toLowerCase().includes('parent not found') ||
          rawMessage.toLowerCase().includes('child profile not found') ||
          rawMessage.toLowerCase().includes('child email not found')
        ) {
          setError('Counselor information is currently unavailable for this account.');
        } else {
          setError(response.message || 'No counselor assigned yet');
        }
      }
    } catch (err) {
      console.error('Error fetching counselor:', err);
      const rawMessage = String(err?.message || '');
      if (
        rawMessage.toLowerCase().includes('parent not found') ||
        rawMessage.toLowerCase().includes('child profile not found') ||
        rawMessage.toLowerCase().includes('child email not found')
      ) {
        setError('Counselor information is currently unavailable for this account.');
      } else {
        setError(err.message || 'Failed to load counselor information');
      }
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Card sx={{ borderRadius: isHeroCompact ? 2 : 2.5, width: '100%' }}>
        <CardContent sx={{ display: 'flex', justifyContent: 'center', py: isHeroCompact ? 3 : 6 }}>
          <CircularProgress size={40} />
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card sx={{ borderRadius: isHeroCompact ? 2 : 2.5, width: '100%' }}>
        <CardContent>
          <Alert severity="info">{error}</Alert>
        </CardContent>
      </Card>
    );
  }

  if (!counselor) {
    return (
      <Card sx={{ borderRadius: isHeroCompact ? 2 : 2.5, width: '100%' }}>
        <CardContent>
          <Alert severity="warning">Counselor information not available</Alert>
        </CardContent>
      </Card>
    );
  }

  if (isHeroCompact) {
    return (
      <Box
        sx={{
          width: '100%',
          p: 2,
          borderRadius: 2,
          bgcolor: theme.palette.mode === 'dark' ? 'rgba(10, 14, 26, 0.32)' : 'rgba(255, 255, 255, 0.2)',
          backdropFilter: 'blur(8px)',
          border: theme.palette.mode === 'dark' ? '1px solid rgba(96,165,250,0.24)' : '1px solid rgba(255,255,255,0.38)',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2, mb: 1.2 }}>
          <Avatar sx={{ width: 40, height: 40, bgcolor: 'primary.main', fontSize: '1rem', fontWeight: 700 }}>
            {String(counselor.name || 'C').charAt(0).toUpperCase()}
          </Avatar>
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={{ color: '#fff', fontWeight: 700, lineHeight: 1.2 }} noWrap>
              {counselor.name}
            </Typography>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.86)' }} noWrap>
              {counselor.designation || 'Counselor'}
            </Typography>
          </Box>
        </Box>

        {counselor.department && (
          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.86)', display: 'block', mb: 1 }}>
            Department: {counselor.department}
          </Typography>
        )}

        <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
          {counselor.email && (
            <Button
              size="small"
              variant="contained"
              startIcon={<EmailIcon />}
              href={`mailto:${counselor.email}`}
              sx={{ textTransform: 'none', borderRadius: 1.5 }}
            >
              Email
            </Button>
          )}
          {counselor.phone && (
            <Button
              size="small"
              variant="outlined"
              startIcon={<PhoneIcon />}
              href={`tel:${counselor.phone}`}
              sx={{ textTransform: 'none', borderRadius: 1.5, color: '#fff', borderColor: 'rgba(255,255,255,0.45)' }}
            >
              Call
            </Button>
          )}
        </Stack>
      </Box>
    );
  }

  return (
    <Card
      sx={{
        borderRadius: 2.5,
        background: theme.palette.mode === 'dark'
          ? 'linear-gradient(135deg, rgba(79, 172, 254, 0.1) 0%, rgba(76, 175, 80, 0.1) 100%)'
          : 'linear-gradient(135deg, rgba(25, 103, 210, 0.08) 0%, rgba(76, 175, 80, 0.08) 100%)',
        border: `1px solid ${alpha(theme.palette.primary.main, 0.2)}`,
        boxShadow: theme.palette.mode === 'dark'
          ? '0 4px 20px rgba(0, 0, 0, 0.3)'
          : '0 2px 12px rgba(0, 0, 0, 0.08)'
      }}
    >
      <CardContent>
        <Box sx={{ mb: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
            <SchoolIcon color="primary" sx={{ fontSize: 24 }} />
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              Your Child's Counselor
            </Typography>
          </Box>
          <Box sx={{ height: 2, bgcolor: 'primary.main', borderRadius: 1 }} />
        </Box>

        <Stack spacing={2.5}>
          {/* Counselor Avatar and Name */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Avatar
              sx={{
                width: 64,
                height: 64,
                bgcolor: 'primary.main',
                fontSize: '1.8rem',
                fontWeight: 700
              }}
            >
              {counselor.name.charAt(0).toUpperCase()}
            </Avatar>
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                {counselor.name}
              </Typography>
              {counselor.designation && (
                <Typography variant="body2" color="text.secondary">
                  {counselor.designation}
                </Typography>
              )}
              {counselor.isActive && (
                <Chip
                  label="Active"
                  size="small"
                  color="success"
                  variant="filled"
                  sx={{ mt: 0.8, height: 24 }}
                />
              )}
            </Box>
          </Box>

          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
            {/* Email */}
            {counselor.email && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <EmailIcon fontSize="small" color="primary" />
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="caption" color="text.secondary" display="block">
                    Email
                  </Typography>
                  <Typography
                    variant="body2"
                    sx={{
                      fontWeight: 500,
                      wordBreak: 'break-word',
                      whiteSpace: 'normal'
                    }}
                  >
                    {counselor.email}
                  </Typography>
                </Box>
              </Box>
            )}

            {/* Phone */}
            {counselor.phone && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <PhoneIcon fontSize="small" color="primary" />
                <Box>
                  <Typography variant="caption" color="text.secondary" display="block">
                    Phone
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 500 }}>
                    {counselor.phone}
                  </Typography>
                </Box>
              </Box>
            )}
          </Box>

          {/* Department */}
          {counselor.department && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, p: 1.5, bgcolor: alpha(theme.palette.primary.main, 0.1), borderRadius: 1.5 }}>
              <DepartmentIcon fontSize="small" color="primary" />
              <Box>
                <Typography variant="caption" color="text.secondary" display="block">
                  Department
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {counselor.department}
                </Typography>
              </Box>
            </Box>
          )}

          {/* Contact Button */}
          {counselor.email && (
            <Button
              variant="outlined"
              color="primary"
              startIcon={<EmailIcon />}
              href={`mailto:${counselor.email}`}
              fullWidth
              sx={{ mt: 1 }}
            >
              Send Email
            </Button>
          )}
        </Stack>
      </CardContent>
    </Card>
  );
};

export default CounselorCard;
