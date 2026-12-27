import { Ionicons } from "@expo/vector-icons";
import { Alert, Pressable, Text, View } from "react-native";
import { renterStyles } from "@/features/penyewa/styles/renterStyles";
import { Renter } from "@/features/penyewa/types/renter";
import { colors } from "@/shared/constants/styles";

interface RenterCardProps {
  renter: Renter;
}

// Custom function
const getStatusColor = (status: Renter["status"]) => {
  return status === "Aktif"
    ? { bg: colors.successLight, text: colors.success }
    : { bg: colors.mutedBg, text: colors.textSecondary };
};

export default function RenterCard({ renter }: RenterCardProps) {
  const statusPalette = getStatusColor(renter.status);

  const handleDetail = () => {
    Alert.alert(
      renter.name,
      `No. HP: ${renter.phone}\nAlamat: ${renter.address}\nStatus: ${renter.status}`,
    );
  };

  return (
    <View style={renterStyles.card}>
      <View style={renterStyles.cardHeader}>
        <View style={renterStyles.identityRow}>
          <View style={renterStyles.avatar}>
            <Ionicons name="person-outline" size={20} color={colors.primary} />
          </View>
          <Text style={renterStyles.name} numberOfLines={2}>
            {renter.name}
          </Text>
        </View>

        <View
          style={[
            renterStyles.badge,
            { backgroundColor: statusPalette.bg },
          ]}
        >
          <Text
            style={[renterStyles.badgeText, { color: statusPalette.text }]}
          >
            {renter.status}
          </Text>
        </View>
      </View>

      <View style={renterStyles.infoRow}>
        <Ionicons name="call-outline" size={15} color={colors.textSecondary} />
        <Text style={renterStyles.info}>{renter.phone}</Text>
      </View>

      <View style={renterStyles.infoRow}>
        <Ionicons
          name="location-outline"
          size={15}
          color={colors.textSecondary}
        />
        <Text style={renterStyles.info}>{renter.address}</Text>
      </View>

      <Pressable
        style={({ pressed }) => [
          renterStyles.detailButton,
          pressed && { opacity: 0.78 },
        ]}
        onPress={handleDetail}
      >
        <Ionicons
          name="information-circle-outline"
          size={17}
          color={colors.primary}
        />
        <Text style={renterStyles.detailButtonText}>Lihat Detail</Text>
      </Pressable>
    </View>
  );
}