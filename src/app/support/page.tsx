import Link from "next/link";
import { LegalBackButton } from "@/components/LegalBackButton";
import {
  APP_NAME,
  SUPPORT_WHATSAPP_NUMBER,
  buildWhatsAppRequestUrl,
} from "@/lib/brand";

export const metadata = {
  title: `Support & Data Deletion · ${APP_NAME}`,
  description: `Help, contact details, and account deletion instructions for ${APP_NAME}.`,
};

export default function SupportPage() {
  const whatsAppSupportUrl = buildWhatsAppRequestUrl({});

  return (
    <main className="min-h-[100dvh] bg-paper px-5 py-8 text-ink">
      <div className="mx-auto w-full max-w-2xl space-y-6">
        <div className="flex items-center justify-between gap-3">
          <LegalBackButton />
          <span className="text-[11px] font-semibold text-muted-ink">
            Support Center
          </span>
        </div>

        <header className="space-y-2">
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink">
            Help &amp; Support
          </h1>
          <p className="text-sm text-muted-ink">
            Need a new course added, found a wrong answer key, or want to manage
            your data? Reach us directly below.
          </p>
        </header>

        <section data-squircle className="rounded-[24px] border border-hairline bg-surface-raised p-6 space-y-4">
          <h2 className="font-display text-lg font-extrabold text-ink">
            Direct Contact
          </h2>
          <p className="text-sm text-muted-ink">
            Message the {APP_NAME} team directly on WhatsApp (+
            {SUPPORT_WHATSAPP_NUMBER}) for course requests, bug reports, or
            account assistance.
          </p>
          <a
            href={whatsAppSupportUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="accent-transition inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-xs font-extrabold text-on-accent shadow-xs"
          >
            Chat on WhatsApp
          </a>
        </section>

        <section data-squircle className="rounded-[24px] border border-hairline bg-surface-raised p-6 space-y-3">
          <h2 className="font-display text-lg font-extrabold text-ink">
            Account &amp; Data Deletion
          </h2>
          <p className="text-sm leading-relaxed text-muted-ink">
            You can permanently delete your {APP_NAME} account and associated
            database records (profile, question attempts, quiz history, and exam
            reminders) in either of two ways:
          </p>
          <ol className="list-decimal space-y-1.5 pl-5 text-sm text-muted-ink">
            <li>
              <strong>In the app:</strong> Open{" "}
              <strong>Profile &rarr; Settings &rarr; Delete account</strong> to
              erase your account immediately.
            </li>
            <li>
              <strong>Via WhatsApp request:</strong> Message us at +
              {SUPPORT_WHATSAPP_NUMBER} with your signed-in Google email address
              and ask for account deletion; we will remove your data within 48
              hours.
            </li>
          </ol>
        </section>

        <section data-squircle className="rounded-[24px] border border-hairline bg-surface-raised p-6 space-y-2.5 text-sm">
          <h2 className="font-display text-lg font-extrabold text-ink">
            Quick Answers
          </h2>
          <p className="text-muted-ink">
            <strong>Offline study:</strong> Courses you view on Home are cached
            locally on your device so Tutor and Exam sessions still open when
            your network drops. Completed scores sync back automatically once
            you reconnect.
          </p>
          <p className="text-muted-ink">
            <strong>Wrong school or department:</strong> Open{" "}
            <strong>Profile &rarr; Edit profile</strong> anytime to update your
            details.
          </p>
          <div className="pt-2">
            <Link
              href="/faq"
              className="inline-flex items-center rounded-full border border-hairline bg-paper px-4 py-2 text-xs font-bold text-ink transition-colors hover:border-ink/30"
            >
              Browse full FAQ
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
