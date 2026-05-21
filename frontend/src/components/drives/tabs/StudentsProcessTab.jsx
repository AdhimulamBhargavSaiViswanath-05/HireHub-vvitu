import { useState, useMemo } from 'react';
import { Box, Typography, Chip, Stack, Grid, Paper, Button } from '@mui/material';
import CheckCircle from '@mui/icons-material/CheckCircle';
import Cancel from '@mui/icons-material/Cancel';
import Upload from '@mui/icons-material/Upload';
import Email from '@mui/icons-material/Email';
import Description from '@mui/icons-material/Description';
import Phone from '@mui/icons-material/Phone';
import AccessTime from '@mui/icons-material/AccessTime';
import TrendingUp from '@mui/icons-material/TrendingUp';
import Work from '@mui/icons-material/Work';
import { formatDate } from '../../../utils/dateFormatter';
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { driveService } from '../../../services/driveService';
import { studentService } from '../../../services/studentService';
import { checkEligibility } from '../../../utils/eligibilityChecker';
import ApplyModal from '../ApplyModal';

const StudentsProcessTab = ({ drive }) => {
  const navigate = useNavigate();
  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const queryClient = useQueryClient();

  // Fetch student profile
  const { data: profile } = useQuery({
    queryKey: ['student-profile'],
    queryFn: studentService.getProfile,
  });

  // Fetch eligible students data for analytics
  const { data: eligibleStudentsData } = useQuery({
    queryKey: ['eligible-students', drive.id],
    queryFn: () => driveService.getEligibleStudents(drive.id),
    enabled: !!drive.id
  });

  const student = {
    branch: profile?.branch,
    cgpa: profile?.cgpa,
    backlogs: profile?.backlogs,
    year: profile?.year
  };

  const eligibility = checkEligibility(student, drive.eligibilityCriteria);

  // Calculate drive analytics
  const driveAnalytics = useMemo(() => {
    if (!eligibleStudentsData?.students) {
      return {
        totalEligible: 0,
        totalApplied: 0,
        applicationRate: 0,
        branchWiseData: []
      };
    }

    const students = eligibleStudentsData.students;
    const totalEligible = students.length;
    const totalApplied = students.filter(s => s.hasApplied).length;
    const applicationRate = totalEligible > 0 ? Math.round((totalApplied / totalEligible) * 100) : 0;

    // Branch-wise breakdown
    const branchMap = {};
    students.forEach(student => {
      const branch = student.branch || 'Unknown';
      if (!branchMap[branch]) {
        branchMap[branch] = { eligible: 0, applied: 0 };
      }
      branchMap[branch].eligible++;
      if (student.hasApplied) {
        branchMap[branch].applied++;
      }
    });

    const branchWiseData = Object.entries(branchMap)
      .map(([branch, data]) => ({
        branch,
        eligible: data.eligible,
        applied: data.applied,
        rate: Math.round((data.applied / data.eligible) * 100)
      }))
      .sort((a, b) => b.eligible - a.eligible);

    return {
      totalEligible,
      totalApplied,
      applicationRate,
      branchWiseData
    };
  }, [eligibleStudentsData]);

  // Apply mutation
  const applyMutation = useMutation({
    mutationFn: (data) => driveService.applyToDrive(drive.id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['drives']);
      queryClient.invalidateQueries(['myApplications']);
      queryClient.invalidateQueries(['eligible-students', drive.id]);
      setApplyModalOpen(false);
    }
  });

  const handleConfirmApply = (applicationData) => {
    applyMutation.mutate(applicationData);
  };

  const handleApply = () => {
    setApplyModalOpen(true);
  };

  // Documents list
  const defaultDocuments = [
    'Updated Resume (PDF)',
    'Academic Transcripts',
    'Government ID'
  ];
  const documents = drive.requiredDocuments || defaultDocuments;

  // Normalize selectionProcess to array
  const selectionProcess = useMemo(() => {
    const sp = drive.selectionProcess;
    
    if (!sp) return ['Application Screening', 'Technical Interview', 'HR Interview', 'Offer'];
    
    // If it's a string, split by arrow
    if (typeof sp === 'string') {
      const rounds = sp.split('→').map(s => s.trim()).filter(Boolean);
      return rounds.length > 0 ? rounds : ['Application Screening', 'Technical Interview', 'HR Interview', 'Offer'];
    }
    
    // If it's already an array
    if (Array.isArray(sp)) {
      if (sp.length === 0) return ['Application Screening', 'Technical Interview', 'HR Interview', 'Offer'];
      // Handle both string arrays and object arrays
      return sp.map(item => typeof item === 'string' ? item : (item.name || item));
    }
    
    return ['Application Screening', 'Technical Interview', 'HR Interview', 'Offer'];
  }, [drive.selectionProcess]);

  return (
    <Box>
      <Grid container spacing={2.5}>
        {/* Selection Process - Horizontal Timeline */}
        <Grid size={{ xs: 12 }}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2, color: 'primary.main' }}>
              Selection Process
            </Typography>
            
            {/* Horizontal Stepper/Timeline */}
            <Box sx={{ display: 'flex', gap: 2, overflowX: 'auto', pb: 1 }}>
              {selectionProcess.map((round, index) => (
                <Box 
                  key={index}
                  sx={{ 
                    display: 'flex',
                    alignItems: 'center',
                    minWidth: 'fit-content'
                  }}
                >
                  {/* Round Circle */}
                  <Box sx={{ 
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 0.5
                  }}>
                    <Box sx={{
                      width: 40,
                      height: 40,
                      borderRadius: '50%',
                      bgcolor: index === 0 ? 'primary.main' : 'grey.300',
                      color: index === 0 ? 'white' : 'grey.600',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 700,
                      fontSize: '1rem'
                    }}>
                      {index + 1}
                    </Box>
                    <Typography 
                      variant="body2" 
                      sx={{ 
                        fontWeight: 600,
                        textAlign: 'center',
                        maxWidth: 120,
                        fontSize: '0.75rem'
                      }}
                    >
                      {round}
                    </Typography>
                  </Box>
                  
                  {/* Arrow */}
                  {index < drive.selectionProcess.length - 1 && (
                    <Box sx={{ 
                      width: 40,
                      height: 2,
                      bgcolor: 'grey.300',
                      mx: 1
                    }} />
                  )}
                </Box>
              ))}
            </Box>
          </Paper>
        </Grid>

        {/* Eligible Students Table - Full Width */}
        <Grid size={{ xs: 12 }}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2, color: 'primary.main' }}>
              Eligible Students
            </Typography>
            
            {/* Students Table - Full Width */}
            <Box sx={{ width: '100%', overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr>
                    <th style={{ 
                      textAlign: 'left', 
                      padding: '8px', 
                      borderBottom: '2px solid', 
                      borderColor: 'divider',
                      fontWeight: 600
                    }}>
                      Name
                    </th>
                    <th style={{ 
                      textAlign: 'left', 
                      padding: '8px', 
                      borderBottom: '2px solid', 
                      borderColor: 'divider',
                      fontWeight: 600
                    }}>
                      Roll No
                    </th>
                    <th style={{ 
                      textAlign: 'left', 
                      padding: '8px', 
                      borderBottom: '2px solid', 
                      borderColor: 'divider',
                      fontWeight: 600
                    }}>
                      Branch
                    </th>
                    <th style={{ 
                      textAlign: 'left', 
                      padding: '8px', 
                      borderBottom: '2px solid', 
                      borderColor: 'divider',
                      fontWeight: 600
                    }}>
                      Year
                    </th>
                    <th style={{ 
                      textAlign: 'left', 
                      padding: '8px', 
                      borderBottom: '2px solid', 
                      borderColor: 'divider',
                      fontWeight: 600
                    }}>
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {eligibleStudentsData?.students?.map((student, idx) => (
                    <tr key={idx}>
                      <td style={{ 
                        padding: '8px', 
                        borderBottom: '1px solid', 
                        borderColor: 'divider'
                      }}>
                        {student.name}
                      </td>
                      <td style={{ 
                        padding: '8px', 
                        borderBottom: '1px solid', 
                        borderColor: 'divider'
                      }}>
                        {student.rollno}
                      </td>
                      <td style={{ 
                        padding: '8px', 
                        borderBottom: '1px solid', 
                        borderColor: 'divider'
                      }}>
                        {student.branch}
                      </td>
                      <td style={{ 
                        padding: '8px', 
                        borderBottom: '1px solid', 
                        borderColor: 'divider'
                      }}>
                        {student.year}
                      </td>
                      <td style={{ 
                        padding: '8px', 
                        borderBottom: '1px solid', 
                        borderColor: 'divider'
                      }}>
                        {student.hasApplied ? 'Applied' : 'Not Applied'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Box>
          </Paper>
        </Grid>
      </Grid>

      {/* Apply Modal */}
      <ApplyModal
        open={applyModalOpen}
        onClose={() => setApplyModalOpen(false)}
        drive={drive}
        onApply={handleConfirmApply}
        isLoading={applyMutation.isPending}
      />
    </Box>
  );
};

export default StudentsProcessTab;