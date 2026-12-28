export interface EmailTemplateOutput {
  subject: string;
  html: string;
  text: string;
}

function escapeHtml(raw: string | number | null | undefined): string {
  return String(raw ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatNgn(amountNgn: number): string {
  const safe = Number.isFinite(amountNgn) ? Math.round(amountNgn) : 0;
  return `NGN ${safe.toLocaleString("en-NG")}`;
}

function formatNairaSymbol(amountNgn: number): string {
  const safe = Number.isFinite(amountNgn) ? Math.round(amountNgn) : 0;
  return `₦${safe.toLocaleString("en-NG")}`;
}

function formatDateReadable(isoOrDate: string | null | undefined): string {
  if (!isoOrDate) return "N/A";
  const dt = new Date(isoOrDate);
  if (Number.isNaN(dt.getTime())) return String(isoOrDate);
  return dt.toLocaleString("en-NG", {
    timeZone: "Africa/Lagos",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function wrapLayout(opts: {
  preheader: string;
  heading: string;
  badge?: string;
  bodyHtml: string;
  ctaLabel?: string;
  ctaUrl?: string;
  footerNote?: string;
}): string {
  const badgeHtml = opts.badge
    ? `<span style="display:inline-block;padding:4px 10px;border-radius:999px;background:#fff1eb;color:#c2410c;font-size:11px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;margin-bottom:12px;">${escapeHtml(opts.badge)}</span>`
    : "";

  const ctaHtml =
    opts.ctaLabel && opts.ctaUrl
      ? `<div style="margin:24px 0 8px 0;">
           <a href="${escapeHtml(opts.ctaUrl)}" style="display:inline-block;background:#ff6a2b;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 22px;border-radius:999px;">${escapeHtml(opts.ctaLabel)}</a>
         </div>`
      : "";

  const footer =
    opts.footerNote ||
    "You are receiving this email from Sability. Need help? Just reply to this message.";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${escapeHtml(opts.heading)}</title>
</head>
<body style="margin:0;padding:0;background:#f7f5f2;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1c1917;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(opts.preheader)}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f7f5f2;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;background:#ffffff;border:1px solid #e7e5e4;border-radius:20px;overflow:hidden;">
          <tr>
            <td style="padding:20px 28px;border-bottom:1px solid #f0ece8;background:#1c1917;">
              <span style="font-size:18px;font-weight:800;color:#ffffff;letter-spacing:-0.02em;">Sability</span>
              <span style="display:inline-block;width:6px;height:6px;border-radius:999px;background:#ff6a2b;margin-left:4px;vertical-align:middle;"></span>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              ${badgeHtml}
              <h1 style="margin:0 0 14px 0;font-size:22px;line-height:1.25;font-weight:800;color:#1c1917;">${escapeHtml(opts.heading)}</h1>
              <div style="font-size:15px;line-height:1.6;color:#44403c;">
                ${opts.bodyHtml}
              </div>
              ${ctaHtml}
            </td>
          </tr>
          <tr>
            <td style="padding:16px 28px;border-top:1px solid #f0ece8;background:#fafaf9;font-size:12px;line-height:1.5;color:#78716c;">
              ${escapeHtml(footer)}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function detailsTable(rows: Array<[string, string]>): string {
  const trs = rows
    .map(
      ([label, value]) => `<tr>
        <td style="padding:8px 0;border-bottom:1px solid #f0ece8;color:#78716c;font-size:13px;width:38%;vertical-align:top;">${escapeHtml(label)}</td>
        <td style="padding:8px 0;border-bottom:1px solid #f0ece8;color:#1c1917;font-size:13px;font-weight:600;vertical-align:top;word-break:break-word;">${escapeHtml(value)}</td>
      </tr>`
    )
    .join("");
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:14px 0;border-top:1px solid #f0ece8;">${trs}</table>`;
}

export function welcomeStudentEmail(input: {
  name: string;
  appUrl: string;
}): EmailTemplateOutput {
  const first = input.name.trim() || "Scholar";
  const subject = `Welcome to Sability, ${first}!`;
  const html = wrapLayout({
    preheader: "Your study workspace is ready. Start your first quiz and build your streak.",
    badge: "Welcome",
    heading: `Good to have you here, ${first}`,
    bodyHtml: `
      <p style="margin:0 0 12px 0;">Your Sability workspace is all set. Whether you are preparing for JAMB, university exams, or scholarships, everything you need to practice smarter is ready for you.</p>
      <ul style="margin:12px 0 16px 0;padding-left:20px;">
        <li style="margin-bottom:6px;">Take quick topic drills with instant explanations.</li>
        <li style="margin-bottom:6px;">Compete live in Speed Race and Oga Pass Oga quiz arenas.</li>
        <li style="margin-bottom:6px;">Answer at least 1 question daily to keep your streak flame lit.</li>
      </ul>
      <p style="margin:0;">Tap below to jump straight into your dashboard.</p>
    `,
    ctaLabel: "Open Sability",
    ctaUrl: input.appUrl,
  });

  const text = [
    `Welcome to Sability, ${first}!`,
    "",
    "Your study workspace is all set.",
    "- Take quick topic drills with instant explanations.",
    "- Compete live in Speed Race and Oga Pass Oga quiz arenas.",
    "- Answer at least 1 question daily to keep your streak flame lit.",
    "",
    `Open Sability: ${input.appUrl}`,
  ].join("\n");

  return { subject, html, text };
}

export function devNewSignupEmail(input: {
  name: string;
  email: string;
  track: string;
  school: string;
  state: string;
  provider: string;
  createdAt: string;
}): EmailTemplateOutput {
  const subject = `[Sability] New signup: ${input.name || input.email} (${input.track})`;
  const rows: Array<[string, string]> = [
    ["Name", input.name || "Not set"],
    ["Email", input.email || "Not set"],
    ["Track", input.track || "unknown"],
    ["School", input.school || "Not set"],
    ["State", input.state || "Not set"],
    ["Auth Provider", input.provider || "unknown"],
    ["Joined At", formatDateReadable(input.createdAt)],
  ];

  const html = wrapLayout({
    preheader: `New Sability student signed up: ${input.email}`,
    badge: "Developer Alert",
    heading: "New student signup",
    bodyHtml: `<p style="margin:0 0 8px 0;">A new account was just created on Sability.</p>${detailsTable(rows)}`,
    footerNote: "Sability developer notification sent to your configured alert email.",
  });

  const text = [
    "New Sability student signup",
    ...rows.map(([k, v]) => `${k}: ${v}`),
  ].join("\n");

  return { subject, html, text };
}

export function devSigninEmail(input: {
  name: string;
  email: string;
  track: string;
  provider: string;
  signedInAt: string;
}): EmailTemplateOutput {
  const subject = `[Sability] Sign-in: ${input.name || input.email}`;
  const rows: Array<[string, string]> = [
    ["Name", input.name || "Not set"],
    ["Email", input.email || "Not set"],
    ["Track", input.track || "unknown"],
    ["Auth Provider", input.provider || "unknown"],
    ["Time (Lagos)", formatDateReadable(input.signedInAt)],
  ];

  const html = wrapLayout({
    preheader: `Student signed in: ${input.email}`,
    badge: "Sign-in Alert",
    heading: "Student signed in",
    bodyHtml: `<p style="margin:0 0 8px 0;">Rate-limited to at most one alert per student every 6 hours.</p>${detailsTable(rows)}`,
    footerNote: "Sability developer notification.",
  });

  const text = [
    "Sability student sign-in (max 1 per user per 6h)",
    ...rows.map(([k, v]) => `${k}: ${v}`),
  ].join("\n");

  return { subject, html, text };
}

export function devPaymentStartedEmail(input: {
  name: string;
  email: string;
  planLabel: string;
  amountNgn: number;
  method: string;
  reference: string;
  isSponsor: boolean;
}): EmailTemplateOutput {
  const tag = input.isSponsor ? "Sponsor checkout" : "Checkout started";
  const subject = `[Sability] ${tag}: ${formatNairaSymbol(input.amountNgn)} (${input.planLabel})`;
  const rows: Array<[string, string]> = [
    ["Student", input.name || "Unknown"],
    ["Email", input.email || "Not set"],
    ["Plan", input.planLabel],
    ["Amount", formatNgn(input.amountNgn)],
    ["Method", input.method],
    ["Sponsor Link", input.isSponsor ? "Yes" : "No"],
    ["Reference", input.reference],
  ];

  const html = wrapLayout({
    preheader: `${tag} for ${formatNairaSymbol(input.amountNgn)}`,
    badge: tag,
    heading: `${tag}: ${formatNairaSymbol(input.amountNgn)}`,
    bodyHtml: `<p style="margin:0 0 8px 0;">A student or sponsor initiated payment. An abandoned-checkout reminder is scheduled in 35 minutes if unpaid.</p>${detailsTable(rows)}`,
    footerNote: "Sability developer revenue alert.",
  });

  const text = [
    `Sability ${tag}`,
    ...rows.map(([k, v]) => `${k}: ${v}`),
  ].join("\n");

  return { subject, html, text };
}

export function paymentFailedStudentEmail(input: {
  name: string;
  planLabel: string;
  amountNgn: number;
  reason: string;
  retryUrl: string;
}): EmailTemplateOutput {
  const first = input.name.trim() || "there";
  const subject = "Your Sability payment did not go through";
  const rows: Array<[string, string]> = [
    ["Plan", input.planLabel],
    ["Amount", formatNairaSymbol(input.amountNgn)],
    ["Status", "Not completed"],
  ];

  const reasonLine = input.reason
    ? `<p style="margin:12px 0;"><strong>Bank/gateway note:</strong> ${escapeHtml(input.reason)}</p>`
    : "";

  const html = wrapLayout({
    preheader: "No worries. Your card or transfer was not charged.",
    badge: "Payment Update",
    heading: `Hi ${first}, that payment did not finish`,
    bodyHtml: `
      <p style="margin:0 0 12px 0;">Do not worry: if this attempt failed, no money was deducted from your account by Sability. If your bank sent a debit alert, it usually reverses automatically within 24 hours.</p>
      ${detailsTable(rows)}
      ${reasonLine}
      <p style="margin:0;">You can try again with bank transfer, card, or USSD whenever you are ready.</p>
    `,
    ctaLabel: "Retry payment",
    ctaUrl: input.retryUrl,
  });

  const text = [
    `Hi ${first},`,
    "",
    `Your ${input.planLabel} payment (${formatNairaSymbol(input.amountNgn)}) did not complete.`,
    input.reason ? `Reason: ${input.reason}` : "",
    "No worries: no charge was completed by Sability. If your bank sent a debit alert, it usually reverses automatically.",
    "",
    `Retry here: ${input.retryUrl}`,
  ]
    .filter(Boolean)
    .join("\n");

  return { subject, html, text };
}

export function devPaymentFailedEmail(input: {
  name: string;
  email: string;
  planLabel: string;
  amountNgn: number;
  reason: string;
  channel: string;
  reference: string;
}): EmailTemplateOutput {
  const subject = `[Sability] Payment FAILED: ${formatNairaSymbol(input.amountNgn)} (${input.email || input.name})`;
  const rows: Array<[string, string]> = [
    ["Student", input.name || "Unknown"],
    ["Email", input.email || "Not set"],
    ["Plan", input.planLabel],
    ["Amount", formatNgn(input.amountNgn)],
    ["Channel", input.channel || "unknown"],
    ["Reason", input.reason || "Not provided"],
    ["Reference", input.reference],
  ];

  const html = wrapLayout({
    preheader: `Payment failed for ${input.email}: ${input.reason}`,
    badge: "Rescue Alert",
    heading: `Payment failed: ${formatNairaSymbol(input.amountNgn)}`,
    bodyHtml: `<p style="margin:0 0 8px 0;">You may want to reach out if this student keeps hitting an issue.</p>${detailsTable(rows)}`,
    footerNote: "Sability developer payment alert.",
  });

  const text = [
    "Sability Payment Failed",
    ...rows.map(([k, v]) => `${k}: ${v}`),
  ].join("\n");

  return { subject, html, text };
}

export function paymentSucceededStudentEmail(input: {
  name: string;
  planLabel: string;
  amountNgn: number;
  grantedUntil: string | null;
  reference: string;
  isSponsor: boolean;
  appUrl: string;
}): EmailTemplateOutput {
  const first = input.name.trim() || "Scholar";
  const subject = `Receipt: Sability Pro is now active (${input.planLabel})`;
  const sponsorNote = input.isSponsor
    ? `<p style="margin:0 0 12px 0;padding:12px 14px;border-radius:12px;background:#f0fdf4;border:1px solid #bbf7d0;color:#166534;"><strong>Someone paid for your pass!</strong> Your sponsor completed this payment, and your Pro features are unlocked right now.</p>`
    : "";

  const rows: Array<[string, string]> = [
    ["Plan", input.planLabel],
    ["Amount Paid", formatNairaSymbol(input.amountNgn)],
    ["Active Until", formatDateReadable(input.grantedUntil)],
    ["Auto-renewal", "None (one-time pass)"],
    ["Reference", input.reference],
  ];

  const html = wrapLayout({
    preheader: `Your ${input.planLabel} pass is active. Thank you for choosing Sability!`,
    badge: "Payment Receipt",
    heading: `Sability Pro is active, ${first}!`,
    bodyHtml: `
      ${sponsorNote}
      <p style="margin:0 0 10px 0;">Thank you for upgrading. You now have ad-free practice, full explanations, past question archives, and unlimited mock exams.</p>
      ${detailsTable(rows)}
      <p style="margin:8px 0 0 0;font-size:13px;color:#78716c;">This is a one-time pass. We will never auto-debit your card or bank account.</p>
    `,
    ctaLabel: "Start practicing",
    ctaUrl: input.appUrl,
  });

  const text = [
    `Sability Pro is active, ${first}!`,
    input.isSponsor ? "Your sponsor completed this payment for you." : "",
    "",
    ...rows.map(([k, v]) => `${k}: ${v}`),
    "",
    "This is a one-time pass with no auto-debit.",
    `Start practicing: ${input.appUrl}`,
  ]
    .filter(Boolean)
    .join("\n");

  return { subject, html, text };
}

export function devPaymentSucceededEmail(input: {
  name: string;
  email: string;
  planLabel: string;
  amountNgn: number;
  channel: string;
  reference: string;
  isSponsor: boolean;
  todayTotalNgn: number;
}): EmailTemplateOutput {
  const subject = `[Sability] PAID ${formatNairaSymbol(input.amountNgn)}! (${input.planLabel})`;
  const rows: Array<[string, string]> = [
    ["Student", input.name || "Unknown"],
    ["Email", input.email || "Not set"],
    ["Plan", input.planLabel],
    ["Amount", formatNgn(input.amountNgn)],
    ["Channel", input.channel || "paystack"],
    ["Sponsor Link", input.isSponsor ? "Yes" : "No"],
    ["Today Total", formatNairaSymbol(input.todayTotalNgn)],
    ["Reference", input.reference],
  ];

  const html = wrapLayout({
    preheader: `New confirmed payment: ${formatNairaSymbol(input.amountNgn)}. Today total: ${formatNairaSymbol(input.todayTotalNgn)}`,
    badge: "Revenue",
    heading: `Paid ${formatNairaSymbol(input.amountNgn)}!`,
    bodyHtml: `<p style="margin:0 0 8px 0;">Payment verified and Pro pass unlocked.</p>${detailsTable(rows)}`,
    footerNote: "Sability developer revenue alert.",
  });

  const text = [
    `Sability Payment Confirmed: ${formatNairaSymbol(input.amountNgn)}`,
    ...rows.map(([k, v]) => `${k}: ${v}`),
  ].join("\n");

  return { subject, html, text };
}

export function passExpiring3dStudentEmail(input: {
  name: string;
  planRenewsAt: string;
  renewUrl: string;
}): EmailTemplateOutput {
  const first = input.name.trim() || "Scholar";
  const expiryStr = formatDateReadable(input.planRenewsAt);
  const subject = "3 days left on your Sability Pro pass";
  const html = wrapLayout({
    preheader: `Your Pro access ends on ${expiryStr}. No auto-debit will happen.`,
    badge: "Heads-up",
    heading: `3 days left on your pass, ${first}`,
    bodyHtml: `
      <p style="margin:0 0 12px 0;">Your Sability Pro pass expires on <strong>${escapeHtml(expiryStr)}</strong>. Because Sability passes never auto-renew, nothing will be charged automatically.</p>
      <p style="margin:0;">Renew anytime to keep your ad-free practice, offline access, and unlimited mock exams going without interruption.</p>
    `,
    ctaLabel: "Extend Pro pass",
    ctaUrl: input.renewUrl,
  });

  const text = [
    `Hi ${first},`,
    "",
    `Your Sability Pro pass expires on ${expiryStr}.`,
    "There is no auto-renewal, so nothing will be charged automatically.",
    "",
    `Extend your pass: ${input.renewUrl}`,
  ].join("\n");

  return { subject, html, text };
}

export function courseLaunchEmail(input: {
  firstName: string;
  courseCode: string;
  courseTitle: string;
  audienceBadge: string;
  questionCount: number;
  moduleCount: number;
  formatsLabel: string;
  modules: Array<{ title: string; summary: string }>;
  primaryUrl: string;
  backupUrl?: string;
  iconUrl?: string;
}): EmailTemplateOutput {
  const first = input.firstName.trim() || "Scholar";
  const subject = `${input.courseCode} (${input.courseTitle}) is now live on Sability!`;
  const preheader = `${input.questionCount} high-yield past-question drills across ${input.moduleCount} modules are ready for you.`;

  const iconHtml = input.iconUrl
    ? `<img src="${escapeHtml(input.iconUrl)}" alt="${escapeHtml(input.courseCode)} icon" width="64" height="64" style="display:block;width:64px;height:64px;border-radius:16px;border:1px solid #e7e5e4;background:#ffffff;object-fit:contain;" />`
    : `<div style="width:64px;height:64px;border-radius:16px;background:#fff1eb;border:1px solid #fed7aa;text-align:center;line-height:64px;font-size:20px;font-weight:800;color:#c2410c;">${escapeHtml(input.courseCode.split(" ")[0] || "SB")}</div>`;

  const moduleRowsHtml = input.modules
    .map(
      (mod, i) => `<tr>
        <td style="padding:10px 0;${i < input.modules.length - 1 ? "border-bottom:1px solid #f0ece8;" : ""}vertical-align:top;width:28px;">
          <span style="display:inline-block;width:22px;height:22px;border-radius:999px;background:#fff1eb;color:#c2410c;font-size:11px;font-weight:800;line-height:22px;text-align:center;">${i + 1}</span>
        </td>
        <td style="padding:10px 0 10px 8px;${i < input.modules.length - 1 ? "border-bottom:1px solid #f0ece8;" : ""}vertical-align:top;">
          <div style="font-size:13.5px;font-weight:700;color:#1c1917;line-height:1.35;">${escapeHtml(mod.title)}</div>
          <div style="font-size:12.5px;color:#57534e;line-height:1.45;margin-top:2px;">${escapeHtml(mod.summary)}</div>
        </td>
      </tr>`
    )
    .join("");

  const backupHtml = input.backupUrl
    ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:18px 0 6px 0;background:#fafaf9;border:1px solid #e7e5e4;border-radius:14px;">
        <tr>
          <td style="padding:12px 16px;text-align:center;font-size:12.5px;line-height:1.5;color:#57534e;">
            If the main link doesn't open, use the backup link:<br />
            <a href="${escapeHtml(input.backupUrl)}" style="color:#c2410c;font-weight:700;text-decoration:underline;">${escapeHtml(input.backupUrl)}</a>
          </td>
        </tr>
      </table>`
    : "";

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background:#f7f5f2;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1c1917;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader)}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f7f5f2;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;background:#ffffff;border:1px solid #e7e5e4;border-radius:20px;overflow:hidden;">
          <tr>
            <td style="padding:20px 28px;background:#1c1917;border-bottom:3px solid #ff6a2b;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td style="vertical-align:middle;">
                    <span style="font-size:19px;font-weight:800;color:#ffffff;letter-spacing:-0.02em;">Sability</span>
                    <span style="display:inline-block;width:7px;height:7px;border-radius:999px;background:#ff6a2b;margin-left:3px;vertical-align:middle;"></span>
                  </td>
                  <td align="right" style="vertical-align:middle;">
                    <span style="display:inline-block;padding:4px 10px;border-radius:999px;background:#292524;color:#fdba74;font-size:10.5px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;">${escapeHtml(input.audienceBadge)}</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              <span style="display:inline-block;padding:4px 10px;border-radius:999px;background:#fff1eb;color:#c2410c;font-size:11px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;margin-bottom:12px;">New Course Live</span>
              <h1 style="margin:0 0 10px 0;font-size:23px;line-height:1.25;font-weight:800;color:#1c1917;">${escapeHtml(input.courseCode)} is ready for you, ${escapeHtml(first)}</h1>
              <p style="margin:0 0 18px 0;font-size:15px;line-height:1.6;color:#44403c;">
                <strong>${escapeHtml(input.courseTitle)}</strong> is now live on Sability with high-yield drills built directly from past questions, complete with explanations and worked calculations.
              </p>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#fafaf9;border:1px solid #e7e5e4;border-radius:16px;margin-bottom:20px;">
                <tr>
                  <td style="padding:16px;">
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                      <tr>
                        <td style="width:64px;vertical-align:middle;">${iconHtml}</td>
                        <td style="padding-left:14px;vertical-align:middle;">
                          <div style="font-size:12px;font-weight:800;color:#c2410c;letter-spacing:0.03em;text-transform:uppercase;">${escapeHtml(input.courseCode)}</div>
                          <div style="font-size:17px;font-weight:800;color:#1c1917;line-height:1.25;margin-top:2px;">${escapeHtml(input.courseTitle)}</div>
                          <div style="font-size:12px;font-weight:600;color:#57534e;margin-top:6px;">
                            ${input.questionCount} Questions &middot; ${input.moduleCount} Modules &middot; ${escapeHtml(input.formatsLabel)}
                          </div>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <div style="font-size:12px;font-weight:800;color:#78716c;letter-spacing:0.05em;text-transform:uppercase;margin:0 0 8px 0;">What's Inside</div>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-top:1px solid #f0ece8;border-bottom:1px solid #f0ece8;margin-bottom:22px;">
                ${moduleRowsHtml}
              </table>

              <p style="margin:0 0 20px 0;font-size:14.5px;line-height:1.6;color:#44403c;">
                Open the app and <strong>${escapeHtml(input.courseCode)}</strong> will already be waiting on your Home screen in both <strong>Tutor</strong> and <strong>Exam</strong> modes. We will keep adding more questions as extra course materials come in.
              </p>

              <div style="text-align:center;margin:22px 0 8px 0;">
                <a href="${escapeHtml(input.primaryUrl)}" style="display:inline-block;background:#ff6a2b;color:#ffffff;text-decoration:none;font-weight:800;font-size:15px;padding:13px 28px;border-radius:999px;">Start Practicing ${escapeHtml(input.courseCode)}</a>
              </div>

              ${backupHtml}

              <p style="margin:18px 0 0 0;font-size:13.5px;line-height:1.6;color:#57534e;">
                Got more lecture notes or past questions you want added next? Just reply to this email or tap <strong>Talk to us</strong> inside the app.
              </p>
              <p style="margin:14px 0 0 0;font-size:14px;line-height:1.5;color:#1c1917;">
                Best of luck with your prep,<br />
                <strong>The Sability Team</strong>
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:16px 28px;border-top:1px solid #f0ece8;background:#fafaf9;font-size:12px;line-height:1.5;color:#78716c;text-align:center;">
              <strong style="color:#1c1917;">Sability</strong> &middot; Practice like it's exam day.<br />
              You are receiving this because you signed up for ${escapeHtml(input.audienceBadge)}.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = [
    `Hi ${first},`,
    "",
    `${input.courseCode} (${input.courseTitle}) is now live on Sability!`,
    `${input.questionCount} Questions | ${input.moduleCount} Modules | ${input.formatsLabel}`,
    "",
    "What's inside:",
    ...input.modules.map((m, i) => `${i + 1}. ${m.title}: ${m.summary}`),
    "",
    `Start practicing: ${input.primaryUrl}`,
    ...(input.backupUrl ? [`Backup link (if the main link doesn't open): ${input.backupUrl}`] : []),
    "",
    "Open the app and it will already be waiting on your Home screen in both Tutor and Exam modes.",
    "Got more lecture notes or past questions? Reply to this email or tap Talk to us in the app.",
    "",
    "Best of luck with your prep,",
    "The Sability Team",
  ].join("\n");

  return { subject, html, text };
}
