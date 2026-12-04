export function youtubeId(value: string): string {
  try {
    const url = new URL(value); if (!['https:', 'http:'].includes(url.protocol)) return '';
    const host = url.hostname.toLowerCase(); let id = '';
    if (host === 'youtu.be') id = url.pathname.slice(1).split('/')[0];
    else if (['www.youtube.com', 'youtube.com', 'm.youtube.com', 'www.youtube-nocookie.com', 'youtube-nocookie.com'].includes(host)) {
      if (url.pathname === '/watch') id = url.searchParams.get('v') || '';
      else if (/^\/(embed|shorts|live)\//.test(url.pathname)) id = url.pathname.split('/')[2];
    }
    return /^[\w-]{11}$/.test(id) ? id : '';
  } catch { return ''; }
}
export function youtubeEmbed(value: string) { const id = youtubeId(value); return id ? `https://www.youtube-nocookie.com/embed/${id}?rel=0` : ''; }
