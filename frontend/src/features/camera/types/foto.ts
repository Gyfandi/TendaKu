export type JenisFoto = "barang" | "kondisi";

export interface FotoBarang {
  id: string;
  uri: string;
  barangNama: string;
  jenis: JenisFoto;
  catatan?: string;
  createdAt: string;
}

export interface DataFotoBaru {
  uri: string;
  barangNama: string;
  jenis: JenisFoto;
  catatan?: string;
}
