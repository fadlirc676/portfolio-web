import type { Experience } from './model';
export function monthLabel(value: string) { if (!value) return 'Sekarang'; return value.slice(0, 4); } // Hanya tahun: bulan belum diketahui.
export default function ExperienceSection({ items }: { items: Experience[] }) {
  if (!items.length) return null;
  return <section id="experience" className="experience-section page-container"><div className="section-heading"><div><h2>Riwayat kerja</h2></div></div><div className="experience-timeline">{items.filter(e => e.published).map(e => <article className="experience-item" key={e.id}><div className="experience-date"><span className="timeline-dot"/>{monthLabel(e.start)} — {monthLabel(e.end)}{!e.end && <small>Saat ini</small>}</div><div><h3>{e.role}</h3><p className="experience-company">{e.company}</p>{e.location && <p className="experience-location">{e.location}</p>}<ul>{e.details.split('\n').filter(Boolean).map((line, i) => <li key={i}>{line}</li>)}</ul></div></article>)}</div></section>;
}
