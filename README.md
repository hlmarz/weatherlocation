<div align="center">

# Weather & Location Camera

Kamera mobile yang menyatukan foto dengan waktu, lokasi, dan informasi cuaca secara otomatis.

![TypeScript](https://img.shields.io/badge/Bahasa-TypeScript-3178C6?logo=typescript&logoColor=white)
![Expo SDK](https://img.shields.io/badge/Expo-SDK%2058-000020?logo=expo&logoColor=white)
![React Native](https://img.shields.io/badge/React%20Native-0.88.2-61DAFB?logo=react&logoColor=black)
![Open-Meteo](https://img.shields.io/badge/Cuaca-Open--Meteo-36A9AE)

</div>

## Tentang aplikasi

**Weather & Location Camera** adalah aplikasi Android dan iOS berbasis Expo. Aplikasi mengambil foto, menambahkan watermark berisi tanggal dan waktu lokal, alamat, koordinat GPS, serta cuaca saat ini, lalu menyimpan hasilnya sebagai satu gambar ke galeri.

Data cuaca diperoleh dari [Open-Meteo](https://open-meteo.com/) tanpa API key.

## Tangkapan layar

Gambar berikut berasal dari penggunaan aplikasi:

<table>
  <tr>
    <td align="center">
      <strong>Kamera dan informasi langsung</strong><br><br>
      <img src="./assets/ss3.jpg" alt="Tampilan kamera dengan informasi waktu, lokasi, dan cuaca" width="250">
    </td>
    <td align="center">
      <strong>Pratinjau foto ber-watermark</strong><br><br>
      <img src="./assets/ss1.jpg" alt="Pratinjau foto dengan watermark waktu, alamat, koordinat, dan cuaca" width="250">
    </td>
    <td align="center">
      <strong>Foto siap disimpan</strong><br><br>
      <img src="./assets/ss2.jpg" alt="Foto dengan watermark sebelum disimpan ke galeri" width="250">
    </td>
  </tr>
</table>

## Fitur

- Preview kamera langsung dengan pilihan kamera depan dan belakang.
- Kartu informasi waktu yang diperbarui setiap detik, menggunakan format lokal Indonesia.
- Koordinat GPS dengan lima angka desimal dan alamat hasil reverse geocoding.
- Informasi temperatur dan kondisi cuaca saat ini dari Open-Meteo.
- Tombol untuk memperbarui informasi lokasi dan cuaca.
- Pratinjau foto sebelum disimpan, dengan watermark yang diratakan ke dalam gambar.
- Penyimpanan foto JPG ke galeri perangkat.
- Penanganan izin kamera, lokasi, dan galeri serta pesan kesalahan yang informatif.

## Teknologi

| Teknologi | Penggunaan |
| --- | --- |
| TypeScript | Bahasa utama aplikasi |
| Expo SDK 58 | Toolchain dan API native |
| React Native 0.88 | Antarmuka Android dan iOS |
| `expo-camera` | Preview dan pengambilan foto |
| `expo-location` | Koordinat dan reverse geocoding |
| `expo-media-library` | Izin dan penyimpanan foto ke galeri |
| `react-native-view-shot` | Merender foto dan watermark menjadi satu gambar |
| Open-Meteo | Data temperatur dan kode cuaca tanpa API key |

## Persyaratan

- Node.js 22 LTS
- npm
- Expo Go versi terbaru yang mendukung SDK 58

## Menjalankan aplikasi

Pasang dependensi dari folder proyek:

```bash
npm install
```

Jalankan server Expo dengan tunnel. Mode ini dapat digunakan saat ponsel dan komputer berada di jaringan yang berbeda:

```bash
npx expo start --tunnel ngrok
```

Buka Expo Go di ponsel, lalu pindai QR code dari terminal. Untuk mode jaringan lokal, gunakan:

```bash
npx expo start --lan
```

> Tunnel memerlukan koneksi internet pada komputer dan ponsel. Biarkan server Expo tetap berjalan selama aplikasi digunakan.

## Pemeriksaan

```bash
npm run typecheck
npx expo install --check
```

## Izin dan privasi

- Izin kamera diminta sebelum preview kamera digunakan.
- Izin lokasi diminta saat metadata lokasi dimuat. Jika ditolak, aplikasi tetap dapat digunakan dan menampilkan status izin pada kartu informasi.
- Izin galeri diminta hanya saat pengguna memilih **Simpan ke Galeri**.
- Koordinat digunakan untuk memperoleh alamat dan meminta data cuaca dari Open-Meteo. Foto hasil disimpan ke galeri perangkat.

## Struktur utama

```text
.
├── App.tsx
├── app.json
├── assets/
│   ├── ss1.jpg
│   ├── ss2.jpg
│   └── ss3.jpg
├── package.json
└── tsconfig.json
```
