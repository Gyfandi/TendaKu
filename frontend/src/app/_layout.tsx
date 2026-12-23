import { AuthProvider, useAuth } from "@/features/auth/AuthContext";
import { PushNotificationProvider } from "@/providers/PushNotificationContext";
import { RentalProvider } from "@/providers/RentalContext";
import { colors } from "@/shared/constants/styles";
import { Stack, useRouter, useSegments } from "expo-router";
import { useEffect } from "react";
import { ActivityIndicator, Alert, View } from "react-native";
import * as Notifications from "expo-notifications";

function RootNavigator() {
  const { user, isAdmin, isInitializing } = useAuth();
  const router = useRouter();
  const segments = useSegments() as string[];
  const firstSegment = segments[0];
  useEffect(() => {
  const periksaNotifikasi = async () => {
    try {
      const jadwal =
        await Notifications.getAllScheduledNotificationsAsync();

      console.log("=== JADWAL NOTIFIKASI TENDAKU ===");
      console.log("Jumlah:", jadwal.length);

      jadwal.forEach((item, index) => {
        console.log(`Notifikasi ${index + 1}:`);
        console.log("Judul:", item.content.title);
        console.log("Data:", item.content.data);
        console.log("Trigger:", item.trigger);
      });

      Alert.alert(
        "Jadwal Notifikasi",
        `Ditemukan ${jadwal.length} notifikasi terjadwal. Periksa Metro Console untuk detailnya.`,
      );
    } catch (error) {
      console.warn("Gagal memeriksa jadwal notifikasi:", error);
    }
  };

  periksaNotifikasi();
}, []);

  const isAdminRoute =
    firstSegment === "dashboard" || firstSegment === "penyewa";

  const isAuthRoute = firstSegment === "login" || firstSegment === "register";

  const isRentalRoute = firstSegment === "penyewaan";
  const isProfileRoute = firstSegment === "profile";
  const isDocumentRoute = firstSegment === "document";

  const isBarangAdminRoute =
    firstSegment === "barang" &&
    (segments[1] === "tambah" || segments[1] === "edit");

  useEffect(() => {
    // Jangan redirect selama sesi masih dipulihkan dari SecureStore.
    if (isInitializing) return;

    // Halaman admin: belum login -> login, sudah login tapi bukan admin -> beranda.
    if (isAdminRoute && !isAdmin) {
      router.replace(user ? "/" : "/login");
      return;
    }

    // Halaman tambah/edit barang hanya untuk admin.
    if (isBarangAdminRoute && !isAdmin) {
      router.replace("/");
      return;
    }

    // Penyewaan hanya untuk User yang sudah login. Admin dilarang menyewa.
    if (isRentalRoute && (!user || isAdmin)) {
      router.replace(user ? "/" : "/login");
      return;
    }

    // Sudah login tidak perlu kembali ke layar login/register.
    if (isAuthRoute && user) {
      router.replace("/");
      return;
    }

    // Profil hanya untuk yang sudah login.
    if (isProfileRoute && !user) {
      router.replace("/login");
    }

    // Dokumen hanya dapat diakses oleh pengguna yang sudah login.
    if (isDocumentRoute && !user) {
      router.replace("/login");
    }
  }, [
    isAdmin,
    isAdminRoute,
    isAuthRoute,
    isBarangAdminRoute,
    isInitializing,
    isProfileRoute,
    isRentalRoute,
    isDocumentRoute,
    router,
    user,
  ]);

  // Tahan render rute terlarang agar tidak terjadi flicker sebelum redirect.
  const blockedRoute =
    (isAdminRoute && !isAdmin) ||
    (isBarangAdminRoute && !isAdmin) ||
    (isRentalRoute && (!user || isAdmin)) ||
    (isAuthRoute && !!user) ||
    (isProfileRoute && !user) ||
    (isDocumentRoute && !user);

  if (isInitializing || blockedRoute) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: colors.background,
        }}
      >
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.primary },
        headerTintColor: colors.white,
        headerTitleStyle: { fontWeight: "700" },
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="login" options={{ headerShown: false }} />
      <Stack.Screen name="register" options={{ headerShown: false }} />
      <Stack.Screen name="profile" options={{ title: "Profil Saya" }} />
      <Stack.Screen name="document" options={{ title: "Dokumen Saya" }} />
      {/* Layar baru: lokasi pengambilan barang (Anggota 3) */}
      <Stack.Screen name="location" options={{ title: "Lokasi Pengambilan" }} />
      {/* Layar push notification perubahan status penyewaan (Anggota 2) */}
      <Stack.Screen name="notifikasi" options={{ title: "Notifikasi" }} />
      <Stack.Screen name="dashboard" options={{ title: "Dashboard" }} />
      <Stack.Screen name="penyewa" options={{ title: "Penyewa" }} />

      <Stack.Screen name="barang/[id]" options={{ title: "Detail Barang" }} />

      <Stack.Screen name="barang/tambah" options={{ title: "Tambah Barang" }} />

      <Stack.Screen
        name="barang/edit/[id]"
        options={{ title: "Edit Barang" }}
      />

      <Stack.Screen
        name="penyewaan/index"
        options={{ title: "Form Penyewaan" }}
      />
      <Stack.Screen
        name="penyewaan/[id]"
        options={{ title: "Detail Penyewaan" }}
      />
      <Stack.Screen
        name="penyewaan/ringkasan"
        options={{ title: "Ringkasan Transaksi" }}
      />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <PushNotificationProvider>
        <RentalProvider>
          <RootNavigator />
        </RentalProvider>
      </PushNotificationProvider>
    </AuthProvider>
  );
}