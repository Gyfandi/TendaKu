import { useAuth } from "@/features/auth/AuthContext";
import { usePushNotifications } from "@/providers/PushNotificationContext";
import { cardShadow, colors, maxContentWidth } from "@/shared/constants/styles";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function ProfileScreen() {
  const router = useRouter();
  const { user, isAdmin, signOut, isLoading } = useAuth();
  const { registrationStatus, unreadCount } = usePushNotifications();

  const handleLogout = async () => {
    const result = await signOut();

    if (result.success) {
      router.replace("/");
    }
  };

  if (!user) return null;

  const isPushActive = registrationStatus === "registered";

  return (
    <SafeAreaView style={styles.container} edges={["bottom"]}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.profileHeader}>
          <View style={styles.avatarRing}>
            <View style={styles.avatar}>
              <Ionicons
                name={isAdmin ? "shield-checkmark" : "person"}
                size={40}
                color={colors.primary}
              />
            </View>
          </View>

          <View
            style={[
              styles.roleBadge,
              isAdmin ? styles.roleBadgeAdmin : styles.roleBadgeUser,
            ]}
          >
            <Text style={styles.eyebrow}>
              {isAdmin ? "ADMINISTRATOR" : "AKUN TENDAKU"}
            </Text>
          </View>

          <Text style={styles.title}>{user.fullName}</Text>
          <Text style={styles.username}>@{user.username}</Text>
        </View>

        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <View style={styles.infoIconWrap}>
              <Ionicons
                name="person-circle-outline"
                size={21}
                color={colors.primary}
              />
            </View>
            <View style={styles.infoCopy}>
              <Text style={styles.label}>Nama lengkap</Text>
              <Text style={styles.value}>{user.fullName}</Text>
            </View>
          </View>

          <View style={styles.separator} />

          <View style={styles.infoRow}>
            <View style={styles.infoIconWrap}>
              <Ionicons
                name="mail-outline"
                size={20}
                color={colors.primary}
              />
            </View>
            <View style={styles.infoCopy}>
              <Text style={styles.label}>Email</Text>
              <Text style={styles.value}>{user.email}</Text>
            </View>
          </View>

          <View style={styles.separator} />

          <View style={styles.infoRow}>
            <View style={styles.infoIconWrap}>
              <Ionicons
                name="ribbon-outline"
                size={20}
                color={colors.primary}
              />
            </View>
            <View style={styles.infoCopy}>
              <Text style={styles.label}>Role akun</Text>
              <Text style={styles.value}>
                {isAdmin ? "Admin" : "User"}
              </Text>
            </View>
          </View>

          <View style={styles.separator} />

          <View style={styles.infoRow}>
            <View style={styles.infoIconWrap}>
              <Ionicons
                name="notifications-outline"
                size={20}
                color={colors.primary}
              />
            </View>
            <View style={styles.infoCopy}>
              <Text style={styles.label}>Push Notification</Text>
              <View style={styles.pushStatusRow}>
                <View
                  style={[
                    styles.statusDot,
                    {
                      backgroundColor: isPushActive
                        ? colors.success
                        : colors.warningSolid,
                    },
                  ]}
                />
                <Text style={[styles.value, { marginTop: 0, flex: 1 }]}>
                  {isPushActive
                    ? "Aktif (siap menerima update status)"
                    : "Belum aktif — ketuk Notifikasi untuk cek"}
                </Text>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.actionsWrap}>
          <Pressable
            onPress={() => router.push("/notifikasi")}
            style={({ pressed }) => [
              styles.secondaryButton,
              pressed && { opacity: 0.78 },
            ]}
          >
            <Ionicons
              name="notifications-outline"
              size={19}
              color={colors.primary}
            />
            <Text style={styles.secondaryText}>
              {unreadCount > 0
                ? `Notifikasi Penyewaan (${unreadCount} baru)`
                : "Notifikasi & Push Token"}
            </Text>
          </Pressable>

          {isAdmin && (
            <Pressable
              onPress={() => router.push("/dashboard")}
              style={({ pressed }) => [
                styles.secondaryButton,
                pressed && { opacity: 0.78 },
              ]}
            >
              <Ionicons
                name="stats-chart-outline"
                size={19}
                color={colors.primary}
              />
              <Text style={styles.secondaryText}>
                Buka Dashboard Admin
              </Text>
            </Pressable>
          )}

          <Pressable
            onPress={handleLogout}
            disabled={isLoading}
            style={({ pressed }) => [
              styles.logoutButton,
              (pressed || isLoading) && { opacity: 0.8 },
            ]}
          >
            {isLoading ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <>
                <Ionicons
                  name="log-out-outline"
                  size={20}
                  color={colors.white}
                />
                <Text style={styles.logoutText}>Logout</Text>
              </>
            )}
          </Pressable>
        </View>
      </ScrollView>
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
    paddingHorizontal: 20,
    paddingTop: 28,
    paddingBottom: 40,
  },
  profileHeader: {
    alignItems: "center",
    marginBottom: 24,
  },
  avatarRing: {
    width: 100,
    height: 100,
    borderRadius: 34,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.primaryBorder,
  },
  avatar: {
    width: 84,
    height: 84,
    borderRadius: 28,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
    ...cardShadow,
  },
  roleBadge: {
    marginTop: 16,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
  },
  roleBadgeAdmin: {
    backgroundColor: colors.accentLight,
    borderColor: colors.warningBorder,
  },
  roleBadgeUser: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primaryBorder,
  },
  eyebrow: {
    color: colors.primaryDark,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.6,
  },
  title: {
    color: colors.text,
    fontSize: 24,
    fontWeight: "900",
    marginTop: 10,
    textAlign: "center",
    letterSpacing: -0.3,
  },
  username: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: "600",
    marginTop: 3,
  },
  infoCard: {
    width: "100%",
    backgroundColor: colors.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    ...cardShadow,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    paddingVertical: 8,
  },
  infoIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  infoCopy: {
    flex: 1,
  },
  label: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: "600",
  },
  value: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "700",
    marginTop: 2,
    lineHeight: 19,
  },
  pushStatusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginTop: 3,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  separator: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 4,
  },
  actionsWrap: {
    marginTop: 20,
    gap: 11,
  },
  secondaryButton: {
    width: "100%",
    minHeight: 50,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    backgroundColor: colors.white,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    paddingHorizontal: 16,
    ...cardShadow,
  },
  secondaryText: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: "700",
  },
  logoutButton: {
    width: "100%",
    minHeight: 52,
    borderRadius: 14,
    backgroundColor: colors.danger,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    marginTop: 4,
  },
  logoutText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: "800",
  },
});