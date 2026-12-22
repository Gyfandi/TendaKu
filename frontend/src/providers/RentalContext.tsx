import { useAuth } from "@/features/auth/AuthContext";
import { Barang, DataBarangBaru } from "@/features/barang/types/barang";
import { kirimPushPerubahanStatus } from "@/features/notifications/services/pushNotificationService";
import type { PushDispatchResult } from "@/features/notifications/types/pushNotification";
import { batalkanPengingatPenyewaan } from "@/features/penyewaan/services/localNotificationService";
import {
  editBarang as editBarangCloud,
  getDaftarBarang,
  getDaftarTransaksi,
  hapusBarang as hapusBarangCloud,
  kirimTransaksi,
  perbaruiStatusTransaksiApi,
  simpanTransaksiBaru,
  tambahBarang as tambahBarangCloud,
} from "@/features/penyewaan/services/rentalApi";
import { StatusTransaksi, Transaksi } from "@/features/penyewaan/types/transaksi";
import {
  buatTransaksi,
  DataTransaksiBaru,
} from "@/features/penyewaan/utils/transaksi";
import { pesanError } from "@/shared/utils/async";
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { Platform } from "react-native";

export interface HasilSewa {
  success: boolean;
  message?: string;
}

export interface HasilUbahStatus {
  success: boolean;
  message: string;
  pushResult?: PushDispatchResult;
}

interface RentalContextValue {
  barang: Barang[];
  transaksi: Transaksi[];
  isLoading: boolean;
  error: string | null;
  muatUlang: () => Promise<void>;

  sewaBarang: (data: DataTransaksiBaru) => Transaksi | null;
  sewaBarangAsync: (data: DataTransaksiBaru) => Promise<HasilSewa>;
  ubahStatusTransaksi: (
    transaksiId: string,
    statusBaru: StatusTransaksi,
    fallbackDeviceToken?: string | null,
  ) => Promise<HasilUbahStatus>;

  tambahBarang: (data: DataBarangBaru) => Promise<HasilSewa>;
  editBarang: (id: number, data: DataBarangBaru) => Promise<HasilSewa>;
  hapusBarang: (id: number) => Promise<HasilSewa>;
}

const RentalContext = createContext<RentalContextValue | null>(null);

