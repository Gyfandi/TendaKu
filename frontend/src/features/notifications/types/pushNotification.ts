import type { StatusTransaksi } from "@/features/penyewaan/types/transaksi";

export type PushRegistrationStatus =
  | "idle"
  | "registering"
  | "registered"
  | "permission-denied"
  | "not-physical-device"
  | "expo-go-unsupported"
  | "unsupported"
  | "error";

export type PushTokenSyncStatus = "idle" | "synced" | "local-only" | "error";

export interface PushRegistrationResult {
  status: Exclude<PushRegistrationStatus, "idle" | "registering">;
  token?: string;
  message: string;
}

export interface PushRentalStatusPayload {
  rentalId: string;
  status: StatusTransaksi;
  penyewa: string;
  namaBarang?: string;
  barangId?: number;
  userId?: string;
  targetPushToken?: string;
}

export interface PushDispatchResult {
  success: boolean;
  mode: "edge-function" | "expo-push-api" | "skipped";
  sentCount: number;
  ticketId?: string;
  message: string;
}

export interface NotificationHistoryItem {
  id: string;
  title: string;
  body: string;
  receivedAt: string;
  source: "push" | "local";
  rentalId?: string;
  barangId?: number;
  status?: StatusTransaksi;
  read: boolean;
}
