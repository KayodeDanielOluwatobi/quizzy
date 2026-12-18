import Link from "next/link";
import { APP_NAME, SUPPORT_WHATSAPP_NUMBER } from "@/lib/brand";

export const metadata = {
  title: `Privacy Policy · ${APP_NAME}`,
  description: `How ${APP_NAME} handles and protects your data.`,
};

export default function PrivacyPage() {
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
            Privacy Policy
          </h1>
          <p className="text-sm text-muted-ink">
            How {APP_NAME} collects, stores, and protects your study data across
            web, PWA, iOS, and Android.
          </p>
        </header>

        <div className="space-y-5 rounded-[24px] border border-hairline bg-surface-raised p-6 text-sm leading-relaxed text-ink">
          <section className="space-y-1.5">
            <h2 className="font-display text-base font-extrabold">
              1. Information We Collect
            </h2>
            <p className="text-muted-ink">
              When you sign in with Google, we store your name, email address,
              avatar URL, and the study preferences you choose (school,
              department, level, exam targets, theme, and accent color). As you
              practice, we record your question attempts, quiz session scores,
              XP, daily streak, and any issue reports, screenshots, or course
              requests you choose to submit.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="font-display text-base font-extrabold">
              2. How We Use Your Data
            </h2>
            <p className="text-muted-ink">
              Your data is used solely to personalize your eligible courses,
              track your progress and streaks, generate downloadable PDF/image
              reports, and provide instant academic feedback. We never sell your
              personal data or show third-party ads.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="font-display text-base font-extrabold">
              3. Third-Party Services &amp; AI Processing
            </h2>
            <p className="text-muted-ink">
              Authentication and database storage are powered by Google Sign-In
              and Supabase. When you request an explanation or topic overview,
              the question text, your selected option, and your preferred name
              (without your email address) are processed by Groq and Google
              Gemini APIs. Study pages may also embed public metadata or media
              from YouTube and Wikimedia Commons.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="font-display text-base font-extrabold">
              4. Offline &amp; Local Device Storage
            </h2>
            <p className="text-muted-ink">
              To make practice work reliably on slow networks or offline,{" "}
              {APP_NAME} caches unlocked course question packs in IndexedDB and
              stores unfinished session state, pending attempt syncs, and theme
              preferences in local device storage. Clearing app storage or
              signing out clears session tokens.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="font-display text-base font-extrabold">
              5. Account &amp; Data Deletion
            </h2>
            <p className="text-muted-ink">
              You can permanently delete your {APP_NAME} account and all
              associated quiz attempts, sessions, and profile records anytime
              under <strong>Settings &rarr; Delete account</strong> inside the
              app, or request deletion on our{" "}
              <Link href="/support" className="font-semibold text-ink underline">
                Support &amp; Data Deletion
              </Link>{" "}
              page (WhatsApp +{SUPPORT_WHATSAPP_NUMBER}).
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
