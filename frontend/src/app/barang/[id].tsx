import { useAuth } from "@/features/auth/AuthContext";
import { useRental } from "@/providers/RentalContext";
import { cardShadow, colors, maxContentWidth } from "@/shared/constants/styles";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const formatRupiah = (harga: number) =>
  `Rp${harga.toLocaleString("id-ID")}`;

export default function DetailBarangScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const { barang, isLoading } = useRental();
  const { user, isAdmin, isInitializing } = useAuth();

  const idBarang = Number(id);

  const barangDipilih = barang.find(
    (item) => item.id === idBarang,
  );

  const handleSewa = () => {
    // Admin tidak diperbolehkan melakukan penyewaan.
    if (isAdmin) return;

    // Pengguna wajib login sebelum menyewa.
    if (!user) {
      router.push("/login");
      return;
    }

    // Barang harus memiliki stok.
    if (!barangDipilih || barangDipilih.stok <= 0) return;

    router.push({
      pathname: "/penyewaan",
      params: {
        id: String(barangDipilih.id),
      },
    });
  };

  const handleEdit = () => {
    if (!isAdmin || !barangDipilih) return;

    router.push({
      pathname: "/barang/edit/[id]",
      params: {
        id: String(barangDipilih.id),
      },
    });
  };

  if (isLoading || isInitializing) {
    return (
      <SafeAreaView style={s.center} edges={["bottom"]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={s.loadingText}>Memuat detail barang...</Text>
      </SafeAreaView>
    );
  }

  if (!Number.isInteger(idBarang) || !barangDipilih) {
    return (
      <SafeAreaView style={s.center} edges={["bottom"]}>
        <View style={s.notFoundIcon}>
          <Ionicons
            name="alert-circle-outline"
            size={36}
            color={colors.danger}
          />
        </View>
        <Text style={s.notFoundTitle}>Barang tidak ditemukan</Text>
        <Text style={s.description}>
          Barang yang kamu cari tidak tersedia.
        </Text>

        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [
            s.primaryButton,
            s.notFoundButton,
            pressed && { opacity: 0.85 },
          ]}
        >
          <Ionicons name="arrow-back" size={18} color={colors.white} />
          <Text style={s.primaryButtonText}>Kembali</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const tersedia = barangDipilih.stok > 0;

  return (
    <SafeAreaView style={s.container} edges={["bottom"]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={s.content}
      >
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [s.backButton, pressed && { opacity: 0.72 }]}
        >
          <Ionicons
            name="arrow-back"
            size={18}
            color={colors.primary}
          />
          <Text style={s.backText}>Kembali</Text>
        </Pressable>

        <View style={s.imageCard}>
          <Image
            source={
              typeof barangDipilih.image === "string"
                ? { uri: barangDipilih.image }
                : barangDipilih.image
            }
            style={s.image}
            resizeMode="cover"
          />
        </View>

        <View style={s.infoCard}>
          <View style={s.categoryRow}>
            <View style={s.categoryChip}>
              <Text style={s.category}>{barangDipilih.kategori}</Text>
            </View>

            <View
              style={[
                s.statusBadge,
                {
                  backgroundColor: tersedia
                    ? colors.successLight
                    : colors.dangerLight,
                },
              ]}
            >
              <View
                style={[
                  s.statusDot,
                  {
                    backgroundColor: tersedia
                      ? colors.success
                      : colors.danger,
                  },
                ]}
              />
              <Text
                style={[
                  s.statusText,
                  {
                    color: tersedia
                      ? colors.success
                      : colors.danger,
                  },
                ]}
              >
                {tersedia ? "Tersedia" : "Stok Habis"}
              </Text>
            </View>
          </View>

          <Text style={s.name}>{barangDipilih.nama}</Text>

          <Text style={s.price}>
            {formatRupiah(barangDipilih.hargaPerHari)}
            <Text style={s.perDay}> / hari</Text>
          </Text>

          <View style={s.divider} />

          <Text style={s.sectionTitle}>Informasi Barang</Text>

          <View style={s.specGrid}>
            <View style={s.specItem}>
              <View style={s.specIcon}>
                <Ionicons
                  name="cube-outline"
                  size={20}
                  color={colors.primary}
                />
              </View>
              <Text style={s.detailLabel}>Stok tersedia</Text>
              <Text style={s.detailValue}>
                {barangDipilih.stok} unit
              </Text>
            </View>

            <View style={s.specItem}>
              <View style={s.specIcon}>
                <Ionicons
                  name="pricetag-outline"
                  size={20}
                  color={colors.primary}
                />
              </View>
              <Text style={s.detailLabel}>Harga sewa</Text>
              <Text style={s.detailValue}>
                {formatRupiah(barangDipilih.hargaPerHari)} / hari
              </Text>
            </View>
          </View>

          <View style={s.divider} />

          {isAdmin ? (
            <Pressable
              onPress={handleEdit}
              style={({ pressed }) => [
                s.primaryButton,
                pressed && { opacity: 0.85 },
              ]}
            >
              <Ionicons
                name="create-outline"
                size={20}
                color={colors.white}
              />
              <Text style={s.primaryButtonText}>
                Edit Barang
              </Text>
            </Pressable>
          ) : (
            <Pressable
              onPress={handleSewa}
              disabled={!tersedia}
              style={({ pressed }) => [
                s.primaryButton,
                !tersedia && s.disabledButton,
                pressed && tersedia && { opacity: 0.85 },
              ]}
            >
              <Ionicons
                name="cart-outline"
                size={20}
                color={colors.white}
              />
              <Text style={s.primaryButtonText}>
                {!tersedia
                  ? "Stok Habis"
                  : !user
                    ? "Login untuk Menyewa"
                    : "Sewa Sekarang"}
              </Text>
            </Pressable>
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
  },
  center: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  loadingText: {
    marginTop: 12,
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: "600",
  },
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 14,
    gap: 6,
  },
  backText: {
    fontSize: 13,
    color: colors.primary,
    fontWeight: "700",
  },
  imageCard: {
    borderRadius: 18,
    overflow: "hidden",
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    ...cardShadow,
  },
  image: {
    width: "100%",
    height: 270,
  },
  infoCard: {
    marginTop: 16,
    backgroundColor: colors.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
    ...cardShadow,
  },
  categoryRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  categoryChip: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  category: {
    fontSize: 11,
    color: colors.primary,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    gap: 6,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 11,
    fontWeight: "800",
  },
  name: {
    fontSize: 24,
    fontWeight: "900",
    color: colors.text,
    marginTop: 14,
    lineHeight: 30,
  },
  price: {
    fontSize: 22,
    fontWeight: "900",
    color: colors.primary,
    marginTop: 8,
  },
  perDay: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.textSecondary,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 18,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: colors.text,
    marginBottom: 14,
  },
  specGrid: {
    flexDirection: "row",
    gap: 12,
  },
  specItem: {
    flex: 1,
    backgroundColor: colors.surfaceSubtle,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  specIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  detailLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: "600",
  },
  detailValue: {
    fontSize: 14,
    color: colors.text,
    fontWeight: "800",
    marginTop: 4,
  },
  primaryButton: {
    minHeight: 52,
    backgroundColor: colors.primary,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingHorizontal: 18,
  },
  primaryButtonText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: "800",
  },
  disabledButton: {
    backgroundColor: colors.textSecondary,
    opacity: 0.65,
  },
  notFoundIcon: {
    width: 68,
    height: 68,
    borderRadius: 22,
    backgroundColor: colors.dangerLight,
    alignItems: "center",
    justifyContent: "center",
  },
  notFoundTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: colors.text,
    marginTop: 14,
  },
  description: {
    color: colors.textSecondary,
    fontSize: 13,
    marginTop: 6,
    textAlign: "center",
  },
  notFoundButton: {
    marginTop: 20,
    minWidth: 160,
  },
});
