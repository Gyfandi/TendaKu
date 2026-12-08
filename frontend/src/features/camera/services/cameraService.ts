import AsyncStorage from "@react-native-async-storage/async-storage";
import { Directory, File, Paths } from "expo-file-system";
import { Platform } from "react-native";

import type {
  DataFotoBaru,
  FotoBarang,
} from "@/features/camera/types/foto";

// Kunci penyimpanan metadata foto di AsyncStorage.
const STORAGE_KEY = "tendaku:foto-barang";
const NAMA_FOLDER = "foto-barang";

// Folder fisik foto hanya dibuat saat dibutuhkan di platform native.
function ambilFolderFoto(): Directory {
  return new Directory(Paths.document, NAMA_FOLDER);
}

// Membaca seluruh metadata foto yang tersimpan.
async function bacaDaftarFoto(): Promise<FotoBarang[]> {
  const mentah = await AsyncStorage.getItem(STORAGE_KEY);

  if (!mentah) {
    return [];
  }

  try {
    const hasil = JSON.parse(mentah);
    return Array.isArray(hasil) ? (hasil as FotoBarang[]) : [];
  } catch {
    return [];
  }
}

// Menyimpan ulang seluruh metadata foto.
async function simpanDaftarFoto(daftar: FotoBarang[]): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(daftar));
}

// Menentukan ekstensi file dari URI foto.
function ambilEkstensi(uri: string): string {
  const cocok = uri.match(/\.(jpe?g|png|webp)(?:\?|$)/i);
  return cocok ? `.${cocok[1].toLowerCase()}` : ".jpg";
}

// Mengambil daftar foto, terbaru di urutan pertama.
export async function listFoto(): Promise<FotoBarang[]> {
  const daftar = await bacaDaftarFoto();

  return [...daftar].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );
}

// Menyimpan foto baru. Di native, file disalin ke penyimpanan permanen;
// di web, data URI disimpan apa adanya.
export async function simpanFoto(
  data: DataFotoBaru,
): Promise<FotoBarang> {
  const id = `${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)}`;

  let uri = data.uri;

  if (Platform.OS !== "web") {
    const folder = ambilFolderFoto();

    if (!folder.exists) {
      folder.create({ idempotent: true, intermediates: true });
    }

    const sumber = new File(data.uri);
    const tujuan = new File(folder, `${id}${ambilEkstensi(data.uri)}`);

    await sumber.copy(tujuan);
    uri = tujuan.uri;
  }

  const catatan = data.catatan?.trim();

  const foto: FotoBarang = {
    id,
    uri,
    barangNama: data.barangNama.trim(),
    jenis: data.jenis,
    catatan: catatan ? catatan : undefined,
    createdAt: new Date().toISOString(),
  };

  const daftar = await bacaDaftarFoto();
  await simpanDaftarFoto([foto, ...daftar]);

  return foto;
}

// Menghapus foto berdasarkan id, termasuk file fisiknya di native.
export async function hapusFoto(id: string): Promise<void> {
  const daftar = await bacaDaftarFoto();
  const target = daftar.find((foto) => foto.id === id);

  if (target && Platform.OS !== "web") {
    try {
      const file = new File(target.uri);

      if (file.exists) {
        file.delete();
      }
    } catch {
      // File fisik mungkin sudah tidak ada; metadata tetap dihapus.
    }
  }

  await simpanDaftarFoto(daftar.filter((foto) => foto.id !== id));
}
