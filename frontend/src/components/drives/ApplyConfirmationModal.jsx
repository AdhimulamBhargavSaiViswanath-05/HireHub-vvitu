import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Box,
  Chip,
  Divider,
  Stack
} from '@mui/material';
import Business from '@mui/icons-material/Business';
import Work from '@mui/icons-material/Work';
import AccountBalance from '@mui/icons-material/AccountBalance';
import Schedule from '@mui/icons-material/Schedule';
import CheckCircle from '@mui/icons-material/CheckCircle';

const ApplyConfirmationModal = ({ open, onClose, drive, onViewDetails, onApply }) => {
  if (!drive) return null;

  const deadline = new Date(drive.deadline);
  const today = new Date();
  const daysLeft = Math.ceil((deadline - today) / (1000 * 60 * 60 * 24));

  return (
    <Dialog 
      open={open} 
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 2,
          boxShadow: 3
        }
      }}
    >
      <DialogTitle sx={{ pb: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <CheckCircle color="success" />
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            Ready to Apply?
          </Typography>
        </Box>
      </DialogTitle>

      <DialogContent>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          You're about to apply for this placement drive:
        </Typography>

        <Box
          sx={{
            bgcolor: 'background.paper',
            border: 1,
            borderColor: 'divider',
            borderRadius: 2,
            p: 2.5,
            mb: 2
          }}
        >
          {/* Company */}
          <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 1.5 }}>
            <Business color="primary" fontSize="small" />
            <Box>
              <Typography variant="caption" color="text.secondary" display="block">
                Company
              </Typography>
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                {drive.company}
              </Typography>
            </Box>
          </Stack>

          <Divider sx={{ my: 1.5 }} />

          {/* Role */}
          <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 1.5 }}>
            <Work color="action" fontSize="small" />
            <Box>
              <Typography variant="caption" color="text.secondary" display="block">
                Position
              </Typography>
              <Typography variant="body1" sx={{ fontWeight: 500 }}>
                {drive.role}
              </Typography>
            </Box>
          </Stack>

          <Divider sx={{ my: 1.5 }} />

          {/* CTC */}
          <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 1.5 }}>
            <AccountBalance color="action" fontSize="small" />
            <Box>
              <Typography variant="caption" color="text.secondary" display="block">
                Package
              </Typography>
              <Typography variant="h6" color="primary" sx={{ fontWeight: 700 }}>
                ₹{drive.ctc}L per annum
              </Typography>
            </Box>
          </Stack>

          <Divider sx={{ my: 1.5 }} />

          {/* Deadline */}
          <Stack direction="row" alignItems="center" spacing={1.5}>
            <Schedule color="action" fontSize="small" />
            <Box sx={{ flex: 1 }}>
              <Typography variant="caption" color="text.secondary" display="block">
                Application Deadline
              </Typography>
              <Typography variant="body2" sx={{ fontWeight: 500 }}>
                {deadline.toLocaleDateString('en-IN', { 
                  day: 'numeric', 
                  month: 'short', 
                  year: 'numeric' 
                })}
              </Typography>
            </Box>
            <Chip 
              label={`${daysLeft}d left`} 
              size="small" 
              color={daysLeft <= 2 ? 'error' : daysLeft <= 7 ? 'warning' : 'success'}
            />
          </Stack>
        </Box>

        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', textAlign: 'center' }}>
          Choose an action below to proceed
        </Typography>
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
        <Button 
          onClick={onClose} 
          variant="outlined"
          sx={{ minWidth: 100 }}
        >
          Cancel
        </Button>
        <Button 
          onClick={onViewDetails}
          variant="outlined"
          color="primary"
          sx={{ minWidth: 120 }}
        >
          View Details
        </Button>
        <Button 
          onClick={onApply}
          variant="contained"
          color="primary"
          sx={{ minWidth: 120 }}
        >
          Apply Now
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ApplyConfirmationModal;
