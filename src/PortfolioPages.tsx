import { useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, Braces, Briefcase, Code, Download, Gamepad2, Layers, Mail, MessageCircle, Play, ShieldCheck, Sparkles } from 'lucide-react';
import type { Experience, Profile, Project } from './model';
import { profilePortrait, projectCollection, safeImageUrl, sortProjects } from './model';
import { cn, ExternalLink, ProjectArt } from './ui';
import { demoMode, staticMode } from './runtime';
import ExperienceSection from './ExperienceSection';
import VideoPlayer from './VideoPlayer';
import { youtubeId } from './video';
import { twinPrompts } from './twin-prompts';
import { whatsappLink } from './contact';
import StagePortrait from './StagePortrait';
import ProjectGallery from './ProjectGallery';
import ProjectStory from './ProjectStory';
import { CtaBanner, EducationSection, ProcessSection, ServicesSection, StatsBand, TechStack, useReveal } from './HomeExtras';

export function isInteractive(project: Project) {
  return projectCollection(project) === 'xr-game';
}

function ProjectLink({ project }: { project: Project }) {
  return <Link className="portfolio-link" to={`/projects/${project.id}`}>Buka studi kasus <ArrowUpRight size={17} aria-hidden="true"/></Link>;
}

function FeaturedProjects({ projects }: { projects: Project[] }) {
  const strip = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [stopCount, setStopCount] = useState(1);

  function scrollStops(container: HTMLDivElement) {
    const cards = Array.from(container.querySelectorAll<HTMLElement>('.featured-card'));
    const end = container.scrollWidth - container.clientWidth;
    if (end <= 2) return [0];
    return [...new Set(cards.map(card => {
      const offset = card.offsetLeft - cards[0].offsetLeft;
      return offset >= end - 2 ? end : offset;
    }))];
  }

  function syncActive(container: HTMLDivElement) {
    const stops = scrollStops(container);
    if (!stops.length) return;
    setStopCount(stops.length);
    const left = container.scrollLeft;
    const nearest = stops.reduce((best, stop, index) =>
      Math.abs(stop - left) < Math.abs(stops[best] - left) ? index : best, 0);
    setActive(nearest);
  }

  function scrollTo(index: number, behavior: ScrollBehavior = 'auto') {
    const container = strip.current;
    if (!container) return;
    const stops = scrollStops(container);
    const left = stops[Math.min(index, stops.length - 1)];
    if (left !== undefined) container.scrollTo({ left, behavior });
  }

  useEffect(() => {
    const container = strip.current;
    if (!container) return;
    const observer = new ResizeObserver(() => syncActive(container));
    observer.observe(container);
    syncActive(container);
    return () => observer.disconnect();
  }, [projects.length]);

  return <section className="featured-projects" aria-labelledby="featured-title">
    <div className="featured-heading">
      <h3 id="featured-title">Proyek unggulan</h3>
      <div className="featured-controls">
        <span className={`featured-total${stopCount > 1 ? ' featured-total-wide' : ''}`}>{projects.length} proyek</span>
        {stopCount > 1 && <span className="featured-position" role="status">
          <span aria-hidden="true"><strong>{active + 1}</strong> / {projects.length}</span>
          <span className="sr-only">Proyek {active + 1} dari {projects.length}</span>
        </span>}
        {stopCount > 1 && <>
          <button type="button" aria-label="Proyek unggulan sebelumnya" aria-controls="featured-track" aria-disabled={active === 0} onClick={() => scrollTo(active - 1)}>
            <ArrowLeft size={18} aria-hidden="true"/>
          </button>
          <button type="button" aria-label="Proyek unggulan berikutnya" aria-controls="featured-track" aria-disabled={active === stopCount - 1} onClick={() => scrollTo(active + 1)}>
            <ArrowRight size={18} aria-hidden="true"/>
          </button>
        </>}
      </div>
    </div>
    <div id="featured-track" className="work-ribbon" ref={strip} onScroll={event => syncActive(event.currentTarget)}>
      {projects.map((project, index) => <Link className="featured-card" key={project.id} to={`/projects/${project.id}`}
        data-current={index === active}
        onFocus={event => {
          if (event.currentTarget.matches(':focus-visible')) scrollTo(index, 'instant');
        }}>
        <div className="featured-art" aria-hidden="true"><ProjectArt project={project} compact/></div>
        <span>{project.title}<ArrowUpRight size={17} aria-hidden="true"/></span>
      </Link>)}
    </div>
  </section>;
}

