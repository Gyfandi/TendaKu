import { dashboardStyles } from "@/features/dashboard/styles/dashboardStyles";
import { colors } from "@/shared/constants/styles";
import { Ionicons } from "@expo/vector-icons";
import { Text, View } from "react-native";

interface StatCardProps {
  label: string;
  nilai: number | string;
  icon: keyof typeof Ionicons.glyphMap;
  warna: string;
}

export default function StatCard({ label, nilai, icon, warna }: StatCardProps) {
  return (
    <View style={dashboardStyles.statCard}>
      <View style={dashboardStyles.statHeader}>
        {/* inline style: warnanya dinamis dari props */}
        <View style={[dashboardStyles.statIcon, { backgroundColor: warna }]}>
          <Ionicons name={icon} size={19} color={colors.white} />
        </View>
      </View>
      <Text style={dashboardStyles.statValue} numberOfLines={1}>
        {nilai}
      </Text>
      <Text style={dashboardStyles.statLabel} numberOfLines={2}>
        {label}
      </Text>
    </View>
  );
}
