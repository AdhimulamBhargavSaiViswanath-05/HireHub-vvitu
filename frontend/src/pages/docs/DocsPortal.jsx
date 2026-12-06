import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import mermaid from 'mermaid';
import {
  Brightness4 as DarkModeIcon,
  Brightness7 as LightModeIcon,
} from '@mui/icons-material';
import { IconButton, Tooltip } from '@mui/material';
import { useThemeContext } from '../../context/ThemeContext';
import styles from './DocsPortal.module.css';

const DOC_FILES_BASE = `${import.meta.env.BASE_URL}doc-files`;

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-');
}

function flattenNav(nav) {
  const items = [];
  for (const section of nav?.sections || []) {
    for (const item of section.items || []) {
      items.push({ ...item, sectionLabel: section.label, sectionId: section.id });
    }
  }
  return items;
}

function findNavItem(nav, pathKey) {
  return flattenNav(nav).find((item) => item.path === pathKey) || null;
}

function cleanupMermaidArtifacts(renderId) {
  if (typeof document === 'undefined' || !renderId) return;
  document.getElementById(renderId)?.remove();
  document.getElementById(`d${renderId}`)?.remove();
  document.querySelectorAll('svg[id^="mermaid-"], svg[aria-roledescription="error"]').forEach((node) => {
    // Only remove orphaned error/helper SVGs left on <body>, not in-app charts
    if (node.parentElement === document.body) node.remove();
  });
}

let mermaidRenderChain = Promise.resolve();

function enqueueMermaidRender(task) {
  const next = mermaidRenderChain.then(task, task);
  mermaidRenderChain = next.catch(() => {});
  return next;
}

function MermaidBlock({ chart, dark }) {
  const ref = useRef(null);
  const reactId = useId().replace(/:/g, '');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setFailed(false);
    const source = String(chart || '').trim();
    if (!source) return undefined;

    const renderId = `hhmd${reactId}${dark ? 'd' : 'l'}`;

    enqueueMermaidRender(async () => {
      if (cancelled || !ref.current) return;
      ref.current.innerHTML = '';
      cleanupMermaidArtifacts(renderId);

      try {
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: 'loose',
          // Use "base" in dark mode — Mermaid's built-in "dark" theme can emit
          // duplicate error SVGs / unreadable node text on theme toggles.
          theme: dark ? 'base' : 'default',
          fontFamily: 'Sora, Inter, Segoe UI, sans-serif',
          themeVariables: dark
            ? {
                darkMode: true,
                background: '#111827',
                primaryColor: '#1e3a5f',
                primaryTextColor: '#f8fafc',
                primaryBorderColor: '#7dd3fc',
                secondaryColor: '#1e293b',
                secondaryTextColor: '#f8fafc',
                tertiaryColor: '#334155',
                tertiaryTextColor: '#f8fafc',
                lineColor: '#94a3b8',
                textColor: '#f8fafc',
                mainBkg: '#1e3a5f',
                nodeBorder: '#7dd3fc',
                clusterBkg: '#0f172a',
                clusterBorder: '#64748b',
                titleColor: '#f8fafc',
                edgeLabelBackground: '#111827',
                actorBkg: '#1e3a5f',
                actorTextColor: '#f8fafc',
                actorBorder: '#7dd3fc',
                signalColor: '#94a3b8',
                signalTextColor: '#f8fafc',
                labelBoxBkgColor: '#1e293b',
                labelTextColor: '#f8fafc',
                noteBkgColor: '#1e293b',
                noteTextColor: '#f8fafc',
              }
            : undefined,
        });

        const { svg } = await mermaid.render(renderId, source);
        cleanupMermaidArtifacts(renderId);

        if (cancelled || !ref.current) return;

        // Mermaid sometimes "succeeds" with an error diagram SVG
        if (/Syntax error in text/i.test(svg)) {
          setFailed(true);
          return;
        }

        ref.current.innerHTML = svg;
        const svgEl = ref.current.querySelector('svg');
        if (svgEl) {
          svgEl.style.maxWidth = '100%';
          svgEl.style.height = 'auto';
        }
      } catch (err) {
        console.error('Mermaid render failed', err);
        cleanupMermaidArtifacts(renderId);
        if (!cancelled) setFailed(true);
      }
    });

    return () => {
      cancelled = true;
      cleanupMermaidArtifacts(renderId);
    };
  }, [chart, dark, reactId]);

  if (failed) {
    return (
      <pre className={styles.mermaidFallback}>
        <code>{chart}</code>
      </pre>
    );
  }

  return <div className={styles.mermaid} ref={ref} />;
}

