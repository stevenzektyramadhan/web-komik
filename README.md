# 📖 WebKomik — Baca Komik Bahasa Indonesia Gratis

Aplikasi web gratis untuk membaca **manga, manhwa, dan manhua** dalam bahasa
Indonesia. Dibangun dengan React + Vite + Tailwind CSS dan bersumber dari
**[SoftKomik](https://softkomik.app)** — data komik Indonesia lengkap (terbaru,
populer, kategori, pencarian, detail, chapter, dan gambar).

## ✨ Fitur

- 🏠 **Beranda** — komik terbaru & populer dari SoftKomik
- 🗂 **Kategori** — tab Manga / Manhwa / Manhua + filter genre, dengan pagination
- 🔍 **Cari** — pencarian judul komik dengan pagination
- 📖 **Detail** — sinopsis, cover, tipe, status, penulis, genre, daftar chapter
- 📚 **Pembaca** — mode **scroll vertikal** & mode **halaman**, navigasi prev/next chapter,
  **auto-load chapter berikutnya** saat mendekati bawah halaman (mode scroll)
- ⭐ **Favorit** — simpan komik (localStorage)
- 🕘 **Riwayat** — lanjutkan baca dari chapter terakhir, **hapus per-item**, **progress bar**
- ⚡ **Cache API** — daftar, detail, chapter, dan gambar di-cache (localStorage + service worker)
  supaya navigasi kembali instan dan tetap terbaca saat offline
- 🌓 **Mode terang & gelap** penuh (`dark:` variants, tersimpan di localStorage), UI 100% Bahasa Indonesia
- 📱 **PWA** — dapat di-install, service worker Workbox

## 🧱 Sumber data & proxy

SoftKomik tidak menyediakan API publik yang CORS-friendly dan beberapa data
halaman (`__NEXT_DATA__.pageProps._stk`) dienkripsi, jadi semua akses lewat
serverless proxy di `api/index.js`:

| Endpoint | Fungsi |
| --- | --- |
| `/api/softkomik/list` | Daftar komik (terbaru, populer, filter tipe/status/genre, pencarian) |
| `/api/softkomik/detail/{slug}` | Detail komik + daftar chapter (dekripsi `_stk`, fallback mirror) |
| `/api/softkomik/chapter/{slug}/{chapter}` | Daftar gambar chapter + prev/next (fallback API v2) |
| `/api/softkomik-img/{path}` | Proxy gambar CDN SoftKomik (Referer + User-Agent browser wajib) |

Di lokal (`npm run dev`), endpoint SoftKomik dijalankan lewat middleware Vite
yang memanggil handler yang sama (`api/index.js`). Di produksi, `vercel.json`
me-rewrite `/api/(.*)` ke `/api/index`.

## 🧪 Test

Unit test memakai **Vitest + Testing Library** (helper murni: cache, tema, format, hook localStorage):

```bash
npm test          # sekali jalan
npm run test:watch
```

## 🚀 Menjalankan

```bash
npm install
npm run dev        # development — buka http://localhost:5173
npm run build      # production build → folder dist/
npm run preview    # preview build
npm run lint       # oxlint
```

## 📁 Struktur

```
api/
└── index.js                 # serverless proxy SoftKomik (+ legacy MangaDex/Komiku)
src/
├── api/                     # softkomik.js (klien SoftKomik)
├── components/              # Navbar, MangaCard, Loading, Pagination, ...
├── hooks/                   # useLocalStorage (favorit & riwayat), usePageMeta
├── lib/                     # cache (localStorage+TTL), theme (mode terang/gelap), format
├── pages/                   # Beranda, Kategori, Cari, Detail, Baca, Favorit, Riwayat
└── App.jsx                  # routing + footer
```

## ⚖️ Legal

- Semua data & gambar komik bersumber dari SoftKomik dan publikasi aslinya.
- Hak cipta karya dimiliki oleh penulis & grup scanlation masing-masing.
- Aplikasi **tanpa iklan & tanpa fitur berbayar** — murni gratis.
