import { ImageResponse } from "next/og";
import { createClient } from "@supabase/supabase-js";
import { BILLING_PLANS, formatNgn, isBillingPlanId } from "@/lib/billing";
import { formatStudyBadgeForSponsor } from "@/lib/brand";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Sability Pro Sponsor Checkout";

const REFERENCE_PATTERN = /^[a-zA-Z0-9_-]{6,80}$/;

function getFirstName(raw?: string | null): string {
  const cleaned = (raw || "").trim();
  if (!cleaned) return "your student";
  return cleaned.split(/\s+/)[0] || "your student";
}

export default async function OpengraphImage({
  params,
}: {
  params: Promise<{ reference: string }>;
}) {
  let studentName = "your student";
  let studyBadge = "Exam Prep";
  let amountText = "₦3,800";
  let planLabel = "3-Month Pass";

  try {
    const { reference: rawRef } = await params;
    const reference = (rawRef || "").trim();
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

    if (REFERENCE_PATTERN.test(reference) && supabaseUrl && serviceKey) {
      const admin = createClient(supabaseUrl, serviceKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const { data: payment } = await admin
        .from("payments")
        .select("user_id, plan_id, amount_kobo")
        .eq("reference", reference)
        .maybeSingle();

      if (payment && isBillingPlanId(payment.plan_id)) {
        const plan = BILLING_PLANS[payment.plan_id];
        planLabel = plan.label;
        const amountNgn =
          typeof payment.amount_kobo === "number" && payment.amount_kobo > 0
            ? Math.round(payment.amount_kobo / 100)
            : plan.amountNgn;
        amountText = formatNgn(amountNgn);

        const { data: profile } = await admin
          .from("profiles")
          .select("preferred_name, study_track, school, department, level, exam_targets")
          .eq("id", payment.user_id)
          .maybeSingle();

        studentName = getFirstName(profile?.preferred_name);
        studyBadge = formatStudyBadgeForSponsor(profile);
      }
    }
  } catch {
    // Use default copy
  }

  const perks = [
    "Unlimited past questions",
    "Full timed CBT & exam mocks",
    "AI Tutor explanations",
    "100% ad-free & offline-ready",
  ];

  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          display: "flex",
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "stretch",
          backgroundColor: "#14130F",
          padding: "56px",
          color: "#FFFFFF",
          fontFamily: "sans-serif",
          position: "relative",
        }}
      >
        {/* Left side */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            width: "58%",
            paddingRight: "32px",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <span style={{ fontSize: "34px", fontWeight: 800, letterSpacing: "-0.02em" }}>
                Sability
              </span>
              <div
                style={{
                  width: "12px",
                  height: "12px",
                  borderRadius: "999px",
                  backgroundColor: "#FF6A2B",
                }}
              />
              <span
                style={{
                  marginLeft: "14px",
                  backgroundColor: "#292524",
                  color: "#FDBA74",
                  padding: "6px 14px",
                  borderRadius: "999px",
                  fontSize: "15px",
                  fontWeight: 800,
                  letterSpacing: "0.06em",
                }}
              >
                SPONSOR PASS
              </span>
            </div>

            <div
              style={{
                marginTop: "38px",
                fontSize: "58px",
                lineHeight: 1.08,
                fontWeight: 800,
                display: "flex",
                flexDirection: "column",
              }}
            >
              <span>Help {studentName} ace</span>
              <span style={{ color: "#FF6A2B", marginTop: "6px" }}>
                {studyBadge}.
              </span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              fontSize: "20px",
              fontWeight: 600,
              color: "#A8A29E",
            }}
          >
            One-time payment · No auto-debit · Secured by Paystack
          </div>
        </div>

        {/* Right side perks + price card */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            width: "40%",
            backgroundColor: "#1F1D18",
            border: "2px solid #2E2B25",
            borderRadius: "28px",
            padding: "36px",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
            <span
              style={{
                fontSize: "15px",
                fontWeight: 800,
                letterSpacing: "0.08em",
                color: "#FDBA74",
              }}
            >
              WHAT PRO UNLOCKS
            </span>
            {perks.map((perk) => (
              <div
                key={perk}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                  fontSize: "22px",
                  fontWeight: 700,
                  color: "#FFFFFF",
                }}
              >
                <div
                  style={{
                    width: "26px",
                    height: "26px",
                    borderRadius: "999px",
                    backgroundColor: "#FF6A2B",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "16px",
                    fontWeight: 800,
                    color: "#FFFFFF",
                  }}
                >
                  ✓
                </div>
                <span>{perk}</span>
              </div>
            ))}
          </div>

          <div
            style={{
              marginTop: "24px",
              backgroundColor: "#FF6A2B",
              borderRadius: "20px",
              padding: "18px 24px",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
            }}
          >
            <span style={{ fontSize: "38px", fontWeight: 800, color: "#FFFFFF" }}>
              {amountText}
            </span>
            <span
              style={{
                fontSize: "16px",
                fontWeight: 700,
                color: "#FFF1EB",
                marginTop: "2px",
              }}
            >
              {planLabel} · Instant unlock
            </span>
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
