import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  Stack,
  Tab,
  Tabs,
  Typography,
  Grid,
  Paper,
  useTheme,
} from '@mui/material';
import {
  AssignmentTurnedIn as AssignmentTurnedInIcon,
  Person as PersonIcon,
  PrintOutlined as PrintOutlinedIcon,
  VisibilityOutlined as VisibilityOutlinedIcon,
  VerifiedOutlined as VerifiedOutlinedIcon,
  HourglassBottomOutlined as HourglassBottomOutlinedIcon,
  BadgeOutlined as BadgeOutlinedIcon,
  SchoolOutlined as SchoolOutlinedIcon,
  ArticleOutlined as ArticleOutlinedIcon,
  ContactMailOutlined as ContactMailOutlinedIcon,
  FolderOutlined as FolderOutlinedIcon,
} from '@mui/icons-material';
import { counselorApprovalsService } from '../../services/counselorApprovalsService';
import { Button, TextField, MenuItem } from '@mui/material';
import { pageBackgroundStyle, pageShellSx, heroSectionStyle } from '../../theme/designSystem';

const humanizeKey = (key = '') => String(key)
  .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
  .replace(/[_-]+/g, ' ')
  .replace(/\s+/g, ' ')
  .trim()
  .replace(/^./, (char) => char.toUpperCase());

const isDataUrl = (value) => typeof value === 'string' && value.startsWith('data:');

const summarizeObjectItem = (item) => {
  if (!isPlainObject(item)) return renderSimpleText(item);

  const title = item.title || item.name || item.company || item.platform || item.organization || item.role || item.degree || item.school || item.college || item.label || 'Item';
  const subtitle = item.description || item.summary || item.location || item.branch || '';
  const details = [];

  const pushDetail = (label, value) => {
    if (value === null || value === undefined || value === '') return;
    details.push(`${label}: ${renderSimpleText(value)}`);
  };

  pushDetail('Dates', [item.startDate, item.endDate].filter(Boolean).join(' to '));
  pushDetail('Tech stack', item.techStack);
  pushDetail('Achievements', item.achievements);
  pushDetail('Role', item.role);
  pushDetail('Platform', item.platform);
  pushDetail('Organization', item.organization);
  pushDetail('Credential ID', item.credentialId);
  pushDetail('Credential URL', item.credentialUrl);
  pushDetail('Level', item.level);

  const fallbackEntries = Object.entries(item)
    .filter(([key, value]) => !['title', 'name', 'company', 'platform', 'organization', 'role', 'degree', 'description', 'summary', 'location', 'branch', 'startDate', 'endDate', 'techStack', 'achievements', 'credentialId', 'credentialUrl', 'level'].includes(key) && value !== null && value !== undefined && value !== '');

  fallbackEntries.slice(0, 4).forEach(([key, value]) => {
    if (Array.isArray(value)) {
      details.push(`${humanizeKey(key)}: ${value.map((entry) => renderSimpleText(entry)).join(', ')}`);
      return;
    }

    if (isPlainObject(value)) {
      details.push(`${humanizeKey(key)}: ${Object.entries(value)
        .filter(([, nestedValue]) => nestedValue !== null && nestedValue !== undefined && nestedValue !== '')
        .map(([nestedKey, nestedValue]) => `${humanizeKey(nestedKey)} ${renderSimpleText(nestedValue)}`)
        .join(' | ')}`);
      return;
    }

    details.push(`${humanizeKey(key)}: ${renderSimpleText(value)}`);
  });

  return [title, subtitle, ...details].filter(Boolean).join(' • ');
};

const summarizeStructuredValue = (value, depth = 0) => {
  if (value === null || value === undefined || value === '') return 'Not provided';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'number') return String(value);
  if (value instanceof Date) return value.toLocaleString();
  if (typeof value === 'string') {
    if (isDataUrl(value)) return 'Uploaded';
    if (value.length > 160 && /^https?:\/\//i.test(value)) return value;
    return value;
  }

  if (Array.isArray(value)) {
    if (!value.length) return 'Not provided';
    return value
      .slice(0, 8)
      .map((item, index) => {
        const prefix = value.length > 1 ? `${index + 1}. ` : '';
        return `${prefix}${summarizeObjectItem(item)}`;
      })
      .join('\n');
  }

  if (isPlainObject(value)) {
    const keys = Object.keys(value).filter((key) => value[key] !== null && value[key] !== undefined && value[key] !== '');
    if (!keys.length) return 'Not provided';

    if (depth > 2) return 'See section below';

    if ('tenth' in value || 'twelfth' in value || 'graduation' in value) {
      return [
        value.tenth ? `10th: ${summarizeStructuredValue(value.tenth, depth + 1)}` : null,
        value.twelfth ? `12th: ${summarizeStructuredValue(value.twelfth, depth + 1)}` : null,
        value.graduation ? `Graduation: ${summarizeStructuredValue(value.graduation, depth + 1)}` : null,
      ].filter(Boolean).join('\n');
    }

    return keys
      .slice(0, 12)
      .map((key) => {
        const itemValue = value[key];
        if (Array.isArray(itemValue)) {
          return `${humanizeKey(key)}: ${itemValue.map((entry) => summarizeStructuredValue(entry, depth + 1)).join(', ')}`;
        }
        if (isPlainObject(itemValue)) {
          return `${humanizeKey(key)}: ${summarizeStructuredValue(itemValue, depth + 1)}`;
        }
        if (key === 'profilePhoto' || key === 'resumeUrl' || key === 'imageUrl' || key === 'offerLetter') {
          return `${humanizeKey(key)}: ${isDataUrl(itemValue) ? 'Uploaded' : summarizeStructuredValue(itemValue, depth + 1)}`;
        }
        return `${humanizeKey(key)}: ${summarizeStructuredValue(itemValue, depth + 1)}`;
      })
      .join('\n');
  }

  return String(value);
};

const prettyValue = (value) => summarizeStructuredValue(value);

