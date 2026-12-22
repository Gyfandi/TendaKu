export type StatusTransaksi =
  | "menunggu"
  | "dikonfirmasi"
  | "dipinjam"
  | "dikembalikan"
  | "terlambat"
  | "dibatalkan";

export interface Transaksi {
  readonly id: string;
  penyewa: string;
  userId?: string;
  pushToken?: string;
  barangId: number;
  jumlah: number;
  tanggalPinjam: string;
  tanggalKembali: string;
  status: StatusTransaksi;
}
