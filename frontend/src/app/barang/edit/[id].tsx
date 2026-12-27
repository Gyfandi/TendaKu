import BarangForm from "@/features/barang/components/barang-form";
import { useRental } from "@/providers/RentalContext";
import type { DataBarangBaru } from "@/features/barang/types/barang";
import { colors } from "@/shared/constants/styles";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

export default function EditBarangScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { barang, editBarang, isLoading } = useRental();

  const [loading, setLoading] = useState(false);

  const idBarang = Number(id);
  const dataBarang = barang.find((item) => item.id === idBarang);

  const handleSubmit = async (data: DataBarangBaru) => {
    setLoading(true);

    try {
      const result = await editBarang(idBarang, data);

      if (!result.success) {
        throw new Error(result.message || "Barang gagal diperbarui.");
      }

      Alert.alert("Berhasil", "Barang berhasil diperbarui.", [
        {
          text: "OK",
          onPress: () => router.back(),
        },
      ]);
    } catch (error) {
      Alert.alert(
        "Gagal",
        error instanceof Error
          ? error.message
          : "Barang gagal diperbarui.",
      );
    } finally {
      setLoading(false);
    }
  };

  if (isLoading) {
    return (
      <View style={s.center}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={s.loadingText}>Memuat data barang...</Text>
      </View>
    );
  }

  if (!dataBarang) {
    return (
      <View style={s.center}>
        <View style={s.iconWrap}>
          <Ionicons name="alert-circle-outline" size={34} color={colors.danger} />
        </View>
        <Text style={s.notFoundTitle}>Barang tidak ditemukan</Text>
        <Text style={s.notFoundText}>
          Data barang yang ingin diedit tidak tersedia.
        </Text>
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [s.backButton, pressed && { opacity: 0.85 }]}
        >
          <Ionicons name="arrow-back" size={18} color={colors.white} />
          <Text style={s.backButtonText}>Kembali</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <BarangForm
      initialBarang={dataBarang}
      onSubmit={handleSubmit}
      loading={loading}
    />
  );
}

const s = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.background,
    padding: 24,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 13,
    fontWeight: "600",
    color: colors.textSecondary,
  },
  iconWrap: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: colors.dangerLight,
    alignItems: "center",
    justifyContent: "center",
  },
  notFoundTitle: {
    marginTop: 14,
    fontSize: 18,
    fontWeight: "800",
    color: colors.text,
  },
  notFoundText: {
    marginTop: 6,
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: "center",
  },
  backButton: {
    marginTop: 20,
    minHeight: 46,
    paddingHorizontal: 22,
    borderRadius: 12,
    backgroundColor: colors.primary,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  backButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: "700",
  },
});
