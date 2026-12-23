"use client";

interface CourseIconProps {
  icon?: string;
  deptBadge: string;
  alt: string;
  size?: "md" | "card" | "lg";
}

export function CourseIcon({
  icon,
  deptBadge,
  alt,
  size = "md",
}: CourseIconProps) {
  const frameClass =
    size === "lg"
      ? "h-[68px] w-[68px] rounded-[18px]"
      : size === "card"
        ? "h-16 w-16 rounded-[18px]"
        : "h-[60px] w-[60px] rounded-[16px]";

  const badgeTextClass = size === "md" ? "text-[13px]" : "text-sm";

  if (icon) {
    return (
      <div
        className={`flex shrink-0 items-center justify-center overflow-hidden border border-black/[0.07] bg-white p-0.5 dark:border-white/10 ${frameClass}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={icon}
          alt={alt}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-contain"
        />
      </div>
    );
  }

  return (
    <div
      className={`flex shrink-0 items-center justify-center bg-chip font-extrabold tracking-wide text-ink ${badgeTextClass} ${frameClass}`}
    >
      {deptBadge}
    </div>
  );
}
