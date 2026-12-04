import type { Experience } from './model';

// Backend mewajibkan format YYYY-MM. Bulan belum diketahui, jadi situs hanya menampilkan tahun.
// ⚠️ Isi `details` dan entri id berawalan "contoh-" adalah KONTEN CONTOH. Sesuaikan dengan pengalaman asli.
export const initialExperience: Experience[] = [
  { id: 'abccollegium', company: 'PT ABCCOLLEGIUM (ABCCOLLAB)', role: 'IT Manager & Editor Jurnal', location: 'Yogyakarta',
    start: '2026-01', end: '',
    details: 'Sebagai IT Manager: mengelola operasional TI, helpdesk dan SLA, inventaris aset, monitoring infrastruktur, backup, serta kebijakan keamanan informasi. Sebagai editor jurnal: mengelola alur naskah dari submisi hingga terbit: pemeriksaan awal, penugasan reviewer, dan komunikasi dengan penulis. Merapikan tata letak artikel dengan LaTeX/Overleaf dan membangun alat bantu otomatis untuk pemeriksaan metadata.',
    order: 1, published: true },
  { id: 'rikari-kreasi-digital', company: 'PT Rikari Kreasi Digital', role: 'Project Manager', location: '',
    start: '2024-01', end: '2025-12',
    details: 'Memimpin proyek web dan mobile untuk klien dari tahap kebutuhan sampai rilis. Menyusun backlog dan sprint, menjembatani klien dengan tim developer dan desainer, serta menjaga ruang lingkup, jadwal, dan kualitas.',
    order: 2, published: true },
  { id: 'contoh-freelance', company: 'Freelance', role: 'Web & Mobile Developer', location: 'Remote',
    start: '2022-01', end: '',
    details: 'Membangun situs company profile, aplikasi pemesanan, dan aplikasi mobile untuk UMKM dan usaha jasa. Menangani desain antarmuka, pengembangan, hingga deploy.',
    order: 3, published: false },
];
