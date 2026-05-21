import React, { useEffect, useRef, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Container,
  Divider,
  FormControl,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  TextField,
  Stack,
  Tab,
  Tabs,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import Add from '@mui/icons-material/Add';
import CalendarMonth from '@mui/icons-material/CalendarMonth';
import Code from '@mui/icons-material/Code';
import DeleteOutline from '@mui/icons-material/DeleteOutline';
import Edit from '@mui/icons-material/Edit';
import FactCheck from '@mui/icons-material/FactCheck';
import LinkIcon from '@mui/icons-material/Link';
import Download from '@mui/icons-material/Download';
import OpenInNew from '@mui/icons-material/OpenInNew';
import PictureAsPdf from '@mui/icons-material/PictureAsPdf';
import School from '@mui/icons-material/School';
import Schedule from '@mui/icons-material/Schedule';

import {
  elevatedSurfaceStyle,
  heroSectionStyle,
  pageBackgroundStyle,
  pageContainerStyle,
  SPACING,
  TYPOGRAPHY_SCALE,
} from '../../theme/designSystem';

const TRACKCODERS_URL = 'https://trackcoders.aihub-vvitu.social';
const TRAINING_STORAGE_KEY = 'hirehub.training-learning.state.v1';
const SAMPLE_PDF_URL = '/templates/Resume_Template.pdf';

const batches = [
  {
    id: 'batch-a',
    name: 'Batch A',
    cgpaRange: '8.5 - 10.0',
    focus: 'Advanced technical practice',
    students: [
      { name: 'Aarav', cgpa: 9.2, status: 'Active' },
      { name: 'Meera', cgpa: 8.9, status: 'Active' },
      { name: 'Rohan', cgpa: 8.6, status: 'Needs review' },
    ],
  },
  {
    id: 'batch-b',
    name: 'Batch B',
    cgpaRange: '7.5 - 8.4',
    focus: 'Balanced technical and non-technical prep',
    students: [
      { name: 'Isha', cgpa: 8.1, status: 'On track' },
      { name: 'Kabir', cgpa: 7.9, status: 'Active' },
      { name: 'Nisha', cgpa: 8.0, status: 'Active' },
    ],
  },
  {
    id: 'batch-c',
    name: 'Batch C',
    cgpaRange: '6.5 - 7.4',
    focus: 'Guided support and revision',
    students: [
      { name: 'Vikram', cgpa: 6.8, status: 'Needs support' },
      { name: 'Pooja', cgpa: 7.1, status: 'On track' },
      { name: 'Sana', cgpa: 6.9, status: 'Active' },
    ],
  },
];

const technicalSchedule = [
  {
    day: 'Day 1',
    groups: [
      {
        label: 'Hive (5)',
        items: [
          'Area of Rectangle',
          'Arithmetic Operators',
          'Arithmetic Progression',
          'Nth Term of GP',
          'Compute A power B',
        ],
      },
      {
        label: 'Codechef (5)',
        items: [
          'Farmer and his plot',
          'Puppy and Sum',
          'Ball and Boxes',
          'two vs ten',
          'Integers that sum to the same value',
        ],
      },
    ],
  },
  {
    day: 'Day 2',
    groups: [
      {
        label: 'Hive (5)',
        items: [
          'Number Reverse',
          'Fibonacci Number',
          'Factorial',
          'Catalan Number',
          'NcR Basic',
        ],
      },
      {
        label: 'Codechef (5)',
        items: [
          'Alternate additions',
          'Construct N',
          'Make A and B Equal',
          'Integer to Roman',
          'Factorial trailing zeros',
        ],
      },
    ],
  },
  {
    day: 'Day 3',
    groups: [
      {
        label: 'Revision (5)',
        items: [
          'Modulus practice',
          'Mixed integers',
          'Output tracing',
          'Weak area review',
          'Timed mock',
        ],
      },
      {
        label: 'Contest (5)',
        items: [
          'Quick warmup',
          'Two-pointer basics',
          'Greedy intro',
          'Pattern spotting',
          'Final recap',
        ],
      },
    ],
  },
  {
    day: 'Day 4',
    groups: [
      {
        label: 'Arrays (5)',
        items: [
          'Sum of Array',
          'Find Maximum',
          'Second Largest',
          'Rotate Array',
          'Prefix Sum',
        ],
      },
      {
        label: 'Strings (5)',
        items: [
          'Palindrome Check',
          'Count Vowels',
          'Reverse String',
          'Anagram Test',
          'Character Frequency',
        ],
      },
    ],
  },
  {
    day: 'Day 5',
    groups: [
      {
        label: 'Searching (5)',
        items: [
          'Linear Search',
          'Binary Search Basics',
          'First Occurrence',
          'Last Occurrence',
          'Floor and Ceil',
        ],
      },
      {
        label: 'Mock Test (5)',
        items: [
          'Speed round 1',
          'Speed round 2',
          'Speed round 3',
          'Speed round 4',
          'Speed round 5',
        ],
      },
    ],
  },
];

const technicalLinks = [
  { label: 'Smart Interviews', href: 'https://smartinterviews.in', note: 'Assessment practice' },
  { label: 'CodeChef', href: 'https://www.codechef.com', note: 'Contest practice' },
  { label: 'LeetCode', href: 'https://leetcode.com', note: 'Problem solving' },
  { label: 'TrackCoders', href: TRACKCODERS_URL, note: 'Coding profile redirect' },
];

const nonTechnicalSchedule = {
  quant: [
    { day: 'Day 1', title: 'Number systems, divisibility rules, percentages' },
    { day: 'Day 2', title: 'Ratio, averages, and time-speed-distance' },
    { day: 'Day 3', title: 'Mixed aptitude test and revision sheet' },
    { day: 'Day 4', title: 'Profit-loss, simple interest, and time-work' },
    { day: 'Day 5', title: 'Full quant practice test and review' },
  ],
  reasoning: [
    { day: 'Day 1', title: 'Logical venn diagrams and syllogism' },
    { day: 'Day 2', title: 'Arrangements, directions, and puzzles' },
    { day: 'Day 3', title: 'Reasoning test and weak-area review' },
    { day: 'Day 4', title: 'Series, coding-decoding, and odd-one-out' },
    { day: 'Day 5', title: 'Full reasoning practice and review' },
  ],
  verbal: [
    { day: 'Day 1', title: 'Reading comprehension and vocabulary' },
    { day: 'Day 2', title: 'Grammar, sentence correction, and cloze tests' },
    { day: 'Day 3', title: 'Verbal practice test and recap' },
    { day: 'Day 4', title: 'Synonyms, antonyms, and error spotting' },
    { day: 'Day 5', title: 'Full verbal practice and review' },
  ],
  softskills: [
    { day: 'Day 1', title: 'Communication basics and interview etiquette' },
    { day: 'Day 2', title: 'Resume talk, confidence, and presentation' },
    { day: 'Day 3', title: 'Mock interview and feedback review' },
    { day: 'Day 4', title: 'Group discussion practice and teamwork' },
    { day: 'Day 5', title: 'Final mock interview and reflection' },
  ],
};

const nonTechnicalLinks = [
  { label: 'Aptitude Test Link', href: 'https://example.com/aptitude-test', note: 'Quant readiness' },
  { label: 'Reasoning Test Link', href: 'https://example.com/reasoning-test', note: 'Logic drills' },
  { label: 'Verbal Test Link', href: 'https://example.com/verbal-test', note: 'Language prep' },
  { label: 'Soft Skills Test Link', href: 'https://example.com/soft-skills-test', note: 'Communication prep' },
];

const resourcePdfs = [
  { label: 'Formula Sheet PDF', href: SAMPLE_PDF_URL, note: 'Quick revision', download: true },
  { label: 'Aptitude Notes PDF', href: SAMPLE_PDF_URL, note: 'Chapter-wise practice', download: true },
  { label: 'Reasoning Material PDF', href: SAMPLE_PDF_URL, note: 'Practice set', download: true },
  { label: 'Interview Notes PDF', href: SAMPLE_PDF_URL, note: 'Soft skill guide', download: true },
];

const a11yProps = (index) => ({
  id: `training-learning-tab-${index}`,
  'aria-controls': `training-learning-tabpanel-${index}`,
});

function TabPanel({ children, value, index }) {
  return (
    <Box role="tabpanel" hidden={value !== index} id={`training-learning-tabpanel-${index}`} aria-labelledby={`training-learning-tab-${index}`} sx={{ pt: 3 }}>
      {value === index ? children : null}
    </Box>
  );
}

function createInitialTrainingState() {
  return {
    batches,
    technicalSchedule,
    technicalLinks,
    nonTechnicalSchedule,
    nonTechnicalLinks,
    resourcePdfs,
  };
}

function createNonTechnicalItemId(category, day) {
  const slug = `${category}-${day}`.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${slug}-${crypto.randomUUID()}`;
  }

  return `${slug}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function normalizeNonTechnicalSchedule(schedule = {}) {
  return Object.fromEntries(
    Object.entries(schedule).map(([category, items]) => [
      category,
      items.map((item, index) => ({
        ...item,
        id: item.id || `${category}-${index}-${item.day}`,
      })),
    ])
  );
}

function readTrainingState() {
  if (typeof window === 'undefined') {
    return createInitialTrainingState();
  }

  try {
    const stored = window.localStorage.getItem(TRAINING_STORAGE_KEY);
    if (!stored) {
      return createInitialTrainingState();
    }

    const parsed = JSON.parse(stored);
    return {
      ...createInitialTrainingState(),
      ...parsed,
      nonTechnicalSchedule: normalizeNonTechnicalSchedule(parsed.nonTechnicalSchedule || createInitialTrainingState().nonTechnicalSchedule),
    };
  } catch {
    const initial = createInitialTrainingState();
    return {
      ...initial,
      nonTechnicalSchedule: normalizeNonTechnicalSchedule(initial.nonTechnicalSchedule),
    };
  }
}

function useTrainingLearningData() {
  const [data, setData] = useState(readTrainingState);

  useEffect(() => {
    try {
      window.localStorage.setItem(TRAINING_STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage failures and keep UI usable.
    }
  }, [data]);

  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key === TRAINING_STORAGE_KEY) {
        setData(readTrainingState());
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  return [data, setData];
}

function SectionHeader({ eyebrow, title, description }) {
  return (
    <Stack spacing={0.75} sx={{ mb: 1.75 }}>
      <Chip label={eyebrow} size="small" sx={{ alignSelf: 'flex-start' }} />
      <Box>
        <Typography variant="h6" sx={{ ...TYPOGRAPHY_SCALE.h6, fontWeight: 800 }}>
          {title}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {description}
        </Typography>
      </Box>
    </Stack>
  );
}

function ResourceItem({ item }) {
  return (
    <Paper elevation={0} sx={(theme) => ({ ...elevatedSurfaceStyle(theme), p: 1.25, borderRadius: 2.25 })}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1.5}>
        <Box>
          <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
            {item.label}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {item.note}
          </Typography>
        </Box>
        <Button
          component="a"
          href={item.href}
          target={item.download ? undefined : '_blank'}
          rel={item.download ? undefined : 'noreferrer'}
          download={item.download ? '' : undefined}
          variant="outlined"
          size="small"
          startIcon={item.download ? <Download fontSize="small" /> : <OpenInNew fontSize="small" />}
          sx={{ textTransform: 'none', borderRadius: 999 }}
        >
          {item.download ? 'Download' : 'Open'}
        </Button>
      </Stack>
    </Paper>
  );
}

function ScheduleCard({ item }) {
  return (
    <Card elevation={0} sx={(theme) => ({ borderRadius: 2.5, border: '1px solid', borderColor: theme.palette.mode === 'dark' ? 'rgba(148,163,184,0.24)' : 'rgba(27,54,93,0.10)' })}>
      <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}>
        <Stack direction="row" spacing={1.25} justifyContent="space-between" alignItems="center">
          <Box>
            <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
              {item.day}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {item.title}
            </Typography>
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );
}

function ScheduleGroupCard({ item, onAdd, onEdit, onDelete, isCdcMember }) {
  return (
    <Paper elevation={0} sx={(theme) => ({ ...elevatedSurfaceStyle(theme), p: 1.5, borderRadius: 2.5 })}>
      <Stack spacing={1}>
        <Stack direction="row" spacing={1.5} alignItems="center" justifyContent="space-between">
          <Box>
            <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
              {item.day}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Day-wise technical plan
            </Typography>
          </Box>
          {isCdcMember ? (
            <Stack direction="row" spacing={0.5}>
              <Button size="small" variant="outlined" onClick={onAdd} aria-label="Add technical day plan" sx={{ minWidth: 0, px: 1, borderRadius: 999 }}>
                <Add fontSize="small" />
              </Button>
              <Button size="small" variant="outlined" onClick={onEdit} aria-label="Edit technical day plan" sx={{ minWidth: 0, px: 1, borderRadius: 999 }}>
                <Edit fontSize="small" />
              </Button>
              <Button size="small" variant="outlined" color="error" onClick={onDelete} aria-label="Delete technical day plan" sx={{ minWidth: 0, px: 1, borderRadius: 999 }}>
                <DeleteOutline fontSize="small" />
              </Button>
            </Stack>
          ) : null}
        </Stack>

        <Stack spacing={1.25}>
          {item.groups.map((group) => (
            <Paper key={group.label} variant="outlined" sx={{ p: 1.25, borderRadius: 2 }}>
              <Stack spacing={1}>
                <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>
                  {group.label}
                </Typography>
                <Stack direction="row" spacing={0.5} useFlexGap flexWrap="wrap">
                  {group.items.map((challenge) => (
                    <Chip key={challenge} label={challenge} size="small" variant="outlined" />
                  ))}
                </Stack>
              </Stack>
            </Paper>
          ))}
        </Stack>
      </Stack>
    </Paper>
  );
}

function NonTechnicalScheduleTable({ category, items, isCdcMember, onAddDay, onEditDay, onDeleteDay }) {
  const scrollRef = useRef(null);

  useEffect(() => {
    const node = scrollRef.current;
    if (!node) return;
    node.scrollTop = node.scrollHeight;
  }, [items.length]);

  return (
    <Paper elevation={0} sx={(theme) => ({ ...elevatedSurfaceStyle(theme), p: 1.5, borderRadius: 2.5, height: '100%', display: 'flex', minHeight: 0 })}>
      <Stack spacing={1.25} sx={{ flex: 1, minHeight: 0, width: '100%' }}>
        <Stack direction="row" spacing={1.25} alignItems="center" justifyContent="space-between">
          <Box>
            <Typography variant="subtitle1" sx={{ fontWeight: 800, textTransform: 'capitalize' }}>
              {category}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Day-wise plan
            </Typography>
          </Box>
          {isCdcMember ? (
            <Button size="small" variant="outlined" onClick={onAddDay} aria-label={`Add ${category} day`} sx={{ minWidth: 0, px: 1, borderRadius: 999 }}>
              <Add fontSize="small" />
            </Button>
          ) : (
            <CalendarMonth fontSize="small" />
          )}
        </Stack>

        <Box ref={scrollRef} sx={{ flex: 1, minHeight: 0, maxHeight: 360, overflowY: 'auto', pr: 0.5, scrollBehavior: 'smooth' }}>
          <Stack spacing={0.75}>
            {items.map((item) => (
              <Paper key={item.id || `${category}-${item.day}`} variant="outlined" sx={{ p: 1, borderRadius: 2 }}>
                <Stack spacing={0.75}>
                  <Stack direction="row" spacing={1} alignItems="center" justifyContent="space-between">
                    <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>
                      {item.day}
                    </Typography>
                    {isCdcMember ? (
                      <Stack direction="row" spacing={0.5}>
                        <Button size="small" variant="outlined" onClick={onEditDay ? () => onEditDay(item.id) : undefined} aria-label={`Edit ${category} ${item.day}`} sx={{ minWidth: 0, px: 1, borderRadius: 999 }}>
                          <Edit fontSize="small" />
                        </Button>
                        <Button size="small" variant="outlined" color="error" onClick={onDeleteDay ? () => onDeleteDay(item.id) : undefined} aria-label={`Delete ${category} ${item.day}`} sx={{ minWidth: 0, px: 1, borderRadius: 999 }}>
                          <DeleteOutline fontSize="small" />
                        </Button>
                      </Stack>
                    ) : null}
                  </Stack>
                  <Box sx={{ maxHeight: 140, overflowY: 'auto' }}>
                    <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.35 }}>
                      {item.title}
                    </Typography>
                  </Box>
                </Stack>
              </Paper>
            ))}
          </Stack>
        </Box>
      </Stack>
    </Paper>
  );
}

