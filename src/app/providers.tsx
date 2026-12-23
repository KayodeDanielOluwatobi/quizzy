"use client";

import { MotionConfig } from "framer-motion";
import { AuthProvider } from "@/components/AuthProvider";
import { PwaRegistrar } from "@/components/PwaRegistrar";
import { SquircleEngine } from "@/components/SquircleEngine";
// Temporary font lab (disabled): re-enable to compare display fonts again.
// import { DisplayFontSwitcher } from "@/components/dev/DisplayFontSwitcher";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <PwaRegistrar />
      <AuthProvider>
        {children}
        <SquircleEngine />
        {/* <DisplayFontSwitcher /> */}
      </AuthProvider>
    </MotionConfig>
  );
}
