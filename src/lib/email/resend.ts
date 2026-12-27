export interface SendEmailInput {
  to: string | string[];
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  tags?: Array<{ name: string; value: string }>;
}

export interface SendEmailResult {
  ok: boolean;
  skipped?: boolean;
  id?: string;
  error?: string;
}

const DEFAULT_FROM = "Sability <noreply@sability.wattbaze.com>";

export function getResendConfig() {
  const apiKey = process.env.RESEND_API_KEY?.trim() || "";
  const from = process.env.EMAIL_FROM?.trim() || DEFAULT_FROM;
  return { apiKey, from };
}

export function isResendConfigured(): boolean {
  return Boolean(getResendConfig().apiKey);
}

export async function sendResendEmail(
  input: SendEmailInput
): Promise<SendEmailResult> {
  const { apiKey, from } = getResendConfig();
  if (!apiKey) {
    return {
      ok: false,
      skipped: true,
      error: "RESEND_API_KEY not configured",
    };
  }

  const recipients = Array.isArray(input.to) ? input.to : [input.to];
  const cleanedTo = recipients
    .map((addr) => addr.trim())
    .filter((addr) => addr.length > 0 && addr.includes("@"));

  if (cleanedTo.length === 0) {
    return {
      ok: false,
      skipped: true,
      error: "No valid recipient email",
    };
  }

  try {
    const body: Record<string, unknown> = {
      from,
      to: cleanedTo,
      subject: input.subject,
      html: input.html,
      text: input.text,
    };

    if (input.replyTo?.trim()) {
      body.reply_to = input.replyTo.trim();
    }
    if (input.tags && input.tags.length > 0) {
      body.tags = input.tags.slice(0, 10);
    }

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });

    const data = (await res.json().catch(() => null)) as {
      id?: string;
      message?: string;
      error?: string;
    } | null;

    if (!res.ok) {
      const msg = data?.message || data?.error || `HTTP ${res.status}`;
      return { ok: false, error: msg.slice(0, 300) };
    }

    return {
      ok: true,
      id: typeof data?.id === "string" ? data.id : undefined,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Resend request failed";
    return { ok: false, error: msg.slice(0, 300) };
  }
}
