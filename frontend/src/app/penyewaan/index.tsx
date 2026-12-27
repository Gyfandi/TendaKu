import RentalForm, { FormPenyewaan } from "@/features/penyewaan/components/RentalForm";
import { rentalStyles as s } from "@/features/penyewaan/styles/rentalStyles";
import { colors } from "@/shared/constants/styles";
import { useRental } from "@/providers/RentalContext";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function PenyewaanScreen() {
  // Nama parameter "id" disepakati dengan Anggota 1 (barang/[id].tsx)
  const { id } = useLocalSearchParams<{ id: string }>();
  const { barang: daftarBarang } = useRental();
  const barang = daftarBarang.find((item) => item.id === Number(id));

  if (!barang) {
    return (
      <SafeAreaView style={s.container} edges={["bottom"]}>
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [s.backButton, pressed && { opacity: 0.72 }]}
        >
          <Ionicons name="arrow-back" size={18} color={colors.primary} />
          <Text style={s.backText}>Kembali</Text>
        </Pressable>
        <View style={s.center}>
          <View style={s.emptyIcon}>
            <Ionicons name="alert-circle-outline" size={34} color={colors.danger} />
          </View>
          <Text style={s.title}>Barang tidak ditemukan</Text>
          <Text style={s.muted}>Pilih barang dari daftar terlebih dahulu.</Text>
        </View>
      </SafeAreaView>
    );
  }

  const handleSubmit = (data: FormPenyewaan) => {
    router.push({
      pathname: "/penyewaan/ringkasan",
      params: {
        id: String(barang.id),
        penyewa: data.penyewa,
        tanggalPinjam: data.tanggalPinjam,
        tanggalKembali: data.tanggalKembali,
        jumlah: String(data.jumlah),
      },
    });
  };

  return (
    <SafeAreaView style={s.container} edges={["bottom"]}>
      <ScrollView
        contentContainerStyle={s.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [
            s.backButtonInline,
            pressed && { opacity: 0.72 },
          ]}
        >
          <Ionicons name="arrow-back" size={18} color={colors.primary} />
          <Text style={s.backText}>Kembali ke detail</Text>
        </Pressable>

        <Text style={s.eyebrow}>TRANSAKSI RENTAL</Text>
        <Text style={s.title}>Form Penyewaan</Text>

        <RentalForm barang={barang} onSubmit={handleSubmit} />
      </ScrollView>
    </SafeAreaView>
  );
}