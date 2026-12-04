# PRD Portfolio Pribadi

## Tujuan

Membantu perekrut, calon klien, dan rekan kerja memahami siapa pemilik portfolio, proyek apa yang ia kerjakan, serta bagaimana cara menghubunginya. Pemilik dapat memperbarui proyek dan pengalaman tanpa mengubah source code.

## Pengalaman publik

- Beranda menampilkan nama, peran, headline, karakter hero, foto di bagian Tentang, teknologi, dan proyek unggulan.
- Desktop memiliki carousel proyek unggulan satu baris dengan tiga kartu terlihat dan total proyek. HP memiliki swipe, panah, serta posisi kartu.
- Koleksi Engineering dan XR & Game menggunakan kategori proyek dari admin. Keduanya mengarah ke studi kasus dengan screenshot, galeri perbesar, video YouTube opsional, serta judul bagian yang otomatis masuk daftar isi.
- Bagian Experience menampilkan pengalaman yang dipublikasikan. Kontak, WhatsApp dan unduh CV tampil sesuai data yang tersedia.
- AI Twin opsional membahas profil dan proyek yang dipublikasikan. Jika aktif, ia menggunakan provider yang diatur pemilik dan menyatakan saat informasi tidak tersedia.

## Pengalaman admin

- Pemilik masuk dengan akun admin lalu dapat menambah, mengedit, menerbitkan, dan menghapus proyek. Penghapusan perlu konfirmasi dengan nama proyek.
- Form proyek mendukung cover, screenshot tambahan, urutan, dua koleksi, status draft, unggulan, tag, dan editor bagian studi kasus.
- Pemilik dapat mengatur profil, CV, WhatsApp, pengalaman, serta konfigurasi AI yang opsional.

## Kriteria penerimaan

1. Pada lebar 390 px dan 1440 px beranda dapat dipakai tanpa scroll horizontal pada dokumen. Carousel dapat dijelajahi sampai kartu terakhir.
2. Semua foto dan screenshot adalah materi yang diizinkan pemilik. Foto beranda dan metadata sesuai identitas baru.
3. Kepala merespons pointer mouse dan kembali ke pose tengah. Sambungan leher stabil saat menoleh. Saat aset gagal dimuat, HP, atau preferensi reduced motion aktif, pose netral tetap tampil.
4. Proyek draft tidak ada di daftar publik maupun sitemap. Proyek yang dihapus hilang dari admin, halaman publik, dan sitemap. Tes penghapusan memakai data contoh.
5. Login dan unggahan berfungsi di backend. Kredensial dibuat pada lingkungan masing-masing. PostgreSQL dan unggahan memiliki backup.
6. URL utama punya title, deskripsi, canonical, gambar pilihan, dan metadata profil. Halaman admin meminta mesin pencari untuk tidak mengindeksnya.

Urutan pengerjaan yang disarankan adalah konten dan tema, alur CMS, karakter personal, lalu pengujian dan publikasi. Karakter demo bisa dipakai sementara saat aset pribadi diproduksi.
