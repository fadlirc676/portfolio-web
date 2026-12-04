import { StrictMode, Suspense, lazy, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import * as Dialog from '@radix-ui/react-dialog';
import { ArrowUpRight, Briefcase, Braces, Check, ChevronRight, Gamepad2, Home, Menu, Sparkles, X } from 'lucide-react';
import { loadPortfolio, errorMessage, readServerPortfolio } from './data';
import { demoMode, staticMode } from './runtime';
import { defaultProfile } from './model';
import { ExternalLink, Mark, Notice } from './ui';
import { ArchivePage, CareerPage, EngineeringPage, HomePage, isInteractive, ProjectPage } from './PortfolioPages';
import type { TwinLaunch } from './AiTwin';
import { usePublicMetadata } from './seo';
import './style.css';
import './editorial.css';

const Admin = lazy(() => import('./Admin'));
const AiTwin = lazy(() => import('./AiTwin'));
const destinations = [
  { to: '/', label: 'Beranda', Icon: Home },
  { to: '/engineering', label: 'Engineering', Icon: Braces },
  { to: '/xr-game', label: 'XR & Game', Icon: Gamepad2 },
  { to: '/experience', label: 'Experience', Icon: Briefcase },
];

function MobileNavigation({ section, inProject }: { section: string; inProject: boolean }) {
  const [open, setOpen] = useState(false);
  const focusAfterClose = useRef<'main' | 'dock' | null>(null);

  useEffect(() => {
    if (!open) return;
    const desktop = window.matchMedia('(width > 760px)');
    function closeOnDesktop() {
      if (!desktop.matches) return;
      focusAfterClose.current = 'dock';
      setOpen(false);
    }
    desktop.addEventListener('change', closeOnDesktop);
    closeOnDesktop();
    return () => desktop.removeEventListener('change', closeOnDesktop);
  }, [open]);

  return <Dialog.Root open={open} onOpenChange={setOpen}>
    <Dialog.Trigger className="portfolio-menu-trigger"><Menu size={20} aria-hidden="true"/><span>Menu</span></Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Overlay className="dialog-overlay portfolio-menu-overlay"/>
      <Dialog.Content className="portfolio-menu-panel" aria-describedby={undefined} onCloseAutoFocus={event => {
        const destination = focusAfterClose.current;
        focusAfterClose.current = null;
        if (!destination) return;
        event.preventDefault();
        const target = destination === 'main'
          ? document.getElementById('main')
          : document.querySelector<HTMLElement>('.portfolio-dock a[aria-current]') ??
            document.querySelector<HTMLElement>('.portfolio-dock a');
        target?.focus({ preventScroll: true });
      }}>
        <div className="portfolio-menu-heading">
          <Dialog.Title>Menu portfolio</Dialog.Title>
          <Dialog.Close className="portfolio-menu-close" aria-label="Tutup menu"><X size={20} aria-hidden="true"/></Dialog.Close>
        </div>
        <nav aria-label="Navigasi utama">
          {destinations.map(({ to, label, Icon }) => {
            const current = section === to;
            const Indicator = current ? Check : ChevronRight;
            return <Link key={to} to={to} aria-current={current ? (inProject ? 'location' : 'page') : undefined}
              onClick={event => {
                if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                focusAfterClose.current = 'main';
                setOpen(false);
              }}>
              <span className="portfolio-menu-icon"><Icon size={19} aria-hidden="true"/></span>
              <span>{label}</span>
              <Indicator size={17} aria-hidden="true"/>
            </Link>;
          })}
        </nav>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}

function ScrollReset({ ready }: { ready: boolean }) {
  const { pathname, hash } = useLocation();
  const previousPath = useRef(pathname);
  useEffect(() => {
    if (!ready) return;
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      target?.scrollIntoView();
      if (hash === '#main') target?.focus({ preventScroll: true });
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' });
      if (previousPath.current !== pathname) document.getElementById('main')?.focus({ preventScroll: true });
    }
    previousPath.current = pathname;
  }, [pathname, hash, ready]);
  return null;
}

