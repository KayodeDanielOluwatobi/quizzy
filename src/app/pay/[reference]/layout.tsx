import type { Metadata } from "next";
import { createClient } from "@supabase/supabase-js";
import { BILLING_PLANS, formatNgn, isBillingPlanId } from "@/lib/billing";
import { formatStudyBadgeForSponsor } from "@/lib/brand";

const REFERENCE_PATTERN = /^[a-zA-Z0-9_-]{6,80}$/;

function getFirstName(raw?: string | null): string {
  const cleaned = (raw || "").trim();
  if (!cleaned) return "a student";
  return cleaned.split(/\s+/)[0] || "a student";
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ reference: string }>;
}): Promise<Metadata> {
  const fallback: Metadata = {
    title: "Sability Pro · Sponsor Checkout",
    description:
      "Sponsor a student's Sability Pro pass. One-time payment, unlocked instantly via Paystack.",
    openGraph: {
      title: "Sability Pro · Sponsor Checkout",
      description:
        "Sponsor a student's Sability Pro pass. One-time payment, unlocked instantly via Paystack.",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: "Sability Pro · Sponsor Checkout",
      description:
        "Sponsor a student's Sability Pro pass. One-time payment, unlocked instantly via Paystack.",
    },
  };

  try {
    const { reference: rawRef } = await params;
    const reference = (rawRef || "").trim();
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
    if (!REFERENCE_PATTERN.test(reference) || !supabaseUrl || !serviceKey) {
      return fallback;
    }

    const admin = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data: payment } = await admin
      .from("payments")
      .select("user_id, plan_id, amount_kobo")
      .eq("reference", reference)
      .maybeSingle();

    if (!payment || !isBillingPlanId(payment.plan_id)) {
      return fallback;
    }

    const { data: profile } = await admin
      .from("profiles")
      .select("preferred_name, study_track, school, department, level, exam_targets")
      .eq("id", payment.user_id)
      .maybeSingle();

    const studentName = getFirstName(profile?.preferred_name);
    const studyBadge = formatStudyBadgeForSponsor(profile);
    const plan = BILLING_PLANS[payment.plan_id];
    const amountNgn =
      typeof payment.amount_kobo === "number" && payment.amount_kobo > 0
        ? Math.round(payment.amount_kobo / 100)
        : plan.amountNgn;
    const amountText = formatNgn(amountNgn);

    const title = `Pay for ${studentName}'s Sability Pro`;
    const description = `Help ${studentName} prepare for ${studyBadge}. ${amountText} one-time pass, paid securely via Paystack.`;

    return {
      title,
      description,
      openGraph: {
        title,
        description,
        type: "website",
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
      },
    };
  } catch {
    return fallback;
  }
}

export default function SponsorPayLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
