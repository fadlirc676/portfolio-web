import * as Dialog from '@radix-ui/react-dialog';
import { ChevronLeft, ChevronRight, Maximize2, X } from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { safeImageUrl, type Project } from './model';
import { demoMode } from './runtime';

export default function ProjectGallery({ project, fallback }: { project: Project; fallback: ReactNode }) {
  const images = [...new Set([project.imageUrl, ...(project.imageUrls ?? [])].map(url =>
    safeImageUrl(url) || (demoMode && url?.startsWith('data:image/') ? url : ''),
  ).filter(Boolean))];
  const [selected, setSelected] = useState(0);
  const thumbnails = useRef<HTMLDivElement>(null);
  const index = Math.min(selected, images.length - 1);
  const multiple = images.length > 1;

  useEffect(() => {
    const rail = thumbnails.current;
    const active = rail?.children[index];
    if (!rail || !active) return;
    const viewport = rail.getBoundingClientRect();
    const thumbnail = active.getBoundingClientRect();
    if (thumbnail.left < viewport.left) rail.scrollLeft += thumbnail.left - viewport.left - 4;
    if (thumbnail.right > viewport.right) rail.scrollLeft += thumbnail.right - viewport.right + 4;
  }, [index]);

  if (!images.length) return fallback;

  function move(step: number) {
    setSelected(Math.max(0, Math.min(images.length - 1, index + step)));
  }

  function handleKeys(event: KeyboardEvent) {
    if (!multiple || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
    event.preventDefault();
    event.stopPropagation();
    move(event.key === 'ArrowLeft' ? -1 : 1);
  }

  function navigation() {
    return <div className="screenshot-navigation">
      <button type="button" aria-label="Screenshot sebelumnya" aria-disabled={index === 0} onClick={() => move(-1)}><ChevronLeft size={18} aria-hidden="true"/></button>
      <span aria-live="polite" aria-atomic="true">{index + 1} <span className="screenshot-count-divider">/</span> {images.length}<span className="sr-only"> screenshot</span></span>
      <button type="button" aria-label="Screenshot berikutnya" aria-disabled={index === images.length - 1} onClick={() => move(1)}><ChevronRight size={18} aria-hidden="true"/></button>
    </div>;
  }

  const description = `Screenshot ${index + 1} ${project.title}`;
  return <section className="case-gallery screenshot-gallery" aria-label="Screenshot proyek" onKeyDown={handleKeys}>
    <Dialog.Root>
      <div className="screenshot-frame">
        <div className="screenshot-toolbar">
          <h2>Screenshot proyek</h2>
          <Dialog.Trigger className="screenshot-expand" type="button"><Maximize2 size={16} aria-hidden="true"/> Perbesar</Dialog.Trigger>
        </div>
        <div className="screenshot-stage">
          <img src={images[index]} alt={description} decoding="async"/>
        </div>
        {multiple && <div className="screenshot-footer">
          <div className="screenshot-thumbs" ref={thumbnails} role="group" aria-label="Pilih screenshot">
            {images.map((url, position) => <button type="button" key={url} aria-label={`Screenshot ${position + 1}`} aria-pressed={position === index} onClick={() => setSelected(position)}>
              <img src={url} alt="" loading="lazy" decoding="async"/>
            </button>)}
          </div>
          {navigation()}
        </div>}
      </div>
      <Dialog.Portal>
        <Dialog.Overlay className="screenshot-overlay"/>
        <Dialog.Content className="screenshot-lightbox" onKeyDown={handleKeys} aria-describedby={undefined}>
          <div className="screenshot-toolbar">
            <Dialog.Title>{project.title || 'Screenshot proyek'}</Dialog.Title>
            <Dialog.Close type="button" className="screenshot-expand" aria-label="Tutup screenshot"><X size={20} aria-hidden="true"/></Dialog.Close>
          </div>
          <img className="screenshot-full" src={images[index]} alt={description}/>
          {multiple && navigation()}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  </section>;
}
