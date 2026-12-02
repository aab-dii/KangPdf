# Kang PDF — Design System Specification (`design.md`)

Dokumen ini mendefinisikan sistem visual, token desain, tipografi, dan aturan komponen untuk **Kang PDF** dengan pendekatan **Soft Neo-Brutalism (Playful Tactile UI)**.

---

## 1. Filosofi Desain

* **Taktil & Kertas Fisik:** Menggunakan metafora dokumen kertas, map arsip, dan stiker label untuk membangun rasa familier pada alat administrasi.
* **Kontras Tinggi & Jujur:** Menghindari gradasi gelap generik (*dark mode AI slop*) dan menggantinya dengan latar krem hangat, permukaan putih bersih, serta garis tepi hitam tegas (`#18181B`).
* **Local-First Trust:** Menonjolkan status pemrosesan *100% Client-Side* melalui lencana status hijau mint yang selalu terlihat di bilah atas.

---

## 2. Palet Warna & Token

| Token | Hex | Kegunaan Utama |
| :--- | :--- | :--- |
| `paper` | `#FBF9F5` | Latar belakang utama kontainer aplikasi (*warm off-white*) |
| `cream` | `#F4F0E8` | Latar luar (*canvas background*) & area footer |
| `surface` | `#FFFFFF` | Kartu komponen, navbar, dan area *dropzone* |
| `ink` | `#18181B` | Teks utama, garis tepi (*border*), dan bayangan keras (*shadow*) |
| `sunny` | `#FACC15` | Tombol aksi utama (*Primary CTA*), sorotan teks, & tab aktif |
| `sunnysoft` | `#FDE047` | Lencana ikon kartu privasi |
| `mint` | `#4ADE80` | Indikator status *100% Client-Side* & tombol eksekusi proses |
| `periwinkle` | `#93C5FD` | Stiker informasi melayang (*Zero Upload Server*) & lencana fitur 01 |
| `tealbox` | `#5EEAD4` | Wadah ikon unggah berkas & lencana fitur 02 |
| `coral` | `#FB7185` | Tag ekstensi berkas (`PDF`) & status peringatan/reset |

---

## 3. Tipografi

* **Primary UI & Display (`Plus Jakarta Sans`)**
  * **Hero Headline (`H1`):** `30px` – `38px` (`text-3xl sm:text-[38px]`), Weight `800` (*ExtraBold*), Line-height `1.12`, Tracking `-0.025em`.
  * **Section & Card Title (`H2` / `H3`):** `16px` – `24px`, Weight `800` (*ExtraBold*).
  * **Body Copy:** `14px` – `16px`, Weight `500` (*Medium*), Warna `#3F3F46` (`zinc-700`).
* **Technical & Metadata (`JetBrains Mono`)**
  * **Badge, Label & Status:** `11px` – `12px`, Weight `600`–`700`, digunakan untuk indikator RAM, ukuran file, nomor urut fitur (`01 / Smart Rename`), dan kode tag (`Nama:`, `NIK:`).

---

## 4. Garis Tepi & Bayangan (*Borders & Hard Shadows*)

Berbeda dari bayangan lembut (*soft blur shadow*), seluruh elemen interaktif memakai bayangan solid tanpa blur:

* **Ketebalan Garis Tepi:**
  * Kontainer utama, kartu, tombol, dan *dropzone*: `2px solid #18181B` (`border-2 border-ink`).
  * Lencana kecil (*pill badge*) dan input form: `1.5px solid #18181B` (`border-[1.5px] border-ink`).
* **Token Bayangan (`boxShadow`):**
  * `shadow-brutal-sm`: `2px 2px 0px 0px #18181B` (Pill badge, ikon kotak, tab aktif)
  * `shadow-brutal-btn`: `3px 3px 0px 0px #18181B` (Tombol aksi utama)
  * `shadow-brutal`: `4px 4px 0px 0px #18181B` (Kartu fitur 3 kolom)
  * `shadow-brutal-md`: `5px 5px 0px 0px #18181B` (Kartu *dropzone* utama)
  * `shadow-brutal-lg`: `6px 6px 0px 0px #18181B` (Bingkai luar aplikasi)

---

## 5. Spesifikasi Komponen & Interaksi

### A. Tombol Taktil (`.brutal-btn`)
* **Default:** `translate(0, 0)`, shadow `3px 3px 0px #18181B`.
* **Hover:** Bergeser ke kiri atas `translate(-2px, -2px)`, shadow membesar menjadi `6px 6px 0px #18181B`.
* **Active (Klik):** Menekan ke dalam `translate(2px, 2px)`, shadow menyusut menjadi `1px 1px 0px #18181B`.

### B. Area Unggah (*Dropzone Workspace*)
* **Empty State:** Area dalam menggunakan garis putus-putus (`border-2 border-dashed border-ink/60`) dengan satu tombol aksi utama (`Pilih File PDF`). Saat file diseret ke atasnya (`.dropzone-active`), latar berubah menjadi kuning lembut (`#FEF9C3`).
* **Workspace State:** Menggantikan *empty state* secara langsung (*in-place*) setelah file dipilih, menampilkan nama file, ukuran berkas, pilihan 3 mode pemisahan (`Pisah per Halaman`, `Rentang Kustom`, `Deteksi Label Teks`), serta tombol eksekusi lokal.

### C. Kartu Fitur Bawah (3-Column Grid)
* Menggunakan radius sudut `16px` (`rounded-2xl`), padding `20px` (`p-5`), ikon berbingkai kotak berwarna di pojok kiri atas, dan penomoran indeks berformat monospace di bagian bawah kartu.

---

## 6. Struktur Tata Letak (*Layout Grid*)

1. **Outer Canvas:** Latar `cream` dengan pola titik halus (`radial-gradient(#18181B 0.75px, transparent 0.75px)` jarak `24px`).
2. **App Shell Container:** Lebar maksimum `1024px` (`max-w-5xl`), sudut `24px` (`rounded-[24px]`).
3. **Top Header:** Bilah navigasi fleksibel berisi identitas merek di kiri, tautan jangkar di tengah, dan lencana status privasi *Client-Side* di kanan.
4. **Hero & Workspace Split (`12-Column Grid`):**
   * **5 Kolom Kiri:** Lencana OCR, judul utama dengan sorotan stabilo kuning, dan deskripsi singkat.
   * **7 Kolom Kanan:** Kartu interaktif *Dropzone* / *File Workspace* dengan stiker melayang `Zero Upload Server` di sudut kanan atas.
5. **Feature Breakdown (`3-Column Grid`):** Ringkasan kapabilitas inti (*Deteksi Label Otomatis*, *Mode Fleksibel*, *Privasi 100% Terjaga*).