function ContactActions({ whatsapp, cvUrl }: { whatsapp: string; cvUrl: string }) {
  if (!whatsapp && !cvUrl) return null;
  return <div className="contact-actions">
    {whatsapp && <a className="contact-action contact-action-primary" href={whatsapp} target="_blank" rel="noopener noreferrer">
      <MessageCircle size={18} aria-hidden="true"/> WhatsApp <ArrowUpRight size={15} aria-hidden="true"/>
    </a>}
    {cvUrl && <a className="contact-action" href={cvUrl} download="CV-Portfolio.pdf">
      <Download size={18} aria-hidden="true"/> Unduh CV
    </a>}
  </div>;
}

const aboutDomains = [
  { Icon: Sparkles, name: 'AI-assisted development', tools: ['Claude', 'ChatGPT', 'Gemini', 'Kimi', 'Cursor', 'Antigravity'] },
  { Icon: Code, name: 'Web & mobile', tools: ['React', 'TypeScript', 'Node.js', 'Go', 'Flutter', 'Firebase'] },
  { Icon: ShieldCheck, name: 'Cyber security', tools: ['OWASP', 'Burp Suite', 'Wireshark', 'Wazuh', 'Zeek'] },
  { Icon: Gamepad2, name: 'Game & XR', tools: ['Unity', 'C#', 'AR Foundation', 'XR Toolkit'] },
  { Icon: Layers, name: 'Publikasi ilmiah', tools: ['LaTeX', 'Overleaf', 'OJS', 'Crossref'] },
];

function AboutSection({ profile }: { profile: Profile }) {
  return <section className="home-about" id="about" aria-labelledby="about-title">
    <div className="portfolio-wrap home-about-layout">
      <div className="home-about-copy">
        <h2 id="about-title">Tentang saya<span aria-hidden="true">.</span></h2>
        <div className="home-about-bio">
          <p className="about-lead">{profile.intro}</p>
          <div className="about-bio">
            {profile.about.trim().split(/\r?\n\s*\r?\n/).map((paragraph, index) => <p key={index}>{paragraph}</p>)}
          </div>
          <Link to="/experience" className="portfolio-link">Lihat riwayat kerja <ArrowUpRight size={17} aria-hidden="true"/></Link>
        </div>
      </div>
      <figure className="about-portrait">
        <img src={profilePortrait} alt={`Potret ${profile.name}`} width={854} height={1280} loading="lazy" decoding="async"/>
      </figure>
      <section className="about-footprint" aria-labelledby="about-focus-title">
        <h3 id="about-focus-title">Fokus teknis</h3>
        <div className="about-domains">
          {aboutDomains.map(({ Icon, name, tools }) => <div className="about-domain" key={name}>
            <h4><Icon size={21} aria-hidden="true"/>{name}</h4>
            <ul className="about-tools">{tools.map(tool => <li key={tool}>{tool}</li>)}</ul>
          </div>)}
        </div>
      </section>
    </div>
  </section>;
}

