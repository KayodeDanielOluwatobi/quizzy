"use client";

interface CourseIconProps {
  icon?: string;
  deptBadge: string;
  alt: string;
  size?: "md" | "lg";
}

export function CourseIcon({
  icon,
  deptBadge,
  alt,
  size = "md",
}: CourseIconProps) {
  const frameClass =
    size === "lg"
      ? "h-14 w-14 rounded-[16px]"
      : "h-[52px] w-[52px] rounded-[14px]";

  if (icon) {
    return (
      <div
        className={`flex shrink-0 items-center justify-center overflow-hidden border border-black/10 bg-white p-1.5 shadow-xs ${frameClass}`}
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
      className={`flex shrink-0 items-center justify-center bg-chip text-xs font-extrabold tracking-wide text-ink ${frameClass}`}
    >
      {deptBadge}
    </div>
  );
}
