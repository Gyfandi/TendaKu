import { rentalStyles as s } from "@/features/penyewaan/styles/rentalStyles";
import { useRental } from "@/providers/RentalContext";
import { router, useLocalSearchParams } from "expo-router";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";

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
      <View style={s.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (!data) {
    return (
      <View style={s.center}>
        <Text style={s.title}>Penyewaan tidak ditemukan</Text>
        <Pressable onPress={() => void muatUlang()} style={s.button}>
          <Text style={s.buttonText}>Muat ulang</Text>
        </Pressable>
        <Pressable onPress={() => router.replace("/")} style={s.button}>
          <Text style={s.buttonText}>Ke beranda</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content}>
      <View style={s.card}>
        <Text style={s.cardTitle}>{item?.nama ?? "Barang"}</Text>
        <Row label="Penyewa" value={data.penyewa} />
        <Row label="Jumlah" value={`${data.jumlah} unit`} />
        <Row label="Tanggal pinjam" value={data.tanggalPinjam} />
        <Row label="Tanggal kembali" value={data.tanggalKembali} />
        <Row label="Status" value={data.status} />
      </View>
    </ScrollView>
  );
}