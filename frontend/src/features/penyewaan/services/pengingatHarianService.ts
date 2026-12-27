import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

export const JAM_PENGINGAT = 19;
export const MENIT_PENGINGAT = 57;

const CHANNEL_ID = "pengingat-harian";
const IDENTIFIER = "tendaku-pengingat-harian"; // tetap, agar tidak dobel
const STORAGE_KEY = "tendaku:pengingat-harian-aktif";

export async function muatStatusPengingatHarian(): Promise<boolean> {
  return (await AsyncStorage.getItem(STORAGE_KEY)) === "true";
}

// Mengembalikan false jika izin notifikasi ditolak.
export async function aktifkanPengingatHarian(): Promise<boolean> {
  let channelSiap = false;

  if (Platform.OS === "android") {
    try {
      await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
        name: "Pengingat Harian",
        importance: Notifications.AndroidImportance.HIGH,
      });
      channelSiap = true;
    } catch (error) {
      console.warn("Channel pengingat harian dilewati:", error);
    }
  }

  let izin = await Notifications.getPermissionsAsync();
  if (!izin.granted) izin = await Notifications.requestPermissionsAsync();
  if (!izin.granted) return false;

  // Identifier yang sama menimpa jadwal lama.
  await Notifications.scheduleNotificationAsync({
    identifier: IDENTIFIER,
    content: {
      title: "Cek penyewaanmu hari ini",
      body: "Pastikan jadwal pengembalian perlengkapan TendaKu tidak terlewat.",
      data: { type: "daily_reminder", screen: "/pengingat" },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: JAM_PENGINGAT,
      minute: MENIT_PENGINGAT,
      channelId: channelSiap ? CHANNEL_ID : undefined,
    },
  });

  await AsyncStorage.setItem(STORAGE_KEY, "true");
  return true;
}

export async function nonaktifkanPengingatHarian(): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(IDENTIFIER);
  await AsyncStorage.setItem(STORAGE_KEY, "false");
}
