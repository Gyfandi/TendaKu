import * as Haptics from "expo-haptics";
import { Platform } from "react-native";

// Haptics hanya tersedia di perangkat native (bukan web).
function haptikTersedia(): boolean {
  return Platform.OS !== "web";
}

// Getaran ringan untuk interaksi biasa, misalnya menekan tombol.
export async function getarSentuh(): Promise<void> {
  if (!haptikTersedia()) {
    return;
  }

  try {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  } catch {
    // Perangkat tidak mendukung getaran; abaikan saja.
  }
}

// Getaran saat pilihan berubah, misalnya memilih item dari daftar.
export async function getarPilih(): Promise<void> {
  if (!haptikTersedia()) {
    return;
  }

  try {
    await Haptics.selectionAsync();
  } catch {
    // Perangkat tidak mendukung getaran; abaikan saja.
  }
}

// Getaran sukses, misalnya lokasi berhasil didapat atau data tersimpan.
export async function getarSukses(): Promise<void> {
  if (!haptikTersedia()) {
    return;
  }

  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  } catch {
    // Perangkat tidak mendukung getaran; abaikan saja.
  }
}

// Getaran gagal, misalnya izin lokasi ditolak atau lokasi gagal didapat.
export async function getarGagal(): Promise<void> {
  if (!haptikTersedia()) {
    return;
  }

  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  } catch {
    // Perangkat tidak mendukung getaran; abaikan saja.
  }
}