export function HomePage({ profile, projects, cvUrl, onAsk }: {
  profile: Profile;
  projects: Project[];
  cvUrl: string;
  onAsk: (trigger: HTMLButtonElement, question?: string) => void;
}) {
  const shortName = profile.name.trim().split(/\s+/).slice(0, 2).join(' ');
  const surname = profile.name.trim().split(/\s+/).slice(2).join(' ');
  const portrait = safeImageUrl(profile.photoUrl) || (demoMode && profile.photoUrl.startsWith('data:image/') ? profile.photoUrl : '');
  const engineering = projects.filter(project => !isInteractive(project));
  const interactive = projects.filter(isInteractive);
  const previews = sortProjects(projects.filter(project => project.published && project.featured));
  const headline = profile.headline.split(/\r?\n/).filter(line => line.trim());
  const whatsapp = whatsappLink(profile.whatsAppNumber ?? '', profile.whatsAppMessage ?? '');
  const revealRoot = useReveal();

  return <main id="main" tabIndex={-1} className="portfolio-home" ref={revealRoot}>
    <section className="portfolio-stage" aria-labelledby="portfolio-name">
      <span className="stage-orbits" aria-hidden="true"><i/><i/></span>
      <div className="stage-metadata"><span>{profile.role}</span><span>{profile.location}</span></div>
      <h1 id="portfolio-name"><span className="stage-name">{shortName}</span>{surname && <> <span className="stage-surname">{surname}</span></>}</h1>
      {portrait && <StagePortrait src={portrait} name={profile.name}/>}
      <div className="stage-floor">
        <p className="stage-tagline">{headline.map((line, index) => <span key={index}>{line}{index < headline.length - 1 ? ' ' : ''}</span>)}</p>
        <a href="#work" className="stage-down">Jelajahi karya <ArrowDown size={17} aria-hidden="true"/></a>
      </div>
    </section>

    <StatsBand projects={projects}/>

    <AboutSection profile={profile}/>

    <ServicesSection/>

    <section id="work" className="portfolio-wrap home-paths" aria-labelledby="explore-title">
      <h2 id="explore-title">Jelajahi portfolio</h2>
      <div className="path-grid">
        <Link to="/engineering" className="path-entry"><Braces size={24} aria-hidden="true"/><div><h3>Engineering</h3><p>{engineering.length} proyek AI, web, mobile, dan security</p></div><ArrowUpRight size={20} aria-hidden="true"/></Link>
        <Link to="/xr-game" className="path-entry"><Gamepad2 size={24} aria-hidden="true"/><div><h3>XR &amp; Game</h3><p>{interactive.length} proyek interaktif dan simulasi</p></div><ArrowUpRight size={20} aria-hidden="true"/></Link>
        <Link to="/experience" className="path-entry"><Briefcase size={24} aria-hidden="true"/><div><h3>Experience</h3><p>Riwayat kerja dan kontak</p></div><ArrowUpRight size={20} aria-hidden="true"/></Link>
      </div>
      {!!previews.length && <FeaturedProjects projects={previews}/>}
    </section>

    <TechStack/>

    <ProcessSection/>

    <EducationSection/>

    <section className="portfolio-wrap home-paths" aria-label="AI Twin dan kontak">
      {!staticMode && <section className="home-twin" aria-labelledby="home-twin-title">
        <div className="home-twin-copy">
          <h2 id="home-twin-title">Tanya tentang saya</h2>
          <p>AI Twin bisa menjawab pertanyaan tentang pengalaman dan proyek di portfolio ini.</p>
          <button type="button" className="home-twin-start" aria-haspopup="dialog"
            onClick={event => onAsk(event.currentTarget)}>
            <MessageCircle size={17} aria-hidden="true"/> Mulai chat
          </button>
        </div>
        <ul className="home-twin-prompts" aria-label="Contoh pertanyaan">
          {twinPrompts.map(({ Icon, question }) => <li key={question}>
            <button type="button" aria-haspopup="dialog" onClick={event => onAsk(event.currentTarget, question)}>
              <Icon size={17} aria-hidden="true"/>
              <span>{question}</span>
              <ArrowUpRight size={15} aria-hidden="true"/>
            </button>
          </li>)}
        </ul>
      </section>}
      <section className="home-contact" aria-labelledby="home-contact-title">
        <h2 id="home-contact-title">Mari terhubung</h2>
        {whatsapp || cvUrl ? <ContactActions whatsapp={whatsapp} cvUrl={cvUrl}/> :
          <Link to="/experience#contact" className="contact-action">Lihat kontak <ArrowUpRight size={16} aria-hidden="true"/></Link>}
      </section>
    </section>

    <CtaBanner whatsapp={whatsapp} email={profile.email}/>
  </main>;
}

export function EngineeringPage({ projects }: { projects: Project[] }) {
  const engineering = projects.filter(project => !isInteractive(project));
  return <main id="main" tabIndex={-1} className="portfolio-wrap collection-page engineering-page">
    <header className="collection-heading">
      <h1>Engineering<span>.</span></h1>
      <p>{engineering.length} proyek AI, web, mobile, dan cyber security, dari rancangan API sampai aplikasi yang bisa digunakan.</p>
    </header>
    <div className="engineering-index">
      {engineering.map(project => <article className="engineering-entry" key={project.id}>
        <div className="engineering-copy">
          <p className="work-meta">{project.category}{project.year && ` / ${project.year}`}</p>
          <h2><Link to={`/projects/${project.id}`}>{project.title}</Link></h2>
          <p>{project.summary}</p>
          <div className="tags">{project.tags.map(tag => <span key={tag}>{tag}</span>)}</div>
          <ProjectLink project={project}/>
        </div>
        <div className="engineering-art reveal-on-scroll"><ProjectArt project={project}/></div>
      </article>)}
      {!engineering.length && <p>Belum ada proyek engineering yang dipublikasikan.</p>}
    </div>
  </main>;
}

