import {
  Box,
  Paper,
  Typography,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Grid,
  Divider,
  Card,
  CardContent,
  Stack,
  Chip,
  Autocomplete,
  CircularProgress,
  Avatar,
  ToggleButton,
  ToggleButtonGroup,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  useTheme
} from '@mui/material';
import Edit from '@mui/icons-material/Edit';
import School from '@mui/icons-material/School';
import { useState, useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { useDebounce } from '../../utils/hooks/useDebounce';
import { educationLookupService } from '../../services/educationLookupService';
import { elevatedSurfaceStyle, interactiveLiftStyle } from '../../theme/designSystem';

const BOARD_OPTIONS = ['CBSE', 'ICSE', 'CISCE', 'NIOS', 'State Board', 'Other'];

const EducationTimeline = ({ education = {}, onUpdate, isLoading, readOnly = false }) => {
  const theme = useTheme();
  const [dialogOpen, setDialogOpen] = useState(false);

  const { control, handleSubmit, reset, watch, setValue } = useForm({
    defaultValues: {
      tenth: { 
        board: '', 
        school: '', 
        year: '', 
        percentage: '',
        imageUrl: '' 
      },
      twelfth: { 
        board: '', 
        school: '', 
        year: '', 
        percentage: '', 
        stream: '',
        imageUrl: '' 
      },
      graduation: { 
        college: '', 
        branch: '', 
        startYear: '', 
        expectedGraduation: '', 
        currentCgpa: '',
        imageUrl: '',
        semesterGrades: []
      }
    }
  });

  const tenthBoardQuery = useDebounce(watch('tenth.board') || '', 250);
  const twelfthBoardQuery = useDebounce(watch('twelfth.board') || '', 250);
  const tenthSchoolQuery = useDebounce(watch('tenth.school') || '', 300);
  const twelfthSchoolQuery = useDebounce(watch('twelfth.school') || '', 300);
  const collegeQuery = useDebounce(watch('graduation.college') || '', 300);

  const [boardOptions, setBoardOptions] = useState(BOARD_OPTIONS);
  const [schoolOptions, setSchoolOptions] = useState([]);
  const [collegeOptions, setCollegeOptions] = useState([]);
  const [boardLoading, setBoardLoading] = useState(false);
  const [schoolLoading, setSchoolLoading] = useState(false);
  const [collegeLoading, setCollegeLoading] = useState(false);
  const [boardSourceLabel, setBoardSourceLabel] = useState('Waiting for live query');
  const [institutionSourceLabel, setInstitutionSourceLabel] = useState('Waiting for live query');
  const [lookupFallbackMode, setLookupFallbackMode] = useState(false);
  const [viewMode, setViewMode] = useState('cards');
  const [educationPreviews, setEducationPreviews] = useState({
    tenth: '',
    twelfth: '',
    graduation: ''
  });

  // Reset form when dialog opens with current education data
  useEffect(() => {
    if (dialogOpen && education) {
      reset({
        tenth: { 
          board: education?.tenth?.board || '', 
          school: education?.tenth?.school || '', 
          year: education?.tenth?.year || '', 
          percentage: education?.tenth?.percentage || '',
          imageUrl: education?.tenth?.imageUrl || '' 
        },
        twelfth: { 
          board: education?.twelfth?.board || '', 
          school: education?.twelfth?.school || '', 
          year: education?.twelfth?.year || '', 
          percentage: education?.twelfth?.percentage || '', 
          stream: education?.twelfth?.stream || '',
          imageUrl: education?.twelfth?.imageUrl || '' 
        },
        graduation: { 
          college: education?.graduation?.college || '', 
          branch: education?.graduation?.branch || '', 
          startYear: education?.graduation?.startYear || '', 
          expectedGraduation: education?.graduation?.expectedGraduation || '', 
          currentCgpa: education?.graduation?.currentCgpa || '',
          imageUrl: education?.graduation?.imageUrl || '',
          semesterGrades: education?.graduation?.semesterGrades || []
        }
      });
      setEducationPreviews({
        tenth: education?.tenth?.imageUrl || '',
        twelfth: education?.twelfth?.imageUrl || '',
        graduation: education?.graduation?.imageUrl || ''
      });
    }
  }, [dialogOpen, education, reset]);

  const handleEducationImageSelect = (section, fieldPath) => (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      const dataUrl = String(reader.result || '');
      setEducationPreviews((current) => ({ ...current, [section]: dataUrl }));
      setValue(fieldPath, dataUrl, { shouldDirty: true });
    };
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    let cancelled = false;

    const loadBoards = async () => {
      const query = String(tenthBoardQuery || twelfthBoardQuery || '').trim();
      setBoardLoading(true);
      try {
        const results = await educationLookupService.searchBoards(query);
        if (!cancelled) {
          setBoardOptions(results);
          setBoardSourceLabel(educationLookupService.getLookupInfo('boards')?.label || 'Unknown source');
          setLookupFallbackMode(false);
        }
      } catch {
        if (!cancelled) {
          setBoardOptions(BOARD_OPTIONS);
          setBoardSourceLabel('Lookup unavailable - continue typing manually');
          setLookupFallbackMode(true);
        }
      } finally {
        if (!cancelled) setBoardLoading(false);
      }
    };

    loadBoards();
    return () => {
      cancelled = true;
    };
  }, [tenthBoardQuery, twelfthBoardQuery]);

  useEffect(() => {
    let cancelled = false;

    const loadSchools = async () => {
      const query = String(tenthSchoolQuery || twelfthSchoolQuery || '').trim();
      if (query.length < 2) {
        setSchoolOptions([]);
        return;
      }

      setSchoolLoading(true);
      try {
        const results = await educationLookupService.searchInstitutions(query);
        if (!cancelled) {
          setSchoolOptions(results);
          setInstitutionSourceLabel(educationLookupService.getLookupInfo('institutions')?.label || 'Unknown source');
          setLookupFallbackMode(false);
        }
      } catch {
        if (!cancelled) {
          setSchoolOptions([]);
          setInstitutionSourceLabel('Lookup unavailable - continue typing manually');
          setLookupFallbackMode(true);
        }
      } finally {
        if (!cancelled) setSchoolLoading(false);
      }
    };

    loadSchools();
    return () => {
      cancelled = true;
    };
  }, [tenthSchoolQuery, twelfthSchoolQuery]);

  useEffect(() => {
    let cancelled = false;

    const loadColleges = async () => {
      const query = String(collegeQuery || '').trim();
      if (query.length < 2) {
        setCollegeOptions([]);
        return;
      }

      setCollegeLoading(true);
      try {
        const results = await educationLookupService.searchInstitutions(query);
        if (!cancelled) {
          setCollegeOptions(results);
          setInstitutionSourceLabel(educationLookupService.getLookupInfo('institutions')?.label || 'Unknown source');
          setLookupFallbackMode(false);
        }
      } catch {
        if (!cancelled) {
          setCollegeOptions([]);
          setInstitutionSourceLabel('Lookup unavailable - continue typing manually');
          setLookupFallbackMode(true);
        }
      } finally {
        if (!cancelled) setCollegeLoading(false);
      }
    };

    loadColleges();
    return () => {
      cancelled = true;
    };
  }, [collegeQuery]);

  const onSubmit = (data) => {
    onUpdate(data);
    setDialogOpen(false);
  };

  const handleClose = () => {
    reset();
    setEducationPreviews({ tenth: '', twelfth: '', graduation: '' });
    setDialogOpen(false);
  };

  const renderLookupInput = ({ field, label, placeholder, options, loading, sourceLabel, fallbackMode, fallbackHelperText }) => {
    if (fallbackMode) {
      return (
        <TextField
          {...field}
          fullWidth
          label={label}
          placeholder={placeholder}
          helperText={fallbackHelperText}
        />
      );
    }

    return (
      <Autocomplete
        freeSolo
        options={options}
        loading={loading}
        value={field.value || ''}
        onInputChange={(_, value) => field.onChange(value)}
        onChange={(_, value) => field.onChange(value || '')}
        renderInput={(params) => (
          <TextField
            {...params}
            fullWidth
            label={label}
            placeholder={placeholder}
            helperText={`Source: ${sourceLabel}`}
            InputProps={{
              ...params.InputProps,
              endAdornment: (
                <>
                  {loading ? <CircularProgress color="inherit" size={16} /> : null}
                  {params.InputProps.endAdornment}
                </>
              )
            }}
          />
        )}
      />
    );
  };

  const { tenth, twelfth, graduation } = education;

  return (
    <Paper sx={{ ...elevatedSurfaceStyle(theme), p: 2 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="h6" sx={{ fontWeight: 600, fontSize: '1.1rem' }}>
          Education Timeline
        </Typography>
        <Stack direction="row" spacing={1} alignItems="center">
          <ToggleButtonGroup
            value={viewMode}
            exclusive
            size="small"
            onChange={(_, nextValue) => nextValue && setViewMode(nextValue)}
          >
            <ToggleButton value="cards">Cards</ToggleButton>
            <ToggleButton value="table">Table</ToggleButton>
          </ToggleButtonGroup>
          {!readOnly && (
            <Button
              variant="outlined"
              startIcon={<Edit />}
              onClick={() => setDialogOpen(true)}
              size="small"
            >
              Edit Education
            </Button>
          )}
        </Stack>
      </Box>

      <Divider sx={{ mb: 2 }} />

      {viewMode === 'cards' ? (
        <Grid container spacing={2}>
          {/* Graduation */}
          <Grid size={{ xs: 12, md: 4 }}>
            <Card sx={{ ...elevatedSurfaceStyle(theme), ...interactiveLiftStyle(theme), height: '100%' }}>
              <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
                  <Avatar
                    variant="rounded"
                    src={graduation?.imageUrl || educationPreviews.graduation}
                    alt={graduation?.college || 'Graduation'}
                    sx={{ width: 56, height: 56, bgcolor: 'primary.main', fontWeight: 700 }}
                  >
                    {graduation?.college?.[0] || 'G'}
                  </Avatar>
                  <Box>
                    <Typography variant="h6" sx={{ fontSize: '1rem', fontWeight: 600 }}>
                      Graduation
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      College thumbnail
                    </Typography>
                  </Box>
                </Box>
                {graduation?.college ? (
                  <>
                    <Typography variant="body2" sx={{ fontWeight: 600, fontSize: '0.875rem' }}>
                      {graduation.college}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.8rem' }}>
                      {graduation.branch}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.8rem' }}>
                      {graduation.startYear} - {graduation.expectedGraduation} (Expected)
                    </Typography>
                    <Box sx={{ mt: 1.5 }}>
                      <Chip 
                        label={`CGPA: ${graduation.currentCgpa || 'N/A'}`} 
                        color="primary" 
                        size="small"
                        sx={{ height: 22, fontSize: '0.75rem' }}
                      />
                    </Box>
                  </>
                ) : (
                  <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.8rem' }}>
                    No graduation details added
                  </Typography>
                )}
              </CardContent>
            </Card>
          </Grid>

          {/* 12th Standard */}
          <Grid size={{ xs: 12, md: 4 }}>
            <Card sx={{ ...elevatedSurfaceStyle(theme), ...interactiveLiftStyle(theme), height: '100%' }}>
              <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
                  <Avatar
                    variant="rounded"
                    src={twelfth?.imageUrl || educationPreviews.twelfth}
                    alt={twelfth?.school || '12th Standard'}
                    sx={{ width: 56, height: 56, bgcolor: 'secondary.main', fontWeight: 700 }}
                  >
                    {twelfth?.school?.[0] || '1'}
                  </Avatar>
                  <Box>
                    <Typography variant="h6" sx={{ fontSize: '1rem', fontWeight: 600 }}>
                      12th Standard / Diploma
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      School thumbnail
                    </Typography>
                  </Box>
                </Box>
                {twelfth?.school ? (
                  <>
                    <Typography variant="body2" sx={{ fontWeight: 600, fontSize: '0.875rem' }}>
                      {twelfth.school}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.8rem' }}>
                      {twelfth.board} • {twelfth.stream}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.8rem' }}>
                      Year: {twelfth.year}
                    </Typography>
                    <Box sx={{ mt: 1.5 }}>
                      <Chip 
                        label={`${twelfth.percentage || 'N/A'}%`} 
                        color="secondary" 
                        size="small"
                        sx={{ height: 22, fontSize: '0.75rem' }}
                      />
                    </Box>
                  </>
                ) : (
                  <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.8rem' }}>
                    No 12th standard details added
                  </Typography>
                )}
              </CardContent>
            </Card>
          </Grid>

          {/* 10th Standard */}
          <Grid size={{ xs: 12, md: 4 }}>
            <Card sx={{ ...elevatedSurfaceStyle(theme), ...interactiveLiftStyle(theme), height: '100%' }}>
              <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
                  <Avatar
                    variant="rounded"
                    src={tenth?.imageUrl || educationPreviews.tenth}
                    alt={tenth?.school || '10th Standard'}
                    sx={{ width: 56, height: 56, bgcolor: 'primary.dark', fontWeight: 700 }}
                  >
                    {tenth?.school?.[0] || '1'}
                  </Avatar>
                  <Box>
                    <Typography variant="h6" sx={{ fontSize: '1rem', fontWeight: 600 }}>
                      10th Standard
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      School thumbnail
                    </Typography>
                  </Box>
                </Box>
                {tenth?.school ? (
                  <>
                    <Typography variant="body2" sx={{ fontWeight: 600, fontSize: '0.875rem' }}>
                      {tenth.school}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.8rem' }}>
                      {tenth.board}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.8rem' }}>
                      Year: {tenth.year}
                    </Typography>
                    <Box sx={{ mt: 1.5 }}>
                      <Chip 
                        label={`${tenth.percentage || 'N/A'}%`} 
                        size="small"
                        sx={{ height: 22, fontSize: '0.75rem' }}
                      />
                    </Box>
                  </>
                ) : (
                  <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.8rem' }}>
                    No 10th standard details added
                  </Typography>
                )}
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      ) : (
        <TableContainer sx={{ borderRadius: 2, ...elevatedSurfaceStyle(theme) }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 600 }}>Section</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Details</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Image</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {[
                {
                  key: 'graduation',
                  title: 'Graduation',
                  imageUrl: graduation?.imageUrl || educationPreviews.graduation,
                  details: graduation?.college ? `${graduation.college} • ${graduation.branch || ''}` : 'No graduation details added'
                },
                {
                  key: 'twelfth',
                  title: '12th Standard / Diploma',
                  imageUrl: twelfth?.imageUrl || educationPreviews.twelfth,
                  details: twelfth?.school ? `${twelfth.school} • ${twelfth.board || ''}` : 'No 12th standard details added'
                },
                {
                  key: 'tenth',
                  title: '10th Standard',
                  imageUrl: tenth?.imageUrl || educationPreviews.tenth,
                  details: tenth?.school ? `${tenth.school} • ${tenth.board || ''}` : 'No 10th standard details added'
                }
              ].map((row) => (
                <TableRow key={row.key} hover>
                  <TableCell sx={{ fontWeight: 600 }}>{row.title}</TableCell>
                  <TableCell>
                    <Typography variant="body2">{row.details}</Typography>
                  </TableCell>
                  <TableCell>
                    <Avatar variant="rounded" src={row.imageUrl || ''} sx={{ width: 48, height: 48, bgcolor: 'primary.main' }}>
                      {row.title[0]}
                    </Avatar>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {!readOnly && (
      <Dialog 
        open={dialogOpen} 
        onClose={handleClose} 
        maxWidth="md" 
        fullWidth
        disableEnforceFocus
        aria-labelledby="education-dialog-title"
        aria-describedby="education-dialog-description"
      >
        <DialogTitle id="education-dialog-title">Edit Education Details</DialogTitle>

        <DialogContent dividers>
          {lookupFallbackMode && (
            <Alert severity="info" sx={{ mb: 2 }}>
              Live education lookup is temporarily unavailable. Manual typing is enabled.
            </Alert>
          )}
          <form id="education-form" onSubmit={handleSubmit(onSubmit)}>
            {/* 10th Standard */}
            <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
              10th Standard
            </Typography>
            <Grid container spacing={2} sx={{ mb: 3 }}>
              <Grid size={6}>
                <Controller
                  name="tenth.board"
                  control={control}
                  render={({ field }) => (
                    renderLookupInput({
                      field,
                      label: 'Board',
                      placeholder: 'Enter board name',
                      options: boardOptions,
                      loading: boardLoading,
                      sourceLabel: boardSourceLabel,
                      fallbackMode: lookupFallbackMode,
                      fallbackHelperText: 'Live lookup is unavailable. Type the board name normally.'
                    })
                  )}
                />
              </Grid>
              <Grid size={6}>
                <Controller
                  name="tenth.school"
                  control={control}
                  render={({ field }) => (
                    renderLookupInput({
                      field,
                      label: 'School Name',
                      placeholder: 'Type to search live institutions',
                      options: schoolOptions,
                      loading: schoolLoading,
                      sourceLabel: institutionSourceLabel,
                      fallbackMode: lookupFallbackMode,
                      fallbackHelperText: 'Live lookup is unavailable. Type the school name normally.'
                    })
                  )}
                />
              </Grid>
              <Grid size={6}>
                <Controller
                  name="tenth.year"
                  control={control}
                  render={({ field }) => (
                    <TextField {...field} fullWidth label="Passing Year" type="number" />
                  )}
                />
              </Grid>
              <Grid size={6}>
                <Controller
                  name="tenth.percentage"
                  control={control}
                  render={({ field }) => (
                    <TextField {...field} fullWidth label="Percentage/CGPA" type="number" />
                  )}
                />
              </Grid>
              <Grid size={12}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
                  <Avatar
                    variant="rounded"
                    src={educationPreviews.tenth}
                    sx={{ width: 72, height: 72, bgcolor: 'primary.main' }}
                  >
                    {watch('tenth.school')?.[0] || '1'}
                  </Avatar>
                  <Box>
                    <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>Thumbnail Image</Typography>
                    <Button component="label" variant="outlined" size="small" sx={{ mt: 0.75 }}>
                      {educationPreviews.tenth ? 'Change Image' : 'Add Image'}
                      <input hidden type="file" accept="image/*" onChange={handleEducationImageSelect('tenth', 'tenth.imageUrl')} />
                    </Button>
                  </Box>
                </Box>
              </Grid>
            </Grid>

            {/* 12th Standard */}
            <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
              12th Standard / Diploma
            </Typography>
            <Grid container spacing={2} sx={{ mb: 3 }}>
              <Grid size={6}>
                <Controller
                  name="twelfth.board"
                  control={control}
                  render={({ field }) => (
                    renderLookupInput({
                      field,
                      label: 'Board',
                      placeholder: 'Enter board name',
                      options: boardOptions,
                      loading: boardLoading,
                      sourceLabel: boardSourceLabel,
                      fallbackMode: lookupFallbackMode,
                      fallbackHelperText: 'Live lookup is unavailable. Type the board name normally.'
                    })
                  )}
                />
              </Grid>
              <Grid size={6}>
                <Controller
                  name="twelfth.school"
                  control={control}
                  render={({ field }) => (
                    renderLookupInput({
                      field,
                      label: 'School Name',
                      placeholder: 'Type to search live institutions',
                      options: schoolOptions,
                      loading: schoolLoading,
                      sourceLabel: institutionSourceLabel,
                      fallbackMode: lookupFallbackMode,
                      fallbackHelperText: 'Live lookup is unavailable. Type the school name normally.'
                    })
                  )}
                />
              </Grid>
              <Grid size={4}>
                <Controller
                  name="twelfth.year"
                  control={control}
                  render={({ field }) => (
                    <TextField {...field} fullWidth label="Passing Year" type="number" />
                  )}
                />
              </Grid>
              <Grid size={4}>
                <Controller
                  name="twelfth.percentage"
                  control={control}
                  render={({ field }) => (
                    <TextField {...field} fullWidth label="Percentage/CGPA" type="number" />
                  )}
                />
              </Grid>
              <Grid size={4}>
                <Controller
                  name="twelfth.stream"
                  control={control}
                  render={({ field }) => (
                    <TextField {...field} fullWidth label="Stream" placeholder="e.g., Science (PCM)" />
                  )}
                />
              </Grid>
              <Grid size={12}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
                  <Avatar
                    variant="rounded"
                    src={educationPreviews.twelfth}
                    sx={{ width: 72, height: 72, bgcolor: 'secondary.main' }}
                  >
                    {watch('twelfth.school')?.[0] || '1'}
                  </Avatar>
                  <Box>
                    <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>Thumbnail Image</Typography>
                    <Button component="label" variant="outlined" size="small" sx={{ mt: 0.75 }}>
                      {educationPreviews.twelfth ? 'Change Image' : 'Add Image'}
                      <input hidden type="file" accept="image/*" onChange={handleEducationImageSelect('twelfth', 'twelfth.imageUrl')} />
                    </Button>
                  </Box>
                </Box>
              </Grid>
            </Grid>

            {/* Graduation */}
            <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
              Graduation
            </Typography>
            <Grid container spacing={2}>
              <Grid size={12}>
                <Controller
                  name="graduation.college"
                  control={control}
                  render={({ field }) => (
                    renderLookupInput({
                      field,
                      label: 'College/University Name',
                      placeholder: 'Type to search live institutions',
                      options: collegeOptions,
                      loading: collegeLoading,
                      sourceLabel: institutionSourceLabel,
                      fallbackMode: lookupFallbackMode,
                      fallbackHelperText: 'Live lookup is unavailable. Type the college name normally.'
                    })
                  )}
                />
              </Grid>
              <Grid size={6}>
                <Controller
                  name="graduation.branch"
                  control={control}
                  render={({ field }) => (
                    <TextField {...field} fullWidth label="Branch/Specialization" />
                  )}
                />
              </Grid>
              <Grid size={6}>
                <Controller
                  name="graduation.currentCgpa"
                  control={control}
                  render={({ field }) => (
                    <TextField {...field} fullWidth label="Current CGPA" type="number" />
                  )}
                />
              </Grid>
              <Grid size={6}>
                <Controller
                  name="graduation.startYear"
                  control={control}
                  render={({ field }) => (
                    <TextField {...field} fullWidth label="Start Year" type="number" />
                  )}
                />
              </Grid>
              <Grid size={6}>
                <Controller
                  name="graduation.expectedGraduation"
                  control={control}
                  render={({ field }) => (
                    <TextField {...field} fullWidth label="Expected Graduation" type="number" />
                  )}
                />
              </Grid>
              <Grid size={12}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
                  <Avatar
                    variant="rounded"
                    src={educationPreviews.graduation}
                    sx={{ width: 72, height: 72, bgcolor: 'primary.dark' }}
                  >
                    {watch('graduation.college')?.[0] || 'G'}
                  </Avatar>
                  <Box>
                    <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>Thumbnail Image</Typography>
                    <Button component="label" variant="outlined" size="small" sx={{ mt: 0.75 }}>
                      {educationPreviews.graduation ? 'Change Image' : 'Add Image'}
                      <input hidden type="file" accept="image/*" onChange={handleEducationImageSelect('graduation', 'graduation.imageUrl')} />
                    </Button>
                  </Box>
                </Box>
              </Grid>
            </Grid>
          </form>
        </DialogContent>

        <DialogActions>
          <Button onClick={handleClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="education-form"
            variant="contained"
            disabled={isLoading}
          >
            Save Education Details
          </Button>
        </DialogActions>
      </Dialog>
      )}
    </Paper>
  );
};

export default EducationTimeline;
