export const defaultWhatsAppMessage = 'Halo, saya melihat portfolio kamu dan ingin berdiskusi lebih lanjut.';

export function normalizeWhatsAppNumber(value: string) {
  const digits = value.trim().replace(/^\+/, '').replace(/[\s()-]/g, '');
  const international = digits.startsWith('08') ? '62' + digits.slice(1) : digits;
  return /^[1-9][0-9]{7,14}$/.test(international) ? international : '';
}

export function whatsappLink(number: string, message: string) {
  const recipient = normalizeWhatsAppNumber(number);
  if (!recipient) return '';
  return `https://wa.me/${recipient}?text=${encodeURIComponent(message.trim() || defaultWhatsAppMessage)}`;
}
