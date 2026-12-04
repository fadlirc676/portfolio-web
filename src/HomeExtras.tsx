import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight, Brain, ShieldCheck, Compass, Gamepad2, Globe, GraduationCap, Hammer, MessageCircle, Rocket, Search, Smartphone,
} from 'lucide-react';
import type { Project } from './model';
import { initialExperience } from './experience';
import './extras.css';

/** Menambahkan kelas `is-visible` ketika elemen `.x-reveal` masuk layar. */
export function useReveal() {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const scope = root.current;
    if (!scope) return;
    const items = Array.from(scope.querySelectorAll<HTMLElement>('.x-reveal'));
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      items.forEach(item => item.classList.add('is-visible'));
      return;
    }
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('is-visible'); observer.unobserve(entry.target); }
    }), { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });
    items.forEach(item => observer.observe(item));
    return () => observer.disconnect();
  }, []);
  return root;
}

function yearsSince(month: string) {
  const year = Number(month.slice(0, 4));
  return Number.isFinite(year) && year > 1990 ? Math.max(1, new Date().getFullYear() - year) : 0;
}

export function StatsBand({ projects }: { projects: Project[] }) {
  const published = projects.filter(project => project.published);
  const tech = new Set(published.flatMap(project => project.tags.map(tag => tag.toLowerCase())));
  const earliest = initialExperience.map(entry => entry.start).filter(Boolean).sort()[0] ?? '';
  const stats = [
    { value: published.length, suffix: '', label: 'Proyek dipublikasikan' },
    { value: yearsSince(earliest), suffix: '+', label: 'Tahun berkarya' },
    { value: tech.size, suffix: '', label: 'Teknologi dipakai' },
    { value: 4, suffix: '', label: 'Bidang: AI, web, mobile, security' },
  ].filter(stat => stat.value > 0);

  return <section className="x-stats portfolio-wrap" aria-label="Ringkasan angka">
    {stats.map((stat, index) => <div className="x-stat x-reveal" style={{ ['--i' as string]: index }} key={stat.label}>
      <strong>{stat.value}{stat.suffix}</strong>
      <span>{stat.label}</span>
    </div>)}
  </section>;
}

const services = [
  { Icon: Brain, title: 'Integrasi AI', text: 'Chatbot berbasis dokumen (RAG), otomasi alur kerja dengan LLM, dan fitur AI yang ditempel ke produk yang sudah ada.', tags: ['LLM', 'RAG', 'Python'] },
  { Icon: Globe, title: 'Aplikasi web', text: 'Dari landing page sampai dashboard internal: cepat, responsif, dan mudah dikelola lewat panel admin.', tags: ['React', 'TypeScript', 'Node.js'] },
  { Icon: Smartphone, title: 'Aplikasi mobile', text: 'Aplikasi Android dan iOS yang tetap nyaman dipakai di HP kelas menengah dan koneksi yang tidak stabil.', tags: ['Flutter', 'Firebase'] },
  { Icon: ShieldCheck, title: 'Cyber security', text: 'Audit keamanan aplikasi web berbasis OWASP, hardening server, monitoring log, dan deteksi ancaman dengan machine learning.', tags: ['OWASP', 'Wazuh', 'ML'] },
  { Icon: Gamepad2, title: 'Game & XR', text: 'Game edukasi dan simulasi VR/AR untuk pelatihan, pembelajaran, dan pengenalan produk.', tags: ['Unity', 'C#', 'XR'] },
];

export function ServicesSection() {
  return <section className="x-section portfolio-wrap" aria-labelledby="services-title">
    <header className="x-heading x-reveal">
      <p className="x-kicker">Layanan</p>
      <h2 id="services-title">Yang bisa saya bantu<span>.</span></h2>
      <p>Saya terbiasa memegang proyek dari ide sampai rilis, jadi Anda cukup berbicara dengan satu orang untuk desain, pengembangan, dan deploy.</p>
    </header>
    <div className="x-service-grid">
      {services.map(({ Icon, title, text, tags }, index) => <article className="x-card x-reveal" style={{ ['--i' as string]: index }} key={title}>
        <span className="x-card-icon"><Icon size={22} aria-hidden="true"/></span>
        <h3>{title}</h3>
        <p>{text}</p>
        <ul className="x-chips">{tags.map(tag => <li key={tag}>{tag}</li>)}</ul>
      </article>)}
    </div>
  </section>;
}

const stackGroups = [
  { name: 'AI & data', items: ['Python', 'FastAPI', 'LangChain', 'OpenAI API', 'Claude API', 'pgvector', 'Pandas'] },
  { name: 'Web', items: ['React', 'TypeScript', 'Next.js', 'Vite', 'Node.js', 'Go', 'Tailwind CSS'] },
  { name: 'Mobile & game', items: ['Flutter', 'Dart', 'Firebase', 'Unity', 'C#', 'AR Foundation'] },
  { name: 'Security', items: ['OWASP ZAP', 'Burp Suite', 'Wireshark', 'Nmap', 'Wazuh', 'Zeek', 'Kali Linux'] },
  { name: 'Tools', items: ['Git', 'Docker', 'Vercel', 'PostgreSQL', 'Figma', 'Cursor', 'LaTeX'] },
];