const normalizeStudentProfile = (profile = {}) => {
  const emailMeta = profile.studentEmailMeta || {};
  const graduation = profile.graduation || {};
  const parentDetails = profile.parentDetails || {};
  const counselorDetails = profile.counselorDetails || {};

  return {
    ...profile,
    admissionYear: profile.admissionYear ?? emailMeta.admissionYear ?? null,
    passoutYear: profile.passoutYear ?? emailMeta.passoutYear ?? graduation.expectedGraduation ?? null,
    studentType: profile.studentType ?? emailMeta.studentType ?? null,
    studentTypeCode: profile.studentTypeCode ?? emailMeta.studentTypeCode ?? null,
    collegeCode: profile.collegeCode ?? emailMeta.collegeCode ?? null,
    collegeName: profile.collegeName ?? emailMeta.collegeName ?? null,
    branchNumericCode: profile.branchNumericCode ?? emailMeta.branchNumericCode ?? null,
    programCode: profile.programCode ?? emailMeta.programCode ?? profile.branch ?? null,
    branchName: profile.branchName ?? emailMeta.branchName ?? profile.branch ?? null,
    rollSequence: profile.rollSequence ?? emailMeta.rollSequence ?? null,
    currentCgpa: profile.currentCgpa ?? graduation.currentCgpa ?? profile.cgpa ?? null,
    activeBacklogs: profile.activeBacklogs ?? graduation.activeBacklogs ?? profile.backlogs ?? null,
    totalBacklogs: profile.totalBacklogs ?? graduation.totalBacklogs ?? null,
    clearedBacklogs: profile.clearedBacklogs ?? graduation.clearedBacklogs ?? null,
    currentYear: profile.currentYear ?? profile.year ?? null,
    rollNumber: profile.rollNumber ?? profile.rollno ?? null,
    resumeUrl: profile.resumeUrl ?? profile.resume ?? null,
    parentDetails,
    counselorDetails,
    graduation,
    emailMeta,
  };
};

const formatDateTime = (value) => {
  if (!value) return 'Not provided';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString();
};

const escapeHtml = (value) => String(value ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

const isPlainObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);

const renderSimpleText = (value) => summarizeStructuredValue(value);

const APPROVAL_STATUSES = ['pending', 'approved', 'rejected'];

const renderChipGroup = (items) => {
  const list = Array.isArray(items) ? items.filter(Boolean) : [];
  if (!list.length) return '<div class="empty">Not provided</div>';
  return `<div class="chipGroup">${list.map((item) => `<span class="chip">${escapeHtml(renderSimpleText(item))}</span>`).join('')}</div>`;
};

const renderArrayCards = (items, mapItem) => {
  const list = Array.isArray(items) ? items.filter(Boolean) : [];
  if (!list.length) return '<div class="empty">Not provided</div>';
  return `<div class="arrayCards">${list.map((item, index) => {
    const mapped = mapItem(item, index) || {};
    const title = mapped.title ? `<div class="arrayCardTitle">${escapeHtml(mapped.title)}</div>` : '';
    const subtitle = mapped.subtitle ? `<div class="arrayCardSubtitle">${escapeHtml(mapped.subtitle)}</div>` : '';
    const lines = Array.isArray(mapped.lines) ? mapped.lines.filter(Boolean) : [];
    return `
      <div class="arrayCard">
        ${title}
        ${subtitle}
        ${lines.length ? `<div class="arrayCardLines">${lines.map((line) => `<div class="arrayCardLine">${escapeHtml(line)}</div>`).join('')}</div>` : ''}
      </div>
    `;
  }).join('')}</div>`;
};

const renderNestedObjectGrid = (value, fields = []) => {
  const source = isPlainObject(value) ? value : {};
  const rows = fields.filter((field) => field.key).map((field) => ({
    label: field.label,
    value: source[field.key],
  })).filter((item) => item.value !== null && item.value !== undefined && item.value !== '');

  if (!rows.length) return '<div class="empty">Not provided</div>';

  return `<div class="nestedGrid">${rows.map((row) => `
    <div class="nestedItem">
      <div class="nestedLabel">${escapeHtml(row.label)}</div>
      <div class="nestedValue">${escapeHtml(renderSimpleText(row.value)).replace(/\n/g, '<br/>')}</div>
    </div>
  `).join('')}</div>`;
};

const renderPrintableField = ({ label, value, type = 'text' }) => {
  let content = '<div class="empty">Not provided</div>';

  if (type === 'chips') {
    content = renderChipGroup(value);
  } else if (type === 'cards') {
    content = renderArrayCards(value, (item) => {
      if (!isPlainObject(item)) {
        return { title: renderSimpleText(item) };
      }

      const title = item.title || item.name || item.company || item.platform || item.organization || item.role || item.degree || 'Item';
      const subtitle = item.description || item.summary || item.location || item.branch || '';
      const lines = Object.entries(item)
        .filter(([key, val]) => !['title', 'name', 'company', 'platform', 'organization', 'role', 'degree', 'description', 'summary', 'location', 'branch'].includes(key) && val !== null && val !== undefined && val !== '')
        .flatMap(([key, val]) => {
          if (Array.isArray(val)) {
            return [`${key}: ${val.map((entry) => renderSimpleText(entry)).join(', ')}`];
          }
          if (isPlainObject(val)) {
            return [`${key}: ${Object.entries(val).map(([nestedKey, nestedVal]) => `${nestedKey} ${renderSimpleText(nestedVal)}`).join(' | ')}`];
          }
          return [`${key}: ${renderSimpleText(val)}`];
        });
      return { title, subtitle, lines };
    });
  } else if (type === 'nested') {
    content = renderNestedObjectGrid(value, [
      { key: 'line1', label: 'Line 1' },
      { key: 'line2', label: 'Line 2' },
      { key: 'landmark', label: 'Landmark' },
      { key: 'city', label: 'City' },
      { key: 'district', label: 'District' },
      { key: 'state', label: 'State' },
      { key: 'pincode', label: 'PIN Code' },
      { key: 'country', label: 'Country' },
      { key: 'phone', label: 'Phone' },
      { key: 'email', label: 'Email' },
      { key: 'relation', label: 'Relation' },
      { key: 'profileVisible', label: 'Profile Visible' },
      { key: 'showContact', label: 'Show Contact' },
      { key: 'board', label: 'Board' },
      { key: 'school', label: 'School' },
      { key: 'year', label: 'Year' },
      { key: 'percentage', label: 'Percentage' },
      { key: 'stream', label: 'Stream' },
      { key: 'college', label: 'College' },
      { key: 'branch', label: 'Branch' },
      { key: 'startYear', label: 'Start Year' },
      { key: 'expectedGraduation', label: 'Expected Graduation' },
      { key: 'currentCgpa', label: 'Current CGPA' },
      { key: 'activeBacklogs', label: 'Active Backlogs' },
      { key: 'clearedBacklogs', label: 'Cleared Backlogs' },
      { key: 'totalBacklogs', label: 'Total Backlogs' },
      { key: 'linkedin', label: 'LinkedIn' },
      { key: 'github', label: 'GitHub' },
      { key: 'portfolio', label: 'Portfolio' },
      { key: 'twitter', label: 'Twitter/X' },
      { key: 'leetcode', label: 'LeetCode' },
      { key: 'youtube', label: 'YouTube' },
      { key: 'id', label: 'ID' },
      { key: 'name', label: 'Name' },
      { key: 'email', label: 'Email' },
      { key: 'phone', label: 'Phone' },
      { key: 'department', label: 'Department' },
      { key: 'title', label: 'Title' },
    ]);
  } else if (type === 'object') {
    content = renderNestedObjectGrid(value);
  } else {
    content = `<div class="textValue">${escapeHtml(renderSimpleText(value)).replace(/\n/g, '<br/>')}</div>`;
  }

  return `
    <div class="fieldCard ${type === 'cards' ? 'fieldCardWide' : ''}">
      <div class="fieldLabel">${escapeHtml(label)}</div>
      <div class="fieldValue">${content}</div>
    </div>
  `;
};

