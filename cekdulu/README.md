# CekDulu (Full-Stack PHP + Web App)

Agen verifikasi bukti transfer untuk penjual online. **Prinsip utama: agen hanya mengusulkan; status pembayaran ditentukan kode; penjual selalu memutuskan.**

Teknologi: PHP 8.1+ (ekstensi `pdo_mysql`, `curl`, `fileinfo`, `mbstring`), MySQL/MariaDB, HTML/CSS/JS vanilla.

## Struktur Folder
- `public/` — Document root web & API (`index.html`, `index.php`, `style.css`, `script.js`, `api.php`)
- `src/` — Logika inti backend (`agent.php`, `tools.php`, `matching.php`, `decide.php`, `gemini.php`, `csv.php`, `bootstrap.php`)
- `sql/schema.sql` — Skema database MySQL
- `scripts/seed.php` — Membuat akun demo & data sintetis
- `storage/bukti/` — Penyimpanan gambar bukti transfer (dilindungi `.htaccess`, diakses hanya via `api.php?r=proof_file&id=<id>`)
- `tests/matching_test.php` — Pengujian unit pencocokan mutasi (`13/13 lolos`)

## Menjalankan di XAMPP (Windows)
1. Nyalakan **MySQL** di XAMPP Control Panel.
2. Buat database `cekdulu` di phpMyAdmin, lalu impor `sql/schema.sql`.
3. Salin `config.example.php` menjadi `config.php`, lalu isi `demo_password` (minimal 8 karakter). Untuk mengaktifkan **Agen AI (Gemini)**, isi juga `gemini_key` dan `gemini_model` dari Google AI Studio.
4. Jalankan seed data demo:
   ```powershell
   C:\xampp\php\php.exe scripts/seed.php
   ```
5. Jalankan server lokal (document root wajib ke `public/`):
   ```powershell
   C:\xampp\php\php.exe -S localhost:8000 -t public
   ```
6. Buka `http://localhost:8000` di browser.

> **Tips HTTPS di XAMPP:** Jika pemanggilan API Gemini di Windows mengalami kendala SSL/cURL, pastikan `curl.cainfo` di `php.ini` mengarah ke berkas `cacert.pem` yang valid.
> Tanpa `gemini_key`, aplikasi tetap bisa diuji penuh menggunakan **Input Data Bukti Manual** dan **Mode Aturan Server (tanpa LLM)**.

## Endpoint API (`public/api.php?r=<nama>`)
Semua request `POST` wajib memakai header `X-Requested-With: cekdulu`. Autentikasi memakai session cookie.

| Method | `r` | Keterangan |
|---|---|---|
| GET | `me` | Status sesi login, `ai_configured`, dan `is_demo` |
| POST | `login` | Login `{email, password}` |
| POST | `register` | Daftar akun toko baru `{email, password}` |
| POST | `logout` | Keluar dari sesi |
| GET, POST | `products` | Daftar / tambah produk `{name, price, stock}` |
| POST | `product_update&id=<id>` | Edit nama, harga, dan stok produk |
| GET, POST | `orders` | Daftar pesanan (lengkap dgn bukti & mutasi terbaru) / buat pesanan `{customer_name, product_id, qty, unique_code}` |
| POST | `proof&order_id=<id>` | Unggah gambar bukti (`multipart/form-data`, `file` JPG/PNG/WEBP maks. 2 MB) |
| POST | `proof_manual&order_id=<id>` | Isi/lengkapi data bukti manual `{amount, paid_at, sender_name?, reference_no?, proof_id?}` |
| GET | `proof_file&id=<proof_id>` | Streaming gambar bukti transfer terautentikasi |
| GET, POST | `mutations` | Daftar mutasi (dengan status `used`) / impor CSV `paid_at,amount,sender_name,reference_no` |
| POST | `agent` | Jalankan agen `{instruction, mode?: "gemini" \| "rules"}` |
| GET | `proposals` | Daftar usulan agen lengkap dgn detail pesanan, bukti, dan mutasi |
| POST | `decide&id=<id>` | Putuskan usulan `{approve, reply?, mutation_id?}` |
| GET | `logs` | 200 log aktivitas agen & keputusan penjual terbaru |
| POST | `reset_demo` | Reset data contoh (khusus akun `demo_email`) |

## Pengujian
```powershell
C:\xampp\php\php.exe tests/matching_test.php
```
