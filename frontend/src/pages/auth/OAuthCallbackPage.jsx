import { useEffect } from 'react';
import { Box, CircularProgress, Typography } from '@mui/material';
import { useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { decodeJWT } from '../../utils/jwtUtils';
import { resolvePostAuthPath } from '../../utils/authRedirects';
import { getAppUrl } from '../../config/apiBase';

const safeParseUser = (value) => {
  if (!value) return null;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
};

const OAuthCallbackPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  useEffect(() => {
    const error = searchParams.get('error');
    const accessToken = searchParams.get('access_token');
    const userParam = searchParams.get('user');
    const role = searchParams.get('role');
    const returnTo = searchParams.get('returnTo');

    if (error) {
      toast.error(`OAuth sign-in failed: ${error}`);
      navigate('/select-role', { replace: true });
      return;
    }

    if (!accessToken) {
      toast.error('OAuth sign-in did not return a token.');
      navigate('/select-role', { replace: true });
      return;
    }

    const parsedUser = safeParseUser(userParam);
    const decoded = decodeJWT(accessToken);
    const decodedUser = {
      email: decoded?.email,
      firstName: decoded?.firstName,
      lastName: decoded?.lastName,
      name: decoded?.name,
      role: decoded?.role || role,
      rollNumber: decoded?.rollNumber,
      department: decoded?.department,
      childEmail: decoded?.childEmail,
      branch: decoded?.branch,
      programCode: decoded?.programCode,
      branchName: decoded?.branchName,
      admissionYear: decoded?.admissionYear,
      passoutYear: decoded?.passoutYear,
      studentType: decoded?.studentType,
      counselorId: decoded?.counselorId,
      counselorEmail: decoded?.counselorEmail,
      profilePicture: decoded?.profilePicture,
      onboardingStatus: decoded?.onboardingStatus,
      isOnboardingComplete: decoded?.isOnboardingComplete,
      isActive: decoded?.isActive,
    };
    const userInfo = {
      ...decodedUser,
      ...(parsedUser || {}),
    };

    sessionStorage.setItem('access_token', accessToken);
    sessionStorage.setItem('user_info', JSON.stringify(userInfo));

    const targetPath = resolvePostAuthPath(userInfo, { returnTo });
    window.location.replace(getAppUrl(targetPath));
  }, [navigate, searchParams]);

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        bgcolor: 'background.default',
        px: 2,
      }}
    >
      <Box sx={{ textAlign: 'center' }}>
        <CircularProgress />
        <Typography variant="h6" sx={{ mt: 2, fontWeight: 700 }}>
          Completing secure sign-in...
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          Please wait while we redirect you to your authorized page.
        </Typography>
      </Box>
    </Box>
  );
};

export default OAuthCallbackPage;
