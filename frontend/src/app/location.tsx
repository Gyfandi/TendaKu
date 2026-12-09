import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  getarGagal,
  getarSentuh,
  getarSukses,
} from "@/features/location/services/hapticsService";
import {
  ambilLokasiSekarang,
  cekIzinLokasi,
} from "@/features/location/services/locationService";
import type { LokasiPengambilan } from "@/features/location/types/lokasi";
import { colors } from "@/shared/constants/styles";

function formatTanggal(iso: string): string {
  const tanggal = new Date(iso);

  if (Number.isNaN(tanggal.getTime())) {
    return "-";
  }

  return tanggal.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function LocationScreen() {
  const [lokasi, setLokasi] = useState<LokasiPengambilan | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [pesanGagal, setPesanGagal] = useState<string | null>(null);

  async function handleAmbilLokasi() {
    await getarSentuh();
    setIsLoading(true);
    setPesanGagal(null);

    const hasil = await ambilLokasiSekarang();
    setIsLoading(false);

    if (!hasil) {
      await getarGagal();

      const status = await cekIzinLokasi();
      setPesanGagal(
        status === "diizinkan"
          ? "Lokasi gagal didapat. Pastikan GPS aktif lalu coba lagi."
          : "Izin lokasi ditolak. Aktifkan izin lokasi di pengaturan perangkat.",
      );
      return;
    }

    setLokasi(hasil);
    await getarSukses();
  }

  function handleBukaPengaturan() {
    Alert.alert(
      "Izin Lokasi",
      "Buka pengaturan untuk mengaktifkan izin lokasi?",
      [
        { text: "Batal", style: "cancel" },
        { text: "Buka Pengaturan", onPress: () => Linking.openSettings() },
      ],
    );
  }

  return (
    <SafeAreaView style={gaya.container} edges={["bottom"]}>
      <ScrollView contentContainerStyle={gaya.content}>
        <View style={gaya.kartu}>
          <View style={gaya.ikonBulat}>
            <Ionicons name="location" size={32} color={colors.primary} />
          </View>
          <Text style={gaya.judul}>Lokasi Pengambilan Barang</Text>
          <Text style={gaya.deskripsi}>
            Catat titik lokasi saat barang diambil sebagai bukti pengambilan.
          </Text>

          <Pressable
            style={[gaya.tombol, isLoading && gaya.tombolNonaktif]}
            onPress={handleAmbilLokasi}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <>
                <Ionicons name="navigate" size={18} color={colors.white} />
                <Text style={gaya.teksTombol}>Ambil Lokasi Sekarang</Text>
              </>
            )}
          </Pressable>
        </View>

        {pesanGagal ? (
          <View style={gaya.kartuGagal}>
            <Text style={gaya.teksGagal}>{pesanGagal}</Text>
            <Pressable onPress={handleBukaPengaturan}>
              <Text style={gaya.linkPengaturan}>Buka pengaturan</Text>
            </Pressable>
          </View>
        ) : null}

        {lokasi ? (
          <View style={gaya.kartu}>
            <Text style={gaya.judulHasil}>Lokasi Tercatat</Text>

            <Text style={gaya.label}>Alamat</Text>
            <Text style={gaya.nilai}>
              {lokasi.alamat ?? "Alamat tidak tersedia"}
            </Text>

            <Text style={gaya.label}>Koordinat</Text>
            <Text style={gaya.nilai}>
              {lokasi.latitude.toFixed(6)}, {lokasi.longitude.toFixed(6)}
            </Text>

            {lokasi.akurasi !== undefined ? (
              <>
                <Text style={gaya.label}>Akurasi</Text>
                <Text style={gaya.nilai}>
                  ± {Math.round(lokasi.akurasi)} meter
                </Text>
              </>
            ) : null}

            <Text style={gaya.label}>Diambil pada</Text>
            <Text style={gaya.nilai}>{formatTanggal(lokasi.diambilPada)}</Text>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const gaya = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, gap: 16 },
  kartu: {
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
  },
  ikonBulat: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    marginBottom: 12,
  },
  judul: {
    fontSize: 20,
    fontWeight: "800",
    color: colors.text,
    textAlign: "center",
  },
  deskripsi: {
    marginTop: 6,
    marginBottom: 16,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textSecondary,
    textAlign: "center",
  },
  tombol: {
    height: 50,
    borderRadius: 14,
    backgroundColor: colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  tombolNonaktif: { opacity: 0.6 },
  teksTombol: { color: colors.white, fontSize: 15, fontWeight: "700" },
  kartuGagal: {
    backgroundColor: colors.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.danger,
    padding: 16,
    gap: 8,
  },
  teksGagal: { color: colors.danger, fontSize: 14, lineHeight: 20 },
  linkPengaturan: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: "700",
  },
  judulHasil: {
    fontSize: 16,
    fontWeight: "800",
    color: colors.success,
    marginBottom: 8,
  },
  label: {
    marginTop: 10,
    fontSize: 12,
    fontWeight: "600",
    color: colors.textSecondary,
  },
  nilai: { marginTop: 2, fontSize: 15, color: colors.text, lineHeight: 21 },
});