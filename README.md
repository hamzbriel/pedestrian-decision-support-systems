# Lintas — DSS prioritas pedestrian Jatinangor

Web React dan TypeScript untuk menjalankan AHP dan TOPSIS di browser. Leaflet menampilkan jaringan jalan dalam GeoJSON lokal. Seluruh fungsi inti dapat dipakai tanpa internet setelah dependensi terpasang.

## Menjalankan

Dari direktori utama repositori, gunakan Node 22.19 atau lebih baru.

```sh
npm ci
npm run dev
```

Buka alamat lokal yang ditampilkan Vite. Untuk pemeriksaan numerik jalankan `npm test`. Untuk memeriksa TypeScript dan menghasilkan web statis di `dist/`, jalankan `npm run build`.

## Urutan membaca dan mempresentasikan kode

| Tahap          | Berkas                              | Pertanyaan saat presentasi                                                              |
| -------------- | ----------------------------------- | --------------------------------------------------------------------------------------- |
| 1. Data        | `scripts/prepare_data.py`           | Dari mana jalan berasal dan bagaimana segmen dibentuk?                                  |
| 2. Indikator   | `src/model/criteria.ts`             | Apa yang diukur oleh 17 subkriteria pada Tabel VII?                                     |
| 3. Perhitungan | `src/model/decision.ts`             | Bagaimana perbandingan AHP menjadi bobot global dan bagaimana TOPSIS memakai bobot itu? |
| 4. Skenario    | `src/model/study.ts`                | Data apa yang berubah ketika pengguna mencoba skenario?                                 |
| 5. Interaksi   | `src/App.tsx` dan `src/components/` | Bagaimana formulir mengubah hasil di tabel dan peta?                                    |
| 6. Verifikasi  | `tests/model.test.mjs`              | Apakah hasil numerik cocok dengan contoh yang bisa dihitung tangan?                     |

## Tahap 1 — geometri dan data simulasi

Sumber lokal ada di folder `data/source`. Batas BIG berisi poligon Jatinangor, Sumedang. Snapshot jaringan OSM pada peta paper bertanggal 5 Oktober 2026. Semua 2.677 fitur jalan sudah dipotong ke batas wilayah saat persiapan peta sumber. Periksa atribusi [OpenStreetMap](https://www.openstreetmap.org/copyright) dan metadata batas di snapshot. Pembangkit ulang dapat dijalankan dari folder aplikasi dengan `python scripts/prepare_data.py` (Python standar).

Cakupan demo adalah jalan bernama. Potong garis di verteks yang dipakai lebih dari satu fitur. Tidak ada pemotongan otomatis berdasarkan perubahan kondisi lapangan. Jalan tanpa nama tampil sebagai konteks. ID menggabungkan OSM way, fitur potongan, dan urutan bagian. ID terikat versi snapshot.

CR1 mengikuti hasil pemotongan batas. CR2 menggunakan kelas jalan sebagai pendekatan dan mengecualikan motorway. CR3 mensimulasikan keberadaan akses generator pada ujung segmen. Ketiganya menentukan kelayakan. Untuk penggunaan empiris, verifikasi akses pedestrian, topologi simpang bertingkat, akses generator, dan perubahan fasilitas per segmen.

Generator menghasilkan indikator langsung dengan seed 42 dan ID stabil. Kecepatan, lalu lintas dan arus pedestrian bergantung pada kelas jalan. Kontinuitas dibatasi oleh ketersediaan fasilitas. Kondisi, koneksi generator, kepadatan generator, jarak berjalan ke halte, dan penilaian ahli merupakan asumsi simulasi. Jarak halte empiris memerlukan jaringan pejalan kaki serta posisi halte terverifikasi. Nilai tanpa pengamatan memerlukan penanganan data hilang secara eksplisit saat mengganti data sintetis.

## Tahap 2 — mesin keputusan

Enam matriks resiprokal mewakili satu penilai simulasi. Matriks pertama membandingkan lima kriteria utama. Lima matriks sisanya membandingkan subkriteria dalam tiap kelompok. Vektor eigen utama memberi bobot lokal. Bobot global adalah bobot induk dikali bobot lokal. Formulir menerapkan matriks jika semua CR di bawah 0,10. Matriks dua unsur selalu konsisten.

TOPSIS menormalisasi setiap kolom dengan norma vektor, menerapkan bobot global, lalu mencari ideal urgensi sesuai arah preferensi. Misalnya lebar trotoar kecil meningkatkan urgensi, sedangkan proporsi permukaan rusak yang besar meningkatkan urgensi. Skor adalah jarak ke ideal negatif dibagi jumlah kedua jarak. Kolom nol memberi kontribusi nol. Jika semua alternatif identik, aplikasi memberi skor netral 0,5 dan peringkat bersama. Hasil bersifat relatif terhadap alternatif aktif. Pencarian dan Top-N hanya mengatur tampilan.

## Tahap 3 — demonstrasi di kelas

1. Pada **Peta prioritas**, pilih segmen dari daftar. Periksa geometri, ID OSM, kelayakan, skor, dan peringkat awal.
2. Buka **Kondisi fasilitas** pada detail segmen. Ubah lebar geometris, terapkan lalu bandingkan skor awal dengan skor skenario. Urutan bisa tetap sama.
3. Pada **Bobot AHP**, ubah satu perbandingan, baca CR dan terapkan bobot konsisten. Bobot dan kondisi berlaku pada skenario kerja yang sama.
4. Pada **Skenario**, bandingkan peringkat awal dan peringkat saat ini. Ekspor JSON, pulihkan kondisi awal, lalu impor kembali JSON untuk mengulang percobaan. Data kerja tersimpan di browser pada alamat aplikasi yang sama.
5. Untuk pembaruan massal, ekspor CSV indikator, edit nilai pada baris yang dipilih, lalu impor. Gunakan ID segmen yang sama dan titik untuk desimal.

Untuk perhitungan tangan lihat tes dua alternatif dengan kecepatan dan lebar masing-masing 3 dan 4, berbobot 0,75 dan 0,25. Dengan arah urgensi yang berlawanan, skor akhir adalah 0,25 dan 0,75. Angka simulasi proyek mendemonstrasikan perilaku model. Validasi urgensi lapangan memerlukan pengukuran lokal dan penilaian pemangku kepentingan.
