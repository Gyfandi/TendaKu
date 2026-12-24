import { isRunningInExpoGo } from "expo";
import {
  addNotificationReceivedListener,
  addNotificationResponseReceivedListener,
  addPushTokenListener,
  clearLastNotificationResponse,
  getLastNotificationResponse,
  type NotificationResponse,
} from "expo-notifications";
import { useRouter } from "expo-router";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Platform } from "react-native";

import { useAuth } from "@/features/auth/AuthContext";
import { batalkanPengingatDariPush } from "@/features/penyewaan/services/localNotificationService";
import {
  daftarPushNotification,
  konfigurasiHandlerNotifikasi,
  muatRiwayatNotifikasi,
  simpanPushTokenPengguna,
  simpanRiwayatNotifikasi,
  ubahKeRiwayatNotifikasi,
} from "@/features/notifications/services/pushNotificationService";
import type {
  NotificationHistoryItem,
  PushRegistrationResult,
  PushRegistrationStatus,
  PushTokenSyncStatus,
} from "@/features/notifications/types/pushNotification";

interface PushNotificationContextValue {
  expoPushToken: string | null;
  registrationStatus: PushRegistrationStatus;
  registrationMessage: string | null;
  syncStatus: PushTokenSyncStatus;
  lastNotification: NotificationHistoryItem | null;
  riwayatNotifikasi: NotificationHistoryItem[];
  unreadCount: number;
  daftarUlangToken: () => Promise<PushRegistrationResult>;
  tandaiSemuaDibaca: () => void;
  hapusRiwayatNotifikasi: () => Promise<void>;
}

const PushNotificationContext =
  createContext<PushNotificationContextValue | null>(null);

konfigurasiHandlerNotifikasi();

