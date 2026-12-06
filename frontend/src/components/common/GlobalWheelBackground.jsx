import { useEffect, useState } from 'react';
import { Box } from '@mui/material';
import { useLocation } from 'react-router-dom';

/**
 * Floating VVIT wheel — visual size matched across marketing (zoom:1) and app (zoom:0.75).
 * App root uses zoom 0.75, so 70vh there ≈ 52.5vh of the real viewport.
 * Marketing pages force zoom:1, so we use 52.5vh there to keep the same on-screen size.
 *
 * Stacking: footer is z-index 1100; wheel must sit above it (pointer-events: none).
 */
const APP_ZOOM = 0.75;
const WHEEL_Z_INDEX = 2000;

const GlobalWheelBackground = () => {
  const [visible, setVisible] = useState(false);
  const { pathname } = useLocation();
  const isMarketing =
    pathname === '/' ||
    pathname === '/select-role' ||
    pathname.startsWith('/docs') ||
    pathname.endsWith('/login') ||
    pathname.endsWith('/signup');

  // Keep the wheel the same physical size as after login (app root zoom 0.75)
  const size = isMarketing ? `calc(70vh * ${APP_ZOOM})` : '70vh';
  const sizeMobile = isMarketing ? `calc(48vh * ${APP_ZOOM})` : '48vh';

  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(true), 100);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <Box
      aria-hidden
      className="wheel-container"
      sx={{
        position: 'fixed',
        bottom: 0,
        right: 0,
        width: size,
        height: size,
        transform: visible
          ? 'scale(1) translate(20%, 18.95%)'
          : 'scale(0.94) translate(20%, 18.95%)',
        opacity: visible ? 1 : 0,
        transition: 'opacity 420ms ease, transform 420ms ease',
        background: 'transparent',
        overflow: 'visible',
        pointerEvents: 'none',
        userSelect: 'none',
        zIndex: WHEEL_Z_INDEX,
        '@media (max-width: 768px)': {
          width: sizeMobile,
          height: sizeMobile,
          transform: visible
            ? 'scale(1) translate(20%, 15.5%)'
            : 'scale(0.94) translate(20%, 15.5%)',
        },
      }}
    >
      <Box
        component="img"
        src={`${import.meta.env.BASE_URL}wheel/VVIT.png`}
        alt=""
        sx={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          objectFit: 'contain',
          opacity: 0.2,
          animation: 'hirehubWheelSpin 60s linear infinite',
          filter: 'drop-shadow(0 10px 20px rgba(13, 36, 82, 0.16))',
          background: 'transparent',
          pointerEvents: 'none',
          '@media (prefers-reduced-motion: reduce)': {
            animation: 'none',
          },
        }}
      />

      <Box
        component="img"
        src={`${import.meta.env.BASE_URL}wheel/wheel_center.png`}
        alt=""
        sx={{
          position: 'absolute',
          top: '50%',
          left: '49.7%',
          transform: 'translate(-50%, -50%)',
          width: '34.21%',
          height: 'auto',
          zIndex: 2,
          opacity: 0.2,
          objectFit: 'contain',
          filter: 'drop-shadow(0 2px 6px rgba(13, 36, 82, 0.14))',
          background: 'transparent',
          pointerEvents: 'none',
        }}
      />
    </Box>
  );
};

export default GlobalWheelBackground;
