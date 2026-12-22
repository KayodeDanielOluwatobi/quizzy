"use client";

import React from "react";
import katex from "katex";

const MATH_REGEX =
  /\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)|(?<!\\)\$([^\s$](?:[^$]*[^\s$])?)\$(?!\d)/g;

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

function buildChemMathNodes(text: string): React.ReactNode[] {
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
