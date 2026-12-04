# Portfolio — Ahmad Fadli Rismanda

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black) ![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white) ![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white) ![Tailwind](https://img.shields.io/badge/Tailwind-4-06B6D4?logo=tailwindcss&logoColor=white) ![Go](https://img.shields.io/badge/Go-backend-00ADD8?logo=go&logoColor=white) ![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white) ![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white)

Website portfolio pribadi dengan **CMS sendiri**: proyek, pengalaman, profil, dan CV dikelola lewat halaman `/admin`, bukan dengan mengedit kode.

## Fitur

- **Beranda editorial** dengan potret interaktif (ekspresi kepala mengikuti kursor), fokus teknis, dan proyek unggulan
- **Koleksi proyek & studi kasus** dengan galeri, video, dan cerita proyek (konteks → peran → implementasi → hasil)
- **Admin panel**: CRUD proyek, pengalaman, profil, unggah CV dan gambar, status draft/published, urutan unggulan
- **Login admin** di backend Go; data di PostgreSQL; unggahan di volume Docker
- **SEO**: metadata per halaman dirender server-side, sitemap
- **AI Twin (opsional)**: chat "tanya portfolio saya"; kunci provider disimpan di server, nonaktif secara default
- **Kontak WhatsApp** dengan pesan pembuka terisi otomatis
- **Keamanan**: `check-secrets` dijalankan di setiap build, `.env` dan `.secrets/` tidak di-commit, konfigurasi proxy tepercaya bisa diatur

## Arsitektur

```
Browser ──► Go server (backend/) ──► PostgreSQL
              │   ├─ /api/*    (auth, proyek, pengalaman, profil, upload)
              │   ├─ /healthz
              │   └─ HTML awal + metadata SEO per halaman
              └─► SPA React + TypeScript (src/), dibangun dengan Vite
```

| Bagian | Lokasi |
|---|---|
| Halaman publik | `src/PortfolioPages.tsx`, `src/ProjectStory.tsx`, `src/ExperienceSection.tsx` |
| Admin | `src/Admin.tsx`, `src/*Editor.tsx` |
| Backend & auth | `backend/main.go`, `backend/auth.go` |
| Data awal (seed) | `src/content.ts`, `src/experience.ts` |

## Menjalankan

```sh
# Demo tanpa database (perubahan disimpan di browser)
npm ci && npm run dev            # http://127.0.0.1:5173  ·  /admin

# Mode penuh: admin + PostgreSQL
cp .env.example .env             # isi ADMIN_EMAIL
npm run setup:local && npm run docker:up   # http://127.0.0.1:5180/admin
```

Panduan lengkap ada di [docs/SETUP.md](docs/SETUP.md). Untuk produksi, wajib memakai HTTPS di depan aplikasi, `PUBLIC_ORIGIN` yang sesuai domain, serta backup PostgreSQL dan volume uploads.

## Tes

```sh
npm test            # vitest (frontend)
npm run test:go     # unit test backend
npm run test:backend
```
