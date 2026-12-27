import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useAuth } from "@/features/auth/AuthContext";
import {
  JUDUL_STATUS_PENYEWAAN,
  kirimUjiPushKonfirmasi,
  PESAN_KONFIRMASI_TENDA,
  PUSH_CHANNEL_ID,
} from "@/features/notifications/services/pushNotificationService";
import type { PushRegistrationStatus } from "@/features/notifications/types/pushNotification";
import type { StatusTransaksi } from "@/features/penyewaan/types/transaksi";
import { jadwalkanTesPengingat } from "@/features/penyewaan/services/localNotificationService";
import { getStatusAktual } from "@/features/penyewaan/utils/hitung";
import { usePushNotifications } from "@/providers/PushNotificationContext";
import { useRental } from "@/providers/RentalContext";
import { cardShadow, colors, maxContentWidth } from "@/shared/constants/styles";

function formatWaktu(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "-";

  return date.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getInfoStatusRegistrasi(status: PushRegistrationStatus): {
  label: string;
  bg: string;
  text: string;
  icon: keyof typeof Ionicons.glyphMap;
} {
  switch (status) {
    case "registered":
      return {
        label: "Aktif & Terdaftar",
        bg: "#E8F4EC",
        text: colors.success,
        icon: "checkmark-circle",
      };
    case "registering":
      return {
        label: "Mendaftarkan...",
        bg: "#FEF3C7",
        text: "#B45309",
        icon: "sync",
      };
    case "permission-denied":
      return {
        label: "Izin Ditolak",
        bg: "#FCEEEE",
        text: colors.danger,
        icon: "notifications-off",
      };
    case "not-physical-device":
      return {
        label: "Perlu Perangkat Fisik",
        bg: "#FEF3C7",
        text: "#B45309",
        icon: "phone-portrait-outline",
      };
    case "expo-go-unsupported":
      return {
        label: "Perlu Dev Build",
        bg: "#FEF3C7",
        text: "#B45309",
        icon: "construct-outline",
      };
    case "unsupported":
      return {
        label: "Khusus Android/iOS",
        bg: "#EEF2F6",
        text: colors.textSecondary,
        icon: "information-circle-outline",
      };
    case "error":
      return {
        label: "Gagal Terdaftar",
        bg: "#FCEEEE",
        text: colors.danger,
        icon: "alert-circle",
      };
    case "idle":
    default:
      return {
        label: "Menyiapkan...",
        bg: "#EEF2F6",
        text: colors.textSecondary,
        icon: "time-outline",
      };
  }
}

function warnaBadgeStatus(status: StatusTransaksi): string {
  if (status === "menunggu") return colors.warningSolid;
  if (status === "dikonfirmasi") return colors.infoSolid;
  if (status === "terlambat") return colors.danger;
  if (status === "dikembalikan") return colors.textSecondary;
  if (status === "dibatalkan") return colors.dangerDark;
  return colors.success;
}

export default function NotifikasiScreen() {
  const router = useRouter();
  const { user, isAdmin } = useAuth();
  const { barang, transaksi } = useRental();
  const {
    expoPushToken,
    registrationStatus,
    registrationMessage,
    syncStatus,
    riwayatNotifikasi,
    daftarUlangToken,
    tandaiSemuaDibaca,
    hapusRiwayatNotifikasi,
  } = usePushNotifications();

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSendingTest, setIsSendingTest] = useState(false);
  const [testFeedback, setTestFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  // Tandai notifikasi sebagai dibaca saat halaman dibuka.
  useFocusEffect(
    useCallback(() => {
      const timer = setTimeout(() => {
        tandaiSemuaDibaca();
      }, 150);

      return () => clearTimeout(timer);
    }, [tandaiSemuaDibaca]),
  );

  const transaksiSaya = useMemo(() => {
    if (!user || isAdmin) return [];
    const namaLower = user.fullName.trim().toLowerCase();
    return transaksi.filter(
      (item) =>
        item.userId === user.id ||
        item.penyewa.trim().toLowerCase() === namaLower,
    );
  }, [isAdmin, transaksi, user]);

  const statusBadge = getInfoStatusRegistrasi(registrationStatus);

  const handlePerbaruiToken = async () => {
    setIsRefreshing(true);
    setTestFeedback(null);
    try {
      await daftarUlangToken();
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleBagikanToken = async () => {
    if (!expoPushToken) return;

    try {
      await Share.share({
        message: expoPushToken,
        title: "Expo Push Token TendaKu",
      });
    } catch (error) {
      console.warn("Gagal membagikan Expo Push Token:", error);
    }
  };

  const handleBukaPengaturan = () => {
    if (Platform.OS === "web") return;

    Alert.alert(
      "Izin Notifikasi",
      "Buka pengaturan perangkat untuk mengaktifkan izin push notification TendaKu?",
      [
        { text: "Batal", style: "cancel" },
        { text: "Buka Pengaturan", onPress: () => void Linking.openSettings() },
      ],
    );
  };

  const handleKirimUjiPush = async () => {
    if (isSendingTest) return;

    if (!expoPushToken) {
      const pesan =
        registrationMessage ??
        "Expo Push Token belum tersedia. Gunakan perangkat fisik dengan Development Build dan aktifkan izin notifikasi.";
      setTestFeedback({ ok: false, message: pesan });
      if (Platform.OS !== "web") {
        Alert.alert("Push Token Belum Siap", pesan);
      }
      return;
    }

    setIsSendingTest(true);
    setTestFeedback(null);

    try {
      const hasil = await kirimUjiPushKonfirmasi(expoPushToken);
      const detailTiket = hasil.ticketId
        ? `\nID Tiket Expo: ${hasil.ticketId}`
        : "";
      const pesanLengkap = `${hasil.message}${detailTiket}`;

      setTestFeedback({ ok: hasil.success, message: pesanLengkap });

      if (Platform.OS !== "web") {
        Alert.alert(
          hasil.success ? "Uji Push Terkirim" : "Gagal Mengirim Push",
          pesanLengkap,
        );
      }
    } finally {
      setIsSendingTest(false);
    }
  };

  const handleTesPengingat = async () => {
    try {
      const terjadwal = await jadwalkanTesPengingat();
      Alert.alert(
        terjadwal ? "Pengingat Dijadwalkan" : "Izin Ditolak",
        terjadwal
          ? "Notifikasi muncul sekitar 10 detik lagi. Tutup aplikasi ke background untuk mengujinya."
          : "Aktifkan izin notifikasi di pengaturan perangkat.",
      );
    } catch (error) {
      console.warn("Gagal menjadwalkan tes pengingat:", error);
      Alert.alert("Gagal", "Tes pengingat tidak dapat dijadwalkan.");
    }
  };

  const handleHapusRiwayat = () => {
    if (riwayatNotifikasi.length === 0) return;

    if (Platform.OS === "web") {
      void hapusRiwayatNotifikasi();
      return;
    }

    Alert.alert(
      "Hapus Riwayat Notifikasi",
      "Semua riwayat notifikasi masuk di perangkat ini akan dihapus.",
      [
        { text: "Batal", style: "cancel" },
        {
          text: "Hapus",
          style: "destructive",
          onPress: () => {
            void hapusRiwayatNotifikasi();
          },
        },
      ],
    );
  };

  return (
    <SafeAreaView style={s.container} edges={["bottom"]}>
      <ScrollView
        contentContainerStyle={s.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={s.header}>
          <Text style={s.eyebrow}>PUSH NOTIFICATION</Text>
          <Text style={s.title}>Notifikasi Penyewaan</Text>
          <Text style={s.subtitle}>
            Terima pembaruan status penyewaan secara real-time saat pemilik
            mengonfirmasi atau memperbarui pesanan kamu.
          </Text>
        </View>

        {/* Status registrasi & Expo Push Token */}
        <View style={s.card}>
          <View style={s.cardHeaderRow}>
            <Text style={s.cardTitle}>Status Perangkat</Text>
            <View style={[s.statusPill, { backgroundColor: statusBadge.bg }]}>
              <Ionicons
                name={statusBadge.icon}
                size={14}
                color={statusBadge.text}
              />
              <Text style={[s.statusPillText, { color: statusBadge.text }]}>
                {statusBadge.label}
              </Text>
            </View>
          </View>

          {!!registrationMessage && (
            <Text style={s.cardDescription}>{registrationMessage}</Text>
          )}

          {expoPushToken ? (
            <View style={s.tokenBox}>
              <View style={s.tokenMetaRow}>
                <Text style={s.tokenLabel}>Expo Push Token</Text>
                <Text style={s.syncBadge}>
                  {syncStatus === "synced"
                    ? "Tersinkron Supabase"
                    : "Tersimpan lokal"}
                </Text>
              </View>
              <Text selectable style={s.tokenValue}>
                {expoPushToken}
              </Text>
            </View>
          ) : null}

          <View style={s.actionRow}>
            <Pressable
              onPress={handlePerbaruiToken}
              disabled={isRefreshing || registrationStatus === "registering"}
              style={({ pressed }) => [
                s.secondaryButton,
                (pressed || isRefreshing) && s.buttonDisabled,
              ]}
            >
              {isRefreshing ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <Ionicons
                  name="refresh-outline"
                  size={17}
                  color={colors.primary}
                />
              )}
              <Text style={s.secondaryButtonText}>
                {expoPushToken ? "Perbarui Token" : "Aktifkan Push"}
              </Text>
            </Pressable>

            {expoPushToken ? (
              <Pressable
                onPress={handleBagikanToken}
                style={({ pressed }) => [
                  s.secondaryButton,
                  pressed && s.buttonDisabled,
                ]}
              >
                <Ionicons
                  name="share-social-outline"
                  size={17}
                  color={colors.primary}
                />
                <Text style={s.secondaryButtonText}>Bagikan Token</Text>
              </Pressable>
            ) : registrationStatus === "permission-denied" ? (
              <Pressable
                onPress={handleBukaPengaturan}
                style={({ pressed }) => [
                  s.secondaryButton,
                  pressed && s.buttonDisabled,
                ]}
              >
                <Ionicons
                  name="settings-outline"
                  size={17}
                  color={colors.primary}
                />
                <Text style={s.secondaryButtonText}>Pengaturan</Text>
              </Pressable>
            ) : null}
          </View>
        </View>

        {/* Uji notifikasi lokal terjadwal */}
        {Platform.OS !== "web" && (
          <View style={s.card}>
            <Text style={s.cardTitle}>Uji Pengingat Lokal</Text>
            <Text style={s.cardDescription}>
              Jadwalkan notifikasi lokal yang muncul 10 detik lagi.
            </Text>
            <Pressable
              onPress={() => void handleTesPengingat()}
              style={({ pressed }) => [
                s.primaryButton,
                pressed && s.buttonDisabled,
              ]}
            >
              <Ionicons name="alarm-outline" size={19} color={colors.white} />
              <Text style={s.primaryButtonText}>Tes Pengingat (10 Detik)</Text>
            </Pressable>
          </View>
        )}

        {/* Pratinjau & Uji Push Notification */}
        <View style={s.card}>
          <Text style={s.cardTitle}>Uji Push Notification</Text>
          <Text style={s.cardDescription}>
            Kirim push notification nyata melalui Expo Push Service (channel{" "}
            <Text style={s.inlineCode}>{PUSH_CHANNEL_ID}</Text>) ke perangkat
            ini untuk menguji penerimaan notifikasi perubahan status.
          </Text>

          <View style={s.previewBox}>
            <View style={s.previewHeader}>
              <Ionicons
                name="notifications"
                size={16}
                color={colors.primary}
              />
              <Text style={s.previewApp}>TendaKu • Push</Text>
            </View>
            <Text style={s.previewTitle}>{JUDUL_STATUS_PENYEWAAN}</Text>
            <Text style={s.previewBody}>{PESAN_KONFIRMASI_TENDA}</Text>
          </View>

          <Pressable
            onPress={handleKirimUjiPush}
            disabled={isSendingTest}
            style={({ pressed }) => [
              s.primaryButton,
              (pressed || isSendingTest) && s.buttonDisabled,
            ]}
          >
            {isSendingTest ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Ionicons
                name="paper-plane-outline"
                size={19}
                color={colors.white}
              />
            )}
            <Text style={s.primaryButtonText}>
              {isSendingTest
                ? "Mengirim Push Notification..."
                : "Kirim Uji Push Notification"}
            </Text>
          </Pressable>

          {testFeedback && (
            <View
              style={[
                s.feedbackBox,
                !testFeedback.ok && s.feedbackBoxWarning,
              ]}
            >
              <Ionicons
                name={
                  testFeedback.ok ? "checkmark-circle" : "alert-circle-outline"
                }
                size={18}
                color={testFeedback.ok ? colors.success : "#B45309"}
              />
              <Text style={s.feedbackText}>{testFeedback.message}</Text>
            </View>
          )}

          {isAdmin && (
            <Pressable
              onPress={() => router.push("/dashboard")}
              style={({ pressed }) => [
                s.linkButton,
                pressed && s.buttonDisabled,
              ]}
            >
              <Ionicons
                name="stats-chart-outline"
                size={17}
                color={colors.primary}
              />
              <Text style={s.secondaryButtonText}>
                Konfirmasi Penyewaan di Dashboard Admin
              </Text>
            </Pressable>
          )}
        </View>

        {/* Status penyewaan milik pengguna */}
        {transaksiSaya.length > 0 && (
          <View style={s.sectionBlock}>
            <View style={s.sectionHeader}>
              <Text style={s.sectionTitle}>Status Penyewaan Saya</Text>
              <Text style={s.sectionCount}>{transaksiSaya.length} pesanan</Text>
            </View>

            {transaksiSaya.map((item) => {
              const itemBarang = barang.find((b) => b.id === item.barangId);
              const statusAktual = getStatusAktual(item);

              return (
                <View key={item.id} style={s.rentalStatusCard}>
                  <View style={s.rentalStatusTop}>
                    <Text style={s.rentalItemName}>
                      {itemBarang?.nama ?? `Barang #${item.barangId}`}
                    </Text>
                    <View
                      style={[
                        s.rentalBadge,
                        { backgroundColor: warnaBadgeStatus(statusAktual) },
                      ]}
                    >
                      <Text style={s.rentalBadgeText}>
                        {statusAktual.toUpperCase()}
                      </Text>
                    </View>
                  </View>
                  <Text style={s.rentalMeta}>
                    {item.jumlah} unit • {item.tanggalPinjam} →{" "}
                    {item.tanggalKembali}
                  </Text>
                </View>
              );
            })}
          </View>
        )}

        {/* Riwayat notifikasi masuk */}
        <View style={s.sectionBlock}>
          <View style={s.sectionHeader}>
            <View>
              <Text style={s.sectionTitle}>Riwayat Notifikasi Masuk</Text>
              <Text style={s.sectionCount}>
                {riwayatNotifikasi.length} notifikasi diterima
              </Text>
            </View>
            {riwayatNotifikasi.length > 0 && (
              <Pressable onPress={handleHapusRiwayat} style={s.clearButton}>
                <Ionicons
                  name="trash-outline"
                  size={16}
                  color={colors.danger}
                />
                <Text style={s.clearButtonText}>Hapus</Text>
              </Pressable>
            )}
          </View>

          {riwayatNotifikasi.length === 0 ? (
            <View style={s.emptyCard}>
              <View style={s.emptyIcon}>
                <Ionicons
                  name="notifications-outline"
                  size={34}
                  color={colors.primary}
                />
              </View>
              <Text style={s.emptyTitle}>Belum Ada Notifikasi Masuk</Text>
              <Text style={s.emptyText}>
                Push notification yang diterima saat pemilik mengubah status
                penyewaan akan tampil di sini secara otomatis.
              </Text>
            </View>
          ) : (
            <View style={s.historyList}>
              {riwayatNotifikasi.map((item) => (
                <View key={item.id} style={s.historyCard}>
                  <View style={s.historyTopRow}>
                    <View style={s.historyBadgeRow}>
                      <View
                        style={[
                          s.sourceBadge,
                          item.source === "push"
                            ? s.sourcePush
                            : s.sourceLocal,
                        ]}
                      >
                        <Text
                          style={[
                            s.sourceBadgeText,
                            item.source === "push"
                              ? s.sourcePushText
                              : s.sourceLocalText,
                          ]}
                        >
                          {item.source === "push" ? "PUSH" : "LOKAL"}
                        </Text>
                      </View>
                      {item.status && (
                        <View
                          style={[
                            s.rentalBadge,
                            { backgroundColor: warnaBadgeStatus(item.status) },
                          ]}
                        >
                          <Text style={s.rentalBadgeText}>
                            {item.status.toUpperCase()}
                          </Text>
                        </View>
                      )}
                    </View>
                    <Text style={s.historyTime}>
                      {formatWaktu(item.receivedAt)}
                    </Text>
                  </View>

                  <Text style={s.historyTitle}>{item.title}</Text>
                  <Text style={s.historyBody}>{item.body}</Text>
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    width: "100%",
    maxWidth: maxContentWidth,
    alignSelf: "center",
    padding: 20,
    paddingBottom: 40,
    gap: 16,
  },
  header: {
    marginBottom: 4,
  },
  eyebrow: {
    color: colors.success,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.8,
  },
  title: {
    color: colors.text,
    fontSize: 26,
    fontWeight: "900",
    marginTop: 6,
    letterSpacing: -0.4,
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 6,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 18,
    gap: 12,
    ...cardShadow,
  },
  cardHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  cardTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "800",
  },
  cardDescription: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 19,
  },
  inlineCode: {
    fontWeight: "700",
    color: colors.primaryDark,
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: "800",
  },
  tokenBox: {
    backgroundColor: "#F4F8F5",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    gap: 6,
  },
  tokenMetaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  tokenLabel: {
    color: colors.textSecondary,
    fontSize: 11,
    fontWeight: "700",
  },
  syncBadge: {
    color: colors.primary,
    fontSize: 10,
    fontWeight: "800",
  },
  tokenValue: {
    color: colors.text,
    fontSize: 12,
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
  },
  actionRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  secondaryButton: {
    flex: 1,
    minWidth: 130,
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    backgroundColor: colors.primaryLight,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 12,
  },
  secondaryButtonText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: "800",
  },
  previewBox: {
    backgroundColor: "#F4F8F5",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#D1E5D8",
    padding: 14,
    gap: 4,
  },
  previewHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 2,
  },
  previewApp: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: "800",
  },
  previewTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "800",
  },
  previewBody: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
  },
  primaryButton: {
    minHeight: 50,
    borderRadius: 14,
    backgroundColor: colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    paddingHorizontal: 16,
  },
  primaryButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: "800",
  },
  linkButton: {
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  buttonDisabled: {
    opacity: 0.65,
  },
  feedbackBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    backgroundColor: colors.primaryLight,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    padding: 12,
  },
  feedbackBoxWarning: {
    backgroundColor: colors.warningLight,
    borderColor: colors.warningBorder,
  },
  feedbackText: {
    flex: 1,
    color: colors.text,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: "600",
  },
  sectionBlock: {
    gap: 10,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: "900",
  },
  sectionCount: {
    color: colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  clearButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: "#FCEEEE",
  },
  clearButtonText: {
    color: colors.danger,
    fontSize: 12,
    fontWeight: "700",
  },
  rentalStatusCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    gap: 6,
    ...cardShadow,
  },
  rentalStatusTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  rentalItemName: {
    flex: 1,
    color: colors.text,
    fontSize: 14,
    fontWeight: "800",
  },
  rentalBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 10,
  },
  rentalBadgeText: {
    color: colors.white,
    fontSize: 10,
    fontWeight: "800",
  },
  rentalMeta: {
    color: colors.textSecondary,
    fontSize: 12,
  },
  emptyCard: {
    backgroundColor: colors.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 30,
    paddingHorizontal: 22,
    alignItems: "center",
    ...cardShadow,
  },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 22,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: {
    marginTop: 14,
    color: colors.text,
    fontSize: 15,
    fontWeight: "800",
  },
  emptyText: {
    marginTop: 6,
    color: colors.textSecondary,
    fontSize: 12,
    textAlign: "center",
    lineHeight: 18,
  },
  historyList: {
    gap: 10,
  },
  historyCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    gap: 6,
    ...cardShadow,
  },
  historyTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  historyBadgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  sourceBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  sourcePush: {
    backgroundColor: colors.primaryLight,
  },
  sourceLocal: {
    backgroundColor: "#EEF2F6",
  },
  sourceBadgeText: {
    fontSize: 10,
    fontWeight: "800",
  },
  sourcePushText: {
    color: colors.primary,
  },
  sourceLocalText: {
    color: colors.textSecondary,
  },
  historyTime: {
    color: colors.textSecondary,
    fontSize: 11,
  },
  historyTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "800",
  },
  historyBody: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
  },
});
