import crypto from "crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export interface PaymentServerConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
  serviceRoleKey: string;
  paystackSecretKey: string;
}

export function getPaymentServerConfig():
  | { ok: true; config: PaymentServerConfig }
  | { ok: false; missing: string[] } {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || "";
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || "";
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || "";
  const paystackSecretKey = process.env.PAYSTACK_SECRET_KEY?.trim() || "";

  const missing: string[] = [];
  if (!supabaseUrl) missing.push("NEXT_PUBLIC_SUPABASE_URL");
  if (!supabaseAnonKey) missing.push("NEXT_PUBLIC_SUPABASE_ANON_KEY");
  if (!serviceRoleKey) missing.push("SUPABASE_SERVICE_ROLE_KEY");
  if (!paystackSecretKey) missing.push("PAYSTACK_SECRET_KEY");

  if (missing.length > 0) {
    return { ok: false, missing };
  }

  return {
    ok: true,
    config: {
      supabaseUrl,
      supabaseAnonKey,
      serviceRoleKey,
      paystackSecretKey,
    },
  };
}

export function createPaymentAdminClient(config: PaymentServerConfig) {
  return createClient(config.supabaseUrl, config.serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export function verifyPaystackSignature(
  rawBody: string,
  signature: string | null,
  secretKey: string
): boolean {
  if (!signature) return false;
  const expected = crypto
    .createHmac("sha512", secretKey)
    .update(rawBody)
    .digest("hex");
  const expectedBuf = Buffer.from(expected, "utf8");
  const actualBuf = Buffer.from(signature.trim().toLowerCase(), "utf8");
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

export interface PaystackTransactionData {
  id?: number | string;
  reference?: string;
  status?: string;
  amount?: number;
  currency?: string;
  channel?: string | null;
  paid_at?: string | null;
  gateway_response?: string | null;
  metadata?: Record<string, unknown> | null;
}

export interface FulfillResult {
  applied: boolean;
  userId: string;
  planId: string;
  grantedUntil: string | null;
}

export async function fulfillVerifiedPaystackTransaction(
  adminClient: SupabaseClient,
  tx: PaystackTransactionData
): Promise<FulfillResult> {
  const reference = String(tx.reference || "").trim();
  const amount = Number(tx.amount);
  const currency = String(tx.currency || "").trim().toUpperCase();

  if (!reference || !Number.isFinite(amount) || amount <= 0) {
    throw new Error("INVALID_TRANSACTION_PAYLOAD");
  }

  const { data, error } = await adminClient.rpc("fulfill_payment", {
    p_reference: reference,
    p_amount_kobo: Math.round(amount),
    p_currency: currency,
    p_channel: tx.channel ?? null,
    p_provider_transaction_id: tx.id != null ? String(tx.id) : null,
    p_paid_at: tx.paid_at ?? null,
    p_raw_metadata: {
      gateway_response: tx.gateway_response ?? null,
      metadata: tx.metadata ?? null,
    },
  });

  if (error) {
    throw new Error(error.message || "FULFILLMENT_FAILED");
  }

  const row = Array.isArray(data) ? data[0] : data;
  if (!row) {
    throw new Error("FULFILLMENT_EMPTY_RESULT");
  }

  return {
    applied: Boolean(row.applied),
    userId: String(row.user_id),
    planId: String(row.plan_id),
    grantedUntil: row.granted_until ? String(row.granted_until) : null,
  };
}

export function generatePaymentReference(): string {
  return `sab_${crypto.randomBytes(10).toString("hex")}`;
}
