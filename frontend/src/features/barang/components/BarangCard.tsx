import { Ionicons } from "@expo/vector-icons";
import { Image, Pressable, Text, View, StyleSheet } from "react-native";
import { Barang } from "@/features/barang/types/barang";
import { cardShadow, colors } from "@/shared/constants/styles";
import { useAuth } from "@/features/auth/AuthContext";
import { router } from "expo-router";

interface BarangCardProps {
  barang: Barang;
  onEdit?: (barang: Barang) => void;
  onDelete?: (barang: Barang) => void;
  cardWidth?: number | `${number}%`;
  imageHeight?: number;
  compact?: boolean;
}

const formatRupiah = (harga: number): string =>
  `Rp${harga.toLocaleString("id-ID")}`;

export default function BarangCard({
  barang,
  onEdit,
  onDelete,
  cardWidth = "100%",
  imageHeight = 180,
  compact = false,
}: BarangCardProps) {
  const { isAdmin } = useAuth();
  const tersedia = barang.stok > 0;

  return (
    <View style={[cardStyles.card, { width: cardWidth }]}>
      <Pressable
        onPress={() =>
          router.push({
            pathname: "/barang/[id]",
            params: {
              id: String(barang.id),
            },
          })
        }
        accessibilityRole="button"
        accessibilityLabel={`Lihat detail ${barang.nama}`}
        style={({ pressed }) => pressed && { opacity: 0.9 }}
      >
        <View style={cardStyles.imageWrap}>
          <Image
            source={
              typeof barang.image === "string"
                ? { uri: barang.image }
                : barang.image
            }
            style={[cardStyles.image, { height: imageHeight }]}
            resizeMode="cover"
          />
          <View
            style={[
              cardStyles.statusBadge,
              compact && cardStyles.statusBadgeCompact,
              {
                backgroundColor: tersedia
                  ? colors.successLight
                  : colors.dangerLight,
              },
            ]}
          >
            <View
              style={[
                cardStyles.statusDot,
                {
                  backgroundColor: tersedia ? colors.success : colors.danger,
                },
              ]}
            />
            <Text
              style={[
                cardStyles.statusText,
                compact && cardStyles.statusTextCompact,
                { color: tersedia ? colors.success : colors.danger },
              ]}
            >
              {tersedia ? "Tersedia" : "Habis"}
            </Text>
          </View>
        </View>
      </Pressable>
      <View style={[cardStyles.content, compact && cardStyles.contentCompact]}>
        <Text
          style={[cardStyles.category, compact && cardStyles.categoryCompact]}
          numberOfLines={1}
        >
          {barang.kategori}
        </Text>
        <Text
          style={[cardStyles.name, compact && cardStyles.nameCompact]}
          numberOfLines={2}
        >
          {barang.nama}
        </Text>
        <View style={cardStyles.priceRow}>
          <Text
            style={[cardStyles.price, compact && cardStyles.priceCompact]}
            numberOfLines={1}
          >
            {formatRupiah(barang.hargaPerHari)}
          </Text>
          <Text style={[cardStyles.perDay, compact && cardStyles.perDayCompact]}>
            {" "}
            / hari
          </Text>
        </View>
        <View style={[cardStyles.footer, compact && cardStyles.footerCompact]}>
          <View style={cardStyles.stockContainer}>
            <Ionicons
              name="cube-outline"
              size={compact ? 13 : 15}
              color={colors.textSecondary}
            />
            <Text style={[cardStyles.stock, compact && cardStyles.stockCompact]}>
              Stok {barang.stok}
            </Text>
          </View>
          {isAdmin && (
            <View style={cardStyles.actions}>
              <Pressable
                onPress={() => onEdit?.(barang)}
                accessibilityLabel={`Edit ${barang.nama}`}
                hitSlop={4}
                style={({ pressed }) => [
                  cardStyles.actionButton,
                  pressed && { opacity: 0.65 },
                ]}
              >
                <Ionicons
                  name="create-outline"
                  size={16}
                  color={colors.primary}
                />
              </Pressable>
              <Pressable
                onPress={() => onDelete?.(barang)}
                accessibilityLabel={`Hapus ${barang.nama}`}
                hitSlop={4}
                style={({ pressed }) => [
                  cardStyles.actionButton,
                  cardStyles.deleteButton,
                  pressed && { opacity: 0.65 },
                ]}
              >
                <Ionicons
                  name="trash-outline"
                  size={16}
                  color={colors.danger}
                />
              </Pressable>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}

const cardStyles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: 16,
    marginBottom: 14,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.border,
    ...cardShadow,
  },
  imageWrap: {
    position: "relative",
    backgroundColor: colors.surfaceSubtle,
  },
  image: { width: "100%" },
  statusBadge: {
    position: "absolute",
    top: 10,
    left: 10,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.8)",
  },
  statusBadgeCompact: {
    top: 8,
    left: 8,
    paddingHorizontal: 7,
    paddingVertical: 4,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 5,
  },
  statusText: {
    fontSize: 10,
    fontWeight: "800",
  },
  statusTextCompact: {
    fontSize: 9,
  },
  content: { padding: 14 },
  contentCompact: { padding: 11 },
  category: {
    fontSize: 11,
    fontWeight: "800",
    color: colors.primary,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  categoryCompact: { fontSize: 10, letterSpacing: 0.4 },
  name: {
    marginTop: 5,
    fontSize: 16,
    fontWeight: "800",
    color: colors.text,
    lineHeight: 22,
  },
  nameCompact: { fontSize: 14, lineHeight: 19, minHeight: 38 },
  priceRow: {
    flexDirection: "row",
    alignItems: "baseline",
    marginTop: 6,
    flexWrap: "wrap",
  },
  price: { fontSize: 16, fontWeight: "800", color: colors.primary },
  priceCompact: { fontSize: 14 },
  perDay: { fontSize: 12, color: colors.textSecondary },
  perDayCompact: { fontSize: 10 },
  footer: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 6,
  },
  footerCompact: { marginTop: 10, paddingTop: 9 },
  stockContainer: { flexDirection: "row", alignItems: "center", gap: 5, flexShrink: 1 },
  stock: { fontSize: 12, color: colors.textSecondary, fontWeight: "600" },
  stockCompact: { fontSize: 11 },
  actions: { flexDirection: "row", gap: 6 },
  actionButton: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primaryLight,
  },
  deleteButton: {
    backgroundColor: colors.dangerLight,
  },
});