export function RentalProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id;
  const userRole = user?.role;

  const [barang, setBarang] = useState<Barang[]>([]);
  const [transaksi, setTransaksi] = useState<Transaksi[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const muatUlang = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const [dataBarang, dataTransaksi] = await Promise.all([
        getDaftarBarang(),
        getDaftarTransaksi(),
      ]);

      setBarang(dataBarang);
      setTransaksi(dataTransaksi);
    } catch (e) {
      setError(pesanError(e, "Gagal memuat data rental."));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    const muatAwal = async () => {
      try {
        const [dataBarang, dataTransaksi] = await Promise.all([
          getDaftarBarang(),
          getDaftarTransaksi(),
        ]);

        if (!active) return;
        setBarang(dataBarang);
        setTransaksi(dataTransaksi);
        setError(null);
      } catch (e) {
        if (!active) return;
        setError(pesanError(e, "Gagal memuat data rental."));
      } finally {
        if (active) setIsLoading(false);
      }
    };

    void muatAwal();

    return () => {
      active = false;
    };
  }, []);

  // Muat ulang transaksi saat akun/role berubah agar transaksi cloud Supabase langsung sinkron.
  useEffect(() => {
    let active = true;

    const sinkronTransaksi = async () => {
      try {
        const dataTransaksi = await getDaftarTransaksi();
        if (active) {
          setTransaksi(dataTransaksi);
        }
      } catch (e) {
        console.warn("Gagal menyinkronkan ulang transaksi:", e);
      }
    };

    void sinkronTransaksi();

    return () => {
      active = false;
    };
  }, [userId, userRole]);

  const kurangiStok = (barangId: number, jumlah: number) =>
    setBarang((prev) =>
      prev.map((b) =>
        b.id === barangId ? { ...b, stok: Math.max(0, b.stok - jumlah) } : b,
      ),
    );

  const kembalikanStok = (barangId: number, jumlah: number) =>
    setBarang((prev) =>
      prev.map((b) =>
        b.id === barangId ? { ...b, stok: b.stok + jumlah } : b,
      ),
    );

  const sewaBarang = (data: DataTransaksiBaru): Transaksi | null => {
    const target = barang.find((b) => b.id === data.barangId);

    if (!target || data.jumlah < 1 || data.jumlah > target.stok) {
      return null;
    }

    const transaksiBaru = buatTransaksi(data);
    const nextTransaksi = [transaksiBaru, ...transaksi];

    kurangiStok(data.barangId, data.jumlah);
    setTransaksi(nextTransaksi);
    void simpanTransaksiBaru(transaksiBaru, nextTransaksi);

    return transaksiBaru;
  };

  const sewaBarangAsync = async (
    data: DataTransaksiBaru,
  ): Promise<HasilSewa> => {
    const target = barang.find((b) => b.id === data.barangId);

    if (!target) {
      return { success: false, message: "Barang tidak ditemukan." };
    }

    try {
      const transaksiBaru = await kirimTransaksi(data, target.stok);
      const nextTransaksi = [transaksiBaru, ...transaksi];

      kurangiStok(data.barangId, data.jumlah);
      setTransaksi(nextTransaksi);
      await simpanTransaksiBaru(transaksiBaru, nextTransaksi);

      return { success: true };
    } catch (e) {
      return {
        success: false,
        message: pesanError(e, "Penyewaan gagal. Coba lagi."),
      };
    }
  };

  // UPDATE STATUS: mengubah status penyewaan dan mengirim push notification ke penyewa.
  const ubahStatusTransaksi = async (
    transaksiId: string,
    statusBaru: StatusTransaksi,
    fallbackDeviceToken?: string | null,
  ): Promise<HasilUbahStatus> => {
    const target = transaksi.find((t) => t.id === transaksiId);

    if (!target) {
      return {
        success: false,
        message: "Transaksi penyewaan tidak ditemukan.",
      };
    }

    const statusSebelumnya = target.status;
    const nextTransaksi = transaksi.map((t) =>
      t.id === transaksiId ? { ...t, status: statusBaru } : t,
    );

    setTransaksi(nextTransaksi);

    const selesaiSebelumnya =
      statusSebelumnya === "dikembalikan" || statusSebelumnya === "dibatalkan";
    const selesaiSekarang =
      statusBaru === "dikembalikan" || statusBaru === "dibatalkan";

    if (!selesaiSebelumnya && selesaiSekarang) {
      kembalikanStok(target.barangId, target.jumlah);
      if (Platform.OS !== "web") {
        try {
          await batalkanPengingatPenyewaan(transaksiId);
        } catch (err) {
          console.warn("Gagal membatalkan pengingat lokal penyewaan:", err);
        }
      }
    }

    await perbaruiStatusTransaksiApi(transaksiId, statusBaru, nextTransaksi);

    const itemBarang = barang.find((b) => b.id === target.barangId);

    const pushResult = await kirimPushPerubahanStatus(
      {
        rentalId: target.id,
        status: statusBaru,
        penyewa: target.penyewa,
        namaBarang: itemBarang?.nama,
        barangId: target.barangId,
        userId: target.userId,
        targetPushToken: target.pushToken,
      },
      fallbackDeviceToken,
    );

    return {
      success: true,
      message: `Status penyewaan diubah menjadi ${statusBaru.toUpperCase()}.`,
      pushResult,
    };
  };

  // CREATE: menambahkan barang ke Supabase.
  const tambahBarang = async (data: DataBarangBaru): Promise<HasilSewa> => {
    try {
      const barangBaru = await tambahBarangCloud(data);
      setBarang((prev) => [...prev, barangBaru]);

      return { success: true };
    } catch (e) {
      return {
        success: false,
        message: pesanError(e, "Gagal menambahkan barang."),
      };
    }
  };

  // UPDATE: mengubah barang di Supabase.
  const editBarang = async (
    id: number,
    data: DataBarangBaru,
  ): Promise<HasilSewa> => {
    try {
      const barangDiperbarui = await editBarangCloud(id, data);

      setBarang((prev) =>
        prev.map((b) => (b.id === id ? barangDiperbarui : b)),
      );

      return { success: true };
    } catch (e) {
      return {
        success: false,
        message: pesanError(e, "Gagal mengubah barang."),
      };
    }
  };

  // DELETE: menghapus barang dari Supabase.
  const hapusBarang = async (id: number): Promise<HasilSewa> => {
    try {
      await hapusBarangCloud(id);

      setBarang((prev) => prev.filter((b) => b.id !== id));

      return { success: true };
    } catch (e) {
      return {
        success: false,
        message: pesanError(e, "Gagal menghapus barang."),
      };
    }
  };

  return (
    <RentalContext.Provider
      value={{
        barang,
        transaksi,
        isLoading,
        error,
        muatUlang,
        sewaBarang,
        sewaBarangAsync,
        ubahStatusTransaksi,
        tambahBarang,
        editBarang,
        hapusBarang,
      }}
    >
      {children}
    </RentalContext.Provider>
  );
}

export function useRental(): RentalContextValue {
  const ctx = useContext(RentalContext);

  if (!ctx) {
    throw new Error("useRental harus dipakai di dalam RentalProvider");
  }

  return ctx;
}
