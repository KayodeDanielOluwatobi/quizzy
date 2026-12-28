"use client";

import React from "react";
import katex from "katex";

const MATH_REGEX =
  /\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)|(?<!\\)\$([^\s$](?:[^$]*[^\s$])?)\$/g;

function preprocessMathText(raw: string): string {
  if (!raw) return raw;
  let s = raw;

  // Map Unicode superscript digits in orbital strings like 2p⁵ -> 2p^{5}
  const supMap: Record<string, string> = {
    "⁰": "0",
    "¹": "1",
    "²": "2",
    "³": "3",
    "⁴": "4",
    "⁵": "5",
    "⁶": "6",
    "⁷": "7",
    "⁸": "8",
    "⁹": "9",
  };
  s = s.replace(
    /([spdf])([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/gi,
    (_, orb: string, digits: string) =>
      `${orb}^{${Array.from(digits).map((d) => supMap[d] || d).join("")}}`
  );

  // Repair electron configuration strings split across $ signs like 1$s^{2}$2$s^{2}$2p^{5}
  if (/\$[spdf]\^\{/i.test(s) || /\d\$[spdf]\^/i.test(s)) {
    s = s.replace(/\b(\d)\$([spdf]\^\{?\d+\}?)\$/gi, (_, d: string, orb: string) => `$${d}${orb}$`);
    s = s.replace(
      /\b(\d)([spdf]\^\{?\d+\}?)(?!\$)/gi,
      (full, d: string, orb: string, off: number, str: string) => {
        // Skip if already inside a $...$ pair (odd number of $ before off)
        const before = str.slice(0, off);
        const dollars = (before.match(/(?<!\\)\$/g) || []).length;
        return dollars % 2 === 1 ? full : `$${d}${orb}$`;
      }
    );
  }

  // Merge adjacent inline math blocks like $1s^{2}$$2s^{2}$ into $1s^{2}2s^{2}$
  let prev = "";
  while (s !== prev) {
    prev = s;
    s = s.replace(
      /(?<!\\)\$([^$\n]{1,80})\$\s*\$([^$\n]{1,80})\$/g,
      (full, a: string, b: string) => {
        if (/^\\frac/.test(a.trim()) || /^\\frac/.test(b.trim())) return full;
        return `$${a}${b}$`;
      }
    );
  }

  // Absorb trailing bare orbital continuations right after $...$
  s = s.replace(
    /\$([^$\n]+)\$(\s*(?:[0-9][spdf](?:\^\{?\d+\}?)?)+)/gi,
    (_, a: string, b: string) => `$${a}${b}$`
  );

  // Repair $\log_{x}$32 -> $\log_{x} 32$, $\log_{√2}$4 -> $\log_{\sqrt{2}} 4$, and log1/2 16 -> $\log_{\frac{1}{2}} 16$
  s = s.replace(/\$(\\log_\{[^}]+\})\$\s*(\d+)/g, (_, logExpr: string, num: string) => `$${logExpr} ${num}$`);
  s = s.replace(
    /\blog(\d+)\/(\d+)\b/gi,
    (_, n: string, d: string) => `$\\log_{\\frac{${n}}{${d}}}$`
  );

  // Strip empty {} artifacts left by some MathML conversions (e.g. (343{}) -> (343))
  s = s.replace(/\{\}/g, "");

  // Expand inline $...$ across adjacent pure math fragments so expressions share one KaTeX font.
  s = s.replace(
    /(?<![A-Za-z])([A-Za-z0-9()+\-−=*/×÷]{1,12})\s*\$([^$\n]{1,80})\$(?!\w)/g,
    (full, before: string, expr: string) => {
      if (
        /[+\-−=*/×÷^(]/.test(before) ||
        (/^[A-Za-z]{1,2}$/.test(before) && /^[\^_+\-=*/×÷]/.test(expr))
      ) {
        return `$${before}${expr}$`;
      }
      return full;
    }
  );
  s = s.replace(
    /\$([^$\n]{1,80})\$([A-Za-z0-9()+\-−=*/×÷\s]{1,28})(?=$|[\s,.;:?!])/g,
    (full, expr: string, after: string) => {
      const trimmed = after.trimEnd();
      if (!trimmed) return full;
      if (
        /^(?:\s*[+\-−=*/×÷),]+|\s*\^[0-9a-z{}-]+)/.test(trimmed) &&
        !/\b(?:and|or|the|of|is|in|to|with|for|by|from|that|are|if|as|at|on|find|simplify|evaluate|respect)\b/i.test(
          trimmed
        ) &&
        /^[+\-−=*/×÷(),0-9a-zA-Z\s^]+$/.test(trimmed)
      ) {
        const words = trimmed.match(/[A-Za-z]{2,}/g) || [];
        if (words.every((w) => /^(?:mn|pq|ab|xy|dx|dy|sin|cos|tan|log|ln|sec|csc|cot)$/i.test(w))) {
          const trail = after.slice(trimmed.length);
          return `$${expr}${trimmed}$${trail}`;
        }
      }
      return full;
    }
  );

  // Convert standalone numeric fractions like 2/3, 6/7, 8/33 outside existing $...$ and URLs/dates.
  const segs = s.split(/(\$[^$]+\$)/g);
  s = segs
    .map((seg, i) => {
      if (i % 2 === 1) return seg;
      return seg.replace(
        /(?<![A-Za-z0-9/])(\d{1,3})\/(\d{1,3})(?![A-Za-z0-9/])/g,
        (full, num: string, den: string, off: number, str: string) => {
          const around = str.slice(Math.max(0, off - 6), off + full.length + 6);
          if (/https?:|www\./i.test(around)) return full;
          if (/Q\s*\d+\/\d+/i.test(around) || /page/i.test(around)) return full;
          return `$\\frac{${num}}{${den}}$`;
        }
      );
    })
    .join("");

  // Final pass: strip any stray trailing/leading double dollars created inside a single inline expression
  return s.replace(/\{\}/g, "");
}

const TOKEN_REGEX =
  /(Cn\(H2O\)n|C3H3O3-|NADP\+|NAD\+|Mg2\+|Mn2\+|Fe2\+|Fe3\+|Ca2\+|Zn2\+|Cu2\+|K\+|H\+|PPi|Pi|COO-|OH-|delta G°'|delta G|<=>|->|log\d+|[A-Za-z0-9)]\^(?:-?\d+|[a-z])|\b(?:[A-Z][a-z]?\d*){2,}\b|\b[A-Z][a-z]?\d+\b)/g;

const FORMULA_PART_REGEX = /([A-Z][a-z]?)(\d*)/g;

function renderGeneralFormula(formula: string, key: number): React.ReactNode {
  const nodes: React.ReactNode[] = [];
  let idx = 0;
  let match: RegExpExecArray | null;
  FORMULA_PART_REGEX.lastIndex = 0;

  while ((match = FORMULA_PART_REGEX.exec(formula)) !== null) {
    const [, elem, count] = match;
    if (!elem) continue;
    nodes.push(
      <React.Fragment key={`${key}-${idx++}`}>
        {elem}
        {count ? <sub>{count}</sub> : null}
      </React.Fragment>
    );
  }

  return <span key={key}>{nodes}</span>;
}

function renderToken(token: string, key: number): React.ReactNode {
  switch (token) {
    case "Cn(H2O)n":
      return (
        <span key={key}>
          C<sub>n</sub>(H<sub>2</sub>O)<sub>n</sub>
        </span>
      );
    case "C3H3O3-":
      return (
        <span key={key}>
          C<sub>3</sub>H<sub>3</sub>O<sub>3</sub>
          <sup>&minus;</sup>
        </span>
      );
    case "COO-":
      return (
        <span key={key}>
          COO<sup>&minus;</sup>
        </span>
      );
    case "OH-":
      return (
        <span key={key}>
          OH<sup>&minus;</sup>
        </span>
      );
    case "NADP+":
      return (
        <span key={key}>
          NADP<sup>+</sup>
        </span>
      );
    case "NAD+":
      return (
        <span key={key}>
          NAD<sup>+</sup>
        </span>
      );
    case "Mg2+":
      return (
        <span key={key}>
          Mg<sup>2+</sup>
        </span>
      );
    case "Mn2+":
      return (
        <span key={key}>
          Mn<sup>2+</sup>
        </span>
      );
    case "Fe2+":
      return (
        <span key={key}>
          Fe<sup>2+</sup>
        </span>
      );
    case "Fe3+":
      return (
        <span key={key}>
          Fe<sup>3+</sup>
        </span>
      );
    case "Ca2+":
      return (
        <span key={key}>
          Ca<sup>2+</sup>
        </span>
      );
    case "Zn2+":
      return (
        <span key={key}>
          Zn<sup>2+</sup>
        </span>
      );
    case "Cu2+":
      return (
        <span key={key}>
          Cu<sup>2+</sup>
        </span>
      );
    case "K+":
      return (
        <span key={key}>
          K<sup>+</sup>
        </span>
      );
    case "H+":
      return (
        <span key={key}>
          H<sup>+</sup>
        </span>
      );
    case "PPi":
      return (
        <span key={key}>
          PP<sub>i</sub>
        </span>
      );
    case "Pi":
      return (
        <span key={key}>
          P<sub>i</sub>
        </span>
      );
    case "delta G°'":
      return (
        <span key={key}>
          &Delta;G&deg;&prime;
        </span>
      );
    case "delta G":
      return <span key={key}>&Delta;G</span>;
    case "<=>":
      return <span key={key}>&#8652;</span>;
    case "->":
      return <span key={key}>&rarr;</span>;
    default:
      if (/^log\d+$/i.test(token)) {
        return (
          <span key={key} className="math-expr">
            log<sub>{token.slice(3)}</sub>
          </span>
        );
      }
      if (token.includes("^")) {
        const [base, exp] = token.split("^");
        return (
          <span key={key} className="math-expr">
            {base}
            <sup>{exp}</sup>
          </span>
        );
      }
      if (
        /\d/.test(token) &&
        !/^(G6P|F6P|G1P|R5P|E4P|F1P|Q\d+[a-z]?|C\d+|BCH|EEE|MTH|GET|ANA)$/i.test(
          token
        )
      ) {
        return renderGeneralFormula(token, key);
      }
      return token;
  }
}

function renderChemSegment(
  segment: string,
  keyPrefix: string
): React.ReactNode {
  if (!segment) return null;
  const cleaned = segment.replace(/\\\$/g, "$");
  const parts = cleaned.split(TOKEN_REGEX);

  return (
    <React.Fragment key={keyPrefix}>
      {parts.map((part, idx) =>
        idx % 2 === 1 ? (
          renderToken(part, idx)
        ) : (
          <React.Fragment key={`${keyPrefix}-${idx}`}>{part}</React.Fragment>
        )
      )}
    </React.Fragment>
  );
}

function repairEscapedLatex(expr: string): string {
  return expr
    .replace(/\{\}/g, "")
    .replace(/√\s*(\([^)]+\)|[A-Za-z0-9]+)/g, "\\sqrt{$1}")
    .replace(/×/g, "\\times ")
    .replace(/÷/g, "\\div ")
    .replace(/−/g, "-")
    .replace(/∫/g, "\\int ")
    .replace(
      /\t(imes|ext(?:bf|it|rm|sf|tt)?|heta|au|an\b|o\b|riangle|ilde|op\b|iny\b|frac)/g,
      "\\t$1"
    )
    .replace(/\f(rac|orall|lat)/g, "\\f$1")
    .replace(/\x08(eta|egin|ar\b|inom|oldsymbol|f\b|ig[glmr]?|ullet)/g, "\\b$1")
    .replace(/\r(ight|ho|m\b|ef|angle)/g, "\\r$1")
    .replace(/\n(eq|ot\b|abla|u\b|i\b|less|gtr)/g, "\\n$1")
    .replace(
      /(?<!\\)(?<![A-Za-z])(mathrm|mathbf|mathit|mathsf|mathtt|text(?:bf|it|rm|sf|tt)?|cdot|times|div|pm|mp|approx|equiv|leq|geq|neq|propto|infty|alpha|beta|gamma|delta|epsilon|zeta|eta|theta|iota|kappa|lambda|mu|nu|xi|pi|rho|sigma|tau|phi|chi|psi|omega|Delta|Gamma|Theta|Lambda|Sigma|Phi|Psi|Omega|frac|dfrac|sqrt|left|right|rightarrow|leftarrow|leftrightarrow|rightleftharpoons|log|ln)(?![a-z])/g,
      "\\$1"
    );
}

function renderMathSegment(
  expr: string,
  displayMode: boolean,
  key: string
): React.ReactNode {
  try {
    const repaired = repairEscapedLatex(expr).trim();
    const html = katex.renderToString(repaired, {
      displayMode,
      throwOnError: false,
      strict: false,
      trust: false,
    });
    return (
      <span
        key={key}
        className={
          displayMode
            ? "my-1.5 block overflow-x-auto py-0.5"
            : "inline-block align-baseline"
        }
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  } catch {
    return <React.Fragment key={key}>{expr}</React.Fragment>;
  }
}

function buildChemMathNodes(rawText: string): React.ReactNode[] {
  const text = preprocessMathText(rawText);
  const nodes: React.ReactNode[] = [];
  let lastIdx = 0;
  let matchIdx = 0;
  const regex = new RegExp(MATH_REGEX.source, "g");
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIdx) {
      nodes.push(
        renderChemSegment(
          text.slice(lastIdx, match.index),
          `chem-${matchIdx++}`
        )
      );
    }

    const displayExpr = match[1] ?? match[2];
    const inlineExpr = match[3] ?? match[4];
    if (displayExpr !== undefined) {
      nodes.push(renderMathSegment(displayExpr, true, `math-${matchIdx++}`));
    } else if (inlineExpr !== undefined) {
      nodes.push(renderMathSegment(inlineExpr, false, `math-${matchIdx++}`));
    }

    lastIdx = match.index + match[0].length;
  }

  if (lastIdx < text.length) {
    nodes.push(renderChemSegment(text.slice(lastIdx), `chem-${matchIdx++}`));
  }

  return nodes;
}

export function ChemText({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  if (!text) return null;
  return <span className={className}>{buildChemMathNodes(text)}</span>;
}
