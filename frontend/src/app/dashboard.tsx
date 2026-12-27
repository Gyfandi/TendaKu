import StatCard from "@/features/dashboard/components/StatCard";
import { dashboardStyles } from "@/features/dashboard/styles/dashboardStyles";
import { buatKontenPushStatusPenyewaan } from "@/features/notifications/services/pushNotificationService";
import { StatusTransaksi, Transaksi } from "@/features/penyewaan/types/transaksi";
import {
  formatRupiah,
  getStatusAktual,
  hitungDenda,
  hitungDurasi,
  hitungTotalHarga,
} from "@/features/penyewaan/utils/hitung";
import { useRental } from "@/providers/RentalContext";
import AsyncState from "@/shared/components/AsyncState";
import { colors, styles } from "@/shared/constants/styles";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";

interface StatItem {
  id: string;
  label: string;
  nilai: number;
  icon: keyof typeof Ionicons.glyphMap;
  warna: string;
}

type FilterStatus = "semua" | StatusTransaksi;

const daftarFilter: { key: FilterStatus; label: string }[] = [
  { key: "semua", label: "Semua" },
  { key: "menunggu", label: "Menunggu" },
  { key: "dikonfirmasi", label: "Dikonfirmasi" },
  { key: "dipinjam", label: "Dipinjam" },
  { key: "terlambat", label: "Terlambat" },
  { key: "dikembalikan", label: "Dikembalikan" },
  { key: "dibatalkan", label: "Dibatalkan" },
];

const warnaStatus = (status: StatusTransaksi): string => {
  if (status === "menunggu") return colors.warningSolid;
  if (status === "dikonfirmasi") return colors.infoSolid;
  if (status === "terlambat") return colors.danger;
  if (status === "dikembalikan") return colors.textSecondary;
  if (status === "dibatalkan") return colors.dangerDark;
  return colors.success;
};

const labelStatus = (status: StatusTransaksi): string => {
  switch (status) {
    case "menunggu":
      return "MENUNGGU";
    case "dikonfirmasi":
      return "DIKONFIRMASI";
    case "dipinjam":
      return "DIPINJAM";
    case "terlambat":
      return "TERLAMBAT";
    case "dikembalikan":
      return "DIKEMBALIKAN";
    case "dibatalkan":
      return "DIBATALKAN";
  }
};

