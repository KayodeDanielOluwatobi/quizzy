"use client";

import {
  AE,
  AO,
  AU,
  BF,
  BJ,
  BW,
  CD,
  CI,
  CM,
  DE,
  DZ,
  EG,
  ET,
  GB,
  GH,
  GM,
  IE,
  KE,
  LR,
  MA,
  ML,
  MU,
  MW,
  MZ,
  NA,
  NE,
  NG,
  RW,
  SD,
  SL,
  SN,
  TG,
  TN,
  TZ,
  UG,
  US,
  ZA,
  ZM,
  ZW,
  type FlagComponent,
} from "country-flag-icons/react/3x2";

const FLAG_MAP: Record<string, FlagComponent> = {
  NG,
  GH,
  KE,
  ZA,
  CM,
  BJ,
  TG,
  CI,
  SN,
  SL,
  LR,
  GM,
  NE,
  BF,
  ML,
  EG,
  MA,
  DZ,
  TN,
  ET,
  UG,
  TZ,
  RW,
  ZW,
  ZM,
  BW,
  NA,
  MW,
  CD,
  AO,
  MZ,
  MU,
  SD,
  GB,
  US,
  IE,
  DE,
  AU,
  AE,
};

interface CountryFlagProps {
  iso: string;
  className?: string;
}

export function CountryFlag({
  iso,
  className = "h-[15px] w-[21px]",
}: CountryFlagProps) {
  const code = iso.toUpperCase();
  const Flag = FLAG_MAP[code];

  if (!Flag) {
    return (
      <span
        aria-hidden="true"
        className={`inline-flex shrink-0 items-center justify-center rounded-[3px] bg-chip text-[9px] font-bold text-muted-ink ring-1 ring-ink/10 ${className}`}
      >
        {code}
      </span>
    );
  }

  return (
    <Flag
      aria-hidden="true"
      className={`shrink-0 rounded-[3px] object-cover ring-1 ring-ink/10 ${className}`}
    />
  );
}
