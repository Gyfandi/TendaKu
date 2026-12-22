// Supabase Edge Function: send-push-notification
// Mengirim push notification perubahan status penyewaan melalui Expo Push Service.
//
// Deploy:
//   supabase functions deploy send-push-notification
// Optional secret (jika Enhanced Security Expo Push diaktifkan):
//   supabase secrets set EXPO_ACCESS_TOKEN=<token_expo_anda>

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.8";

const EXPO_PUSH_API_URL = "https://exp.host/--/api/v2/push/send";
const PUSH_CHANNEL_ID = "status-penyewaan";
const EXPO_TOKEN_REGEX = /^(ExponentPushToken|ExpoPushToken)\[[^\]]+\]$/;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

type StatusTransaksi =
  | "menunggu"
  | "dikonfirmasi"
  | "dipinjam"
  | "dikembalikan"
  | "terlambat"
  | "dibatalkan";

interface SendPushRequestBody {
  rentalId?: string;
  userId?: string;
  barangId?: number;
  penyewa?: string;
  namaBarang?: string;
  status?: StatusTransaksi;
  expoPushToken?: string;
  expoPushTokens?: string[];
  title?: string;
  body?: string;
  isTest?: boolean;
  data?: Record<string, unknown>;
}

interface ExpoPushTicket {
  status: "ok" | "error";
  id?: string;
  message?: string;
  details?: {
    error?: string;
  };
}

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

