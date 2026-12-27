export interface SsceGradeInfo {
  grade: "A1" | "B2" | "B3" | "C4" | "C5" | "C6" | "D7" | "E8" | "F9";
  remark: string;
  colorClass: string;
}

export function calculateSsceGrade(pct: number): SsceGradeInfo {
  const safe = Number.isFinite(pct) ? Math.max(0, Math.min(100, pct)) : 0;
  if (safe >= 75) {
    return { grade: "A1", remark: "Excellent", colorClass: "bg-emerald-500 text-white" };
  }
  if (safe >= 70) {
    return { grade: "B2", remark: "Very Good", colorClass: "bg-emerald-500/85 text-white" };
  }
  if (safe >= 65) {
    return { grade: "B3", remark: "Good", colorClass: "bg-sky-500 text-white" };
  }
  if (safe >= 60) {
    return { grade: "C4", remark: "Credit", colorClass: "bg-accent text-on-accent" };
  }
  if (safe >= 55) {
    return { grade: "C5", remark: "Credit", colorClass: "bg-accent text-on-accent" };
  }
  if (safe >= 50) {
    return { grade: "C6", remark: "Credit", colorClass: "bg-amber-500 text-[#14130F]" };
  }
  if (safe >= 45) {
    return { grade: "D7", remark: "Pass", colorClass: "bg-amber-500/80 text-[#14130F]" };
  }
  if (safe >= 40) {
    return { grade: "E8", remark: "Pass", colorClass: "bg-orange-500 text-white" };
  }
  return { grade: "F9", remark: "Fail", colorClass: "bg-danger text-white" };
}

export interface SsceMarkingPoint {
  id: string;
  point: string;
  marks: number;
}

export interface SsceTheoryQuestion {
  id: string;
  subjectCode: string;
  topic: string;
  prompt: string;
  totalMarks: number;
  markingScheme: SsceMarkingPoint[];
}

