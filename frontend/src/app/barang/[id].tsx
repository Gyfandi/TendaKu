
import { useAuth } from "@/features/auth/AuthContext";
import { useRental } from "@/providers/RentalContext";
import { colors } from "@/shared/constants/styles";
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
      <SafeAreaView style={s.center}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={s.loadingText}>Memuat detail barang...</Text>
      </SafeAreaView>
    );
  }

  if (!Number.isInteger(idBarang) || !barangDipilih) {
    return (
      <SafeAreaView style={s.center}>
        <Ionicons
          name="alert-circle-outline"
          size={52}
          color={colors.danger}
        />
        <Text style={s.notFoundTitle}>Barang tidak ditemukan</Text>
        <Text style={s.description}>
          Barang yang kamu cari tidak tersedia.
        </Text>

        <Pressable
          onPress={() => router.back()}
          style={s.primaryButton}
        >
          <Text style={s.primaryButtonText}>Kembali</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const tersedia = barangDipilih.stok > 0;

  return (
    <SafeAreaView style={s.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={s.content}
      >
        <Pressable
          onPress={() => router.back()}
          style={s.backButton}
        >
          <Ionicons
            name="arrow-back"
            size={22}
            color={colors.text}
          />
          <Text style={s.backText}>Kembali</Text>
        </Pressable>

        <Image
          source={
            typeof barangDipilih.image === "string"
              ? { uri: barangDipilih.image }
              : barangDipilih.image
          }
          style={s.image}
          resizeMode="cover"
        />

        <View style={s.infoContainer}>
          <View style={s.categoryRow}>
            <Text style={s.category}>
              {barangDipilih.kategori}
            </Text>

            <View
              style={[
                s.statusBadge,
                {
                  backgroundColor: tersedia
                    ? "#E7F5EC"
                    : "#FDECEC",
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

          <View style={s.detailRow}>
            <Ionicons
              name="cube-outline"
              size={21}
              color={colors.primary}
            />
            <View>
              <Text style={s.detailLabel}>Stok tersedia</Text>
              <Text style={s.detailValue}>
                {barangDipilih.stok} unit
              </Text>
            </View>
          </View>

          <View style={s.detailRow}>
            <Ionicons
              name="pricetag-outline"
              size={21}
              color={colors.primary}
            />
            <View>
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
              style={s.primaryButton}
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
              style={[
                s.primaryButton,
                !tersedia && s.disabledButton,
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
  },
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
    gap: 8,
  },
  backText: {
    fontSize: 15,
    color: colors.text,
    fontWeight: "600",
  },
  image: {
    width: "100%",
    height: 260,
    borderRadius: 18,
    backgroundColor: colors.border,
  },
  infoContainer: {
    marginTop: 20,
  },
  categoryRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  category: {
    fontSize: 13,
    color: colors.primary,
    fontWeight: "700",
    textTransform: "uppercase",
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 6,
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
    fontWeight: "700",
  },
  name: {
    fontSize: 25,
    fontWeight: "800",
    color: colors.text,
    marginTop: 14,
  },
  price: {
    fontSize: 21,
    fontWeight: "800",
    color: colors.primary,
    marginTop: 8,
  },
  perDay: {
    fontSize: 14,
    fontWeight: "400",
    color: colors.textSecondary,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 22,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: colors.text,
    marginBottom: 18,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginBottom: 18,
  },
  detailLabel: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  detailValue: {
    fontSize: 15,
    color: colors.text,
    fontWeight: "700",
    marginTop: 3,
  },
  primaryButton: {
    minHeight: 52,
    backgroundColor: colors.primary,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingHorizontal: 16,
  },
  primaryButtonText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: "700",
  },
  disabledButton: {
    backgroundColor: colors.textSecondary,
    opacity: 0.7,
  },
  notFoundTitle: {
    fontSize: 19,
    fontWeight: "800",
    color: colors.text,
    marginTop: 12,
  },
  description: {
    color: colors.textSecondary,
    marginTop: 6,
    textAlign: "center",
  },
});
