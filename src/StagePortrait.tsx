import { useEffect, useRef } from 'react';
import { mountHeadTurn } from './stage-head-turn';

export default function StagePortrait({ src, name }: { src: string; name: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const useAvatar = src === '/media/avatar-demo.webp';

  useEffect(() => {
    const surface = canvas.current;
    const stage = surface?.closest<HTMLElement>('.portfolio-stage');
    if (surface && stage) return mountHeadTurn(surface, stage);
  }, [src]);

  if (!useAvatar) return <img className="stage-portrait" src={src} alt={`Foto ${name}`} fetchPriority="high"/>;

  return <div className="stage-portrait stage-avatar">
    <div className="stage-avatar-frame">
      <img className="stage-avatar-plate" src="/media/avatar-demo.webp" alt={`Ilustrasi karakter ${name}`} fetchPriority="high"/>
      <canvas className="stage-avatar-head" ref={canvas} width={448} height={404} aria-hidden="true"/>
    </div>
  </div>;
}
