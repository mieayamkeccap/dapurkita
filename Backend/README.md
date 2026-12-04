# Backend MasakanSunda

Bagian backend aplikasi **MasakanSunda** (Node.js + Express + MySQL). Dokumentasi lengkap ada di README di root repo.

## Cara jalan

```bash
cp .env.example .env   # isi kredensial database & Cloudinary
npm install
npm run dev            # jalan di http://localhost:8000
```

## Endpoint utama

Semua endpoint diawali `/api`:

- `POST /auth/login`, `POST /auth/register`, `GET /auth/profile`, `PUT /auth/profile`
- `GET /products`, `POST /products` (admin, upload foto), `GET /categories`
- `GET /addresses`, `POST /addresses`, `PUT /addresses/:id`, `PUT /addresses/:id/utama`, `DELETE /addresses/:id` (customer)
- `GET /favorites`, `GET /favorites/ids`, `POST /favorites/:productId`, `DELETE /favorites/:productId` (customer)
- `POST /orders`, `GET /orders/my-orders`, `PUT /orders/:id/status` (admin), `PUT /orders/:id/selesai` (customer)
- `GET /dashboard/summary`, `/dashboard/top-products`, `/dashboard/daily-orders`, `/dashboard/product-sales` (admin)
- `GET /payments`

## Dokumentasi API

Halaman interaktif (Swagger UI), tersedia selama server berjalan:

- Lokal: <http://localhost:8000/api/docs>
- Produksi: `https://<domain-backend>/api/docs`

Cara mencoba endpoint yang butuh login:

1. Buka `POST /api/auth/login`, isi `email` dan `password` dengan akun uji
   (`admin@gmail.com` / `admin123` atau `eros@gmail.com` / `eros123`), lalu **Execute**.
2. Salin `data.token` dari respons.
3. Klik tombol **Authorize** di kanan atas, tempel token tersebut, lalu **Authorize**.

Spesifikasi OpenAPI mentah tersedia di `/api/openapi.json` dan bisa diimpor ke Postman
atau alat lain. Sumbernya satu berkas: `docs/openapi.js` — kalau controller berubah,
berkas itu yang ikut diperbarui.

## Variabel lingkungan

Lihat `.env.example` untuk daftar lengkapnya. File `.env` berisi kredensial asli dan **tidak pernah** ikut ter-commit ke GitHub.

## Struktur

- `server.js` — titik masuk & daftar route
- `config/` — koneksi database & Cloudinary
- `controllers/` — logika per modul
- `routes/` — definisi endpoint
- `middleware/` — auth JWT, role, upload gambar
- `sql/` — file SQL ekspor database
