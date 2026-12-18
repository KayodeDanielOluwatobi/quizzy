import Link from "next/link";
import { APP_NAME, SUPPORT_WHATSAPP_NUMBER } from "@/lib/brand";

export const metadata = {
  title: `Terms of Service · ${APP_NAME}`,
  description: `Terms of Service for ${APP_NAME}.`,
};

export default function TermsPage() {
  return (
    <main className="min-h-[100dvh] bg-paper px-5 py-8 text-ink">
      <div className="mx-auto w-full max-w-2xl space-y-6">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center rounded-full border border-hairline bg-surface-raised px-4 py-2 text-xs font-bold text-ink transition-colors hover:bg-chip"
          >
            Back to {APP_NAME}
          </Link>
          <span className="text-[11px] font-semibold text-muted-ink">
            Updated Dec 2026
          </span>
        </div>

        <header className="space-y-2">
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink">
            Terms of Service
          </h1>
          <p className="text-sm text-muted-ink">
            Please read these terms before using {APP_NAME} on web, PWA, iOS, or
            Android.
          </p>
        </header>

        <div className="space-y-5 rounded-[24px] border border-hairline bg-surface-raised p-6 text-sm leading-relaxed text-ink">
          <section className="space-y-1.5">
            <h2 className="font-display text-base font-extrabold">
              1. Acceptance of Terms
            </h2>
            <p className="text-muted-ink">
              By creating an account or accessing {APP_NAME}, you agree to these
              Terms of Service and our{" "}
              <Link href="/privacy" className="font-semibold text-ink underline">
                Privacy Policy
              </Link>
              . If you are under 18, you confirm that a parent or guardian has
              reviewed and approved your use of the app.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="font-display text-base font-extrabold">
              2. Academic Study Aid &amp; Non-Affiliation Disclaimer
            </h2>
            <p className="text-muted-ink">
              {APP_NAME} is an independent educational practice platform. We are
              not officially affiliated with, endorsed by, or an official portal
              of FUTA, JAMB, WAEC, NECO, or any university or examination body.
              Practice questions, AI explanations, and study overviews are meant
              for revision alongside your official lectures and syllabi.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="font-display text-base font-extrabold">
              3. Student Accounts
            </h2>
            <p className="text-muted-ink">
              You sign in with Google and are responsible for keeping your
              account secure. You may delete your account and all synced study
              records at any time from Settings or via our{" "}
              <Link href="/support" className="font-semibold text-ink underline">
                Help &amp; Data Deletion
              </Link>{" "}
              page.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="font-display text-base font-extrabold">
              4. Acceptable Use
            </h2>
            <p className="text-muted-ink">
              Do not scrape, redistribute, or resell {APP_NAME} question banks,
              attempt to bypass usage limits or paywalls, or submit abusive
              content in feedback or course requests.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="font-display text-base font-extrabold">
              5. Free Access, Subscriptions &amp; Availability
            </h2>
            <p className="text-muted-ink">
              Core study features are free to use, and optional premium features
              may be offered in the future with clear pricing shown before
              purchase. We work to keep cached questions available offline and
              online, though uptime and third-party AI responses cannot be
              guaranteed 100% of the time.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="font-display text-base font-extrabold">
              6. Contact
            </h2>
            <p className="text-muted-ink">
              Questions about these terms? Reach us via{" "}
              <Link href="/support" className="font-semibold text-ink underline">
                Support
              </Link>{" "}
              or WhatsApp at +{SUPPORT_WHATSAPP_NUMBER}.
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
