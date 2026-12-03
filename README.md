# PeDSStriaN — DSS Prioritas Pedestrian Jatinangor

PeDSStriaN adalah aplikasi web untuk menentukan prioritas intervensi infrastruktur pedestrian pada segmen jalan di Kecamatan Jatinangor, Kabupaten Sumedang. Aplikasi menggunakan Analytic Hierarchy Process (AHP) untuk pembobotan kriteria dan Technique for Order Preference by Similarity to Ideal Solution (TOPSIS) untuk menghasilkan skor dan peringkat prioritas.

Perhitungan berjalan di browser menggunakan React dan TypeScript. Peta interaktif menggunakan Leaflet dengan geometri jalan OpenStreetMap (OSM) dan batas wilayah Badan Informasi Geospasial (BIG).

## Identitas Kelompok

| Nama | NPM |
| --- | --- |
| Muhammad Fathin Raihan | 140810240026 |
| Hamzah Abdillah Gabriela | 140810240029 |
| Renadi Wilantara | 140810240061 |
| Zedka Yaswa Ahmadetya | 140810240069 |
| Muhammad Rizky Khatami | 140810240073 |

**Program Studi:** Teknik Informatika  
**Mata Kuliah:** Decision Support Systems

## Fitur

- Peta interaktif segmen jalan dan daftar peringkat prioritas yang saling terhubung.
- Detail segmen yang mencakup panjang, kelas jalan, identitas OSM, dan kelayakan analisis.
- Pengubahan 17 indikator kondisi pedestrian dan perhitungan ulang prioritas.
- Penilaian berpasangan AHP dengan pemeriksaan rasio konsistensi (CR).
- Perbandingan skor dan peringkat antara kondisi awal dan skenario pengguna.
- Penyimpanan skenario di browser serta ekspor dan impor skenario JSON.
- Ekspor dan impor indikator CSV untuk pembaruan data secara massal.

## Data

Geometri jalan dan batas wilayah tersedia di `data/source/`. Snapshot jaringan OSM pada peta sumber bertanggal 5 Oktober 2026 dan mencakup 2.677 fitur jalan yang telah dipotong sesuai batas Jatinangor. Data OSM menggunakan atribusi [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), sedangkan metadata batas BIG tersimpan pada berkas sumber.

Penilaian mencakup koridor bernama. Jalan tanpa nama ditampilkan sebagai konteks peta. Segmen disaring berdasarkan cakupan wilayah (CR1), relevansi pedestrian (CR2), dan hubungan dengan generator perjalanan (CR3). Pada data awal terdapat 839 segmen kandidat dan 645 segmen yang lolos screening.

Kondisi pedestrian, hubungan dengan generator perjalanan, dan penilaian AHP awal menggunakan data sintetis. Pembangkit indikator menggunakan seed `42` sehingga data dapat direproduksi. Hasil pemeringkatan merupakan simulasi yang memerlukan data lapangan dan penilaian pemangku kepentingan untuk penerapan empiris.

## Metode Perhitungan

AHP menggunakan lima kriteria utama dan 17 subkriteria. Bobot global setiap subkriteria diperoleh dengan mengalikan bobot kriteria induk dan bobot lokalnya. Pengguna dapat menerapkan penilaian ketika semua matriks memenuhi CR < 0,10.

TOPSIS menormalisasi indikator, menerapkan bobot global AHP, lalu menghitung kedekatan setiap alternatif terhadap solusi ideal sesuai arah urgensi intervensi. Skor yang lebih tinggi menunjukkan prioritas relatif yang lebih tinggi. Skor dan peringkat dihitung ulang ketika kondisi, bobot, atau cakupan alternatif berubah. Pencarian dan pilihan Top-N mengatur tampilan hasil.

## Keterbatasan dan Asumsi

- **Data sintetis.** Indikator kondisi, hubungan dengan generator perjalanan, dan penilaian AHP awal dibangkitkan, bukan hasil pengukuran. Hasil peringkat adalah simulasi dan belum dapat dipakai sebagai rekomendasi intervensi tanpa data lapangan dan penilaian pemangku kepentingan.
- **Pengaruh kelas jalan.** Pembangkit data memberi nilai lalu lintas dan arus pedestrian lebih tinggi pada jalan arteri (trunk, primary, secondary). Pada data awal, peringkat teratas didominasi jalan arteri karena rancangan data, bukan karena temuan empiris.
- **Bobot awal.** Hanya kriteria utama Paparan lalu lintas yang diberi nilai dua kali kriteria lain. Seluruh subkriteria dalam satu kelompok dibandingkan setara, sehingga bobot global subkriteria bergantung pada jumlah subkriteria dalam kelompoknya.
- **Segmentasi.** Jalan bernama dipotong pada setiap persimpangan sehingga ada segmen yang sangat pendek (pada data awal 149 dari 645 segmen lolos berukuran di bawah 20 m). Panjang segmen tidak ikut dalam perhitungan skor.
- **Skor relatif.** Skor TOPSIS bergantung pada himpunan alternatif yang dinilai, sehingga mengubah cakupan analisis dapat menggeser peringkat. Skor tidak menyatakan jenis intervensi, biaya, atau panjang yang perlu ditangani.
- **Arah urgensi.** Arah setiap indikator ditetapkan di `src/model/criteria.ts` dan perlu ditinjau bersama pemangku kepentingan sebelum penerapan empiris.
- **Ambang konsistensi.** Aplikasi memakai CR < 0,10 untuk semua ukuran matriks. Saaty menyarankan ambang lebih ketat untuk matriks kecil (0,05 untuk n = 3 dan 0,08 untuk n = 4).