const hasMeaningfulValue = (value) => {
  if (value === null || value === undefined) return false;
  if (typeof value === 'string') return value.trim() !== '';
  if (typeof value === 'number') return true;
  if (typeof value === 'boolean') return true;
  if (Array.isArray(value)) return value.some(hasMeaningfulValue);
  if (isPlainObject(value)) return Object.values(value).some(hasMeaningfulValue);
  return Boolean(value);
};

const branchDisplay = (profile = {}, record = {}) => {
  const name = profile.branchName || record.branchName;
  const code = profile.programCode || record.programCode || profile.branch || record.branch;
  if (name && code) return `${name} (${code})`;
  return name || code || '';
};

const buildLoginSummaryRows = (selectedRecord = {}) => ([
  { label: 'Full name', value: selectedRecord.name },
  { label: 'Email', value: selectedRecord.email },
  { label: 'Roll number', value: selectedRecord.rollNumber },
  { label: 'Branch / program', value: branchDisplay(selectedRecord, selectedRecord) },
  { label: 'College', value: selectedRecord.collegeName || 'VVIT' },
  { label: 'Joining year', value: selectedRecord.admissionYear },
  { label: 'Expected pass-out', value: selectedRecord.passoutYear },
  { label: 'Phone', value: selectedRecord.phone },
  { label: 'Counselor email', value: selectedRecord.counselorEmail },
  { label: 'Onboarding status', value: selectedRecord.onboardingStatus || selectedRecord.latestApplicationStatus },
].filter((row) => hasMeaningfulValue(row.value)));

const buildVerificationSummarySections = (selectedRecord, selectedProfile, selectedParent, selectedCounselor) => {
  const education = selectedProfile.education || {};
  return [
    {
      title: 'Identity (from VVIT email / Microsoft)',
      rows: [
        { label: 'Full name', value: selectedRecord.name },
        { label: 'Email', value: selectedRecord.email },
        { label: 'Roll number', value: selectedProfile.rollNumber || selectedRecord.rollNumber },
        { label: 'Branch / program', value: branchDisplay(selectedProfile, selectedRecord) },
        { label: 'College', value: selectedProfile.collegeName || 'VVIT' },
        { label: 'Joining year', value: selectedProfile.admissionYear },
        { label: 'Expected pass-out', value: selectedProfile.passoutYear },
      ].filter((row) => hasMeaningfulValue(row.value)),
    },
    {
      title: 'Contact & academics (student-filled)',
      rows: [
        { label: 'Phone', value: selectedProfile.phone },
        { label: 'Section', value: selectedProfile.section },
        { label: 'Year of study', value: selectedProfile.year || selectedProfile.currentYear },
        { label: 'CGPA', value: selectedProfile.cgpa ?? selectedProfile.currentCgpa },
        { label: 'Active backlogs', value: selectedProfile.backlogs ?? selectedProfile.activeBacklogs },
      ].filter((row) => hasMeaningfulValue(row.value)),
    },
    {
      title: 'Parent / guardian',
      rows: [
        { label: 'Name', value: selectedParent.name },
        { label: 'Email', value: selectedParent.email },
        { label: 'Phone', value: selectedParent.phone },
        { label: 'Relation', value: selectedParent.relation },
      ].filter((row) => hasMeaningfulValue(row.value)),
    },
    {
      title: 'Address',
      rows: [
        { label: 'Line 1', value: selectedProfile.address?.line1 },
        { label: 'Line 2', value: selectedProfile.address?.line2 },
        { label: 'City', value: selectedProfile.address?.city },
        { label: 'District', value: selectedProfile.address?.district },
        { label: 'State', value: selectedProfile.address?.state },
        { label: 'PIN', value: selectedProfile.address?.pincode },
        { label: 'Country', value: selectedProfile.address?.country },
      ].filter((row) => hasMeaningfulValue(row.value)),
    },
    {
      title: 'Education',
      rows: [
        { label: '10th', value: education.tenth, type: 'nested' },
        { label: '12th', value: education.twelfth, type: 'nested' },
        { label: 'Graduation', value: education.graduation, type: 'nested' },
      ].filter((row) => hasMeaningfulValue(row.value)),
    },
    {
      title: 'Documents & profile extras',
      rows: [
        { label: 'Resume', value: (selectedProfile.resume || selectedProfile.resumeUrl) ? 'Uploaded' : '' },
        { label: 'Profile photo', value: selectedProfile.profilePhoto ? 'Uploaded' : '' },
        { label: 'Skills', value: selectedProfile.skills, type: 'chips' },
        { label: 'Social links', value: selectedProfile.socialLinks, type: 'nested' },
        { label: 'Projects', value: selectedProfile.projects, type: 'cards' },
        { label: 'Experience', value: selectedProfile.experience, type: 'cards' },
      ].filter((row) => hasMeaningfulValue(row.value)),
    },
    {
      title: 'Counselor mapping',
      rows: [
        { label: 'Counselor name', value: selectedCounselor.name },
        { label: 'Counselor email', value: selectedProfile.counselorEmail || selectedCounselor.email },
        { label: 'Counselor phone', value: selectedCounselor.phone },
      ].filter((row) => hasMeaningfulValue(row.value)),
    },
    {
      title: 'Verification gaps',
      rows: [
        { label: 'Still missing', value: selectedRecord.missingFields, type: 'chips' },
      ].filter((row) => hasMeaningfulValue(row.value)),
    },
  ].filter((section) => section.rows.length > 0);
};

