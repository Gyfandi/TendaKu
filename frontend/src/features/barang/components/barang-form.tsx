import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import type { Barang, DataBarangBaru } from "@/features/barang/types/barang";
import { cardShadow, colors, maxContentWidth } from "@/shared/constants/styles";

interface BarangFormProps {
  initialBarang?: Barang;
  loading?: boolean;
  onSubmit: (data: DataBarangBaru) => Promise<void>;
}

export default function BarangForm({
  initialBarang,
  loading = false,
  onSubmit,
}: BarangFormProps) {
  const gambarAwal =
    typeof initialBarang?.image === "object" &&
    initialBarang.image !== null &&
    "uri" in initialBarang.image
      ? initialBarang.image.uri ?? ""
      : "";

  const [nama, setNama] = useState(initialBarang?.nama ?? "");
  const [kategori, setKategori] = useState(initialBarang?.kategori ?? "");
  const [harga, setHarga] = useState(
    initialBarang?.hargaPerHari.toString() ?? "",
  );
  const [stok, setStok] = useState(
    initialBarang?.stok.toString() ?? "",
  );
  const [imageUrl, setImageUrl] = useState(gambarAwal);

  const handleSubmit = async () => {
    const namaBersih = nama.trim();
    const kategoriBersih = kategori.trim();
    const hargaAngka = Number(harga);
    const stokAngka = Number(stok);

    if (!namaBersih || !kategoriBersih) {
      Alert.alert("Validasi", "Nama dan kategori wajib diisi.");
      return;
    }

    if (
      harga.trim() === "" ||
      !Number.isInteger(hargaAngka) ||
      hargaAngka < 0
    ) {
      Alert.alert("Validasi", "Harga harus berupa bilangan bulat nonnegatif.");
      return;
    }

    if (
      stok.trim() === "" ||
      !Number.isInteger(stokAngka) ||
      stokAngka < 0
    ) {
      Alert.alert("Validasi", "Stok harus berupa bilangan bulat nonnegatif.");
      return;
    }

    const urlBersih = imageUrl.trim();

    if (urlBersih && !/^https?:\/\/.+/i.test(urlBersih)) {
      Alert.alert(
        "Validasi",
        "URL gambar harus diawali http:// atau https://.",
      );
      return;
    }

    try {
      await onSubmit({
        nama: namaBersih,
        kategori: kategoriBersih,
        hargaPerHari: hargaAngka,
        stok: stokAngka,
        imageUrl: urlBersih || null,
      });
    } catch {
      // Error ditangani oleh halaman pemanggil.
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={["bottom"]}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <Text style={styles.eyebrow}>MANAJEMEN INVENTARIS</Text>
            <Text style={styles.title}>
              {initialBarang ? "Edit Barang" : "Tambah Barang"}
            </Text>
            <Text style={styles.subtitle}>
              Lengkapi informasi perlengkapan rental TendaKu.
            </Text>
          </View>

          <View style={styles.form}>
            <Text style={[styles.label, styles.firstLabel]}>Nama Barang *</Text>
            <TextInput
              style={styles.input}
              placeholder="Contoh: Tenda Dome 4 Person"
              placeholderTextColor={colors.placeholder}
              value={nama}
              onChangeText={setNama}
              editable={!loading}
            />

            <Text style={styles.label}>Kategori *</Text>
            <TextInput
              style={styles.input}
              placeholder="Contoh: Tenda, Carrier, Camping"
              placeholderTextColor={colors.placeholder}
              value={kategori}
              onChangeText={setKategori}
              editable={!loading}
            />

            <View style={styles.rowFields}>
              <View style={styles.halfField}>
                <Text style={styles.label}>Harga / Hari (Rp) *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="75000"
                  placeholderTextColor={colors.placeholder}
                  value={harga}
                  onChangeText={setHarga}
                  keyboardType="number-pad"
                  editable={!loading}
                />
              </View>

              <View style={styles.halfField}>
                <Text style={styles.label}>Stok Barang *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="5"
                  placeholderTextColor={colors.placeholder}
                  value={stok}
                  onChangeText={setStok}
                  keyboardType="number-pad"
                  editable={!loading}
                />
              </View>
            </View>

            <Text style={styles.label}>URL Gambar (Opsional)</Text>
            <TextInput
              style={styles.input}
              placeholder="https://contoh.com/gambar.jpg"
              placeholderTextColor={colors.placeholder}
              value={imageUrl}
              onChangeText={setImageUrl}
              autoCapitalize="none"
              keyboardType="url"
              editable={!loading}
            />

            <View style={styles.helperBox}>
              <Ionicons
                name="information-circle-outline"
                size={18}
                color={colors.primary}
              />
              <Text style={styles.helper}>
                Kosongkan URL gambar untuk menggunakan gambar lokal jika tersedia.
              </Text>
            </View>

            <Pressable
              style={({ pressed }) => [
                styles.submitButton,
                loading && styles.disabledButton,
                pressed && !loading && { opacity: 0.85 },
              ]}
              onPress={handleSubmit}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <>
                  <Ionicons
                    name={initialBarang ? "save-outline" : "add-circle-outline"}
                    size={19}
                    color={colors.white}
                  />
                  <Text style={styles.submitText}>
                    {initialBarang ? "Simpan Perubahan" : "Tambah Barang"}
                  </Text>
                </>
              )}
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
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
  header: {
    marginBottom: 20,
  },
  eyebrow: {
    color: colors.success,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.8,
    marginBottom: 6,
  },
  title: {
    fontSize: 26,
    fontWeight: "900",
    color: colors.text,
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 6,
    lineHeight: 19,
  },
  form: {
    backgroundColor: colors.white,
    padding: 20,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    ...cardShadow,
  },
  label: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.text,
    marginBottom: 7,
    marginTop: 16,
  },
  firstLabel: {
    marginTop: 0,
  },
  rowFields: {
    flexDirection: "row",
    gap: 12,
  },
  halfField: {
    flex: 1,
  },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: colors.text,
    backgroundColor: colors.surfaceSubtle,
  },
  helperBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    marginTop: 14,
    padding: 12,
    borderRadius: 12,
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
  },
  helper: {
    flex: 1,
    fontSize: 12,
    color: colors.primaryDark,
    lineHeight: 17,
  },
  submitButton: {
    minHeight: 52,
    backgroundColor: colors.primary,
    paddingHorizontal: 18,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 22,
  },
  disabledButton: {
    opacity: 0.6,
  },
  submitText: {
    color: colors.white,
    fontWeight: "800",
    fontSize: 15,
  },
});
