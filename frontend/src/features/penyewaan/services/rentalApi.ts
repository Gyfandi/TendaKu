import AsyncStorage from "@react-native-async-storage/async-storage";

import { daftarBarang } from "@/features/barang/data/barang";
import { Barang, DataBarangBaru } from "@/features/barang/types/barang";
import { daftarTransaksi } from "@/features/penyewaan/data/transaksi";
import { StatusTransaksi, Transaksi } from "@/features/penyewaan/types/transaksi";
import {
  buatTransaksi,
  DataTransaksiBaru,
} from "@/features/penyewaan/utils/transaksi";
import { supabase } from "@/lib/supabase";
import { delay } from "@/shared/utils/async";

const STORAGE_TRANSAKSI_KEY = "@tendaku/transaksi_v1";

interface BarangSupabase {
  id: number;
  nama: string;
  kategori: string;
  harga_per_hari: number;
  stok: number;
  image_url: string | null;
}

interface TransaksiSupabase {
  id: string;
  user_id: string | null;
  penyewa: string;
  barang_id: number;
  jumlah: number;
  tanggal_pinjam: string;
  tanggal_kembali: string;
  status: StatusTransaksi;
  push_token: string | null;
}

// Mengubah format kolom Supabase menjadi format Barang aplikasi.
function ubahKeBarang(row: BarangSupabase): Barang {
  const barangLokal = daftarBarang.find((item) => item.id === row.id);

  return {
    id: row.id,
    nama: row.nama,
    kategori: row.kategori,
    hargaPerHari: row.harga_per_hari,
    stok: row.stok,
    image: row.image_url || barangLokal?.image || "",
  };
}

function ubahKeTransaksi(row: TransaksiSupabase): Transaksi {
  return {
    id: row.id,
    userId: row.user_id ?? undefined,
    penyewa: row.penyewa,
    barangId: row.barang_id,
    jumlah: row.jumlah,
    tanggalPinjam: row.tanggal_pinjam,
    tanggalKembali: row.tanggal_kembali,
    status: row.status,
    pushToken: row.push_token ?? undefined,
  };
}

// Mengambil seluruh data barang dari Supabase.
export async function getDaftarBarang(): Promise<Barang[]> {
  const { data, error } = await supabase
    .from("barang")
    .select("*")
    .order("id", { ascending: true });

  if (error) {
    throw new Error(`Gagal mengambil data barang: ${error.message}`);
  }

  return (data as BarangSupabase[]).map(ubahKeBarang);
}

// Menambahkan barang baru ke Supabase.
export async function tambahBarang(data: DataBarangBaru): Promise<Barang> {
  const { data: hasil, error } = await supabase
    .from("barang")
    .insert({
      nama: data.nama,
      kategori: data.kategori,
      harga_per_hari: data.hargaPerHari,
      stok: data.stok,
      image_url: data.imageUrl,
    })
    .select("*")
    .single();

  if (error) {
    throw new Error(`Gagal menambahkan barang: ${error.message}`);
  }

  return ubahKeBarang(hasil as BarangSupabase);
}

// Mengubah data barang berdasarkan ID.
export async function editBarang(
  id: number,
  data: DataBarangBaru,
): Promise<Barang> {
  const { data: hasil, error } = await supabase
    .from("barang")
    .update({
      nama: data.nama,
      kategori: data.kategori,
      harga_per_hari: data.hargaPerHari,
      stok: data.stok,
      image_url: data.imageUrl,
    })
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    throw new Error(`Gagal mengubah barang: ${error.message}`);
  }

  return ubahKeBarang(hasil as BarangSupabase);
}

// Menghapus barang berdasarkan ID.
export async function hapusBarang(id: number): Promise<void> {
  const { error } = await supabase
    .from("barang")
    .delete()
    .eq("id", id)
    .select("id")
    .single();

  if (error) {
    throw new Error(`Gagal menghapus barang: ${error.message}`);
  }
}

async function muatTransaksiLokal(): Promise<Transaksi[] | null> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_TRANSAKSI_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as Transaksi[]) : null;
  } catch {
    return null;
  }
}

export async function simpanDaftarTransaksiLokal(
  list: Transaksi[],
): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_TRANSAKSI_KEY, JSON.stringify(list));
  } catch (error) {
    console.warn("Gagal menyimpan transaksi lokal:", error);
  }
}

function gabungkanTransaksi(
  prioritas: Transaksi[],
  cadangan: Transaksi[],
): Transaksi[] {
  const map = new Map<string, Transaksi>();
  // Masukkan daftar prioritas lebih dulu agar transaksi terbaru tetap berada di urutan teratas.
  for (const item of prioritas) {
    map.set(item.id, { ...item });
  }
  for (const item of cadangan) {
    if (!map.has(item.id)) {
      map.set(item.id, { ...item });
    }
  }
  return Array.from(map.values());
}

// Memuat daftar transaksi dari Supabase (jika tersedia) dengan fallback AsyncStorage & data seed.
export async function getDaftarTransaksi(): Promise<Transaksi[]> {
  const lokal = await muatTransaksiLokal();
  const baseLokal = lokal
    ? gabungkanTransaksi(lokal, daftarTransaksi)
    : daftarTransaksi.map((t) => ({ ...t }));

  try {
    const { data, error } = await supabase
      .from("transaksi")
      .select("*")
      .order("created_at", { ascending: false });

    if (!error && Array.isArray(data) && data.length > 0) {
      const dariCloud = (data as TransaksiSupabase[]).map(ubahKeTransaksi);
      const gabungan = gabungkanTransaksi(dariCloud, baseLokal);
      await simpanDaftarTransaksiLokal(gabungan);
      return gabungan;
    }
  } catch (error) {
    console.warn("Memuat transaksi dari cache lokal:", error);
  }

  return baseLokal;
}

export async function simpanTransaksiBaru(
  transaksi: Transaksi,
  semuaTransaksi: Transaksi[],
): Promise<void> {
  await simpanDaftarTransaksiLokal(semuaTransaksi);

  try {
    const { error } = await supabase.from("transaksi").insert({
      id: transaksi.id,
      user_id: transaksi.userId ?? null,
      penyewa: transaksi.penyewa,
      barang_id: transaksi.barangId,
      jumlah: transaksi.jumlah,
      tanggal_pinjam: transaksi.tanggalPinjam,
      tanggal_kembali: transaksi.tanggalKembali,
      status: transaksi.status,
      push_token: transaksi.pushToken ?? null,
    });

    if (error) {
      console.warn(
        "Sinkronisasi transaksi baru ke Supabase dilewati (mode lokal):",
        error.message,
      );
    }
  } catch (error) {
    console.warn("Gagal menyinkronkan transaksi baru ke Supabase:", error);
  }
}

export async function perbaruiStatusTransaksiApi(
  id: string,
  status: StatusTransaksi,
  semuaTransaksi: Transaksi[],
): Promise<void> {
  await simpanDaftarTransaksiLokal(semuaTransaksi);

  try {
    const { error } = await supabase
      .from("transaksi")
      .update({
        status,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id);

    if (error) {
      console.warn(
        "Update status transaksi ke Supabase dilewati (mode lokal):",
        error.message,
      );
    }
  } catch (error) {
    console.warn("Gagal memperbarui status transaksi di Supabase:", error);
  }
}

export async function kirimTransaksi(
  data: DataTransaksiBaru,
  stokSaatIni: number,
): Promise<Transaksi> {
  await delay(600);

  if (data.jumlah < 1 || data.jumlah > stokSaatIni) {
    throw new Error("Stok tidak mencukupi.");
  }

  return buatTransaksi(data);
}