export function ArchivePage({ projects }: { projects: Project[] }) {
  const archive = projects.filter(isInteractive);
  const [params, setParams] = useSearchParams();
  const selected = Math.max(0, archive.findIndex(project => project.id === params.get('project')));
  const project = archive[selected];
  const strip = useRef<HTMLDivElement>(null);
  const [playingId, setPlayingId] = useState('');
  const [direction, setDirection] = useState<'forward' | 'backward'>();
  const playing = !!project && playingId === project.id;

  function select(index: number) {
    const next = archive[index];
    if (!next || next.id === project?.id) return;
    setDirection(index > selected ? 'forward' : 'backward');
    setPlayingId('');
    setParams({ project: next.id }, { replace: true });
  }

  useEffect(() => {
    const container = strip.current;
    const item = container?.children[selected] as HTMLElement | undefined;
    if (!container || !item) return;
    container.scrollTo({ left: item.offsetLeft - (container.clientWidth - item.clientWidth) / 2 });
  }, [selected, project?.id]);

  return <main id="main" tabIndex={-1} className="archive-page">
    <div className="portfolio-wrap">
      <header className="collection-heading">
        <h1>XR &amp; Game<span>.</span></h1>
        <p>{archive.length} proyek, dari permainan edukasi sampai simulasi di VR dan mixed reality.</p>
      </header>
      {project ? <>
        <div className="archive-controls">
          <div className="archive-arrows">
            <button type="button" aria-label="Proyek sebelumnya" disabled={selected === 0} onClick={() => select(selected - 1)}><ArrowLeft size={19} aria-hidden="true"/></button>
            <button type="button" aria-label="Proyek berikutnya" disabled={selected === archive.length - 1} onClick={() => select(selected + 1)}><ArrowRight size={19} aria-hidden="true"/></button>
          </div>
          <p aria-live="polite">Proyek {selected + 1} dari {archive.length} <span className="sr-only">{project.title}</span></p>
          <a href="#archive-index">Daftar lengkap <ArrowDown size={15} aria-hidden="true"/></a>
        </div>
        <div className="archive-strip" ref={strip} role="group" aria-label="Pilih proyek">
          {archive.map((entry, index) => {
            const cover = safeImageUrl(entry.imageUrl);
            return <button key={entry.id} className={cn('archive-cover', entry.category === 'XR & simulation' && 'archive-cover-xr')} type="button" aria-pressed={index === selected} onClick={() => select(index)}>
              <span className="archive-cover-meta">{entry.year || (entry.category === 'XR & simulation' ? 'XR' : 'Game')}{entry.videoUrl && <Play size={13} aria-hidden="true"/>}</span>
              {cover && <img src={cover} alt="" loading="lazy"/>}
              <strong>{entry.title}</strong>
            </button>;
          })}
        </div>

        <section className="archive-stage" aria-label="Proyek terpilih" data-direction={direction}>
          <div className="archive-stage-art" id="archive-screen" data-playing={playing}>
            {playing && project.videoUrl ?
              <VideoPlayer key={project.id} url={project.videoUrl} title={project.title} startPlaying/> :
              <ProjectArt key={project.id} project={project}/>}
          </div>
          <div className="archive-stage-copy">
            <div className="archive-selection" key={project.id}><p className="work-meta">{project.category}{project.year && ` / ${project.year}`}</p>
              <h2>{project.title}</h2>
              <p>{project.summary}</p></div>
            <div className="archive-stage-actions">
              {project.videoUrl && youtubeId(project.videoUrl) &&
                <button type="button" className="archive-play" aria-controls="archive-screen" aria-expanded={playing} onClick={() => setPlayingId(playing ? '' : project.id)}>
                  {!playing && <Play size={16} aria-hidden="true"/>}{playing ? 'Tutup demo' : 'Putar demo'}
                </button>}
              <ProjectLink project={project}/>
            </div>
          </div>
        </section>

        <section id="archive-index" className="archive-index">
          <h2>Daftar proyek</h2>
          <ul>{archive.map(entry => <li key={entry.id}><Link to={`/projects/${entry.id}`}><strong>{entry.title}</strong><span>{entry.category}</span><ArrowUpRight size={17} aria-hidden="true"/></Link></li>)}</ul>
        </section>
      </> : <p>Belum ada proyek XR atau game yang dipublikasikan.</p>}
    </div>
  </main>;
}

