import { useMemo, useState } from 'react';
import {
  Box,
  Dialog,
  DialogTitle,
  DialogContent,
  IconButton,
  Typography,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Menu,
  ListItemIcon,
  ListItemText,
  Tooltip,
  useTheme,
} from '@mui/material';
import { Close, Download, PictureAsPdf, TableChart } from '@mui/icons-material';
import { alpha } from '@mui/material/styles';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import ExcelJS from 'exceljs';
import toast from 'react-hot-toast';
import { APP_CONFIG, BRANCHES } from '../../utils/constants';

const normalizeCriteria = (drive = {}) => {
  const criteria = drive.eligibilityCriteria || {};
  const minCgpa = criteria.minCGPA ?? criteria.minCgpa ?? criteria.cgpa ?? null;
  const hasMinCgpa = minCgpa !== null && minCgpa !== undefined && minCgpa !== '';
  const rawBranches = criteria.branches;
  let list = [];
  if (Array.isArray(rawBranches)) {
    list = rawBranches.map((b) => String(b || '').trim()).filter(Boolean);
  } else if (typeof rawBranches === 'string') {
    list = rawBranches.split(',').map((b) => b.trim()).filter(Boolean);
  }
  const seen = new Set();
  const deduped = list.filter((branch) => {
    const key = branch.toUpperCase();
    if (seen.has(key) || key === '__ALL__' || key === 'ALL') return false;
    seen.add(key);
    return true;
  });
  const branchesLabel = deduped.length > 0 ? deduped.join(', ') : Object.values(BRANCHES).join(', ');
  return {
    minCgpa: hasMinCgpa ? minCgpa : 'N/A',
    branches: branchesLabel,
    line: `CGPA ≥ ${hasMinCgpa ? minCgpa : 'N/A'} | ${branchesLabel}`,
  };
};

/**
 * Shared Final Selected Students dialog for Student / CDC / Director.
 * Download (PDF/Excel) is opt-in via allowDownload (CDC + Director only).
 */
