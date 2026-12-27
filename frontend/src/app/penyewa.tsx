import { useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import RenterCard from "@/features/penyewa/components/RenterCard";
import RenterForm from "@/features/penyewa/components/RenterForm";
import { renterStyles } from "@/features/penyewa/styles/renterStyles";
import { initialRenters } from "@/features/penyewa/data/renters";
import { Renter } from "@/features/penyewa/types/renter";
import { colors } from "@/shared/constants/styles";

export default function PenyewaScreen() {
  const [renters, setRenters] = useState<Renter[]>(initialRenters);

  const handleAddRenter = (name: string, phone: string, address: string) => {
    const newRenter: Renter = {
      id: Date.now(),
      name,
      phone,
      address,
      status: "Aktif",
    };
    setRenters([...renters, newRenter]);
  };

  return (
    <SafeAreaView style={renterStyles.container} edges={["bottom"]}>
      <ScrollView
        contentContainerStyle={renterStyles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={renterStyles.header}>
          <Text style={renterStyles.eyebrow}>DATA PELANGGAN</Text>
          <Text style={renterStyles.title}>Penyewa</Text>
          <Text style={renterStyles.subtitle}>
            Kelola data penyewa perlengkapan outdoor TendaKu.
          </Text>
        </View>

        <RenterForm onSave={handleAddRenter} />

        <View style={renterStyles.sectionHeader}>
          <Text style={renterStyles.sectionTitle}>Daftar Penyewa</Text>
          <View style={renterStyles.countPill}>
            <Text style={renterStyles.countText}>{renters.length} orang</Text>
          </View>
        </View>

        {/* LOOP + CONDITION */}
        {renters.length > 0 ? (
          renters.map((renter) => <RenterCard key={renter.id} renter={renter} />)
        ) : (
          <View style={renterStyles.emptyCard}>
            <View style={renterStyles.emptyIcon}>
              <Ionicons name="people-outline" size={26} color={colors.primary} />
            </View>
            <Text style={renterStyles.emptyTitle}>Belum ada penyewa</Text>
            <Text style={renterStyles.emptyText}>
              Tambahkan data penyewa melalui formulir di atas.
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}