function TechnicalScheduleTable({ items, isCdcMember, onAddDay, onEditDay, onDeleteDay }) {
  return (
    <Paper elevation={0} sx={(theme) => ({ ...elevatedSurfaceStyle(theme), p: 1.5, borderRadius: 2.5, height: '100%', display: 'flex', minHeight: 0 })}>
      <Stack spacing={1.25} sx={{ flex: 1, minHeight: 0, width: '100%' }}>
        <Stack direction="row" spacing={1.25} alignItems="center" justifyContent="space-between">
          <Box>
            <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
              Technical day plans
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Compact day-by-day challenge groups
            </Typography>
          </Box>
          {isCdcMember ? (
            <Button size="small" variant="outlined" onClick={onAddDay} aria-label="Add technical day plan" sx={{ minWidth: 0, px: 1, borderRadius: 999 }}>
              <Add fontSize="small" />
            </Button>
          ) : (
            <CalendarMonth fontSize="small" />
          )}
        </Stack>

        <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2.25, overflow: 'auto', flex: 1, minHeight: 0, maxHeight: 420 }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={{ width: '16%' }}>Day</TableCell>
                <TableCell>Challenge groups</TableCell>
                {isCdcMember ? <TableCell align="right" sx={{ width: '12%' }}>Actions</TableCell> : null}
              </TableRow>
            </TableHead>
            <TableBody>
              {items.map((item) => (
                <TableRow key={item.day}>
                  <TableCell sx={{ verticalAlign: 'top', fontWeight: 800 }}>
                    {item.day}
                  </TableCell>
                  <TableCell>
                    <Box sx={{ maxHeight: 300, overflowY: 'auto' }}>
                      <Stack spacing={0.75}>
                        {item.groups.map((group) => (
                          <Paper key={group.label} variant="outlined" sx={{ p: 1, borderRadius: 2 }}>
                            <Stack spacing={0.75}>
                              <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>
                                {group.label}
                              </Typography>
                              <Box sx={{ maxHeight: 140, overflowY: 'auto' }}>
                                <Stack direction="row" spacing={0.5} useFlexGap flexWrap="wrap">
                                  {group.items.map((challenge) => (
                                    <Chip key={challenge} label={challenge} size="small" variant="outlined" />
                                  ))}
                                </Stack>
                              </Box>
                            </Stack>
                          </Paper>
                        ))}
                      </Stack>
                    </Box>
                  </TableCell>
                  {isCdcMember ? (
                    <TableCell align="right" sx={{ verticalAlign: 'top' }}>
                      <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                        <Button size="small" variant="outlined" onClick={onEditDay ? () => onEditDay(item.day) : undefined} aria-label={`Edit ${item.day}`} sx={{ minWidth: 0, px: 1, borderRadius: 999 }}>
                          <Edit fontSize="small" />
                        </Button>
                        <Button size="small" variant="outlined" color="error" onClick={onDeleteDay ? () => onDeleteDay(item.day) : undefined} aria-label={`Delete ${item.day}`} sx={{ minWidth: 0, px: 1, borderRadius: 999 }}>
                          <DeleteOutline fontSize="small" />
                        </Button>
                      </Stack>
                    </TableCell>
                  ) : null}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Stack>
    </Paper>
  );
}

function LinkPanel({ title, subtitle, items, icon: Icon }) {
  return (
    <Paper elevation={0} sx={(theme) => ({ ...elevatedSurfaceStyle(theme), p: 1.5, borderRadius: 2.5, height: '100%' })}>
      <Stack spacing={1.25}>
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Box sx={(theme) => ({ width: 40, height: 40, borderRadius: 2, display: 'grid', placeItems: 'center', bgcolor: theme.palette.mode === 'dark' ? 'rgba(96,165,250,0.14)' : 'rgba(27,54,93,0.08)', color: 'primary.main' })}>
            <Icon fontSize="small" />
          </Box>
          <Box>
            <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
              {title}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {subtitle}
            </Typography>
          </Box>
        </Stack>
        <Stack spacing={0.75}>
          {items.map((item) => (
            <ResourceItem key={item.label} item={item} />
          ))}
        </Stack>
      </Stack>
    </Paper>
  );
}

function BatchSection({ role, batchesData, onCreateBatch, onEditBatch, onDeleteBatch, onAddStudent, onEditStudent, onDeleteStudent }) {
  const [searchText, setSearchText] = useState('');
  const [sortBy, setSortBy] = useState('name-asc');
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [selectedBatchId, setSelectedBatchId] = useState('');
  const [createForm, setCreateForm] = useState({ name: '', cgpaRange: '', focus: '', studentName: '', studentCgpa: '' });

  const batchOptions = batchesData.map((batch) => ({ id: batch.id, name: batch.name }));

  useEffect(() => {
    if (!selectedBatchId && batchOptions.length) {
      setSelectedBatchId(batchOptions[0].id);
    }
  }, [batchOptions, selectedBatchId]);

  const visibleRows = batchesData
    .flatMap((batch) => batch.students.map((student) => ({ batch, student })))
    .filter(({ batch, student }) => {
      const search = searchText.trim().toLowerCase();
      const searchMatch = !search || [batch.name, batch.focus, student.name, String(student.cgpa)].some((value) => value.toLowerCase().includes(search));
      return searchMatch;
    })
    .sort((left, right) => {
      switch (sortBy) {
        case 'cgpa-desc':
          return right.student.cgpa - left.student.cgpa;
        case 'cgpa-asc':
          return left.student.cgpa - right.student.cgpa;
        case 'batch-asc':
          return left.batch.name.localeCompare(right.batch.name) || left.student.name.localeCompare(right.student.name);
        case 'name-desc':
          return right.student.name.localeCompare(left.student.name);
        case 'name-asc':
        default:
          return left.student.name.localeCompare(right.student.name);
      }
    });

  const selectedBatch = batchesData.find((batch) => batch.id === selectedBatchId) || batchesData[0];

  return (
    <Stack spacing={1.25}>
      <Paper elevation={0} sx={(theme) => ({ ...elevatedSurfaceStyle(theme), p: 1.5, borderRadius: 2.5 })}>
        <Stack spacing={1.25}>
          <Stack direction="row" spacing={1} alignItems="center" justifyContent="space-between">
            <Box>
              <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
                Batches and students
              </Typography>
            </Box>
            {role === 'cdc_member' ? (
              <Button size="small" variant="contained" onClick={() => setCreateDialogOpen(true)} aria-label="Create batch" sx={{ minWidth: 0, px: 1, borderRadius: 999 }}>
                <Add fontSize="small" />
              </Button>
            ) : null}
          </Stack>

          <Stack direction="row" spacing={1} alignItems="center">
            <TextField size="small" label="Search" value={searchText} onChange={(event) => setSearchText(event.target.value)} placeholder="Search student, batch, focus" />
            <FormControl size="small">
              <InputLabel id="sort-label">Sort by</InputLabel>
              <Select labelId="sort-label" label="Sort by" value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
                <MenuItem value="name-asc">Student A-Z</MenuItem>
                <MenuItem value="name-desc">Student Z-A</MenuItem>
                <MenuItem value="cgpa-asc">CGPA Low-High</MenuItem>
                <MenuItem value="cgpa-desc">CGPA High-Low</MenuItem>
                <MenuItem value="batch-asc">Batch A-Z</MenuItem>
              </Select>
            </FormControl>
            {role === 'cdc_member' ? (
              <FormControl size="small" sx={{ minWidth: 180 }}>
                <InputLabel id="batch-select-label">Batch</InputLabel>
                <Select labelId="batch-select-label" label="Batch" value={selectedBatchId} onChange={(event) => setSelectedBatchId(event.target.value)}>
                  {batchOptions.map((batch) => (
                    <MenuItem key={batch.id} value={batch.id}>
                      {batch.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            ) : null}
            {role === 'cdc_member' ? (
              <Stack direction="row" spacing={0.5}>
                <Button size="small" variant="contained" onClick={() => setCreateDialogOpen(true)} aria-label="Create batch" sx={{ minWidth: 0, px: 1, borderRadius: 999 }}>
                  <Add fontSize="small" />
                </Button>
                <Button size="small" variant="outlined" onClick={() => selectedBatch && onEditBatch(selectedBatch.id)} disabled={!selectedBatch} aria-label="Edit selected batch" sx={{ minWidth: 0, px: 1, borderRadius: 999 }}>
                  <Edit fontSize="small" />
                </Button>
                <Button size="small" variant="outlined" color="error" onClick={() => selectedBatch && onDeleteBatch(selectedBatch.id)} disabled={!selectedBatch} aria-label="Delete selected batch" sx={{ minWidth: 0, px: 1, borderRadius: 999 }}>
                  <DeleteOutline fontSize="small" />
                </Button>
              </Stack>
            ) : null}
          </Stack>

          <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2.5, overflow: 'hidden' }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Batch</TableCell>
                  <TableCell>Student</TableCell>
                  <TableCell align="center">CGPA</TableCell>
                  {role === 'cdc_member' ? <TableCell align="right">Actions</TableCell> : null}
                </TableRow>
              </TableHead>
              <TableBody>
                {visibleRows.map(({ batch, student }) => (
                  <TableRow key={`${batch.id}-${student.name}`}>
                    <TableCell sx={{ verticalAlign: 'top' }}>
                      <Typography variant="body2" sx={{ fontWeight: 700 }}>
                        {batch.name}
                      </Typography>
                    </TableCell>
                    <TableCell sx={{ verticalAlign: 'top' }}>
                      <Typography variant="body2" sx={{ fontWeight: 700 }}>
                        {student.name}
                      </Typography>
                    </TableCell>
                    <TableCell align="center" sx={{ verticalAlign: 'top' }}>{student.cgpa.toFixed(1)}</TableCell>
                    {role === 'cdc_member' ? (
                      <TableCell align="right" sx={{ verticalAlign: 'top' }}>
                        <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                          <Button size="small" variant="outlined" onClick={() => onEditStudent(batch.id, student.name)} aria-label={`Edit ${student.name}`} sx={{ minWidth: 0, px: 1, borderRadius: 999 }}>
                            <Edit fontSize="small" />
                          </Button>
                          <Button size="small" variant="outlined" color="error" onClick={() => onDeleteStudent(batch.id, student.name)} aria-label={`Delete ${student.name}`} sx={{ minWidth: 0, px: 1, borderRadius: 999 }}>
                            <DeleteOutline fontSize="small" />
                          </Button>
                        </Stack>
                      </TableCell>
                    ) : null}
                  </TableRow>
                ))}
                {!visibleRows.length ? (
                  <TableRow>
                    <TableCell colSpan={role === 'cdc_member' ? 4 : 3}>
                      <Typography variant="body2" color="text.secondary" sx={{ py: 1 }}>
                        No students match the current search and filter settings.
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : null}
              </TableBody>
            </Table>
          </TableContainer>
        </Stack>
      </Paper>

      <Dialog open={createDialogOpen} onClose={() => setCreateDialogOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Create batch</DialogTitle>
        <DialogContent sx={{ pt: 1.5 }}>
          <Stack spacing={1.5} sx={{ mt: 0.5 }}>
            <TextField label="Batch name" size="small" value={createForm.name} onChange={(event) => setCreateForm((current) => ({ ...current, name: event.target.value }))} />
            <TextField label="CGPA range" size="small" value={createForm.cgpaRange} onChange={(event) => setCreateForm((current) => ({ ...current, cgpaRange: event.target.value }))} />
            <TextField label="Batch focus" size="small" value={createForm.focus} onChange={(event) => setCreateForm((current) => ({ ...current, focus: event.target.value }))} />
            <TextField label="First student name" size="small" value={createForm.studentName} onChange={(event) => setCreateForm((current) => ({ ...current, studentName: event.target.value }))} />
            <TextField label="First student CGPA" size="small" type="number" value={createForm.studentCgpa} onChange={(event) => setCreateForm((current) => ({ ...current, studentCgpa: event.target.value }))} />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateDialogOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={() => {
              onCreateBatch(createForm);
              setCreateDialogOpen(false);
              setCreateForm({ name: '', cgpaRange: '', focus: '', studentName: '', studentCgpa: '' });
            }}
          >
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}

export default function TrainingLearningModule({ role = 'student' }) {
  const theme = useTheme();
  const [tabValue, setTabValue] = useState(0);
  const isCdcMember = role === 'cdc_member';
  const [trainingData, setTrainingData] = useTrainingLearningData();
  const [nonTechnicalDialogOpen, setNonTechnicalDialogOpen] = useState(false);
  const [nonTechnicalDialogState, setNonTechnicalDialogState] = useState({
    category: '',
    itemId: '',
    day: '',
    title: '',
    mode: 'add',
  });

  const persistTrainingData = (updater) => {
    setTrainingData((current) => {
      const next = typeof updater === 'function' ? updater(current) : updater;
      return next;
    });
  };

  const promptText = (message, defaultValue = '') => window.prompt(message, defaultValue);

  const createBatch = (formData = {}) => {
    const name = formData.name?.trim();
    if (!name) return;

    const cgpaRange = formData.cgpaRange?.trim() || '7.0 - 8.0';
    const focus = formData.focus?.trim() || 'Updated placement prep';
    const studentName = formData.studentName?.trim() || 'New Student';
    const studentCgpa = Number(formData.studentCgpa || 7.5);

    persistTrainingData((current) => ({
      ...current,
      batches: [
        {
          id: `batch-${Date.now()}`,
          name,
          cgpaRange,
          focus,
          students: [{ name: studentName, cgpa: Number.isFinite(studentCgpa) ? studentCgpa : 7.5, status: 'Active' }],
        },
        ...current.batches,
      ],
    }));
  };

  

  const editBatch = (batchId) => {
    persistTrainingData((current) => ({
      ...current,
      batches: current.batches.map((batch) => {
        if (batch.id !== batchId) return batch;
        return {
          ...batch,
          name: promptText('Edit batch name', batch.name) || batch.name,
          cgpaRange: promptText('Edit CGPA range', batch.cgpaRange) || batch.cgpaRange,
          focus: promptText('Edit batch focus', batch.focus) || batch.focus,
        };
      }),
    }));
  };

  const deleteBatch = (batchId) => {
    if (!window.confirm('Delete this batch?')) return;
    persistTrainingData((current) => ({
      ...current,
      batches: current.batches.filter((batch) => batch.id !== batchId),
    }));
  };

  const addStudent = (batchId) => {
    const name = promptText('Enter student name', 'New Student');
    if (!name) return;
    const cgpa = Number(promptText('Enter CGPA', '7.0') || '7.0');
    const status = promptText('Enter status', 'Active') || 'Active';

    persistTrainingData((current) => ({
      ...current,
      batches: current.batches.map((batch) => (
        batch.id === batchId
          ? { ...batch, students: [...batch.students, { name, cgpa: Number.isFinite(cgpa) ? cgpa : 7.0, status }] }
          : batch
      )),
    }));
  };

  const editStudent = (batchId, studentName) => {
    persistTrainingData((current) => ({
      ...current,
      batches: current.batches.map((batch) => {
        if (batch.id !== batchId) return batch;
        return {
          ...batch,
          students: batch.students.map((student) => {
            if (student.name !== studentName) return student;
            const nextName = promptText('Edit student name', student.name) || student.name;
            const nextCgpa = Number(promptText('Edit CGPA', String(student.cgpa)) || student.cgpa);
            const nextStatus = promptText('Edit status', student.status) || student.status;
            return { name: nextName, cgpa: Number.isFinite(nextCgpa) ? nextCgpa : student.cgpa, status: nextStatus };
          }),
        };
      }),
    }));
  };

  const deleteStudent = (batchId, studentName) => {
    if (!window.confirm('Delete this student?')) return;
    persistTrainingData((current) => ({
      ...current,
      batches: current.batches.map((batch) => (
        batch.id === batchId
          ? { ...batch, students: batch.students.filter((student) => student.name !== studentName) }
          : batch
      )),
    }));
  };

  const addTechnicalGroup = (day) => {
    const groupLabel = promptText('Enter group label', 'Hive (5)');
    if (!groupLabel) return;
    const items = (promptText('Enter challenges, separated by commas', 'Challenge 1, Challenge 2') || '')
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
    if (!items.length) return;

    persistTrainingData((current) => ({
      ...current,
      technicalSchedule: current.technicalSchedule.map((entry) => (
        entry.day === day ? { ...entry, groups: [...entry.groups, { label: groupLabel, items }] } : entry
      )),
    }));
  };

  const editTechnicalDay = (day) => {
    persistTrainingData((current) => ({
      ...current,
      technicalSchedule: current.technicalSchedule.map((entry) => {
        if (entry.day !== day) return entry;
        const nextGroups = entry.groups.map((group) => ({
          label: promptText('Edit group label', group.label) || group.label,
          items: (promptText('Edit challenges, separated by commas', group.items.join(', ')) || group.items.join(', '))
            .split(',')
            .map((item) => item.trim())
            .filter(Boolean),
        }));
        return { ...entry, groups: nextGroups };
      }),
    }));
  };

  const deleteTechnicalDay = (day) => {
    if (!window.confirm('Delete this technical day plan?')) return;
    persistTrainingData((current) => ({
      ...current,
      technicalSchedule: current.technicalSchedule.filter((entry) => entry.day !== day),
    }));
  };

  const addNonTechnicalItem = (category) => {
    const day = promptText('Enter day label', 'Day 4');
    if (!day) return;

    const title = promptText('Enter topic plan', 'New practice set') || 'New practice set';
    const id = createNonTechnicalItemId(category, day);

    persistTrainingData((current) => ({
      ...current,
      nonTechnicalSchedule: {
        ...current.nonTechnicalSchedule,
        [category]: [...current.nonTechnicalSchedule[category], { id, day, title }],
      },
    }));
  };

  const editNonTechnicalItem = (category, itemId) => {
    persistTrainingData((current) => ({
      ...current,
      nonTechnicalSchedule: {
        ...current.nonTechnicalSchedule,
        [category]: current.nonTechnicalSchedule[category].map((item) => {
          if (item.id !== itemId) return item;
          return {
            ...item,
            day: promptText('Edit day label', item.day) || item.day,
            title: promptText('Edit topic plan', item.title) || item.title,
          };
        }),
      },
    }));
  };

  const deleteNonTechnicalItem = (category, itemId) => {
    if (!window.confirm('Delete this non-technical plan?')) return;
    persistTrainingData((current) => ({
      ...current,
      nonTechnicalSchedule: {
        ...current.nonTechnicalSchedule,
        [category]: current.nonTechnicalSchedule[category].filter((item) => item.id !== itemId),
      },
    }));
  };

  const technicalPanels = trainingData.technicalSchedule;

  const openNonTechnicalDialog = (category, mode, item = null) => {
    const existing = (trainingData.nonTechnicalSchedule && trainingData.nonTechnicalSchedule[category]) || nonTechnicalSchedule[category] || [];
    const nextDayLabel = `Day ${existing.length + 1}`;

    setNonTechnicalDialogState({
      category,
      itemId: item?.id || '',
      day: item?.day || nextDayLabel,
      title: item?.title || 'New practice set',
      mode,
    });
    setNonTechnicalDialogOpen(true);
  };

  const saveNonTechnicalDialog = () => {
    const { category, itemId, day, title, mode } = nonTechnicalDialogState;
    const trimmedDay = day.trim();
    const trimmedTitle = title.trim();

    if (!category || !trimmedDay || !trimmedTitle) return;

    if (mode === 'add') {
      const id = createNonTechnicalItemId(category, trimmedDay);
      persistTrainingData((current) => ({
        ...current,
        nonTechnicalSchedule: {
          ...current.nonTechnicalSchedule,
          [category]: [...current.nonTechnicalSchedule[category], { id, day: trimmedDay, title: trimmedTitle }],
        },
      }));
    } else {
      persistTrainingData((current) => ({
        ...current,
        nonTechnicalSchedule: {
          ...current.nonTechnicalSchedule,
          [category]: current.nonTechnicalSchedule[category].map((item) => (
            item.id === itemId ? { ...item, day: trimmedDay, title: trimmedTitle } : item
          )),
        },
      }));
    }

    setNonTechnicalDialogOpen(false);
  };

  return (
    <Box sx={pageBackgroundStyle(theme)}>
      <Container maxWidth="xl" sx={pageContainerStyle}>
        <Box sx={{ ...heroSectionStyle(theme), p: { xs: 3, md: SPACING.hero.p }, mb: SPACING.hero.mb }}>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2.25} alignItems={{ xs: 'flex-start', md: 'center' }} justifyContent="space-between">
            <Stack direction="row" spacing={2} alignItems="center" sx={{ flex: 1 }}>
              <Box sx={{ width: 72, height: 72, borderRadius: '50%', display: 'grid', placeItems: 'center', backdropFilter: 'blur(10px)', background: theme.palette.mode === 'dark' ? 'rgba(96,165,250,0.2)' : 'rgba(255,255,255,0.22)', border: theme.palette.mode === 'dark' ? '2px solid rgba(96,165,250,0.3)' : '2px solid rgba(255,255,255,0.3)' }}>
                <School sx={{ fontSize: 38, color: '#fff' }} />
              </Box>
              <Box sx={{ flex: 1 }}>
                <Typography variant="h4" sx={{ ...TYPOGRAPHY_SCALE.h4, fontWeight: 800, color: '#fff' }}>
                  Training & Learning
                </Typography>
                <Typography variant="body1" sx={{ ...TYPOGRAPHY_SCALE.body1, color: 'rgba(255,255,255,0.9)', mt: 1, maxWidth: 920 }}>
                  Batch-based placement preparation with technical and non-technical learning, while TrackCoders remains the external coding profile source.
                </Typography>
              </Box>
            </Stack>

            <Button
              component="a"
              href={TRACKCODERS_URL}
              target="_blank"
              rel="noreferrer"
              variant="contained"
              startIcon={<OpenInNew fontSize="small" />}
              sx={{ textTransform: 'none', borderRadius: 999, fontWeight: 700 }}
            >
              Open TrackCoders
            </Button>
          </Stack>
        </Box>

        <Paper sx={{ ...elevatedSurfaceStyle(theme), p: { xs: 2, md: 3 }, mb: SPACING.section.mb, borderRadius: 3 }}>
          <SectionHeader
            eyebrow="Batch overview"
            title="Batches and students"
            description=""
          />
          <BatchSection
            role={role}
            batchesData={trainingData.batches}
            onCreateBatch={createBatch}
            onEditBatch={(batchId) => editBatch(batchId)}
            onDeleteBatch={(batchId) => deleteBatch(batchId)}
            onAddStudent={(batchId) => addStudent(batchId)}
            onEditStudent={(batchId, studentName) => editStudent(batchId, studentName)}
            onDeleteStudent={(batchId, studentName) => deleteStudent(batchId, studentName)}
          />
        </Paper>

        <Paper sx={{ ...elevatedSurfaceStyle(theme), p: { xs: 2, md: 3 }, borderRadius: 3 }}>
          <Tabs value={tabValue} onChange={(_, newValue) => setTabValue(newValue)} variant="fullWidth" sx={{ borderBottom: 1, borderColor: 'divider' }}>
            <Tab label="Technical" {...a11yProps(0)} sx={{ textTransform: 'none', fontWeight: 700 }} />
            <Tab label="Non-Technical" {...a11yProps(1)} sx={{ textTransform: 'none', fontWeight: 700 }} />
          </Tabs>

          <TabPanel value={tabValue} index={0}>
            <SectionHeader
              eyebrow="Technical learning"
              title="Daily schedules, coding test links, and TrackCoders"
              
            />

            <Stack spacing={1.5}>
              <TechnicalScheduleTable
                items={technicalPanels}
                isCdcMember={isCdcMember}
                onAddDay={createBatch ? () => {
                  const day = promptText('Enter new day label', `Day ${technicalPanels.length + 1}`);
                  if (!day) return;
                  const firstLabel = promptText('Enter first group label', 'Hive (5)') || 'Hive (5)';
                  const firstItems = (promptText('Enter challenges, separated by commas', 'Challenge 1, Challenge 2') || '')
                    .split(',')
                    .map((item) => item.trim())
                    .filter(Boolean);
                  if (!firstItems.length) return;
                  persistTrainingData((current) => ({
                    ...current,
                    technicalSchedule: [
                      ...current.technicalSchedule,
                      { day, groups: [{ label: firstLabel, items: firstItems }] },
                    ],
                  }));
                } : undefined}
                onEditDay={(day) => editTechnicalDay(day)}
                onDeleteDay={(day) => deleteTechnicalDay(day)}
              />

              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' }, gap: 1.5 }}>
                <LinkPanel title="Coding test links" subtitle="Smart Interviews, CodeChef, LeetCode, and similar practice destinations." items={technicalLinks} icon={LinkIcon} />

                <Paper sx={(paperTheme) => ({ ...elevatedSurfaceStyle(paperTheme), p: 1.5, borderRadius: 2.5, height: '100%' })}>
                  <Stack spacing={1.25}>
                    <Stack direction="row" spacing={1.25} alignItems="center">
                      <Box sx={(paperTheme) => ({ width: 38, height: 38, borderRadius: 2, display: 'grid', placeItems: 'center', bgcolor: paperTheme.palette.mode === 'dark' ? 'rgba(96,165,250,0.14)' : 'rgba(27,54,93,0.08)', color: 'primary.main' })}>
                        <Code fontSize="small" />
                      </Box>
                      <Box>
                        <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
                          TrackCoders
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          Redirect to external coding profiles.
                        </Typography>
                      </Box>
                    </Stack>
                    <Divider />
                    <Stack direction="row" spacing={0.75} useFlexGap flexWrap="wrap">
                      <Chip label="External redirect" size="small" variant="outlined" />
                      <Chip label="No duplicate analytics" size="small" variant="outlined" />
                    </Stack>
                    <Button component="a" href={TRACKCODERS_URL} target="_blank" rel="noreferrer" variant="contained" startIcon={<OpenInNew fontSize="small" />} sx={{ textTransform: 'none', borderRadius: 999, alignSelf: 'flex-start' }}>
                      Open TrackCoders
                    </Button>
                  </Stack>
                </Paper>
              </Box>
            </Stack>
          </TabPanel>

          <TabPanel value={tabValue} index={1}>
            <SectionHeader
              eyebrow="Non-technical learning"
              title="Quant, reasoning, verbal, and soft skills"
            
            />

            <Stack spacing={1.5}>
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: 'repeat(2, minmax(0, 1fr))' }, gap: 1.5 }}>
                {Object.entries(trainingData.nonTechnicalSchedule || nonTechnicalSchedule).map(([key, items]) => (
                  <NonTechnicalScheduleTable
                    key={key}
                    category={key}
                    items={items}
                    isCdcMember={isCdcMember}
                    onAddDay={() => openNonTechnicalDialog(key, 'add')}
                    onEditDay={(itemId) => {
                      const currentItem = items.find((item) => item.id === itemId) || null;
                      openNonTechnicalDialog(key, 'edit', currentItem);
                    }}
                    onDeleteDay={(itemId) => deleteNonTechnicalItem(key, itemId)}
                  />
                ))}
              </Box>

              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: 'repeat(2, minmax(0, 1fr))' }, gap: 1.5 }}>
                <LinkPanel title="Test links" subtitle="Aptitude, reasoning, verbal, and soft skills tests." items={nonTechnicalLinks} icon={FactCheck} />
                <LinkPanel title="Resource materials" subtitle="Sample PDFs for formulas, aptitude, reasoning, and interview prep." items={resourcePdfs} icon={PictureAsPdf} />
              </Box>
            </Stack>
          </TabPanel>
        </Paper>

        <Dialog open={nonTechnicalDialogOpen} onClose={() => setNonTechnicalDialogOpen(false)} fullWidth maxWidth="sm">
          <DialogTitle>{nonTechnicalDialogState.mode === 'add' ? 'Add non-technical day' : 'Edit non-technical day'}</DialogTitle>
          <DialogContent sx={{ pt: 1.5 }}>
            <Stack spacing={1.5} sx={{ mt: 0.5 }}>
              <TextField
                label="Day label"
                size="small"
                value={nonTechnicalDialogState.day}
                onChange={(event) => setNonTechnicalDialogState((current) => ({ ...current, day: event.target.value }))}
              />
              <TextField
                label="Topic plan"
                size="small"
                value={nonTechnicalDialogState.title}
                onChange={(event) => setNonTechnicalDialogState((current) => ({ ...current, title: event.target.value }))}
                multiline
                minRows={3}
              />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setNonTechnicalDialogOpen(false)}>Cancel</Button>
            <Button variant="contained" onClick={saveNonTechnicalDialog}>
              Save
            </Button>
          </DialogActions>
        </Dialog>
      </Container>
    </Box>
  );
}