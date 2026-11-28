# RaudhaPress — Panduan Deploy Mandiri

Website RaudhaPress terdiri dari 3 bagian:

| Bagian | Teknologi | Folder |
|---|---|---|
| Frontend (halaman utama, form pesan, portal pembeli, portal admin) | React | `frontend/` |
| Backend (API, login, pembayaran, upload file) | Python FastAPI | `backend/server.py` |
| Database | MongoDB | (MongoDB server / MongoDB Atlas gratis) |

> PENTING: Aplikasi ini **bukan PHP**, jadi tidak bisa langsung diunggah ke `public_html` hosting shared (cPanel) biasa.
> Gunakan **VPS** (mis. Ubuntu 22.04, RAM min. 1 GB) atau layanan yang mendukung Docker / Python.

---

## Cara 1 — Docker (paling mudah, direkomendasikan)

1. Siapkan VPS dan install Docker:
   ```bash
   curl -fsSL https://get.docker.com | sh
   ```
2. Unggah & ekstrak zip ini di VPS, lalu masuk ke folder `deploy`:
   ```bash
   unzip raudhapress-source.zip -d raudhapress && cd raudhapress/deploy
   cp backend.env.example backend.env
   nano backend.env      # isi JWT_SECRET, ADMIN_PASSWORD, kunci Midtrans
   ```
3. Jalankan:
   ```bash
   docker compose up -d --build
   ```
4. Buka `http://IP-VPS-ANDA`. Arahkan domain (A record) ke IP VPS.
5. HTTPS (wajib untuk Midtrans produksi): pasang Cloudflare (mode proxy, SSL "Flexible/Full"),
   atau pasang Nginx + Certbot di depan port 80.

Data database dan file upload (foto & naskah pembeli) tersimpan di volume Docker `mongo_data` dan `uploads`
(folder `LOCAL_STORAGE_DIR`), aman saat update. Tanpa Docker, file tersimpan di `backend/storage_data/` — ikutkan folder ini saat backup.

Update kode: ganti file, lalu `docker compose up -d --build`.

---

## Cara 2 — Manual tanpa Docker (VPS Ubuntu)

```bash
sudo apt update && sudo apt install -y python3-venv nginx
# MongoDB: install mongodb-org (lihat docs.mongodb.com) ATAU pakai MongoDB Atlas (gratis) lalu isi MONGO_URL.

# Backend
cd raudhapress/backend
python3 -m venv venv && source venv/bin/activate
pip install -r ../deploy/requirements.txt
cp ../deploy/backend.env.example .env   # lalu edit: MONGO_URL=mongodb://localhost:27017 dst
uvicorn server:app --host 127.0.0.1 --port 8001   # uji coba; untuk permanen pakai systemd (di bawah)

# Frontend (butuh Node.js 20 + yarn)
cd ../frontend
echo "REACT_APP_BACKEND_URL=" > .env.production
yarn install && yarn build      # hasil di folder frontend/build
sudo cp -r build/* /var/www/html/
```

Service systemd `/etc/systemd/system/raudhapress.service`:
```ini
[Unit]
Description=RaudhaPress API
After=network.target

[Service]
WorkingDirectory=/home/ubuntu/raudhapress/backend
ExecStart=/home/ubuntu/raudhapress/backend/venv/bin/uvicorn server:app --host 127.0.0.1 --port 8001 --workers 2
Restart=always

[Install]
WantedBy=multi-user.target
```
```bash
sudo systemctl enable --now raudhapress
```

Nginx: salin isi `deploy/nginx.conf`, ganti `root` menjadi `/var/www/html` dan
`proxy_pass http://backend:8001;` menjadi `proxy_pass http://127.0.0.1:8001;`.

---

## Pengaturan setelah online

1. Login **Portal Admin** di `https://domain-anda/admin/masuk` (username & password dari `backend.env`).
2. Menu **Pengaturan**: isi nomor WhatsApp admin (format `628xxxxxxxxxx`), email, alamat, rekening, teks website.
3. Ganti password admin di menu Pengaturan → Keamanan.
4. Menu **Produk**: ubah harga, persen DP per produk, pilihan ukuran/cover/kertas, gambar produk.

### Midtrans (pembayaran DP & pelunasan)
1. Daftar di https://dashboard.midtrans.com (Sandbox untuk uji coba).
2. Settings → Access Keys: salin **Server Key** & **Client Key** ke `backend.env`.
   Jika dashboard Anda menyediakan **Signature Secret Key**, isi juga `MIDTRANS_SIGNATURE_SECRET`.
3. Untuk produksi set `MIDTRANS_IS_PRODUCTION=true` dan gunakan kunci Production.
4. Settings → Configuration → **Payment Notification URL**:
   `https://domain-anda/api/payments/midtrans/notification`
5. Restart backend (`docker compose restart backend`).

Selama kunci Midtrans kosong, website berjalan dalam **mode DEMO** (tombol bayar langsung menandai lunas — hanya untuk uji coba).
Admin juga dapat menandai pembayaran transfer manual sebagai lunas dari detail pesanan.

### Transfer manual + bukti pembayaran
1. Portal Admin → Pengaturan → **Rekening transfer manual**: pilih bank (BCA, Mandiri, BNI, BRI, DANA, GoPay, QRIS atau bank lain dengan logo sendiri), isi nomor rekening & atas nama.
2. Pembeli memilih tab **Transfer Manual**, melihat logo + nomor rekening, lalu mengunggah screenshot bukti transfer.
   Pembeli yang bayar via Midtrans juga bisa mengirim screenshot bukti jika status belum berubah.
3. Admin membuka detail pesanan → bagian **Bukti pembayaran** → **Terima** (pembayaran tercatat lunas) atau **Tolak** (dengan catatan, pembeli bisa kirim ulang).

---

## Alur sistem

- Pembeli memesan di `/pesan` (pilih produk, jumlah, huruf, warna, foto cover & isi, naskah) → akun **otomatis dibuat**:
  username = nama depan + 4 angka, password = **nomor pesanan**.
- Pembeli yang pernah pesan dapat mengisi username + nomor pesanan lama agar pesanan baru masuk ke akun yang sama.
  Jika lupa, sistem membuatkan akun baru.
- Portal pembeli `/pembeli`: progres (Menunggu DP → DP Dibayar → Desain → Cetak → Finishing → Pengiriman → Selesai), bayar DP / pelunasan, chat admin via WhatsApp.
- Portal admin `/admin`: dashboard, pesanan, ubah progres, konfirmasi pembayaran, tombol WhatsApp siap kirim (tagih pelunasan, update progres, info akun), produk, akun pembeli, pengaturan.

## Backup
```bash
docker compose exec mongo mongodump --archive > backup-$(date +%F).archive
```
