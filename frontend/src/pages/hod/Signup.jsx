import { useState } from 'react';
import { useNavigate, Link as RouterLink } from 'react-router-dom';
import {
  Box,
  Card,
  TextField,
  Button,
  Typography,
  Link,
  Alert,
  Grid,
  InputAdornment,
  IconButton,
  Chip
} from '@mui/material';
import {
  Visibility as VisibilityIcon,
  VisibilityOff as VisibilityOffIcon,
  SupervisorAccount as SupervisorAccountIcon,
  ArrowBack as ArrowBackIcon
} from '@mui/icons-material';
import { useAuth } from '../../context/AuthContext';
import OAuthProviderButtons from '../../components/auth/OAuthProviderButtons';
import toast from 'react-hot-toast';

const HodSignup = () => {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    department: '',
    rollNumber: '', // Using rollNumber field for Employee ID
    password: '',
    confirmPassword: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const { signup } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Validate firstName
    if (formData.firstName.trim().length < 2) {
      setError('First name must be at least 2 characters long');
      return;
    }

    // Validate lastName
    if (formData.lastName.trim().length < 2) {
      setError('Last name must be at least 2 characters long');
      return;
    }

    // Validate phone number
    if (formData.phone.trim().length < 10 || formData.phone.trim().length > 15) {
      setError('Phone number must be 10-15 digits');
      return;
    }

    // Validate department
    if (formData.department.trim().length < 2) {
      setError('Department must be at least 2 characters long');
      return;
    }

    // Validate employee ID
    if (formData.rollNumber.trim().length < 4) {
      setError('Employee ID must be at least 4 characters long');
      return;
    }

    // Validate password
    if (formData.password.length < 8) {
      setError('Password must be at least 8 characters long');
      return;
    }

    // Validate password match
    if (formData.password !== formData.confirmPassword) {
      setError("Passwords don't match");
      return;
    }

    setLoading(true);

    try {
      await signup({
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        rollNumber: formData.rollNumber.trim(), // Employee ID
        branch: formData.department.trim(), // Department
        role: 'hod',
        password: formData.password
      });

      toast.success('Account created successfully! Please login.');
      navigate('/hod/login');
    } catch (err) {
      setError(err.message || 'Signup failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: 'background.default', p: 2 }}>
      <Card sx={{ p: 4, maxWidth: 600, width: '100%', boxShadow: 3 }}>
        {/* Back Button */}
        <Box sx={{ mb: 2 }}>
          <Button
            startIcon={<ArrowBackIcon />}
            onClick={() => navigate('/select-role')}
            size="small"
            sx={{ color: 'text.secondary' }}
          >
            Back to Role Selection
          </Button>
        </Box>

        <Box sx={{ textAlign: 'center', mb: 4 }}>
          <Box component="img" src={`${import.meta.env.BASE_URL}logo.png`} alt="Hire Hub" loading="lazy" sx={{ height: 60, mb: 2 }} />
          <Typography variant="h5" sx={{ fontWeight: 700, mb: 1 }}>
            HOD Registration
          </Typography>
          <Chip
            icon={<SupervisorAccountIcon />}
            label="Head of Department"
            color="primary"
            size="small"
            sx={{ mb: 1 }}
          />
          <Typography variant="body2" color="text.secondary">
            Create your HOD account
          </Typography>
        </Box>

        {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

        <OAuthProviderButtons role="hod" mode="signup" />

        <form onSubmit={handleSubmit}>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <TextField 
                fullWidth 
                label="First Name" 
                name="firstName" 
                value={formData.firstName} 
                onChange={handleChange} 
                required
                inputProps={{ minLength: 2, maxLength: 50 }}
                helperText="Minimum 2 characters"
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField 
                fullWidth 
                label="Last Name" 
                name="lastName" 
                value={formData.lastName} 
                onChange={handleChange} 
                required
                inputProps={{ minLength: 2, maxLength: 50 }}
                helperText="Minimum 2 characters"
              />
            </Grid>
            <Grid item xs={12}>
              <TextField 
                fullWidth 
                label="Email Address" 
                name="email" 
                type="email" 
                value={formData.email} 
                onChange={handleChange} 
                required
                placeholder="hod@vvit.net"
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField 
                fullWidth 
                label="Phone Number" 
                name="phone" 
                value={formData.phone} 
                onChange={handleChange} 
                required
                inputProps={{ minLength: 10, maxLength: 15 }}
                helperText="10-15 digits"
                placeholder="+91 9876543210"
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField 
                fullWidth 
                label="Employee ID" 
                name="rollNumber" 
                value={formData.rollNumber} 
                onChange={handleChange} 
                required
                inputProps={{ minLength: 4, maxLength: 20 }}
                helperText="Minimum 4 characters"
                placeholder="HOD001"
              />
            </Grid>
            <Grid item xs={12}>
              <TextField 
                fullWidth 
                label="Department" 
                name="department" 
                value={formData.department} 
                onChange={handleChange} 
                required
                inputProps={{ minLength: 2, maxLength: 50 }}
                helperText="e.g., CSE, ECE, MECH, EEE"
                placeholder="CSE"
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                value={formData.password}
                onChange={handleChange}
                required
                inputProps={{ minLength: 8 }}
                helperText="Minimum 8 characters"
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton onClick={() => setShowPassword(!showPassword)}>
                        {showPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                      </IconButton>
                    </InputAdornment>
                  )
                }}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Confirm Password"
                name="confirmPassword"
                type={showConfirmPassword ? 'text' : 'password'}
                value={formData.confirmPassword}
                onChange={handleChange}
                required
                inputProps={{ minLength: 8 }}
                helperText="Re-enter your password"
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton onClick={() => setShowConfirmPassword(!showConfirmPassword)}>
                        {showConfirmPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                      </IconButton>
                    </InputAdornment>
                  )
                }}
              />
            </Grid>
          </Grid>

          <Button fullWidth type="submit" variant="contained" size="large" disabled={loading} sx={{ mt: 3 }}>
            {loading ? 'Creating Account...' : 'Create HOD Account'}
          </Button>

          <Box sx={{ textAlign: 'center', mt: 2 }}>
            <Typography variant="body2" color="text.secondary">
              Already have an account?{' '}
              <Link component={RouterLink} to="/hod/login" sx={{ fontWeight: 600, textDecoration: 'none' }}>
                Login here
              </Link>
            </Typography>
          </Box>
        </form>
      </Card>
    </Box>
  );
};

export default HodSignup;
