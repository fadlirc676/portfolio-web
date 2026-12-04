# Karakter hero yang mengikuti kursor

Starter ini memakai **render karakter bergaya 3D dalam rangkaian gambar transparan**, dengan badan diam dan kepala digambar ke canvas. Maskot geometris contoh bisa langsung digerakkan dengan mouse. Untuk versi pribadi, buat model dan render sendiri atau minta kreator yang bisa menyerahkan aset serta hak pakainya. Situs tidak memerlukan Blender atau mesin 3D di browser.

## Buat aset pribadi

1. Siapkan potret yang diizinkan, lalu buat karakter dengan torso dan kepala yang bisa digerakkan terpisah. Gunakan pose, framing, pencahayaan, dan kamera yang sama pada semua frame.
2. Kunci torso dan bagian bawah leher. Gerakkan kepala dari menoleh ke kiri hingga kanan dengan ayunan ringan. Pastikan wajah menghadap depan tepat di frame 30. Kerah dan bawah leher harus menyatu pada semua pose.
3. Render 61 PNG RGBA dengan transparansi asli. Nama file berurutan dari `000.png` sampai `060.png`. Ukuran tiap frame **1015 × 1549 px**. Arah kiri dan kanan mengacu ke sisi layar pengunjung. Pada tahap ekspor, ambil satu sequence dari rig yang sama agar proporsi, cahaya, dan ekspresi stabil.
4. Tempatkan semua bagian tubuh yang bergerak dalam bidang **x=120–899, y=0–703**. Foto fallback dan atlas akan berasal dari sequence yang sama. Bagian bawah leher dan kerah di sekitar **y=692–703** harus konsisten dengan frame netral karena berada di zona sambungan.
5. Pasang Python dan Pillow secara lokal, lalu jalankan dari root starter.

   ```sh
   python -m pip install Pillow
   python scripts/pack-avatar.py path/ke/folder-frame
   ```

Skrip memakai frame 030 sebagai `public/media/avatar-demo.webp` dan menyusun 61 tile ke `public/media/avatar-frames.webp`. Atlas berukuran **3584 × 3232 px**, dengan **8 kolom × 8 baris** dan tile **448 × 404 px**. Simpan nama file tersebut supaya konfigurasi starter tetap cocok. Jika menggunakan proporsi lain, selaraskan koordinat crop di skrip dengan penempatan canvas dan clip-path pada `src/editorial.css`. Selaraskan juga jumlah frame, ukuran tile, indeks pose tengah, dan grid pada `src/StagePortrait.tsx` serta `src/stage-head-turn.ts`.

## cara kerja dan pemeriksaan hasil

Posisi horizontal mouse pada hero dipetakan ke indeks frame. Canvas menggambar satu tile tiap posisi berubah. Posisi diratakan antarframe dan kembali ke tengah saat pointer keluar. Perangkat sentuh, pengaturan reduced motion, atau atlas yang gagal dimuat menampilkan pose netral. Resolusi dan pencahayaan frame tengah sebaiknya sama dengan frame bergerak supaya tekstur stabil.

Cek posisi ekstrem serta frame 29–31 pada ukuran tampilan nyata dan zoom tinggi. Periksa mata, siluet, kerah, noise, dan lompatan bentuk. Uji mouse setelah scroll meninggalkan hero dan kembali. Atlas hanya perlu dimuat untuk pointer halus dan motion aktif. Simpan aset sumber terpisah dari bundle publik.

Untuk foto asli di bagian Tentang, ganti `public/media/profile-portrait.webp`. Foto profil dan atlas karakter memiliki peran berbeda. Perbarui dimensi gambar pada React dan template Go jika ukuran sumber berubah. Jika ingin memakai foto statis untuk hero, isi `photoUrl` dengan URL gambar lain di konten awal atau admin.
