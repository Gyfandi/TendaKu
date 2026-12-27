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
import { cardShadow, colors, maxContentWidth } from "@/shared/constants/styles";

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
      <ScrollView
        contentContainerStyle={gaya.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={gaya.header}>
          <Text style={gaya.eyebrow}>TITIK PENGAMBILAN</Text>
          <Text style={gaya.pageTitle}>Lokasi Pengambilan</Text>
          <Text style={gaya.pageSubtitle}>
            Catat koordinat GPS dan alamat sebagai bukti pengambilan barang.
          </Text>
        </View>

        <View style={gaya.kartu}>
          <View style={gaya.ikonRing}>
            <View style={gaya.ikonBulat}>
              <Ionicons name="location" size={30} color={colors.primary} />
            </View>
          </View>
          <Text style={gaya.judul}>Lokasi Pengambilan Barang</Text>
          <Text style={gaya.deskripsi}>
            Catat titik lokasi saat barang diambil sebagai bukti pengambilan.
          </Text>

          <Pressable
            style={({ pressed }) => [
              gaya.tombol,
              isLoading && gaya.tombolNonaktif,
              pressed && !isLoading && { opacity: 0.85 },
            ]}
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
            <Ionicons
              name="alert-circle-outline"
              size={22}
              color={colors.danger}
            />
            <View style={gaya.gagalCopy}>
              <Text style={gaya.teksGagal}>{pesanGagal}</Text>
              <Pressable
                onPress={handleBukaPengaturan}
                style={({ pressed }) => [
                  gaya.pengaturanBtn,
                  pressed && { opacity: 0.72 },
                ]}
              >
                <Ionicons
                  name="settings-outline"
                  size={15}
                  color={colors.primary}
                />
                <Text style={gaya.linkPengaturan}>Buka pengaturan</Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        {lokasi ? (
          <View style={gaya.kartu}>
            <View style={gaya.hasilHeader}>
              <Ionicons
                name="checkmark-circle"
                size={20}
                color={colors.success}
              />
              <Text style={gaya.judulHasil}>Lokasi Tercatat</Text>
            </View>

            <View style={gaya.resultRow}>
              <View style={gaya.rowIconWrap}>
                <Ionicons name="map-outline" size={18} color={colors.primary} />
              </View>
              <View style={gaya.rowCopy}>
                <Text style={gaya.label}>Alamat</Text>
                <Text style={gaya.nilai}>
                  {lokasi.alamat ?? "Alamat tidak tersedia"}
                </Text>
              </View>
            </View>

            <View style={gaya.separator} />

            <View style={gaya.resultRow}>
              <View style={gaya.rowIconWrap}>
                <Ionicons
                  name="compass-outline"
                  size={18}
                  color={colors.primary}
                />
              </View>
              <View style={gaya.rowCopy}>
                <Text style={gaya.label}>Koordinat</Text>
                <Text selectable style={gaya.nilai}>
                  {lokasi.latitude.toFixed(6)}, {lokasi.longitude.toFixed(6)}
                </Text>
              </View>
            </View>

            {lokasi.akurasi !== undefined ? (
              <>
                <View style={gaya.separator} />
                <View style={gaya.resultRow}>
                  <View style={gaya.rowIconWrap}>
                    <Ionicons
                      name="locate-outline"
                      size={18}
                      color={colors.primary}
                    />
                  </View>
                  <View style={gaya.rowCopy}>
                    <Text style={gaya.label}>Akurasi</Text>
                    <Text style={gaya.nilai}>
                      ± {Math.round(lokasi.akurasi)} meter
                    </Text>
                  </View>
                </View>
              </>
            ) : null}

            <View style={gaya.separator} />

            <View style={gaya.resultRow}>
              <View style={gaya.rowIconWrap}>
                <Ionicons
                  name="time-outline"
                  size={18}
                  color={colors.primary}
                />
              </View>
              <View style={gaya.rowCopy}>
                <Text style={gaya.label}>Diambil pada</Text>
                <Text style={gaya.nilai}>
                  {formatTanggal(lokasi.diambilPada)}
                </Text>
              </View>
            </View>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const gaya = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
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
  pageTitle: {
    color: colors.text,
    fontSize: 26,
    fontWeight: "900",
    marginTop: 6,
    letterSpacing: -0.4,
  },
  pageSubtitle: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 6,
  },
  kartu: {
    backgroundColor: colors.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
    ...cardShadow,
  },
  ikonRing: {
    width: 78,
    height: 78,
    borderRadius: 26,
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    marginBottom: 14,
  },
  ikonBulat: {
    width: 60,
    height: 60,
    borderRadius: 20,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  judul: {
    fontSize: 19,
    fontWeight: "800",
    color: colors.text,
    textAlign: "center",
  },
  deskripsi: {
    marginTop: 6,
    marginBottom: 18,
    fontSize: 13,
    lineHeight: 20,
    color: colors.textSecondary,
    textAlign: "center",
  },
  tombol: {
    minHeight: 52,
    borderRadius: 14,
    backgroundColor: colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 18,
  },
  tombolNonaktif: { opacity: 0.6 },
  teksTombol: { color: colors.white, fontSize: 15, fontWeight: "800" },
  kartuGagal: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    backgroundColor: colors.dangerLight,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
    padding: 15,
  },
  gagalCopy: {
    flex: 1,
    gap: 8,
  },
  teksGagal: {
    color: colors.dangerDark,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: "600",
  },
  pengaturanBtn: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 5,
    paddingVertical: 4,
  },
  linkPengaturan: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: "800",
  },
  hasilHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  },
  judulHasil: {
    fontSize: 16,
    fontWeight: "800",
    color: colors.success,
  },
  resultRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    paddingVertical: 10,
  },
  rowIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  rowCopy: {
    flex: 1,
  },
  separator: {
    height: 1,
    backgroundColor: colors.border,
  },
  label: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.textSecondary,
  },
  nilai: {
    marginTop: 2,
    fontSize: 14,
    fontWeight: "700",
    color: colors.text,
    lineHeight: 20,
  },
});