function buatKontenStatus(
  status: StatusTransaksi = "dikonfirmasi",
  namaBarang?: string,
): { title: string; body: string } {
  const title = "Status Penyewaan Berubah";
  const namaRapi = namaBarang?.trim();
  const adalahTenda = !namaRapi || namaRapi.toLowerCase().includes("tenda");
  const labelBarang = adalahTenda ? "tenda" : namaRapi;

  switch (status) {
    case "dikonfirmasi":
      return {
        title,
        body: `Penyewaan ${labelBarang} kamu telah dikonfirmasi oleh pemilik.`,
      };
    case "dipinjam":
      return {
        title,
        body: `Penyewaan ${labelBarang} kamu sedang aktif dipinjam. Selamat berpetualang!`,
      };
    case "dikembalikan":
      return {
        title,
        body: `Pengembalian ${labelBarang} kamu telah dikonfirmasi oleh pemilik. Terima kasih!`,
      };
    case "dibatalkan":
      return {
        title,
        body: `Penyewaan ${labelBarang} kamu dibatalkan oleh pemilik.`,
      };
    case "terlambat":
      return {
        title,
        body: `Penyewaan ${labelBarang} kamu melewati batas pengembalian. Segera kembalikan barang.`,
      };
    case "menunggu":
    default:
      return {
        title,
        body: `Permintaan penyewaan ${labelBarang} kamu sedang menunggu konfirmasi pemilik.`,
      };
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ success: false, error: "Method not allowed" }, 405);
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const supabaseServiceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceRoleKey) {
      return jsonResponse(
        { success: false, error: "Konfigurasi environment Supabase belum lengkap." },
        500,
      );
    }

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return jsonResponse(
        { success: false, error: "Header Authorization wajib disertakan." },
        401,
      );
    }

    const authClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const {
      data: { user: caller },
      error: authError,
    } = await authClient.auth.getUser();

    if (authError || !caller) {
      return jsonResponse(
        { success: false, error: "Sesi pengguna tidak valid." },
        401,
      );
    }

    const adminClient = createClient(supabaseUrl, supabaseServiceRoleKey);

    const { data: callerProfile } = await adminClient
      .from("profiles")
      .select("role")
      .eq("id", caller.id)
      .maybeSingle();

    const isAdmin = callerProfile?.role === "admin";
    const payload = (await req.json()) as SendPushRequestBody;

    // Hanya admin yang dapat mengirim push perubahan status ke penyewa.
    // Pengguna biasa hanya diizinkan melakukan uji push (isTest: true) untuk dirinya sendiri.
    if (!isAdmin) {
      const targetLain = payload.userId && payload.userId !== caller.id;
      const bukanUjiSendiri = !payload.isTest;

      if (targetLain || bukanUjiSendiri) {
        return jsonResponse(
          {
            success: false,
            error: "Hanya admin yang dapat mengirim notifikasi perubahan status penyewaan.",
          },
          403,
        );
      }
    }

    const tokenSet = new Set<string>();

    if (payload.expoPushToken && EXPO_TOKEN_REGEX.test(payload.expoPushToken)) {
      tokenSet.add(payload.expoPushToken);
    }

    if (isAdmin && Array.isArray(payload.expoPushTokens)) {
      for (const token of payload.expoPushTokens) {
        if (typeof token === "string" && EXPO_TOKEN_REGEX.test(token)) {
          tokenSet.add(token);
        }
      }
    }

    const targetUserId = payload.userId ?? (payload.isTest ? caller.id : undefined);

    if (targetUserId) {
      const { data: tokenRows, error: tokenError } = await adminClient
        .from("push_tokens")
        .select("expo_push_token")
        .eq("user_id", targetUserId)
        .eq("is_active", true);

      if (!tokenError && Array.isArray(tokenRows)) {
        for (const row of tokenRows) {
          if (
            typeof row.expo_push_token === "string" &&
            EXPO_TOKEN_REGEX.test(row.expo_push_token)
          ) {
            tokenSet.add(row.expo_push_token);
          }
        }
      }
    }

    const tokens = Array.from(tokenSet);

    if (tokens.length === 0) {
      return jsonResponse(
        {
          success: false,
          sentCount: 0,
          error: "Tidak ada Expo Push Token aktif yang valid untuk tujuan ini.",
        },
        400,
      );
    }

    const defaultContent = buatKontenStatus(payload.status, payload.namaBarang);
    const title = payload.title?.trim() || defaultContent.title;
    const body = payload.body?.trim() || defaultContent.body;

    const messages = tokens.map((to) => ({
      to,
      sound: "default",
      priority: "high",
      channelId: PUSH_CHANNEL_ID,
      title,
      body,
      data: {
        source: "tendaku-push",
        type: "rental_status_changed",
        rentalId: payload.rentalId ?? null,
        barangId: payload.barangId ?? null,
        status: payload.status ?? "dikonfirmasi",
        penyewa: payload.penyewa ?? null,
        namaBarang: payload.namaBarang ?? null,
        isTest: Boolean(payload.isTest),
        ...(payload.data ?? {}),
      },
    }));

    const headers: Record<string, string> = {
      Accept: "application/json",
      "Accept-Encoding": "gzip, deflate",
      "Content-Type": "application/json",
    };

    const expoAccessToken = Deno.env.get("EXPO_ACCESS_TOKEN");
    if (expoAccessToken) {
      headers.Authorization = `Bearer ${expoAccessToken}`;
    }

    const expoRes = await fetch(EXPO_PUSH_API_URL, {
      method: "POST",
      headers,
      body: JSON.stringify(messages),
    });

    const expoJson = (await expoRes.json()) as {
      data?: ExpoPushTicket | ExpoPushTicket[];
      errors?: Array<{ message?: string }>;
    };

    if (!expoRes.ok) {
      const apiError =
        expoJson.errors?.[0]?.message ||
        `Expo Push API mengembalikan status ${expoRes.status}.`;
      return jsonResponse({ success: false, sentCount: 0, error: apiError }, 502);
    }

    const tickets: ExpoPushTicket[] = Array.isArray(expoJson.data)
      ? expoJson.data
      : expoJson.data
        ? [expoJson.data]
        : [];

    const staleTokens: string[] = [];
    const errors: string[] = [];
    let sentCount = 0;

    const logRows = tokens.map((token, index) => {
      const ticket = tickets[index];
      const ok = ticket?.status === "ok";

      if (ok) {
        sentCount += 1;
      } else {
        const errorCode = ticket?.details?.error;
        const message =
          ticket?.message || errorCode || "Gagal mengirim ke Expo Push Service.";
        errors.push(message);

        if (errorCode === "DeviceNotRegistered") {
          staleTokens.push(token);
        }
      }

      return {
        rental_id: payload.rentalId ?? null,
        user_id: targetUserId ?? null,
        expo_push_token: token,
        title,
        body,
        rental_status: payload.status ?? "dikonfirmasi",
        delivery_status: ok ? "sent" : "failed",
        expo_ticket_id: ticket?.id ?? null,
        error_message: ok ? null : (ticket?.message ?? ticket?.details?.error ?? null),
      };
    });

    // Nonaktifkan token yang sudah tidak terdaftar agar tidak terus gagal.
    if (staleTokens.length > 0) {
      await adminClient
        .from("push_tokens")
        .update({ is_active: false })
        .in("expo_push_token", staleTokens);
    }

    // Catat log pengiriman (abaikan error jika tabel log belum dibuat).
    await adminClient.from("push_notification_logs").insert(logRows);

    return jsonResponse({
      success: sentCount > 0,
      sentCount,
      ticketId: tickets.find((item) => item.status === "ok")?.id ?? null,
      tickets,
      errors,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Terjadi kesalahan pada Edge Function.";
    return jsonResponse({ success: false, sentCount: 0, error: message }, 500);
  }
});
