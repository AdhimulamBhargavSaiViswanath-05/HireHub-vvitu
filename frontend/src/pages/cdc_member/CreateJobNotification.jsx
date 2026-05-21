import { useState, useEffect } from 'react';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import dayjs from 'dayjs';
import {  Container,
  Box,
  Paper,
  Typography,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  TextField,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  Stack,
  FormGroup,
  FormControlLabel,
  Checkbox,
  Grid,
  IconButton,
  Divider,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Stepper,
  Step,
  StepLabel,
  StepContent,
  CircularProgress,
  Alert,
  AlertTitle,
  useTheme
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import WarningIcon from '@mui/icons-material/Warning';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import DeleteIcon from '@mui/icons-material/Delete';
import VisibilityIcon from '@mui/icons-material/Visibility';
import SaveIcon from '@mui/icons-material/Save';
import SendIcon from '@mui/icons-material/Send';
import EditIcon from '@mui/icons-material/Edit';
import ThumbUpIcon from '@mui/icons-material/ThumbUp';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { 
  getNotificationById, 
  createNotification, 
  updateNotification 
} from '../../services/jobNotificationService';
import { pageBackgroundStyle, heroSectionStyle, elevatedSurfaceStyle } from '../../theme/designSystem';

const CreateJobNotification = () => {
  const theme = useTheme();
  const navigate = useNavigate();
  const { id } = useParams();
  
  const isEditMode = !!id;
  const [existingNotification, setExistingNotification] = useState(null);
  const [isLoadingNotification, setIsLoadingNotification] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Real-time timestamp
  const [currentTime, setCurrentTime] = useState(new Date());

  // Update time every second
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(interval);
  }, []);
  
  // Current date with timestamp to milliseconds
  const getCurrentDateTime = () => {
    const now = new Date();
    return now.toISOString();
  };

  const normalizeSalaryRange = (salaryRange) => {
    const fallback = { minSalary: '', maxSalary: '', currency: 'INR' };

    if (!salaryRange) {
      return fallback;
    }

    if (typeof salaryRange === 'object') {
      const minSalary = String(salaryRange.minSalary ?? salaryRange.min ?? '').trim();
      const maxSalary = String(salaryRange.maxSalary ?? salaryRange.max ?? '').trim();
      const currency = salaryRange.currency || 'INR';

      if (minSalary && maxSalary) {
        return { minSalary, maxSalary, currency };
      }

      if (minSalary && !maxSalary) {
        return { minSalary, maxSalary: minSalary, currency };
      }

      if (!minSalary && maxSalary) {
        return { minSalary: maxSalary, maxSalary, currency };
      }

      return fallback;
    }

    if (typeof salaryRange === 'string') {
      const cleaned = salaryRange
        .replace(/₹|\$|€|INR|USD|EUR|LPA|lpa|per annum/gi, '')
        .trim();

      const rangeMatch = cleaned.match(/([\d.]+)\s*-\s*([\d.]+)/);
      if (rangeMatch) {
        return { minSalary: rangeMatch[1], maxSalary: rangeMatch[2], currency: 'INR' };
      }

      const singleMatch = cleaned.match(/([\d.]+)/);
      if (singleMatch) {
        return { minSalary: singleMatch[1], maxSalary: singleMatch[1], currency: 'INR' };
      }
    }

    return fallback;
  };

  const getInitialFormData = () => {
    if (existingNotification) {
      // Handle both old string format and new structured format
      let eligibility = {
        branches: [],
        minCgpa: null,
        maxBacklogs: null
      };
      
      if (existingNotification.eligibilityCriteria) {
        if (typeof existingNotification.eligibilityCriteria === 'object') {
          eligibility = { ...eligibility, ...existingNotification.eligibilityCriteria };
        }
      }
      
      return {
        dateCreated: existingNotification.createdAt || getCurrentDateTime(),
        cdcMember: existingNotification.cdcMember || '',
        company: existingNotification.company || '',
        jobRole: existingNotification.jobRole || '',
        jobDescription: existingNotification.jobDescription || '',
        jobType: existingNotification.jobType || '',
        requiredSkills: existingNotification.requiredSkills || [],
        benefits: existingNotification.benefits || [],
        eligibilityCriteria: eligibility,
        requiredDocuments: existingNotification.requiredDocuments 
          ? (typeof existingNotification.requiredDocuments === 'string' 
              ? existingNotification.requiredDocuments.split(',').map(d => d.trim()).filter(d => d) 
              : existingNotification.requiredDocuments)
          : [],
        selectionProcess: existingNotification.selectionProcess || '',
        salaryRange: normalizeSalaryRange(existingNotification.salaryRange),
        applicationDeadline: existingNotification.applicationDeadline 
          ? existingNotification.applicationDeadline.split('T')[0]
          : '',
        location: Array.isArray(existingNotification.location) 
          ? existingNotification.location 
          : (existingNotification.location ? [existingNotification.location] : []),
        status: existingNotification.status || 'Active',
        contactName: existingNotification.contactName || '',
        contactDesignation: existingNotification.contactDesignation || '',
        contactEmail: existingNotification.contactEmail || '',
        contactPhone: existingNotification.contactPhone || '',
        contactOfficeHours: existingNotification.contactOfficeHours || '9:00 AM - 5:00 PM'
      };
    }
    return {
      dateCreated: getCurrentDateTime(),
      cdcMember: '',
      company: '',
      jobRole: '',
      jobDescription: '',
      jobType: '',
      requiredSkills: [],
      benefits: [],
      eligibilityCriteria: {
        branches: [],
        minCgpa: null,
        maxBacklogs: null
      },
      requiredDocuments: [],
      selectionProcess: '',
      salaryRange: { minSalary: '', maxSalary: '', currency: 'INR' },
      applicationDeadline: '',
      location: [],
      status: 'Active',
      contactName: '',
      contactDesignation: '',
      contactEmail: '',
      contactPhone: '',
      contactOfficeHours: '9:00 AM - 5:00 PM'
    };
  };

  const [formData, setFormData] = useState(getInitialFormData());

  const getInitialSectionStatus = () => {
    if (existingNotification) {
      const isEligibilityFilled = existingNotification.eligibilityCriteria && 
        (typeof existingNotification.eligibilityCriteria === 'object' 
          ? (existingNotification.eligibilityCriteria.branches?.length > 0 || 
             existingNotification.eligibilityCriteria.minCgpa || 
             existingNotification.eligibilityCriteria.maxBacklogs !== null)
          : true); // Legacy string format
      
      return {
        company: existingNotification.company ? 'completed' : 'incomplete',
        jobRole: existingNotification.jobRole ? 'completed' : 'incomplete',
        jobDescription: existingNotification.jobDescription ? 'completed' : 'incomplete',
        jobType: existingNotification.jobType ? 'completed' : 'incomplete',
        requiredSkills: existingNotification.requiredSkills?.length > 0 ? 'completed' : 'incomplete',
        benefits: existingNotification.benefits?.length > 0 ? 'completed' : 'incomplete',
        eligibilityCriteria: isEligibilityFilled ? 'completed' : 'incomplete',
        requiredDocuments: (existingNotification.requiredDocuments && 
          ((typeof existingNotification.requiredDocuments === 'string' && existingNotification.requiredDocuments.trim()) ||
           (Array.isArray(existingNotification.requiredDocuments) && existingNotification.requiredDocuments.length > 0)))
          ? 'completed' : 'incomplete',
        selectionProcess: existingNotification.selectionProcess ? 'completed' : 'incomplete',
        salaryRange: existingNotification.salaryRange ? 'completed' : 'incomplete',
        applicationDeadline: existingNotification.applicationDeadline ? 'completed' : 'incomplete',
        location: existingNotification.location ? 'completed' : 'incomplete',
        contactCard: (existingNotification.contactName && existingNotification.contactEmail) ? 'completed' : 'incomplete'
      };
    }
    return {
      company: 'incomplete',
      jobRole: 'incomplete',
      jobDescription: 'incomplete',
      jobType: 'incomplete',  // User must actively select job type
      requiredSkills: 'incomplete',
      benefits: 'incomplete',
      eligibilityCriteria: 'incomplete',
      requiredDocuments: 'incomplete',
      selectionProcess: 'incomplete',
      salaryRange: 'incomplete',
      applicationDeadline: 'incomplete',
      location: 'incomplete',
      contactCard: 'incomplete'
    };
  };

  const [sectionStatus, setSectionStatus] = useState(getInitialSectionStatus());

  const [expanded, setExpanded] = useState('company');
  const [customSkill, setCustomSkill] = useState('');
  const [customBenefit, setCustomBenefit] = useState('');
  const [customDocument, setCustomDocument] = useState('');
  const [customLocation, setCustomLocation] = useState('');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [loadDraftDialogOpen, setLoadDraftDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  // Selection rounds state
  const [selectionRounds, setSelectionRounds] = useState([
    { id: 1, name: '', editable: false }
  ]);
  const [editingRoundId, setEditingRoundId] = useState(null);
  const [editingRoundName, setEditingRoundName] = useState('');

  const DRAFT_KEY = 'cdc_job_notification_draft';

  // Predefined skill options
  const predefinedSkills = [
    'JavaScript', 'Python', 'Java', 'React', 'Node.js', 
    'Angular', 'SQL', 'MongoDB', 'AWS', 'Docker',
    'Communication', 'Leadership', 'Problem Solving'
  ];

  // Predefined benefits
  const predefinedBenefits = [
    'Health Insurance', 'Work from Home', 'Flexible Hours',
    'Professional Development', 'Gym Membership', 'Free Meals',
    'Performance Bonus', 'Stock Options'
  ];

  // Predefined documents
  const predefinedDocuments = [
    'Resume', 'Cover Letter', 'Transcripts', 'ID Proof',
    'Passport Photo', 'Experience Certificate', 'Portfolio'
  ];

  // Predefined locations
  const predefinedLocations = [
    'Bangalore', 'Hyderabad', 'Mumbai', 'Delhi',
    'Pune', 'Kolkata', 'Chennai', 'Ahmedabad',
    'Remote', 'On-site', 'Hybrid'
  ];

  const handleAccordionChange = (panel) => (event, isExpanded) => {
    setExpanded(isExpanded ? panel : false);
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    
    // Auto-update status - Fixed to reset when cleared
    if (value && value.toString().trim() !== '') {
      setSectionStatus(prev => ({ ...prev, [field]: 'completed' }));
    } else {
      // Reset to incomplete if field is cleared
      setSectionStatus(prev => ({ ...prev, [field]: 'incomplete' }));
    }

    // Specific handling for jobType to ensure it updates even if already has a default
    if (field === 'jobType' && value && value.toString().trim() !== '') {
      setSectionStatus(prev => ({ ...prev, jobType: 'completed' }));
    }

    // Special handling for contact card fields
    if (['contactName', 'contactEmail', 'contactDesignation', 'contactPhone', 'contactOfficeHours'].includes(field)) {
      const updatedFormData = { ...formData, [field]: value };
      const isContactCardComplete = updatedFormData.contactName && updatedFormData.contactEmail;
      setSectionStatus(prev => ({ 
        ...prev, 
        contactCard: isContactCardComplete ? 'completed' : 'incomplete' 
      }));
    }
  };

  const handleSkillToggle = (skill) => {
    const currentSkills = formData.requiredSkills;
    const newSkills = currentSkills.includes(skill)
      ? currentSkills.filter(s => s !== skill)
      : [...currentSkills, skill];
    
    setFormData(prev => ({ ...prev, requiredSkills: newSkills }));
    setSectionStatus(prev => ({ 
      ...prev, 
      requiredSkills: newSkills.length > 0 ? 'completed' : 'incomplete' 
    }));
  };

  const handleAddCustomSkill = () => {
    if (customSkill.trim()) {
      const newSkills = [...formData.requiredSkills, customSkill.trim()];
      setFormData(prev => ({ ...prev, requiredSkills: newSkills }));
      setSectionStatus(prev => ({ ...prev, requiredSkills: 'completed' }));
      setCustomSkill('');
    }
  };

  const handleBenefitToggle = (benefit) => {
    const currentBenefits = formData.benefits;
    const newBenefits = currentBenefits.includes(benefit)
      ? currentBenefits.filter(b => b !== benefit)
      : [...currentBenefits, benefit];
    
    setFormData(prev => ({ ...prev, benefits: newBenefits }));
    setSectionStatus(prev => ({ 
      ...prev, 
      benefits: newBenefits.length > 0 ? 'completed' : 'incomplete' 
    }));
  };

  const handleAddCustomBenefit = () => {
    if (customBenefit.trim()) {
      const newBenefits = [...formData.benefits, customBenefit.trim()];
      setFormData(prev => ({ ...prev, benefits: newBenefits }));
      setSectionStatus(prev => ({ ...prev, benefits: 'completed' }));
      setCustomBenefit('');
    }
  };

  const handleDocumentToggle = (document) => {
    const currentDocuments = formData.requiredDocuments;
    const newDocuments = currentDocuments.includes(document)
      ? currentDocuments.filter(d => d !== document)
      : [...currentDocuments, document];
    
    setFormData(prev => ({ ...prev, requiredDocuments: newDocuments }));
    setSectionStatus(prev => ({ 
      ...prev, 
      requiredDocuments: newDocuments.length > 0 ? 'completed' : 'incomplete' 
    }));
  };

  const handleAddCustomDocument = () => {
    if (customDocument.trim()) {
      const newDocuments = [...formData.requiredDocuments, customDocument.trim()];
      setFormData(prev => ({ ...prev, requiredDocuments: newDocuments }));
      setSectionStatus(prev => ({ ...prev, requiredDocuments: 'completed' }));
      setCustomDocument('');
    }
  };

  const handleLocationToggle = (loc) => {
    const currentLocations = formData.location;
    const newLocations = currentLocations.includes(loc)
      ? currentLocations.filter(l => l !== loc)
      : [...currentLocations, loc];
    
    setFormData(prev => ({ ...prev, location: newLocations }));
    setSectionStatus(prev => ({ 
      ...prev, 
      location: newLocations.length > 0 ? 'completed' : 'incomplete' 
    }));
  };

  const handleAddCustomLocation = () => {
    const locationValue = customLocation.trim();
    if (!locationValue) return;

    const exists = formData.location.some((loc) => loc.toLowerCase() === locationValue.toLowerCase());
    if (!exists) {
      const newLocations = [...formData.location, locationValue];
      setFormData(prev => ({ ...prev, location: newLocations }));
      setSectionStatus(prev => ({ ...prev, location: 'completed' }));
    }
    setCustomLocation('');
  };

  const handleMarkAsNA = (section) => {
    setSectionStatus(prev => ({ ...prev, [section]: 'not-applicable' }));
  };

  const handleClearNA = (section) => {
    setSectionStatus(prev => ({ ...prev, [section]: 'incomplete' }));
  };

  // Selection rounds handlers
  const handleAddRound = () => {
    const newRound = {
      id: Date.now(),
      name: `Round ${selectionRounds.length + 1}`,
      editable: false
    };
    setSelectionRounds([...selectionRounds, newRound]);
    setSectionStatus(prev => ({ ...prev, selectionProcess: 'completed' }));
  };

  const handleRemoveRound = (id) => {
    if (selectionRounds.length > 1) {
      setSelectionRounds(selectionRounds.filter(round => round.id !== id));
      setSectionStatus(prev => ({ 
        ...prev, 
        selectionProcess: selectionRounds.length - 1 > 0 ? 'completed' : 'incomplete' 
      }));
    }
  };

  const handleEditRound = (id, name) => {
    setEditingRoundId(id);
    setEditingRoundName(name);
  };

  const handleSaveRoundName = () => {
    if (editingRoundName.trim()) {
      setSelectionRounds(selectionRounds.map(round =>
        round.id === editingRoundId 
          ? { ...round, name: editingRoundName.trim() }
          : round
      ));
    }
    setEditingRoundId(null);
    setEditingRoundName('');
  };

  const handleCancelEditRound = () => {
    setEditingRoundId(null);
    setEditingRoundName('');
  };

  const getStatusLabel = (status) => {
    if (status === 'completed') {
      return (
        <Chip 
          label="Completed" 
          size="small" 
          color="success" 
          sx={{ fontWeight: 500, mr: 1 }}
        />
      );
    } else if (status === 'not-applicable') {
      return (
        <Chip 
          label="Not Applicable" 
          size="small" 
          color="warning" 
          sx={{ fontWeight: 500, mr: 1 }}
        />
      );
    }
    return null;
  };

  const getLeftIcon = (sectionName) => {
    const isExpanded = expanded === sectionName;
    return isExpanded ? <RemoveIcon sx={{ mr: 1 }} /> : <AddIcon sx={{ mr: 1 }} />;
  };

  const handlePreview = () => {
    setPreviewOpen(true);
  };

  const handleClosePreview = () => {
    setPreviewOpen(false);
  };

  const handleSaveDraft = () => {
    try {
      const draftData = {
        ...formData,
        sectionStatus,
        savedAt: new Date().toISOString()
      };
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draftData));
      toast.success('Job notification saved as draft!', {
        icon: '💾',
        duration: 3000
      });
    } catch (error) {
      toast.error('Failed to save draft');
      console.error('Draft save error:', error);
    }
  };

  // Load existing notification in edit mode
  useEffect(() => {
    const fetchNotification = async () => {
      if (isEditMode && id) {
        setIsLoadingNotification(true);
        try {
          const response = await getNotificationById(id);
          const data = response.data; // Extract data from {success, data} response
          setExistingNotification(data);
          
          // Handle eligibility criteria - support both old string and new structured format
          let eligibility = {
            branches: [],
            minCgpa: null,
            maxBacklogs: null,
            allowedYears: []
          };
          
          if (data.eligibilityCriteria) {
            if (typeof data.eligibilityCriteria === 'object') {
              eligibility = { ...eligibility, ...data.eligibilityCriteria };
            }
            // If it's a string (legacy), leave it as empty structure
          }
          
          // Update form data with fetched notification
          setFormData({
            dateCreated: data.createdAt || getCurrentDateTime(),
            cdcMember: data.cdcMember || '',
            company: data.company || '',
            jobRole: data.jobRole || '',
            jobDescription: data.jobDescription || '',
            jobType: data.jobType || 'Full-time',
            requiredSkills: data.requiredSkills || [],
            benefits: data.benefits || [],
            eligibilityCriteria: eligibility,
            requiredDocuments: data.requiredDocuments 
              ? (typeof data.requiredDocuments === 'string' 
                  ? data.requiredDocuments.split(',').map(d => d.trim()).filter(d => d) 
                  : data.requiredDocuments)
              : [],
            selectionProcess: data.selectionProcess || '',
            salaryRange: normalizeSalaryRange(data.salaryRange),
            applicationDeadline: data.applicationDeadline 
              ? data.applicationDeadline.split('T')[0]
              : '',
            location: (() => {
              if (Array.isArray(data.location)) {
                return data.location;
              }
              // Parse string format: "Bangalore, Hyderabad, Remote"
              if (data.location && typeof data.location === 'string') {
                return data.location.split(',').map(l => l.trim()).filter(l => l);
              }
              return [];
            })(),
            status: data.status || 'Active',
            contactName: data.contactName || '',
            contactDesignation: data.contactDesignation || '',
            contactEmail: data.contactEmail || '',
            contactPhone: data.contactPhone || '',
            contactOfficeHours: data.contactOfficeHours || '9:00 AM - 5:00 PM'
          });

          // Parse selectionProcess string back into rounds array
          if (data.selectionProcess) {
            const roundsArray = data.selectionProcess
              .split('→')
              .map((round, index) => ({
                id: index + 1,
                name: round.trim().replace(/^\d+\.\s*/, ''),
                editable: false
              }));
            setSelectionRounds(roundsArray);
          }

          // Update section status based on loaded data
          const isEligibilityFilled = data.eligibilityCriteria && 
            (typeof data.eligibilityCriteria === 'object' 
              ? (data.eligibilityCriteria.branches?.length > 0 || 
                 data.eligibilityCriteria.minCgpa || 
                 data.eligibilityCriteria.maxBacklogs !== null)
              : true); // Legacy string format
          
          setSectionStatus({
            company: data.company ? 'completed' : 'incomplete',
            jobRole: data.jobRole ? 'completed' : 'incomplete',
            jobDescription: data.jobDescription ? 'completed' : 'incomplete',
            jobType: data.jobType ? 'completed' : 'incomplete',
            requiredSkills: data.requiredSkills?.length > 0 ? 'completed' : 'incomplete',
            benefits: data.benefits?.length > 0 ? 'completed' : 'incomplete',
            eligibilityCriteria: isEligibilityFilled ? 'completed' : 'incomplete',
            requiredDocuments: data.requiredDocuments ? 'completed' : 'incomplete',
            selectionProcess: data.selectionProcess ? 'completed' : 'incomplete',
            salaryRange: (data.salaryRange && 
              (typeof data.salaryRange === 'object' ? (data.salaryRange.minSalary && data.salaryRange.maxSalary) : true)) 
              ? 'completed' : 'incomplete',
            applicationDeadline: data.applicationDeadline ? 'completed' : 'incomplete',
            location: (data.location && 
              (Array.isArray(data.location) ? data.location.length > 0 : data.location.trim().length > 0)) 
              ? 'completed' : 'incomplete',
            contactCard: (data.contactName && data.contactEmail) ? 'completed' : 'incomplete'
          });

        } catch (error) {
          toast.error(`Failed to load notification: ${error.message}`);
          navigate('/cdc/jobs');
        } finally {
          setIsLoadingNotification(false);
        }
      }
    };

    fetchNotification();
  }, [id, isEditMode, navigate]);

  // Load draft on component mount
  useEffect(() => {
    if (!isEditMode) {
      try {
        const savedDraft = localStorage.getItem(DRAFT_KEY);
        if (savedDraft) {
          const draftData = JSON.parse(savedDraft);
          setLoadDraftDialogOpen(true);
        }
      } catch (error) {
        console.error('Error checking for draft:', error);
      }
    }
  }, [isEditMode]);

  const handleLoadDraft = () => {
    try {
      const savedDraft = localStorage.getItem(DRAFT_KEY);
      if (savedDraft) {
        const draftData = JSON.parse(savedDraft);
        setFormData(draftData);
        setSectionStatus(draftData.sectionStatus || sectionStatus);
        toast.success('Draft loaded successfully!');
      }
    } catch (error) {
      console.error('Error loading draft:', error);
    }
    setLoadDraftDialogOpen(false);
  };

  const handleDiscardDraft = () => {
    setLoadDraftDialogOpen(false);
  };

  const getNormalizedListLength = (value) => {
    if (Array.isArray(value)) return value.length;
    if (typeof value === 'string') {
      return value.split(',').map(v => v.trim()).filter(Boolean).length;
    }
    return 0;
  };

  const validateFormData = () => {
    if (!formData.cdcMember?.trim()) return 'Please select a CDC member.';
    if (!formData.company?.trim() || formData.company.trim().length < 2) return 'Company name must be at least 2 characters.';
    if (!formData.jobRole?.trim() || formData.jobRole.trim().length < 2) return 'Job role must be at least 2 characters.';
    if (!formData.jobDescription?.trim() || formData.jobDescription.trim().length < 20) return 'Job description must be at least 20 characters.';
    if (!formData.jobType) return 'Please select a job type.';
    if (!formData.location || formData.location.length === 0) return 'Please select at least one job location.';
    if (!formData.salaryRange?.minSalary || !formData.salaryRange?.maxSalary) return 'Please provide a salary range.';
    if (Number(formData.salaryRange.minSalary) > Number(formData.salaryRange.maxSalary)) return 'Minimum salary cannot be greater than maximum salary.';
    if (!formData.applicationDeadline) return 'Please set an application deadline.';

    const selectedDate = dayjs(formData.applicationDeadline);
    if (!selectedDate.isValid() || selectedDate.isBefore(dayjs().startOf('day'))) {
      return 'Application deadline must be today or a future date.';
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!formData.contactName?.trim()) return 'Please enter a contact person name.';
    if (!formData.contactEmail?.trim() || !emailRegex.test(formData.contactEmail.trim())) {
      return 'Please enter a valid contact email address.';
    }

    if (formData.contactPhone?.trim()) {
      const phoneDigits = formData.contactPhone.replace(/\D/g, '');
      if (phoneDigits.length < 10 || phoneDigits.length > 12) {
        return 'Contact phone must contain 10 to 12 digits.';
      }
    }

    const minCgpa = formData.eligibilityCriteria?.minCgpa;
    if (minCgpa !== null && minCgpa !== undefined && (Number(minCgpa) < 0 || Number(minCgpa) > 10)) {
      return 'Minimum CGPA must be between 0 and 10.';
    }

    const maxBacklogs = formData.eligibilityCriteria?.maxBacklogs;
    if (maxBacklogs !== null && maxBacklogs !== undefined && (Number(maxBacklogs) < 0 || !Number.isInteger(Number(maxBacklogs)))) {
      return 'Max backlogs must be a non-negative integer.';
    }

    if (sectionStatus.requiredSkills !== 'not-applicable' && getNormalizedListLength(formData.requiredSkills) === 0) {
      return 'Please add at least one required skill or mark the section as N/A.';
    }

    if (sectionStatus.requiredDocuments !== 'not-applicable' && getNormalizedListLength(formData.requiredDocuments) === 0) {
      return 'Please add at least one required document or mark the section as N/A.';
    }

    if (!selectionRounds.length || selectionRounds.some(round => !round.name?.trim())) {
      return 'Please complete the selection process rounds with valid names.';
    }

    return null;
  };

  const handleSubmit = async () => {
    const validationError = validateFormData();
    if (validationError) {
      toast.error(validationError);
      return;
    }

    // Check for incomplete sections (not N/A and not completed)
    const incompleteSections = Object.entries(sectionStatus)
      .filter(([key, status]) => status === 'incomplete')
      .map(([key]) => key.replace(/([A-Z])/g, ' $1').trim());

    if (incompleteSections.length > 0) {
      toast.error(
        `Please complete or mark as N/A: ${incompleteSections.join(', ')}`,
        { duration: 5000 }
      );
      return;
    }

    // Convert selection rounds to string format
    const selectionProcessString = selectionRounds
      .map((round, index) => `${index + 1}. ${round.name}`)
      .join(' → ');

    const effectiveSalaryRange = normalizeSalaryRange(formData.salaryRange);

    // Convert salary range to string format
    const salaryRangeString = `₹${effectiveSalaryRange.minSalary}-${effectiveSalaryRange.maxSalary} LPA`;

    // Convert location array to comma-separated string
    const locationString = formData.location.join(', ');

    const submissionData = {
      ...formData,
      selectionProcess: selectionProcessString,
      salaryRange: salaryRangeString,
      location: locationString
    };

    setIsSubmitting(true);

    try {
      // Update or create based on mode
      if (isEditMode) {
        const requiresApproval = ['Active', 'Rejected', 'Closed', 'Pending Approval'].includes(existingNotification?.status);

        // Auto-resubmit if updating a published or rejected drive
        if (requiresApproval) {
          submissionData.status = 'Pending Approval';
          submissionData.pendingAction = 'update';
          await updateNotification(id, submissionData);
          toast.success('Drive updated and resubmitted for approval!', {
            icon: '📝',
            duration: 4000
          });
        } else {
          await updateNotification(id, submissionData);
          toast.success('Job notification updated successfully!', {
            icon: '✅',
            duration: 4000
          });
        }
      } else {
        await createNotification(submissionData);
        toast.success('Job notification submitted successfully!', {
          icon: '🎉',
          duration: 4000
        });
      }

      // Clear draft after successful submission
      localStorage.removeItem(DRAFT_KEY);
      
      // Navigate to view page after a delay
      setTimeout(() => {
        navigate('/cdc/jobs');
      }, 1500);
    } catch (error) {
      toast.error(`Failed to ${isEditMode ? 'update' : 'create'} notification: ${error.message}`, {
        duration: 5000
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmitForApproval = async () => {
    const validationError = validateFormData();
    if (validationError) {
      toast.error(validationError);
      return;
    }

    // Check for incomplete sections (not N/A and not completed)
    const incompleteSections = Object.entries(sectionStatus)
      .filter(([key, status]) => status === 'incomplete')
      .map(([key]) => key.replace(/([A-Z])/g, ' $1').trim());

    if (incompleteSections.length > 0) {
      toast.error(
        `Please complete or mark as N/A: ${incompleteSections.join(', ')}`,
        { duration: 5000 }
      );
      return;
    }

    // Convert selection rounds to string format
    const selectionProcessString = selectionRounds
      .map((round, index) => `${index + 1}. ${round.name}`)
      .join(' → ');

    // Convert salary range to string format
    const effectiveSalaryRange = normalizeSalaryRange(formData.salaryRange);

    const salaryRangeString = `₹${effectiveSalaryRange.minSalary}-${effectiveSalaryRange.maxSalary} LPA`;

    // Convert location array to comma-separated string
    const locationString = formData.location.join(', ');

    const submissionData = {
      ...formData,
      selectionProcess: selectionProcessString,
      salaryRange: salaryRangeString,
      location: locationString
    };

    setIsSubmitting(true);

    try {
      // Create notification with submit_for_approval flag
      submissionData.pendingAction = 'update';
      await createNotification(submissionData, { submitForApproval: true });
      toast.success('Drive submitted for approval successfully!', {
        icon: '📝',
        duration: 4000
      });

      // Clear draft after successful submission
      localStorage.removeItem(DRAFT_KEY);
      
      // Navigate to view page after a delay
      setTimeout(() => {
        navigate('/cdc/jobs');
      }, 1500);
    } catch (error) {
      toast.error(`Failed to submit for approval: ${error.message}`, {
        duration: 5000
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Calculate progress
  const completedSections = Object.values(sectionStatus).filter(status => 
    status === 'completed' || status === 'not-applicable'
  ).length;
  const totalSections = Object.keys(sectionStatus).length;
  const progressPercentage = Math.round((completedSections / totalSections) * 100);

  const heroHeaderSx = {
    ...heroSectionStyle(theme),
    p: 4,
    mb: 3
  };

  const headerPaperSx = {
    ...elevatedSurfaceStyle(theme),
    p: 3,
    mb: 3
  };

  // Show loading state while fetching notification in edit mode
  if (isLoadingNotification) {
    return (
      <Box sx={pageBackgroundStyle(theme)}>
        <Container maxWidth="lg" sx={{ py: 4, display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
          <Box sx={{ textAlign: 'center' }}>
            <CircularProgress size={60} />
            <Typography variant="h6" sx={{ mt: 2 }}>
              Loading notification...
            </Typography>
          </Box>
        </Container>
      </Box>
    );
  }

  return (
    <Box sx={pageBackgroundStyle(theme)}>
    <Container maxWidth="lg" sx={{ py: 4 }}>
      {/* Gradient Hero Section */}
      <Box
        sx={{
          ...heroHeaderSx,
          '&::before': {
            content: '""',
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: (theme) => theme.palette.mode === 'dark'
              ? 'radial-gradient(circle at 50% 50%, rgba(96, 165, 250, 0.1) 0%, transparent 50%)'
              : 'radial-gradient(circle at 50% 50%, rgba(255, 255, 255, 0.1) 0%, transparent 50%)',
            pointerEvents: 'none'
          }
        }}
      >
        <Box sx={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', gap: 3, flexWrap: 'wrap' }}>
          <Box
            sx={{
              width: 80,
              height: 80,
              borderRadius: '50%',
              background: (theme) => theme.palette.mode === 'dark'
                ? 'rgba(96, 165, 250, 0.2)'
                : 'rgba(255, 255, 255, 0.25)',
              backdropFilter: 'blur(10px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: (theme) => theme.palette.mode === 'dark'
                ? '2px solid rgba(96, 165, 250, 0.3)'
                : '2px solid rgba(255, 255, 255, 0.3)',
              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)'
            }}
          >
            <AddIcon sx={{ fontSize: 40, color: '#fff' }} />
          </Box>
          <Box sx={{ flex: 1 }}>
            <Typography variant="h4" sx={{ fontWeight: 700, color: '#fff', mb: 0.5 }}>
              {isEditMode ? 'Edit Job Notification' : 'Create Job Notification'}
            </Typography>
            <Typography variant="body1" sx={{ color: 'rgba(255, 255, 255, 0.9)' }}>
              {isEditMode ? 'Update placement drive details and notify students' : 'Fill in the details below to create a new placement drive notification'}
            </Typography>
          </Box>
        </Box>
      </Box>

      {/* Header Section */}
      <Paper elevation={0} sx={headerPaperSx}>
        <Grid container spacing={2}>
          <Grid item xs={12} md={4}>
            <TextField
              fullWidth
              label="Current Timestamp (Live)"
              value={currentTime.toLocaleString('en-IN', {
                year: 'numeric',
                month: 'short',
                day: '2-digit',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hour12: true
              })}
              InputProps={{ readOnly: true }}
              variant="outlined"
              size="small"
            />
          </Grid>
          <Grid item xs={12} md={4}>
            <FormControl fullWidth variant="outlined" size="small" sx={{ width: '100%', minWidth: 200 }}>
              <InputLabel sx={{ width: '100%' }}>CDC Member</InputLabel>
              <Select
                value={formData.cdcMember}
                onChange={(e) => handleInputChange('cdcMember', e.target.value)}
                label="CDC Member"
              >
                <MenuItem value="Dr. Rajesh Kumar">Dr. Rajesh Kumar</MenuItem>
                <MenuItem value="Dr. Priya Sharma">Dr. Priya Sharma</MenuItem>
                <MenuItem value="Prof. Suresh Reddy">Prof. Suresh Reddy</MenuItem>
                <MenuItem value="Dr. Anitha Rao">Dr. Anitha Rao</MenuItem>
                <MenuItem value="Prof. Venkat Naidu">Prof. Venkat Naidu</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} md={4}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, height: '100%' }}>
              <Box sx={{ flex: 1 }}>
                <Typography variant="body2" color="primary" sx={{ fontWeight: 600, mb: 0.5 }}>
                  Progress: {completedSections}/{totalSections} ({progressPercentage}%)
                </Typography>
                <Box 
                  sx={{ 
                    width: '100%', 
                    height: 10, 
                    bgcolor: 'action.hover', 
                    borderRadius: 1,
                    overflow: 'hidden',
                    boxShadow: `inset 0 2px 4px rgba(0,0,0,0.1)`
                  }}
                >
                  <Box 
                    sx={{ 
                      height: '100%', 
                      width: `${progressPercentage}%`, 
                      background: `linear-gradient(90deg, #2196F3 0%, #1976D2 100%)`,
                      transition: 'width 0.3s ease',
                      borderRadius: 1
                    }} 
                  />
                </Box>
              </Box>
            </Box>
          </Grid>
        </Grid>
      </Paper>

      {/* Approval Workflow Info Banner */}
      {!isEditMode && (
        <Alert 
          severity="info" 
          icon={<ThumbUpIcon />}
          sx={{ mb: 3 }}
        >
          <AlertTitle sx={{ fontWeight: 600 }}>Approval Workflow</AlertTitle>
          New drive concepts require <strong>CDC Director approval</strong> before becoming active. Use the <strong>"Submit for Approval"</strong> button to send your drive for review. Directors can approve or reject submissions from their dashboard.
        </Alert>
      )}

      {/* Rejection Reason Banner */}
      {isEditMode && existingNotification?.status === 'Rejected' && existingNotification?.rejectionReason && (
        <Alert 
          severity="error" 
          icon={<WarningIcon />}
          sx={{ mb: 3 }}
        >
          <AlertTitle sx={{ fontWeight: 600 }}>Drive Rejected by CDC Director</AlertTitle>
          <Typography variant="body2" sx={{ mb: 1 }}>
            <strong>Reason:</strong> {existingNotification.rejectionReason}
          </Typography>
          <Typography variant="body2">
            Please update the drive details based on the feedback above and click <strong>"Update & Resubmit"</strong> to send it for approval again.
          </Typography>
        </Alert>
      )}

      {/* Accordion Sections */}
      <Box sx={{ mb: 3 }}>
        {/* Company Name */}
        <Accordion expanded={expanded === 'company'} onChange={handleAccordionChange('company')}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Box sx={{ display: 'flex', alignItems: 'center', width: '100%' }}>
              {getLeftIcon('company')}
              <Typography sx={{ fontWeight: 500, flexGrow: 1 }}>Company Name *</Typography>
              {getStatusLabel(sectionStatus.company)}
            </Box>
          </AccordionSummary>
          <AccordionDetails>
            <TextField
              fullWidth
              label="Company Name"
              value={formData.company}
              onChange={(e) => handleInputChange('company', e.target.value)}
              placeholder="e.g., Tech Corp India, Infosys, TCS"
              required
              helperText="Required field - Company name must be provided"
            />
          </AccordionDetails>
        </Accordion>

        {/* Job Role */}
        <Accordion expanded={expanded === 'jobRole'} onChange={handleAccordionChange('jobRole')}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Box sx={{ display: 'flex', alignItems: 'center', width: '100%' }}>
              {getLeftIcon('jobRole')}
              <Typography sx={{ fontWeight: 500, flexGrow: 1 }}>Job Role *</Typography>
              {getStatusLabel(sectionStatus.jobRole)}
            </Box>
          </AccordionSummary>
          <AccordionDetails>
            <TextField
              fullWidth
              label="Job Role / Position Title"
              value={formData.jobRole}
              onChange={(e) => handleInputChange('jobRole', e.target.value)}
              placeholder="e.g., Software Engineer, Data Analyst"
              required
            />
            <Box sx={{ mt: 2, display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
              {sectionStatus.jobRole === 'not-applicable' ? (
                <Button
                  size="small"
                  variant="outlined"
                  color="info"
                  onClick={() => handleClearNA('jobRole')}
                >
                  Clear N/A
                </Button>
              ) : (
                <Button
                  size="small"
                  variant="outlined"
                  color="warning"
                  onClick={() => handleMarkAsNA('jobRole')}
                >
                  Mark as N/A
                </Button>
              )}
            </Box>
          </AccordionDetails>
        </Accordion>

        {/* Job Description */}
        <Accordion expanded={expanded === 'jobDescription'} onChange={handleAccordionChange('jobDescription')}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Box sx={{ display: 'flex', alignItems: 'center', width: '100%' }}>
              {getLeftIcon('jobDescription')}
              <Typography sx={{ fontWeight: 500, flexGrow: 1 }}>Job Description *</Typography>
              {getStatusLabel(sectionStatus.jobDescription)}
            </Box>
          </AccordionSummary>
          <AccordionDetails>
            <TextField
              fullWidth
              multiline
              rows={6}
              label="Job Description"
              value={formData.jobDescription}
              onChange={(e) => handleInputChange('jobDescription', e.target.value)}
              placeholder="Describe the role, responsibilities, and expectations..."
              required
              helperText="Required field - Provide a detailed job description"
            />
          </AccordionDetails>
        </Accordion>

        {/* Job Type */}
        <Accordion expanded={expanded === 'jobType'} onChange={handleAccordionChange('jobType')}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Box sx={{ display: 'flex', alignItems: 'center', width: '100%' }}>
              {getLeftIcon('jobType')}
              <Typography sx={{ fontWeight: 500, flexGrow: 1 }}>Job Type *</Typography>
              {getStatusLabel(sectionStatus.jobType)}
            </Box>
          </AccordionSummary>
          <AccordionDetails>
            <FormControl fullWidth>
              <InputLabel>Job Type *</InputLabel>
              <Select
                value={formData.jobType}
                onChange={(e) => handleInputChange('jobType', e.target.value)}
                label="Job Type *"
                required
              >
                <MenuItem value="">
                  <em>-- Select a Job Type --</em>
                </MenuItem>
                <MenuItem value="Full-time">Full-time</MenuItem>
                <MenuItem value="Part-time">Part-time</MenuItem>
                <MenuItem value="Internship">Internship</MenuItem>
                <MenuItem value="Contract">Contract</MenuItem>
              </Select>
            </FormControl>
          </AccordionDetails>
        </Accordion>

        {/* Application Deadline */}
        <Accordion expanded={expanded === 'applicationDeadline'} onChange={handleAccordionChange('applicationDeadline')}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Box sx={{ display: 'flex', alignItems: 'center', width: '100%' }}>
              {getLeftIcon('applicationDeadline')}
              <Typography sx={{ fontWeight: 500, flexGrow: 1 }}>Application Deadline *</Typography>
              {getStatusLabel(sectionStatus.applicationDeadline)}
            </Box>
          </AccordionSummary>
          <AccordionDetails>
            <LocalizationProvider dateAdapter={AdapterDayjs}>
              <DatePicker
                label="Application Deadline"
                value={formData.applicationDeadline ? dayjs(formData.applicationDeadline) : null}
                onChange={(newValue) => {
                  // Format as ISO datetime string to include time (end of day)
                  const formattedDate = newValue ? newValue.endOf('day').toISOString() : '';
                  handleInputChange('applicationDeadline', formattedDate);
                }}
                slotProps={{
                  textField: {
                    fullWidth: true,
                    placeholder: 'Select deadline date',
                    helperText: 'Students must apply before this date'
                  }
                }}
                format="DD/MM/YYYY"
                minDate={dayjs()}
              />
            </LocalizationProvider>
          </AccordionDetails>
        </Accordion>

        {/* Skill Requirements */}
        <Accordion expanded={expanded === 'requiredSkills'} onChange={handleAccordionChange('requiredSkills')}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Box sx={{ display: 'flex', alignItems: 'center', width: '100%' }}>
              {getLeftIcon('requiredSkills')}
              <Typography sx={{ fontWeight: 500, flexGrow: 1 }}>Skill Requirements</Typography>
              {getStatusLabel(sectionStatus.requiredSkills)}
            </Box>
          </AccordionSummary>
          <AccordionDetails>
            <Typography variant="body2" color="text.secondary" gutterBottom>
              Select required skills or add custom ones
            </Typography>
            <FormGroup>
              <Grid container spacing={1}>
                {predefinedSkills.map((skill) => (
                  <Grid item xs={12} sm={6} md={4} key={skill}>
                    <FormControlLabel
                      control={
                        <Checkbox
                          checked={formData.requiredSkills.includes(skill)}
                          onChange={() => handleSkillToggle(skill)}
                        />
                      }
                      label={skill}
                    />
                  </Grid>
                ))}
              </Grid>
            </FormGroup>

            <Box sx={{ mt: 2, display: 'flex', gap: 1 }}>
              <TextField
                size="small"
                label="Add Custom Skill"
                value={customSkill}
                onChange={(e) => setCustomSkill(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleAddCustomSkill()}
              />
              <Button
                variant="outlined"
                startIcon={<AddIcon />}
                onClick={handleAddCustomSkill}
              >
                Add
              </Button>
            </Box>

            {formData.requiredSkills.length > 0 && (
              <Box sx={{ mt: 2 }}>
                <Typography variant="body2" gutterBottom>Selected Skills:</Typography>
                <Stack direction="row" spacing={1} flexWrap="wrap" sx={{ gap: 1 }}>
                  {formData.requiredSkills.map((skill, index) => (
                    <Chip
                      key={index}
                      label={skill}
                      onDelete={() => handleSkillToggle(skill)}
                      color="primary"
                      variant="outlined"
                    />
                  ))}
                </Stack>
              </Box>
            )}

            <Box sx={{ mt: 2, display: 'flex', justifyContent: 'flex-end' }}>
              <Button
                size="small"
                variant="outlined"
                color="warning"
                onClick={() => handleMarkAsNA('requiredSkills')}
              >
                Mark as N/A
              </Button>
            </Box>
          </AccordionDetails>
        </Accordion>

        {/* Benefits */}
        <Accordion expanded={expanded === 'benefits'} onChange={handleAccordionChange('benefits')}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Box sx={{ display: 'flex', alignItems: 'center', width: '100%' }}>
              {getLeftIcon('benefits')}
              <Typography sx={{ fontWeight: 500, flexGrow: 1 }}>Benefits</Typography>
              {getStatusLabel(sectionStatus.benefits)}
            </Box>
          </AccordionSummary>
          <AccordionDetails>
            <Typography variant="body2" color="text.secondary" gutterBottom>
              Select benefits offered or add custom ones
            </Typography>
            <FormGroup>
              <Grid container spacing={1}>
                {predefinedBenefits.map((benefit) => (
                  <Grid item xs={12} sm={6} md={4} key={benefit}>
                    <FormControlLabel
                      control={
                        <Checkbox
                          checked={formData.benefits.includes(benefit)}
                          onChange={() => handleBenefitToggle(benefit)}
                        />
                      }
                      label={benefit}
                    />
                  </Grid>
                ))}
              </Grid>
            </FormGroup>

            <Box sx={{ mt: 2, display: 'flex', gap: 1 }}>
              <TextField
                size="small"
                label="Add Custom Benefit"
                value={customBenefit}
                onChange={(e) => setCustomBenefit(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleAddCustomBenefit()}
              />
              <Button
                variant="outlined"
                startIcon={<AddIcon />}
                onClick={handleAddCustomBenefit}
              >
                Add
              </Button>
            </Box>

            {formData.benefits.length > 0 && (
              <Box sx={{ mt: 2 }}>
                <Typography variant="body2" gutterBottom>Selected Benefits:</Typography>
                <Stack direction="row" spacing={1} flexWrap="wrap" sx={{ gap: 1 }}>
                  {formData.benefits.map((benefit, index) => (
                    <Chip
                      key={index}
                      label={benefit}
                      onDelete={() => handleBenefitToggle(benefit)}
                      color="secondary"
                      variant="outlined"
                    />
                  ))}
                </Stack>
              </Box>
            )}

            <Box sx={{ mt: 2, display: 'flex', justifyContent: 'flex-end' }}>
              <Button
                size="small"
                variant="outlined"
                color="warning"
                onClick={() => handleMarkAsNA('benefits')}
              >
                Mark as N/A
              </Button>
            </Box>
          </AccordionDetails>
        </Accordion>

        {/* Eligibility Criteria */}
        <Accordion expanded={expanded === 'eligibilityCriteria'} onChange={handleAccordionChange('eligibilityCriteria')}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Box sx={{ display: 'flex', alignItems: 'center', width: '100%' }}>
              {getLeftIcon('eligibilityCriteria')}
              <Typography sx={{ fontWeight: 500, flexGrow: 1 }}>Eligibility Criteria</Typography>
              {getStatusLabel(sectionStatus.eligibilityCriteria)}
            </Box>
          </AccordionSummary>
          <AccordionDetails>
            <Grid container spacing={3}>
              {/* Eligible Branches */}
              <Grid item xs={12}>
                <FormControl fullWidth sx={{ width: '100%', minWidth: 250 }}>
                  <InputLabel>Eligible Branches (Select Multiple)</InputLabel>
                  <Select
                    multiple
                    fullWidth
                    value={formData.eligibilityCriteria.branches || []}
                    onChange={(e) => {
                      const value = e.target.value;
                      handleInputChange('eligibilityCriteria', { 
                        ...formData.eligibilityCriteria, 
                        branches: Array.isArray(value) ? value : [value]
                      });
                    }}
                    renderValue={(selected) => (
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                        {selected.map((value) => (
                          <Chip 
                            key={value} 
                            label={value} 
                            size="small"
                            icon={<Box sx={{ mr: 0.5 }}>✓</Box>}
                            onDelete={() => {
                              const newBranches = selected.filter(b => b !== value);
                              handleInputChange('eligibilityCriteria', { 
                                ...formData.eligibilityCriteria, 
                                branches: newBranches
                              });
                            }}
                          />
                        ))}
                      </Box>
                    )}
                  >
                    <MenuItem value="CSE">Computer Science & Engineering (CSE)</MenuItem>
                    <MenuItem value="IT">Information Technology (IT)</MenuItem>
                    <MenuItem value="ECE">Electronics & Communication Engineering (ECE)</MenuItem>
                    <MenuItem value="EEE">Electrical & Electronics Engineering (EEE)</MenuItem>
                    <MenuItem value="MECH">Mechanical Engineering (MECH)</MenuItem>
                    <MenuItem value="CIVIL">Civil Engineering (CIVIL)</MenuItem>
                    <MenuItem value="CHEM">Chemical Engineering (CHEM)</MenuItem>
                    <MenuItem value="All">All Branches</MenuItem>
                  </Select>
                </FormControl>
                <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                  💡 Tip: You can select multiple branches. Click on each branch name to select/deselect, or click the ✓ icon on selected chips to remove them.
                </Typography>
              </Grid>

              {/* Minimum CGPA */}
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  type="number"
                  label="Minimum CGPA"
                  value={formData.eligibilityCriteria.minCgpa || ''}
                  onChange={(e) => handleInputChange('eligibilityCriteria', { 
                    ...formData.eligibilityCriteria, 
                    minCgpa: e.target.value ? parseFloat(e.target.value) : null 
                  })}
                  placeholder="e.g., 7.5"
                  inputProps={{ step: 0.1, min: 0, max: 10 }}
                />
              </Grid>

              {/* Maximum Backlogs */}
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  type="number"
                  label="Max Backlogs Allowed"
                  value={formData.eligibilityCriteria.maxBacklogs !== null ? formData.eligibilityCriteria.maxBacklogs : ''}
                  onChange={(e) => handleInputChange('eligibilityCriteria', { 
                    ...formData.eligibilityCriteria, 
                    maxBacklogs: e.target.value ? parseInt(e.target.value) : null 
                  })}
                  placeholder="e.g., 0"
                  inputProps={{ min: 0 }}
                />
              </Grid>
            </Grid>
            <Box sx={{ mt: 2, display: 'flex', justifyContent: 'flex-end' }}>
              <Button
                size="small"
                variant="outlined"
                color="warning"
                onClick={() => handleMarkAsNA('eligibilityCriteria')}
              >
                Mark as N/A
              </Button>
            </Box>
          </AccordionDetails>
        </Accordion>

        {/* Required Documents */}
        <Accordion expanded={expanded === 'requiredDocuments'} onChange={handleAccordionChange('requiredDocuments')}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Box sx={{ display: 'flex', alignItems: 'center', width: '100%' }}>
              {getLeftIcon('requiredDocuments')}
              <Typography sx={{ fontWeight: 500, flexGrow: 1 }}>Required Documents</Typography>
              {getStatusLabel(sectionStatus.requiredDocuments)}
            </Box>
          </AccordionSummary>
          <AccordionDetails>
            <Typography variant="body2" color="text.secondary" gutterBottom>
              Select required documents or add custom ones
            </Typography>
            <FormGroup>
              <Grid container spacing={1}>
                {predefinedDocuments.map((doc) => (
                  <Grid item xs={12} sm={6} md={4} key={doc}>
                    <FormControlLabel
                      control={
                        <Checkbox
                          checked={formData.requiredDocuments.includes(doc)}
                          onChange={() => handleDocumentToggle(doc)}
                        />
                      }
                      label={doc}
                    />
                  </Grid>
                ))}
              </Grid>
            </FormGroup>

            <Box sx={{ mt: 2, display: 'flex', gap: 1 }}>
              <TextField
                size="small"
                label="Add Custom Document"
                value={customDocument}
                onChange={(e) => setCustomDocument(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleAddCustomDocument()}
              />
              <Button
                variant="outlined"
                startIcon={<AddIcon />}
                onClick={handleAddCustomDocument}
              >
                Add
              </Button>
            </Box>

            {formData.requiredDocuments.length > 0 && (
              <Box sx={{ mt: 2 }}>
                <Typography variant="body2" gutterBottom>Selected Documents:</Typography>
                <Stack direction="row" spacing={1} flexWrap="wrap" sx={{ gap: 1 }}>
                  {formData.requiredDocuments.map((doc, index) => (
                    <Chip
                      key={index}
                      label={doc}
                      onDelete={() => {
                        const newDocs = formData.requiredDocuments.filter((_, i) => i !== index);
                        setFormData(prev => ({ ...prev, requiredDocuments: newDocs }));
                        setSectionStatus(prev => ({
                          ...prev,
                          requiredDocuments: newDocs.length > 0 ? 'completed' : 'incomplete'
                        }));
                      }}
                      color="primary"
                      variant="outlined"
                    />
                  ))}
                </Stack>
              </Box>
            )}
            <Box sx={{ mt: 2, display: 'flex', justifyContent: 'flex-end' }}>
              <Button
                size="small"
                variant="outlined"
                color="warning"
                onClick={() => handleMarkAsNA('requiredDocuments')}
              >
                Mark as N/A
              </Button>
            </Box>
          </AccordionDetails>
        </Accordion>

        {/* Selection Process */}
        <Accordion expanded={expanded === 'selectionProcess'} onChange={handleAccordionChange('selectionProcess')}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Box sx={{ display: 'flex', alignItems: 'center', width: '100%' }}>
              {getLeftIcon('selectionProcess')}
              <Typography sx={{ fontWeight: 500, flexGrow: 1 }}>Selection Process</Typography>
              {getStatusLabel(sectionStatus.selectionProcess)}
            </Box>
          </AccordionSummary>
          <AccordionDetails>
            <Box sx={{ mb: 2 }}>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Define the hiring rounds for this drive. Enter round names in order (one per field). Use arrow buttons to reorder.
              </Typography>
            </Box>

            <Stack spacing={2}>
              {selectionRounds.map((round, index) => (
                <Box key={round.id} sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
                  <TextField
                    fullWidth
                    size="small"
                    value={round.name}
                    onChange={(e) => {
                      const updated = [...selectionRounds];
                      updated[index].name = e.target.value;
                      setSelectionRounds(updated);
                      handleInputChange('selectionProcess', updated);
                    }}
                    label={`Round ${index + 1}`}
                    placeholder={`e.g., ${['Online Assessment', 'Technical Interview', 'HR Interview', 'Final Round'][index % 4]}`}
                  />
                  {selectionRounds.length > 1 && (
                    <IconButton
                      size="small"
                      color="error"
                      onClick={() => {
                        const filtered = selectionRounds.filter((_, i) => i !== index);
                        setSelectionRounds(filtered);
                        handleInputChange('selectionProcess', filtered);
                      }}
                      sx={{ mt: 0.5 }}
                      title="Delete round"
                    >
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  )}
                </Box>
              ))}
              <Button
                variant="outlined"
                startIcon={<AddIcon />}
                onClick={() => {
                  const newRounds = [...selectionRounds, { id: Math.max(...selectionRounds.map(r => r.id), 0) + 1, name: '' }];
                  setSelectionRounds(newRounds);
                  handleInputChange('selectionProcess', newRounds);
                }}
                size="small"
                sx={{ alignSelf: 'flex-start' }}
              >
                Add Round
              </Button>
            </Stack>

            <Box sx={{ mt: 2, display: 'flex', justifyContent: 'flex-end' }}>
              <Button
                size="small"
                variant="outlined"
                color="warning"
                onClick={() => handleMarkAsNA('selectionProcess')}
              >
                Mark as N/A
              </Button>
            </Box>
          </AccordionDetails>
        </Accordion>

        {/* Salary */}
        <Accordion expanded={expanded === 'salaryRange'} onChange={handleAccordionChange('salaryRange')}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Box sx={{ display: 'flex', alignItems: 'center', width: '100%' }}>
              {getLeftIcon('salaryRange')}
              <Typography sx={{ fontWeight: 500, flexGrow: 1 }}>Salary Range</Typography>
              {getStatusLabel(sectionStatus.salaryRange)}
            </Box>
          </AccordionSummary>
          <AccordionDetails>
            <Box sx={{ px: 2, pt: 2 }}>
              <Typography variant="subtitle2" gutterBottom color="text.secondary">
                Enter Salary Range (in LPA - Lakhs Per Annum)
              </Typography>
              
              <Grid container spacing={2} sx={{ mt: 1 }}>
                <Grid item xs={12} sm={5}>
                  <TextField
                    fullWidth
                    type="number"
                    label="Minimum Salary"
                    value={formData.salaryRange.minSalary}
                    onChange={(e) => handleInputChange('salaryRange', { 
                      ...formData.salaryRange, 
                      minSalary: e.target.value 
                    })}
                    placeholder="e.g., 3"
                    inputProps={{ min: 0, step: 0.5 }}
                  />
                </Grid>
                <Grid item xs={12} sm={5}>
                  <TextField
                    fullWidth
                    type="number"
                    label="Maximum Salary"
                    value={formData.salaryRange.maxSalary}
                    onChange={(e) => handleInputChange('salaryRange', { 
                      ...formData.salaryRange, 
                      maxSalary: e.target.value 
                    })}
                    placeholder="e.g., 10"
                    inputProps={{ min: 0, step: 0.5 }}
                  />
                </Grid>
                <Grid item xs={12} sm={2}>
                  <FormControl fullWidth>
                    <InputLabel>Currency</InputLabel>
                    <Select
                      value={formData.salaryRange.currency}
                      onChange={(e) => handleInputChange('salaryRange', { 
                        ...formData.salaryRange, 
                        currency: e.target.value 
                      })}
                      label="Currency"
                    >
                      <MenuItem value="INR">₹ INR (LPA)</MenuItem>
                      <MenuItem value="USD">$ USD</MenuItem>
                      <MenuItem value="EUR">€ EUR</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
              </Grid>

              <Box sx={{ mt: 3, p: 2, bgcolor: 'action.hover', borderRadius: 1 }}>
                <Typography variant="body2" color="text.secondary" gutterBottom>
                  Selected Range:
                </Typography>
                <Typography variant="h6" color="primary" sx={{ fontWeight: 600 }}>
                  {formData.salaryRange.minSalary && formData.salaryRange.maxSalary 
                    ? `${formData.salaryRange.currency === 'INR' ? '₹' : formData.salaryRange.currency === 'USD' ? '$' : '€'}${formData.salaryRange.minSalary}-${formData.salaryRange.maxSalary}` 
                    : 'Not set'}
                </Typography>
              </Box>
            </Box>

            <Box sx={{ mt: 2, display: 'flex', justifyContent: 'flex-end' }}>
              <Button
                size="small"
                variant="outlined"
                color="warning"
                onClick={() => handleMarkAsNA('salaryRange')}
              >
                Mark as N/A
              </Button>
            </Box>
          </AccordionDetails>
        </Accordion>

        {/* Location */}
        <Accordion expanded={expanded === 'location'} onChange={handleAccordionChange('location')}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Box sx={{ display: 'flex', alignItems: 'center', width: '100%' }}>
              {getLeftIcon('location')}
              <Typography sx={{ fontWeight: 500, flexGrow: 1 }}>Location</Typography>
              {getStatusLabel(sectionStatus.location)}
            </Box>
          </AccordionSummary>
          <AccordionDetails>
            <Typography variant="body2" color="text.secondary" gutterBottom>
              Select one or more job locations
            </Typography>
            <FormGroup>
              <Grid container spacing={1}>
                {predefinedLocations.map((loc) => (
                  <Grid item xs={12} sm={6} md={4} key={loc}>
                    <FormControlLabel
                      control={
                        <Checkbox
                          checked={formData.location.includes(loc)}
                          onChange={() => handleLocationToggle(loc)}
                        />
                      }
                      label={loc}
                    />
                  </Grid>
                ))}
              </Grid>
            </FormGroup>

            <Box sx={{ mt: 2, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              <TextField
                size="small"
                fullWidth
                label="Other Location"
                placeholder="Enter a new location"
                value={customLocation}
                onChange={(e) => setCustomLocation(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCustomLocation();
                  }
                }}
                sx={{ flex: 1, minWidth: 240 }}
              />
              <Button
                variant="outlined"
                startIcon={<AddIcon />}
                onClick={handleAddCustomLocation}
                sx={{ whiteSpace: 'nowrap' }}
              >
                Add Other
              </Button>
            </Box>

            {formData.location.length > 0 && (
              <Box sx={{ mt: 2 }}>
                <Typography variant="body2" gutterBottom>Selected Locations:</Typography>
                <Stack direction="row" spacing={1} flexWrap="wrap" sx={{ gap: 1 }}>
                  {formData.location.map((loc, index) => (
                    <Chip
                      key={index}
                      label={loc}
                      onDelete={() => {
                        const newLocs = formData.location.filter((_, i) => i !== index);
                        setFormData(prev => ({ ...prev, location: newLocs }));
                        setSectionStatus(prev => ({
                          ...prev,
                          location: newLocs.length > 0 ? 'completed' : 'incomplete'
                        }));
                      }}
                      color="primary"
                      variant="outlined"
                    />
                  ))}
                </Stack>
              </Box>
            )}
            <Box sx={{ mt: 2, display: 'flex', justifyContent: 'flex-end' }}>
              <Button
                size="small"
                variant="outlined"
                color="warning"
                onClick={() => handleMarkAsNA('location')}
              >
                Mark as N/A
              </Button>
            </Box>
          </AccordionDetails>
        </Accordion>

        {/* Contact Card */}
        <Accordion expanded={expanded === 'contactCard'} onChange={handleAccordionChange('contactCard')}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Box sx={{ display: 'flex', alignItems: 'center', width: '100%' }}>
              {getLeftIcon('contactCard')}
              <Typography sx={{ fontWeight: 500, flexGrow: 1 }}>Point of Contact</Typography>
              {getStatusLabel(sectionStatus.contactCard)}
            </Box>
          </AccordionSummary>
          <AccordionDetails>
            <Grid container spacing={2}>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Contact Person Name"
                  value={formData.contactName}
                  onChange={(e) => handleInputChange('contactName', e.target.value)}
                  placeholder="e.g., Dr. Rajesh Kumar"
                  required
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Designation"
                  value={formData.contactDesignation}
                  onChange={(e) => handleInputChange('contactDesignation', e.target.value)}
                  placeholder="e.g., Training & Placement Officer"
                  required
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  type="email"
                  label="Email Address"
                  value={formData.contactEmail}
                  onChange={(e) => handleInputChange('contactEmail', e.target.value)}
                  placeholder="e.g., placement@vvit.edu.in"
                  required
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Phone Number"
                  value={formData.contactPhone}
                  onChange={(e) => handleInputChange('contactPhone', e.target.value)}
                  placeholder="e.g., +91 98765 43210"
                />
              </Grid>
              <Grid item xs={12}>
                <FormControl fullWidth>
                  <InputLabel>Office Hours</InputLabel>
                  <Select
                    value={formData.contactOfficeHours}
                    onChange={(e) => handleInputChange('contactOfficeHours', e.target.value)}
                    label="Office Hours"
                  >
                    <MenuItem value="9:00 AM - 5:00 PM">9:00 AM - 5:00 PM</MenuItem>
                    <MenuItem value="10:00 AM - 6:00 PM">10:00 AM - 6:00 PM</MenuItem>
                    <MenuItem value="9:00 AM - 6:00 PM">9:00 AM - 6:00 PM</MenuItem>
                    <MenuItem value="8:00 AM - 4:00 PM">8:00 AM - 4:00 PM</MenuItem>
                    <MenuItem value="Flexible">Flexible</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
            </Grid>
          </AccordionDetails>
        </Accordion>
      </Box>

      {/* Action Buttons - Inside Container */}
      <Box sx={{ my: 4, display: 'flex', justifyContent: 'center', gap: 2, flexWrap: 'wrap' }}>
        <Button
          variant="outlined"
          startIcon={<VisibilityIcon />}
          onClick={handlePreview}
          size="large"
        >
          View Preview
        </Button>
        <Button
          variant="outlined"
          startIcon={<SaveIcon />}
          onClick={handleSaveDraft}
          disabled={isSubmitting}
          size="large"
        >
          Save as Draft
        </Button>
        {!isEditMode && (
          <Button
            variant="contained"
            color="warning"
            startIcon={isSubmitting ? <CircularProgress size={20} color="inherit" /> : <ThumbUpIcon />}
            onClick={handleSubmitForApproval}
            disabled={isSubmitting}
            size="large"
          >
            {isSubmitting ? 'Submitting...' : 'Submit for Approval'}
          </Button>
        )}
        {isEditMode && (
          <Button
            variant="contained"
            startIcon={isSubmitting ? <CircularProgress size={20} color="inherit" /> : <SendIcon />}
            onClick={handleSubmit}
            disabled={isSubmitting}
            size="large"
          >
            {isSubmitting 
              ? 'Submitting...' 
              : (existingNotification?.status === 'Rejected' ? 'Update & Resubmit' : 'Update')
            }
          </Button>
        )}
      </Box>

      {/* Preview Dialog */}
      <Dialog
        open={previewOpen}
        onClose={handleClosePreview}
        maxWidth="md"
        fullWidth
        PaperProps={{
          sx: {
            maxHeight: '90vh'
          }
        }}
      >
        <DialogTitle>
          <Typography variant="h5" fontWeight="bold">Job Notification Preview</Typography>
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={3}>
            <Box>
              <Typography variant="subtitle2" color="text.secondary" gutterBottom>Company Name</Typography>
              <Typography variant="body1" sx={{ fontWeight: 600 }}>{formData.company || '-'}</Typography>
            </Box>

            <Box>
              <Typography variant="subtitle2" color="text.secondary" gutterBottom>Job Role</Typography>
              <Typography variant="body1">{formData.jobRole || '-'}</Typography>
            </Box>

            <Box>
              <Typography variant="subtitle2" color="text.secondary" gutterBottom>Job Description</Typography>
              <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap' }}>
                {formData.jobDescription || '-'}
              </Typography>
            </Box>

            <Box>
              <Typography variant="subtitle2" color="text.secondary" gutterBottom>Eligibility Criteria</Typography>
              {typeof formData.eligibilityCriteria === 'object' && formData.eligibilityCriteria !== null ? (
                <Box>
                  {formData.eligibilityCriteria.branches?.length > 0 && (
                    <Typography variant="body2" sx={{ mb: 0.5 }}>
                      <strong>Branches:</strong> {formData.eligibilityCriteria.branches.join(', ')}
                    </Typography>
                  )}
                  {formData.eligibilityCriteria.minCgpa && (
                    <Typography variant="body2" sx={{ mb: 0.5 }}>
                      <strong>Min CGPA:</strong> {formData.eligibilityCriteria.minCgpa}
                    </Typography>
                  )}
                  {formData.eligibilityCriteria.maxBacklogs !== null && formData.eligibilityCriteria.maxBacklogs !== undefined && (
                    <Typography variant="body2" sx={{ mb: 0.5 }}>
                      <strong>Max Backlogs:</strong> {formData.eligibilityCriteria.maxBacklogs}
                    </Typography>
                  )}
                </Box>
              ) : (
                <Typography variant="body1">{formData.eligibilityCriteria || '-'}</Typography>
              )}
            </Box>

            <Box>
              <Typography variant="subtitle2" color="text.secondary" gutterBottom>Required Skills</Typography>
              {formData.requiredSkills && formData.requiredSkills.length > 0 ? (
                <Stack direction="row" flexWrap="wrap" gap={1}>
                  {formData.requiredSkills.map((skill, index) => (
                    <Chip key={index} label={skill} size="small" color="primary" variant="outlined" />
                  ))}
                </Stack>
              ) : (
                <Typography variant="body1">-</Typography>
              )}
            </Box>

            <Box>
              <Typography variant="subtitle2" color="text.secondary" gutterBottom>Job Type</Typography>
              <Typography variant="body1">{formData.jobType || '-'}</Typography>
            </Box>

            <Box>
              <Typography variant="subtitle2" color="text.secondary" gutterBottom>Salary Range</Typography>
              <Typography variant="body1">
                {formData.salaryRange?.minSalary && formData.salaryRange?.maxSalary 
                  ? `₹${formData.salaryRange.minSalary}-${formData.salaryRange.maxSalary} LPA (${formData.salaryRange.currency || 'INR'})` 
                  : '-'}
              </Typography>
            </Box>

            <Box>
              <Typography variant="subtitle2" color="text.secondary" gutterBottom>Application Deadline</Typography>
              <Typography variant="body1">
                {formData.applicationDeadline 
                  ? new Date(formData.applicationDeadline).toLocaleDateString()
                  : '-'}
              </Typography>
            </Box>

            <Box>
              <Typography variant="subtitle2" color="text.secondary" gutterBottom>Benefits & Perks</Typography>
              {formData.benefits && formData.benefits.length > 0 ? (
                <Stack direction="row" flexWrap="wrap" gap={1}>
                  {formData.benefits.map((benefit, index) => (
                    <Chip key={index} label={benefit} size="small" color="success" variant="outlined" />
                  ))}
                </Stack>
              ) : (
                <Typography variant="body1">-</Typography>
              )}
            </Box>

            <Box>
              <Typography variant="subtitle2" color="text.secondary" gutterBottom>Job Location</Typography>
              <Typography variant="body1">{formData.location || '-'}</Typography>
            </Box>

            <Box>
              <Typography variant="subtitle2" color="text.secondary" gutterBottom>Point of Contact</Typography>
              <Typography variant="body1">
                {formData.contactName || '-'}
                {formData.contactDesignation && ` (${formData.contactDesignation})`}
              </Typography>
              {formData.contactEmail && (
                <Typography variant="body2" color="text.secondary">
                  Email: {formData.contactEmail}
                </Typography>
              )}
              {formData.contactPhone && (
                <Typography variant="body2" color="text.secondary">
                  Phone: {formData.contactPhone}
                </Typography>
              )}
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClosePreview} disabled={isSubmitting}>Close</Button>
          {!isEditMode && (
            <Button 
              onClick={handleSubmitForApproval}
              variant="contained"
              color="warning"
              startIcon={isSubmitting ? <CircularProgress size={20} color="inherit" /> : <ThumbUpIcon />}
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Submitting...' : 'Submit for Approval'}
            </Button>
          )}
          {isEditMode && (
            <Button 
              onClick={handleSubmit} 
              variant="contained" 
              startIcon={isSubmitting ? <CircularProgress size={20} color="inherit" /> : <SendIcon />}
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Submitting...' : 'Update'}
            </Button>
          )}
        </DialogActions>
      </Dialog>

      {/* Load Draft Confirmation Dialog */}
      <Dialog
        open={loadDraftDialogOpen}
        onClose={handleDiscardDraft}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>Load Saved Draft?</DialogTitle>
        <DialogContent>
          <Typography>
            A saved draft was found. Would you like to load it and continue editing?
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleDiscardDraft} color="inherit">
            Start Fresh
          </Button>
          <Button onClick={handleLoadDraft} variant="contained" autoFocus>
            Load Draft
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
    </Box>
  );
};

export default CreateJobNotification;
