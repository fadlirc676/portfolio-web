import type { Profile, Project } from './model';

// Data awal ketika database baru dibuat. Setelah itu, edit melalui /admin.
//
// ⚠️ PERHATIAN: semua proyek dengan id berawalan "contoh-" adalah KONTEN CONTOH (karangan),
// dibuat agar tampilan portfolio terlihat penuh selama pengembangan.
// Ganti dengan proyek asli atau set `published: false` SEBELUM situs dipublikasikan.

export const initialProfile: Profile = {
  name: 'Ahmad Fadli Rismanda', role: 'IT Manager & Editor Jurnal',
  headline: 'Membangun web, mobile, dan AI\nyang dipakai orang sungguhan.',
  intro: 'IT Manager dan editor jurnal di PT ABCCOLLEGIUM (ABCCOLLAB). Membangun web, mobile, dan AI, sambil menempuh studi sebagai mahasiswa S2 Ilmu Komputer Universitas Gadjah Mada dengan fokus cyber security.',
  about: 'Saya menempuh S1 Informatika di Universitas Ahmad Dahlan dan kini melanjutkan S2 Ilmu Komputer di Universitas Gadjah Mada dengan fokus cyber security, terutama deteksi ancaman berbasis machine learning dan keamanan aplikasi web.\n\nSebelumnya saya bekerja sebagai Project Manager di PT Rikari Kreasi Digital. Sekarang saya bekerja sebagai IT Manager sekaligus editor jurnal di PT ABCCOLLEGIUM (ABCCOLLAB), sambil membangun produk web, mobile, dan AI.\n\nPengalaman memimpin proyek membuat saya terbiasa melihat produk dari dua sisi: kebutuhan pengguna dan batasan teknis. Saya senang mengubah ide yang masih kabur menjadi prototipe yang bisa dicoba, lalu menyempurnakannya sampai siap dipakai.',
  location: 'Yogyakarta, Indonesia', email: 'ahmadfadlirismanda@gmail.com', githubUrl: 'https://github.com/fadlirc676', linkedinUrl: '',
  photoUrl: '/media/avatar-demo.webp', available: true,
  whatsAppNumber: '6281779446539',
  whatsAppMessage: 'Halo, saya ingin menghubungi Anda untuk berkoordinasi terkait proyek IT.',
};

const mugara: Project = {
  id: 'mugara-tour-bandung', title: 'Mugara Tour Bandung',
  summary: 'Situs sewa mobil dan tour wisata Bandung dengan pemesanan langsung lewat WhatsApp.',
  category: 'Web application', collection: 'engineering', year: '2025',
  tags: ['Full-stack', 'Antigravity', 'Vercel'],
  imageUrl: '', demoUrl: 'https://mugaratravel.vercel.app/mugara-tour-bandung/', githubUrl: '',
  details: '## Konteks\nMugara Tour Bandung menyediakan sewa mobil dengan sopir, paket wisata, antar-jemput bandara, dan city tour di Bandung.\n\n## Fitur\n- Halaman layanan, armada beserta kapasitas dan tarif harian, serta paket wisata Lembang, Ciwidey, dan Pangalengan.\n- Paket untuk wisatawan Malaysia dan Singapura dengan harga MYR dan SGD.\n- Tombol pemesanan yang membuka WhatsApp dengan pesan terisi otomatis, tautan telepon, dan peta Google Maps.\n- Pilihan bahasa Indonesia dan Inggris, tampilan responsif untuk HP.\n\n## Peran\nFull-stack developer: mengerjakan tampilan dan sisi server situs.\n\n## Teknologi\nDibangun dengan bantuan Antigravity (AI coding agent) dan di-deploy di Vercel.\n\n## Hasil\nSitus menjadi kanal utama calon pelanggan melihat armada dan paket sebelum memesan lewat WhatsApp.',
  featured: true, published: true, order: 1,
};

