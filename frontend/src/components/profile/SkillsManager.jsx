import { useState } from 'react';
import {
  Box,
  Paper,
  Typography,
  Chip,
  TextField,
  IconButton,
  Stack
} from '@mui/material';
import Add from '@mui/icons-material/Add';
import Close from '@mui/icons-material/Close';

const SkillsManager = ({ skills = [], onSkillsChange, readOnly = false }) => {
  const [newSkill, setNewSkill] = useState('');

  const handleAddSkill = () => {
    if (newSkill.trim() && !skills.includes(newSkill.trim())) {
      onSkillsChange([...skills, newSkill.trim()]);
      setNewSkill('');
    }
  };

  const handleDeleteSkill = (skillToDelete) => {
    onSkillsChange(skills.filter(skill => skill !== skillToDelete));
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddSkill();
    }
  };

  const commonSkills = [
    'React', 'Node.js', 'Python', 'Java', 'JavaScript', 'TypeScript',
    'C++', 'SQL', 'MongoDB', 'Docker', 'Git', 'AWS',
    'Machine Learning', 'Data Structures', 'Algorithms', 'REST APIs'
  ];

  const suggestedSkills = commonSkills.filter(skill => !skills.includes(skill));

  return (
    <Paper sx={{ p: 3 }}>
      <Typography variant="h6" gutterBottom>
        Skills
      </Typography>

      {!readOnly && (
        <Box sx={{ display: 'flex', gap: 1, mb: 3 }}>
          <TextField
            fullWidth
            size="small"
            placeholder="Add a skill (e.g., React, Python)"
            value={newSkill}
            onChange={(e) => setNewSkill(e.target.value)}
            onKeyPress={handleKeyPress}
          />
          <IconButton
            color="primary"
            onClick={handleAddSkill}
            disabled={!newSkill.trim()}
          >
            <Add />
          </IconButton>
        </Box>
      )}

      {/* Current Skills */}
      {skills.length > 0 && (
        <Box sx={{ mb: 3 }}>
          <Typography variant="subtitle2" color="text.secondary" gutterBottom>
            Your Skills ({skills.length})
          </Typography>
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            {skills.map((skill, index) => (
              <Chip
                key={`skill-${skill}`}
                label={skill}
                onDelete={readOnly ? undefined : () => handleDeleteSkill(skill)}
                deleteIcon={readOnly ? undefined : <Close />}
                color="primary"
                variant="filled"
                sx={{ mb: 1 }}
              />
            ))}
          </Stack>
        </Box>
      )}

      {!readOnly && suggestedSkills.length > 0 && (
        <Box>
          <Typography variant="subtitle2" color="text.secondary" gutterBottom>
            Suggested Skills (click to add)
          </Typography>
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            {suggestedSkills.slice(0, 8).map((skill, index) => (
              <Chip
                key={`suggested-${skill}`}
                label={skill}
                onClick={() => onSkillsChange([...skills, skill])}
                variant="outlined"
                sx={{ mb: 1, cursor: 'pointer' }}
              />
            ))}
          </Stack>
        </Box>
      )}
    </Paper>
  );
};

export default SkillsManager;
