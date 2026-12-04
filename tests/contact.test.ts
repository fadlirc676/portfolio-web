import { describe, expect, it } from 'vitest';
import { defaultWhatsAppMessage, normalizeWhatsAppNumber, whatsappLink } from '../src/contact';

describe('WhatsApp contact', () => {
  it('normalizes Indonesian and international numbers', () => {
    expect(normalizeWhatsAppNumber('0812-3456-7890')).toBe('6281234567890');
    expect(normalizeWhatsAppNumber('+1 (202) 555-0141')).toBe('12025550141');
  });

  it('hides the link for an empty or invalid number', () => {
    expect(whatsappLink('', 'Halo')).toBe('');
    expect(whatsappLink('0812 ext 22222', 'Halo')).toBe('');
  });

  it('encodes the editable greeting and provides a default', () => {
    const message = 'Halo!\nAda waktu untuk ngobrol soal API & XR?';
    const link = new URL(whatsappLink('081234567890', message));
    expect(link.origin).toBe('https://wa.me');
    expect(link.pathname).toBe('/6281234567890');
    expect(link.searchParams.get('text')).toBe(message);
    expect(new URL(whatsappLink('081234567890', '')).searchParams.get('text')).toBe(defaultWhatsAppMessage);
  });
});
