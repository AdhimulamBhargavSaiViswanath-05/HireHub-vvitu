import { useEffect, useId, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  School as SchoolIcon,
  Groups as GroupsIcon,
  AdminPanelSettings as AdminIcon,
  Psychology as PsychologyIcon,
  Brightness4 as DarkModeIcon,
  Brightness7 as LightModeIcon,
  Hub as HubIcon,
  VerifiedUser as VerifiedIcon,
  Timeline as TimelineIcon,
  HelpOutline as HelpOutlineIcon,
} from '@mui/icons-material';
import { IconButton, Tooltip } from '@mui/material';
import { useThemeContext } from '../../../context/ThemeContext';
import styles from './HomePage.module.css';

const roles = [
  {
    id: 'student',
    title: 'Student',
    description: 'Browse drives, track applications, meetings, and training.',
    loginPath: '/student/login',
    signupPath: '/student/signup',
    accent: '#0D7377',
    Icon: SchoolIcon,
  },
  {
    id: 'cds',
    title: 'CDS Member',
    description: 'Publish drives, update meetings, and coordinate placement work.',
    loginPath: '/cdc/login',
    signupPath: '/cdc/signup',
    accent: '#2E86AB',
    Icon: GroupsIcon,
  },
  {
    id: 'director',
    title: 'CDS Director',
    description: 'Approve drives and meetings with a clear decision trail.',
    loginPath: '/director/login',
    signupPath: '/director/signup',
    accent: '#C4A35A',
    Icon: AdminIcon,
  },
  {
    id: 'counselor',
    title: 'Counselor',
    description: 'Verify students and support counselee placement readiness.',
    loginPath: '/counselor/login',
    signupPath: '/counselor/signup',
    accent: '#E07A5F',
    Icon: PsychologyIcon,
  },
];

const highlights = [
  {
    title: 'One placement hub',
    text: 'Students, CDS, directors, and counselors meet in a single workflow.',
    Icon: HubIcon,
  },
  {
    title: 'Clear role paths',
    text: 'Each role opens only the actions that matter for campus placements.',
    Icon: TimelineIcon,
  },
  {
    title: 'Trusted approvals',
    text: 'Counselor verification and director approvals keep every step accountable.',
    Icon: VerifiedIcon,
  },
];

function ConvergenceScene() {
  const uid = useId().replace(/:/g, '');

  /**
   * MetaQL-style: many soft lanes converge to one hub across the FULL viewport.
   * No thick logo arrows — those were getting hard-cut by the right panel fill.
   */
  const lanes = useMemo(
    () => [
      'M -20 40 C 180 60, 420 140, 780 210',
      'M -40 110 C 200 130, 460 170, 780 210',
      'M -30 180 C 220 190, 500 200, 780 210',
      'M -50 250 C 210 240, 520 220, 780 210',
      'M -20 320 C 240 290, 540 230, 780 210',
      'M -40 390 C 250 330, 560 240, 780 210',
      'M -30 460 C 280 360, 580 250, 780 210',
      'M -20 530 C 300 400, 600 260, 780 210',
      'M 60 590 C 340 470, 620 280, 780 210',
      'M 180 610 C 420 480, 640 290, 780 210',
      'M 320 620 C 500 470, 680 300, 780 210',
    ],
    []
  );

  return (
    <svg
      className={styles.convergenceSvg}
      viewBox="0 0 1000 600"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`hubGlow-${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
          <stop offset="40%" stopColor="#7dd3fc" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#0d7377" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`laneGrad-${uid}`} x1="0%" y1="50%" x2="100%" y2="50%">
          <stop offset="0%" stopColor="#94a3b8" stopOpacity="0.08" />
          <stop offset="45%" stopColor="#2e86ab" stopOpacity="0.45" />
          <stop offset="78%" stopColor="#0d7377" stopOpacity="0.75" />
          <stop offset="100%" stopColor="#c4a35a" stopOpacity="0.55" />
        </linearGradient>
        <filter id={`softGlow-${uid}`} x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {lanes.map((d, index) => (
        <g key={d}>
          <path
            d={d}
            className={styles.convergenceLine}
            style={{
              stroke: `url(#laneGrad-${uid})`,
              animationDelay: `${0.05 + index * 0.08}s`,
            }}
            fill="none"
            strokeWidth={index % 3 === 0 ? 1.8 : 1.15}
            strokeLinecap="round"
          />
          <circle r={index % 2 === 0 ? 2.6 : 2} className={styles.traveler} filter={`url(#softGlow-${uid})`}>
            <animateMotion
              dur={`${5.2 + index * 0.28}s`}
              repeatCount="indefinite"
              begin={`${0.35 + index * 0.18}s`}
              path={d}
            />
          </circle>
        </g>
      ))}

      <circle
        cx="780"
        cy="210"
        r="42"
        fill={`url(#hubGlow-${uid})`}
        className={styles.hubPulse}
        filter={`url(#softGlow-${uid})`}
      />
      <circle cx="780" cy="210" r="7" className={styles.hubCore} />
    </svg>
  );
}

