"use client";

import React from "react";

const TOKEN_REGEX =
  /(Cn\(H2O\)n|C6H12O6|C3H3O3-|CH3|CH2|COO-|OH-|H2O2|H2O|CO2|O2|FADH2|NADP\+|NAD\+|Mg2\+|Mn2\+|Fe2\+|Fe3\+|Ca2\+|Zn2\+|Cu2\+|K\+|H\+|PPi|Pi|delta G°'|delta G|<=>|->)/g;

function renderToken(token: string, key: number): React.ReactNode {
  switch (token) {
    case "Cn(H2O)n":
      return (
        <span key={key}>
          C<sub>n</sub>(H<sub>2</sub>O)<sub>n</sub>
        </span>
      );
    case "C6H12O6":
      return (
        <span key={key}>
          C<sub>6</sub>H<sub>12</sub>O<sub>6</sub>
        </span>
      );
    case "C3H3O3-":
      return (
        <span key={key}>
          C<sub>3</sub>H<sub>3</sub>O<sub>3</sub>
          <sup>&minus;</sup>
        </span>
      );
    case "CH3":
      return (
        <span key={key}>
          CH<sub>3</sub>
        </span>
      );
    case "CH2":
      return (
        <span key={key}>
          CH<sub>2</sub>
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
    case "H2O2":
      return (
        <span key={key}>
          H<sub>2</sub>O<sub>2</sub>
        </span>
      );
    case "H2O":
      return (
        <span key={key}>
          H<sub>2</sub>O
        </span>
      );
    case "CO2":
      return (
        <span key={key}>
          CO<sub>2</sub>
        </span>
      );
    case "O2":
      return (
        <span key={key}>
          O<sub>2</sub>
        </span>
      );
    case "FADH2":
      return (
        <span key={key}>
          FADH<sub>2</sub>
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
