export type BillingPlanId = "monthly" | "quarterly" | "yearly";

export interface BillingPlan {
  id: BillingPlanId;
  label: string;
  shortLabel: string;
  amountNgn: number;
  amountKobo: number;
  durationDays: number;
  caption: string;
  badge?: string;
}

export interface BankTransferSession {
  reference: string;
  planId: BillingPlanId;
  planLabel: string;
  amountNgn: number;
  amountKobo: number;
  durationDays: number;
  accountNumber: string;
  bankName: string;
  accountName: string;
  startedAt: string;
  expiresAt: string;
}

/**
 * Single source of truth for Sability Pro fixed NGN one-time passes.
 * Both the UI and server-side Paystack checkout read from this map.
 */
export const BILLING_PLANS: Record<BillingPlanId, BillingPlan> = {
  monthly: {
    id: "monthly",
    label: "1-Month Pass",
    shortLabel: "Monthly",
    amountNgn: 1500,
    amountKobo: 1500 * 100,
    durationDays: 30,
    caption: "for 30 days",
  },
  quarterly: {
    id: "quarterly",
    label: "3-Month Pass",
    shortLabel: "3 Months",
    amountNgn: 3800,
    amountKobo: 3800 * 100,
    durationDays: 90,
    caption: "for 90 days · Save 16%",
    badge: "Recommended",
  },
  yearly: {
    id: "yearly",
    label: "1-Year Pass",
    shortLabel: "Yearly",
    amountNgn: 12000,
    amountKobo: 12000 * 100,
    durationDays: 365,
    caption: "for 365 days · Save 33%",
    badge: "Save 33%",
  },
};

export function isBillingPlanId(value: unknown): value is BillingPlanId {
  return value === "monthly" || value === "quarterly" || value === "yearly";
}

export function formatNgn(amountNgn: number): string {
  return `\u20A6${Math.round(amountNgn).toLocaleString("en-NG")}`;
}

export function isPremiumActive(
  profile?: { plan?: string | null; plan_renews_at?: string | null } | null,
  nowMs = Date.now()
): boolean {
  if (profile?.plan !== "premium") return false;
  if (!profile.plan_renews_at) return true;
  const expiryMs = new Date(profile.plan_renews_at).getTime();
  return Number.isFinite(expiryMs) && expiryMs > nowMs;
}
