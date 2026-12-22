import AsyncStorage from "@react-native-async-storage/async-storage";
import { isRunningInExpoGo } from "expo";
import Constants from "expo-constants";
import * as Device from "expo-device";
import {
  AndroidImportance,
  getExpoPushTokenAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
  type Notification,
} from "expo-notifications";
import { Platform } from "react-native";

import type {
  NotificationHistoryItem,
  PushDispatchResult,
  PushRegistrationResult,
  PushRentalStatusPayload,
  PushTokenSyncStatus,
} from "@/features/notifications/types/pushNotification";
import type { StatusTransaksi } from "@/features/penyewaan/types/transaksi";
import { supabase } from "@/lib/supabase";

export const PUSH_CHANNEL_ID = "status-penyewaan";
export const JUDUL_STATUS_PENYEWAAN = "Status Penyewaan Berubah";
export const PESAN_KONFIRMASI_TENDA =
  "Penyewaan tenda kamu telah dikonfirmasi oleh pemilik.";

const EXPO_PUSH_API_URL = "https://exp.host/--/api/v2/push/send";
const EXPO_TOKEN_REGEX = /^(ExponentPushToken|ExpoPushToken)\[[^\]]+\]$/;

const STORAGE_LAST_TOKEN_KEY = "@tendaku/expo_push_token";
const STORAGE_USER_TOKEN_MAP_KEY = "@tendaku/user_push_tokens";
const STORAGE_HISTORY_KEY = "@tendaku/push_notification_history";
const MAX_HISTORY_ITEMS = 30;

let handlerSudahDikonfigurasi = false;

interface ExpoPushTicket {
  status: "ok" | "error";
  id?: string;
  message?: string;
  details?: {
    error?: string;
  };
}

interface ExpoPushApiResponse {
  data?: ExpoPushTicket | ExpoPushTicket[];
  errors?: { code?: string; message?: string }[];
}

interface EdgeFunctionPushResponse {
  success?: boolean;
  sentCount?: number;
  ticketId?: string | null;
  error?: string;
  errors?: string[];
}

