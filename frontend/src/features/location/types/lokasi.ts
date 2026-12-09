export interface LokasiPengambilan {
  latitude: number;
  longitude: number;
  akurasi?: number;
  alamat?: string;
  diambilPada: string;
}

export type StatusIzinLokasi = "diizinkan" | "ditolak" | "belum-ditanya";