export const SSCE_THEORY_BANK: Record<string, SsceTheoryQuestion[]> = {
  ENG: [
    {
      id: "eng-t1",
      subjectCode: "ENG",
      topic: "Formal Letter",
      prompt:
        "Write a letter to the Chairman of your Local Government Area complaining about the poor state of roads in your community and suggesting three practical ways to fix it.",
      totalMarks: 15,
      markingScheme: [
        { id: "eng-t1-a", point: "Includes two addresses (writer's and recipient's), date, formal salutation ('Dear Sir/Madam'), and underlined heading.", marks: 3 },
        { id: "eng-t1-b", point: "Clearly describes at least two specific effects of the bad roads on residents, transport, or trade.", marks: 4 },
        { id: "eng-t1-c", point: "Presents three practical, realistic solutions (drainage clearing, grading/patching, community partnership).", marks: 4 },
        { id: "eng-t1-d", point: "Maintains polite formal tone throughout (no slang or contractions) with accurate grammar and punctuation.", marks: 2 },
        { id: "eng-t1-e", point: "Ends with correct formal closing ('Yours faithfully', signature, full name).", marks: 2 },
      ],
    },
    {
      id: "eng-t2",
      subjectCode: "ENG",
      topic: "Summary Writing",
      prompt:
        "Outline four principles of writing a strong SSCE summary answer that earns full marks without lifting sentences verbatim from the passage.",
      totalMarks: 10,
      markingScheme: [
        { id: "eng-t2-a", point: "Answers must be written in concise, complete sentences rather than phrases or bullet fragments.", marks: 3 },
        { id: "eng-t2-b", point: "Avoid mindless lifting by paraphrasing ideas in your own words.", marks: 3 },
        { id: "eng-t2-c", point: "Omit unnecessary examples, repetitions, and extraneous details.", marks: 2 },
        { id: "eng-t2-d", point: "Ensure each sentence directly answers the exact question asked (no preamble).", marks: 2 },
      ],
    },
  ],
  MTH: [
    {
      id: "mth-t1",
      subjectCode: "MTH",
      topic: "Quadratic Equations",
      prompt:
        "Solve the quadratic equation 2x^2 - 7x + 3 = 0 by factorization, showing every intermediate step clearly.",
      totalMarks: 10,
      markingScheme: [
        { id: "mth-t1-a", point: "Identifies product a*c = 6 and two factors (-6 and -1) that sum to -7.", marks: 3 },
        { id: "mth-t1-b", point: "Rewrites equation as 2x^2 - 6x - x + 3 = 0 and factors by grouping: 2x(x - 3) - 1(x - 3) = 0.", marks: 3 },
        { id: "mth-t1-c", point: "Obtains factored form (2x - 1)(x - 3) = 0.", marks: 2 },
        { id: "mth-t1-d", point: "States both roots correctly: x = 1/2 or x = 3.", marks: 2 },
      ],
    },
    {
      id: "mth-t2",
      subjectCode: "MTH",
      topic: "Arithmetic Progression",
      prompt:
        "The 3rd term of an arithmetic progression (AP) is 11 and the 7th term is 23. Find (a) the common difference, (b) the first term, and (c) the sum of the first 10 terms.",
      totalMarks: 12,
      markingScheme: [
        { id: "mth-t2-a", point: "Sets up a + 2d = 11 and a + 6d = 23.", marks: 3 },
        { id: "mth-t2-b", point: "Eliminates a to find common difference d = 3.", marks: 3 },
        { id: "mth-t2-c", point: "Substitutes back to get first term a = 5.", marks: 2 },
        { id: "mth-t2-d", point: "Applies S_n = n/2 [2a + (n-1)d] to compute S_10 = 5(10 + 27) = 185.", marks: 4 },
      ],
    },
  ],
  PHY: [
    {
      id: "phy-t1",
      subjectCode: "PHY",
      topic: "Newton's Laws of Motion",
      prompt:
        "(a) State Newton's second law of motion. (b) A 4 kg mass accelerates from rest to 12 m/s in 3 seconds. Calculate the net force acting on it.",
      totalMarks: 10,
      markingScheme: [
        { id: "phy-t1-a", point: "States rate of change of momentum is directly proportional to applied force and occurs in its direction.", marks: 4 },
        { id: "phy-t1-b", point: "Calculates acceleration: a = (v - u) / t = (12 - 0) / 3 = 4 m/s^2.", marks: 3 },
        { id: "phy-t1-c", point: "Applies F = ma = 4 * 4 = 16 N with correct SI unit (N).", marks: 3 },
      ],
    },
    {
      id: "phy-t2",
      subjectCode: "PHY",
      topic: "Work, Energy & Power",
      prompt:
        "State the principle of conservation of mechanical energy and give two everyday examples showing conversion between potential and kinetic energy.",
      totalMarks: 10,
      markingScheme: [
        { id: "phy-t2-a", point: "States total mechanical energy (PE + KE) remains constant in an isolated/frictionless system.", marks: 4 },
        { id: "phy-t2-b", point: "Example 1 clearly explains PE <-> KE conversion (e.g., swinging pendulum or falling object).", marks: 3 },
        { id: "phy-t2-c", point: "Example 2 clearly explains PE <-> KE conversion (e.g., hydroelectric dam or roller coaster).", marks: 3 },
      ],
    },
  ],
  CHM: [
    {
      id: "chm-t1",
      subjectCode: "CHM",
      topic: "Electrolysis",
      prompt:
        "(a) Define electrolysis. (b) State two industrial applications of electrolysis. (c) Mention two factors that affect the selective discharge of ions.",
      totalMarks: 10,
      markingScheme: [
        { id: "chm-t1-a", point: "Defines electrolysis as chemical decomposition of a compound in molten or aqueous state by passing electric current.", marks: 4 },
        { id: "chm-t1-b", point: "Gives two valid industrial uses (e.g., extraction of aluminium, electroplating, purification of copper).", marks: 3 },
        { id: "chm-t1-c", point: "Lists two valid factors (position in electrochemical series, concentration of ions, nature of electrodes).", marks: 3 },
      ],
    },
    {
      id: "chm-t2",
      subjectCode: "CHM",
      topic: "Acids, Bases & Salts",
      prompt:
        "Distinguish between a strong acid and a weak acid using one example each, and describe one simple laboratory test to confirm a solution is acidic.",
      totalMarks: 10,
      markingScheme: [
        { id: "chm-t2-a", point: "Strong acid ionizes completely in water (e.g., HCl, H2SO4, HNO3).", marks: 3 },
        { id: "chm-t2-b", point: "Weak acid ionizes only partially in water (e.g., ethanoic acid CH3COOH, carbonic acid).", marks: 3 },
        { id: "chm-t2-c", point: "States a clear test and observation (blue litmus turns red, pH < 7, or effervescence with Na2CO3/CaCO3 releasing CO2).", marks: 4 },
      ],
    },
  ],
  BIO: [
    {
      id: "bio-t1",
      subjectCode: "BIO",
      topic: "Photosynthesis",
      prompt:
        "(a) Define photosynthesis and write a balanced chemical equation for it. (b) State three ways a green leaf is adapted for photosynthesis.",
      totalMarks: 10,
      markingScheme: [
        { id: "bio-t1-a", point: "Correctly defines photosynthesis as manufacturing glucose from CO2 and water using sunlight and chlorophyll.", marks: 2 },
        { id: "bio-t1-b", point: "Balanced equation: 6CO2 + 6H2O -> C6H12O6 + 6O2 (sunlight & chlorophyll over arrow).", marks: 3 },
        { id: "bio-t1-c", point: "Lists three valid leaf adaptations (broad flat lamina, stomata, thinness, veins/xylem, chlorophyll/palisade layer).", marks: 5 },
      ],
    },
    {
      id: "bio-t2",
      subjectCode: "BIO",
      topic: "Osmosis & Diffusion",
      prompt:
        "State three differences between osmosis and diffusion, and explain what happens to a red blood cell placed in distilled water.",
      totalMarks: 10,
      markingScheme: [
        { id: "bio-t2-a", point: "Mentions osmosis requires a semi-permeable membrane; diffusion does not.", marks: 2 },
        { id: "bio-t2-b", point: "Mentions osmosis involves only solvent (water) molecules; diffusion involves any fluid/gas/solute.", marks: 2 },
        { id: "bio-t2-c", point: "Mentions direction clearly (dilute to concentrated solution for osmosis vs high to low concentration for diffusion).", marks: 2 },
        { id: "bio-t2-d", point: "Explains water enters the RBC by osmosis (endosmosis), causing it to swell and burst (haemolysis).", marks: 4 },
      ],
    },
  ],
  ECO: [
    {
      id: "eco-t1",
      subjectCode: "ECO",
      topic: "Demand & Supply",
      prompt:
        "(a) State the law of demand. (b) Explain three factors (other than price) that can cause a shift in the demand curve for a commodity.",
      totalMarks: 10,
      markingScheme: [
        { id: "eco-t1-a", point: "States inverse relationship between price and quantity demanded, ceteris paribus.", marks: 3 },
        { id: "eco-t1-b", point: "Explains first non-price factor clearly (e.g., consumer income).", marks: 2 },
        { id: "eco-t1-c", point: "Explains second non-price factor clearly (e.g., price of substitutes or complements).", marks: 2 },
        { id: "eco-t1-d", point: "Explains third non-price factor clearly (e.g., taste/fashion, population size, expectations).", marks: 3 },
      ],
    },
    {
      id: "eco-t2",
      subjectCode: "ECO",
      topic: "Inflation",
      prompt:
        "Define inflation and outline four measures a central bank can use to control inflation in an economy.",
      totalMarks: 10,
      markingScheme: [
        { id: "eco-t2-a", point: "Defines inflation as a persistent/sustained rise in the general price level (fall in value of money).", marks: 2 },
        { id: "eco-t2-b", point: "Lists four valid monetary tools (raising bank/interest rate, open market sales, increasing reserve ratio, credit ceiling/moral suasion).", marks: 8 },
      ],
    },
  ],
  GOV: [
    {
      id: "gov-t1",
      subjectCode: "GOV",
      topic: "Separation of Powers",
      prompt:
        "Explain the principle of separation of powers and state three reasons why it is important in a democratic state.",
      totalMarks: 10,
      markingScheme: [
        { id: "gov-t1-a", point: "Defines division of government authority among legislature, executive, and judiciary with distinct personnel and functions.", marks: 4 },
        { id: "gov-t1-b", point: "States three clear benefits (prevents tyranny/dictatorship, protects citizens' rights, ensures checks and balances, improves efficiency).", marks: 6 },
      ],
    },
  ],
  COM: [
    {
      id: "com-t1",
      subjectCode: "COM",
      topic: "Functions of Money",
      prompt:
        "Define trade by barter and explain four qualities of good money that solved the problems of barter.",
      totalMarks: 10,
      markingScheme: [
        { id: "com-t1-a", point: "Defines barter as direct exchange of goods for goods without using money.", marks: 2 },
        { id: "com-t1-b", point: "Explains four valid qualities (general acceptability, divisibility, durability, portability, homogeneity, scarcity).", marks: 8 },
      ],
    },
  ],
  ACC: [
    {
      id: "acc-t1",
      subjectCode: "ACC",
      topic: "Trial Balance",
      prompt:
        "State three uses of a trial balance and explain two errors that will NOT affect the agreement of a trial balance.",
      totalMarks: 10,
      markingScheme: [
        { id: "acc-t1-a", point: "Lists three valid uses (checks arithmetical accuracy, helps prepare final accounts, summarizes ledger balances).", marks: 4 },
        { id: "acc-t1-b", point: "Explains two valid errors (omission, commission, principle, original entry, reversal of entries, compensating error).", marks: 6 },
      ],
    },
  ],
  LIT: [
    {
      id: "lit-t1",
      subjectCode: "LIT",
      topic: "Poetic Devices",
      prompt:
        "Define and give one clear example of each of the following literary devices: (a) Metaphor, (b) Irony, (c) Personification.",
      totalMarks: 10,
      markingScheme: [
        { id: "lit-t1-a", point: "Defines metaphor as direct comparison without 'like' or 'as' + valid example.", marks: 3 },
        { id: "lit-t1-b", point: "Defines irony (contrast between expectation/saying and reality) + valid example.", marks: 4 },
        { id: "lit-t1-c", point: "Defines personification (giving human traits to non-human objects) + valid example.", marks: 3 },
      ],
    },
  ],
  GEO: [
    {
      id: "geo-t1",
      subjectCode: "GEO",
      topic: "Weathering & Erosion",
      prompt:
        "Distinguish between weathering and erosion, and explain three factors that influence the rate of weathering.",
      totalMarks: 10,
      markingScheme: [
        { id: "geo-t1-a", point: "Explains weathering breaks down rocks in situ while erosion involves transport/removal by wind, water, or ice.", marks: 4 },
        { id: "geo-t1-b", point: "Explains three factors (climate/rainfall/temperature, rock type/mineral composition, slope/relief, vegetation/time).", marks: 6 },
      ],
    },
  ],
  CRS: [
    {
      id: "crs-t1",
      subjectCode: "CRS",
      topic: "Leadership & Obedience",
      prompt:
        "Outline three qualities of good leadership demonstrated by Joseph in Egypt and state two lessons Nigerian youths can learn from his life.",
      totalMarks: 10,
      markingScheme: [
        { id: "crs-t1-a", point: "Lists three qualities (integrity/fear of God, wisdom/foresight, forgiveness, faithfulness in service).", marks: 6 },
        { id: "crs-t1-b", point: "States two practical lessons (perseverance in hardship, resisting temptation, serving honestly).", marks: 4 },
      ],
    },
  ],
};

export function getTheoryQuestionsForSubject(code: string): SsceTheoryQuestion[] {
  const upper = code.toUpperCase();
  return SSCE_THEORY_BANK[upper] || SSCE_THEORY_BANK.ENG;
}