export function konfigurasiHandlerNotifikasi(): void {
  if (handlerSudahDikonfigurasi || Platform.OS === "web") return;

  handlerSudahDikonfigurasi = true;
  setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

export function isValidExpoPushToken(token: unknown): token is string {
  return typeof token === "string" && EXPO_TOKEN_REGEX.test(token.trim());
}

export function ambilProjectIdEas(): string | undefined {
  return (
    Constants.expoConfig?.extra?.eas?.projectId ??
    Constants.easConfig?.projectId
  );
}

export function buatKontenPushStatusPenyewaan(
  status: StatusTransaksi,
  namaBarang?: string,
): { title: string; body: string } {
  const namaRapi = namaBarang?.trim();
  const adalahTenda = !namaRapi || namaRapi.toLowerCase().includes("tenda");
  const labelBarang = adalahTenda ? "tenda" : namaRapi;

  switch (status) {
    case "dikonfirmasi":
      return {
        title: JUDUL_STATUS_PENYEWAAN,
        body: adalahTenda
          ? PESAN_KONFIRMASI_TENDA
          : `Penyewaan ${labelBarang} kamu telah dikonfirmasi oleh pemilik.`,
      };
    case "dipinjam":
      return {
        title: JUDUL_STATUS_PENYEWAAN,
        body: `Penyewaan ${labelBarang} kamu sedang aktif dipinjam. Selamat berpetualang!`,
      };
    case "dikembalikan":
      return {
        title: JUDUL_STATUS_PENYEWAAN,
        body: `Pengembalian ${labelBarang} kamu telah dikonfirmasi oleh pemilik. Terima kasih!`,
      };
    case "dibatalkan":
      return {
        title: JUDUL_STATUS_PENYEWAAN,
        body: `Penyewaan ${labelBarang} kamu dibatalkan oleh pemilik.`,
      };
    case "terlambat":
      return {
        title: JUDUL_STATUS_PENYEWAAN,
        body: `Penyewaan ${labelBarang} kamu melewati batas pengembalian. Segera kembalikan barang.`,
      };
    case "menunggu":
    default:
      return {
        title: JUDUL_STATUS_PENYEWAAN,
        body: `Permintaan penyewaan ${labelBarang} kamu sedang menunggu konfirmasi pemilik.`,
      };
  }
}

export async function siapkanChannelPushAndroid(): Promise<void> {
  if (Platform.OS !== "android") return;

  // Jangan isi `sound: "default"` pada channel Android; jika dihilangkan,
  // Android otomatis memakai Settings.System.DEFAULT_NOTIFICATION_URI.
  await setNotificationChannelAsync(PUSH_CHANNEL_ID, {
    name: "Status Penyewaan",
    description:
      "Notifikasi push saat status penyewaan barang TendaKu diperbarui oleh pemilik.",
    importance: AndroidImportance.MAX,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: "#216E45",
    enableVibrate: true,
    showBadge: true,
  });
}

export async function daftarPushNotification(): Promise<PushRegistrationResult> {
  if (Platform.OS === "web") {
    return {
      status: "unsupported",
      message: "Push notification Expo hanya tersedia pada perangkat Android dan iOS.",
    };
  }

  konfigurasiHandlerNotifikasi();

  // Pada Android 13+, channel wajib dibuat sebelum meminta izin & token.
  try {
    await siapkanChannelPushAndroid();
  } catch (error) {
    console.warn("Gagal menyiapkan channel push notification Android:", error);
  }

  if (!Device.isDevice) {
    return {
      status: "not-physical-device",
      message:
        "Push notification memerlukan perangkat fisik (Android/iOS), bukan emulator atau simulator.",
    };
  }

  if (Platform.OS === "android" && isRunningInExpoGo()) {
    return {
      status: "expo-go-unsupported",
      message:
        "Expo Go Android tidak lagi mendukung remote push notification (Expo SDK 53+). Gunakan Development Build (npx expo run:android atau eas build --profile development).",
    };
  }

  try {
    const existingPermission = await getPermissionsAsync();
    let finalGranted = existingPermission.granted;

    if (!finalGranted) {
      const requested = await requestPermissionsAsync();
      finalGranted = requested.granted;
    }

    if (!finalGranted) {
      return {
        status: "permission-denied",
        message:
          "Izin notifikasi belum diberikan. Aktifkan notifikasi di pengaturan perangkat untuk menerima update status penyewaan.",
      };
    }

    const projectId = ambilProjectIdEas();
    if (!projectId) {
      return {
        status: "error",
        message:
          "EAS Project ID belum ditemukan di app.json (extra.eas.projectId).",
      };
    }

    const tokenResponse = await getExpoPushTokenAsync({ projectId });
    const token = tokenResponse.data?.trim();

    if (!isValidExpoPushToken(token)) {
      return {
        status: "error",
        message: "Expo Push Token yang diterima tidak valid.",
      };
    }

    await AsyncStorage.setItem(STORAGE_LAST_TOKEN_KEY, token);

    return {
      status: "registered",
      token,
      message: "Perangkat siap menerima push notification status penyewaan.",
    };
  } catch (error) {
    const detail =
      error instanceof Error ? error.message : "Terjadi kesalahan tidak diketahui.";
    const isExpoGoError = detail.toLowerCase().includes("expo go");

    return {
      status: isExpoGoError ? "expo-go-unsupported" : "error",
      message: isExpoGoError
        ? "Remote push notification membutuhkan Development Build (bukan Expo Go Android)."
        : `Gagal mendapatkan Expo Push Token: ${detail}`,
    };
  }
}

async function bacaMapTokenLokal(): Promise<Record<string, string>> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_USER_TOKEN_MAP_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, string>;
    }
    return {};
  } catch {
    return {};
  }
}

