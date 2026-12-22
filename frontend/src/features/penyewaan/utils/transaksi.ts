import { Transaksi } from "@/features/penyewaan/types/transaksi";

export type DataTransaksiBaru = Omit<Transaksi, "id" | "status">;

// Membuat objek transaksi baru dengan status awal menunggu konfirmasi pemilik.
export const buatTransaksi = (data: DataTransaksiBaru): Transaksi => ({
  id: `TRX-${Date.now()}`,
  penyewa: data.penyewa,
  userId: data.userId,
  pushToken: data.pushToken,
  barangId: data.barangId,
  jumlah: data.jumlah,
  tanggalPinjam: data.tanggalPinjam,
  tanggalKembali: data.tanggalKembali,
  status: "menunggu",
});
