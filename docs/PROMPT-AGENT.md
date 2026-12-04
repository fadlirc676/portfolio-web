# Prompt untuk Antigravity dan Claude Code

Gunakan prompt secara bertahap dari root hasil ekstrak. Sertakan file brief yang sudah diisi. Jika data masih kurang, pakai placeholder yang jelas dan lanjutkan perubahan yang bisa diuji.

## 1. Jalankan dan audit starter

> Baca README.md, PRD.md, BRIEF-PEMILIK.md, dan KARAKTER.md. Jalankan npm ci dan npm run dev. Petakan cara hero, koleksi, studi kasus, admin, dan penyimpanan lokal bekerja. Buka beranda dan admin di localhost. Beri daftar file yang akan kamu ubah untuk menyesuaikan brief. Pertahankan alur yang sudah berjalan. Gunakan data placeholder bila materi belum lengkap dan jangan mengarang fakta pemilik.

## 2. Personalisasi desain dan konten

> Gunakan brief dan aset yang tersedia untuk mengganti identitas, bio, foto, proyek, pengalaman, kontak, serta dua grup fokus teknis. Sesuaikan token warna CSS dan cek aksen, fokus keyboard, status tombol, serta kontras teks. Ubah metadata HTML awal dan browser agar memakai identitas dan foto baru. Tinjau hasil pada lebar 390 px dan 1440 px. Laporkan placeholder yang masih perlu diisi.

## 3. Buat dan integrasikan karakter pribadi

> Ikuti KARAKTER.md. Gunakan hanya referensi wajah dan aset yang pemilik izinkan. Buat satu karakter orisinal yang konsisten dengan foto, dari satu kamera dan satu set pencahayaan. Render 61 frame RGBA dari kiri ke kanan dengan frame 30 sebagai netral. Selaraskan leher dan badan, buat atlas dengan skrip pack-avatar.py, lalu integrasikan dengan canvas yang sudah ada. Cek frame 0, 15, 29, 30, 31, 45, 60 pada latar produksi. Uji reduced motion, touch, fallback saat atlas gagal, dan respons kursor sebelum menyatakan selesai.

## 4. Isi dan uji panel admin

> Jalankan mode Docker dan gunakan akun admin lokal. Uji buat draft, publish, ubah kategori dan unggulan, unggah cover serta screenshot, tambahkan judul studi kasus, lalu hapus satu proyek contoh setelah menguji batal. Verifikasi dampaknya pada halaman publik, carousel, SEO, dan sitemap. Uji CV dan WhatsApp bila brief menyediakan materinya. AI Twin tetap opsional. Jika diaktifkan, pakai provider milik pemilik dan cek jawaban untuk pertanyaan yang tidak punya sumber fakta.

## 5. Review dan siapkan publikasi

> Jalankan npm run build, npm test, npm run test:go, dan npm run test:backend bila Docker tersedia. Audit data contoh dan aset yang tidak boleh dipublikasikan. Siapkan konfigurasi HTTPS, origin, akun admin, backup PostgreSQL, volume uploads, dan rollback untuk domain pemilik. Laporkan alamat preview, hasil tes, keterbatasan, dan konfigurasi yang masih perlu diisi. Setelah diminta publish, cek /healthz, login admin, beranda, satu proyek dari tiap kategori, robots.txt, serta sitemap.xml melalui HTTPS.
