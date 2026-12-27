import { colors } from "@/shared/constants/styles";
import { rentalStyles as s } from "@/features/penyewaan/styles/rentalStyles";
import { useRental } from "@/providers/RentalContext";
import { useAuth } from "@/features/auth/AuthContext";
import { Barang } from "@/features/barang/types/barang";
import { formatRupiah, hitungDurasi, hitungTotalHarga } from "@/features/penyewaan/utils/hitung";
import { parseTanggal, tanggalDefault } from "@/features/penyewaan/utils/tanggal";
import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";

export interface FormPenyewaan {
  penyewa: string;
  tanggalPinjam: string;
  tanggalKembali: string;
  jumlah: number;
}

interface RentalFormProps {
  barang: Barang;
  onSubmit: (data: FormPenyewaan) => void;
}

export default function RentalForm({ barang, onSubmit }: RentalFormProps) {
  const { transaksi } = useRental();
  const { user } = useAuth();
  const [penyewa, setPenyewa] = useState(user?.fullName ?? "");
  const [tanggalPinjam, setTanggalPinjam] = useState(tanggalDefault(0));
  const [tanggalKembali, setTanggalKembali] = useState(tanggalDefault(1));
  const [jumlah, setJumlah] = useState(1);
  const [sudahCoba, setSudahCoba] = useState(false);

  // Layar di dalam Tabs tetap ter-mount, jadi form direset saat barang
  // berganti atau setelah sebuah transaksi tersimpan.
  useEffect(() => {
    setPenyewa(user?.fullName ?? "");
    setTanggalPinjam(tanggalDefault(0));
    setTanggalKembali(tanggalDefault(1));
    setJumlah(1);
    setSudahCoba(false);
  }, [barang.id, transaksi.length, user?.fullName]);

  const tglPinjam = parseTanggal(tanggalPinjam);
  const tglKembali = parseTanggal(tanggalKembali);

  const errors = {
    penyewa: penyewa.trim() ? "" : "Nama penyewa wajib diisi.",
    tanggalPinjam: tglPinjam ? "" : "Gunakan format YYYY-MM-DD.",
    tanggalKembali: !tglKembali
      ? "Gunakan format YYYY-MM-DD."
      : tglPinjam && tglKembali <= tglPinjam
        ? "Tanggal kembali harus setelah tanggal pinjam."
        : "",
  };
  const formValid =
    !errors.penyewa && !errors.tanggalPinjam && !errors.tanggalKembali;

  const durasi = formValid ? hitungDurasi(tanggalPinjam, tanggalKembali) : 0;
  const total = formValid
    ? hitungTotalHarga(barang.hargaPerHari, durasi, jumlah)
    : 0;

  const kurangi = () => setJumlah((j) => Math.max(1, j - 1));
  const tambah = () => setJumlah((j) => Math.min(barang.stok, j + 1));

  const handleLanjut = () => {
    setSudahCoba(true);
    if (!formValid) return;
    onSubmit({
      penyewa: penyewa.trim(),
      tanggalPinjam,
      tanggalKembali,
      jumlah,
    });
  };

  return (
    <View>
      {/* Barang yang disewa */}
      <View style={s.itemCard}>
        <Text style={s.category}>{barang.kategori}</Text>
        <Text style={s.itemName}>{barang.nama}</Text>
        <Text style={s.itemPrice}>
          {formatRupiah(barang.hargaPerHari)} / hari · Stok {barang.stok}
        </Text>
      </View>

      <View style={s.formCard}>
        <Text style={[s.label, s.firstLabel]}>Nama penyewa</Text>
        <TextInput
          value={penyewa}
          onChangeText={setPenyewa}
          placeholder="Contoh: Budi Santoso"
          placeholderTextColor={colors.placeholder}
          style={[s.input, sudahCoba && !!errors.penyewa && s.inputError]}
        />
        {sudahCoba && !!errors.penyewa && (
          <View style={s.errorRow}>
            <Ionicons name="alert-circle-outline" size={14} color={colors.danger} />
            <Text style={s.error}>{errors.penyewa}</Text>
          </View>
        )}

        <Text style={s.label}>Tanggal pinjam</Text>
        <TextInput
          value={tanggalPinjam}
          onChangeText={setTanggalPinjam}
          placeholder="YYYY-MM-DD"
          placeholderTextColor={colors.placeholder}
          keyboardType="numbers-and-punctuation"
          style={[s.input, sudahCoba && !!errors.tanggalPinjam && s.inputError]}
        />
        {sudahCoba && !!errors.tanggalPinjam && (
          <View style={s.errorRow}>
            <Ionicons name="alert-circle-outline" size={14} color={colors.danger} />
            <Text style={s.error}>{errors.tanggalPinjam}</Text>
          </View>
        )}

        <Text style={s.label}>Tanggal kembali</Text>
        <TextInput
          value={tanggalKembali}
          onChangeText={setTanggalKembali}
          placeholder="YYYY-MM-DD"
          placeholderTextColor={colors.placeholder}
          keyboardType="numbers-and-punctuation"
          style={[s.input, sudahCoba && !!errors.tanggalKembali && s.inputError]}
        />
        {sudahCoba && !!errors.tanggalKembali && (
          <View style={s.errorRow}>
            <Ionicons name="alert-circle-outline" size={14} color={colors.danger} />
            <Text style={s.error}>{errors.tanggalKembali}</Text>
          </View>
        )}

        <Text style={s.label}>Jumlah barang</Text>
        <View style={s.stepper}>
          <Pressable
            onPress={kurangi}
            disabled={jumlah <= 1}
            style={({ pressed }) => [
              s.stepButton,
              jumlah <= 1 && s.stepDisabled,
              pressed && jumlah > 1 && { opacity: 0.8 },
            ]}
          >
            <Ionicons name="remove" size={20} color={colors.white} />
          </Pressable>
          <Text style={s.stepValue}>{jumlah}</Text>
          <Pressable
            onPress={tambah}
            disabled={jumlah >= barang.stok}
            style={({ pressed }) => [
              s.stepButton,
              jumlah >= barang.stok && s.stepDisabled,
              pressed && jumlah < barang.stok && { opacity: 0.8 },
            ]}
          >
            <Ionicons name="add" size={20} color={colors.white} />
          </Pressable>
          <Text style={s.muted}>maks. {barang.stok} unit</Text>
        </View>
      </View>

      <View style={s.totalCard}>
        <View style={s.totalRow}>
          <Text style={s.muted}>Durasi sewa</Text>
          <Text style={s.totalValue}>{formValid ? `${durasi} hari` : "-"}</Text>
        </View>
        <View style={s.totalRow}>
          <Text style={s.totalValue}>Perkiraan total</Text>
          <Text style={s.totalPrice}>{formValid ? formatRupiah(total) : "-"}</Text>
        </View>
      </View>

      <Pressable
        onPress={handleLanjut}
        style={({ pressed }) => [s.button, pressed && { opacity: 0.85 }]}
      >
        <Ionicons name="receipt-outline" size={20} color={colors.white} />
        <Text style={s.buttonText}>Lihat Ringkasan</Text>
      </Pressable>
    </View>
  );
}