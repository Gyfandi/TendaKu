import { useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { Alert, Pressable, Text, TextInput, View } from "react-native";
import { renterStyles } from "@/features/penyewa/styles/renterStyles";
import { colors } from "@/shared/constants/styles";

interface RenterFormProps {
  onSave: (name: string, phone: string, address: string) => void;
}

export default function RenterForm({ onSave }: RenterFormProps) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");

  // Custom function untuk tombol Simpan
  const handleSave = () => {
    if (name.trim() === "" || phone.trim() === "" || address.trim() === "") {
      Alert.alert("Peringatan", "Semua field wajib diisi!");
      return;
    }
    onSave(name, phone, address);
    setName("");
    setPhone("");
    setAddress("");
  };

  const isFilled = name !== "" && phone !== "" && address !== "";

  return (
    <View style={renterStyles.formBox}>
      <Text style={renterStyles.formTitle}>Tambah Penyewa</Text>

      <Text style={renterStyles.label}>Nama</Text>
      <TextInput
        style={renterStyles.input}
        placeholder="Masukkan nama penyewa"
        placeholderTextColor={colors.placeholder}
        value={name}
        onChangeText={setName}
      />

      <Text style={renterStyles.label}>No. HP</Text>
      <TextInput
        style={renterStyles.input}
        placeholder="08xxxxxxxxxx"
        placeholderTextColor={colors.placeholder}
        keyboardType="phone-pad"
        value={phone}
        onChangeText={setPhone}
      />

      <Text style={renterStyles.label}>Alamat</Text>
      <TextInput
        style={renterStyles.input}
        placeholder="Masukkan alamat lengkap"
        placeholderTextColor={colors.placeholder}
        value={address}
        onChangeText={setAddress}
      />

      {/* INLINE STYLE: warna tombol berubah jika form sudah terisi */}
      <Pressable
        style={({ pressed }) => [
          renterStyles.saveButton,
          { backgroundColor: isFilled ? colors.primary : colors.textSecondary },
          pressed && { opacity: 0.85 },
        ]}
        onPress={handleSave}
      >
        <Ionicons name="person-add-outline" size={18} color={colors.white} />
        <Text style={renterStyles.saveButtonText}>Simpan</Text>
      </Pressable>
    </View>
  );
}