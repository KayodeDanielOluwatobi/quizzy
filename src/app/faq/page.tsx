"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon, Cancel01Icon } from "@hugeicons/core-free-icons";
import { LegalBackButton } from "@/components/LegalBackButton";
import {
  APP_NAME,
  SUPPORT_WHATSAPP_NUMBER,
  buildWhatsAppRequestUrl,
} from "@/lib/brand";

type FaqCategory =
  | "All"
  | "Getting Started"
  | "Courses & Study"
  | "Offline & Sync"
  | "Sability Pro"
  | "Account & Privacy";

interface FaqItem {
  id: string;
  category: Exclude<FaqCategory, "All">;
  question: string;
  answer: string;
}

const CATEGORIES: FaqCategory[] = [
  "All",
  "Getting Started",
  "Courses & Study",
  "Offline & Sync",
  "Sability Pro",
  "Account & Privacy",
];

const FAQ_ITEMS: FaqItem[] = [
  {
    id: "what-is-sability",
    category: "Getting Started",
    question: `What is ${APP_NAME}?`,
    answer: `${APP_NAME} is a focused study and exam-practice app built for university students and exam-prep candidates. It combines course-specific practice questions, instant explanations, Timed Exam simulation, streaks, and curated study guides in one clean place.`,
  },
  {
    id: "sign-in-options",
    category: "Getting Started",
    question: "Can I sign up with email or only Google?",
    answer: `You can use either Google sign-in or your email address (password or magic sign-in link). If you first signed up with Google using a Gmail address, stick to Continue with Google or a magic link for that same email.`,
  },
  {
    id: "no-confirmation-email",
    category: "Getting Started",
    question: "I did not receive my confirmation email. What should I do?",
    answer: `First check your Spam or Promotions folder. Also remember: if that email is already linked to a Google sign-in account on ${APP_NAME}, use Continue with Google or request a magic sign-in link on the Sign in tab instead of creating a new account.`,
  },
  {
    id: "request-course",
    category: "Courses & Study",
    question: "My school or course is not listed yet. Can I request it?",
    answer: `Yes! Tap the WhatsApp support button inside the app (or use the button at the bottom of this page) and send your school, department, level, and course codes. You can also share links to lecture notes or past questions so we prioritize your pack faster.`,
  },
  {
    id: "tutor-vs-exam",
    category: "Courses & Study",
    question: "What is the difference between Tutor Mode and Timed Exam?",
    answer: `Tutor Mode reveals feedback and explanations right after each answer so you can learn as you go, plus lets you move freely between previous and next questions. Timed Exam simulates real test conditions with a countdown timer, a color-coded question map, and a full breakdown at the end.`,
  },
  {
    id: "streaks",
    category: "Courses & Study",
    question: "How does the daily streak work?",
    answer: `Answer at least one practice question each day to keep your streak alive. If you skip a full day without studying, the streak resets to zero automatically the next time you open ${APP_NAME}.`,
  },
  {
    id: "wrong-answer-key",
    category: "Courses & Study",
    question: "What if I spot a typo or wrong answer key in a question?",
    answer: `Use the report button on any question or message us directly on WhatsApp with the course code and question text. We verify corrections against standard textbooks and lecture notes and update the live bank quickly.`,
  },
  {
    id: "offline-mode",
    category: "Offline & Sync",
    question: `Can I study with ${APP_NAME} when my data runs out?`,
    answer: `Yes. Unlocked courses you have opened on Home are prefetched and cached securely on your device so Tutor Mode and Timed Exam sessions continue opening even with weak or no internet. Your completed scores and XP queue locally and sync automatically once you are back online.`,
  },
  {
    id: "pro-plans",
    category: "Sability Pro",
    question: `What comes with ${APP_NAME} Pro?`,
    answer: `${APP_NAME} Pro unlocks full access to premium course packs, ad-free studying, deeper topic study guides, and priority support. We offer flexible plans including our recommended 3-month package that covers a full semester.`,
  },
  {
    id: "change-school",
    category: "Account & Privacy",
    question: "How do I change my university, department, or level?",
    answer: `Tap your profile photo in the top-left corner, open Profile, then tap Edit profile. Changes take effect immediately and update the courses shown on your Home screen.`,
  },
  {
    id: "data-safety",
    category: "Account & Privacy",
    question: "Who can see my progress and profile?",
    answer: `Your study progress, streaks, email, and optional WhatsApp number are kept private to your account. Check our Privacy Policy in Settings for the full breakdown of how data is stored and protected.`,
  },
  {
    id: "delete-account",
    category: "Account & Privacy",
    question: "How do I permanently delete my account and data?",
    answer: `Open Profile, go to Settings, and tap Delete account at the bottom. Deletion permanently removes your profile, XP, streaks, quiz history, and attempts right away. You can also leave optional anonymous feedback to help us improve before confirming.`,
  },
];