export function CareerPage({ profile, experiences, cvUrl }: { profile: Profile; experiences: Experience[]; cvUrl: string }) {
  const whatsapp = whatsappLink(profile.whatsAppNumber ?? '', profile.whatsAppMessage ?? '');
  return <main id="main" tabIndex={-1} className="portfolio-wrap collection-page career-page">
    <header className="collection-heading">
      <h1>Experience<span>.</span></h1>
    </header>
    <div className="career-columns">
      <ExperienceSection items={experiences}/>
      <section id="contact" className="career-contact">
        <h2>Kontak</h2>
        {profile.available && <p>Terbuka untuk peluang dan kolaborasi</p>}
        <ContactActions whatsapp={whatsapp} cvUrl={cvUrl}/>
        <div className="contact-links">
          {profile.email && <a href={`mailto:${profile.email}`}><Mail size={16} aria-hidden="true"/>{profile.email}</a>}
          <ExternalLink href={profile.githubUrl}>GitHub <ArrowUpRight size={14} aria-hidden="true"/></ExternalLink>
          <ExternalLink href={profile.linkedinUrl}>LinkedIn <ArrowUpRight size={14} aria-hidden="true"/></ExternalLink>
        </div>
      </section>
    </div>
  </main>;
}

export function ProjectPage({ projects }: { projects: Project[] }) {
  const { id } = useParams();
  const project = projects.find(entry => entry.id === id);
  const interactive = !!project && isInteractive(project);
  const collection = interactive ? `/xr-game?project=${project.id}` : '/engineering';
  const related = projects.filter(entry => isInteractive(entry) === interactive);
  const next = related[related.findIndex(entry => entry.id === id) + 1];
  const hasVideo = !!project?.videoUrl && !!youtubeId(project.videoUrl);

  return <main id="main" tabIndex={-1} className="portfolio-wrap collection-page case-page">
    <Link to={collection} className="portfolio-link back-link">
      <ArrowLeft size={17} aria-hidden="true"/> {interactive ? 'Kembali ke XR & Game' : 'Kembali ke Engineering'}
    </Link>
    {!project ? <h1>Proyek tidak ditemukan</h1> : <>
      <header className="case-header">
        <div className="collection-heading">
          <p className="work-meta">{project.category}{project.year && ` / ${project.year}`}</p>
          <h1>{project.title}</h1>
          <p>{project.summary}</p>
        </div>
        <div className="case-facts">
          {!!project.tags.length && <><h2>Teknologi</h2><ul className="tags">{project.tags.map(tag => <li key={tag}>{tag}</li>)}</ul></>}
          <div className="case-links">
            {hasVideo && <a href="#case-demo" className="portfolio-link case-primary"><Play size={17} aria-hidden="true"/> Lihat demo video</a>}
            <ExternalLink href={project.demoUrl} className="portfolio-link case-primary">Live demo <ArrowUpRight size={17} aria-hidden="true"/></ExternalLink>
            <ExternalLink href={project.githubUrl} className={cn('portfolio-link', !hasVideo && !project.demoUrl && 'case-primary')}>Source code <ArrowUpRight size={17} aria-hidden="true"/></ExternalLink>
          </div>
        </div>
      </header>
      <ProjectGallery key={project.id} project={project} fallback={<div className="case-art reveal-on-scroll"><ProjectArt project={project}/></div>}/>
      {hasVideo && <div id="case-demo"><VideoPlayer key={project.id} url={project.videoUrl!} title={project.title}/></div>}
      <ProjectStory details={project.details.trim() || project.summary}/>
      {next && <Link className="case-next" to={`/projects/${next.id}`}><div><span>Proyek berikutnya</span><strong>{next.title}</strong></div><ArrowRight size={24} aria-hidden="true"/></Link>}
    </>}
  </main>;
}
