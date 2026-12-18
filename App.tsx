import { CameraView, useCameraPermissions } from "expo-camera";
import * as Location from "expo-location";
import * as MediaLibrary from "expo-media-library";
import { captureRef } from "react-native-view-shot";
import {
  Alert,
  Image,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import type { ViewInstance } from "react-native";
import { useCallback, useEffect, useRef, useState } from "react";

type WeatherInfo = {
  description: string;
  temperature: string;
};

type Photo = {
  uri: string;
  width: number;
  height: number;
};

const dateFormatter = new Intl.DateTimeFormat("id-ID", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

function getWeatherDescription(code: number): string {
  if (code === 0) return "Cerah";
  if (code === 1 || code === 2) return "Cerah Berawan";
  if (code === 3) return "Berawan";
  if (code === 45 || code === 48) return "Berkabut";
  if ([51, 53, 55, 56, 57].includes(code)) return "Gerimis";
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return "Hujan";
  if ([71, 73, 75, 77, 85, 86].includes(code)) return "Salju";
  if ([95, 96, 99].includes(code)) return "Badai Petir";
  return "Tidak Diketahui";
}

function StampCard({
  timestamp,
  address,
  coordinates,
  weather,
}: {
  timestamp: string;
  address: string;
  coordinates: string;
  weather: WeatherInfo;
}) {
  return (
    <View style={styles.stampCard}>
      <Text style={styles.stampTime}>{timestamp}</Text>
      <Text style={styles.stampAddress}>{address}</Text>
      <Text style={styles.stampCoordinates}>{coordinates}</Text>
      <Text style={styles.stampWeather}>
        {weather.description} · {weather.temperature}
      </Text>
    </View>
  );
}

export default function App() {
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<"back" | "front">("back");
  const [now, setNow] = useState(new Date());
  const [capturedAt, setCapturedAt] = useState<Date | null>(null);
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [address, setAddress] = useState("Memuat lokasi...");
  const [coordinates, setCoordinates] = useState("-");
  const [weather, setWeather] = useState<WeatherInfo>({
    description: "Memuat cuaca...",
    temperature: "-",
  });
  const [loadingMetadata, setLoadingMetadata] = useState(false);
  const [saving, setSaving] = useState(false);
  const [takingPhoto, setTakingPhoto] = useState(false);
  const cameraRef = useRef<CameraView>(null);
  const stampedPhotoRef = useRef<ViewInstance>(null);
  const { width: screenWidth } = useWindowDimensions();

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const loadMetadata = useCallback(async () => {
    setLoadingMetadata(true);
    try {
      const permissionResult =
        await Location.requestForegroundPermissionsAsync();
      if (permissionResult.status !== "granted") {
        setAddress("Izin lokasi ditolak");
        setCoordinates("-");
        setWeather({ description: "Cuaca tidak tersedia", temperature: "-" });
        return;
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const { latitude, longitude } = position.coords;
      const formattedCoordinates = `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
      setCoordinates(formattedCoordinates);

      try {
        const [place] = await Location.reverseGeocodeAsync({
          latitude,
          longitude,
        });
        const parts = place
          ? [
              place.street,
              place.district || place.subregion,
              place.city || place.region,
            ].filter((part): part is string => Boolean(part))
          : [];
        setAddress(parts.slice(0, 3).join(", ") || "Alamat tidak tersedia");
      } catch (error) {
        setAddress("Alamat tidak tersedia");
        console.error("Reverse geocoding gagal:", error);
      }

      const response = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weather_code&timezone=auto`,
      );
      if (!response.ok) {
        throw new Error(`Layanan cuaca merespons HTTP ${response.status}`);
      }
      const data: {
        current?: { temperature_2m?: number; weather_code?: number };
      } = await response.json();
      const temperature = data.current?.temperature_2m;
      const weatherCode = data.current?.weather_code;
      if (temperature === undefined || weatherCode === undefined) {
        throw new Error("Data cuaca tidak lengkap");
      }
      setWeather({
        description: getWeatherDescription(weatherCode),
        temperature: `${temperature}°C`,
      });
    } catch (error) {
      setWeather({ description: "Cuaca tidak tersedia", temperature: "-" });
      console.error("Gagal memuat metadata:", error);
      Alert.alert(
        "Metadata tidak lengkap",
        error instanceof Error
          ? error.message
          : "Lokasi atau cuaca tidak dapat dimuat.",
      );
    } finally {
      setLoadingMetadata(false);
    }
  }, []);

  useEffect(() => {
    if (permission?.granted) {
      void loadMetadata();
    }
  }, [permission?.granted, loadMetadata]);

  const takePhoto = async () => {
    if (!cameraRef.current || takingPhoto) return;
    const timestamp = new Date();
    setCapturedAt(timestamp);
    setTakingPhoto(true);
    try {
      await loadMetadata();
      const result = await cameraRef.current.takePictureAsync({
        quality: 0.9,
        skipProcessing: false,
      });
      if (!result) {
        throw new Error("Kamera tidak menghasilkan foto.");
      }
      setPhoto({ uri: result.uri, width: result.width, height: result.height });
    } catch (error) {
      console.error("Gagal mengambil foto:", error);
      Alert.alert(
        "Gagal mengambil foto",
        error instanceof Error ? error.message : "Silakan coba lagi.",
      );
      setCapturedAt(null);
    } finally {
      setTakingPhoto(false);
    }
  };

  const handleCameraPermission = async () => {
    try {
      await requestPermission();
    } catch (error) {
      console.error("Gagal meminta izin kamera:", error);
      Alert.alert(
        "Izin kamera gagal",
        error instanceof Error ? error.message : "Silakan coba lagi.",
      );
    }
  };

  const savePhoto = async () => {
    if (!photo || !stampedPhotoRef.current || saving) return;
    setSaving(true);
    try {
      const permissionResult = await MediaLibrary.requestPermissionsAsync(true);
      if (!permissionResult.granted) {
        Alert.alert(
          "Izin galeri diperlukan",
          "Izinkan akses penyimpanan foto untuk menyimpan gambar.",
        );
        return;
      }

      const uri = await captureRef(stampedPhotoRef, {
        format: "jpg",
        quality: 0.92,
        result: "tmpfile",
      });
      await MediaLibrary.Asset.create(uri);
      Alert.alert("Berhasil", "Foto ber-watermark tersimpan ke galeri.");
      setPhoto(null);
      setCapturedAt(null);
    } catch (error) {
      console.error("Gagal menyimpan foto:", error);
      Alert.alert(
        "Gagal menyimpan foto",
        error instanceof Error ? error.message : "Silakan coba lagi.",
      );
    } finally {
      setSaving(false);
    }
  };

  const stampTimestamp = dateFormatter.format(capturedAt ?? now);
  const stampProps = {
    timestamp: stampTimestamp,
    address,
    coordinates,
    weather,
  };

  if (!permission) {
    return (
      <View style={styles.permissionScreen}>
        <StatusBar barStyle="light-content" />
        <Text style={styles.permissionDescription}>Memeriksa izin kamera...</Text>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.permissionScreen}>
        <StatusBar barStyle="light-content" />
        <Text style={styles.permissionTitle}>Izin Kamera Diperlukan</Text>
        <Text style={styles.permissionDescription}>
          Izinkan akses kamera untuk mengambil foto dengan informasi cuaca dan
          lokasi.
        </Text>
        <Pressable
          style={styles.primaryButton}
          onPress={() => void handleCameraPermission()}
        >
          <Text style={styles.buttonText}>Berikan Izin Kamera</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar barStyle="light-content" />
      {photo ? (
        <View style={styles.previewScreen}>
          <ScrollView
            contentContainerStyle={styles.previewContent}
            centerContent
          >
            <View
              ref={stampedPhotoRef}
              collapsable={false}
              style={[
                styles.stampedPhoto,
                {
                  width: screenWidth,
                  aspectRatio: photo.width / photo.height,
                },
              ]}
            >
              <Image
                source={{ uri: photo.uri }}
                style={StyleSheet.absoluteFill}
                resizeMode="stretch"
              />
              <View style={styles.previewStamp}>
                <StampCard {...stampProps} />
              </View>
            </View>
          </ScrollView>
          <View style={styles.actionBar}>
            <Pressable
              style={[styles.actionButton, styles.retryButton]}
              onPress={() => {
                setPhoto(null);
                setCapturedAt(null);
              }}
              disabled={saving}
            >
              <Text style={styles.buttonText}>Ulangi</Text>
            </Pressable>
            <Pressable
              style={[styles.actionButton, styles.saveButton]}
              onPress={savePhoto}
              disabled={saving}
            >
              <Text style={styles.buttonText}>
                {saving ? "Menyimpan..." : "Simpan ke Galeri"}
              </Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <View style={styles.cameraScreen}>
          <CameraView
            ref={cameraRef}
            style={StyleSheet.absoluteFill}
            facing={facing}
            mode="picture"
          />
          <View style={styles.topBar}>
            <Pressable
              style={styles.topButton}
              onPress={() =>
                setFacing((current) => (current === "back" ? "front" : "back"))
              }
            >
              <Text style={styles.topButtonText}>Ganti Kamera</Text>
            </Pressable>
            <Pressable
              style={styles.topButton}
              onPress={() => void loadMetadata()}
              disabled={loadingMetadata}
            >
              <Text style={styles.topButtonText}>
                {loadingMetadata ? "Memuat..." : "Refresh Info"}
              </Text>
            </Pressable>
          </View>
          <View style={styles.cameraBottom}>
            <StampCard
              {...stampProps}
              timestamp={dateFormatter.format(now)}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Ambil foto"
              style={styles.shutter}
              onPress={() => void takePhoto()}
              disabled={takingPhoto}
            >
              <View style={styles.shutterInner} />
            </Pressable>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#000000",
  },
  permissionScreen: {
    flex: 1,
    backgroundColor: "#000000",
    justifyContent: "center",
    alignItems: "center",
    padding: 28,
  },
  permissionTitle: {
    color: "#f8fafc",
    fontSize: 22,
    fontWeight: "700",
    marginBottom: 12,
    textAlign: "center",
  },
  permissionDescription: {
    color: "#cbd5e1",
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 24,
    textAlign: "center",
  },
  cameraScreen: {
    flex: 1,
    justifyContent: "space-between",
    backgroundColor: "#000000",
  },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingTop: 12,
  },
  topButton: {
    backgroundColor: "rgba(15, 23, 42, 0.78)",
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  topButtonText: {
    color: "#f8fafc",
    fontSize: 14,
    fontWeight: "600",
  },
  cameraBottom: {
    alignItems: "center",
    paddingHorizontal: 18,
    paddingBottom: 26,
    gap: 22,
  },
  stampCard: {
    alignSelf: "stretch",
    backgroundColor: "rgba(15, 23, 42, 0.78)",
    borderLeftColor: "#38bdf8",
    borderLeftWidth: 4,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 4,
  },
  stampTime: {
    color: "#f8fafc",
    fontSize: 15,
    fontWeight: "700",
  },
  stampAddress: {
    color: "#e2e8f0",
    fontSize: 13,
  },
  stampCoordinates: {
    color: "#94a3b8",
    fontSize: 12,
  },
  stampWeather: {
    color: "#7dd3fc",
    fontSize: 13,
    fontWeight: "600",
  },
  shutter: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 4,
    borderColor: "rgba(255,255,255,0.65)",
  },
  shutterInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#ffffff",
    borderWidth: 2,
    borderColor: "#0f172a",
  },
  previewScreen: {
    flex: 1,
    justifyContent: "space-between",
  },
  previewContent: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 12,
  },
  stampedPhoto: {
    overflow: "hidden",
    backgroundColor: "#000000",
  },
  previewStamp: {
    position: "absolute",
    left: 12,
    right: 12,
    bottom: 12,
  },
  actionBar: {
    flexDirection: "row",
    gap: 12,
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 20,
  },
  actionButton: {
    flex: 1,
    minHeight: 50,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  retryButton: {
    backgroundColor: "#334155",
  },
  saveButton: {
    backgroundColor: "#0284c7",
  },
  primaryButton: {
    backgroundColor: "#0284c7",
    borderRadius: 12,
    paddingHorizontal: 24,
    paddingVertical: 14,
  },
  buttonText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "700",
    textAlign: "center",
  },
});
