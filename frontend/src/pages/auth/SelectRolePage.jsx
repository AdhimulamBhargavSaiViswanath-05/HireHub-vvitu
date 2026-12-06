import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  School as SchoolIcon,
  BusinessCenter as BusinessCenterIcon,
  AdminPanelSettings as AdminIcon,
  Psychology as PsychologyIcon,
  Brightness4 as DarkModeIcon,
  Brightness7 as LightModeIcon,
} from '@mui/icons-material';
import { IconButton, Tooltip } from '@mui/material';
import { useThemeContext } from '../../context/ThemeContext';
import styles from '../students/landing/HomePage.module.css';

const roles = [
  {
    id: 'student',
    title: 'Student',
    Icon: SchoolIcon,
    description: 'Access placement opportunities and track your applications.',
    loginPath: '/student/login',
    signupPath: '/student/signup',
    accent: '#0D7377',
  },
  {
    id: 'cds',
    title: 'CDS Member',
    Icon: BusinessCenterIcon,
    description: 'Manage drives, review applications, and coordinate recruitment.',
    loginPath: '/cdc/login',
    signupPath: '/cdc/signup',
    accent: '#2E86AB',
  },
  {
    id: 'director',
    title: 'CDS Director',
    Icon: AdminIcon,
    description: 'Oversee drives and approve placement and meeting submissions.',
    loginPath: '/director/login',
    signupPath: '/director/signup',
    accent: '#C4A35A',
  },
  {
    id: 'counselor',
    title: 'Counselor',
    Icon: PsychologyIcon,
    description: 'Verify students and support placement readiness for counselees.',
    loginPath: '/counselor/login',
    signupPath: '/counselor/signup',
    accent: '#E07A5F',
  },
];

const SelectRolePage = () => {
  const navigate = useNavigate();
  const { mode, toggleTheme } = useThemeContext();

  useEffect(() => {
    document.body.classList.add('marketing-page');
    return () => document.body.classList.remove('marketing-page');
  }, []);

  return (
    <div className={styles.splitPage} style={{ gridTemplateColumns: '1fr' }}>
      <section className={styles.actionPane} style={{ borderLeft: 0, maxWidth: 920, margin: '0 auto', width: '100%' }}>
        <div className={styles.actionTop}>
          <Tooltip title={mode === 'dark' ? 'Light mode' : 'Dark mode'}>
            <IconButton onClick={toggleTheme} size="small" aria-label="Toggle theme">
              {mode === 'dark' ? <LightModeIcon /> : <DarkModeIcon />}
            </IconButton>
          </Tooltip>
        </div>

        <div className={styles.actionBody} style={{ maxWidth: 720 }}>
          <img src={`${import.meta.env.BASE_URL}hirehub-logo.png`} alt="VVIT HireHub" className={styles.actionLogo} />
          <p className={styles.welcomeEyebrow}>VVIT Placement Portal</p>
          <h1 className={styles.welcomeTitle}>Select your role</h1>
          <p className={styles.welcomeText}>
            Continue into the HireHub workspace that matches how you support campus placements.
          </p>

          <div className={styles.rolePickGrid}>
            {roles.map((role, index) => {
              const Icon = role.Icon;
              return (
                <article
                  key={role.id}
                  className={styles.rolePickCard}
                  style={{
                    '--role-accent': role.accent,
                    animationDelay: `${0.15 + index * 0.08}s`,
                  }}
                >
                  <div className={styles.rolePickIcon}>
                    <Icon sx={{ fontSize: 22 }} />
                  </div>
                  <h3>{role.title}</h3>
                  <p>{role.description}</p>
                  <div className={styles.rolePickActions}>
                    <button
                      type="button"
                      className={styles.roleLogin}
                      onClick={() => navigate(role.loginPath)}
                    >
                      Login
                    </button>
                    <button
                      type="button"
                      className={styles.roleSignup}
                      onClick={() => navigate(role.signupPath)}
                    >
                      Sign up
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          <p className={styles.actionFootnote}>
            <button type="button" className={styles.textLink} onClick={() => navigate('/')}>
              Back to homepage
            </button>
          </p>
        </div>

        <footer className={styles.actionFooter}>
          <span>© {new Date().getFullYear()} HireHub | VVIT</span>
          <span>Precision in Placement. Excellence in Careers.</span>
        </footer>
      </section>
    </div>
  );
};

export default SelectRolePage;
