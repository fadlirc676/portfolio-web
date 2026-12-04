import { initialProfile } from './content';
import { youtubeId } from './video';

export interface Experience {
  id: string; company: string; role: string; location: string; start: string; end: string;
  details: string; order: number; published: boolean;
}

export type ProjectCollection = 'engineering' | 'xr-game';

export interface Project {
  collection?: ProjectCollection;
  id: string; title: string; summary: string; category: string; year: string;
  tags: string[]; imageUrl: string; demoUrl: string; githubUrl: string;
  details: string; featured: boolean; published: boolean; order: number;
  videoUrl?: string;
  imageUrls?: string[];
}
export const profilePortrait = '/media/profile-portrait.webp';

export interface Profile {
  name: string; role: string; headline: string; intro: string; about: string;
  location: string; email: string; githubUrl: string; linkedinUrl: string;
  photoUrl: string; available: boolean;
  whatsAppNumber?: string; whatsAppMessage?: string;
}
export const legacyProfile: Profile = {
  name: 'Ahmad Fadli Rismanda', role: '[ISI: peran utama]', headline: 'Thoughtful code.\nMeaningful experiences.',
  intro: 'Saya membangun pengalaman digital yang sederhana, berguna, dan menyenangkan untuk digunakan.',
  about: 'Saya menikmati proses mengubah masalah menjadi solusi melalui software. Dari merancang antarmuka sampai menyusun sistem di belakangnya, saya peduli pada detail yang membuat sebuah produk terasa tepat.',
  location: 'Indonesia', email: '', githubUrl: '', linkedinUrl: '', photoUrl: '', available: false,
};
export const defaultProfile: Profile = initialProfile;
export const sampleProjects: Project[] = [
  { id: 'atlas', title: 'Atlas', summary: 'Satu tempat untuk merencanakan pekerjaan dan menjaga tim tetap selaras.', category: 'Web application', year: '2026', tags: ['React', 'TypeScript', 'Firebase'], imageUrl: '', demoUrl: '', githubUrl: '', details: 'Ini adalah contoh konten untuk memperlihatkan tampilan portfolio. Ganti dengan proyek asli melalui admin.\n\nCeritakan masalah yang kamu selesaikan, keputusan teknis yang kamu ambil, dan hasilnya di sini.', featured: true, published: true, order: 1 },
  { id: 'tempo', title: 'Tempo', summary: 'Ruang yang tenang untuk fokus pada kebiasaan kecil setiap hari.', category: 'Personal project', year: '2026', tags: ['React', 'Tailwind CSS'], imageUrl: '', demoUrl: '', githubUrl: '', details: 'Contoh proyek untuk preview desain. Tambahkan cerita dan screenshot proyekmu sendiri melalui admin.', featured: true, published: true, order: 2 },
  { id: 'relay', title: 'Relay', summary: 'Fondasi API yang sederhana untuk menghubungkan berbagai layanan.', category: 'Backend & API', year: '2025', tags: ['Node.js', 'REST API'], imageUrl: '', demoUrl: '', githubUrl: '', details: 'Contoh proyek untuk preview desain. Jelaskan arsitektur, tantangan, dan kontribusimu pada proyek ini.', featured: false, published: true, order: 3 },
];
export const emptyProject = (): Project => ({ id: crypto.randomUUID(), title: '', summary: '', collection: 'engineering', category: 'Web application', year: String(new Date().getFullYear()), tags: [], imageUrl: '', demoUrl: '', githubUrl: '', details: '', featured: false, published: false, order: 0 });
export function safeUrl(value: string): string {
  if (!value) return '';
  try { const url = new URL(value); return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : ''; } catch { return ''; }
}
export function safeImageUrl(value: string): string {
  return /^\/media\/[a-zA-Z0-9_-]+\.(?:jpg|jpeg|png|webp)$/.test(value) ? value : safeUrl(value);
}
export function projectCollection(project: Project): ProjectCollection {
  return project.collection ?? (['XR & simulation', 'Game development'].includes(project.category) ? 'xr-game' : 'engineering');
}

export function sortProjects(projects: Project[]) { return [...projects].sort((a, b) => a.order - b.order || b.year.localeCompare(a.year) || a.id.localeCompare(b.id)); }
export function validateProject(p: Project): string {
  if (p.collection !== undefined && p.collection !== 'engineering' && p.collection !== 'xr-game') return 'Pilih Engineering atau XR & Game.';
  if (!p.title.trim() || !p.summary.trim()) return 'Isi nama dan ringkasan proyek terlebih dahulu.';
  if (p.title.length > 100 || p.summary.length > 400 || p.details.length > 20000) return 'Nama maksimal 100, ringkasan 400, dan detail 20.000 karakter.';
  if (p.tags.length > 12 || p.tags.some(tag => tag.length > 40)) return 'Maksimal 12 teknologi, masing-masing 40 karakter.';
  if (p.year && !/^\d{4}$/.test(p.year)) return 'Tahun harus terdiri dari 4 angka, atau kosongkan jika belum diketahui.';
  for (const link of [p.demoUrl, p.githubUrl]) if (link && (!safeUrl(link) || link.length > 2000)) return 'Gunakan URL http/https yang valid (maksimal 2.000 karakter).';
  if (p.imageUrl && (!safeImageUrl(p.imageUrl) || p.imageUrl.length > 2000)) return 'Gunakan URL gambar yang valid.';
  if (p.imageUrls && (p.imageUrls.length > 12 || p.imageUrls.some(url => !url || !safeImageUrl(url) || url.length > 2000))) return 'Maksimal 12 screenshot tambahan dengan URL yang valid.';
  if (p.videoUrl && !youtubeId(p.videoUrl)) return 'Masukkan link video YouTube yang valid.';
  if (!Number.isInteger(p.order) || p.order < 0 || p.order > 9999) return 'Urutan harus berupa angka 0–9999.';
  return '';
}
