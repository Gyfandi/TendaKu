import {
  aktifkanPengingatHarian,
  JAM_PENGINGAT,
  MENIT_PENGINGAT,
  muatStatusPengingatHarian,
  nonaktifkanPengingatHarian,
} from "@/features/penyewaan/services/pengingatHarianService";
import { colors } from "@/shared/constants/styles";
import { useEffect, useState } from "react";
import { Alert, Platform, StyleSheet, Switch, Text, View } from "react-native";

const jam = `${String(JAM_PENGINGAT).padStart(2, "0")}.${String(MENIT_PENGINGAT).padStart(2, "0")}`;

export default function PengingatScreen() {
  const [aktif, setAktif] = useState(false);
  const [sibuk, setSibuk] = useState(true);

  useEffect(() => {
    muatStatusPengingatHarian()
      .then(setAktif)
      .catch((error) => console.warn("Gagal memuat status pengingat:", error))
      .finally(() => setSibuk(false));
  }, []);

  const ubah = async (nilai: boolean) => {
    setSibuk(true);
    try {
      if (!nilai) {
        await nonaktifkanPengingatHarian();
        setAktif(false);
      } else if (await aktifkanPengingatHarian()) {
        setAktif(true);
      } else {
        Alert.alert("Izin Ditolak", "Aktifkan izin notifikasi di pengaturan.");
      }
    } catch (error) {
      console.warn("Gagal mengubah pengingat harian:", error);
      Alert.alert("Gagal", "Pengingat harian tidak dapat diubah.");
    } finally {
      setSibuk(false);
    }
  };

  return (
    <View style={s.layar}>
      <View style={s.kartu}>
        <View style={s.teks}>
          <Text style={s.judul}>Pengingat Harian</Text>
          <Text>
            {aktif ? `Aktif, setiap pukul ${jam}` : "Nonaktif"}
          </Text>
        </View>
        <Switch
          value={aktif}
          onValueChange={(nilai) => void ubah(nilai)}
          disabled={sibuk || Platform.OS === "web"}
          trackColor={{ true: colors.primary }}
        />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  layar: { flex: 1, padding: 20, backgroundColor: colors.background },
  kartu: {
    flexDirection: "row",
    alignItems: "center",
    padding: 20,
    borderRadius: 16,
    backgroundColor: colors.white,
  },
  teks: { flex: 1, gap: 4 },
  judul: { fontSize: 18, fontWeight: "700" },
});
