import React from 'react';
import { 
  Card, 
  CardContent, 
  Typography, 
  Box, 
  Chip, 
  LinearProgress,
  Stack,
  Alert,
  Divider 
} from '@mui/material';
import CheckCircle from '@mui/icons-material/CheckCircle';
import TrendingUp from '@mui/icons-material/TrendingUp';
import Lightbulb from '@mui/icons-material/Lightbulb';
import Star from '@mui/icons-material/Star';
import Warning from '@mui/icons-material/Warning';
import { elevatedSurfaceStyle, softInsetStyle } from '../../theme/designSystem';

const FeedbackView = ({ feedback }) => {
  if (!feedback) {
    return (
      <Alert severity="info" sx={{ mt: 2 }}>
        No feedback available yet. Your performance feedback will appear here once provided by the placement team.
      </Alert>
    );
  }

  const {
    categories = [],
    scores = {},
    comments,
    suggestions = [],
    strengthsIdentified = [],
    areasOfImprovement = [],
    providedAt
  } = feedback;

  return (
    <Card sx={(theme) => ({ ...elevatedSurfaceStyle(theme), mt: 3, borderLeft: '4px solid #1976d2' })}>
      <CardContent>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
          <Star sx={{ color: 'primary.main', mr: 1 }} />
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            Performance Feedback
          </Typography>
        </Box>

        {providedAt && (
          <Typography variant="caption" color="text.secondary" sx={{ mb: 2, display: 'block' }}>
            Provided on: {new Date(providedAt).toLocaleDateString()}
          </Typography>
        )}

        {/* Category Scores */}
        {categories.length > 0 && (
          <Box sx={{ mb: 3 }}>
            <Typography variant="subtitle2" sx={{ mb: 2, fontWeight: 600 }}>
              📊 Performance Scores
            </Typography>
            {categories.map((category) => (
              <Box key={category} sx={{ mb: 2 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                  <Typography variant="body2" sx={{ textTransform: 'capitalize' }}>
                    {category}
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {scores[category] || 0} / 10
                  </Typography>
                </Box>
                <LinearProgress 
                  variant="determinate" 
                  value={(scores[category] || 0) * 10}
                  sx={{ 
                    height: 8, 
                    borderRadius: 4,
                    bgcolor: 'grey.200',
                    '& .MuiLinearProgress-bar': {
                      bgcolor: scores[category] >= 7 ? 'success.main' : scores[category] >= 5 ? 'warning.main' : 'error.main'
                    }
                  }}
                />
              </Box>
            ))}
          </Box>
        )}

        {/* Comments */}
        {comments && (
          <Box sx={{ mb: 3 }}>
            <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>
              💬 Comments
            </Typography>
            <Typography variant="body2" sx={(theme) => ({ ...softInsetStyle(theme), p: 2, borderRadius: 1 })}>
              {comments}
            </Typography>
          </Box>
        )}

        <Divider sx={{ my: 2 }} />

        {/* Strengths */}
        {strengthsIdentified.length > 0 && (
          <Box sx={{ mb: 3 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
              <CheckCircle sx={{ color: 'success.main', mr: 1, fontSize: 20 }} />
              <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                Your Strengths
              </Typography>
            </Box>
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
              {strengthsIdentified.map((strength, idx) => (
                <Chip 
                  key={idx}
                  label={strength}
                  size="small"
                  color="success"
                  variant="outlined"
                />
              ))}
            </Stack>
          </Box>
        )}

        {/* Areas of Improvement */}
        {areasOfImprovement.length > 0 && (
          <Box sx={{ mb: 3 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
              <TrendingUp sx={{ color: 'warning.main', mr: 1, fontSize: 20 }} />
              <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                Areas to Improve
              </Typography>
            </Box>
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
              {areasOfImprovement.map((area, idx) => (
                <Chip 
                  key={idx}
                  label={area}
                  size="small"
                  color="warning"
                  variant="outlined"
                />
              ))}
            </Stack>
          </Box>
        )}

        {/* Suggestions */}
        {suggestions.length > 0 && (
          <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
              <Lightbulb sx={{ color: 'primary.main', mr: 1, fontSize: 20 }} />
              <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                Recommendations
              </Typography>
            </Box>
            <Box component="ul" sx={{ pl: 2, mt: 1 }}>
              {suggestions.map((suggestion, idx) => (
                <Typography 
                  key={idx} 
                  component="li" 
                  variant="body2" 
                  sx={{ mb: 0.5 }}
                >
                  {suggestion}
                </Typography>
              ))}
            </Box>
          </Box>
        )}
      </CardContent>
    </Card>
  );
};

export default FeedbackView;
