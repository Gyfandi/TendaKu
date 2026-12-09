import * as Haptics from "expo-haptics";
import { Platform, Vibration } from "react-native";

// Haptics hanya tersedia di perangkat native (bukan web).
function haptikTersedia(): boolean {
  return Platform.OS !== "web";
}

// Getaran biasa sebagai cadangan di Android.
function getarBiasa(pola: number | number[]): void {
  if (Platform.OS === "android") {
    Vibration.vibrate(pola);
  }
}

// Getaran ringan untuk interaksi biasa, misalnya menekan tombol.
export async function getarSentuh(): Promise<void> {
  if (!haptikTersedia()) {
    return;
  }

  getarBiasa(60);

  try {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  } catch {
    // Perangkat tidak mendukung getaran; abaikan saja.
  }
}

// Getaran saat pilihan berubah, misalnya memilih item dari daftar.
export async function getarPilih(): Promise<void> {
  if (!haptikTersedia()) {
    return;
  }

  getarBiasa(30);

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

  getarBiasa([0, 80, 60, 80]);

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

  getarBiasa([0, 250]);

  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  } catch {
    // Perangkat tidak mendukung getaran; abaikan saja.
  }
}