const HomePage = () => {
  const navigate = useNavigate();
  const { mode, toggleTheme } = useThemeContext();

  useEffect(() => {
    document.body.classList.add('marketing-page');
    return () => document.body.classList.remove('marketing-page');
  }, []);

  return (
    <div className={styles.splitPage}>
      {/* Full-page layer so arrows are not clipped by the left column */}
      <div className={styles.convergenceLayer} aria-hidden="true">
        <ConvergenceScene />
      </div>

      <section className={styles.visualPane} aria-label="HireHub brand story">
        <div className={styles.visualBackdrop} />

        <div className={styles.visualContent}>
          <img
            src={`${import.meta.env.BASE_URL}hirehub-logo.png`}
            alt="VVIT HireHub"
            className={styles.heroLogo}
          />

          <h1 className={styles.visualHeadline}>
            <span className={styles.headlineSerif}>Precision in</span>{' '}
            <span className={styles.headlineBrand}>Placement</span>{' '}
            <span className={styles.headlineSerif}>Excellence in</span>{' '}
            <span className={styles.headlineBrand}>careers</span>
          </h1>

          <p className={styles.visualLead}>
            VVIT&apos;s portal for students, CDS teams, and counselors
            to manage drives, applications, meetings, and approvals.
          </p>

          <div className={styles.highlightGrid}>
            {highlights.map((item, index) => {
              const Icon = item.Icon;
              return (
                <article
                  key={item.title}
                  className={styles.highlightCard}
                  style={{ animationDelay: `${0.35 + index * 0.12}s` }}
                >
                  <Icon className={styles.highlightIcon} />
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className={styles.actionPane} aria-label="Choose your role">
        <div className={styles.actionTop}>
          <Tooltip title="Open User Guide">
            <IconButton
              size="small"
              aria-label="Open HireHub documentation"
              onClick={() => window.open('/docs', '_blank', 'noopener,noreferrer')}
            >
              <HelpOutlineIcon />
            </IconButton>
          </Tooltip>
          <Tooltip title={mode === 'dark' ? 'Light mode' : 'Dark mode'}>
            <IconButton onClick={toggleTheme} size="small" aria-label="Toggle theme">
              {mode === 'dark' ? <LightModeIcon /> : <DarkModeIcon />}
            </IconButton>
          </Tooltip>
        </div>

        <div className={styles.actionBody}>
          <img src={`${import.meta.env.BASE_URL}hirehub-logo.png`} alt="VVIT HireHub" className={styles.actionLogo} />
          <div className={styles.welcomeCluster}>
            <p className={styles.welcomeEyebrow}>VVIT Placement Portal</p>
            <h2 className={styles.welcomeTitle}>Welcome to HireHub</h2>
            <p className={styles.welcomeText}>
              Select your role to continue into the portal that matches your work.
            </p>
          </div>

          <div className={styles.rolePickGrid}>
            {roles.map((role, index) => {
              const Icon = role.Icon;
              return (
                <article
                  key={role.id}
                  className={styles.rolePickCard}
                  style={{
                    '--role-accent': role.accent,
                    animationDelay: `${0.2 + index * 0.08}s`,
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
            Prefer the classic chooser?{' '}
            <button type="button" className={styles.textLink} onClick={() => navigate('/select-role')}>
              Open role selection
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

export default HomePage;
