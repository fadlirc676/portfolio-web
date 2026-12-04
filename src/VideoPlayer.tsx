import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Play } from 'lucide-react';
import { youtubeEmbed, youtubeId } from './video';

export default function VideoPlayer({ url, title, startPlaying = false }: { url: string; title: string; startPlaying?: boolean }) {
  const [playing, setPlaying] = useState(startPlaying);
  const frame = useRef<HTMLIFrameElement>(null);
  const embed = youtubeEmbed(url);
  const id = youtubeId(url);

  useEffect(() => {
    if (playing && !startPlaying) frame.current?.focus({ preventScroll: true });
  }, [playing, startPlaying]);

  if (!embed) return null;

  return <section className="video-section">
    <div className="video-heading">
      <h2>Demo video</h2>
      <a href={`https://www.youtube.com/watch?v=${id}`} target="_blank" rel="noopener noreferrer" className="text-link">Buka YouTube <ArrowUpRight size={15} aria-hidden="true"/></a>
    </div>
    <div className="video-frame">
      {playing ?
        <iframe ref={frame} src={`${embed}&autoplay=1`} title={`Demo ${title}`} allow="autoplay; accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/> :
        <button type="button" onClick={() => setPlaying(true)} className="video-start">
          <span className="video-play-icon"><Play size={25} aria-hidden="true"/></span>
          <strong>{title}</strong><span>Putar video</span>
        </button>}
    </div>
  </section>;
}
