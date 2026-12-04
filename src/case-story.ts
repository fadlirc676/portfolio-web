export type CaseSection = { heading: string; paragraphs: string[] };

const legacyHeadings = new Set(['Konteks', 'Implementasi', 'Fokus engineering', 'Periode', 'Peran', 'Kontribusi', 'Tentang proyek', 'Kolaborasi']);

export function caseSections(details: string): CaseSection[] {
  const sections: CaseSection[] = [];
  let explicit = false;
  for (const block of details.replaceAll('\r\n', '\n').trim().split(/\n[\t\n ]*\n/)) {
    if (!block.trim()) continue;
    const [first, ...rest] = block.split('\n');
    const heading = first.trim();
    const body = rest.join('\n').trim();
    const custom = heading.startsWith('## ') && heading.slice(3).trim();
    if (custom || (!explicit && legacyHeadings.has(heading) && body)) {
      explicit ||= Boolean(custom);
      sections.push({ heading: custom || heading, paragraphs: body ? [body] : [] });
    } else {
      const previous = sections.at(-1);
      if (previous) previous.paragraphs.push(block.trim());
      else sections.push({ heading: 'Tentang proyek', paragraphs: [block.trim()] });
    }
  }
  return sections;
}
