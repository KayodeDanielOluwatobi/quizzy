"use client";

import Image from "next/image";
import { motion } from "framer-motion";

export function FutaIllustration({ isFuta = true }: { isFuta?: boolean }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 260, damping: 26 }}
      data-squircle className="relative w-full overflow-hidden rounded-[24px] border border-hairline bg-[#F4F1EA] shadow-xs aspect-[4/3]"
    >
      <Image
        src="/illustrations/futa-gate.webp"
        alt={
          isFuta
            ? "Federal University of Technology Akure main gate illustration"
            : "University campus illustration"
        }
        fill
        priority
        sizes="(max-width: 480px) 100vw, 448px"
        className="select-none object-cover object-bottom -translate-x-[3%] scale-x-[1.06]"
        draggable={false}
      />
    </motion.div>
  );
}