export default function FaqPage() {
  const [selectedCategory, setSelectedCategory] = useState<FaqCategory>("All");
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(FAQ_ITEMS[0].id);

  const whatsAppUrl = buildWhatsAppRequestUrl({});

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FAQ_ITEMS.filter((item) => {
      if (selectedCategory !== "All" && item.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return `${item.question} ${item.answer} ${item.category}`
        .toLowerCase()
        .includes(q);
    });
  }, [selectedCategory, query]);

  return (
    <main className="min-h-[100dvh] bg-paper px-5 py-8 text-ink">
      <div className="mx-auto w-full max-w-2xl space-y-6 pb-10">
        <div className="flex items-center justify-between gap-3">
          <LegalBackButton />
          <span className="text-[11px] font-semibold text-muted-ink">FAQ</span>
        </div>

        <header className="space-y-2">
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink">
            Frequently Asked Questions
          </h1>
          <p className="text-sm text-muted-ink">
            Quick answers about courses, offline study, accounts, and {APP_NAME}{" "}
            Pro.
          </p>
        </header>

        {/* Search */}
        <div className="relative">
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted-ink"
          >
            <circle
              cx="11"
              cy="11"
              r="7"
              stroke="currentColor"
              strokeWidth="2.2"
            />
            <path
              d="m16.5 16.5 4 4"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </svg>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search questions..."
            aria-label="Search frequently asked questions"
            className="w-full rounded-full border border-hairline bg-surface-raised py-3 pr-10 pl-10.5 text-base font-medium text-ink placeholder:text-muted-ink focus:border-ink focus:outline-none sm:text-sm"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute top-1/2 right-3 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full bg-chip text-ink"
            >
              <HugeiconsIcon icon={Cancel01Icon} size={12} />
            </button>
          )}
        </div>

        {/* Category Filter Pills */}
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
          {CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`shrink-0 rounded-full border px-3.5 py-2 text-xs font-bold transition-colors ${
                  active
                    ? "border-ink bg-ink text-paper"
                    : "border-hairline bg-surface-raised text-ink/80 hover:border-ink/30"
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        {/* Accordion List */}
        <div className="space-y-2.5">
          {filteredItems.map((item) => {
            const isOpen = openId === item.id;
            return (
              <div
                key={item.id}
                data-squircle className="overflow-hidden rounded-[20px] border border-hairline bg-surface-raised"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenId(isOpen ? null : item.id)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                >
                  <div className="min-w-0 space-y-1">
                    <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-muted-ink">
                      {item.category}
                    </span>
                    <p className="text-sm font-bold leading-snug text-ink">
                      {item.question}
                    </p>
                  </div>
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-chip text-ink transition-transform duration-200 ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  >
                    <HugeiconsIcon icon={ArrowDown01Icon} size={15} />
                  </span>
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="border-t border-hairline px-5 py-3.5 text-sm leading-relaxed text-muted-ink">
                        {item.answer}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}

          {filteredItems.length === 0 && (
            <div data-squircle className="rounded-[20px] border border-hairline bg-surface-raised px-5 py-8 text-center">
              <p className="text-sm font-bold text-ink">No matching answers</p>
              <p className="mt-1 text-xs text-muted-ink">
                Try a different keyword or ask us directly on WhatsApp below.
              </p>
            </div>
          )}
        </div>

        {/* Contact CTA */}
        <section data-squircle className="space-y-3 rounded-[24px] border border-hairline bg-surface-raised p-6">
          <h2 className="font-display text-lg font-extrabold text-ink">
            Still have a question?
          </h2>
          <p className="text-sm text-muted-ink">
            Reach the {APP_NAME} team on WhatsApp (+{SUPPORT_WHATSAPP_NUMBER})
            for course requests, bug reports, or quick help.
          </p>
          <a
            href={whatsAppUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="accent-transition inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-xs font-extrabold text-on-accent shadow-xs"
          >
            Chat on WhatsApp
          </a>
        </section>
      </div>
    </main>
  );
}
