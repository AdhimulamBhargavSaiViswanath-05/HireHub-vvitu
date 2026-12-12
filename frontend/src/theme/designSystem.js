/**
 * Design System - Main Export
 *
 * Central export for all design system constants
 * Import from here to access all design system utilities
 *
 * Usage:
 * import { SPACING, BORDERS, STATUS_COLORS, TYPOGRAPHY_SCALE } from '@/theme/designSystem';
 */

// Import all design system modules first
import { SPACING } from './spacing';
import { BORDERS, FOCUS_OUTLINE, BORDER_RADIUS } from './borders';

// Re-export all design system modules
export * from './spacing';
export * from './borders';
export * from './colors';
export * from './typography';

/**
 * Common Component Styles
 * Pre-built style objects for common UI patterns
 */

/**
 * Page Background Style
 * Full-viewport background with theme-aware color
 */
export const pageBackgroundStyle = (theme) => ({
  bgcolor: theme.palette.mode === 'dark' ? 'background.default' : 'grey.50',
  minHeight: '100%',
  width: '100%',
  maxWidth: '100%',
  boxSizing: 'border-box',
});

/**
 * Single content-column contract for authenticated app pages.
 * MainLayout owns the outer maxWidth; pages must NOT nest a second competing maxWidth
 * around only the hero or only the body.
 */
export const PAGE_CONTENT_MAX_WIDTH = '1400px';

export const pageShellSx = {
  width: '100%',
  maxWidth: '100%',
  mx: 'auto',
  boxSizing: 'border-box',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'stretch',
};

/**
 * Page Container Style
 * Standard container style for all role pages
 */
export const pageContainerStyle = {
  width: '100%',
  maxWidth: '100%',
  boxSizing: 'border-box',
  py: SPACING.page.py,
  px: 0, // MainLayout owns horizontal gutter — avoid double padding
};

/**
 * Hero Section Style
 * Shared sizing and typography contract across role pages:
 * - shared vertical padding + minHeight for list/dashboard heroes
 * - consistent h3/h4 titles and body1/h6 subtitles
 * - width 100% of page shell; content may grow (e.g. profile actions)
 * - pages should not override py / mb / p on heroes
 */
export const heroSectionStyle = (theme) => ({
  width: '100%',
  maxWidth: '100%',
  boxSizing: 'border-box',
  display: 'flex',
  alignItems: 'center',
  background: theme.palette.mode === 'dark'
    ? 'linear-gradient(135deg, rgba(96, 165, 250, 0.15) 0%, rgba(52, 211, 153, 0.15) 100%)'
    : 'linear-gradient(135deg, #1B365D 0%, #2C5F8D 100%)',
  borderRadius: 3,
  px: { xs: 2.5, sm: 3, md: 3.5 },
  py: { xs: 2.5, md: 3 },
  minHeight: { xs: 128, md: 140 },
  mb: 2.5,
  position: 'relative',
  overflow: 'hidden',
  '& .MuiTypography-h3, & .MuiTypography-h4': {
    fontFamily: theme.typography.fontFamily,
    fontSize: '1.5rem',
    fontWeight: 700,
    lineHeight: 1.4,
  },
  '& .MuiTypography-body1, & .MuiTypography-h6': {
    fontFamily: theme.typography.fontFamily,
    fontSize: '1rem',
    fontWeight: 400,
    lineHeight: 1.5,
  },
  boxShadow: theme.palette.mode === 'dark'
    ? '0 8px 32px rgba(0, 0, 0, 0.4)'
    : '0 8px 32px rgba(27, 54, 93, 0.4)',
  '&::before': {
    content: '""',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: theme.palette.mode === 'dark'
      ? 'radial-gradient(circle at 50% 50%, rgba(96, 165, 250, 0.1) 0%, transparent 50%)'
      : 'radial-gradient(circle at 50% 50%, rgba(255, 255, 255, 0.1) 0%, transparent 50%)',
    pointerEvents: 'none'
  }
});

/**
 * Card Style
 * Standard card style with theme-aware borders
 */
export const cardStyle = (theme) => ({
  elevation: 0,
  ...BORDERS.card(theme),
  transition: 'all 0.2s ease',
  ...FOCUS_OUTLINE
});

/**
 * Clickable Card Style
 * Card with hover effect for interactive elements
 */
export const clickableCardStyle = (theme) => ({
  ...cardStyle(theme),
  cursor: 'pointer',
  '&:hover': {
    transform: 'translateY(-2px)',
    boxShadow: 4
  }
});

/**
 * Filter Bar Style
 * Standard filter/search bar layout
 */
export const filterBarStyle = {
  mb: SPACING.filterBar.mb,
  display: 'flex',
  gap: SPACING.filterBar.gap,
  alignItems: 'center',
  flexWrap: 'wrap'
};

/**
 * Button Group Style
 * Action button container
 */
export const buttonGroupStyle = {
  display: 'flex',
  gap: SPACING.buttonGroup,
  alignItems: 'center'
};

/**
 * Empty State Style
 * Standard empty state container
 */
export const emptyStateStyle = (theme) => ({
  ...SPACING.emptyState,
  textAlign: 'center',
  borderRadius: BORDER_RADIUS.medium,
  ...BORDERS.card(theme),
  background: theme.palette.mode === 'dark'
    ? 'rgba(96, 165, 250, 0.05)'
    : 'rgba(27, 54, 93, 0.02)'
});

/**
 * Stats Card Grid Style
 * Grid container for statistics cards
 */
export const statsGridStyle = {
  container: true,
  spacing: SPACING.cardGrid,
  sx: { mb: 4 }
};

/**
 * Stats Card Item Style
 * Individual stat card grid item (responsive)
 */
export const statsCardItemStyle = {
  xs: 12,
  sm: 6,
  md: 4,
  lg: 2.4
};

/**
 * Table Container Style
 * Standard table wrapper with scrolling
 */
export const tableContainerStyle = (theme) => ({
  overflowX: 'auto',
  ...BORDERS.card(theme),
  mb: SPACING.table.mb
});

/**
 * Elevated Surface Style
 * Reusable paper/card style for dense content sections.
 */
export const elevatedSurfaceStyle = (theme) => ({
  borderRadius: BORDER_RADIUS.large,
  bgcolor: theme.palette.mode === 'dark' ? 'rgba(26, 31, 46, 0.6)' : '#fff',
  ...BORDERS.card(theme),
  boxShadow: theme.palette.mode === 'dark'
    ? '0 4px 20px rgba(0, 0, 0, 0.3)'
    : '0 2px 12px rgba(0, 0, 0, 0.08)'
});

/**
 * Interactive Lift Style
 * Hover affordance for cards and panels.
 */
export const interactiveLiftStyle = (theme) => ({
  transition: 'all 0.3s',
  '&:hover': {
    boxShadow: theme.palette.mode === 'dark'
      ? '0 8px 32px rgba(96, 165, 250, 0.2)'
      : 6,
    transform: 'translateY(-4px)',
    borderColor: 'primary.main'
  }
});

/**
 * Soft Inset Style
 * Secondary container style for nested information blocks.
 */
export const softInsetStyle = (theme) => ({
  bgcolor: theme.palette.mode === 'dark' ? 'rgba(26, 31, 46, 0.4)' : 'grey.50',
  ...BORDERS.standard(theme)
});