const helix: Project = {
  id: 'helix-thinking', title: 'Helix Thinking',
  summary: 'Game mobile bergaya helix yang melatih konsentrasi lewat soal hitungan dan penalaran.',
  category: 'Game development', collection: 'xr-game', year: '2024',
  tags: ['Game', 'Mobile', 'Edukasi'],
  imageUrl: '/media/helix-thinking-screens.webp', imageUrls: ['/media/helix-thinking-screens.webp'],
  demoUrl: '', githubUrl: '',
  details: '## Konsep\nPemain menjatuhkan bola melewati platform yang berputar pada menara heliks. Setiap tingkat menampilkan soal, dan pemain harus memilih jalur yang sesuai dengan jawabannya.\n\n## Mode permainan\n- Calculation Mode: soal hitungan seperti pengurangan dua angka.\n- Reasoning Mode: soal penalaran berbasis pola.\n- Tutorial tiga langkah (Cara Bermain), skor tertinggi, layar naik level, dan game over.\n\n## Peran\nGame developer: merancang mekanik, menyusun bank soal, dan mengimplementasikan gameplay.\n\n## Teknologi\nUnity dan C#, dioptimalkan untuk perangkat Android kelas menengah.\n\n## Hasil\nPrototipe yang bisa dimainkan penuh dari tutorial sampai game over, dengan dua mode soal.',
  featured: true, published: true, order: 2,
};

// ───────────── KONTEN CONTOH (ganti dengan proyek asli) ─────────────

const jurnalAssistant: Project = {
  id: 'contoh-jurnal-review-assistant', title: 'Jurnal Review Assistant',
  summary: 'Asisten AI yang membantu editor jurnal memeriksa kelengkapan naskah, format sitasi, dan kecocokan topik sebelum peer review.',
  category: 'AI & machine learning', collection: 'engineering', year: '2026',
  tags: ['Python', 'FastAPI', 'LLM', 'RAG', 'PostgreSQL'],
  imageUrl: '', demoUrl: '', githubUrl: '',
  details: '## Konteks\nSetiap naskah yang masuk ke jurnal perlu diperiksa dulu sebelum dikirim ke reviewer: struktur IMRaD, kelengkapan abstrak, format sitasi, dan kesesuaian dengan cakupan jurnal. Pekerjaan ini berulang dan memakan waktu editor.\n\n## Solusi\n- Unggah naskah (PDF/DOCX), sistem mengekstrak teks dan memecahnya per bagian.\n- Pemeriksaan otomatis: struktur artikel, panjang abstrak, kata kunci, dan konsistensi sitasi dengan daftar pustaka.\n- Pencocokan topik dengan artikel yang pernah terbit memakai embedding dan pencarian vektor (RAG).\n- Laporan ringkas untuk editor, lengkap dengan saran perbaikan untuk penulis.\n\n## Peran\nAI engineer dan full-stack developer: merancang pipeline ekstraksi, prompt, API, dan dashboard editor.\n\n## Teknologi\nPython, FastAPI, PostgreSQL + pgvector, model bahasa via API, React untuk dashboard.\n\n## Pelajaran\nLLM paling berguna sebagai pemeriksa awal, bukan pengambil keputusan. Keputusan akhir tetap di tangan editor.',
  featured: false, published: false, order: 3,
};

const kampusChatbot: Project = {
  id: 'contoh-chatbot-akademik', title: 'Chatbot Layanan Akademik',
  summary: 'Chatbot berbasis RAG yang menjawab pertanyaan mahasiswa tentang KRS, jadwal, dan prosedur akademik dari dokumen resmi kampus.',
  category: 'AI & machine learning', collection: 'engineering', year: '2025',
  tags: ['RAG', 'LangChain', 'Next.js', 'Vector DB'],
  imageUrl: '', demoUrl: '', githubUrl: '',
  details: '## Konteks\nPertanyaan mahasiswa ke bagian akademik banyak yang berulang dan jawabannya sebenarnya ada di buku panduan, tetapi dokumennya panjang dan sulit dicari.\n\n## Solusi\n- Mengindeks buku panduan, kalender akademik, dan SOP ke dalam vector database.\n- Setiap jawaban menyertakan kutipan sumber dokumen agar bisa diverifikasi.\n- Jika keyakinan rendah, bot mengarahkan mahasiswa ke kontak bagian akademik.\n\n## Peran\nPerancang arsitektur RAG, evaluasi kualitas jawaban, dan antarmuka web.\n\n## Teknologi\nPython, LangChain, vector database, Next.js, Tailwind CSS.\n\n## Pelajaran\nKualitas pemotongan dokumen (chunking) lebih berpengaruh pada akurasi daripada pilihan model.',
  featured: false, published: false, order: 4,
};

