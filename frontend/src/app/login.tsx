import { cardShadow, colors } from "@/shared/constants/styles";
import { useAuth } from "@/features/auth/AuthContext";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function LoginScreen() {
  const router = useRouter();
  const { signIn, isLoading } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async () => {
    if (isLoading || !email.trim() || !password) return;

    setError("");

    const result = await signIn(email, password);

    if (result.success) {
      router.replace("/");
    } else {
      setError(result.message || "Login gagal.");
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" />
      <KeyboardAvoidingView
        style={styles.keyboard}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={styles.topBar}>
          <Pressable
            onPress={() => router.replace("/")}
            accessibilityLabel="Kembali ke beranda"
            style={({ pressed }) => [
              styles.backButton,
              pressed && { opacity: 0.72 },
            ]}
          >
            <Ionicons
              name="arrow-back"
              size={20}
              color={colors.white}
            />
          </Pressable>

          <Text style={styles.topTitle}>TendaKu</Text>
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.inner}>
            <View style={styles.logoRing}>
              <View style={styles.logo}>
                <Ionicons
                  name="person-outline"
                  size={30}
                  color={colors.primary}
                />
              </View>
            </View>

            <Text style={styles.eyebrow}>AREA MEMBER TENDAKU</Text>
            <Text style={styles.title}>Selamat datang!</Text>
            <Text style={styles.subtitle}>
              Login untuk menyewa perlengkapan atau mengelola TendaKu.
            </Text>

            <View style={styles.form}>
              <Text style={[styles.label, styles.firstLabel]}>Email</Text>

              <View style={styles.inputWrap}>
                <Ionicons
                  name="mail-outline"
                  size={19}
                  color={colors.textSecondary}
                />

                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="Masukkan email"
                  placeholderTextColor={colors.placeholder}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                  style={styles.input}
                  returnKeyType="next"
                />
              </View>

              <Text style={styles.label}>Password</Text>

              <View style={styles.inputWrap}>
                <Ionicons
                  name="lock-closed-outline"
                  size={19}
                  color={colors.textSecondary}
                />

                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Masukkan password"
                  placeholderTextColor={colors.placeholder}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  style={styles.input}
                  onSubmitEditing={handleLogin}
                  returnKeyType="done"
                />

                <Pressable
                  onPress={() => setShowPassword((value) => !value)}
                  hitSlop={8}
                  accessibilityLabel={
                    showPassword ? "Sembunyikan password" : "Tampilkan password"
                  }
                >
                  <Ionicons
                    name={
                      showPassword
                        ? "eye-off-outline"
                        : "eye-outline"
                    }
                    size={19}
                    color={colors.textSecondary}
                  />
                </Pressable>
              </View>

              {!!error && (
                <View style={styles.errorBox}>
                  <Ionicons
                    name="alert-circle-outline"
                    size={17}
                    color={colors.danger}
                  />
                  <Text style={styles.error}>{error}</Text>
                </View>
              )}

              <Pressable
                onPress={handleLogin}
                disabled={
                  isLoading || !email.trim() || !password
                }
                style={({ pressed }) => [
                  styles.loginButton,
                  (pressed || isLoading) && { opacity: 0.8 },
                  (!email.trim() || !password) && { opacity: 0.5 },
                ]}
              >
                {isLoading ? (
                  <ActivityIndicator color={colors.white} />
                ) : (
                  <>
                    <Text style={styles.loginText}>Login</Text>
                    <Ionicons
                      name="arrow-forward"
                      size={18}
                      color={colors.white}
                    />
                  </>
                )}
              </Pressable>

              <View style={styles.registerRow}>
                <Text style={styles.registerText}>
                  Belum punya akun?
                </Text>

                <Pressable
                  onPress={() => router.push("/register")}
                  hitSlop={6}
                >
                  <Text style={styles.registerLink}>
                    {" "}Daftar sekarang
                  </Text>
                </Pressable>
              </View>
            </View>

            <Text style={styles.note}>
              Admin menggunakan akun administrator khusus.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  keyboard: {
    flex: 1,
  },
  topBar: {
    minHeight: 58,
    backgroundColor: colors.primary,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
    gap: 12,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.14)",
  },
  topTitle: {
    color: colors.white,
    fontSize: 17,
    fontWeight: "800",
  },
  content: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 22,
    paddingVertical: 28,
  },
  inner: {
    width: "100%",
    maxWidth: 460,
    alignSelf: "center",
  },
  logoRing: {
    width: 78,
    height: 78,
    borderRadius: 26,
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    marginBottom: 18,
  },
  logo: {
    width: 60,
    height: 60,
    borderRadius: 20,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  eyebrow: {
    textAlign: "center",
    color: colors.success,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.8,
  },
  title: {
    textAlign: "center",
    color: colors.text,
    fontSize: 27,
    fontWeight: "900",
    marginTop: 7,
    letterSpacing: -0.4,
  },
  subtitle: {
    textAlign: "center",
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 6,
    marginBottom: 24,
  },
  form: {
    backgroundColor: colors.white,
    borderRadius: 18,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
    ...cardShadow,
  },
  label: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 7,
    marginTop: 14,
  },
  firstLabel: {
    marginTop: 0,
  },
  inputWrap: {
    minHeight: 50,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceSubtle,
    paddingHorizontal: 13,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  input: {
    flex: 1,
    color: colors.text,
    fontSize: 14,
    paddingVertical: 10,
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 14,
    padding: 11,
    borderRadius: 12,
    backgroundColor: colors.dangerLight,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
  },
  error: {
    flex: 1,
    color: colors.dangerDark,
    fontSize: 12,
    fontWeight: "600",
    lineHeight: 17,
  },
  loginButton: {
    minHeight: 52,
    borderRadius: 14,
    backgroundColor: colors.primary,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
    marginTop: 20,
  },
  loginText: {
    color: colors.white,
    fontWeight: "800",
    fontSize: 15,
  },
  registerRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    flexWrap: "wrap",
    marginTop: 18,
  },
  registerText: {
    color: colors.textSecondary,
    fontSize: 13,
  },
  registerLink: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: "800",
  },
  note: {
    textAlign: "center",
    color: colors.textSecondary,
    fontSize: 11,
    marginTop: 18,
  },
});