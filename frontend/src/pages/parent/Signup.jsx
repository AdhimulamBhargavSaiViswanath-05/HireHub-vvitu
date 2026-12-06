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
  Stack,
  InputAdornment,
  IconButton
} from '@mui/material';
import {
  Visibility as VisibilityIcon,
  VisibilityOff as VisibilityOffIcon
} from '@mui/icons-material';
import { useAuth } from '../../context/AuthContext';
import OAuthProviderButtons from '../../components/auth/OAuthProviderButtons';
import toast from 'react-hot-toast';

const ParentSignup = () => {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    childEmail: '',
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

    // Validate child email
    if (!formData.childEmail) {
      setError('Please provide your child\'s email address');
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
      const signupData = {
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        childEmail: formData.childEmail.trim(),
        role: 'parent',
        password: formData.password
      };

      await signup(signupData);

      toast.success('Account created successfully! Please login.');
      navigate('/parent/login');
    } catch (err) {
      setError(err.message || 'Signup failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box 
      sx={{ 
        minHeight: '100vh', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center', 
        bgcolor: 'background.default', 
        p: 2 
      }}
    >
      <Card sx={{ p: 4, maxWidth: 600, width: '100%', boxShadow: 3 }}>
        <Box sx={{ textAlign: 'center', mb: 4 }}>
          <Box 
            component="img" 
            src={`${import.meta.env.BASE_URL}logo.png`}
            alt="Hire Hub" 
            loading="lazy" 
            sx={{ height: 60, mb: 2 }} 
          />
          <Typography variant="h5" sx={{ fontWeight: 700, mb: 0.5 }}>
            Parent Registration
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Join Hire Hub | VVIT Placement Portal
          </Typography>
        </Box>

        {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

        <OAuthProviderButtons role="parent" mode="signup" />

        <form onSubmit={handleSubmit}>
          <Stack spacing={2}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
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
            </Stack>
            
            <TextField 
              fullWidth 
              label="Email Address" 
              name="email" 
              type="email" 
              value={formData.email} 
              onChange={handleChange} 
              required
              helperText="Your email for login"
            />
            
            <TextField 
              fullWidth 
              label="Child's Email (Student)" 
              name="childEmail" 
              type="email"
              value={formData.childEmail} 
              onChange={handleChange} 
              required
              helperText="Enter your child's registered student email"
            />
            
            <TextField 
              fullWidth 
              label="Phone Number" 
              name="phone" 
              value={formData.phone} 
                onChange={handleChange} 
                required
                inputProps={{ minLength: 10, maxLength: 15 }}
                helperText="10-15 digits"
              />
            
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
                    <IconButton
                      onClick={() => setShowPassword(!showPassword)}
                      edge="end"
                    >
                      {showPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                    </IconButton>
                  </InputAdornment>
                )
              }}
            />
            
            <TextField 
              fullWidth 
              label="Confirm Password" 
              name="confirmPassword" 
              type={showConfirmPassword ? 'text' : 'password'}
              value={formData.confirmPassword} 
              onChange={handleChange} 
              required
              helperText="Re-enter your password"
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      edge="end"
                    >
                      {showConfirmPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                    </IconButton>
                  </InputAdornment>
                )
              }}
            />
          </Stack>

          <Button
            fullWidth
            type="submit"
            variant="contained"
            size="large"
            disabled={loading}
            sx={{ mt: 3, py: 1.5 }}
          >
            {loading ? 'Creating Account...' : 'Sign Up'}
          </Button>

          <Box sx={{ textAlign: 'center', mt: 2 }}>
            <Typography variant="body2" color="text.secondary">
              Already have an account?{' '}
              <Link
                component={RouterLink}
                to="/parent/login"
                sx={{ fontWeight: 600 }}
              >
                Login
              </Link>
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              <Link
                component={RouterLink}
                to="/select-role"
                sx={{ fontWeight: 600 }}
              >
                ← Back to Role Selection
              </Link>
            </Typography>
          </Box>
        </form>
      </Card>
    </Box>
  );
};

export default ParentSignup;
