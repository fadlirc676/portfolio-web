import { demoMode, staticMode } from './runtime';
import { api } from './http-api';
import { defaultProfile, sortProjects, type Profile, type Project, type Experience } from './model';
import { initialExperience } from './experience';
import { youtubeId } from './video';
import { initialProjects } from './content';
const DEMO_KEY = 'portfolio-starter-preview-v2';
const DEMO_CV_KEY = 'portfolio-starter-preview-cv';
const cvDownloadUrl = '/api/cv';

interface PortfolioPayload {
  profile: Profile;
  projects: Project[];
  experiences: Experience[];
  hasCv: boolean;
}

function portfolioView(data: PortfolioPayload) {
  return {
    ...data,
    cvUrl: data.hasCv ? cvDownloadUrl : '',
    projects: sortProjects(data.projects),
    experiences: [...data.experiences].sort((a, b) => a.order - b.order),
  };
}

export function readServerPortfolio() {
  const snapshot = document.getElementById('portfolio-data')?.textContent;
  if (!snapshot || demoMode) return;
  try {
    return portfolioView(JSON.parse(snapshot) as PortfolioPayload);
  } catch {
    // The normal API load can recover if the initial document is incomplete.
  }
}
function demoData(): { profile: Profile; projects: Project[]; experiences: Experience[] } {
  const saved = localStorage.getItem(DEMO_KEY);
  if (saved) {
    try {
      const data = JSON.parse(saved);
      if (data.profile && Array.isArray(data.projects) && Array.isArray(data.experiences)) return data;
    } catch { /* Reset malformed preview data. */ }
  }
  return { profile: defaultProfile, projects: initialProjects, experiences: initialExperience };
}
function saveDemo(data: ReturnType<typeof demoData>) { localStorage.setItem(DEMO_KEY, JSON.stringify(data)); }
export async function loadPortfolio(admin = false) {
  if (staticMode) {
    return { profile: defaultProfile, cvUrl: '', projects: sortProjects(initialProjects.filter(p => p.published)), experiences: initialExperience.filter(e => e.published).sort((a, b) => a.order - b.order) };
  }
  if (demoMode) {
    const data = demoData();
    const storedCv = localStorage.getItem(DEMO_CV_KEY) || '';
    const cvUrl = /^data:application\/pdf;base64,[A-Za-z0-9+/]+=*$/.test(storedCv) ? storedCv : '';
    return { ...data, cvUrl, projects: sortProjects(data.projects.filter(p => admin || p.published)), experiences: data.experiences.filter(e => admin || e.published).sort((a, b) => a.order - b.order) };
  }
  return portfolioView(await api<PortfolioPayload>(admin ? '/api/admin/portfolio' : '/api/portfolio'));
}

export async function uploadCv(file: File): Promise<string> {
  if (file.type !== 'application/pdf' && !/\.pdf$/i.test(file.name)) throw new Error('Pilih file CV berformat PDF.');
  if (file.size > 2 * 1024 * 1024) throw new Error('Ukuran CV maksimal 2 MB.');
  if (await file.slice(0, 5).text() !== '%PDF-') throw new Error('File PDF tidak dapat dibaca.');
  if (demoMode) {
    const url = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('File PDF tidak dapat dibaca.'));
      reader.readAsDataURL(new Blob([file], { type: 'application/pdf' }));
    });
    localStorage.setItem(DEMO_CV_KEY, url);
    return url;
  }
  const response = await fetch('/api/admin/cv', {
    method: 'PUT',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/pdf' },
    body: file,
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) {
    const result = await response.json().catch(() => null);
    throw new Error(result?.error || 'CV gagal diunggah. Coba lagi.');
  }
  return cvDownloadUrl;
}
export async function saveProject(project: Project) {
  project = { ...project, videoUrl: project.videoUrl ? `https://www.youtube.com/watch?v=${youtubeId(project.videoUrl)}` : '' };
  if (demoMode) { const data = demoData(); data.projects = [...data.projects.filter(p => p.id !== project.id), project]; saveDemo(data); return; }
  await api(`/api/admin/projects/${encodeURIComponent(project.id)}`, 'PUT', project);
}
export async function deleteProject(id: string) {
  if (demoMode) {
    const data = demoData();
    data.projects = data.projects.filter(project => project.id !== id);
    saveDemo(data);
    return;
  }
  await api(`/api/admin/projects/${encodeURIComponent(id)}`, 'DELETE');
}

export async function saveExperience(experience: Experience) {
  if (demoMode) { const data = demoData(); data.experiences = [...data.experiences.filter(e => e.id !== experience.id), experience]; saveDemo(data); return; }
  await api(`/api/admin/experiences/${encodeURIComponent(experience.id)}`, 'PUT', experience);
}
export async function saveProfile(profile: Profile) {
  if (demoMode) { const data = demoData(); data.profile = profile; saveDemo(data); return; }
  await api('/api/admin/profile/main', 'PUT', profile);
}
export async function uploadImage(file: File): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('Pilih gambar JPG, PNG, atau WebP.');
  if (file.size > 2 * 1024 * 1024) throw new Error('Ukuran gambar maksimal 2 MB.');
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas'); canvas.width = Math.round(bitmap.width * scale); canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height); bitmap.close();
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(new Error('Gambar gagal diproses.')), 'image/webp', 0.82));
  if (demoMode) return new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = () => reject(new Error('Gambar gagal dibaca.')); reader.readAsDataURL(blob); });
  const response = await fetch('/api/admin/media', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'image/webp' }, body: blob, signal: AbortSignal.timeout(30000) });
  const result = await response.json(); if (!response.ok) throw new Error(result.error || 'Upload gagal.'); return result.url;
}
export function errorMessage(error: unknown) { return error instanceof Error ? error.message : 'Terjadi kesalahan. Silakan coba lagi.'; }
export function hasLocalPreview() { return !!(localStorage.getItem(DEMO_KEY)); }
export function exportLocalPreview() { return demoData(); }
export async function importLocalPreview() {
  const data = demoData();
  async function image(url: string) { if (!url.startsWith('data:image/')) return url; const blob = await (await fetch(url)).blob(); return uploadImage(new File([blob], 'preview.webp', { type: blob.type })); }
  data.profile.photoUrl = await image(data.profile.photoUrl);
  for (const p of data.projects) {
    p.imageUrl = await image(p.imageUrl);
    if (p.imageUrls) p.imageUrls = await Promise.all(p.imageUrls.map(image));
  }
  await api('/api/admin/import', 'POST', data);
}
