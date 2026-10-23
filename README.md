# Kang PDF

Alat berbasis browser untuk memisahkan PDF menjadi beberapa file dan menamainya otomatis berdasarkan teks di dalam dokumen.

Cocok untuk berkas administrasi seperti slip gaji, rapor, faktur, atau dokumen kependudukan yang perlu dipecah per halaman/per rentang lalu diberi nama sesuai isinya.

## Fitur

- Unggah PDF hingga 50 MB dan 300 halaman.
- Pratinjau seluruh halaman sebelum diproses.
- Pisahkan satu halaman menjadi satu file, atau bagi berdasarkan rentang halaman.
- Deteksi otomatis label seperti nama, NIK, nomor faktur, dan tanggal dari teks PDF.
- Nama file otomatis memakai template, misalnya `{Nama}_{NIK}` atau `{Nama}_{halaman}`.
- Edit nama setiap file sebelum diunduh.
- OCR untuk halaman hasil scan/foto menggunakan Tesseract.js (bahasa Indonesia + Inggris).
- Unduh hasil sebagai file PDF satuan atau satu arsip ZIP.
- Dokumen contoh berisi 5 slip gaji untuk mencoba aplikasi tanpa menyiapkan file.
- Seluruh proses berjalan di browser; file tidak diunggah ke server.

## Teknologi

- React 19 + TypeScript + Vite
- `pdf-lib` untuk memisahkan dan menulis ulang PDF
- `pdfjs-dist` untuk membaca teks dan merender halaman
- `tesseract.js` untuk OCR
- `jszip` untuk unduhan ZIP
- `lucide-react` untuk ikon

## Menjalankan secara lokal

Prasyarat: Node.js 20.19+ atau 22.12+.

```bash
npm install
npm run dev
```

Build produksi:

```bash
npm run build
npm run preview
```

Pemeriksaan kode:

```bash
npm run lint
```

## Batasan

- PDF terenkripsi/kata sandi belum didukung.
- OCR berjalan di perangkat dan bisa memakan waktu lebih lama untuk dokumen scan dalam jumlah banyak.
- Akurasi penamaan otomatis bergantung pada kualitas teks atau hasil OCR.
