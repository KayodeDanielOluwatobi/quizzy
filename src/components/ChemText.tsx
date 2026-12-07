"use client";

import React from "react";

const TOKEN_REGEX =
  /(Cn\(H2O\)n|C3H3O3-|NADP\+|NAD\+|Mg2\+|Mn2\+|Fe2\+|Fe3\+|Ca2\+|Zn2\+|Cu2\+|K\+|H\+|PPi|Pi|COO-|OH-|delta G°'|delta G|<=>|->|\b(?:[A-Z][a-z]?\d*){2,}\b|\b[A-Z][a-z]?\d+\b)/g;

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

export function ChemText({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  if (!text) return null;
  const parts = text.split(TOKEN_REGEX);

  return (
    <span className={className}>
      {parts.map((part, idx) =>
        idx % 2 === 1 ? (
          renderToken(part, idx)
        ) : (
          <React.Fragment key={idx}>{part}</React.Fragment>
        )
      )}
    </span>
  );
}