const normalizePrintDocument = (selectedRecord, selectedProfile, selectedParent, selectedCounselor) => {
  if (!selectedRecord) return '';

  const isLogin = selectedRecord.mode !== 'verification';
  const sections = isLogin
    ? [{ title: 'Login identity (collected so far)', rows: buildLoginSummaryRows(selectedRecord) }]
    : buildVerificationSummarySections(selectedRecord, selectedProfile, selectedParent, selectedCounselor);

  const lines = sections.map((section) => `
    <section class="section">
      <h2>${escapeHtml(section.title)}</h2>
      <div class="rows">
        ${section.rows.map((row) => renderPrintableField(row)).join('')}
      </div>
    </section>
  `);

  return `
    <!doctype html>
    <html>
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>${isLogin ? 'Login Approval' : 'Personal Data'} — ${escapeHtml(selectedRecord.name || 'Student')}</title>
        <style>
          @page { size: A4; margin: 14mm; }
          * { box-sizing: border-box; }
          body { margin: 0; font-family: "Segoe UI", Arial, sans-serif; color: #0f172a; background: #eef3f8; }
          .page { max-width: 210mm; margin: 0 auto; padding: 18px; }
          .header {
            background: #1b365d; color: #fff; padding: 20px 22px; border-radius: 14px;
            display: flex; justify-content: space-between; gap: 12px; align-items: center;
          }
          .header h1 { margin: 0; font-size: 22px; }
          .header p { margin: 6px 0 0; opacity: 0.9; font-size: 13px; }
          .badge { border: 1px solid rgba(255,255,255,0.35); padding: 6px 12px; border-radius: 999px; font-size: 12px; font-weight: 700; }
          .section {
            margin-top: 14px; background: #fff; border: 1px solid #d7e2ee; border-radius: 14px; padding: 14px 16px;
          }
          .section h2 { margin: 0 0 12px; font-size: 14px; color: #1b365d; }
          .rows { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
          .fieldCard { border: 1px solid #e8eef5; border-radius: 10px; padding: 10px 12px; background: #fbfcfe; }
          .fieldCardWide { grid-column: 1 / -1; }
          .fieldLabel { font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; color: #64748b; font-weight: 700; margin-bottom: 5px; }
          .fieldValue { font-size: 13px; line-height: 1.5; color: #0f172a; word-break: break-word; }
          .empty { color: #94a3b8; font-style: italic; }
          .chipGroup { display: flex; flex-wrap: wrap; gap: 6px; }
          .chip { padding: 4px 8px; border-radius: 999px; background: #eaf2ff; border: 1px solid #cfe0ff; font-size: 12px; font-weight: 700; color: #1b365d; }
          .nestedGrid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
          .nestedItem { border: 1px solid #edf2f7; border-radius: 8px; padding: 8px 10px; }
          .nestedLabel { font-size: 10px; text-transform: uppercase; color: #64748b; font-weight: 700; margin-bottom: 4px; }
          .nestedValue { font-size: 12px; }
          .arrayCards { display: grid; gap: 8px; }
          .arrayCard { border: 1px solid #dbe5f0; border-radius: 10px; padding: 10px 12px; }
          .arrayCardTitle { font-weight: 800; font-size: 13px; }
          .arrayCardSubtitle, .arrayCardLine { font-size: 12px; color: #475569; margin-top: 4px; }
          .footer { margin-top: 16px; font-size: 11px; color: #64748b; display: flex; justify-content: space-between; }
          @media (max-width: 800px) { .rows, .nestedGrid { grid-template-columns: 1fr; } }
          @media print { body { background: #fff; } .page { padding: 0; } }
        </style>
      </head>
      <body>
        <div class="page">
          <div class="header">
            <div>
              <h1>${isLogin ? 'Student Login Summary' : 'Personal Data Verification Summary'}</h1>
              <p>${isLogin
                ? 'Only identity collected at first login / counselor selection.'
                : 'Profile fields submitted for counselor personal-data review.'}</p>
            </div>
            <div class="badge">${isLogin ? 'Login review' : 'Verification review'}</div>
          </div>
          ${lines.join('')}
          <div class="footer">
            <span>HireHub counselor approvals</span>
            <span>${new Date().toLocaleString()}</span>
          </div>
        </div>
      </body>
    </html>
  `;
};

const openPrintPreview = (selectedRecord, selectedProfile, selectedParent, selectedCounselor) => {
  if (!selectedRecord) return;

  const previewWindow = window.open('', '_blank', 'width=1100,height=900');
  if (!previewWindow) return;

  previewWindow.document.open();
  previewWindow.document.write(normalizePrintDocument(selectedRecord, selectedProfile, selectedParent, selectedCounselor));
  previewWindow.document.close();
  previewWindow.focus();
};

const SectionTitle = ({ icon: Icon, title, subtitle }) => (
  <Stack direction="row" spacing={1.25} alignItems="flex-start" sx={{ mb: 1.25 }}>
    <Box sx={{ width: 36, height: 36, borderRadius: '50%', display: 'grid', placeItems: 'center', bgcolor: 'primary.main', color: '#fff', flexShrink: 0 }}>
      <Icon sx={{ fontSize: 20 }} />
    </Box>
    <Box>
      <Typography variant="subtitle1" sx={{ fontWeight: 900, lineHeight: 1.2 }}>
        {title}
      </Typography>
      {subtitle && (
        <Typography variant="caption" color="text.secondary">
          {subtitle}
        </Typography>
      )}
    </Box>
  </Stack>
);

const SummaryFieldCard = ({ label, value, type = 'text' }) => {
  if (!hasMeaningfulValue(value)) return null;

  let body = null;
  if (type === 'chips' && Array.isArray(value)) {
    body = (
      <Stack direction="row" spacing={0.75} useFlexGap flexWrap="wrap">
        {value.filter(Boolean).map((item) => (
          <Chip key={String(item)} size="small" label={prettyValue(item)} variant="outlined" />
        ))}
      </Stack>
    );
  } else if ((type === 'nested' || type === 'object') && isPlainObject(value)) {
    body = (
      <Grid container spacing={1}>
        {Object.entries(value)
          .filter(([key, v]) => hasMeaningfulValue(v) && !['imageUrl', 'profilePhoto', '_id'].includes(key))
          .map(([key, v]) => (
            <Grid size={{ xs: 12, sm: 6 }} key={key}>
              <Box sx={{ p: 1, borderRadius: 1.5, bgcolor: 'action.hover' }}>
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.4 }}>
                  {humanizeKey(key)}
                </Typography>
                <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                  {prettyValue(v)}
                </Typography>
              </Box>
            </Grid>
          ))}
      </Grid>
    );
  } else if (type === 'cards' && Array.isArray(value)) {
    body = (
      <Stack spacing={1}>
        {value.filter(Boolean).map((item, index) => (
          <Paper key={index} variant="outlined" sx={{ p: 1.25, borderRadius: 2 }}>
            <Typography variant="body2" sx={{ fontWeight: 700 }}>
              {prettyValue(item?.title || item?.name || item?.company || item)}
            </Typography>
            {(item?.description || item?.summary) && (
              <Typography variant="caption" color="text.secondary">
                {prettyValue(item.description || item.summary)}
              </Typography>
            )}
          </Paper>
        ))}
      </Stack>
    );
  } else {
    body = (
      <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', fontWeight: 600 }}>
        {prettyValue(value)}
      </Typography>
    );
  }

  return (
    <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2, height: '100%', bgcolor: 'background.paper' }}>
      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 800, textTransform: 'uppercase', letterSpacing: 0.5, display: 'block', mb: 0.75 }}>
        {label}
      </Typography>
      {body}
    </Paper>
  );
};