const umkmApp: Project = {
  id: 'contoh-kasir-umkm', title: 'KasirKu — Aplikasi Kasir UMKM',
  summary: 'Aplikasi kasir mobile untuk UMKM: catat penjualan, stok, dan laporan harian, tetap berjalan tanpa internet.',
  category: 'Mobile application', collection: 'engineering', year: '2025',
  tags: ['Flutter', 'Firebase', 'Offline-first'],
  imageUrl: '', demoUrl: '', githubUrl: '',
  details: '## Konteks\nBanyak warung dan UMKM masih mencatat penjualan di buku. Aplikasi kasir yang ada sering terlalu rumit atau wajib online.\n\n## Fitur\n- Transaksi cepat dengan pencarian produk dan pemindai barcode kamera.\n- Manajemen stok dengan peringatan stok menipis.\n- Laporan harian dan mingguan, ekspor ke PDF.\n- Mode offline: data disimpan lokal dan disinkronkan ketika koneksi kembali.\n\n## Peran\nMobile developer: desain UI, arsitektur state, dan sinkronisasi data.\n\n## Teknologi\nFlutter, Dart, SQLite lokal, Firebase Firestore dan Authentication.',
  featured: false, published: false, order: 5,
};

const pmDashboard: Project = {
  id: 'contoh-dashboard-proyek', title: 'Dashboard Manajemen Proyek',
  summary: 'Dashboard internal untuk memantau progres sprint, beban tim, dan tenggat klien dalam satu layar.',
  category: 'Web application', collection: 'engineering', year: '2024',
  tags: ['React', 'TypeScript', 'Node.js', 'PostgreSQL'],
  imageUrl: '', demoUrl: '', githubUrl: '',
  details: '## Konteks\nSaat memimpin beberapa proyek sekaligus, status pekerjaan tersebar di chat, spreadsheet, dan board tugas, sehingga sulit melihat proyek mana yang berisiko terlambat.\n\n## Solusi\n- Ringkasan semua proyek: progres, tenggat terdekat, dan indikator risiko.\n- Tampilan beban kerja per anggota tim.\n- Catatan rapat dan keputusan yang terhubung ke tiap proyek.\n\n## Peran\nProject manager sekaligus developer: menyusun kebutuhan dari tim lalu membangun versi pertama.\n\n## Teknologi\nReact, TypeScript, Node.js (Express), PostgreSQL.',
  featured: false, published: false, order: 6,
};

const ojsTools: Project = {
  id: 'contoh-ojs-metadata-checker', title: 'OJS Metadata Checker',
  summary: 'Skrip dan antarmuka web untuk memeriksa metadata artikel Open Journal Systems sebelum diajukan ke indeks.',
  category: 'Automation tool', collection: 'engineering', year: '2026',
  tags: ['Python', 'OJS', 'Crossref', 'Automation'],
  imageUrl: '', demoUrl: '', githubUrl: '',
  details: '## Konteks\nMetadata artikel yang tidak lengkap (afiliasi, ORCID, DOI, referensi) membuat proses indeksasi jurnal tertunda.\n\n## Solusi\n- Mengambil metadata terbitan dari OJS dan memeriksanya terhadap daftar aturan.\n- Validasi DOI dan referensi melalui API Crossref.\n- Laporan per edisi yang menandai artikel mana yang perlu diperbaiki.\n\n## Peran\nPerancang aturan validasi dan pengembang alat.\n\n## Teknologi\nPython, REST API OJS, Crossref API, antarmuka web sederhana.',
  featured: false, published: false, order: 7,
};

const vrLab: Project = {
  id: 'contoh-vr-lab-jaringan', title: 'VR Lab Jaringan Komputer',
  summary: 'Simulasi VR untuk berlatih merakit dan mengonfigurasi jaringan komputer tanpa perangkat fisik.',
  category: 'XR & simulation', collection: 'xr-game', year: '2024',
  tags: ['Unity', 'C#', 'XR Interaction Toolkit', 'Meta Quest'],
  imageUrl: '', demoUrl: '', githubUrl: '',
  details: '## Konsep\nPeserta memasang kabel, menghubungkan switch dan router, lalu menguji koneksi antar-PC di ruang lab virtual.\n\n## Fitur\n- Interaksi tangan: ambil, colok, dan lepas kabel.\n- Skenario bertahap dari topologi star sampai subnetting sederhana.\n- Umpan balik langsung ketika konfigurasi salah.\n\n## Peran\nXR developer: interaksi, skenario latihan, dan optimasi performa di headset.\n\n## Teknologi\nUnity, C#, XR Interaction Toolkit, Meta Quest.',
  featured: false, published: false, order: 8,
};

