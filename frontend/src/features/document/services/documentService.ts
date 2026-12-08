import { getDocumentAsync } from "expo-document-picker";
import { Directory, File, Paths } from "expo-file-system";
import * as FileSystemLegacy from "expo-file-system/legacy";

// Lokasi penyimpanan dokumen di dalam penyimpanan internal aplikasi.
const documentDirectory = new Directory(Paths.document, "tendaku-documents");

// Bentuk data dokumen yang digunakan oleh halaman aplikasi.
export type SavedDocument = {
  name: string;
  uri: string;
  size: number;
  mimeType: string;
};

// Memastikan folder penyimpanan tersedia.
function ensureDocumentDirectory(): void {
  if (!documentDirectory.exists) {
    documentDirectory.create({
      idempotent: true,
      intermediates: true,
    });
  }
}

// Menghindari karakter nama file yang tidak valid.
function sanitizeFileName(fileName: string): string {
  return fileName.replace(/[\/\\:*?"<>|]/g, "_");
}

// Mengambil satu dokumen dari perangkat dan menyimpannya
// ke penyimpanan internal aplikasi.
export async function pickAndSaveDocument(): Promise<SavedDocument | null> {
  // Membuka pemilih dokumen bawaan perangkat.
  const result = await getDocumentAsync({
    copyToCacheDirectory: false,
  });

  // Jika pengguna membatalkan pemilihan dokumen.
  if (result.canceled) {
    return null;
  }

  // Mengambil dokumen yang dipilih.
  const selectedAsset = result.assets[0];

  if (!selectedAsset) {
    throw new Error("Dokumen tidak ditemukan.");
  }

  console.log("Dokumen terpilih:", {
    name: selectedAsset.name,
    uri: selectedAsset.uri,
    size: selectedAsset.size,
    mimeType: selectedAsset.mimeType,
  });

  // Memastikan folder tujuan sudah tersedia.
  ensureDocumentDirectory();

  // Membuat nama file unik agar tidak menimpa dokumen sebelumnya.
  const safeName = sanitizeFileName(selectedAsset.name);
  const destinationName = `${Date.now()}_${safeName}`;

  // Membuat referensi file tujuan.
  const destinationFile = new File(documentDirectory, destinationName);

  // Menyalin dokumen dari cache ke penyimpanan internal aplikasi
  // menggunakan API legacy expo-file-system.
  await FileSystemLegacy.copyAsync({
    from: selectedAsset.uri,
    to: destinationFile.uri,
  });

  // Mengembalikan informasi dokumen yang berhasil disimpan.
  return {
    name: destinationFile.name,
    uri: destinationFile.uri,
    size: destinationFile.size,
    mimeType: selectedAsset.mimeType ?? destinationFile.type,
  };
}

// Mengambil seluruh dokumen yang tersimpan.
export function getSavedDocuments(): SavedDocument[] {
  ensureDocumentDirectory();

  const files = documentDirectory.list();

  return files
    .filter((item): item is File => item instanceof File)
    .map((file) => ({
      name: file.name,
      uri: file.uri,
      size: file.size,
      mimeType: file.type,
    }))
    .sort((a, b) => b.name.localeCompare(a.name));
}

// Menghapus dokumen berdasarkan URI.
export function deleteSavedDocument(uri: string): void {
  const file = new File(uri);

  if (file.exists) {
    file.delete();
  }
}
