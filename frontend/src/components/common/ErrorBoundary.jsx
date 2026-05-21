import React from 'react';
import { Box, Container, Typography, Button, Paper } from '@mui/material';
import ErrorOutline from '@mui/icons-material/ErrorOutline';
import Refresh from '@mui/icons-material/Refresh';
import Home from '@mui/icons-material/Home';

/**
 * ERROR BOUNDARY COMPONENT
 * =========================
 * 
 * WHY DO WE NEED ERROR BOUNDARIES?
 * ---------------------------------
 * 1. PREVENTS WHITE SCREEN OF DEATH: When a component crashes, show a fallback UI instead of blank page
 * 2. BETTER USER EXPERIENCE: Users see a helpful error message instead of cryptic console errors
 * 3. ERROR RECOVERY: Provides options to retry or navigate away from broken components
 * 4. PREVENTS CASCADE FAILURES: Stops errors from crashing the entire application
 * 5. PRODUCTION SAFETY: Catches errors that slip through development testing
 * 
 * EXAMPLE:
 * Without Error Boundary: Component crashes → Entire app shows blank screen
 * With Error Boundary: Component crashes → Shows friendly "Something went wrong" message with retry button
 */

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { 
      hasError: false,
      error: null,
      errorInfo: null
    };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
    
    this.setState({
      error,
      errorInfo
    });
  }

  handleReset = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null
    });
  };

  render() {
    if (this.state.hasError) {
      return <ErrorFallback 
        error={this.state.error}
        errorInfo={this.state.errorInfo}
        onReset={this.handleReset}
      />;
    }

    return this.props.children;
  }
}

const ErrorFallback = ({ error, errorInfo, onReset }) => {
  const handleGoHome = () => {
    // Use window.location instead of navigate since ErrorBoundary might be outside Router
    window.location.href = '/';
  };

  return (
    <Container maxWidth="md" sx={{ mt: 8 }}>
      <Paper
        elevation={3}
        sx={{
          p: 4,
          textAlign: 'center',
          borderTop: '4px solid #f44336'
        }}
      >
        <ErrorOutline 
          sx={{ 
            fontSize: 80, 
            color: 'error.main',
            mb: 2 
          }} 
        />
        
        <Typography variant="h4" gutterBottom color="error">
          Oops! Something went wrong
        </Typography>
        
        <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
          We apologize for the inconvenience. An unexpected error occurred.
        </Typography>

        {process.env.NODE_ENV === 'development' && error && (
          <Box 
            sx={{ 
              mt: 3, 
              p: 2, 
              bgcolor: '#f5f5f5', 
              borderRadius: 1,
              textAlign: 'left',
              maxHeight: '200px',
              overflow: 'auto'
            }}
          >
            <Typography variant="body2" component="pre" sx={{ fontFamily: 'monospace', fontSize: '0.875rem' }}>
              {error.toString()}
              {errorInfo && errorInfo.componentStack}
            </Typography>
          </Box>
        )}

        <Box sx={{ mt: 4, display: 'flex', gap: 2, justifyContent: 'center' }}>
          <Button
            variant="contained"
            color="primary"
            startIcon={<Refresh />}
            onClick={onReset}
          >
            Try Again
          </Button>
          
          <Button
            variant="outlined"
            color="primary"
            startIcon={<Home />}
            onClick={handleGoHome}
          >
            Go to Home
          </Button>
        </Box>
      </Paper>
    </Container>
  );
};

export default ErrorBoundary;