export async function ambilTokenTersimpanLokal(): Promise<string | null> {
  try {
    const saved = await AsyncStorage.getItem(STORAGE_LAST_TOKEN_KEY);
    return isValidExpoPushToken(saved) ? saved : null;
  } catch {
    return null;
  }
}

export async function simpanPushTokenPengguna(
  userId: string,
  expoPushToken: string,
): Promise<PushTokenSyncStatus> {
  if (!userId || !isValidExpoPushToken(expoPushToken)) {
    return "error";
  }

  // Simpan salinan lokal terlebih dahulu agar tetap bekerja saat offline / mode demo.
  try {
    const mapLokal = await bacaMapTokenLokal();
    mapLokal[userId] = expoPushToken;
    await AsyncStorage.setItem(
      STORAGE_USER_TOKEN_MAP_KEY,
      JSON.stringify(mapLokal),
    );
    await AsyncStorage.setItem(STORAGE_LAST_TOKEN_KEY, expoPushToken);
  } catch (error) {
    console.warn("Gagal menyimpan push token lokal:", error);
  }

  // Sinkronkan ke Supabase (jika tabel push_tokens sudah tersedia).
  try {
    const platform =
      Platform.OS === "ios"
        ? "ios"
        : Platform.OS === "android"
          ? "android"
          : "web";

    const { error } = await supabase.from("push_tokens").upsert(
      {
        user_id: userId,
        expo_push_token: expoPushToken,
        platform,
        device_name: Device.modelName ?? Device.deviceName ?? null,
        is_active: true,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,expo_push_token" },
    );

    if (error) {
      console.warn(
        "Sinkronisasi push token ke Supabase dilewati (mode lokal):",
        error.message,
      );
      return "local-only";
    }

    return "synced";
  } catch (error) {
    console.warn("Gagal menyinkronkan push token ke Supabase:", error);
    return "local-only";
  }
}

export async function ambilPushTokenUntukUser(
  userId?: string,
  prioritasToken?: string,
): Promise<string[]> {
  const tokenSet = new Set<string>();

  if (isValidExpoPushToken(prioritasToken)) {
    tokenSet.add(prioritasToken);
  }

  if (userId) {
    try {
      const { data, error } = await supabase
        .from("push_tokens")
        .select("expo_push_token")
        .eq("user_id", userId)
        .eq("is_active", true);

      if (!error && Array.isArray(data)) {
        for (const row of data) {
          if (isValidExpoPushToken(row.expo_push_token)) {
            tokenSet.add(row.expo_push_token);
          }
        }
      }
    } catch (error) {
      console.warn("Gagal mengambil push token dari Supabase:", error);
    }

    const mapLokal = await bacaMapTokenLokal();
    const tokenLokalUser = mapLokal[userId];
    if (isValidExpoPushToken(tokenLokalUser)) {
      tokenSet.add(tokenLokalUser);
    }
  }

  return Array.from(tokenSet);
}

async function kirimLangsungKeExpoPushApi(params: {
  tokens: string[];
  title: string;
  body: string;
  data: Record<string, unknown>;
}): Promise<PushDispatchResult> {
  const messages = params.tokens.map((to) => ({
    to,
    sound: "default",
    priority: "high",
    channelId: PUSH_CHANNEL_ID,
    title: params.title,
    body: params.body,
    data: params.data,
  }));

  try {
    const response = await fetch(EXPO_PUSH_API_URL, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Accept-Encoding": "gzip, deflate",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(messages),
    });

    const json = (await response.json()) as ExpoPushApiResponse;

    if (!response.ok) {
      const apiMsg =
        json.errors?.[0]?.message ||
        `Expo Push Service merespons status ${response.status}.`;
      return {
        success: false,
        mode: "expo-push-api",
        sentCount: 0,
        message: `Gagal mengirim push notification: ${apiMsg}`,
      };
    }

    const tickets: ExpoPushTicket[] = Array.isArray(json.data)
      ? json.data
      : json.data
        ? [json.data]
        : [];

    const suksesTicket = tickets.find((item) => item.status === "ok");
    const sentCount = tickets.filter((item) => item.status === "ok").length;

    if (sentCount > 0) {
      return {
        success: true,
        mode: "expo-push-api",
        sentCount,
        ticketId: suksesTicket?.id,
        message: `Push notification berhasil dikirim ke ${sentCount} perangkat via Expo Push Service.`,
      };
    }

    const firstError = tickets.find((item) => item.status === "error");
    const errorCode = firstError?.details?.error;
    const errorMsg =
      errorCode === "DeviceNotRegistered"
        ? "Push token perangkat sudah tidak aktif. Minta pengguna mendaftarkan ulang token."
        : firstError?.message ||
          errorCode ||
          "Expo Push Service gagal mengirimkan notifikasi.";

    return {
      success: false,
      mode: "expo-push-api",
      sentCount: 0,
      message: errorMsg,
    };
  } catch (error) {
    const detail =
      error instanceof Error ? error.message : "Koneksi ke Expo Push Service gagal.";

    const webHint =
      Platform.OS === "web"
        ? " Pada browser web, deploy Supabase Edge Function `send-push-notification` untuk menghindari CORS."
        : "";

    return {
      success: false,
      mode: "expo-push-api",
      sentCount: 0,
      message: `Gagal menghubungi Expo Push Service: ${detail}.${webHint}`,
    };
  }
}

