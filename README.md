# Chatnote — asisten pencatat pribadi

PWA berbasis chat untuk mencatat **keuangan**, **note**, dan **to-do** cukup dengan mengetik bebas.
Gratis, tanpa akun, tanpa server: semua data tersimpan di perangkat (IndexedDB) dan bisa dipakai offline.

```
makan siang 25rb #kantor      → Pengeluaran Rp 25.000 · Makan
+5jt gaji                     → Pemasukan Rp 5.000.000 · Gaji
kemarin bensin 20rb           → Pengeluaran tanggal kemarin · Transportasi
todo bayar listrik            → To-do
ide aplikasi kasir #ide       → Note (tanpa nominal)
rekap minggu ini · saldo · habis berapa buat makan bulan ini
hapus terakhir / batal        → hapus entri terakhir
```

## Fitur

- **Chat**: setiap input dibalas kartu hasil (jenis, kategori, nominal, tanggal, tag) dengan tombol Edit & Hapus. Tombol mode di samping kotak ketik: Otomatis / Uang / Note / Todo.
- **Keuangan**: saldo, total masuk/keluar, filter hari/minggu/bulan/custom, grafik donat per kategori, tren 6 bulan, budget per kategori + progress bar, daftar transaksi.
- **Notes**: note & to-do (bisa dicentang), pencarian full-text, filter tag.
- **Pengaturan**: kategori & kata kunci, budget, Backup/Restore JSON, Ekspor CSV, mode gelap.
- **Belajar**: saat kamu mengoreksi kategori sebuah transaksi, kata dari deskripsinya disimpan sebagai kata kunci baru.
- Banner pengingat bila belum backup 7 hari.

### Format yang dikenali parser

| Hal | Contoh |
| --- | --- |
| Nominal | `25rb`, `25 ribu`, `25k`, `1,5jt`, `1.5 juta`, `Rp25.000`, `25000` |
| Pemasukan | awalan `+`, atau kata: gaji, terima, dapat, masuk, transfer masuk, bonus, jual, … |
| Tanggal | default hari ini; `kemarin`, `tadi`, `2 hari lalu`, `tgl 5` (bulan lalu bila belum lewat), `tgl 5/11`, `tgl 3 nov` |
| Tag | `#kata` (boleh lebih dari satu) |
| Paksa jenis | `/uang …`, `/note …`, `/todo …`, atau awalan `todo …` |
| Pertanyaan | `rekap hari ini/minggu ini/bulan ini`, `saldo`, `habis berapa buat <kategori> bulan ini` |

Angka polos di bawah 100 tanpa satuan/`Rp` tidak dianggap nominal (mis. "beli 2 kopi" jadi note).

## Menjalankan di komputer

Butuh Node.js 20.19+ (disarankan 22).

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit test (Vitest)
npm run check      # cek tipe (svelte-check)
npm run build      # build produksi ke folder build/
npm run preview    # coba hasil build (termasuk service worker)
```

Service worker hanya aktif di hasil build (`npm run build && npm run preview`), tidak di `npm run dev`.

## Deploy ke Cloudflare Workers (otomatis dari GitHub)

Proyek ini adalah Worker **tanpa kode server**: hanya menyajikan file statis hasil build (`wrangler.jsonc` → `assets.directory = ./build`, `not_found_handling = "single-page-application"`).

1. Push repo ini ke GitHub.
2. Buka **Cloudflare Dashboard → Workers & Pages → Create → Import a repository**, pilih repo ini (izinkan akses GitHub bila diminta).
3. Isi pengaturan build:
   - **Project name**: `chatnote` (harus sama dengan `name` di `wrangler.jsonc`)
   - **Build command**: `npm run build`
   - **Deploy command**: `npx wrangler deploy`
   - **Production branch**: `main`
4. Klik **Deploy**. Selanjutnya setiap push ke `main` otomatis di-build dan di-deploy (Workers Builds). Push ke branch lain bisa membuat *preview version* bila "Builds for non-production branches" diaktifkan.
5. Aplikasi tersedia di `https://chatnote.<subdomain-kamu>.workers.dev`. Domain sendiri bisa ditambahkan di **Settings → Domains & Routes**.