const ApprovalReviewPanel = ({ record, profile, parent, counselor }) => {
  const isLogin = record?.mode !== 'verification';
  const photo = isLogin ? record?.profilePicture : (profile?.profilePhoto || record?.profilePicture);
  const sections = isLogin
    ? [{ title: 'Identity collected at login', icon: BadgeOutlinedIcon, rows: buildLoginSummaryRows(record) }]
    : buildVerificationSummarySections(record, profile, parent, counselor).map((section, index) => ({
        ...section,
        icon: [BadgeOutlinedIcon, SchoolOutlinedIcon, ContactMailOutlinedIcon, FolderOutlinedIcon, SchoolOutlinedIcon, FolderOutlinedIcon, PersonIcon, VerifiedOutlinedIcon][index] || ArticleOutlinedIcon,
      }));

  return (
    <Stack spacing={2}>
      <Paper
        elevation={0}
        sx={{
          p: 2,
          borderRadius: 3,
          border: '1px solid',
          borderColor: 'divider',
          background: 'linear-gradient(135deg, rgba(27,54,93,0.08), rgba(44,95,141,0.04))',
        }}
      >
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
          <Box
            sx={{
              width: 72,
              height: 72,
              borderRadius: '50%',
              overflow: 'hidden',
              bgcolor: 'primary.main',
              color: '#fff',
              display: 'grid',
              placeItems: 'center',
              flexShrink: 0,
            }}
          >
            {photo ? (
              <Box component="img" src={photo} alt="" sx={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <PersonIcon sx={{ fontSize: 34 }} />
            )}
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="h6" sx={{ fontWeight: 900 }}>
              {record?.name || 'Student'}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ wordBreak: 'break-word' }}>
              {record?.email}
            </Typography>
            <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" sx={{ mt: 1 }}>
              <Chip size="small" label={isLogin ? 'Login approval' : 'Personal data verification'} color="warning" variant="outlined" />
              {branchDisplay(profile, record) ? <Chip size="small" label={branchDisplay(profile, record)} variant="outlined" /> : null}
              {(record?.rollNumber && record.rollNumber !== 'N/A') ? <Chip size="small" label={`Roll: ${record.rollNumber}`} variant="outlined" /> : null}
            </Stack>
          </Box>
        </Stack>
        <Alert severity="info" sx={{ mt: 2 }}>
          {isLogin
            ? 'At this stage the student has only completed Microsoft login + counselor selection. Review identity below — not the full placement profile.'
            : 'Review the profile fields the student submitted for personal-data verification. Empty optional sections are hidden.'}
        </Alert>
      </Paper>

      {sections.map((section) => (
        <Paper key={section.title} variant="outlined" sx={{ p: 2, borderRadius: 3 }}>
          <SectionTitle icon={section.icon || ArticleOutlinedIcon} title={section.title} />
          <Grid container spacing={1.25}>
            {section.rows.map((row) => (
              <Grid size={{ xs: 12, sm: row.type === 'cards' || row.type === 'nested' ? 12 : 6 }} key={`${section.title}-${row.label}`}>
                <SummaryFieldCard label={row.label} value={row.value} type={row.type || 'text'} />
              </Grid>
            ))}
          </Grid>
        </Paper>
      ))}
    </Stack>
  );
};

const DetailRow = ({ label, value }) => (
  <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, py: 0.6, borderBottom: '1px solid', borderColor: 'divider' }}>
    <Typography variant="body2" sx={{ fontWeight: 700, color: 'text.secondary', minWidth: 160 }}>
      {label}
    </Typography>
    <Typography variant="body2" sx={{ textAlign: 'right', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
      {prettyValue(value)}
    </Typography>
  </Box>
);

const getMissingPersonalDataFields = (student, parent) => {
  const missing = [];

  if (!student?.phone) missing.push('Phone');
  if (!student?.section) missing.push('Section');
  if (!(student?.branch || student?.programCode)) missing.push('Branch');
  if (student?.cgpa === null || student?.cgpa === undefined || student?.cgpa === '') missing.push('CGPA');
  if (!student?.resume && !student?.resumeUrl) missing.push('Resume');
  if (!student?.education || Object.keys(student.education || {}).length === 0) missing.push('Education');
  if (!student?.skills || (Array.isArray(student.skills) && student.skills.length === 0)) missing.push('Skills');
  if (!parent?.email && !parent?.phone) missing.push('Parent contact');

  return missing;
};

const ApprovalCard = ({ record, mode, onViewDetails }) => {
  const isLoginMode = mode === 'login';
  const approvalStatus = record.status || 'pending';
  const statusColor = approvalStatus === 'approved'
    ? 'success'
    : approvalStatus === 'rejected'
      ? 'error'
      : isLoginMode || record.missingFields.length > 0
        ? 'warning'
        : 'success';

  return (
    <Card elevation={0} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 3, overflow: 'hidden' }}>
      <CardContent>
        <Stack spacing={1.25}>
          <Stack direction="row" spacing={1.5} alignItems="center" justifyContent="space-between" flexWrap="wrap">
            <Stack direction="row" spacing={1.25} alignItems="center">
              <Box sx={{ width: 42, height: 42, borderRadius: '50%', display: 'grid', placeItems: 'center', bgcolor: 'primary.main', color: '#fff' }}>
                <PersonIcon sx={{ fontSize: 22 }} />
              </Box>
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 800 }}>
                  {record.name}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {record.rollNumber || 'N/A'} {record.branch ? `• ${record.branch}` : ''}
                </Typography>
              </Box>
            </Stack>

            <Chip
              size="small"
              color={statusColor}
              label={approvalStatus === 'pending'
                ? (isLoginMode ? 'Pending login approval' : `${record.missingFields.length} fields pending`)
                : approvalStatus.charAt(0).toUpperCase() + approvalStatus.slice(1)}
            />
          </Stack>

          {isLoginMode ? (
            <>
              <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
                {record.applicationChips.length > 0 ? (
                  record.applicationChips.map((item) => (
                    <Chip key={item} label={item} size="small" variant="outlined" />
                  ))
                ) : (
                  <Chip label="Awaiting first approval" size="small" variant="outlined" />
                )}
              </Stack>
            </>
          ) : (
            <>
              <Typography variant="body2" color="text.secondary">
                Missing personal data fields that need verification.
              </Typography>
              <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
                {record.missingFields.length > 0 ? (
                  record.missingFields.map((item) => (
                    <Chip key={item} label={item} size="small" color="warning" variant="outlined" />
                  ))
                ) : (
                  <Chip label="All required data present" size="small" color="success" variant="outlined" />
                )}
              </Stack>
            </>
          )}

          <Button
            variant="text"
            color="inherit"
            onClick={onViewDetails}
            sx={{ alignSelf: 'flex-start', px: 0, minWidth: 'unset', fontWeight: 700 }}
          >
            View full summary
          </Button>
        </Stack>
      </CardContent>
    </Card>
  );
};