const arHeritage: Project = {
  id: 'contoh-ar-jelajah-candi', title: 'AR Jelajah Candi',
  summary: 'Aplikasi AR yang menampilkan model 3D dan cerita relief candi ketika kamera diarahkan ke penanda di lokasi.',
  category: 'XR & simulation', collection: 'xr-game', year: '2023',
  tags: ['Unity', 'AR Foundation', 'Android', '3D'],
  imageUrl: '', demoUrl: '', githubUrl: '',
  details: '## Konsep\nPengunjung memindai penanda di area wisata dan melihat rekonstruksi 3D serta narasi singkat tentang relief.\n\n## Fitur\n- Pelacakan penanda gambar dan penempatan model di permukaan.\n- Narasi audio dua bahasa.\n- Mode kuis singkat setelah selesai menjelajah.\n\n## Peran\nDeveloper AR: integrasi model 3D, tracking, dan alur aplikasi.\n\n## Teknologi\nUnity, AR Foundation, Android.',
  featured: false, published: false, order: 9,
};

const typingGame: Project = {
  id: 'contoh-game-aksara', title: 'Aksara Run',
  summary: 'Game endless runner edukatif untuk belajar mengenali aksara Jawa sambil berlari menghindari rintangan.',
  category: 'Game development', collection: 'xr-game', year: '2023',
  tags: ['Unity', 'C#', 'Edukasi', 'Mobile'],
  imageUrl: '', demoUrl: '', githubUrl: '',
  details: '## Konsep\nKarakter berlari otomatis. Pemain harus melompat ke jalur yang berisi aksara yang sesuai dengan bunyi yang ditampilkan.\n\n## Fitur\n- Tingkat kesulitan naik bertahap.\n- Kamus aksara yang terbuka seiring progres.\n- Papan skor lokal.\n\n## Peran\nGame designer dan programmer.\n\n## Teknologi\nUnity, C#, Android.',
  featured: false, published: false, order: 10,
};

// ── Cyber security (KONTEN CONTOH, ganti dengan proyek asli) ──

const idsMl: Project = {
  id: 'contoh-ids-machine-learning', title: 'Intrusion Detection berbasis Machine Learning',
  summary: 'Sistem deteksi intrusi jaringan yang mengklasifikasikan lalu lintas normal dan serangan memakai model machine learning.',
  category: 'Cybersecurity', collection: 'engineering', year: '2026',
  tags: ['Python', 'Scikit-learn', 'CICIDS2017', 'Zeek', 'Network Security'],
  imageUrl: '', demoUrl: '', githubUrl: '',
  details: '## Konteks\nIDS berbasis signature hanya mengenali serangan yang sudah diketahui. Riset ini menguji apakah model machine learning dapat mengenali pola serangan dari fitur aliran (flow) jaringan.\n\n## Pendekatan\n- Dataset publik CICIDS2017 sebagai data latih dan uji.\n- Ekstraksi fitur flow, pembersihan data, dan penanganan kelas yang tidak seimbang.\n- Perbandingan Random Forest, XGBoost, dan MLP dengan metrik precision, recall, dan F1 per jenis serangan.\n- Prototipe yang membaca log Zeek dan menampilkan peringatan di dashboard.\n\n## Peran\nPeneliti dan developer: eksperimen model, evaluasi, dan prototipe dashboard.\n\n## Teknologi\nPython, Pandas, Scikit-learn, XGBoost, Zeek, Streamlit.\n\n## Pelajaran\nTingkat false positive lebih menentukan kegunaan IDS di lapangan daripada akurasi keseluruhan.',
  featured: false, published: false, order: 11,
};