async function kirimViaEdgeFunction(body: Record<string, unknown>): Promise<PushDispatchResult | null> {
  try {
    const { data, error } =
      await supabase.functions.invoke<EdgeFunctionPushResponse>(
        "send-push-notification",
        { body },
      );

    if (error) {
      return null;
    }

    if (data?.success) {
      return {
        success: true,
        mode: "edge-function",
        sentCount: data.sentCount ?? 1,
        ticketId: data.ticketId ?? undefined,
        message: `Push notification berhasil dikirim ke ${data.sentCount ?? 1} perangkat melalui Supabase Edge Function.`,
      };
    }

    if (data?.error || (data?.errors && data.errors.length > 0)) {
      return {
        success: false,
        mode: "edge-function",
        sentCount: 0,
        message: data.error ?? data.errors?.[0] ?? "Edge Function gagal mengirim push notification.",
      };
    }

    return null;
  } catch {
    return null;
  }
}

export async function kirimPushPerubahanStatus(
  payload: PushRentalStatusPayload,
  fallbackDeviceToken?: string | null,
): Promise<PushDispatchResult> {
  const { title, body } = buatKontenPushStatusPenyewaan(
    payload.status,
    payload.namaBarang,
  );

  const tokens = await ambilPushTokenUntukUser(
    payload.userId,
    payload.targetPushToken,
  );

  let menggunakanFallbackPerangkatIni = false;

  if (tokens.length === 0 && isValidExpoPushToken(fallbackDeviceToken)) {
    tokens.push(fallbackDeviceToken);
    menggunakanFallbackPerangkatIni = true;
  }

  if (tokens.length === 0) {
    const savedLocal = await ambilTokenTersimpanLokal();
    if (savedLocal) {
      tokens.push(savedLocal);
      menggunakanFallbackPerangkatIni = true;
    }
  }

  const notificationData: Record<string, unknown> = {
    source: "tendaku-push",
    type: "rental_status_changed",
    rentalId: payload.rentalId,
    barangId: payload.barangId ?? null,
    status: payload.status,
    penyewa: payload.penyewa,
    namaBarang: payload.namaBarang ?? null,
  };

  // 1. Coba kirim melalui Supabase Edge Function terlebih dahulu (jalur produksi).
  const edgeResult = await kirimViaEdgeFunction({
    rentalId: payload.rentalId,
    userId: payload.userId,
    barangId: payload.barangId,
    penyewa: payload.penyewa,
    namaBarang: payload.namaBarang,
    status: payload.status,
    expoPushTokens: tokens,
    title,
    body,
    data: notificationData,
  });

  if (edgeResult?.success) {
    return menggunakanFallbackPerangkatIni
      ? {
          ...edgeResult,
          message: `${edgeResult.message} (Menggunakan token perangkat ini untuk pengujian.)`,
        }
      : edgeResult;
  }

  if (tokens.length === 0) {
    return {
      success: false,
      mode: "skipped",
      sentCount: 0,
      message:
        "Status penyewaan diperbarui, namun belum ada Expo Push Token perangkat fisik yang terdaftar untuk menerima push notification.",
    };
  }

  // 2. Fallback langsung ke Expo Push API (berguna saat Edge Function belum di-deploy).
  const directResult = await kirimLangsungKeExpoPushApi({
    tokens,
    title,
    body,
    data: notificationData,
  });

  if (directResult.success && menggunakanFallbackPerangkatIni) {
    return {
      ...directResult,
      message: `${directResult.message} (Menggunakan token perangkat ini untuk pengujian.)`,
    };
  }

  return directResult;
}

