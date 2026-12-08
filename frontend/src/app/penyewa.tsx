import { useState } from "react";
import { ScrollView, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import RenterCard from "@/features/penyewa/components/RenterCard";
import RenterForm from "@/features/penyewa/components/RenterForm";
import { renterStyles } from "@/features/penyewa/styles/renterStyles";
import { initialRenters } from "@/features/penyewa/data/renters";
import { Renter } from "@/features/penyewa/types/renter";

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
    <SafeAreaView style={renterStyles.container}>
      <ScrollView
        contentContainerStyle={renterStyles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={renterStyles.title}>Penyewa</Text>

        <RenterForm onSave={handleAddRenter} />

        <Text style={renterStyles.sectionTitle}>
          Daftar Penyewa ({renters.length})
        </Text>

        {/* LOOP + CONDITION */}
        {renters.length > 0 ? (
          renters.map((renter) => <RenterCard key={renter.id} renter={renter} />)
        ) : (
          <Text style={renterStyles.emptyText}>Belum ada penyewa</Text>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}