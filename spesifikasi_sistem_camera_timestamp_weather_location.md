# Project Specification: Camera Timestamp, Weather & Location App

## 1. Role & Objective
Bertindaklah sebagai **Senior React Native & Expo Developer**. Tugas Anda adalah membangun aplikasi mobile cross-platform (iOS & Android) menggunakan **Expo (TypeScript)** yang memungkinkan pengguna mengambil foto dengan *watermark/overlay* otomatis berisi:
- **Waktu & Tanggal** (Real-time, format lokal Indonesia `id-ID`)
- **Lokasi** (Koordinat Latitude/Longitude & alamat hasil *reverse geocoding*)
- **Cuaca & Temperatur** (Menggunakan API gratis Open-Meteo tanpa API Key)

Foto beserta *overlay* tersebut akan digabungkan (*flattened*) menjadi satu file gambar utuh dan disimpan langsung ke galeri perangkat.

---

## 2. Tech Stack & Dependencies
- **Framework:** React Native dengan Expo (TypeScript)
- **Camera:** `expo-camera` (menggunakan `CameraView` & `useCameraPermissions`)
- **Location:** `expo-location` (Koordinat & Reverse Geocoding)
- **Media Storage:** `expo-media-library` (Menyimpan gambar ke galeri)
- **View Capture:** `react-native-view-shot` (`captureRef` untuk menggabungkan foto + UI overlay)
- **Weather API:** [Open-Meteo API](https://api.open-meteo.com/) (Gratis, tanpa API Key)

### Installation Command
```bash
npx expo install expo-camera expo-location expo-media-library react-native-view-shot
```

---

## 3. Configuration (`app.json`)
Pastikan `plugins` di dalam `app.json` (atau `app.config.ts`) dikonfigurasi dengan benar untuk menangani perizinan (Permissions) di iOS dan Android:

```json
{
  "expo": {
    "plugins": [
      [
        "expo-camera",
        {
          "cameraPermission": "Izinkan aplikasi mengakses kamera untuk mengambil foto."
        }
      ],
      [
        "expo-location",
        {
          "locationWhenInUsePermission": "Izinkan aplikasi mengakses lokasi untuk menampilkan alamat dan cuaca."
        }
      ],
      [
        "expo-media-library",
        {
          "photosPermission": "Izinkan aplikasi menyimpan foto ke galeri.",
          "savePhotosPermission": "Izinkan aplikasi menyimpan foto ke galeri."
        }
      ]
    ]
  }
}
```

---

## 4. Functional Requirements (FR)

### FR-01: Manajemen Perizinan (Permissions)
1. **Kamera:** Saat aplikasi dibuka, cek status izin kamera menggunakan `useCameraPermissions()`. Jika belum diizinkan, tampilkan layar permintaan izin dengan tombol **"Berikan Izin Kamera"**.
2. **Lokasi:** Minta izin lokasi *foreground* saat aplikasi memuat metadata menggunakan `Location.requestForegroundPermissionsAsync()`. Jika ditolak, tampilkan pesan `"Izin lokasi ditolak"` pada overlay tanpa membuat aplikasi *crash*.
3. **Galeri:** Minta izin simpan media hanya saat pengguna menekan tombol **"Simpan ke Galeri"** menggunakan `requestMediaPermission()`.

### FR-02: Live Camera Preview & Kontrol
1. Menampilkan *live preview* kamera menggunakan `<CameraView>`.
2. Menyediakan tombol di bagian atas (`topBar`):
   - **Ganti Kamera:** Toggle antara kamera belakang (`back`) dan depan (`front`).
   - **Refresh Info:** Memuat ulang data koordinat, alamat, dan cuaca secara manual.
3. Menampilkan **Live Stamp Card** di bagian bawah *viewfinder* yang memperbarui waktu setiap 1 detik (`setInterval`).
4. Tombol shutter (lingkaran putih) di bagian bawah untuk mengambil foto.

### FR-03: Pengambilan Metadata (Lokasi & Cuaca)
1. Ambil koordinat saat ini dengan `Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced })`.
2. Format koordinat menjadi 5 angka desimal (contoh: `-6.91746, 107.61912`).
3. Lakukan *reverse geocoding* dengan `Location.reverseGeocodeAsync()` dan gabungkan maksimal 3 komponen alamat yang tersedia: `street`, `district || subregion`, `city || region`.
4. Panggil API Open-Meteo:
   ```
   https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}&current=temperature_2m,weather_code&timezone=auto
   ```
5. Lakukan mapping `weather_code` WMO ke bahasa Indonesia:
   - `0` → `"Cerah"`
   - `1, 2` → `"Cerah Berawan"`
   - `3` → `"Berawan"`
   - `45, 48` → `"Berkabut"`
   - `51, 53, 55, 56, 57` → `"Gerimis"`
   - `61, 63, 65, 66, 67, 80, 81, 82` → `"Hujan"`
   - `71, 73, 75, 77, 85, 86` → `"Salju"`
   - `95, 96, 99` → `"Badai Petir"`
   - Lainnya → `"Tidak Diketahui"`

### FR-04: Capture & Preview Foto Ber-Watermark
1. Saat tombol shutter ditekan:
   - Bekukan waktu (`capturedAt`).
   - Perbarui metadata lokasi & cuaca terbaru.
   - Ambil foto menggunakan `cameraRef.current.takePictureAsync({ quality: 0.9, skipProcessing: false })`.
2. Pindah ke tampilan **Preview**:
   - Bungkus `<Image>` hasil foto dan komponen `<View style={styles.stampCard}>` di dalam satu container `<View ref={stampedPhotoRef} collapsable={false}>`.
   - Penting: Properti `collapsable={false}` wajib ada agar `react-native-view-shot` dapat merender view di Android.
3. Sediakan dua tombol aksi di bagian bawah:
   - **Ulangi:** Mengembalikan state `photoUri` ke `null` untuk kembali ke kamera.
   - **Simpan ke Galeri:** Mengubah `stampedPhotoRef` menjadi gambar JPG (`quality: 0.92`) dengan `captureRef()`, lalu menyimpannya ke galeri dengan `MediaLibrary.saveToLibraryAsync(uri)`.

---

## 5. Non-Functional Requirements (NFR)
- **Format Tanggal/Waktu:** Gunakan `Intl.DateTimeFormat("id-ID", ...)` menampilkan hari, tanggal, bulan, tahun, jam, menit, dan detik.
- **Error Handling:** Setiap proses async (lokasi, API cuaca, ambil foto, simpan galeri) harus dibungkus dalam `try/catch/finally` dengan indikator *loading* atau `Alert.alert()` yang informatif.
- **UI/UX Design System:**
  - Latar belakang utama: Hitam (`#000000`)
  - Stamp Card: Semi-transparan gelap (`rgba(15, 23, 42, 0.78)`), *border-radius* `12`, aksen garis kiri warna biru langit (`#38bdf8`, lebar `4px`).
  - Tipografi Stamp: Waktu (`#f8fafc`, bold), Lokasi (`#e2e8f0`), Koordinat (`#94a3b8`), Cuaca (`#7dd3fc`, semi-bold).
  - Tombol Aksi: Ulangi (`#334155`), Simpan (`#0284c7`).

---

## 6. Deliverables & Constraints untuk GitHub Copilot
1. Buat kode lengkap dalam satu file utama `App.tsx` yang bersih, modular, dan bebas dari error TypeScript.
2. Pastikan kode **sudah memperbaiki typo/syntax error** yang sering terjadi pada hasil OCR (contoh: penulisan `import * as MediaLibrary`, kode warna hex yang valid, dan penutupan tag JSX).
3. Jangan gunakan API Key berbayar atau library tambahan di luar daftar dependencies di atas.