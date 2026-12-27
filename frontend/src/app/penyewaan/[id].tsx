import { rentalStyles as s } from "@/features/penyewaan/styles/rentalStyles";
import { useRental } from "@/providers/RentalContext";
import { colors } from "@/shared/constants/styles";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const Row = ({ label, value }: { label: string; value: string }) => (
  <View style={s.row}>
    <Text style={s.rowLabel}>{label}</Text>
    <Text style={s.rowValue}>{value}</Text>
  </View>
);

export default function DetailPenyewaanScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { transaksi, barang, isLoading, muatUlang } = useRental();

  const data = transaksi.find((t) => t.id === id);
  const item = barang.find((b) => b.id === data?.barangId);

  if (isLoading) {
    return (
      <SafeAreaView style={s.center} edges={["bottom"]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={s.muted}>Memuat detail penyewaan...</Text>
      </SafeAreaView>
    );
  }

  if (!data) {
    return (
      <SafeAreaView style={s.center} edges={["bottom"]}>
        <View style={s.emptyIcon}>
          <Ionicons name="alert-circle-outline" size={34} color={colors.danger} />
        </View>
        <Text style={s.title}>Penyewaan tidak ditemukan</Text>
        <Text style={s.muted}>Data transaksi tidak tersedia atau belum dimuat.</Text>
        <Pressable
          onPress={() => void muatUlang()}
          style={({ pressed }) => [s.button, pressed && { opacity: 0.85 }]}
        >
          <Ionicons name="refresh" size={18} color={colors.white} />
          <Text style={s.buttonText}>Muat ulang</Text>
        </Pressable>
        <Pressable
          onPress={() => router.replace("/")}
          style={({ pressed }) => [
            s.buttonSecondary,
            pressed && { opacity: 0.78 },
          ]}
        >
          <Ionicons name="home-outline" size={18} color={colors.primary} />
          <Text style={s.buttonSecondaryText}>Ke beranda</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={s.container} edges={["bottom"]}>
      <ScrollView
        style={s.container}
        contentContainerStyle={s.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={s.eyebrow}>DETAIL TRANSAKSI</Text>
        <Text style={s.title}>{item?.nama ?? "Barang"}</Text>

        <View style={s.card}>
          <View style={s.cardHeaderRow}>
            <Ionicons name="receipt-outline" size={18} color={colors.primary} />
            <Text style={s.cardTitle}>Informasi Penyewaan</Text>
          </View>
          <Row label="Penyewa" value={data.penyewa} />
          <Row label="Jumlah" value={`${data.jumlah} unit`} />
          <Row label="Tanggal pinjam" value={data.tanggalPinjam} />
          <Row label="Tanggal kembali" value={data.tanggalKembali} />
          <View style={[s.row, { borderBottomWidth: 0, alignItems: "center" }]}>
            <Text style={s.rowLabel}>Status</Text>
            <View style={s.statusBadge}>
              <Text style={s.statusBadgeText}>{data.status}</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}