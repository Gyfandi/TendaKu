import * as Location from "expo-location";

import type {
  LokasiPengambilan,
  StatusIzinLokasi,
} from "@/features/location/types/lokasi";

// Mengecek status izin lokasi tanpa memunculkan dialog.
export async function cekIzinLokasi(): Promise<StatusIzinLokasi> {
  const { status, canAskAgain } =
    await Location.getForegroundPermissionsAsync();

  if (status === "granted") {
    return "diizinkan";
  }

  return status === "denied" && !canAskAgain ? "ditolak" : "belum-ditanya";
}

// Meminta izin lokasi ke pengguna. Mengembalikan true jika diizinkan.
export async function mintaIzinLokasi(): Promise<boolean> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  return status === "granted";
}

// Mengubah koordinat menjadi alamat yang bisa dibaca.
// Jika gagal (misalnya tanpa internet), alamat dikosongkan saja.
async function cariAlamat(
  latitude: number,
  longitude: number,
): Promise<string | undefined> {
  try {
    const hasil = await Location.reverseGeocodeAsync({ latitude, longitude });
    const tempat = hasil[0];

    if (!tempat) {
      return undefined;
    }

    const bagian = [
      tempat.street,
      tempat.district,
      tempat.city,
      tempat.region,
    ].filter(Boolean);

    return bagian.length > 0 ? bagian.join(", ") : undefined;
  } catch {
    return undefined;
  }
}

// Mengambil lokasi saat ini sebagai lokasi pengambilan barang.
// Mengembalikan null jika izin ditolak atau lokasi gagal didapat.
export async function ambilLokasiSekarang(): Promise<LokasiPengambilan | null> {
  const diizinkan = await mintaIzinLokasi();

  if (!diizinkan) {
    return null;
  }

  try {
    const posisi = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });

    const { latitude, longitude, accuracy } = posisi.coords;

    return {
      latitude,
      longitude,
      akurasi: accuracy ?? undefined,
      alamat: await cariAlamat(latitude, longitude),
      diambilPada: new Date().toISOString(),
    };
  } catch {
    return null;
  }
}