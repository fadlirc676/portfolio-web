import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { caseSections } from './case-story';

type DraftSection = { id: string; heading: string; body: string };

export default function CaseStoryEditor({ initialDetails, onChange }: { initialDetails: string; onChange: (details: string) => void }) {
  const [sections, setSections] = useState<DraftSection[]>(() => caseSections(initialDetails).map(section => ({
    id: crypto.randomUUID(), heading: section.heading, body: section.paragraphs.join('\n\n'),
  })));
  const headingInputs = useRef(new Map<string, HTMLInputElement>());

  function change(next: DraftSection[]) {
    setSections(next);
    onChange(next.flatMap(({ heading, body }) => {
      if (!heading.trim() && !body.trim()) return [];
      return [`## ${heading.trim() || 'Tentang proyek'}\n${body.trim()}`];
    }).join('\n\n'));
  }

  function move(index: number, step: number) {
    const next = [...sections];
    [next[index], next[index + step]] = [next[index + step], next[index]];
    change(next);
  }

  function add() {
    const id = crypto.randomUUID();
    change([...sections, { id, heading: '', body: '' }]);
    requestAnimationFrame(() => headingInputs.current.get(id)?.focus());
  }

  return <section className="case-editor" aria-label="Cerita proyek">
    <h2>Cerita proyek <small>(opsional)</small></h2>
    <p>Setiap bagian punya judul sendiri dan muncul di daftar isi. Pisahkan paragraf dengan satu baris kosong.</p>
    <div className="case-editor-sections">
      {sections.map(({ id, heading, body }, index) => <fieldset key={id} className="case-editor-section">
        <legend>Bagian {index + 1}</legend>
        <label className="field">
          <span>Judul bagian</span>
          <input ref={input => { if (input) headingInputs.current.set(id, input); else headingInputs.current.delete(id); }}
            value={heading} required={Boolean(body.trim())} placeholder="Misalnya, Hasil dan dampak"
            onChange={event => change(sections.map(section => section.id === id ? { ...section, heading: event.target.value } : section))}/>
        </label>
        <label className="field">
          <span>Isi bagian</span>
          <textarea value={body} rows={4} required={Boolean(heading.trim())} maxLength={20000}
            onChange={event => change(sections.map(section => section.id === id ? { ...section, body: event.target.value } : section))}/>
        </label>
        <div className="case-editor-actions">
          <button type="button" className="button button-small" aria-label={`Naikkan bagian ${index + 1}`} disabled={index === 0} onClick={() => move(index, -1)}><ArrowUp size={15} aria-hidden="true"/></button>
          <button type="button" className="button button-small" aria-label={`Turunkan bagian ${index + 1}`} disabled={index === sections.length - 1} onClick={() => move(index, 1)}><ArrowDown size={15} aria-hidden="true"/></button>
          <button type="button" className="button button-small" aria-label={`Hapus bagian ${index + 1}`} onClick={() => change(sections.filter(section => section.id !== id))}><Trash2 size={15} aria-hidden="true"/> Hapus</button>
        </div>
      </fieldset>)}
    </div>
    <button type="button" className="button" onClick={add}><Plus size={16} aria-hidden="true"/> Tambah bagian</button>
  </section>;
}
