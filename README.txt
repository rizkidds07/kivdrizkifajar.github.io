KULINER JAKPUS — WEBGIS STORYMAP + DASHBOARD
Project UAS Kartografi Terintegrasi & Visualisasi Data (KIVD)

HALAMAN
index.html     Beranda dan ringkasan
story.html     StoryMap dengan sinkronisasi scroll dan peta
map.html       Peta interaktif, informasi atribut, filter fasilitas dan lokasi pengguna
dashboard.html Dashboard analitik terhubung dengan data asli, filter gabungan, grafik yang dapat diklik, peta tematik, tabel, dan ekspor CSV

CARA MENJALANKAN
Ekstrak semua file ke satu folder. Buka index.html, atau jalankan
python -m http.server 8000
lalu buka http://localhost:8000. Untuk GitHub Pages, unggah seluruh isi folder
ke root repository yang sudah digunakan (pertahankan .git pada folder lama).
Tidak perlu menjalankan build atau memasang library. Leaflet dan ikon disertakan lokal.
Basemap Esri dan foto eksternal StoryMap memerlukan internet; tersedia peta
batas wilayah lokal (tanpa jalan) sebagai alternatif.

SUMBER DAN BATASAN
Layer titik kuliner dan batas kecamatan menggunakan data asli proyek.
Batas kecamatan: Lapak GIS 2024 menurut atribut layer. Dataset bukan sensus lengkap.
Atribut harga, rating, akses disabilitas, dll, dipertahankan apa adanya.
Dashboard menandai harga tidak lazim untuk pemeriksaan, tanpa mengubah nilai asli.
