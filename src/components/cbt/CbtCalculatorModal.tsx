"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { motion, useReducedMotion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon } from "@hugeicons/core-free-icons";

type Op = "+" | "-" | "*" | "/" | null;

function formatNum(n: number): string {
  if (!Number.isFinite(n)) return "Error";
  const rounded = Math.round(n * 1e10) / 1e10;
  const s = String(rounded);
  return s.length > 14 ? rounded.toPrecision(10) : s;
}

function applyOp(a: number, b: number, op: Op): number {
  switch (op) {
    case "+":
      return a + b;
    case "-":
      return a - b;
    case "*":
      return a * b;
    case "/":
      return b === 0 ? NaN : a / b;
    default:
      return b;
  }
}

export function CbtCalculatorModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const reduceMotion = useReducedMotion();
  const [display, setDisplay] = useState("0");
  const [acc, setAcc] = useState<number | null>(null);
  const [op, setOp] = useState<Op>(null);
  const [resetNext, setResetNext] = useState(false);

  if (!open || typeof document === "undefined") return null;

  const inputDigit = (d: string) => {
    if (display === "Error" || resetNext) {
      setDisplay(d === "." ? "0." : d);
      setResetNext(false);
      return;
    }
    if (d === "." && display.includes(".")) return;
    if (display === "0" && d !== ".") {
      setDisplay(d);
    } else if (display.length < 14) {
      setDisplay(display + d);
    }
  };

  const handleOp = (nextOp: Exclude<Op, null>) => {
    const val = Number(display);
    if (!Number.isFinite(val)) {
      setDisplay("Error");
      setAcc(null);
      setOp(null);
      return;
    }
    if (acc != null && op && !resetNext) {
      const res = applyOp(acc, val, op);
      setDisplay(formatNum(res));
      setAcc(Number.isFinite(res) ? res : null);
    } else {
      setAcc(val);
    }
    setOp(nextOp);
    setResetNext(true);
  };

  const handleEquals = () => {
    if (acc == null || !op) return;
    const val = Number(display);
    const res = applyOp(acc, val, op);
    setDisplay(formatNum(res));
    setAcc(null);
    setOp(null);
    setResetNext(true);
  };

  const handleClear = () => {
    setDisplay("0");
    setAcc(null);
    setOp(null);
    setResetNext(false);
  };

  const handleBackspace = () => {
    if (resetNext || display === "Error") {
      setDisplay("0");
      setResetNext(false);
      return;
    }
    if (display.length <= 1 || (display.length === 2 && display.startsWith("-"))) {
      setDisplay("0");
    } else {
      setDisplay(display.slice(0, -1));
    }
  };

  const handleSqrt = () => {
    const val = Number(display);
    if (!Number.isFinite(val) || val < 0) {
      setDisplay("Error");
    } else {
      setDisplay(formatNum(Math.sqrt(val)));
    }
    setResetNext(true);
  };

  const handlePercent = () => {
    const val = Number(display);
    if (!Number.isFinite(val)) return;
    const next = acc != null ? (acc * val) / 100 : val / 100;
    setDisplay(formatNum(next));
    setResetNext(true);
  };

  const handleToggleSign = () => {
    if (display === "0" || display === "Error") return;
    setDisplay(display.startsWith("-") ? display.slice(1) : `-${display}`);
  };

  const opLabel = op === "*" ? "×" : op === "/" ? "÷" : op || "";

  const btnBase =
    "flex h-12 items-center justify-center rounded-[14px] font-display text-base font-extrabold transition-transform active:scale-95 select-none";
  const btnNum = `${btnBase} border border-hairline bg-surface-raised text-ink hover:bg-chip`;
  const btnFn = `${btnBase} border border-hairline bg-chip text-ink hover:bg-accent-tint`;
  const btnOp = `${btnBase} bg-ink text-paper`;

  return createPortal(
    <motion.div
      initial={reduceMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      onClick={onClose}
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="CBT Calculator"
    >
      <motion.div
        initial={reduceMotion ? false : { scale: 0.94, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        onClick={(e) => e.stopPropagation()}
        data-squircle
        className="w-full max-w-[300px] rounded-[24px] border border-hairline bg-paper p-4 shadow-2xl"
      >
        <div className="mb-3 flex items-center justify-between">
          <span className="font-display text-xs font-extrabold tracking-wide text-muted-ink uppercase">
            CBT Calculator
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close calculator"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-chip text-ink"
          >
            <HugeiconsIcon icon={Cancel01Icon} size={15} />
          </button>
        </div>

        <div className="mb-3 rounded-[16px] border border-hairline bg-surface-raised px-3.5 py-3 text-right">
          <p className="min-h-[16px] text-[11px] font-bold text-muted-ink tabular-nums">
            {acc != null && opLabel ? `${formatNum(acc)} ${opLabel}` : ""}
          </p>
          <p className="truncate font-display text-2xl font-extrabold text-ink tabular-nums">
            {display}
          </p>
        </div>

        <div className="grid grid-cols-4 gap-2">
          <button type="button" onClick={handleClear} className={btnFn}>
            C
          </button>
          <button type="button" onClick={handleBackspace} className={btnFn}>
            ⌫
          </button>
          <button type="button" onClick={handlePercent} className={btnFn}>
            %
          </button>
          <button type="button" onClick={() => handleOp("/")} className={btnOp}>
            ÷
          </button>

          <button type="button" onClick={handleSqrt} className={btnFn}>
            √
          </button>
          <button type="button" onClick={handleToggleSign} className={btnFn}>
            ±
          </button>
          <button type="button" onClick={() => inputDigit(".")} className={btnFn}>
            .
          </button>
          <button type="button" onClick={() => handleOp("*")} className={btnOp}>
            ×
          </button>

          {["7", "8", "9"].map((d) => (
            <button key={d} type="button" onClick={() => inputDigit(d)} className={btnNum}>
              {d}
            </button>
          ))}
          <button type="button" onClick={() => handleOp("-")} className={btnOp}>
            −
          </button>

          {["4", "5", "6"].map((d) => (
            <button key={d} type="button" onClick={() => inputDigit(d)} className={btnNum}>
              {d}
            </button>
          ))}
          <button type="button" onClick={() => handleOp("+")} className={btnOp}>
            +
          </button>

          {["1", "2", "3"].map((d) => (
            <button key={d} type="button" onClick={() => inputDigit(d)} className={btnNum}>
              {d}
            </button>
          ))}
          <button
            type="button"
            onClick={handleEquals}
            className="row-span-2 flex items-center justify-center rounded-[14px] bg-accent font-display text-lg font-extrabold text-on-accent active:scale-95"
          >
            =
          </button>

          <button
            type="button"
            onClick={() => inputDigit("0")}
            className={`${btnNum} col-span-2`}
          >
            0
          </button>
          <button type="button" onClick={() => inputDigit(".")} className={btnNum}>
            .
          </button>
        </div>
      </motion.div>
    </motion.div>,
    document.body
  );
}