export async function kirimUjiPushKonfirmasi(
  expoPushToken: string,
): Promise<PushDispatchResult> {
  if (!isValidExpoPushToken(expoPushToken)) {
    return {
      success: false,
      mode: "skipped",
      sentCount: 0,
      message:
        "Expo Push Token belum tersedia. Pastikan aplikasi dijalankan di perangkat fisik melalui Development Build dan izin notifikasi aktif.",
    };
  }

  const data: Record<string, unknown> = {
    source: "tendaku-push",
    type: "rental_status_changed",
    status: "dikonfirmasi",
    namaBarang: "Tenda Dome 4 Person",
    isTest: true,
  };

  const edgeResult = await kirimViaEdgeFunction({
    expoPushToken,
    status: "dikonfirmasi",
    namaBarang: "Tenda Dome 4 Person",
    title: JUDUL_STATUS_PENYEWAAN,
    body: PESAN_KONFIRMASI_TENDA,
    isTest: true,
    data,
  });

  if (edgeResult?.success) {
    return edgeResult;
  }

  return kirimLangsungKeExpoPushApi({
    tokens: [expoPushToken],
    title: JUDUL_STATUS_PENYEWAAN,
    body: PESAN_KONFIRMASI_TENDA,
    data,
  });
}

export function ubahKeRiwayatNotifikasi(
  notification: Notification,
  read = false,
): NotificationHistoryItem {
  const content = notification.request.content;
  const rawData = (content.data ?? {}) as Record<string, unknown>;
  const source = rawData.source === "tendaku-local" ? "local" : "push";
  const barangIdValue = Number(rawData.barangId);
  const statusValue =
    typeof rawData.status === "string"
      ? (rawData.status as StatusTransaksi)
      : undefined;

  return {
    id: notification.request.identifier || `notif-${Date.now()}`,
    title: content.title ?? JUDUL_STATUS_PENYEWAAN,
    body: content.body ?? PESAN_KONFIRMASI_TENDA,
    receivedAt: new Date(notification.date || Date.now()).toISOString(),
    source,
    rentalId:
      typeof rawData.rentalId === "string" ? rawData.rentalId : undefined,
    barangId: Number.isInteger(barangIdValue) ? barangIdValue : undefined,
    status: statusValue,
    read,
  };
}

export async function muatRiwayatNotifikasi(): Promise<NotificationHistoryItem[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as NotificationHistoryItem[]) : [];
  } catch {
    return [];
  }
}

export async function simpanRiwayatNotifikasi(
  items: NotificationHistoryItem[],
): Promise<void> {
  try {
    const trimmed = items.slice(0, MAX_HISTORY_ITEMS);
    await AsyncStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(trimmed));
  } catch (error) {
    console.warn("Gagal menyimpan riwayat notifikasi:", error);
  }
}
