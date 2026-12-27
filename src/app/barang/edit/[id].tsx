
import { useEffect, useState } from "react";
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
import { useLocalSearchParams, useRouter } from "expo-router";
import { useRental } from "@/context/RentalContext";

export default function EditBarangScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string }>();

  const id = Number(
    Array.isArray(params.id) ? params.id[0] : params.id,
  );

  const {
    barang: daftarBarang,
    isLoading,
    editBarang,
    muatUlang,
  } = useRental();

  const barang = daftarBarang.find((item) => item.id === id);

  const [nama, setNama] = useState("");
  const [kategori, setKategori] = useState("");
  const [hargaPerHari, setHargaPerHari] = useState("");
  const [stok, setStok] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!barang) return;

    setNama(barang.nama);
    setKategori(barang.kategori);
    setHargaPerHari(String(barang.hargaPerHari));
    setStok(String(barang.stok));
    setImageUrl(typeof barang.image === "string" ? barang.image : "");
  }, [barang]);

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
      await editBarang(id, {
        nama: nama.trim(),
        kategori: kategori.trim(),
        hargaPerHari: harga,
        stok: jumlahStok,
        imageUrl: imageUrl.trim() || null,
      });

      Alert.alert("Berhasil", "Data barang berhasil diperbarui.", [
        {
          text: "OK",
          onPress: () => router.back(),
        },
      ]);
    } catch (error) {
      Alert.alert(
        "Gagal mengubah barang",
        error instanceof Error ? error.message : "Terjadi kesalahan.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  if (!Number.isInteger(id) || id <= 0) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>ID barang tidak valid.</Text>
      </View>
    );
  }

  if (isLoading && !barang) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#1E3A8A" />
        <Text style={styles.infoText}>Memuat data barang...</Text>
      </View>
    );
  }

  if (!barang) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>Barang tidak ditemukan.</Text>
        <Pressable style={styles.retryButton} onPress={muatUlang}>
          <Text style={styles.buttonText}>Muat Ulang</Text>
        </Pressable>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>Kembali</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.title}>Edit Barang</Text>
      <Text style={styles.subtitle}>
        Perbarui informasi barang yang dipilih.
      </Text>

      <View style={styles.form}>
        <Text style={styles.label}>Nama Barang</Text>
        <TextInput
          style={styles.input}
          value={nama}
          onChangeText={setNama}
          placeholder="Nama barang"
        />

        <Text style={styles.label}>Kategori</Text>
        <TextInput
          style={styles.input}
          value={kategori}
          onChangeText={setKategori}
          placeholder="Kategori"
        />

        <Text style={styles.label}>Harga per Hari (Rp)</Text>
        <TextInput
          style={styles.input}
          value={hargaPerHari}
          onChangeText={setHargaPerHari}
          keyboardType="numeric"
          placeholder="Harga per hari"
        />

        <Text style={styles.label}>Stok</Text>
        <TextInput
          style={styles.input}
          value={stok}
          onChangeText={setStok}
          keyboardType="numeric"
          placeholder="Stok barang"
        />

        <Text style={styles.label}>URL Gambar (Opsional)</Text>
        <TextInput
          style={styles.input}
          value={imageUrl}
          onChangeText={setImageUrl}
          placeholder="https://contoh.com/gambar.jpg"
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
            <Text style={styles.buttonText}>Simpan Perubahan</Text>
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
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    backgroundColor: "#F8FAFC",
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
  errorText: {
    color: "#DC2626",
    fontSize: 16,
    fontWeight: "600",
    textAlign: "center",
  },
  infoText: {
    color: "#64748B",
    marginTop: 12,
  },
  retryButton: {
    backgroundColor: "#1E3A8A",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
    marginTop: 16,
  },
  backButton: {
    padding: 12,
    marginTop: 8,
  },
  backText: {
    color: "#64748B",
    fontWeight: "600",
  },
});
