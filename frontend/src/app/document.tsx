import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
    deleteSavedDocument,
    getSavedDocuments,
    pickAndSaveDocument,
    type SavedDocument,
} from "@/features/document/services/documentService";
import { cardShadow, colors, maxContentWidth } from "@/shared/constants/styles";

export default function DocumentScreen() {
  const [documents, setDocuments] = useState<SavedDocument[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isPicking, setIsPicking] = useState(false);
  const [deletingUri, setDeletingUri] = useState<string | null>(null);

  // Mengambil daftar dokumen dari penyimpanan internal.
  const loadDocuments = useCallback(() => {
    try {
      const savedDocuments = getSavedDocuments();
      setDocuments(savedDocuments);
    } catch (error) {
      console.error("Gagal mengambil dokumen:", error);
      Alert.alert("Gagal", "Tidak dapat memuat daftar dokumen.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Memuat ulang daftar setiap kali halaman mendapatkan fokus.
  useFocusEffect(
    useCallback(() => {
      setIsLoading(true);
      loadDocuments();
    }, [loadDocuments]),
  );

  // Memilih dokumen dan menyimpannya ke penyimpanan aplikasi.
  const handlePickDocument = async () => {
    try {
      setIsPicking(true);

      const savedDocument = await pickAndSaveDocument();

      // Tidak melakukan apa pun jika pengguna membatalkan picker.
      if (!savedDocument) {
        return;
      }

      loadDocuments();

      Alert.alert(
        "Berhasil",
        `Dokumen "${savedDocument.name}" berhasil disimpan.`,
      );
    } catch (error) {
      console.error("Gagal menyimpan dokumen:", error);

      Alert.alert(
        "Gagal Menyimpan",
        "Terjadi kesalahan saat memilih atau menyimpan dokumen.",
      );
    } finally {
      setIsPicking(false);
    }
  };

  // Menghapus dokumen setelah mendapatkan konfirmasi pengguna.
  const handleDeleteDocument = (document: SavedDocument) => {
    Alert.alert(
      "Hapus Dokumen",
      `Apakah kamu yakin ingin menghapus "${document.name}"?`,
      [
        {
          text: "Batal",
          style: "cancel",
        },
        {
          text: "Hapus",
          style: "destructive",
          onPress: () => {
            try {
              setDeletingUri(document.uri);
              deleteSavedDocument(document.uri);
              loadDocuments();
            } catch (error) {
              console.error("Gagal menghapus dokumen:", error);

              Alert.alert("Gagal", "Dokumen tidak berhasil dihapus.");
            } finally {
              setDeletingUri(null);
            }
          },
        },
      ],
    );
  };

  // Mengubah ukuran file dari byte menjadi format yang mudah dibaca.
  const formatFileSize = (size: number) => {
    if (size < 1024) {
      return `${size} B`;
    }

    if (size < 1024 * 1024) {
      return `${(size / 1024).toFixed(1)} KB`;
    }

    if (size < 1024 * 1024 * 1024) {
      return `${(size / (1024 * 1024)).toFixed(1)} MB`;
    }

    return `${(size / (1024 * 1024 * 1024)).toFixed(1)} GB`;
  };

    // Menentukan ikon berdasarkan tipe dokumen.
  const getDocumentIcon = (mimeType: string | null | undefined) => {
    const type = (mimeType ?? "").toLowerCase();

    if (type.includes("pdf")) {
      return "document-text";
    }

    if (type.includes("image") || type.includes("photo")) {
      return "image";
    }

    if (type.includes("word") || type.includes("document")) {
      return "document";
    }

    if (type.includes("spreadsheet") || type.includes("excel")) {
      return "grid";
    }

    return "attach";
  };

    // Menentukan tipe dokumen berdasarkan MIME atau ekstensi file.
  const getDocumentType = (
    mimeType: string | null | undefined,
    fileName: string
  ) => {
    const type = (mimeType ?? "").toLowerCase();
    const extension = fileName.split(".").pop()?.toLowerCase() ?? "";

    if (type.includes("pdf") || extension === "pdf") {
      return "PDF";
    }

    if (
      type.includes("jpeg") ||
      type.includes("jpg") ||
      extension === "jpg" ||
      extension === "jpeg"
    ) {
      return "Gambar (JPEG)";
    }

    if (type.includes("png") || extension === "png") {
      return "Gambar (PNG)";
    }

    if (type.includes("webp") || extension === "webp") {
      return "Gambar (WEBP)";
    }

    if (type.includes("word") || extension === "doc" || extension === "docx") {
      return "Dokumen Word";
    }

    if (
      type.includes("spreadsheet") ||
      extension === "xls" ||
      extension === "xlsx" ||
      extension === "csv"
    ) {
      return "Spreadsheet";
    }

    if (type.includes("text") || extension === "txt") {
      return "File Teks";
    }

    return type || "Tipe tidak diketahui";
  };

  return (
    <SafeAreaView style={styles.container} edges={["bottom"]}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.eyebrow}>PENYIMPANAN LOKAL</Text>
          <Text style={styles.title}>Dokumen Saya</Text>
          <Text style={styles.subtitle}>
            Pilih dan simpan dokumen dari perangkatmu agar dapat dikelola
            melalui aplikasi TendaKu.
          </Text>
        </View>

        <View style={styles.infoCard}>
          <View style={styles.infoIcon}>
            <Ionicons
              name="shield-checkmark-outline"
              size={25}
              color={colors.primary}
            />
          </View>

          <View style={styles.infoCopy}>
            <Text style={styles.infoTitle}>Tersimpan di perangkat</Text>
            <Text style={styles.infoDescription}>
              Dokumen disimpan di penyimpanan internal aplikasi, bukan di cache
              sementara.
            </Text>
          </View>
        </View>

        <Pressable
          onPress={handlePickDocument}
          disabled={isPicking}
          style={({ pressed }) => [
            styles.pickButton,
            pressed && styles.buttonPressed,
            isPicking && styles.buttonDisabled,
          ]}
        >
          {isPicking ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Ionicons
              name="cloud-upload-outline"
              size={21}
              color={colors.white}
            />
          )}

          <Text style={styles.pickButtonText}>
            {isPicking ? "Menyimpan Dokumen..." : "Pilih Dokumen"}
          </Text>
        </Pressable>

        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Dokumen Tersimpan</Text>
            <Text style={styles.sectionSubtitle}>
              {documents.length} dokumen
            </Text>
          </View>

          <Pressable
            onPress={loadDocuments}
            accessibilityLabel="Muat ulang daftar dokumen"
            style={({ pressed }) => [
              styles.refreshButton,
              pressed && { opacity: 0.72 },
            ]}
          >
            <Ionicons name="refresh-outline" size={20} color={colors.primary} />
          </Pressable>
        </View>

        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.emptyText}>Memuat dokumen...</Text>
          </View>
        ) : documents.length === 0 ? (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIcon}>
              <Ionicons
                name="folder-open-outline"
                size={42}
                color={colors.primary}
              />
            </View>

            <Text style={styles.emptyTitle}>Belum Ada Dokumen</Text>

            <Text style={styles.emptyText}>
              Dokumen yang kamu pilih akan muncul di sini. Tekan tombol Pilih
              Dokumen untuk memulai.
            </Text>
          </View>
        ) : (
          <View style={styles.documentList}>
            {documents.map((document) => (
              <View key={document.uri} style={styles.documentCard}>
                <View style={styles.fileIcon}>
                  <Ionicons
                    name={getDocumentIcon(document.mimeType) as any}
                    size={25}
                    color={colors.primary}
                  />
                </View>

                <View style={styles.documentInfo}>
                  <Text style={styles.documentName} numberOfLines={2}>
                    {document.name}
                  </Text>

                  <Text style={styles.documentMetadata}>
                    {formatFileSize(document.size)}
                    {" • "}
                    {getDocumentType(document.mimeType, document.name)}
                  </Text>
                </View>

                <Pressable
                  onPress={() => handleDeleteDocument(document)}
                  disabled={deletingUri === document.uri}
                  accessibilityLabel={`Hapus ${document.name}`}
                  style={({ pressed }) => [
                    styles.deleteButton,
                    pressed && { opacity: 0.72 },
                  ]}
                >
                  {deletingUri === document.uri ? (
                    <ActivityIndicator color={colors.danger} />
                  ) : (
                    <Ionicons
                      name="trash-outline"
                      size={20}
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

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    width: "100%",
    maxWidth: maxContentWidth,
    alignSelf: "center",
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 20,
  },
  eyebrow: {
    color: colors.success,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.8,
  },
  title: {
    color: colors.text,
    fontSize: 26,
    fontWeight: "900",
    marginTop: 6,
    letterSpacing: -0.4,
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 6,
  },
  infoCard: {
    backgroundColor: colors.primaryLight,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    padding: 15,
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    marginBottom: 18,
  },
  infoIcon: {
    width: 44,
    height: 44,
    borderRadius: 13,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  infoCopy: {
    flex: 1,
  },
  infoTitle: {
    color: colors.primaryDark,
    fontSize: 13,
    fontWeight: "800",
  },
  infoDescription: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 3,
  },
  pickButton: {
    minHeight: 52,
    backgroundColor: colors.primary,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    marginBottom: 26,
  },
  pickButtonText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: "800",
  },
  buttonPressed: {
    opacity: 0.82,
  },
  buttonDisabled: {
    opacity: 0.65,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "800",
  },
  sectionSubtitle: {
    color: colors.textSecondary,
    fontSize: 12,
    marginTop: 3,
  },
  refreshButton: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    ...cardShadow,
  },
  loadingContainer: {
    paddingVertical: 44,
    alignItems: "center",
    gap: 12,
  },
  emptyContainer: {
    backgroundColor: colors.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 24,
    paddingVertical: 36,
    alignItems: "center",
    ...cardShadow,
  },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 24,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "800",
    marginTop: 14,
  },
  emptyText: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 19,
    textAlign: "center",
    marginTop: 6,
  },
  documentList: {
    gap: 11,
  },
  documentCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    ...cardShadow,
  },
  fileIcon: {
    width: 46,
    height: 46,
    borderRadius: 13,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  documentInfo: {
    flex: 1,
  },
  documentName: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "800",
    lineHeight: 19,
  },
  documentMetadata: {
    color: colors.textSecondary,
    fontSize: 11,
    marginTop: 4,
  },
  deleteButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.dangerLight,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
    alignItems: "center",
    justifyContent: "center",
  },
});
