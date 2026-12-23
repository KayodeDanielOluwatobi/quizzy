"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { ArenaLobbyView } from "@/components/arenas/ArenaLobbyView";

export default function ArenasLobbyPage() {
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading && !user) router.replace("/");
  }, [loading, user, router]);

  return (
    <main className="min-h-[100dvh] bg-paper px-5 pt-4 pb-[max(4rem,env(safe-area-inset-bottom))] text-ink">
      <div className="mx-auto w-full max-w-md">
        <ArenaLobbyView showBackButton />
      </div>
    </main>
  );
}
