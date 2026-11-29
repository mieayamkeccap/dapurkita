# DapurKita

Aplikasi pemesanan makanan berbasis web dan mobile untuk UMKM kuliner. Dibuat dengan **Flutter** di sisi frontend, **Node.js/Express** di sisi backend, dan **MySQL** sebagai database.

Fitur utama:
- Login & registrasi dengan JWT, password ter-hash bcrypt, dan otorisasi berbasis role (admin & customer)
- Katalog produk & kategori, keranjang, checkout, dan pelacakan status pesanan
- Pembayaran transfer (langsung lunas) dengan ongkir flat Rp5.000
- Upload foto produk lewat backend ke Cloudinary
- Dashboard admin: ringkasan pendapatan, produk terlaris, pesanan harian, dan laporan
- Halaman Pesanan admin menampilkan isi tiap pesanan (produk & jumlahnya) sebelum status diubah
- Laporan admin punya grafik penjualan per produk, dikelompokkan per kategori, untuk 7 hari terakhir
- Profil (nama & telepon), daftar alamat pengiriman, dan produk favorit tersimpan di database, jadi tetap ada walaupun pengguna berganti browser atau perangkat

## Struktur Folder

```
DapurKita/
├── Frontend/   # Aplikasi Flutter (lib/, pubspec.yaml)
├── Backend/    # API Express (server.js, controllers/, routes/, config/)
└── Backend/sql/  # File SQL ekspor database
```

## Cara Jalan Lokal

### 1. Database (MySQL)

Buat database `dapurkita_db` lalu impor struktur dari file SQL:

```bash
mysql -u root -p dapurkita_db < Backend/sql/dapurkita_db.sql
```

### 2. Backend

```bash
cd Backend
cp .env.example .env   # isi sesuai database kamu
npm install
npm run dev            # jalan di http://localhost:8000
```

### 3. Frontend

```bash
cd Frontend
flutter pub get
flutter run            # pilih Chrome untuk versi web
```

## Akun Uji

| Role | Email | Password |
|---|---|---|
| Admin | admin@gmail.com | admin123 (dari `Backend/sql/seed_deploy.sql`) |
| Customer | eros@gmail.com | eros123 (dari `Backend/sql/seed_deploy.sql`) |


