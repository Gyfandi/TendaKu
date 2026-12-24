import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import { parseTanggal } from "@/features/penyewaan/utils/tanggal";
import { Transaksi } from "@/features/penyewaan/types/transaksi";

const CHANNEL_ID = "pengingat-penyewaan";

export type HasilPenjadwalanNotifikasi =
  | { status: "scheduled"; count: number }
  | { status: "permission-denied" }
  | { status: "unsupported" };

let channelLokalSiap = false;

// Menyiapkan saluran notifikasi Android dan meminta izin pengguna.
export async function siapkanNotifikasiLokal(): Promise<boolean> {
  if (Platform.OS === "web") return false;

  if (Platform.OS === "android") {
    try {
      const channel = await Notifications.setNotificationChannelAsync(
        CHANNEL_ID,
        {
          name: "Pengingat Penyewaan",
          description: "Pengingat tanggal pengembalian perlengkapan TendaKu.",
          importance: Notifications.AndroidImportance.HIGH,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: "#208AEF",
        },
      );
      channelLokalSiap = Boolean(channel);
    } catch (error) {
      channelLokalSiap = false;
      console.warn(
        "Channel notifikasi lokal Android dilewati, menggunakan channel default:",
        error,
      );
    }
  }

  const permission = await Notifications.getPermissionsAsync();
  if (permission.granted) return true;

  const requested = await Notifications.requestPermissionsAsync();
  return requested.granted;
}

function buatWaktuNotifikasi(tanggal: string, offsetHari = 0): Date | null {
  const parsed = parseTanggal(tanggal);
  if (!parsed) return null;

  // Waktu lokal perangkat, bukan UTC.
  parsed.setDate(parsed.getDate() + offsetHari);
  parsed.setHours(9, 0, 0, 0);

  return parsed;
}

async function jadwalkanJikaMasihAkanDatang(
  transaksi: Transaksi,
  tanggal: Date | null,
  title: string,
  body: string,
  jenis: string,
): Promise<boolean> {
  if (!tanggal || tanggal.getTime() <= Date.now()) return false;

  await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      sound: true,
      data: {
        source: "tendaku-local",
        type: jenis,
        rentalId: transaksi.id,
        barangId: transaksi.barangId,
      },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: tanggal,
      channelId:
        Platform.OS === "android" && channelLokalSiap ? CHANNEL_ID : undefined,
      delivery: "bestEffort",
    },
  });

  return true;
}

// Menjadwalkan H-1, hari-H, dan H+1 dari tanggal pengembalian.
export async function jadwalkanPengingatPenyewaan(
  transaksi: Transaksi,
): Promise<HasilPenjadwalanNotifikasi> {
  const diizinkan = await siapkanNotifikasiLokal();

  if (Platform.OS === "web") return { status: "unsupported" };
  if (!diizinkan) return { status: "permission-denied" };

  const tanggalKembali = transaksi.tanggalKembali;
  const pengingat = [
    {
      offset: -1,
      title: "Besok batas pengembalian!",
      body: `Jangan lupa mengembalikan perlengkapan TendaKu yang disewa oleh ${transaksi.penyewa}.`,
      type: "rental_due_soon",
    },
    {
      offset: 0,
      title: "Hari ini batas pengembalian!",
      body: `Masa penyewaan TendaKu atas nama ${transaksi.penyewa} berakhir hari ini.`,
      type: "rental_due_today",
    },
    {
      offset: 1,
      title: "Pengembalian belum tercatat",
      body: `Periksa penyewaan TendaKu atas nama ${transaksi.penyewa}. Barang mungkin sudah terlambat dikembalikan.`,
      type: "rental_overdue",
    },
  ];

  let count = 0;

  for (const item of pengingat) {
    const berhasil = await jadwalkanJikaMasihAkanDatang(
      transaksi,
      buatWaktuNotifikasi(tanggalKembali, item.offset),
      item.title,
      item.body,
      item.type,
    );

    if (berhasil) count += 1;
  }

  return { status: "scheduled", count };
}

// Dipanggil ketika transaksi dikembalikan/dibatalkan agar pengingatnya tidak muncul lagi.
// Menggunakan data.rentalId sehingga tidak mengganggu pengingat transaksi lain.
export async function batalkanPengingatPenyewaan(
  rentalId: string,
): Promise<void> {
  const terjadwal = await Notifications.getAllScheduledNotificationsAsync();

  const milikTransaksi = terjadwal.filter(
    (item) => item.content.data?.rentalId === rentalId,
  );

  await Promise.all(
    milikTransaksi.map((item) =>
      Notifications.cancelScheduledNotificationAsync(item.identifier),
    ),
  );
}

// Batalkan pengingat jika push menyatakan penyewaan sudah selesai.
export async function batalkanPengingatDariPush(
  data: Record<string, unknown> | undefined,
): Promise<void> {
  const selesai =
    data?.status === "dikembalikan" || data?.status === "dibatalkan";

  if (!selesai || typeof data?.rentalId !== "string") return;

  try {
    await batalkanPengingatPenyewaan(data.rentalId);
  } catch (error) {
    console.warn("Gagal membatalkan pengingat penyewaan:", error);
  }
}

// Untuk demo: notifikasi terjadwal yang muncul 10 detik kemudian.
export async function jadwalkanTesPengingat(): Promise<boolean> {
  if (!(await siapkanNotifikasiLokal())) return false;

  await Notifications.scheduleNotificationAsync({
    content: {
      title: "Tes pengingat pengembalian",
      body: "Notifikasi lokal ini dijadwalkan 10 detik yang lalu.",
      data: { source: "tendaku-local", type: "rental_test" },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 10,
      channelId:
        Platform.OS === "android" && channelLokalSiap ? CHANNEL_ID : undefined,
    },
  });

  return true;
}
