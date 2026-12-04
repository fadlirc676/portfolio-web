# Porto Starter

Kirim **Portfolio-Starter.zip** kepada temanmu. ZIP sudah memuat source code, aset demo, dan semua panduan di folder ini. Isinya memakai identitas contoh. Temanmu sebaiknya menyiapkan foto, bio, dan materi proyek miliknya sendiri sebelum personalisasi.

1. Ekstrak ZIP lalu buka folder `portfolio-web` di Antigravity atau Claude Code.
2. Isi [BRIEF-PEMILIK.md](BRIEF-PEMILIK.md), taruh foto dan screenshot yang siap dipublikasikan di folder kerja, lalu jalankan Prompt 1 di [PROMPT-AGENT.md](PROMPT-AGENT.md).
3. Untuk melihat demo, gunakan Node.js 24 dan jalankan:

   ```sh
   npm ci
   npm run dev
   ```

   Beranda demo ada di http://127.0.0.1:5173/ dan editor ada di http://127.0.0.1:5173/admin. Jika port 5173 sedang dipakai, ikuti alamat yang tercetak di terminal. Perubahan demo tersimpan di browser. Untuk admin dengan login dan database, jalankan langkah Docker di bawah.

4. Setelah konten dan desain disetujui, lanjutkan ke panduan [KARAKTER.md](KARAKTER.md) jika ingin membuat aset kepala sendiri. Uji dan deploy dengan Prompt 5.

## Admin dan database lokal

Butuh Node.js 24 serta Docker Compose. Salin `.env.example` ke `.env`. Isi `ADMIN_EMAIL` dengan alamat yang akan dipakai untuk login. Default `PUBLIC_ORIGIN` sudah cocok untuk pengujian lokal.

```sh
npm run setup:local
npm run docker:up
docker compose ps
```

Buka http://127.0.0.1:5180/admin. Password awal dibuat di `.secrets/admin_password`. Baca file itu langsung di komputer dan simpan di pengelola password. Jalankan pengujian backend dengan `npm run test:backend` setelah Docker aktif. Mode ini menyimpan proyek, pengalaman, profil, dan CV ke PostgreSQL. Gambar unggahan disimpan di volume Docker.

Edit konten melalui admin jika database sudah dibuat. `src/content.ts` dan `src/experience.ts` hanya mengisi data awal ketika database baru dibuat. Demo browser dan database Docker mempunyai penyimpanan terpisah.

## Peta file

| Bagian | Lokasi |
| --- | --- |
| Profil dan proyek awal | `src/content.ts` |
| Pengalaman awal | `src/experience.ts` |
| Beranda, fokus teknis, koleksi, studi kasus | `src/PortfolioPages.tsx` |
| Warna, tipografi, dan layout | `src/editorial.css`, `src/style.css` |
| Aset dan ekspresi karakter | `public/media/`, `src/StagePortrait.tsx`, `src/stage-head-turn.ts` |
| Metadata browser dan HTML awal dari server | `src/seo.ts`, `src/model.ts`, `backend/pages.go`, `backend/pages.html` |
| Data dan login admin | `src/Admin.tsx`, `src/data.ts`, `backend/main.go`, `backend/auth.go` |

## Publikasi

Gunakan domain dan server milik temanmu. Set `PUBLIC_ORIGIN` ke alamat HTTPS persis seperti yang akan digunakan. Pasang reverse proxy HTTPS ke port lokal aplikasi dan konfigurasikan `TRUSTED_PROXY_CIDRS` hanya jika topologi proxy memerlukannya. Ikat PostgreSQL ke jaringan privat Compose. Siapkan backup PostgreSQL dan volume uploads, serta image lama untuk rollback. Uji `/healthz`, login, halaman proyek, dan sitemap melalui domain HTTPS sebelum mengumumkan situs.

AI Twin opsional dan dinonaktifkan secara default. Gunakan konfigurasi provider miliknya di admin jika ingin mengaktifkan fitur ini. Simpan kunci provider di sisi server.
