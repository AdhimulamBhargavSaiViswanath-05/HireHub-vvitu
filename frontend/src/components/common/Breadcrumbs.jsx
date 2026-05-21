import { Breadcrumbs as MuiBreadcrumbs, Link, Typography } from '@mui/material';
import NavigateNext from '@mui/icons-material/NavigateNext';
import { Link as RouterLink } from 'react-router-dom';

/**
 * Breadcrumbs component for navigation hierarchy
 * @param {Array} items - Array of breadcrumb items { label, path }
 * @param {string} current - Current page label
 * 
 * Usage:
 * <Breadcrumbs 
 *   items={[
 *     { label: 'Home', path: '/' },
 *     { label: 'Applications', path: '/applications' }
 *   ]}
 *   current="Application Details"
 * />
 */
export const Breadcrumbs = ({ items = [], current }) => {
  return (
    <MuiBreadcrumbs 
      separator={<NavigateNext fontSize="small" />}
      aria-label="breadcrumb"
      sx={{ mb: 2 }}
    >
      {items.map((item, index) => (
        <Link
          key={index}
          component={RouterLink}
          to={item.path}
          underline="hover"
          color="inherit"
          sx={{ display: 'flex', alignItems: 'center' }}
        >
          {item.label}
        </Link>
      ))}
      <Typography color="text.primary" sx={{ fontWeight: 600 }}>
        {current}
      </Typography>
    </MuiBreadcrumbs>
  );
};

export default Breadcrumbs;