const FinalResultsDialog = ({
  open,
  onClose,
  drive = {},
  rows = [],
  allowDownload = false,
  loading = false,
}) => {
  const theme = useTheme();
  const [branchFilter, setBranchFilter] = useState('all');
  const [sectionFilter, setSectionFilter] = useState('all');
  const [sortBy, setSortBy] = useState('regd');
  const [search, setSearch] = useState('');
  const [exportAnchor, setExportAnchor] = useState(null);

  const criteria = useMemo(() => normalizeCriteria(drive), [drive]);
  const company = drive.company || drive.companyName || 'Drive';
  const role = drive.role || drive.jobRole || drive.position || 'Role';
  const locationText = Array.isArray(drive.location)
    ? drive.location.join(', ')
    : (drive.location || 'N/A');

  const filterOptions = useMemo(() => {
    const branches = [...new Set(rows.map((r) => r.branch).filter(Boolean))].sort();
    const sections = [...new Set(rows.map((r) => r.section).filter((s) => s && s !== 'N/A'))].sort();
    return { branches, sections };
  }, [rows]);

  const processedRows = useMemo(() => {
    let next = [...rows];
    if (branchFilter !== 'all') next = next.filter((r) => String(r.branch || '') === branchFilter);
    if (sectionFilter !== 'all') next = next.filter((r) => String(r.section || '') === sectionFilter);
    const q = search.trim().toLowerCase();
    if (q) {
      next = next.filter((r) =>
        `${r.regdNo || ''} ${r.name || ''} ${r.branch || ''} ${r.section || ''}`.toLowerCase().includes(q)
      );
    }
    next.sort((a, b) => {
      if (sortBy === 'name') return String(a.name || '').localeCompare(String(b.name || ''));
      if (sortBy === 'branch') return String(a.branch || '').localeCompare(String(b.branch || ''));
      if (sortBy === 'section') return String(a.section || '').localeCompare(String(b.section || ''));
      return String(a.regdNo || '').localeCompare(String(b.regdNo || ''));
    });
    return next;
  }, [rows, branchFilter, sectionFilter, sortBy, search]);

  const headerCellSx = {
    py: 0.55,
    px: 0.8,
    fontSize: 10,
    fontWeight: 700,
    bgcolor: alpha(theme.palette.primary.main, 0.12),
    color: 'primary.dark',
    borderColor: 'divider',
  };

  const filterControlSx = {
    minWidth: 96,
    '& .MuiInputLabel-root': { fontSize: '0.7rem' },
    '& .MuiSelect-select': { fontSize: '0.7rem', py: 0.65 },
  };

  const downloadPdf = () => {
    const doc = new jsPDF();
    let y = 14;
    doc.setFontSize(13);
    doc.text('Final Selected Students', 14, y);
    y += 7;
    doc.setFontSize(10);
    doc.text(`${APP_CONFIG.COLLEGE} (VVIT)`, 14, y);
    y += 6;
    doc.text(`Drive: ${company} — ${role}`, 14, y);
    y += 5;
    doc.text(`Package: ${drive.package || drive.ctc || 'N/A'}  |  Location: ${locationText}`, 14, y);
    y += 5;
    doc.text(`Eligibility: ${criteria.line}`, 14, y);
    y += 8;
    autoTable(doc, {
      startY: y,
      head: [['S.No', 'Regd No', 'Name', 'Branch', 'Section']],
      body: processedRows.map((row, idx) => [
        idx + 1,
        row.regdNo || '-',
        row.name || '-',
        row.branch || '-',
        row.section && row.section !== 'N/A' ? row.section : '-',
      ]),
      styles: { fontSize: 9 },
      headStyles: { fillColor: [41, 98, 255] },
    });
    doc.save(`${company}_final_selected.pdf`);
    toast.success('Final results PDF downloaded');
    setExportAnchor(null);
  };

  const downloadExcel = async () => {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Final Selected');
    sheet.addRow(['Final Selected Students']);
    sheet.addRow([APP_CONFIG.COLLEGE, 'VVIT']);
    sheet.addRow([`Company: ${company}`]);
    sheet.addRow([`Role: ${role}`]);
    sheet.addRow([`Package: ${drive.package || drive.ctc || 'N/A'}`]);
    sheet.addRow([`Location: ${locationText}`]);
    sheet.addRow([criteria.line]);
    sheet.addRow([]);
    sheet.addRow(['S.No', 'Regd No', 'Name', 'Branch', 'Section']);
    processedRows.forEach((row, idx) => {
      sheet.addRow([
        idx + 1,
        row.regdNo || '-',
        row.name || '-',
        row.branch || '-',
        row.section && row.section !== 'N/A' ? row.section : '-',
      ]);
    });
    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${company}_final_selected.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Final results Excel downloaded');
    setExportAnchor(null);
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: { width: { xs: '100%', sm: 560 }, maxWidth: '100%', borderRadius: 2 },
      }}
    >
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1, py: 1.25, px: 1.75, pr: 1 }}>
        <Box component="img" src={`${import.meta.env.BASE_URL}logo.png`} alt="VVIT" sx={{ width: 22, height: 22, objectFit: 'contain', flexShrink: 0 }} />
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography sx={{ fontWeight: 700, fontSize: '0.9rem', lineHeight: 1.25 }}>{company}</Typography>
          <Typography color="text.secondary" sx={{ fontSize: '0.68rem', lineHeight: 1.3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {role} · Final selected
          </Typography>
        </Box>
        {allowDownload ? (
          <Tooltip title="Download">
            <span>
              <IconButton
                size="small"
                disabled={processedRows.length === 0}
                onClick={(e) => setExportAnchor(e.currentTarget)}
                aria-label="Download final results"
              >
                <Download sx={{ fontSize: 18 }} />
              </IconButton>
            </span>
          </Tooltip>
        ) : null}
        <IconButton size="small" onClick={onClose} aria-label="Close">
          <Close sx={{ fontSize: 18 }} />
        </IconButton>
      </DialogTitle>

      {allowDownload ? (
        <Menu
          anchorEl={exportAnchor}
          open={Boolean(exportAnchor)}
          onClose={() => setExportAnchor(null)}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
          transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        >
          <MenuItem dense onClick={downloadPdf}>
            <ListItemIcon sx={{ minWidth: 32 }}><PictureAsPdf sx={{ fontSize: 16 }} /></ListItemIcon>
            <ListItemText primaryTypographyProps={{ fontSize: '0.75rem' }}>PDF</ListItemText>
          </MenuItem>
          <MenuItem dense onClick={downloadExcel}>
            <ListItemIcon sx={{ minWidth: 32 }}><TableChart sx={{ fontSize: 16 }} /></ListItemIcon>
            <ListItemText primaryTypographyProps={{ fontSize: '0.75rem' }}>Excel</ListItemText>
          </MenuItem>
        </Menu>
      ) : null}

      <DialogContent dividers sx={{ px: 1.75, py: 1.25 }}>
        <Typography sx={{ fontSize: '0.72rem', color: 'text.secondary', mb: 1, lineHeight: 1.45 }}>
          Package {drive.package || drive.ctc || 'N/A'} · Location {locationText} · {criteria.line}
        </Typography>

        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75, mb: 1, alignItems: 'center' }}>
          <TextField
            size="small"
            placeholder="Search…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{
              minWidth: 120,
              flex: '1 1 120px',
              '& .MuiInputBase-input': { fontSize: '0.7rem', py: 0.65 },
            }}
          />
          <FormControl size="small" sx={filterControlSx}>
            <InputLabel>Branch</InputLabel>
            <Select label="Branch" value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)}>
              <MenuItem value="all" sx={{ fontSize: '0.7rem' }}>All</MenuItem>
              {filterOptions.branches.map((b) => (
                <MenuItem key={b} value={b} sx={{ fontSize: '0.7rem' }}>{b}</MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControl size="small" sx={filterControlSx}>
            <InputLabel>Section</InputLabel>
            <Select label="Section" value={sectionFilter} onChange={(e) => setSectionFilter(e.target.value)}>
              <MenuItem value="all" sx={{ fontSize: '0.7rem' }}>All</MenuItem>
              {filterOptions.sections.map((s) => (
                <MenuItem key={s} value={s} sx={{ fontSize: '0.7rem' }}>{s}</MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControl size="small" sx={{ ...filterControlSx, minWidth: 108 }}>
            <InputLabel>Sort</InputLabel>
            <Select label="Sort" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              <MenuItem value="regd" sx={{ fontSize: '0.7rem' }}>Regd No</MenuItem>
              <MenuItem value="name" sx={{ fontSize: '0.7rem' }}>Name</MenuItem>
              <MenuItem value="branch" sx={{ fontSize: '0.7rem' }}>Branch</MenuItem>
              <MenuItem value="section" sx={{ fontSize: '0.7rem' }}>Section</MenuItem>
            </Select>
          </FormControl>
        </Box>

        {loading ? (
          <Box sx={{ height: 240, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Typography color="text.secondary" sx={{ fontSize: '0.75rem' }}>Loading…</Typography>
          </Box>
        ) : processedRows.length === 0 ? (
          <Box
            sx={{
              height: 240,
              border: `1px solid ${alpha(theme.palette.divider, 0.6)}`,
              borderRadius: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Typography color="text.secondary" sx={{ fontSize: '0.75rem' }}>
              No students selected yet.
            </Typography>
          </Box>
        ) : (
          <TableContainer
            sx={{
              width: '100%',
              height: 240,
              border: `1px solid ${alpha(theme.palette.divider, 0.6)}`,
              borderRadius: 1,
              overflow: 'auto',
            }}
          >
            <Table size="small" stickyHeader sx={{ tableLayout: 'fixed', width: '100%' }}>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ ...headerCellSx, width: 40 }}>S.No</TableCell>
                  <TableCell sx={{ ...headerCellSx, width: 96 }}>Regd No</TableCell>
                  <TableCell sx={headerCellSx}>Name</TableCell>
                  <TableCell sx={{ ...headerCellSx, width: 64 }}>Branch</TableCell>
                  <TableCell sx={{ ...headerCellSx, width: 56 }}>Sec</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {processedRows.map((row, index) => (
                  <TableRow key={`${row.regdNo || 'r'}-${index}`} hover>
                    <TableCell sx={{ py: 0.4, px: 0.7, fontSize: 10 }}>{index + 1}</TableCell>
                    <TableCell sx={{ py: 0.4, px: 0.7, fontSize: 10 }}>{row.regdNo || '-'}</TableCell>
                    <TableCell sx={{ py: 0.4, px: 0.7, fontSize: 10, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {row.name || '-'}
                    </TableCell>
                    <TableCell sx={{ py: 0.4, px: 0.7, fontSize: 10 }}>{row.branch || '-'}</TableCell>
                    <TableCell sx={{ py: 0.4, px: 0.7, fontSize: 10 }}>
                      {row.section && row.section !== 'N/A' ? row.section : '-'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default FinalResultsDialog;
