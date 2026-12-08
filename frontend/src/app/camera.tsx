import { Ionicons } from "@expo/vector-icons";
import {
  CameraView,
  useCameraPermissions,
  type CameraCapturedPicture,
  type CameraType,
} from "expo-camera";
import { useFocusEffect } from "expo-router";
import { useCallback, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { daftarBarang } from "@/features/barang/data/barang";
import {
  hapusFoto,
  listFoto,
  simpanFoto,
} from "@/features/camera/services/cameraService";
import type { FotoBarang, JenisFoto } from "@/features/camera/types/foto";
import { useRental } from "@/providers/RentalContext";
import { colors } from "@/shared/constants/styles";

const TINGGI_KAMERA = 380;

interface MetaFoto {
  barangNama: string;
  jenis: JenisFoto;
  catatan: string;
}

function pesanError(error: unknown, fallback: string): string {
  return error instanceof Error && error.message
    ? error.message
    : fallback;
}

function formatTanggal(iso: string): string {
  const tanggal = new Date(iso);

  if (Number.isNaN(tanggal.getTime())) {
    return "-";
  }

  return tanggal.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function CameraScreen() {
  const { barang: barangServer } = useRental();
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);

  const [facing, setFacing] = useState<CameraType>("back");
  const [isReady, setIsReady] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [captured, setCaptured] =
    useState<CameraCapturedPicture | null>(null);
  const [capturedMeta, setCapturedMeta] = useState<MetaFoto | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const [jenis, setJenis] = useState<JenisFoto>("barang");
  const [barangNama, setBarangNama] = useState("");
  const [manualMode, setManualMode] = useState(false);
  const [barangManual, setBarangManual] = useState("");
  const [catatan, setCatatan] = useState("");

  const [photos, setPhotos] = useState<FotoBarang[]>([]);
  const [isLoadingPhotos, setIsLoadingPhotos] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const daftarNamaBarang = useMemo(() => {
    const sumber = barangServer.length > 0 ? barangServer : daftarBarang;

    return Array.from(new Set(sumber.map((item) => item.nama)));
  }, [barangServer]);

  const namaBarangDipilih = (manualMode
    ? barangManual
    : barangNama
  ).trim();

  const muatFoto = useCallback(async () => {
    try {
      const data = await listFoto();
      setPhotos(data);
    } catch (error) {
      Alert.alert(
        "Gagal Memuat Foto",
        pesanError(error, "Daftar foto tidak dapat dimuat."),
      );
    } finally {
      setIsLoadingPhotos(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void muatFoto();
    }, [muatFoto]),
  );

  const gantiKamera = () => {
    setFacing((sebelumnya) =>
      sebelumnya === "back" ? "front" : "back",
    );
  };

  const ambilFoto = async () => {
    if (!namaBarangDipilih) {
      Alert.alert(
        "Barang Belum Dipilih",
        "Pilih barang atau isi nama barang terlebih dahulu.",
      );
      return;
    }

    if (!cameraRef.current || !isReady || isCapturing) {
      return;
    }

    try {
      setIsCapturing(true);
      const foto = await cameraRef.current.takePictureAsync({
        quality: 0.7,
      });

      if (!foto?.uri) {
        throw new Error("Kamera tidak menghasilkan foto.");
      }

      setCapturedMeta({
        barangNama: namaBarangDipilih,
        jenis,
        catatan: jenis === "kondisi" ? catatan.trim() : "",
      });
      setCaptured(foto);
    } catch (error) {
      Alert.alert(
        "Gagal Memotret",
        pesanError(error, "Foto gagal diambil. Coba lagi."),
      );
    } finally {
      setIsCapturing(false);
    }
  };

  const ambilUlang = () => {
    setCaptured(null);
    setCapturedMeta(null);
    setIsReady(false);
    setCameraError(null);
  };

  const simpan = async () => {
    if (!captured || !capturedMeta) {
      return;
    }

    try {
      setIsSaving(true);
      const foto = await simpanFoto({
        uri: captured.uri,
        barangNama: capturedMeta.barangNama,
        jenis: capturedMeta.jenis,
        catatan: capturedMeta.catatan || undefined,
      });

      setPhotos((sebelumnya) => [foto, ...sebelumnya]);
      setCaptured(null);
      setCapturedMeta(null);
      setIsReady(false);
      setCatatan("");

      Alert.alert(
        "Foto Tersimpan",
        `${
          foto.jenis === "kondisi" ? "Foto kondisi" : "Foto barang"
        } "${foto.barangNama}" berhasil disimpan.`,
      );
    } catch (error) {
      Alert.alert(
        "Gagal Menyimpan",
        pesanError(error, "Foto tidak berhasil disimpan."),
      );
    } finally {
      setIsSaving(false);
    }
  };

  const konfirmasiHapus = (foto: FotoBarang) => {
    Alert.alert(
      "Hapus Foto",
      `Hapus ${
        foto.jenis === "kondisi" ? "foto kondisi" : "foto barang"
      } "${foto.barangNama}"?`,
      [
        { text: "Batal", style: "cancel" },
        {
          text: "Hapus",
          style: "destructive",
          onPress: async () => {
            try {
              setDeletingId(foto.id);
              await hapusFoto(foto.id);
              setPhotos((sebelumnya) =>
                sebelumnya.filter((item) => item.id !== foto.id),
              );
            } catch (error) {
              Alert.alert(
                "Gagal Menghapus",
                pesanError(error, "Foto tidak berhasil dihapus."),
              );
            } finally {
              setDeletingId(null);
            }
          },
        },
      ],
    );
  };

  const bukaPengaturan = () => {
    if (Platform.OS === "web") {
      Alert.alert(
        "Izin Kamera",
        "Aktifkan izin kamera pada pengaturan situs di browser, lalu muat ulang halaman ini.",
      );
      return;
    }

    void Linking.openSettings();
  };

  const izinkanKamera = () => {
    if (permission?.canAskAgain) {
      void requestPermission();
    } else {
      bukaPengaturan();
    }
  };

  if (!permission) {
    return (
      <SafeAreaView style={s.container} edges={["bottom"]}>
        <View style={s.centerState}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={s.centerText}>Memeriksa izin kamera...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!permission.granted) {
    return (
      <SafeAreaView style={s.container} edges={["bottom"]}>
        <ScrollView contentContainerStyle={s.permissionContent}>
          <View style={s.permissionCard}>
            <View style={s.permissionIcon}>
              <Ionicons
                name="camera-outline"
                size={40}
                color={colors.primary}
              />
            </View>
            <Text style={s.permissionTitle}>
              Akses Kamera Dibutuhkan
            </Text>
            <Text style={s.permissionText}>
              {permission.canAskAgain
                ? "TendaKu membutuhkan akses kamera untuk memotret barang dan kondisinya."
                : "Izin kamera telah ditolak. Aktifkan izin kamera melalui pengaturan perangkat, lalu buka kembali halaman ini."}
            </Text>
            <Pressable
              onPress={izinkanKamera}
              style={({ pressed }) => [
                s.primaryButton,
                pressed && s.pressed,
              ]}
            >
              <Ionicons
                name={
                  permission.canAskAgain
                    ? "lock-open-outline"
                    : "settings-outline"
                }
                size={19}
                color={colors.white}
              />
              <Text style={s.primaryButtonText}>
                {permission.canAskAgain
                  ? "Izinkan Kamera"
                  : "Buka Pengaturan"}
              </Text>
            </Pressable>
            <Text style={s.permissionHint}>
              Foto hanya disimpan di perangkat ini.
            </Text>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  const jenisLabel =
    jenis === "kondisi" ? "Kondisi Barang" : "Foto Barang";
  const metaLabel = capturedMeta
    ? capturedMeta.jenis === "kondisi"
      ? "Kondisi Barang"
      : "Foto Barang"
    : jenisLabel;

  return (
    <SafeAreaView style={s.container} edges={["bottom"]}>
      <ScrollView
        contentContainerStyle={s.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={s.header}>
          <Text style={s.eyebrow}>DOKUMENTASI BARANG</Text>
          <Text style={s.title}>Kamera</Text>
          <Text style={s.subtitle}>
            Ambil foto barang dan kondisinya sebagai bukti sebelum
            dan sesudah penyewaan.
          </Text>
        </View>

        <View style={s.formCard}>
          <Text style={s.label}>Pilih Barang</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={s.chipRow}
          >
            {daftarNamaBarang.map((nama) => {
              const active = !manualMode && barangNama === nama;

              return (
                <Pressable
                  key={nama}
                  onPress={() => {
                    setManualMode(false);
                    setBarangNama(nama);
                  }}
                  style={[s.chip, active && s.chipActive]}
                >
                  <Text
                    style={[s.chipText, active && s.chipTextActive]}
                  >
                    {nama}
                  </Text>
                </Pressable>
              );
            })}
            <Pressable
              onPress={() => setManualMode(true)}
              style={[s.chip, manualMode && s.chipActive]}
            >
              <Text
                style={[
                  s.chipText,
                  manualMode && s.chipTextActive,
                ]}
              >
                Barang lain
              </Text>
            </Pressable>
          </ScrollView>

          {manualMode && (
            <TextInput
              style={s.input}
              placeholder="Ketik nama barang"
              placeholderTextColor="#8A968E"
              value={barangManual}
              onChangeText={setBarangManual}
            />
          )}

          <Text style={s.label}>Jenis Foto</Text>
          <View style={s.segmentRow}>
            {(
              [
                {
                  key: "barang",
                  label: "Foto Barang",
                  icon: "cube-outline",
                },
                {
                  key: "kondisi",
                  label: "Kondisi Barang",
                  icon: "alert-circle-outline",
                },
              ] as const
            ).map((item) => {
              const active = jenis === item.key;

              return (
                <Pressable
                  key={item.key}
                  onPress={() => setJenis(item.key)}
                  style={[
                    s.segment,
                    active && s.segmentActive,
                  ]}
                >
                  <Ionicons
                    name={item.icon}
                    size={17}
                    color={active ? colors.white : colors.primary}
                  />
                  <Text
                    style={[
                      s.segmentText,
                      active && s.segmentTextActive,
                    ]}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {jenis === "kondisi" && (
            <>
              <Text style={s.label}>Catatan Kondisi</Text>
              <TextInput
                style={[s.input, s.textArea]}
                placeholder="Contoh: tenda sobek di bagian kanan"
                placeholderTextColor="#8A968E"
                value={catatan}
                onChangeText={setCatatan}
                multiline
              />
            </>
          )}
        </View>

        <View style={s.sectionHeader}>
          <Text style={s.sectionTitle}>
            {captured ? "Pratinjau Foto" : "Kamera"}
          </Text>
          <Text style={s.sectionMeta} numberOfLines={1}>
            {captured
              ? capturedMeta?.barangNama
              : namaBarangDipilih || "Belum pilih barang"}
          </Text>
        </View>

        <View style={s.cameraShell}>
          {captured ? (
            <Image
              source={{ uri: captured.uri }}
              style={s.cameraView}
              resizeMode="cover"
            />
          ) : (
            <>
              {cameraError && (
                <View style={s.cameraErrorBanner}>
                  <Ionicons
                    name="warning-outline"
                    size={16}
                    color={colors.danger}
                  />
                  <Text style={s.cameraErrorText}>
                    {cameraError}
                  </Text>
                </View>
              )}
              <CameraView
                ref={cameraRef}
                style={s.cameraView}
                facing={facing}
                onCameraReady={() => setIsReady(true)}
                onMountError={(event) =>
                  setCameraError(event.message)
                }
              />
              <View style={s.cameraControls}>
                <Pressable
                  onPress={gantiKamera}
                  style={s.flipButton}
                  accessibilityLabel="Balik kamera"
                >
                  <Ionicons
                    name="camera-reverse-outline"
                    size={24}
                    color={colors.white}
                  />
                </Pressable>
                <Pressable
                  onPress={ambilFoto}
                  disabled={!isReady || isCapturing}
                  style={[
                    s.shutter,
                    (!isReady || isCapturing) && s.shutterDisabled,
                  ]}
                  accessibilityLabel="Ambil foto"
                >
                  {isCapturing ? (
                    <ActivityIndicator color={colors.primary} />
                  ) : (
                    <View style={s.shutterInner} />
                  )}
                </Pressable>
                <View style={s.flipSpacer} />
              </View>
            </>
          )}
        </View>

        {captured && capturedMeta && (
          <View style={s.previewPanel}>
            <Text style={s.previewName} numberOfLines={1}>
              {capturedMeta.barangNama}
            </Text>
            <Text style={s.previewMeta}>
              {metaLabel}
              {capturedMeta.jenis === "kondisi" &&
              capturedMeta.catatan
                ? ` • ${capturedMeta.catatan}`
                : ""}
            </Text>
            <View style={s.previewActions}>
              <Pressable
                onPress={ambilUlang}
                style={({ pressed }) => [
                  s.secondaryButton,
                  s.previewButton,
                  pressed && s.pressed,
                ]}
              >
                <Ionicons
                  name="refresh-outline"
                  size={18}
                  color={colors.primary}
                />
                <Text style={s.secondaryButtonText}>
                  Ambil Ulang
                </Text>
              </Pressable>
              <Pressable
                onPress={simpan}
                disabled={isSaving}
                style={({ pressed }) => [
                  s.primaryButton,
                  s.previewButton,
                  pressed && s.pressed,
                  isSaving && s.shutterDisabled,
                ]}
              >
                {isSaving ? (
                  <ActivityIndicator color={colors.white} />
                ) : (
                  <Ionicons
                    name="save-outline"
                    size={18}
                    color={colors.white}
                  />
                )}
                <Text style={s.primaryButtonText}>
                  {isSaving ? "Menyimpan..." : "Simpan"}
                </Text>
              </Pressable>
            </View>
          </View>
        )}

        <View style={s.sectionHeader}>
          <Text style={s.sectionTitle}>Foto Tersimpan</Text>
          <View style={s.countBadge}>
            <Text style={s.countText}>{photos.length} foto</Text>
          </View>
        </View>

        {isLoadingPhotos ? (
          <View style={s.galleryEmpty}>
            <ActivityIndicator color={colors.primary} />
            <Text style={s.emptyText}>Memuat foto...</Text>
          </View>
        ) : photos.length === 0 ? (
          <View style={s.galleryEmpty}>
            <View style={s.emptyIcon}>
              <Ionicons
                name="images-outline"
                size={34}
                color={colors.primary}
              />
            </View>
            <Text style={s.emptyTitle}>Belum Ada Foto</Text>
            <Text style={s.emptyText}>
              Foto barang dan kondisi yang kamu simpan akan muncul
              di sini.
            </Text>
          </View>
        ) : (
          <View style={s.galleryList}>
            {photos.map((foto) => (
              <View key={foto.id} style={s.photoCard}>
                <Image
                  source={{ uri: foto.uri }}
                  style={s.photoThumb}
                  resizeMode="cover"
                />
                <View style={s.photoInfo}>
                  <View style={s.photoTitleRow}>
                    <Text style={s.photoName} numberOfLines={1}>
                      {foto.barangNama}
                    </Text>
                    <View
                      style={[
                        s.badge,
                        foto.jenis === "kondisi"
                          ? s.badgeKondisi
                          : s.badgeBarang,
                      ]}
                    >
                      <Text style={s.badgeText}>
                        {foto.jenis === "kondisi"
                          ? "KONDISI"
                          : "BARANG"}
                      </Text>
                    </View>
                  </View>
                  {foto.catatan ? (
                    <Text style={s.photoNote} numberOfLines={2}>
                      {foto.catatan}
                    </Text>
                  ) : null}
                  <Text style={s.photoDate}>
                    {formatTanggal(foto.createdAt)}
                  </Text>
                </View>
                <Pressable
                  onPress={() => konfirmasiHapus(foto)}
                  disabled={deletingId === foto.id}
                  style={s.deleteButton}
                  accessibilityLabel={`Hapus foto ${foto.barangNama}`}
                >
                  {deletingId === foto.id ? (
                    <ActivityIndicator color={colors.danger} />
                  ) : (
                    <Ionicons
                      name="trash-outline"
                      size={19}
                      color={colors.danger}
                    />
                  )}
                </Pressable>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: {
    padding: 20,
    paddingBottom: 44,
    width: "100%",
    maxWidth: 860,
    alignSelf: "center",
  },
  header: { marginBottom: 20 },
  eyebrow: {
    color: colors.success,
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 2,
  },
  title: {
    color: colors.text,
    fontSize: 27,
    fontWeight: "900",
    marginTop: 7,
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 7,
  },
  centerState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  centerText: { color: colors.textSecondary, fontSize: 13 },
  permissionContent: {
    flexGrow: 1,
    padding: 20,
    justifyContent: "center",
  },
  permissionCard: {
    backgroundColor: colors.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 24,
    alignItems: "center",
    width: "100%",
    maxWidth: 480,
    alignSelf: "center",
  },
  permissionIcon: {
    width: 84,
    height: 84,
    borderRadius: 26,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  permissionTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "900",
    marginTop: 18,
    textAlign: "center",
  },
  permissionText: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 20,
    textAlign: "center",
    marginTop: 9,
  },
  permissionHint: {
    color: colors.textSecondary,
    fontSize: 11,
    marginTop: 14,
    textAlign: "center",
  },
  formCard: {
    backgroundColor: colors.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
  },
  label: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "800",
    marginTop: 12,
    marginBottom: 8,
  },
  chipRow: { gap: 8, paddingRight: 4, paddingTop: 2 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 18,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: "700",
  },
  chipTextActive: { color: colors.white },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 13,
    color: colors.text,
    backgroundColor: colors.white,
    marginTop: 10,
  },
  textArea: { minHeight: 76, textAlignVertical: "top" },
  segmentRow: { flexDirection: "row", gap: 10 },
  segment: {
    flex: 1,
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
  },
  segmentActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  segmentText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: "800",
  },
  segmentTextActive: { color: colors.white },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 22,
    marginBottom: 12,
    gap: 12,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: "900",
  },
  sectionMeta: {
    color: colors.textSecondary,
    fontSize: 11,
    maxWidth: "55%",
    textAlign: "right",
  },
  cameraShell: {
    height: TINGGI_KAMERA,
    borderRadius: 20,
    overflow: "hidden",
    backgroundColor: "#0B2F1D",
  },
  cameraView: { flex: 1, width: "100%" },
  cameraControls: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 24,
  },
  flipButton: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: "rgba(0,0,0,0.38)",
    alignItems: "center",
    justifyContent: "center",
  },
  flipSpacer: { width: 46, height: 46 },
  shutter: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 4,
    borderColor: colors.white,
    backgroundColor: "rgba(255,255,255,0.18)",
    alignItems: "center",
    justifyContent: "center",
  },
  shutterDisabled: { opacity: 0.55 },
  shutterInner: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.white,
  },
  cameraErrorBanner: {
    position: "absolute",
    top: 12,
    left: 12,
    right: 12,
    zIndex: 5,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 10,
    borderRadius: 12,
    backgroundColor: "#FCEEEE",
  },
  cameraErrorText: {
    flex: 1,
    color: colors.danger,
    fontSize: 11,
    lineHeight: 16,
    fontWeight: "700",
  },
  previewPanel: {
    marginTop: 12,
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  previewName: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "900",
  },
  previewMeta: {
    color: colors.textSecondary,
    fontSize: 12,
    marginTop: 4,
  },
  previewActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 13,
  },
  primaryButton: {
    minHeight: 50,
    borderRadius: 14,
    backgroundColor: colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 18,
    marginTop: 16,
  },
  primaryButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: "800",
  },
  secondaryButton: {
    minHeight: 50,
    borderRadius: 14,
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 18,
  },
  secondaryButtonText: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: "800",
  },
  previewButton: {
    flex: 1,
    marginTop: 0,
    paddingHorizontal: 10,
  },
  pressed: { opacity: 0.82 },
  galleryEmpty: {
    backgroundColor: colors.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 34,
    paddingHorizontal: 24,
    alignItems: "center",
    gap: 8,
  },
  emptyIcon: {
    width: 70,
    height: 70,
    borderRadius: 23,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "900",
    marginTop: 6,
  },
  emptyText: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
    textAlign: "center",
  },
  galleryList: { gap: 11 },
  photoCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.white,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 11,
  },
  photoThumb: {
    width: 72,
    height: 72,
    borderRadius: 12,
    backgroundColor: colors.primaryLight,
  },
  photoInfo: { flex: 1, minWidth: 0 },
  photoTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  photoName: {
    flexShrink: 1,
    color: colors.text,
    fontSize: 13,
    fontWeight: "800",
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeBarang: { backgroundColor: colors.primaryLight },
  badgeKondisi: { backgroundColor: "#FDF0DC" },
  badgeText: {
    color: colors.primaryDark,
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 0.5,
  },
  photoNote: {
    color: colors.textSecondary,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 4,
  },
  photoDate: {
    color: colors.textSecondary,
    fontSize: 10,
    marginTop: 5,
  },
  deleteButton: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: "#FCEEEE",
    alignItems: "center",
    justifyContent: "center",
  },
  countBadge: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: colors.primaryLight,
  },
  countText: {
    color: colors.primary,
    fontWeight: "800",
    fontSize: 11,
  },
});
