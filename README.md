# NICO REV AI

Aplikasi revenue management hotel: login, level user, dan data per properti yang tersimpan online.

## Di mana data disimpan?

GitHub hanya menyimpan **kode**. Data properti disimpan di **Supabase** (database + login).

| Mode | Kapan | Data disimpan di |
| --- | --- | --- |
| Lokal | Supabase belum dihubungkan | Browser itu saja, hilang kalau cache dihapus |
| Cloud | Dua variabel Supabase diisi | Database, bisa dibuka dari perangkat mana pun setelah login |

## Mengaktifkan login & database

1. Buat project **baru** di [supabase.com](https://supabase.com) (khusus aplikasi ini).
2. **SQL Editor** > tempel seluruh isi `supabase/schema.sql` > Run.
3. **Project Settings > API**: catat Project URL dan anon / publishable key. Jangan pernah memakai `service_role` / secret key di aplikasi.
4. GitHub repo > **Settings > Secrets and variables > Actions > Variables**, tambah `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`.
5. GitHub repo > **Settings > Pages > Source**: pilih **GitHub Actions**. Setiap push ke `main` otomatis tayang.
6. Supabase > **Authentication > URL Configuration**: isi Site URL dan Redirect URLs dengan alamat aplikasi (untuk konfirmasi email dan reset password).
7. Buka aplikasi, daftar dengan email Anda, lalu jalankan di SQL Editor:

   ```sql
   select public.make_master('email@anda.com');
   ```

8. AI: Supabase > **Edge Functions**, buat function bernama `gemini`, tempel isi `supabase/functions/gemini/index.ts`, matikan "Verify JWT" (function ini memeriksa login sendiri), lalu tambah secret `GEMINI_API_KEY`.

Email bawaan Supabase dibatasi beberapa email per jam. Untuk pemakaian tim, hubungkan SMTP sendiri di Authentication.

## Level user

| Level | Properti | Ubah data | SOP | Atur user | Hapus user |
| --- | --- | --- | --- | --- | --- |
| master | Semua | Ya | Ya | Semua | Ya |
| admin | Semua | Ya | Ya | Editor & viewer | Tidak |
| editor | Yang ditugaskan | Ya | Lihat | Tidak | Tidak |
| viewer | Yang ditugaskan | Tidak | Lihat | Tidak | Tidak |

Pendaftar baru berstatus **menunggu** dan tidak bisa melihat apa pun sampai disetujui di menu **User & Akses**. Aturan ini ditegakkan di database, bukan hanya di tampilan.

## Memindahkan data lama

Data lama terikat ke browser **dan alamat situs** tempat data itu dibuat. Buka versi baru di alamat yang sama, lalu **Settings > Unduh backup**; di versi online pilih **Impor file backup**.

## Development

```bash
npm install
cp .env.example .env.local
npm run dev
```

`npm run lint` memeriksa tipe, `npm run build` membuat hasil akhir.

## Masih simulasi

- Campaign AI: upload PMS, screenshot, dan laporan produksi belum membaca isi file.
- Sync harga kompetitor, sync ulasan, dan analisa OTA adalah perkiraan AI, bukan data langsung dari OTA.