function PortfolioApp() {
  const [initialData] = useState(readServerPortfolio);
  const [data, setData] = useState<Awaited<ReturnType<typeof loadPortfolio>> | undefined>(initialData);
  const [error, setError] = useState('');
  const [twinLaunch, setTwinLaunch] = useState<TwinLaunch | null>(null);
  const location = useLocation();
  usePublicMetadata(location.pathname, data);

  function openTwin(trigger: HTMLButtonElement, question?: string) {
    setTwinLaunch({ trigger, question });
  }

  useEffect(() => {
    if (initialData) return;
    let active = true;
    loadPortfolio().then(value => { if (active) setData(value); }).catch(value => {
      if (active) setError(errorMessage(value));
    });
    return () => { active = false; };
  }, [initialData]);

  if (location.pathname === '/experience' && location.hash === '#about') {
    return <Navigate replace to="/#about"/>;
  }
  if (location.pathname === '/' && ['#experience', '#contact'].includes(location.hash)) {
    return <Navigate replace to={`/experience${location.hash === '#experience' ? '' : location.hash}`}/>;
  }

  const profile = data?.profile ?? defaultProfile;
  const project = location.pathname.startsWith('/projects/')
    ? data?.projects.find(entry => location.pathname === `/projects/${entry.id}`)
    : undefined;
  const section = project ? (isInteractive(project) ? '/xr-game' : '/engineering') : location.pathname;
  const activeDestination = destinations.findIndex(destination => destination.to === section);
  return <div className="portfolio-site">
    <ScrollReset ready={!!data}/>
    <a href="#main" className="skip-link">Lewati ke konten</a>
    {demoMode && <div className="demo-banner">Preview lokal <Link to="/admin">Admin <ArrowUpRight size={12}/></Link></div>}
    <div className="portfolio-bar"><header className="portfolio-header">
      <NavLink to="/" end className="brand" aria-label="Beranda"><Mark/><span>{profile.name.split(' ').slice(0, 2).join(' ')}</span></NavLink>
      <nav className="portfolio-dock" aria-label="Navigasi utama" data-active={activeDestination}>
        <div className="dock-cursor" aria-hidden="true"/>
        {destinations.map(({ to, label, Icon }) => <Link key={to} to={to} aria-current={section === to ? (project ? 'location' : 'page') : undefined}>
          <Icon size={16} aria-hidden="true"/><span>{label}</span>
        </Link>)}
      </nav>
      {staticMode ? <Link to="/experience#contact" className="portfolio-ask">
        <span>Kontak <ArrowUpRight size={15} aria-hidden="true"/></span>
      </Link> : <button type="button" className="portfolio-ask" aria-haspopup="dialog" onClick={event => openTwin(event.currentTarget)}>
        <span><Sparkles size={15} aria-hidden="true"/> AI Twin</span>
      </button>}
      <MobileNavigation section={section} inProject={!!project}/>
    </header><span className="portfolio-progress" aria-hidden="true"/></div>

    {data ? <Routes>
      <Route path="/" element={<HomePage profile={profile} projects={data.projects} cvUrl={data.cvUrl} onAsk={openTwin}/>}/>
      <Route path="/engineering" element={<EngineeringPage projects={data.projects}/>}/>
      <Route path="/xr-game" element={<ArchivePage projects={data.projects}/>}/>
      <Route path="/experience" element={<CareerPage profile={profile} experiences={data.experiences} cvUrl={data.cvUrl}/>}/>
      <Route path="/projects/:id" element={<ProjectPage projects={data.projects}/>}/>
      <Route path="*" element={<main id="main" tabIndex={-1} className="page-container state-page"><h1>Halaman tidak ditemukan.</h1><Link to="/" className="button">Kembali ke beranda</Link></main>}/>
    </Routes> : <main id="main" tabIndex={-1} className="page-container state-page">
      {error ? <><h1>Portfolio belum tersedia</h1><Notice error>{error}</Notice><button className="button" onClick={() => window.location.reload()}>Coba lagi</button></> :
        <p role="status">Memuat portfolio…</p>}
    </main>}

    <footer className="portfolio-footer">
      <span>{profile.name} · {new Date().getFullYear()}</span>
      <div>
        <ExternalLink href={profile.githubUrl}>GitHub <ArrowUpRight size={13}/></ExternalLink>
        <ExternalLink href={profile.linkedinUrl}>LinkedIn <ArrowUpRight size={13}/></ExternalLink>
        <Link to="/experience#contact">Kontak</Link>
        {!staticMode && <Link to="/admin">Admin</Link>}
      </div>
    </footer>
    {!staticMode && <Suspense fallback={null}><AiTwin launch={twinLaunch} onClose={() => setTwinLaunch(null)}/></Suspense>}
  </div>;
}

createRoot(document.getElementById('root')!).render(<StrictMode>
  <BrowserRouter>
    <Suspense fallback={<p role="status">Memuat…</p>}>
      <Routes>
        <Route path="/admin/*" element={staticMode ? <Navigate replace to="/"/> : <Admin/>}/>
        <Route path="*" element={<PortfolioApp/>}/>
      </Routes>
    </Suspense>
  </BrowserRouter>
</StrictMode>);