const DocsPortal = () => {
  const navigate = useNavigate();
  const { section, slug } = useParams();
  const { mode, toggleTheme } = useThemeContext();
  const [nav, setNav] = useState(null);
  const [markdown, setMarkdown] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toc, setToc] = useState([]);

  const pathKey = section && slug ? `${section}/${slug}` : '';
  const dark = mode === 'dark';

  useEffect(() => {
    document.body.classList.add('docs-portal-page');
    return () => document.body.classList.remove('docs-portal-page');
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${DOC_FILES_BASE}/nav.json`, { cache: 'no-cache' });
        if (!res.ok) throw new Error('Failed to load docs navigation');
        const data = await res.json();
        if (cancelled) return;
        setNav(data);
        if (!pathKey) {
          navigate(`/docs/${data.defaultPath}`, { replace: true });
        }
      } catch (err) {
        if (!cancelled) setError(err.message || 'Failed to load docs');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [navigate, pathKey]);

  useEffect(() => {
    if (!pathKey) return undefined;
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError('');
      try {
        const res = await fetch(`${DOC_FILES_BASE}/${pathKey}.md`, { cache: 'no-cache' });
        if (!res.ok) throw new Error('Document not found');
        const text = await res.text();
        if (cancelled) return;
        setMarkdown(text);
        const headings = [];
        for (const line of text.split('\n')) {
          const match = /^(#{2,3})\s+(.+)$/.exec(line.trim());
          if (!match) continue;
          headings.push({
            level: match[1].length,
            text: match[2].replace(/[#*_`]/g, '').trim(),
            id: slugify(match[2]),
          });
        }
        setToc(headings);
      } catch (err) {
        if (!cancelled) {
          setMarkdown('');
          setToc([]);
          setError(err.message || 'Failed to load document');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [pathKey]);

  const activeItem = useMemo(() => findNavItem(nav, pathKey), [nav, pathKey]);
  const fileLabel = pathKey ? `${pathKey.split('/').pop()}.md` : '';

  const markdownComponents = useMemo(
    () => ({
      h2: ({ children, ...props }) => {
        const text = Array.isArray(children) ? children.join('') : String(children ?? '');
        return (
          <h2 id={slugify(text)} {...props}>
            {children}
          </h2>
        );
      },
      h3: ({ children, ...props }) => {
        const text = Array.isArray(children) ? children.join('') : String(children ?? '');
        return (
          <h3 id={slugify(text)} {...props}>
            {children}
          </h3>
        );
      },
      a: ({ href = '', children, ...props }) => {
        if (href.endsWith('.md')) {
          const cleaned = href.replace(/^\.\.\//, '').replace(/^\.\//, '').replace(/\.md$/, '');
          const parts = cleaned.split('/');
          const target =
            parts.length >= 2
              ? `/docs/${parts[parts.length - 2]}/${parts[parts.length - 1]}`
              : `/docs/${pathKey.split('/')[0]}/${parts[0]}`;
          return (
            <Link to={target} {...props}>
              {children}
            </Link>
          );
        }
        return (
          <a href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noreferrer" {...props}>
            {children}
          </a>
        );
      },
      pre: ({ children }) => {
        const child = Array.isArray(children) ? children[0] : children;
        const className = child?.props?.className || '';
        if (String(className).includes('language-mermaid')) {
          return <>{children}</>;
        }
        return <pre>{children}</pre>;
      },
      code: ({ className, children, ...props }) => {
        const match = /language-(\w+)/.exec(className || '');
        const lang = match?.[1];
        const text = String(children ?? '').replace(/\n$/, '');
        if (lang === 'mermaid') {
          return <MermaidBlock chart={text} dark={dark} />;
        }
        const inline = !className;
        if (inline) {
          return (
            <code className={styles.inlineCode} {...props}>
              {children}
            </code>
          );
        }
        return (
          <code className={className} {...props}>
            {children}
          </code>
        );
      },
    }),
    [pathKey, dark]
  );

  return (
    <div className={`${styles.portal} ${dark ? styles.portalDark : ''}`}>
      <aside className={styles.sidebar}>
        <div className={styles.sidebarTop}>
          <div className={styles.brandRow}>
            <img src={`${import.meta.env.BASE_URL}hirehub-logo.png`} alt="HireHub" className={styles.brandLogo} />
            <div className={styles.brandTitle}>HireHub Docs</div>
          </div>
          <Tooltip title={dark ? 'Light mode' : 'Dark mode'}>
            <IconButton size="small" onClick={toggleTheme} aria-label="Toggle theme" className={styles.themeBtn}>
              {dark ? <LightModeIcon fontSize="small" /> : <DarkModeIcon fontSize="small" />}
            </IconButton>
          </Tooltip>
        </div>

        <a className={styles.backLink} href={import.meta.env.BASE_URL} target="_blank" rel="noreferrer">
          ← Back to app
        </a>

        <nav className={styles.nav} aria-label="Documentation">
          {(nav?.sections || []).map((group) => (
            <div key={group.id} className={styles.navGroup}>
              <div className={styles.navGroupLabel}>{group.label}</div>
              {group.items.map((item) => {
                const active = item.path === pathKey;
                return (
                  <Link
                    key={item.path}
                    to={`/docs/${item.path}`}
                    className={`${styles.navItem} ${active ? styles.navItemActive : ''}`}
                  >
                    {item.title}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
      </aside>

      <main className={styles.content}>
        <div className={styles.contentMeta}>
          <span>{fileLabel || 'Loading…'}</span>
          {activeItem?.sectionLabel ? <span>{activeItem.sectionLabel}</span> : null}
        </div>

        {loading ? <p className={styles.muted}>Loading document…</p> : null}
        {error ? <p className={styles.error}>{error}</p> : null}

        {!loading && !error ? (
          <article className={styles.markdown} key={`${pathKey}-${dark ? 'dark' : 'light'}`}>
            <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
              {markdown}
            </ReactMarkdown>
          </article>
        ) : null}
      </main>

      <aside className={styles.toc} aria-label="On this page">
        <div className={styles.tocLabel}>On this page</div>
        {toc.length === 0 ? (
          <p className={styles.muted}>No sections</p>
        ) : (
          <ul className={styles.tocList}>
            {toc.map((item) => (
              <li key={`${item.id}-${item.text}`} className={item.level === 3 ? styles.tocNested : undefined}>
                <a href={`#${item.id}`}>{item.text}</a>
              </li>
            ))}
          </ul>
        )}
      </aside>
    </div>
  );
};

export default DocsPortal;
