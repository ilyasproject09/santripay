# Alur Cara Kerja Sistem — Manajemen Pembayaran Uang Bulanan Santri

## 1. Alur Umum (High-Level)

```
[Admin input data santri]
        |
        v
[Santri aktif tersimpan di DB]
        |
        v
[Tanggal 1 setiap bulan — Cron Supabase]
        |
        +--> Buat tagihan baru (status: belum_bayar) untuk tiap santri aktif
        +--> Update tagihan bulan lalu -> "terlambat" jika belum lunas
        |
        v
[Admin input pembayaran]
        |
        v
[Status tagihan diperbarui (lunas/parsial)]
        |
        v
[Admin melihat status di dashboard]
```

## 2. Alur Detail per Fitur

### 2.1 Pendaftaran Santri
1. Admin login ke sistem.
2. Buka menu "Santri" -> "Tambah Santri".
3. Isi form: nama, NIS, kelas, asrama.
4. Simpan -> data tersimpan di tabel `santri`.
5. Santri dengan status "aktif" akan otomatis masuk siklus tagihan bulanan.

### 2.2 Deteksi Otomatis Tanggal 1 (Cron)
Dijalankan oleh Supabase Edge Function yang dipicu `pg_cron` setiap tanggal 1 pukul 00:00 WIB.

**Langkah:**
1. Ambil semua santri dengan status = aktif.
2. Untuk setiap santri:
   a. Cek apakah tagihan untuk bulan berjalan sudah ada (unique constraint santri_id + bulan).
   b. Jika belum, buat tagihan baru:
      - bulan = tanggal 1 bulan berjalan
      - nominal = nominal default dari tabel `pengaturan`
      - status = "belum_bayar"
      - jatuh_tempo = tanggal 8 bulan berjalan (H+7)
3. Update tagihan bulan sebelumnya:
   - Jika status != "lunas" dan tanggal sekarang > jatuh_tempo -> set status = "terlambat".
4. Catat log eksekusi cron (sukses/gagal) untuk monitoring.

### 2.3 Input Pembayaran
1. Admin buka menu "Pembayaran" atau detail santri.
2. Pilih tagihan yang akan dibayar.
3. Isi form: jumlah, tanggal bayar, metode (cash/transfer), catatan.
4. Simpan -> insert ke tabel `pembayaran`.
5. Sistem menghitung total pembayaran untuk tagihan tersebut:
   - Jika total >= nominal -> status = "lunas".
   - Jika total > 0 dan < nominal -> status = "parsial" (masih dianggap belum lunas untuk deteksi terlambat, tapi ditampilkan parsial).
6. Tampilkan konfirmasi dan update dashboard.

### 2.4 Dashboard Admin
- Kartu: Total santri aktif, Total tagihan bulan ini, Lunas, Belum bayar, Terlambat.
- Tabel: daftar santri dengan status tagihan bulan berjalan.
- Filter: kelas, asrama, status.
- Grafik: tren pembayaran 6 bulan terakhir.

### 2.6 Cetak Bukti Pembayaran
1. Setelah input pembayaran, admin klik "Cetak Bukti" pada transaksi.
2. Sistem menampilkan halaman kwitansi siap cetak (print-friendly).
3. Admin cetak via browser (Ctrl+P) atau simpan sebagai PDF.
4. Isi kwitansi: nomor kwitansi (id pembayaran), nama santri, NIS, kelas, bulan tagihan, nominal tagihan, jumlah dibayar, sisa, metode, tanggal bayar, nama admin pencatat.

### 2.7 Riwayat Pembayaran 12 Bulan
1. Admin pilih santri dari dropdown.
2. Sistem menampilkan tabel 12 bulan ke belakang: bulan, nominal, status, terbayar, sisa, transaksi.
3. Klik transaksi untuk melihat detail pembayaran per bulan.
4. Ringkasan: total tagihan, total terbayar, bulan lunas, terlambat.

### 2.8 Laporan
1. Admin pilih bulan dan format (CSV/PDF).
2. Sistem generate laporan: daftar santri, nominal, status, tanggal bayar, total.
3. Download file.

## 3. Alur Status Tagihan

```
[Tagihan dibuat] -> status: belum_bayar
        |
        +-- (pembayaran parsial) -> parsial
        +-- (pembayaran penuh) -> lunas
        +-- (tanggal > jatuh_tempo & belum lunas) -> terlambat
        +-- (dibatalkan admin) -> dibatalkan
```

## 4. Alur Autentikasi & Autorisasi

1. User login via Supabase Auth (email/password).
2. Setelah login, ambil role dari tabel `profiles`.
3. Frontend menampilkan menu sesuai role.
4. Supabase RLS membatasi akses data:
   - Admin: akses semua.

## 5. Alur Notifikasi (Fase 2)

1. Cron tambahan H-3 sebelum jatuh tempo: kirim pengingat ke admin untuk santri yang belum bayar.
2. Cron H+1 setelah jatuh tempo: kirim notifikasi terlambat.
3. Channel: email (Supabase) atau WhatsApp (API pihak ketiga).

## 6. Arsitektur Teknis

```
[Browser - React + Tailwind]
        |
        | HTTPS
        v
[Supabase]
  - Auth (login/session)
  - PostgREST (CRUD + RLS)
  - Edge Functions (cron logic)
  - Storage (bukti pembayaran, fase 2)
  - Realtime (update dashboard live)
        |
        v
[PostgreSQL + pg_cron]
```

## 7. Struktur Folder (Frontend)

```
src/
  components/
    ui/          # komponen reusable (button, card, modal)
    layout/      # sidebar, navbar
  pages/
    Login.jsx
    Dashboard.jsx
    Santri.jsx
    Tagihan.jsx
    Pembayaran.jsx
    Laporan.jsx
  services/
    supabase.js  # client init
    santri.js    # query helpers
    tagihan.js
    pembayaran.js
  hooks/
    useAuth.js
    useRole.js
  App.jsx
  main.jsx
```

## 8. Edge Function: deteksi-pembayaran

**Path:** `supabase/functions/deteksi-pembayaran/index.ts`

**Trigger:** pg_cron `0 0 1 * *` (tanggal 1, jam 00:00).

**Pseudo:**
```
const santriAktif = await supabase.from('santri').select('*').eq('status','aktif')
const bulanIni = firstDayOfMonth(now)
const bulanLalu = firstDayOfMonth(prevMonth)

for (s of santriAktif) {
  const exists = await supabase.from('tagihan').select('id').eq('santri_id', s.id).eq('bulan', bulanIni)
  if (!exists) {
    await supabase.from('tagihan').insert({ santri_id: s.id, bulan: bulanIni, nominal: defaultNominal, status: 'belum_bayar', jatuh_tempo: bulanIni + 7 days })
  }
}

// update terlambat
await supabase.from('tagihan').update({ status: 'terlambat' })
  .eq('status', 'belum_bayar')
  .lt('jatuh_tempo', today)
  .eq('bulan', bulanLalu)
```

## 9. Checklist Implementasi (MVP)

- [ ] Setup project React + Vite + Tailwind
- [ ] Setup Supabase project + tabel + RLS
- [ ] Implementasi Auth + role
- [ ] CRUD Santri
- [ ] CRUD Tagihan + pembayaran
- [ ] Edge Function cron deteksi pembayaran
- [ ] Dashboard admin
- [ ] Cetak bukti pembayaran
- [ ] Riwayat pembayaran 12 bulan
- [ ] Laporan CSV
- [ ] Testing & deploy