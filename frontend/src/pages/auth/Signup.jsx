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
  MenuItem,
  InputAdornment,
  IconButton
} from '@mui/material';
import {
  Visibility as VisibilityIcon,
  VisibilityOff as VisibilityOffIcon
} from '@mui/icons-material';
import { useAuth } from '../../context/AuthContext';
import { BRANCHES } from '../../utils/constants';
import OAuthProviderButtons from '../../components/auth/OAuthProviderButtons';
import toast from 'react-hot-toast';

const Signup = () => {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    rollNumber: '',
    branch: '',
    role: 'student',
    password: '',
    confirmPassword: '',
    childEmail: '' // For parent role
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

    // ✅ Validate firstName
    if (formData.firstName.trim().length < 2) {
      setError('First name must be at least 2 characters long');
      return;
    }

    // ✅ Validate lastName
    if (formData.lastName.trim().length < 2) {
      setError('Last name must be at least 2 characters long');
      return;
    }

    // ✅ Validate phone number
    if (formData.phone.trim().length < 10 || formData.phone.trim().length > 15) {
      setError('Phone number must be 10-15 digits');
      return;
    }

    // ✅ Validate rollNumber
    if (formData.role !== 'parent' && formData.rollNumber.trim().length < 4) {
      setError('Roll number must be at least 4 characters long');
      return;
    }

    // ✅ Validate branch
    if (formData.role !== 'parent' && !formData.branch) {
      setError('Please select a branch');
      return;
    }

    // ✅ Validate child email for parent role
    if (formData.role === 'parent' && !formData.childEmail) {
      setError('Please provide your child\'s email address');
      return;
    }

    // ✅ Validate password
    if (formData.password.length < 8) {
      setError('Password must be at least 8 characters long');
      return;
    }

    // ✅ Validate password match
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
        role: formData.role,
        password: formData.password
      };

      // Add role-specific fields
      if (formData.role === 'parent') {
        signupData.childEmail = formData.childEmail.trim();
      } else {
        signupData.rollNumber = formData.rollNumber.trim();
        signupData.branch = formData.branch;
      }

      await signup(signupData);

      toast.success('Account created successfully! Please login.');
      navigate('/login');
    } catch (err) {
      // ✅ FIX: show real backend error
      setError(err.message || 'Signup failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: 'background.default', p: 2 }}>
      <Card sx={{ p: 4, maxWidth: 600, width: '100%', boxShadow: 3 }}>
        <Box sx={{ textAlign: 'center', mb: 4 }}>
          <Box component="img" src={`${import.meta.env.BASE_URL}logo.png`} alt="Hire Hub" loading="lazy" sx={{ height: 60, mb: 2 }} />
          <Typography variant="h5" sx={{ fontWeight: 700, mb: 0.5 }}>
            Create Your Account
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Join Hire Hub | VVIT Placement Portal
          </Typography>
        </Box>

        {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

        <OAuthProviderButtons role={formData.role} mode="signup" />

        <form onSubmit={handleSubmit}>
          <Stack spacing={2}>
            {/* Role Selector - First Field */}
            <TextField 
                fullWidth 
                select 
                label="I am a" 
                name="role" 
                value={formData.role} 
                onChange={handleChange} 
                required
                helperText="Select your account type"
              >
                <MenuItem value="student">🎓 Student</MenuItem>
                <MenuItem value="cdc_member">👔 CDC Member</MenuItem>
                <MenuItem value="cdc_director">🎯 CDC Director</MenuItem>
                <MenuItem value="hod">👨‍💼 HOD</MenuItem>
                <MenuItem value="counselor">💼 Counselor</MenuItem>
                <MenuItem value="parent">👪 Parent</MenuItem>
                <MenuItem value="alumni">🎓 Alumni</MenuItem>
              </TextField>
            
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

            <TextField fullWidth label="Email Address" name="email" type="email" value={formData.email} onChange={handleChange} required />
            
            {/* Parent-specific field: Child Email */}
            {formData.role === 'parent' && (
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
            )}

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
            
            {/* Student/CDC/HOD/Counselor-specific fields */}
            {formData.role !== 'parent' && (
              <>
                <TextField 
                  fullWidth 
                  label="Roll Number" 
                  name="rollNumber" 
                  value={formData.rollNumber} 
                  onChange={handleChange} 
                  required
                  inputProps={{ minLength: 4, maxLength: 20 }}
                  helperText="Minimum 4 characters"
                />
                <TextField fullWidth select label="Branch" name="branch" value={formData.branch} onChange={handleChange} required>
                  {Object.values(BRANCHES).map(branch => (
                    <MenuItem key={branch} value={branch}>{branch}</MenuItem>
                  ))}
                </TextField>
              </>
            )}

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
          </Stack>

          <Button fullWidth type="submit" variant="contained" size="large" disabled={loading} sx={{ mt: 3 }}>
            {loading ? 'Creating Account...' : 'Create Account'}
          </Button>

          <Box sx={{ textAlign: 'center', mt: 2 }}>
            <Typography variant="body2">
              Already have an account?{' '}
              <Link component={RouterLink} to="/login" sx={{ fontWeight: 600 }}>
                Login here
              </Link>
            </Typography>
          </Box>
        </form>
      </Card>
    </Box>
  );
};

export default Signup;