export default function Dashboard() {
  const router = useRouter();
  const navigation = useNavigation();

  const {
    barang: daftarBarang,
    transaksi: daftarTransaksi,
    isLoading,
    error,
    muatUlang,
    ubahStatusTransaksi,
  } = useRental();

  const [filter, setFilter] = useState<FilterStatus>("semua");
  const [refreshing, setRefreshing] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [statusFeedback, setStatusFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  const transaksiAktif = daftarTransaksi.filter((t) => {
    const status = getStatusAktual(t);
    return status !== "dikembalikan" && status !== "dibatalkan";
  });

  const transaksiTerlambat = daftarTransaksi.filter(
    (t) => getStatusAktual(t) === "terlambat",
  );

  const transaksiMenunggu = daftarTransaksi.filter(
    (t) => getStatusAktual(t) === "menunggu",
  );

  const unitDisewa = transaksiAktif.reduce(
    (total, t) => total + t.jumlah,
    0,
  );

  const totalPenyewa = new Set(daftarTransaksi.map((t) => t.penyewa)).size;

  const transaksiTampil = daftarTransaksi.filter(
    (t) => filter === "semua" || getStatusAktual(t) === filter,
  );

  useEffect(() => {
    navigation.setOptions({
      title:
        transaksiMenunggu.length > 0
          ? `Dashboard (${transaksiMenunggu.length} menunggu)`
          : transaksiTerlambat.length > 0
            ? `Dashboard (${transaksiTerlambat.length} terlambat)`
            : "Dashboard",
    });
  }, [navigation, transaksiMenunggu.length, transaksiTerlambat.length]);

  const handleKembali = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/");
    }
  };

  const jalankanUbahStatus = async (
    transaksi: Transaksi,
    statusBaru: StatusTransaksi,
  ) => {
    setProcessingId(transaksi.id);
    setStatusFeedback(null);

    try {
      const hasil = await ubahStatusTransaksi(
        transaksi.id,
        statusBaru,
      );

      if (!hasil.success) {
        setStatusFeedback({ ok: false, text: hasil.message });

        if (Platform.OS !== "web") {
          Alert.alert("Gagal", hasil.message);
        }

        return;
      }

      const pushSummary = hasil.pushResult?.message
        ? `${hasil.message}\n${hasil.pushResult.message}`
        : hasil.message;

      setStatusFeedback({
        ok: Boolean(hasil.pushResult?.success),
        text: pushSummary,
      });

      if (Platform.OS !== "web") {
        Alert.alert(
          hasil.pushResult?.success
            ? "Status Diperbarui & Push Terkirim"
            : "Status Diperbarui",
          pushSummary,
        );
      }
    } finally {
      setProcessingId(null);
    }
  };

  const handleUbahStatus = (
    transaksi: Transaksi,
    statusBaru: StatusTransaksi,
    namaBarang?: string,
  ) => {
    if (processingId) return;

    const preview = buatKontenPushStatusPenyewaan(
      statusBaru,
      namaBarang,
    );

    if (Platform.OS === "web") {
      void jalankanUbahStatus(transaksi, statusBaru);
      return;
    }

    Alert.alert(
      "Perbarui Status Penyewaan",
      `Ubah status penyewaan ${transaksi.penyewa} menjadi ${labelStatus(statusBaru)}?\n\nPush notification yang akan dikirim:\n"${preview.title}"\n${preview.body}`,
      [
        { text: "Batal", style: "cancel" },
        {
          text: "Kirim & Perbarui",
          onPress: () => {
            void jalankanUbahStatus(transaksi, statusBaru);
          },
        },
      ],
    );
  };

  const handleRefresh = async () => {
    setRefreshing(true);

    try {
      await muatUlang();
    } finally {
      setRefreshing(false);
    }
  };

  if (isLoading || error) {
    return (
      <AsyncState
        loading={isLoading}
        error={error}
        onRetry={muatUlang}
        loadingText="Memuat dashboard..."
        fullScreen
      />
    );
  }

  const statList: StatItem[] = [
    {
      id: "1",
      label: "Total Barang",
      nilai: daftarBarang.length,
      icon: "cube",
      warna: colors.primary,
    },
    {
      id: "2",
      label: "Menunggu Konfirmasi",
      nilai: transaksiMenunggu.length,
      icon: "time",
      warna: colors.warningSolid,
    },
    {
      id: "3",
      label: "Unit Disewa",
      nilai: unitDisewa,
      icon: "bag-handle",
      warna: colors.accent,
    },
    {
      id: "4",
      label: "Total Penyewa",
      nilai: totalPenyewa,
      icon: "people",
      warna: colors.primaryDark,
    },
    {
      id: "5",
      label: "Transaksi Aktif",
      nilai: transaksiAktif.length,
      icon: "document-text",
      warna: colors.infoSolid,
    },
    {
      id: "6",
      label: "Terlambat",
      nilai: transaksiTerlambat.length,
      icon: "alert-circle",
      warna: colors.danger,
    },
  ];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void handleRefresh()}
          tintColor={colors.primary}
          colors={[colors.primary]}
        />
      }
    >
      <View style={styles.header}>
        <Text style={styles.eyebrow}>PANEL ADMINISTRATOR</Text>
        <Text style={styles.title}>Dashboard</Text>
        <Text style={styles.subtitle}>
          Ringkasan inventaris, status penyewaan, dan konfirmasi pesanan.
        </Text>
      </View>

      <View style={dashboardStyles.statGrid}>
        {statList.map((item) => (
          <StatCard
            key={item.id}
            label={item.label}
            nilai={item.nilai}
            icon={item.icon}
            warna={item.warna}
          />
        ))}
      </View>

      <View style={dashboardStyles.menuRow}>
        <Pressable
          style={({ pressed }) => [
            dashboardStyles.menuButton,
            pressed && { opacity: 0.85 },
          ]}
          onPress={() => router.push("/penyewa")}
        >
          <Ionicons name="people-outline" size={18} color={colors.white} />
          <Text style={dashboardStyles.menuText}>Penyewa</Text>
        </Pressable>
      </View>

      {statusFeedback && (
        <View
          style={[
            dashboardStyles.feedbackBanner,
            !statusFeedback.ok && dashboardStyles.feedbackBannerWarning,
          ]}
        >
          <Ionicons
            name={
              statusFeedback.ok
                ? "checkmark-circle"
                : "information-circle"
            }
            size={20}
            color={statusFeedback.ok ? colors.success : colors.warning}
          />

          <Text style={dashboardStyles.feedbackText}>
            {statusFeedback.text}
          </Text>
        </View>
      )}

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Daftar Transaksi</Text>

        <View style={dashboardStyles.countPill}>
          <Text style={dashboardStyles.countPillText}>
            {transaksiTampil.length} transaksi
          </Text>
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.categoryScroll}
      >
        {daftarFilter.map((item) => {
          const active = filter === item.key;

          return (
            <Pressable
              key={item.key}
              onPress={() => setFilter(item.key)}
              style={({ pressed }) => [
                styles.categoryItem,
                active && styles.categoryItemActive,
                pressed && { opacity: 0.8 },
              ]}
            >
              <Text
                style={[
                  styles.categoryText,
                  active && styles.categoryTextActive,
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {transaksiTampil.length === 0 && (
        <View style={dashboardStyles.emptyCard}>
          <View style={dashboardStyles.emptyIcon}>
            <Ionicons
              name="receipt-outline"
              size={26}
              color={colors.primary}
            />
          </View>

          <Text style={dashboardStyles.emptyTitle}>
            Belum ada transaksi
          </Text>

          <Text style={dashboardStyles.emptySubtitle}>
            Tidak ada transaksi dengan filter status ini.
          </Text>
        </View>
      )}

      {transaksiTampil.map((t) => {
        const barang = daftarBarang.find((b) => b.id === t.barangId);
        const durasi = hitungDurasi(
          t.tanggalPinjam,
          t.tanggalKembali,
        );

        const total = hitungTotalHarga(
          barang?.hargaPerHari ?? 0,
          durasi,
          t.jumlah,
        );

        const denda = hitungDenda(t);
        const status = getStatusAktual(t);
        const sedangDiproses = processingId === t.id;

        return (
          <View key={t.id} style={dashboardStyles.trxCard}>
            <View style={dashboardStyles.trxRow}>
              <Text style={dashboardStyles.trxName} numberOfLines={2}>
                {t.penyewa}
              </Text>

              <View
                style={[
                  dashboardStyles.badge,
                  { backgroundColor: warnaStatus(status) },
                ]}
              >
                <Text style={dashboardStyles.badgeText}>
                  {labelStatus(status)}
                </Text>
              </View>
            </View>

            <View style={dashboardStyles.trxMetaRow}>
              <Ionicons
                name="cube-outline"
                size={15}
                color={colors.textSecondary}
              />

              <Text style={dashboardStyles.trxDetail}>
                {barang?.nama ?? `Barang #${t.barangId}`} x{t.jumlah} ·{" "}
                {durasi} hari
              </Text>
            </View>

            <View style={dashboardStyles.trxMetaRow}>
              <Ionicons
                name="calendar-outline"
                size={15}
                color={colors.textSecondary}
              />

              <Text style={dashboardStyles.trxDetail}>
                {t.tanggalPinjam} → {t.tanggalKembali}
              </Text>
            </View>

            {denda > 0 && (
              <View style={dashboardStyles.dendaBadge}>
                <Ionicons
                  name="alert-circle-outline"
                  size={14}
                  color={colors.danger}
                />

                <Text style={dashboardStyles.dendaText}>
                  Denda: {formatRupiah(denda)}
                </Text>
              </View>
            )}

            <View style={dashboardStyles.trxPriceBar}>
              <Text style={dashboardStyles.trxTotalLabel}>
                Total sewa
              </Text>

              <Text style={dashboardStyles.trxTotal}>
                {formatRupiah(total)}
              </Text>
            </View>

            {status === "menunggu" && (
              <View style={dashboardStyles.trxActions}>
                <Pressable
                  disabled={sedangDiproses || processingId !== null}
                  onPress={() =>
                    handleUbahStatus(t, "dikonfirmasi", barang?.nama)
                  }
                  style={({ pressed }) => [
                    dashboardStyles.confirmButton,
                    (pressed || sedangDiproses) &&
                      dashboardStyles.buttonDisabled,
                  ]}
                >
                  {sedangDiproses ? (
                    <ActivityIndicator
                      size="small"
                      color={colors.white}
                    />
                  ) : (
                    <>
                      <Ionicons
                        name="checkmark-circle-outline"
                        size={16}
                        color={colors.white}
                      />

                      <Text style={dashboardStyles.confirmButtonText}>
                        Konfirmasi & Push
                      </Text>
                    </>
                  )}
                </Pressable>

                <Pressable
                  disabled={sedangDiproses || processingId !== null}
                  onPress={() =>
                    handleUbahStatus(t, "dibatalkan", barang?.nama)
                  }
                  style={({ pressed }) => [
                    dashboardStyles.dangerActionButton,
                    (pressed || sedangDiproses) &&
                      dashboardStyles.buttonDisabled,
                  ]}
                >
                  <Ionicons
                    name="close-circle-outline"
                    size={16}
                    color={colors.danger}
                  />

                  <Text style={dashboardStyles.dangerActionText}>
                    Tolak
                  </Text>
                </Pressable>
              </View>
            )}

            {status === "dikonfirmasi" && (
              <View style={dashboardStyles.trxActions}>
                <Pressable
                  disabled={sedangDiproses || processingId !== null}
                  onPress={() =>
                    handleUbahStatus(t, "dipinjam", barang?.nama)
                  }
                  style={({ pressed }) => [
                    dashboardStyles.confirmButton,
                    (pressed || sedangDiproses) &&
                      dashboardStyles.buttonDisabled,
                  ]}
                >
                  {sedangDiproses ? (
                    <ActivityIndicator
                      size="small"
                      color={colors.white}
                    />
                  ) : (
                    <>
                      <Ionicons
                        name="bag-check-outline"
                        size={16}
                        color={colors.white}
                      />

                      <Text style={dashboardStyles.confirmButtonText}>
                        Mulai Pinjam
                      </Text>
                    </>
                  )}
                </Pressable>

                <Pressable
                  disabled={sedangDiproses || processingId !== null}
                  onPress={() =>
                    handleUbahStatus(t, "dikembalikan", barang?.nama)
                  }
                  style={({ pressed }) => [
                    dashboardStyles.secondaryActionButton,
                    (pressed || sedangDiproses) &&
                      dashboardStyles.buttonDisabled,
                  ]}
                >
                  <Ionicons
                    name="return-down-back-outline"
                    size={16}
                    color={colors.primary}
                  />

                  <Text style={dashboardStyles.secondaryActionText}>
                    Selesai
                  </Text>
                </Pressable>
              </View>
            )}

            {(status === "dipinjam" || status === "terlambat") && (
              <View style={dashboardStyles.trxActions}>
                <Pressable
                  disabled={sedangDiproses || processingId !== null}
                  onPress={() =>
                    handleUbahStatus(t, "dikembalikan", barang?.nama)
                  }
                  style={({ pressed }) => [
                    dashboardStyles.secondaryActionButton,
                    (pressed || sedangDiproses) &&
                      dashboardStyles.buttonDisabled,
                  ]}
                >
                  {sedangDiproses ? (
                    <ActivityIndicator
                      size="small"
                      color={colors.primary}
                    />
                  ) : (
                    <>
                      <Ionicons
                        name="checkmark-done-outline"
                        size={16}
                        color={colors.primary}
                      />

                      <Text style={dashboardStyles.secondaryActionText}>
                        Tandai Dikembalikan & Push
                      </Text>
                    </>
                  )}
                </Pressable>
              </View>
            )}
          </View>
        );
      })}

      <Pressable
        style={({ pressed }) => [
          dashboardStyles.backButton,
          pressed && { opacity: 0.78 },
        ]}
        onPress={handleKembali}
      >
        <Ionicons
          name="arrow-back"
          size={17}
          color={colors.primary}
        />

        <Text style={dashboardStyles.backText}>Kembali</Text>
      </Pressable>

      <View style={styles.bottomSpace} />
    </ScrollView>
  );
}