"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { HugeiconsIcon } from "@hugeicons/react";
import { Alert02Icon, Loading03Icon } from "@hugeicons/core-free-icons";
import { supabase } from "@/lib/supabase";
import { BrandMark } from "@/components/BrandMark";

export default function AuthCallbackPage() {
  const router = useRouter();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function completeAuth() {
      try {
        const params = new URLSearchParams(window.location.search);
        const code = params.get("code");
        const errorDesc = params.get("error_description") || params.get("error");

        if (errorDesc) {
          if (active) setErrorMessage(errorDesc);
          return;
        }

        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) {
            if (active) setErrorMessage(error.message);
            return;
          }
        } else {
          await supabase.auth.getSession();
        }

        if (active) {
          router.replace("/");
        }
      } catch (err: unknown) {
        if (active) {
          setErrorMessage(
            err instanceof Error ? err.message : "Could not complete sign-in."
          );
        }
      }
    }

    completeAuth();
    return () => {
      active = false;
    };
  }, [router]);

  return (
    <main className="flex min-h-[100dvh] flex-col items-center justify-center bg-paper px-5 text-ink">
      <div data-squircle className="w-full max-w-sm rounded-[26px] border border-hairline bg-surface p-8 text-center shadow-sm">
        <div className="mb-6 flex justify-center">
          <BrandMark />
        </div>

        {errorMessage ? (
          <>
            <div className="mb-2 flex items-center justify-center gap-2 text-danger font-bold">
              <HugeiconsIcon icon={Alert02Icon} size={18} />
              <span>Sign-in couldn&apos;t finish</span>
            </div>
            <p className="mb-6 text-sm text-muted-ink">{errorMessage}</p>
            <button
              type="button"
              onClick={() => router.replace("/")}
              className="w-full rounded-full bg-accent py-3.5 text-sm font-bold text-on-accent"
            >
              Back to Sability
            </button>
          </>
        ) : (
          <>
            <div className="mb-2 flex items-center justify-center gap-2 font-bold text-ink">
              <HugeiconsIcon
                icon={Loading03Icon}
                size={18}
                className="animate-spin text-accent"
              />
              <span>Signing you in...</span>
            </div>
            <p className="text-xs text-muted-ink">
              Setting up your study workspace.
            </p>
          </>
        )}
      </div>
    </main>
  );
}
