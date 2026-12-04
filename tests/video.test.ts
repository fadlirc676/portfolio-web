import { describe, expect, it } from 'vitest';
import { youtubeEmbed, youtubeId } from '../src/video';
describe('YouTube video player', () => {
  it('normalizes watch, short links and Shorts into a fixed embed host', () => {
    for (const url of ['https://youtu.be/abc123DEF45?t=10', 'https://www.youtube.com/watch?v=abc123DEF45', 'https://www.youtube.com/shorts/abc123DEF45']) expect(youtubeEmbed(url)).toBe('https://www.youtube-nocookie.com/embed/abc123DEF45?rel=0');
  });
  it('rejects arbitrary iframe hosts, script URLs and malformed IDs', () => {
    for (const url of ['https://evil.example/watch?v=abc123DEF45', 'javascript:alert(1)', 'https://youtube.com.evil.example/watch?v=abc123DEF45', 'https://www.youtube.com/watch?v=no']) expect(youtubeId(url)).toBe('');
  });
});