## Rujukan Metode

- Saaty, T. L. (1980). *The Analytic Hierarchy Process*. McGraw-Hill. Dasar AHP, skala 1–9, rasio konsistensi, dan indeks acak (RI).
- Hwang, C. L., & Yoon, K. (1981). *Multiple Attribute Decision Making: Methods and Applications*. Springer. Dasar TOPSIS.

## Struktur File

```text
.
├── data/source/
│   ├── jatinangor_boundary.geojson  # Batas wilayah Jatinangor dari BIG
│   └── jatinangor_roads.geojson     # Geometri jalan dari OpenStreetMap
├── public/data/
│   └── study.json                  # Dataset segmen dan indikator yang dimuat aplikasi
├── scripts/
│   └── prepare_data.py             # Pembentukan segmen dan pembangkitan indikator sintetis
├── src/
│   ├── components/
│   │   ├── StudyMap.tsx            # Peta, pemilihan segmen, dan warna prioritas
│   │   ├── SegmentEditor.tsx       # Formulir kondisi dan kelayakan segmen
│   │   └── WeightEditor.tsx        # Formulir perbandingan AHP dan pratinjau bobot
│   ├── model/
│   │   ├── criteria.ts            # Definisi indikator, satuan, dan arah urgensi
│   │   ├── decision.ts            # Perhitungan AHP, bobot global, dan TOPSIS
│   │   └── study.ts               # Tipe data, kelayakan, validasi skenario, dan impor CSV
│   ├── App.tsx                    # Halaman utama, skenario, dan penghubung antarkomponen
│   ├── main.tsx                   # Memuat dataset dan menjalankan aplikasi React
│   ├── style.css                  # Tampilan dan tata letak responsif
│   └── env.d.ts                   # Deklarasi tipe lingkungan Vite
├── tests/
│   └── model.test.mjs             # Pengujian numerik dan validasi data skenario
├── index.html                     # Dokumen HTML awal aplikasi
├── package.json                   # Dependensi dan perintah pengembangan
├── package-lock.json              # Versi dependensi untuk instalasi yang konsisten
├── tsconfig.json                  # Konfigurasi pemeriksaan TypeScript
├── .gitignore                     # Daftar berkas yang diabaikan Git
└── README.md                      # Dokumentasi aplikasi
```

Alur data dimulai dari geometri pada `data/source/`, diproses oleh `scripts/prepare_data.py`, lalu disimpan ke `public/data/study.json`. Aplikasi memuat dataset tersebut melalui `src/main.tsx`. Perubahan kondisi dan bobot dikelola oleh `src/App.tsx`, dihitung melalui `src/model/decision.ts`, dan ditampilkan pada peta serta daftar peringkat.

Folder `node_modules/` terbentuk saat instalasi dependensi, sedangkan `dist/` terbentuk saat build produksi. Keduanya diabaikan oleh Git.

## Menjalankan Aplikasi

Gunakan Node.js 22.19 atau lebih baru. Jalankan perintah berikut dari direktori utama repositori.

```sh
npm ci
npm run dev
```

Buka alamat lokal yang ditampilkan Vite.

Untuk menjalankan pengujian numerik dan membuat build produksi, gunakan perintah berikut.

```sh
npm test
npm run build
```

Hasil build tersedia di `dist/` dan dapat disajikan melalui server web statis.

## Membangkitkan Ulang Data Sintetis

Gunakan Python dan jalankan perintah berikut dari direktori utama repositori.

```sh
python scripts/prepare_data.py
```

Script membaca data geospasial dari `data/source/` dan menyimpan dataset aplikasi ke `public/data/study.json`.

## Penggunaan

1. Buka **Peta prioritas** dan pilih segmen dari peta atau daftar peringkat.
2. Periksa detail segmen, lalu ubah indikator kondisi dan tekan **Terapkan & hitung ulang**.
3. Buka **Bobot AHP** untuk mengubah kepentingan relatif kriteria, memeriksa CR, dan menerapkan bobot.
4. Buka **Skenario** untuk membandingkan hasil, memberi nama skenario, serta mengekspor atau mengimpor JSON.
5. Untuk pembaruan massal, ekspor indikator CSV, ubah nilai dengan ID segmen dan urutan kolom yang sama, lalu impor kembali. Gunakan titik sebagai pemisah desimal.

Skenario kerja tersimpan di browser pada alamat aplikasi yang sama. Ekspor JSON memungkinkan skenario dibuka kembali pada browser atau perangkat lain dengan versi dataset yang sesuai.
