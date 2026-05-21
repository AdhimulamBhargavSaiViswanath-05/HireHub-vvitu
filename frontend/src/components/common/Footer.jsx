import { Box, Typography } from '@mui/material';
import { useTheme } from '@mui/material/styles';

import GlobalWheelBackground from './GlobalWheelBackground';

const Footer = () => {

  const theme = useTheme();

  return (
    <>

      {/* Background Wheel */}
      <GlobalWheelBackground />

      {/* Footer */}
      <Box
        component="footer"
        sx={{
          position: 'fixed',

          left: 0,
          right: 0,
          bottom: 0,

          height: '42px',

          zIndex: 9999,

          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',

          backgroundColor:
            theme.palette.mode === 'dark'
              ? '#1A1F2E'
              : '#1B365D',

          color: 'white',

          overflow: 'hidden',

          margin: 0,
          padding: 0,

          boxShadow:
            theme.palette.mode === 'dark'
              ? '0 -1px 4px rgba(0,0,0,0.35)'
              : '0 -1px 2px rgba(0,0,0,0.05)'
        }}
      >

        <Typography
          variant="caption"
          sx={{
            color: 'rgba(255,255,255,0.92)',

            fontWeight: 400,

            fontSize: '0.78rem',

            letterSpacing: '0.2px',

            userSelect: 'none'
          }}
        >
          © {new Date().getFullYear()} Hire Hub | VVIT. All rights reserved.
        </Typography>

      </Box>

    </>
  );
};

export default Footer;