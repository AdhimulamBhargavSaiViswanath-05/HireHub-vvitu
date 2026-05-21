import { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  TextField,
  Alert
} from '@mui/material';
import Warning from '@mui/icons-material/Warning';

const WithdrawConfirmation = ({ open, onClose, application, onConfirm, isLoading }) => {
  const [reason, setReason] = useState('');

  const handleConfirm = () => {
    onConfirm(reason);
    setReason('');
  };

  const handleClose = () => {
    setReason('');
    onClose();
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth disableEnforceFocus>
      <DialogTitle>
        <Typography variant="h6" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Warning color="warning" />
          Withdraw Application
        </Typography>
      </DialogTitle>

      <DialogContent dividers>
        <Alert severity="warning" sx={{ mb: 3 }}>
          <Typography variant="subtitle2" gutterBottom>
            Are you sure you want to withdraw your application?
          </Typography>
          <Typography variant="body2">
            • This action cannot be undone<br />
            • You may not be able to reapply to this drive<br />
            • Your application history will show as "Withdrawn"
          </Typography>
        </Alert>

        <Typography variant="body2" gutterBottom>
          Company: <strong>{application?.company}</strong>
        </Typography>
        <Typography variant="body2" sx={{ mb: 2 }}>
          Position: <strong>{application?.position}</strong>
        </Typography>

        <TextField
          fullWidth
          multiline
          rows={3}
          label="Reason for Withdrawal (Optional)"
          placeholder="Please provide a reason..."
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={handleClose} disabled={isLoading}>
          Cancel
        </Button>
        <Button
          variant="contained"
          color="error"
          onClick={handleConfirm}
          disabled={isLoading}
        >
          {isLoading ? 'Withdrawing...' : 'Confirm Withdrawal'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default WithdrawConfirmation;
