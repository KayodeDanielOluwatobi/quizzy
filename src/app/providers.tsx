"use client";

import { MotionConfig } from "framer-motion";
import { AuthProvider } from "@/components/AuthProvider";
import { PwaRegistrar } from "@/components/PwaRegistrar";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <PwaRegistrar />
      <AuthProvider>{children}</AuthProvider>
    </MotionConfig>
  );
}