const phishing: Project = {
  id: 'contoh-deteksi-phishing', title: 'PhishGuard — Deteksi URL Phishing',
  summary: 'Ekstensi browser dan API yang menilai risiko phishing sebuah URL dari struktur alamat, sertifikat, dan isi halaman.',
  category: 'Cybersecurity', collection: 'engineering', year: '2025',
  tags: ['Python', 'FastAPI', 'Machine Learning', 'Chrome Extension'],
  imageUrl: '', demoUrl: '', githubUrl: '',
  details: '## Konteks\nPhishing masih menjadi pintu masuk utama pencurian akun, termasuk akun email kampus dan penulis jurnal.\n\n## Solusi\n- Ekstraksi fitur URL: panjang, subdomain, karakter mencurigakan, umur domain, dan sertifikat TLS.\n- Model klasifikasi yang mengembalikan skor risiko beserta alasannya.\n- Ekstensi browser yang memberi peringatan sebelum pengguna memasukkan kata sandi.\n\n## Peran\nPengembang model, API, dan ekstensi browser.\n\n## Teknologi\nPython, FastAPI, LightGBM, JavaScript (Chrome Extension Manifest V3).\n\n## Pelajaran\nPenjelasan alasan peringatan membuat pengguna lebih percaya dan tidak langsung mengabaikannya.',
  featured: false, published: false, order: 12,
};

const webAudit: Project = {
  id: 'contoh-audit-keamanan-web', title: 'Audit Keamanan Aplikasi Web Internal',
  summary: 'Pengujian keamanan aplikasi web milik sendiri berdasarkan OWASP Top 10, lengkap dengan laporan temuan dan perbaikannya.',
  category: 'Cybersecurity', collection: 'engineering', year: '2025',
  tags: ['OWASP', 'Burp Suite', 'OWASP ZAP', 'Secure Coding'],
  imageUrl: '', demoUrl: '', githubUrl: '',
  details: '## Konteks\nSebelum rilis, aplikasi web yang dikembangkan tim perlu diuji terhadap kerentanan umum agar tidak bocor di produksi.\n\n## Ruang lingkup\n- Pengujian dilakukan pada lingkungan staging milik sendiri dengan izin tertulis.\n- Checklist OWASP Top 10: kontrol akses, injeksi, autentikasi, konfigurasi keamanan, dan komponen rentan.\n- Pemindaian otomatis dengan OWASP ZAP, dilanjutkan verifikasi manual dengan Burp Suite.\n\n## Hasil\n- Laporan temuan dengan tingkat keparahan dan langkah perbaikan.\n- Perbaikan diterapkan: header keamanan, validasi input, rate limiting login, dan pembaruan dependensi.\n- Pemindaian dependensi dimasukkan ke pipeline CI.\n\n## Peran\nPenguji keamanan dan pendamping developer saat perbaikan.',
  featured: false, published: false, order: 13,
};

const logSiem: Project = {
  id: 'contoh-siem-mini', title: 'Mini SIEM untuk Server Kampus',
  summary: 'Pengumpulan dan analisis log terpusat untuk mendeteksi brute force SSH, login mencurigakan, dan anomali trafik.',
  category: 'Cybersecurity', collection: 'engineering', year: '2026',
  tags: ['Wazuh', 'Elastic Stack', 'Docker', 'Linux'],
  imageUrl: '', demoUrl: '', githubUrl: '',
  details: '## Konteks\nLog server tersebar di banyak mesin sehingga tanda-tanda serangan baru diketahui setelah terlambat.\n\n## Solusi\n- Agen Wazuh di setiap server, log dikirim ke Elastic Stack.\n- Aturan deteksi untuk brute force SSH, eskalasi hak akses, dan perubahan file sistem penting.\n- Dashboard dan notifikasi ke Telegram untuk kejadian berprioritas tinggi.\n\n## Peran\nPerancang arsitektur, penulis aturan deteksi, dan penyusun SOP respons insiden.\n\n## Teknologi\nWazuh, Elasticsearch, Kibana, Docker, Linux.',
  featured: false, published: false, order: 14,
};

export const initialProjects: Project[] = [
  mugara, helix,
  jurnalAssistant, kampusChatbot, umkmApp, pmDashboard, ojsTools,
  idsMl, phishing, webAudit, logSiem,
  vrLab, arHeritage, typingGame,
];
