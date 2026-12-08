import BarangForm from "@/features/barang/components/barang-form";
import { useRental } from "@/providers/RentalContext";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  ActivityIndicator,
  Alert,
  Text,
  View,
} from "react-native";
import type { DataBarangBaru } from "@/features/barang/types/barang";

export default function EditBarangScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const {
    barang,
    isLoading,
    editBarang,
  } = useRental();

  const idBarang = Number(id);

  const barangDipilih = barang.find(
    (item) => item.id === idBarang,
  );

  const handleSubmit = async (data: DataBarangBaru) => {
    const result = await editBarang(idBarang, data);

    if (!result.success) {
      throw new Error(
        result.message || "Data barang gagal diperbarui.",
      );
    }

    Alert.alert(
      "Berhasil",
      "Data barang berhasil diperbarui.",
      [{ text: "OK", onPress: () => router.back() }],
    );
  };

  if (isLoading) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <ActivityIndicator size="large" color="#155E75" />
        <Text style={{ marginTop: 12 }}>
          Memuat data barang...
        </Text>
      </View>
    );
  }

  if (!Number.isInteger(idBarang) || !barangDipilih) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          padding: 24,
        }}
      >
        <Text style={{ fontSize: 16, fontWeight: "600" }}>
          Barang tidak ditemukan.
        </Text>

        <Text
          onPress={() => router.back()}
          style={{
            color: "#155E75",
            marginTop: 12,
            fontWeight: "600",
          }}
        >
          Kembali
        </Text>
      </View>
    );
  }

  return (
    <BarangForm
      initialBarang={barangDipilih}
      onSubmit={handleSubmit}
    />
  );
}