import { caseSections } from './case-story';

export default function ProjectStory({ details, preview = false }: { details: string; preview?: boolean }) {
  const sections = caseSections(details);
  if (!sections.length) return null;

  return <div className="case-reading">
    {!preview && sections.length > 1 && <nav aria-label="Isi studi kasus" className="case-contents">
      <p>Isi studi kasus</p>
      {sections.map((section, index) => <a key={index} href={`#case-section-${index}`}>{section.heading}</a>)}
    </nav>}
    <div className="case-story">
      {sections.map((section, index) => <section id={preview ? undefined : `case-section-${index}`} key={index} className="case-section">
        <h2>{section.heading}</h2>
        {section.paragraphs.map((paragraph, paragraphIndex) => <p className="project-prose" key={paragraphIndex}>{paragraph}</p>)}
      </section>)}
    </div>
  </div>;
}