export function TechStack() {
  const all = stackGroups.flatMap(group => group.items);
  return <section className="x-section x-stack" aria-labelledby="stack-title">
    <div className="portfolio-wrap">
      <header className="x-heading x-reveal">
        <p className="x-kicker">Tech stack</p>
        <h2 id="stack-title">Alat yang saya pakai<span>.</span></h2>
      </header>
    </div>
    <div className="x-marquee" aria-hidden="true">
      <div className="x-marquee-track">{[...all, ...all].map((item, index) => <span key={index}>{item}</span>)}</div>
    </div>
    <div className="portfolio-wrap x-stack-grid">
      {stackGroups.map((group, index) => <div className="x-stack-group x-reveal" style={{ ['--i' as string]: index }} key={group.name}>
        <h3>{group.name}</h3>
        <ul className="x-chips">{group.items.map(item => <li key={item}>{item}</li>)}</ul>
      </div>)}
    </div>
  </section>;
}

const steps = [
  { Icon: Search, title: 'Pahami masalah', text: 'Diskusi singkat untuk memetakan tujuan, pengguna, dan batasan. Hasilnya: ruang lingkup yang jelas.' },
  { Icon: Compass, title: 'Rancang', text: 'Alur pengguna, wireframe, dan pilihan teknologi disepakati sebelum menulis kode.' },
  { Icon: Hammer, title: 'Bangun bertahap', text: 'Pengembangan per sprint dengan demo rutin, jadi Anda bisa memberi masukan sejak awal.' },
  { Icon: Rocket, title: 'Rilis & rawat', text: 'Deploy, dokumentasi, serah terima, dan pendampingan setelah aplikasi dipakai.' },
];

export function ProcessSection() {
  return <section className="x-section portfolio-wrap" aria-labelledby="process-title">
    <header className="x-heading x-reveal">
      <p className="x-kicker">Cara kerja</p>
      <h2 id="process-title">Dari ide sampai rilis<span>.</span></h2>
      <p>Pengalaman sebagai project manager membuat setiap proyek berjalan dengan tahapan dan komunikasi yang jelas.</p>
    </header>
    <ol className="x-steps">
      {steps.map(({ Icon, title, text }, index) => <li className="x-step x-reveal" style={{ ['--i' as string]: index }} key={title}>
        <span className="x-step-num">0{index + 1}</span>
        <Icon size={22} aria-hidden="true"/>
        <h3>{title}</h3>
        <p>{text}</p>
      </li>)}
    </ol>
  </section>;
}

const education = [
  { school: 'Universitas Gadjah Mada', degree: 'S2 Ilmu Komputer — Cyber Security', status: 'Sedang berjalan',
    text: 'Fokus pada keamanan siber: deteksi intrusi, keamanan aplikasi web, analisis malware dasar, dan penerapan machine learning untuk deteksi ancaman.' },
  { school: 'Universitas Ahmad Dahlan', degree: 'S1 Informatika', status: 'Lulus',
    text: 'Dasar rekayasa perangkat lunak, pemrograman web dan mobile, serta pengembangan game dan multimedia.' },
];

const interests = ['Deteksi intrusi berbasis machine learning', 'Keamanan aplikasi web (OWASP)', 'Deteksi phishing', 'Keamanan sistem AI & LLM', 'Retrieval-augmented generation'];

export function EducationSection() {
  return <section className="x-section portfolio-wrap" aria-labelledby="edu-title">
    <header className="x-heading x-reveal">
      <p className="x-kicker">Pendidikan</p>
      <h2 id="edu-title">Belajar terus<span>.</span></h2>
    </header>
    <div className="x-edu">
      <ol className="x-timeline">
        {education.map((entry, index) => <li className="x-reveal" style={{ ['--i' as string]: index }} key={entry.school}>
          <span className="x-timeline-dot"><GraduationCap size={16} aria-hidden="true"/></span>
          <p className="x-timeline-meta">{entry.status}</p>
          <h3>{entry.degree}</h3>
          <p className="x-timeline-school">{entry.school}</p>
          <p>{entry.text}</p>
        </li>)}
      </ol>
      <aside className="x-card x-interests x-reveal">
        <h3>Minat riset</h3>
        <ul>{interests.map(item => <li key={item}>{item}</li>)}</ul>
      </aside>
    </div>
  </section>;
}

export function CtaBanner({ whatsapp, email }: { whatsapp: string; email: string }) {
  return <section className="x-cta portfolio-wrap x-reveal" aria-labelledby="cta-title">
    <div>
      <p className="x-kicker">Punya ide proyek?</p>
      <h2 id="cta-title">Mari wujudkan bersama.</h2>
      <p>Ceritakan kebutuhan Anda, saya balas dengan gambaran solusi dan langkah awal.</p>
    </div>
    <div className="x-cta-actions">
      {whatsapp && <a className="x-btn x-btn-primary" href={whatsapp} target="_blank" rel="noopener noreferrer">
        <MessageCircle size={18} aria-hidden="true"/> Chat WhatsApp
      </a>}
      {email && <a className="x-btn" href={`mailto:${email}`}>Kirim email <ArrowUpRight size={16} aria-hidden="true"/></a>}
      <Link className="x-btn" to="/engineering">Lihat proyek <ArrowUpRight size={16} aria-hidden="true"/></Link>
    </div>
  </section>;
}
