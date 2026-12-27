
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { useRental } from "@/context/RentalContext";

export default function TambahBarangScreen() {
  const router = useRouter();
  const { tambahBarang } = useRental();

  const [nama, setNama] = useState("");
  const [kategori, setKategori] = useState("");
  const [hargaPerHari, setHargaPerHari] = useState("");
  const [stok, setStok] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const handleSimpan = async () => {
    const harga = Number(hargaPerHari);
    const jumlahStok = Number(stok);

    if (!nama.trim() || !kategori.trim()) {
      Alert.alert("Data belum lengkap", "Nama dan kategori wajib diisi.");
      return;
    }

    if (
      hargaPerHari.trim() === "" ||
      !Number.isFinite(harga) ||
      harga < 0
    ) {
      Alert.alert("Harga tidak valid", "Masukkan harga per hari yang valid.");
      return;
    }

    if (
      stok.trim() === "" ||
      !Number.isInteger(jumlahStok) ||
      jumlahStok < 0
    ) {
      Alert.alert("Stok tidak valid", "Stok harus berupa bilangan bulat minimal 0.");
      return;
    }

    setIsSaving(true);

    try {
      await tambahBarang({
        nama: nama.trim(),
        kategori: kategori.trim(),
        hargaPerHari: harga,
        stok: jumlahStok,
        imageUrl: imageUrl.trim() || null,
      });

      Alert.alert("Berhasil", "Barang berhasil ditambahkan.", [
        {
          text: "OK",
          onPress: () => router.back(),
        },
      ]);
    } catch (error) {
      Alert.alert(
        "Gagal menambahkan barang",
        error instanceof Error ? error.message : "Terjadi kesalahan.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.title}>Tambah Barang</Text>
      <Text style={styles.subtitle}>
        Masukkan informasi barang yang akan disewakan.
      </Text>

      <View style={styles.form}>
        <Text style={styles.label}>Nama Barang</Text>
        <TextInput
          style={styles.input}
          placeholder="Contoh: Tenda Dome 4 Orang"
          value={nama}
          onChangeText={setNama}
        />

        <Text style={styles.label}>Kategori</Text>
        <TextInput
          style={styles.input}
          placeholder="Contoh: Tenda"
          value={kategori}
          onChangeText={setKategori}
        />

        <Text style={styles.label}>Harga per Hari (Rp)</Text>
        <TextInput
          style={styles.input}
          placeholder="Contoh: 50000"
          value={hargaPerHari}
          onChangeText={setHargaPerHari}
          keyboardType="numeric"
        />

        <Text style={styles.label}>Stok</Text>
        <TextInput
          style={styles.input}
          placeholder="Contoh: 10"
          value={stok}
          onChangeText={setStok}
          keyboardType="numeric"
        />

        <Text style={styles.label}>URL Gambar (Opsional)</Text>
        <TextInput
          style={styles.input}
          placeholder="https://contoh.com/gambar.jpg"
          value={imageUrl}
          onChangeText={setImageUrl}
          autoCapitalize="none"
          keyboardType="url"
        />

        <Pressable
          style={[styles.button, isSaving && styles.buttonDisabled]}
          onPress={handleSimpan}
          disabled={isSaving}
        >
          {isSaving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.buttonText}>Simpan Barang</Text>
          )}
        </Pressable>

        <Pressable
          style={styles.cancelButton}
          onPress={() => router.back()}
          disabled={isSaving}
        >
          <Text style={styles.cancelText}>Batal</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  title: {
    fontSize: 25,
    fontWeight: "700",
    color: "#1E293B",
  },
  subtitle: {
    fontSize: 14,
    color: "#64748B",
    marginTop: 6,
    marginBottom: 24,
  },
  form: {
    backgroundColor: "#FFFFFF",
    padding: 18,
    borderRadius: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#334155",
    marginBottom: 8,
    marginTop: 14,
  },
  input: {
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: "#1E293B",
    backgroundColor: "#FFFFFF",
  },
  button: {
    backgroundColor: "#1E3A8A",
    padding: 15,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 28,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
  cancelButton: {
    padding: 14,
    alignItems: "center",
    marginTop: 8,
  },
  cancelText: {
    color: "#64748B",
    fontSize: 14,
    fontWeight: "600",
  },
});
