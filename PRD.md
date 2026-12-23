# PRD — Sistem Manajemen Pembayaran Uang Bulanan Santri

## 1. Ringkasan Produk

**Nama produk:** SantriPay (nama sementara)
**Tujuan:** Membantu pesantren/pengelola asrama mencatat, menagih, dan memantau pembayaran uang bulanan santri secara otomatis. Sistem akan mendeteksi status pembayaran setiap tanggal 1 bulan berjalan.
**Target pengguna:** Admin keuangan pesantren (satu peran).

## 2. Masalah yang Diselesaikan

- Pencatatan pembayaran manual rentan salah dan sulit dilacak.
- Tidak ada deteksi otomatis santri yang belum bayar di awal bulan.
- Tidak ada pemantauan terpusat status tagihan per santri.
- Laporan keuangan bulanan memakan waktu.

## 3. Ruang Lingkup (MVP)

**Dalam ruang lingkup:**
- Manajemen data santri (CRUD).
- Manajemen tagihan bulanan per santri.
- Deteksi otomatis status pembayaran setiap tanggal 1 (via Supabase Edge Function + cron).
- Dashboard ringkasan (total tagihan, sudah bayar, belum bayar, terlambat).
- Riwayat pembayaran per santri.
- Cetak bukti pembayaran per transaksi.
- Login admin (satu peran).
- Notifikasi pengingat ke admin (email/WhatsApp opsional fase 2).

**Luar ruang lingkup (fase berikutnya):**
- Pembayaran online (payment gateway).
- Aplikasi mobile native.
- Multi-pesantren (multi-tenant).

## 4. Tech Stack

- Frontend: React (Vite) + Tailwind CSS.
- Backend: Supabase (PostgreSQL, Auth, Row Level Security, Edge Functions, Cron via pg_cron).
- Hosting: Vercel/Netlify (frontend), Supabase (backend).

## 5. Peran Pengguna

| Peran | Hak akses |
|-------|-----------|
| Admin | CRUD santri, tagihan, pembayaran, cetak bukti, laporan, pengaturan |

## 6. Entitas Data (Database)

### santri
- id (uuid, PK)
- nama (text)
- nis (text, unique)
- kelas (text)
- asrama (text)
- status (aktif/nonaktif)
- created_at

### tagihan
- id (uuid, PK)
- santri_id (FK)
- bulan (date, format YYYY-MM-01)
- nominal (numeric)
- status (belum_bayar / lunas / terlambat)
- jatuh_tempo (date) — default tanggal 1 bulan berjalan + 7 hari
- created_at

### pembayaran
- id (uuid, PK)
- tagihan_id (FK)
- jumlah (numeric)
- tanggal_bayar (date)
- metode (cash/transfer)
- catatan (text)
- created_by (uuid)
- created_at

### profiles
- id (uuid, PK, FK auth.users)
- nama
- role (admin)
- created_at

## 7. Aturan Bisnis

1. Setiap awal bulan (tanggal 1), sistem otomatis membuat tagihan baru untuk setiap santri aktif dengan nominal default dari pengaturan.
2. Status tagihan awal = "belum_bayar".
3. Jika tanggal 8 (atau H+7 dari tanggal 1) dan belum ada pembayaran, status berubah menjadi "terlambat".
4. Satu tagihan dapat memiliki banyak pembayaran parsial; status menjadi "lunas" jika total pembayaran >= nominal.
6. Admin dapat menonaktifkan santri (tidak akan dibuatkan tagihan baru).

## 8. Fitur Utama

### F1. Manajemen Santri
- Tambah/edit/hapus santri.
- Filter berdasarkan kelas/asrama/status.

### F2. Manajemen Tagihan
- Buat tagihan manual atau otomatis (cron).
- Lihat daftar tagihan per bulan.

### F3. Input Pembayaran
- Catat pembayaran parsial/penuh.
- Pilih metode (cash/transfer).
- Upload bukti (opsional fase 2).

### F4. Deteksi Otomatis (Cron)
- Edge Function dijalankan setiap tanggal 1 pukul 00:00.
- Membuat tagihan baru untuk santri aktif.
- Memperbarui status tagihan bulan lalu menjadi "terlambat" jika belum lunas.

### F5. Dashboard
- Kartu ringkasan: total santri aktif, total tagihan bulan ini, sudah lunas, belum bayar, terlambat.
- Grafik tren 6 bulan terakhir.

### F6. Riwayat Pembayaran 12 Bulan
- Halaman riwayat pembayaran per santri untuk 12 bulan ke belakang.
- Tampilkan nominal tagihan, status, total terbayar, sisa, dan detail transaksi per bulan.
- Ringkasan: total tagihan, total terbayar, bulan lunas, terlambat.

### F7. Cetak Bukti Pembayaran
- Cetak kwitansi/struk pembayaran per transaksi.
- Tampilkan: nomor kwitansi, nama santri, NIS, kelas, bulan tagihan, jumlah dibayar, metode, tanggal bayar, admin pencatat.
- Format siap cetak (print-friendly) dan bisa disimpan PDF.

### F8. Laporan
- Export CSV/PDF per bulan.

### F7. Autentikasi & Autorisasi
- Supabase Auth (email/password).
- RLS berdasarkan role.

## 9. Non-Fungsional

- Responsif (mobile-first).
- Waktu muat halaman < 2 detik.
- Data sensitif dilindungi RLS.
- Backup harian (Supabase managed).

## 10. Metrik Keberhasilan

- 100% santri aktif mendapat tagihan otomatis setiap tanggal 1.
- Waktu input pembayaran < 30 detik.
- Laporan bulanan tersedia dalam 1 klik.

## 11. Risiko

- Cron gagal berjalan → mitigasi: monitoring + alert.
- Data duplikat tagihan → mitigasi: unique constraint (santri_id, bulan).
- Akses tidak sah → mitigasi: RLS + role check.