export function PushNotificationProvider({
  children,
}: {
  children: ReactNode;
}) {
  const router = useRouter();
  const { user, isInitializing } = useAuth();
  const userId = user?.id;

  const [expoPushToken, setExpoPushToken] = useState<string | null>(null);
  const [registrationStatus, setRegistrationStatus] =
    useState<PushRegistrationStatus>("idle");
  const [registrationMessage, setRegistrationMessage] = useState<string | null>(
    null,
  );
  const [syncStatus, setSyncStatus] = useState<PushTokenSyncStatus>("idle");
  const [lastNotification, setLastNotification] =
    useState<NotificationHistoryItem | null>(null);
  const [riwayatNotifikasi, setRiwayatNotifikasi] = useState<
    NotificationHistoryItem[]
  >([]);

  const handledResponseIdsRef = useRef<Set<string>>(new Set());

  const tambahKeRiwayat = useCallback((itemBaru: NotificationHistoryItem) => {
    setLastNotification(itemBaru);
    setRiwayatNotifikasi((prev) => {
      const tanpaDuplikat = prev.filter((item) => item.id !== itemBaru.id);
      const next = [itemBaru, ...tanpaDuplikat].slice(0, 30);
      void simpanRiwayatNotifikasi(next);
      return next;
    });
  }, []);

  const tanganiResponNotifikasi = useCallback(
    (response: NotificationResponse) => {
      const notifId = response.notification.request.identifier;
      if (notifId && handledResponseIdsRef.current.has(notifId)) {
        return;
      }

      if (notifId) {
        handledResponseIdsRef.current.add(notifId);
      }

      const item = ubahKeRiwayatNotifikasi(response.notification, true);
      tambahKeRiwayat(item);
      void batalkanPengingatDariPush(response.notification.request.content.data);

      // Buka detail penyewaan terkait, atau layar Notifikasi jika rentalId tidak ada.
      const rentalId = response.notification.request.content.data?.rentalId;

      if (typeof rentalId === "string" && rentalId) {
        router.push({ pathname: "/penyewaan/[id]", params: { id: rentalId } });
      } else {
        router.push("/notifikasi");
      }
    },
    [router, tambahKeRiwayat],
  );

  const daftarUlangToken =
    useCallback(async (): Promise<PushRegistrationResult> => {
      setRegistrationStatus("registering");
      const hasil = await daftarPushNotification();

      setRegistrationStatus(hasil.status);
      setRegistrationMessage(hasil.message);

      if (hasil.status === "registered" && hasil.token) {
        setExpoPushToken(hasil.token);
        if (userId) {
          const statusSinkron = await simpanPushTokenPengguna(
            userId,
            hasil.token,
          );
          setSyncStatus(statusSinkron);
        } else {
          setSyncStatus("local-only");
        }
      } else {
        setExpoPushToken(null);
        setSyncStatus("idle");
      }

      return hasil;
    }, [userId]);

  // Muat riwayat notifikasi tersimpan saat aplikasi pertama kali berjalan.
  useEffect(() => {
    let active = true;

    const muat = async () => {
      const tersimpan = await muatRiwayatNotifikasi();
      if (!active) return;

      setRiwayatNotifikasi(tersimpan);
      if (tersimpan.length > 0) {
        setLastNotification(tersimpan[0]);
      }
    };

    void muat();

    return () => {
      active = false;
    };
  }, []);

  // Daftarkan perangkat untuk Push Notification saat aplikasi dimulai.
  useEffect(() => {
    let active = true;

    const registrasiAwal = async () => {
      const hasil = await daftarPushNotification();
      if (!active) return;

      setRegistrationStatus(hasil.status);
      setRegistrationMessage(hasil.message);
      setExpoPushToken(hasil.token ?? null);
    };

    void registrasiAwal();

    return () => {
      active = false;
    };
  }, []);

  // Sinkronkan push token ke Supabase setiap kali pengguna login atau token diperbarui.
  useEffect(() => {
    if (!expoPushToken) return;
    let active = true;

    const sinkron = async () => {
      if (!userId) {
        await Promise.resolve();
        if (active) setSyncStatus("local-only");
        return;
      }

      const statusSinkron = await simpanPushTokenPengguna(
        userId,
        expoPushToken,
      );
      if (active) {
        setSyncStatus(statusSinkron);
      }
    };

    void sinkron();

    return () => {
      active = false;
    };
  }, [expoPushToken, userId]);

  // Listener untuk notifikasi masuk (foreground), tap notifikasi (background), dan rotasi token.
  useEffect(() => {
    if (Platform.OS === "web") return;

    const receivedSub = addNotificationReceivedListener((notification) => {
      const item = ubahKeRiwayatNotifikasi(notification, false);
      tambahKeRiwayat(item);
      void batalkanPengingatDariPush(notification.request.content.data);
    });

    const responseSub = addNotificationResponseReceivedListener((response) => {
      tanganiResponNotifikasi(response);
    });

    // Di Expo Go Android (SDK 53+), addPushTokenListener akan melempar error
    // karena remote push notification hanya tersedia di Development Build.
    const dukungPushTokenListener = !(
      Platform.OS === "android" && isRunningInExpoGo()
    );

    let tokenSub: ReturnType<typeof addPushTokenListener> | null = null;
    if (dukungPushTokenListener) {
      try {
        tokenSub = addPushTokenListener(() => {
          void daftarUlangToken();
        });
      } catch (error) {
        console.warn("Push token listener tidak tersedia di lingkungan ini:", error);
      }
    }

    return () => {
      receivedSub.remove();
      responseSub.remove();
      tokenSub?.remove();
    };
  }, [daftarUlangToken, tambahKeRiwayat, tanganiResponNotifikasi]);

  // Tangani tap notifikasi yang membuka aplikasi dari kondisi tertutup (cold start).
  useEffect(() => {
    if (Platform.OS === "web" || isInitializing) return;

    let lastResponse: NotificationResponse | null = null;
    try {
      lastResponse = getLastNotificationResponse();
    } catch {
      return;
    }

    if (!lastResponse) return;

    const timer = setTimeout(() => {
      tanganiResponNotifikasi(lastResponse);
      try {
        clearLastNotificationResponse();
      } catch {
        // Abaikan jika native module tidak mendukung clearLastNotificationResponse.
      }
    }, 0);

    return () => clearTimeout(timer);
  }, [isInitializing, tanganiResponNotifikasi]);

  const tandaiSemuaDibaca = useCallback(() => {
    setRiwayatNotifikasi((prev) => {
      const adaBelumDibaca = prev.some((item) => !item.read);
      if (!adaBelumDibaca) return prev;

      const updated = prev.map((item) => ({ ...item, read: true }));
      void simpanRiwayatNotifikasi(updated);
      return updated;
    });
  }, []);

  const hapusRiwayatNotifikasi = useCallback(async () => {
    setRiwayatNotifikasi([]);
    setLastNotification(null);
    await simpanRiwayatNotifikasi([]);
  }, []);

  const unreadCount = useMemo(
    () => riwayatNotifikasi.filter((item) => !item.read).length,
    [riwayatNotifikasi],
  );

  const value = useMemo<PushNotificationContextValue>(
    () => ({
      expoPushToken,
      registrationStatus,
      registrationMessage,
      syncStatus,
      lastNotification,
      riwayatNotifikasi,
      unreadCount,
      daftarUlangToken,
      tandaiSemuaDibaca,
      hapusRiwayatNotifikasi,
    }),
    [
      expoPushToken,
      registrationStatus,
      registrationMessage,
      syncStatus,
      lastNotification,
      riwayatNotifikasi,
      unreadCount,
      daftarUlangToken,
      tandaiSemuaDibaca,
      hapusRiwayatNotifikasi,
    ],
  );

  return (
    <PushNotificationContext.Provider value={value}>
      {children}
    </PushNotificationContext.Provider>
  );
}

export function usePushNotifications(): PushNotificationContextValue {
  const ctx = useContext(PushNotificationContext);
  if (!ctx) {
    throw new Error(
      "usePushNotifications harus dipakai di dalam PushNotificationProvider",
    );
  }
  return ctx;
}