const Approvals = () => {
  const theme = useTheme();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState(0);
  const [activeStatus, setActiveStatus] = useState('pending');
  const [records, setRecords] = useState([]);
  const [actionLoading, setActionLoading] = useState(false);
  const [summaryDialogOpen, setSummaryDialogOpen] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [branchFilter, setBranchFilter] = useState('all');

  const fetchRecords = useCallback(async () => {
    const responses = await Promise.all([
      ...APPROVAL_STATUSES.map((status) => counselorApprovalsService.listLoginApprovals(status)),
      ...APPROVAL_STATUSES.map((status) => counselorApprovalsService.listPersonalDataApprovals(status)),
    ]);
    const loginByStatus = Object.fromEntries(APPROVAL_STATUSES.map((status, index) => [
      status,
      Array.isArray(responses[index]) ? responses[index] : [],
    ]));
    const personalByStatus = Object.fromEntries(APPROVAL_STATUSES.map((status, index) => [
      status,
      Array.isArray(responses[index + APPROVAL_STATUSES.length])
        ? responses[index + APPROVAL_STATUSES.length]
        : [],
    ]));

    const loginRecords = APPROVAL_STATUSES.flatMap((approvalStatus) =>
      loginByStatus[approvalStatus].map((student) => {
        const branchLabel = branchDisplay(student, student);
        return {
          id: student.id || student.email,
          mode: 'login',
          status: student.status || approvalStatus,
          name: student.name || `${student.firstName || ''} ${student.lastName || ''}`.trim() || student.email || 'Student',
          email: student.email,
          firstName: student.firstName,
          lastName: student.lastName,
          rollNumber: student.rollNumber || 'N/A',
          branch: student.programCode || student.branchName || '',
          branchName: student.branchName,
          admissionYear: student.admissionYear,
          passoutYear: student.passoutYear,
          programCode: student.programCode,
          collegeName: student.collegeName,
          phone: student.phone,
          counselorId: student.counselorId,
          counselorEmail: student.counselorEmail,
          profilePicture: student.profilePicture,
          onboardingStatus: student.onboardingStatus,
          pendingApplicationCount: 1,
          latestApplicationStatus: student.onboardingStatus || 'pending_login_approval',
          applicationChips: [
            student.rollNumber ? `Roll: ${student.rollNumber}` : null,
            branchLabel ? `Branch: ${branchLabel}` : null,
            student.admissionYear ? `Joined: ${student.admissionYear}` : null,
            student.counselorEmail ? `Counselor: ${student.counselorEmail}` : null,
          ].filter(Boolean),
          missingFields: [],
          decisionAt: student.decisionAt,
          decisionBy: student.decisionBy,
          rejectionReason: student.rejectionReason,
        };
      })
    );

    const verificationRecords = APPROVAL_STATUSES.flatMap((approvalStatus) =>
      personalByStatus[approvalStatus].map((student) => {
        const profile = normalizeStudentProfile(student.profile || {});
        const parentDetails = profile.parentDetails || {};
        const missingFields = getMissingPersonalDataFields(profile, parentDetails);

        return {
          id: student.id || student.email,
          mode: 'verification',
          status: student.status || approvalStatus,
          name: student.name || profile.firstName || student.email || 'Student',
          email: student.email,
          profile,
          rollNumber: profile.rollNumber || profile.rollno || 'N/A',
          branch: profile.programCode || profile.branch || '',
          programCode: profile.programCode,
          branchName: profile.branchName,
          pendingApplicationCount: 0,
          latestApplicationStatus: student.onboardingStatus || 'pending_profile_verification',
          applicationChips: [],
          missingFields,
          decisionAt: student.decisionAt,
          decisionBy: student.decisionBy,
          rejectionReason: student.rejectionReason,
        };
      })
    );

    return [...loginRecords, ...verificationRecords];
  }, []);

  const loadRecords = useCallback(async (showLoading = true) => {
    try {
      const nextRecords = await fetchRecords();
      setError(null);
      setRecords(nextRecords);
    } catch (err) {
      setError(err?.message || 'Failed to load approvals');
    } finally {
      if (showLoading) setLoading(false);
    }
  }, [fetchRecords]);

  useEffect(() => {
    let cancelled = false;
    const loadInitialRecords = async () => {
      try {
        const nextRecords = await fetchRecords();
        if (!cancelled) {
          setError(null);
          setRecords(nextRecords);
        }
      } catch (err) {
        if (!cancelled) setError(err?.message || 'Failed to load approvals');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    loadInitialRecords();
    return () => {
      cancelled = true;
    };
  }, [fetchRecords]);

  const totalStudentApprovals = records.length;
  const pendingApprovals = records.filter((item) => item.status === 'pending').length;
  const approvedApprovals = records.filter((item) => item.status === 'approved').length;
  const rejectedApprovals = records.filter((item) => item.status === 'rejected').length;

  const loginApprovalItems = useMemo(
    () => records.filter((item) => item.mode === 'login' && item.status === activeStatus),
    [records, activeStatus]
  );

  const personalVerificationItems = useMemo(
    () => records.filter((item) => item.mode === 'verification' && item.status === activeStatus),
    [records, activeStatus]
  );

  const categoryStatusCounts = useMemo(() => {
    const mode = activeTab === 0 ? 'login' : 'verification';
    return Object.fromEntries(APPROVAL_STATUSES.map((approvalStatus) => [
      approvalStatus,
      records.filter((item) => item.mode === mode && item.status === approvalStatus).length,
    ]));
  }, [activeTab, records]);
  const loginCategoryCount = records.filter(
    (item) => item.mode === 'login' && item.status === activeStatus
  ).length;
  const personalCategoryCount = records.filter(
    (item) => item.mode === 'verification' && item.status === activeStatus
  ).length;

  const branchOptions = useMemo(() => {
    const set = new Set(
      records
        .map((item) => String(item.programCode || item.branch || '').trim())
        .filter(Boolean)
    );
    return ['all', ...Array.from(set).sort()];
  }, [records]);

  const filteredActiveRecords = useMemo(() => {
    const base = activeTab === 0 ? loginApprovalItems : personalVerificationItems;
    const q = searchQuery.trim().toLowerCase();
    return base.filter((item) => {
      const branch = String(item.programCode || item.branch || '').trim();
      if (branchFilter !== 'all' && branch !== branchFilter) return false;
      if (!q) return true;
      const hay = `${item.name || ''} ${item.email || ''} ${item.rollNumber || ''} ${branch}`.toLowerCase();
      return hay.includes(q);
    });
  }, [activeTab, loginApprovalItems, personalVerificationItems, searchQuery, branchFilter]);

  const activeRecords = filteredActiveRecords;

  const openSummaryDialog = (record) => {
    setSelectedRecord(record);
    setRejectionReason('');
    setSummaryDialogOpen(true);
  };

  const closeSummaryDialog = () => {
    setSummaryDialogOpen(false);
    setSelectedRecord(null);
    setRejectionReason('');
  };

  const selectedProfile = selectedRecord?.profile || {};
  const selectedParent = selectedProfile?.parentDetails || {};
  const selectedCounselor = selectedProfile?.counselorDetails || {};
  const selectedMissingFields = selectedRecord?.missingFields || [];

  return (
    <Box sx={{ ...pageBackgroundStyle(theme), ...pageShellSx, py: { xs: 2, md: 3 } }}>
        <Box sx={{ ...heroSectionStyle(theme) }}>
          <Stack direction="row" spacing={2} alignItems="center" flexWrap="wrap">
            <Box sx={{ width: 72, height: 72, borderRadius: '50%', display: 'grid', placeItems: 'center', bgcolor: 'rgba(255,255,255,0.16)' }}>
              <AssignmentTurnedInIcon sx={{ fontSize: 38, color: '#fff' }} />
            </Box>
            <Box sx={{ flex: 1 }}>
              <Typography variant="h4" sx={{ color: '#fff', fontWeight: 800 }}>My Approvals</Typography>
              <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.9)' }}>
                Review student login approvals and personal data verification from one place.
              </Typography>
              <Stack direction="row" spacing={1} sx={{ mt: 1, flexWrap: 'wrap' }}>
                <Chip label={`Review Records: ${totalStudentApprovals}`} sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} size="small" />
                <Chip label={`Pending: ${pendingApprovals}`} sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} size="small" />
                <Chip label={`Approved: ${approvedApprovals}`} sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} size="small" />
                <Chip label={`Rejected: ${rejectedApprovals}`} sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff' }} size="small" />
              </Stack>
            </Box>
          </Stack>
        </Box>

        <Box sx={{ mb: 2 }}>
          <Tabs
            value={activeTab}
            onChange={(_, value) => setActiveTab(value)}
            variant="scrollable"
            scrollButtons="auto"
            sx={{
              '& .MuiTab-root': { fontWeight: 700, textTransform: 'none' },
              '& .MuiTabs-indicator': { height: 3, borderRadius: 999 },
            }}
          >
            <Tab label={`Student Login Approvals (${loginCategoryCount})`} />
            <Tab label={`Personal Data Verification (${personalCategoryCount})`} />
          </Tabs>
        </Box>

        <Paper sx={{ mb: 2, borderRadius: 2 }}>
          <Tabs
            value={APPROVAL_STATUSES.indexOf(activeStatus)}
            onChange={(_, value) => setActiveStatus(APPROVAL_STATUSES[value])}
            variant="fullWidth"
            aria-label="Approval status"
          >
            {APPROVAL_STATUSES.map((approvalStatus) => (
              <Tab
                key={approvalStatus}
                label={`${approvalStatus.charAt(0).toUpperCase()}${approvalStatus.slice(1)} (${categoryStatusCounts[approvalStatus] || 0})`}
                sx={{ textTransform: 'none', fontWeight: 700 }}
              />
            ))}
          </Tabs>
        </Paper>

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mb: 2 }}>
          <TextField
            size="small"
            label="Search name, email, roll"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            sx={{ minWidth: { sm: 280 }, flex: 1 }}
          />
          <TextField
            select
            size="small"
            label="Branch / program"
            value={branchFilter}
            onChange={(e) => setBranchFilter(e.target.value)}
            sx={{ minWidth: { sm: 180 } }}
          >
            {branchOptions.map((option) => (
              <MenuItem key={option} value={option}>
                {option === 'all' ? 'All branches' : option}
              </MenuItem>
            ))}
          </TextField>
          <Chip
            size="small"
            label={`Showing ${activeRecords.length}`}
            sx={{ alignSelf: { xs: 'flex-start', sm: 'center' } }}
          />
        </Stack>

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
            <CircularProgress />
          </Box>
        ) : error ? (
          <Alert severity="error">{error}</Alert>
        ) : activeRecords.length === 0 ? (
          <Alert severity="info">
            {activeTab === 0
              ? (searchQuery || branchFilter !== 'all'
                ? `No ${activeStatus} login approvals match your filters.`
                : `No ${activeStatus} student login approvals.`)
              : (searchQuery || branchFilter !== 'all'
                ? `No ${activeStatus} personal data items match your filters.`
                : `No ${activeStatus} personal data verification items.`)}
          </Alert>
        ) : (
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', lg: 'repeat(2, minmax(0, 1fr))' } }}>
            {activeRecords.map((record) => (
              <div key={record.id}>
                <ApprovalCard
                  record={record}
                  mode={activeTab === 0 ? 'login' : 'verification'}
                  onViewDetails={() => openSummaryDialog(record)}
                />
                <Box sx={{ display: 'flex', gap: 1, mt: 1, mb: 2 }}>
                  {activeStatus === 'pending' ? (
                    <>
                      <Button variant="contained" color="success" onClick={() => openSummaryDialog(record)}>Review & Approve</Button>
                      <Button variant="outlined" color="error" onClick={() => openSummaryDialog(record)}>Review & Reject</Button>
                    </>
                  ) : (
                    <Button variant="outlined" onClick={() => openSummaryDialog(record)}>View decision</Button>
                  )}
                </Box>
              </div>
            ))}
          </Box>
        )}

      {summaryDialogOpen && selectedRecord && (
        <Box
          sx={{
            position: 'fixed',
            inset: 0,
            zIndex: theme.zIndex.modal,
            bgcolor: 'rgba(15, 23, 42, 0.72)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'stretch',
            p: { xs: 1, md: 2 },
          }}
        >
          <Paper
            elevation={0}
            sx={{
              width: '100%',
              maxWidth: 1180,
              height: '100%',
              display: 'grid',
              gridTemplateRows: 'auto 1fr auto',
              overflow: 'hidden',
              borderRadius: { xs: 2, md: 3 },
              bgcolor: 'background.default',
            }}
          >
            <Box
              sx={{
                px: { xs: 2, md: 2.5 },
                py: 1.75,
                borderBottom: '1px solid',
                borderColor: 'divider',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 2,
                flexWrap: 'wrap',
                bgcolor: 'background.paper',
              }}
            >
              <Box>
                <Typography variant="h5" sx={{ fontWeight: 900, lineHeight: 1.15 }}>
                  {selectedRecord.mode === 'verification' ? 'Personal data review' : 'Login approval review'}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.35 }}>
                  {selectedRecord.mode === 'verification'
                    ? 'Confirm submitted profile fields before verifying.'
                    : 'Confirm VVIT identity before approving first login.'}
                </Typography>
              </Box>
              <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" alignItems="center">
                <Chip
                  size="small"
                  label={selectedRecord.status === 'pending'
                    ? selectedRecord.latestApplicationStatus || 'pending'
                    : `${selectedRecord.status} • ${formatDateTime(selectedRecord.decisionAt)}`}
                  color={selectedRecord.status === 'approved' ? 'success' : selectedRecord.status === 'rejected' ? 'error' : 'warning'}
                  variant="outlined"
                />
                {selectedRecord.mode === 'verification' && (
                  <Chip
                    size="small"
                    label={`${selectedMissingFields.length} checklist gaps`}
                    color={selectedMissingFields.length ? 'warning' : 'success'}
                    variant="outlined"
                  />
                )}
                <Button
                  size="small"
                  startIcon={<PrintOutlinedIcon />}
                  onClick={() => openPrintPreview(selectedRecord, selectedProfile, selectedParent, selectedCounselor)}
                >
                  Print
                </Button>
              </Stack>
            </Box>

            <Box sx={{ overflowY: 'auto', p: { xs: 1.5, md: 2.5 }, bgcolor: 'action.hover' }}>
              <Box sx={{ maxWidth: 980, mx: 'auto' }}>
                {selectedRecord.status !== 'pending' && (
                  <Alert severity={selectedRecord.status === 'approved' ? 'success' : 'error'} sx={{ mb: 2 }}>
                    <Typography variant="body2">
                      Decision by {selectedRecord.decisionBy || 'counselor'}
                    </Typography>
                    {selectedRecord.rejectionReason && (
                      <Typography variant="body2" sx={{ mt: 0.5 }}>
                        Reason: {selectedRecord.rejectionReason}
                      </Typography>
                    )}
                  </Alert>
                )}
                <ApprovalReviewPanel
                  record={selectedRecord}
                  profile={selectedProfile}
                  parent={selectedParent}
                  counselor={selectedCounselor}
                />
              </Box>
            </Box>

            <Box
              sx={{
                p: { xs: 1.5, md: 2 },
                borderTop: '1px solid',
                borderColor: 'divider',
                bgcolor: 'background.paper',
                display: 'grid',
                gap: 1.5,
              }}
            >
              {selectedRecord.status === 'pending' && (
                <TextField
                  label="Rejection reason (required only to reject)"
                  placeholder="Explain clearly so the student can fix and resubmit"
                  fullWidth
                  multiline
                  minRows={2}
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                />
              )}
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25} justifyContent="flex-end">
                <Button onClick={closeSummaryDialog} disabled={actionLoading} variant="outlined">
                  Close
                </Button>
                {selectedRecord.status === 'pending' && (
                  <>
                    <Button
                      variant="outlined"
                      color="error"
                      disabled={!selectedRecord || actionLoading}
                      onClick={async () => {
                        if (!selectedRecord) return;
                        if (!rejectionReason?.trim()) {
                          alert('Please enter a rejection reason before rejecting.');
                          return;
                        }
                        setActionLoading(true);
                        try {
                          const payload = {
                            studentEmail: selectedRecord.email || selectedRecord.id,
                            action: 'reject',
                            rejectionReason,
                          };
                          if (selectedRecord.mode === 'login') {
                            await counselorApprovalsService.handleLoginApproval(payload);
                          } else {
                            await counselorApprovalsService.handlePersonalDataApproval(payload);
                          }
                          await loadRecords(false);
                        } catch (err) {
                          console.error(err);
                          alert(err.message || 'Action failed');
                        } finally {
                          setActionLoading(false);
                          closeSummaryDialog();
                        }
                      }}
                    >
                      Reject
                    </Button>
                    <Button
                      variant="contained"
                      color="success"
                      disabled={!selectedRecord || actionLoading}
                      onClick={async () => {
                        if (!selectedRecord) return;
                        setActionLoading(true);
                        try {
                          const payload = {
                            studentEmail: selectedRecord.email || selectedRecord.id,
                            action: 'approve',
                          };
                          if (selectedRecord.mode === 'login') {
                            await counselorApprovalsService.handleLoginApproval(payload);
                          } else {
                            await counselorApprovalsService.handlePersonalDataApproval(payload);
                          }
                          await loadRecords(false);
                        } catch (err) {
                          console.error(err);
                          alert(err.message || 'Action failed');
                        } finally {
                          setActionLoading(false);
                          closeSummaryDialog();
                        }
                      }}
                    >
                      Approve
                    </Button>
                  </>
                )}
              </Stack>
            </Box>
          </Paper>
        </Box>
      )}

    </Box>
  );
};

export default Approvals;