Deploy manual dari komputer (opsional): `npx wrangler login` lalu `npm run deploy`.

## Pasang di HP

PWA harus dibuka lewat **HTTPS** (URL Cloudflare sudah HTTPS).

**Android (Chrome)**
1. Buka URL aplikasi di Chrome.
2. Ketuk menu **⋮** → **Instal aplikasi** / **Tambahkan ke layar utama**.
3. Ikon Chatnote muncul di layar utama dan bisa dibuka tanpa internet.

**iPhone / iPad (Safari)**
1. Buka URL aplikasi di **Safari** (bukan Chrome).
2. Ketuk tombol **Bagikan** (kotak dengan panah ke atas) → **Tambahkan ke Layar Utama** → **Tambah**.
3. Buka dari ikon di layar utama.

> Catatan iPhone: Safari bisa menghapus data situs yang lama tidak dibuka. Lakukan **Backup JSON** secara rutin (Pengaturan → Data) dan simpan file-nya di Files/iCloud.

Aplikasi memperbarui diri otomatis: versi baru diunduh di latar belakang dan aktif saat aplikasi dibuka berikutnya.

## Backup & pindah perangkat

- **Pengaturan → Backup JSON** mengunduh seluruh data.
- Di perangkat baru: **Pengaturan → Restore**, pilih file backup. Data digabung; jika ada record yang sama, versi yang lebih baru (`updatedAt`) dipertahankan.
- **Ekspor CSV** menghasilkan daftar transaksi (UTF-8, pemisah koma) untuk Excel/Google Sheets. Jika Excel berbahasa Indonesia menampilkan semua di satu kolom, gunakan **Data → From Text/CSV** dan pilih pemisah koma.

## Arsitektur

```
src/
├─ lib/
│  ├─ parser/      Parser murni (tanpa DOM/DB) + unit test. Interface `Parser` + `ParserChain`.
│  ├─ db/          Dexie (IndexedDB), repository per tabel, seed, backup/restore.
│  ├─ services/    Logika app: alur chat, statistik, jawaban, CSV, kategori, pengingat.
│  ├─ stores/      State UI (tema, toast) & store data reaktif dari repository.
│  ├─ components/  Komponen Svelte.
│  └─ utils/       Format Rupiah/tanggal, unduh file.
└─ routes/         / (Chat), /keuangan, /notes, /pengaturan
```

Aturan lapisan: **UI → services → db (repository) → Dexie**. Komponen tidak pernah memanggil Dexie langsung.

### Siap dikembangkan

- **Sync cloud**: setiap record punya `id` (UUID), `createdAt`, `updatedAt`, `deletedAt` (soft delete). `BaseRepository` sudah punya `changesSince(ts)` dan `merge(records)` (last-write-wins). Lapisan sync cukup memakai dua fungsi itu per tabel.
- **AI**: buat kelas yang mengimplementasikan `Parser` (boleh async), lalu tambahkan sebagai fallback di `createDefaultParser()` (`src/lib/parser/index.ts`). `ParserChain` memakai parser berikutnya bila hasil parser aturan kurang yakin (`confidence` < 0,75, misalnya kategori jatuh ke "Lainnya"), dan mengabaikan parser yang error/offline.
- **Capacitor**: aplikasinya SPA statis (`build/`), jadi bisa langsung dijadikan `webDir` Capacitor.

Nominal disimpan sebagai integer rupiah. Tanggal transaksi disimpan sebagai `YYYY-MM-DD` waktu lokal.

### Ikon

Sumber ikon ada di `static/icon.svg`. Untuk membuat ulang PNG (192, 512, apple-touch-icon):

```bash
npm i -D playwright && npx playwright install chromium
npm run icons
```
