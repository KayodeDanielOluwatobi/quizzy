export interface ArenaSeedQuestion {
  text: string;
  mode: "type" | "mcq";
  options?: string[];
  acceptedAnswers: string[];
  explanation: string;
  durationSec?: number;
}

const GENERAL_KNOWLEDGE_BANK: ArenaSeedQuestion[] = [
  {
    text: "What is the capital city of Nigeria?",
    mode: "type",
    acceptedAnswers: ["abuja"],
    explanation: "Abuja became Nigeria's official capital in December 1991, replacing Lagos.",
    durationSec: 25,
  },
  {
    text: "What is the powerhouse of the cell?",
    mode: "type",
    acceptedAnswers: ["mitochondria", "mitochondrion"],
    explanation: "Mitochondria generate most of the cell's ATP through aerobic respiration.",
    durationSec: 25,
  },
  {
    text: "Which planet is known as the Red Planet?",
    mode: "mcq",
    options: ["Venus", "Mars", "Jupiter", "Mercury"],
    acceptedAnswers: ["B", "mars"],
    explanation: "Iron oxide dust on Mars gives the planet its reddish appearance.",
    durationSec: 20,
  },
  {
    text: "What is the chemical symbol for Gold?",
    mode: "type",
    acceptedAnswers: ["au"],
    explanation: "Au comes from the Latin word 'aurum', meaning shining dawn.",
    durationSec: 20,
  },
  {
    text: "Which gas makes up roughly 78% of Earth's atmosphere?",
    mode: "type",
    acceptedAnswers: ["nitrogen", "n2"],
    explanation: "Dry air is about 78% nitrogen, 21% oxygen, and 1% trace gases.",
    durationSec: 25,
  },
  {
    text: "Who wrote the classic novel 'Things Fall Apart'?",
    mode: "mcq",
    options: ["Wole Soyinka", "Chinua Achebe", "Chimamanda Adichie", "Cyprian Ekwensi"],
    acceptedAnswers: ["B", "chinua achebe", "achebe"],
    explanation: "Published in 1958 by Chinua Achebe, it is one of the most widely read African novels.",
    durationSec: 20,
  },
  {
    text: "How many continents are there on Earth?",
    mode: "type",
    acceptedAnswers: ["7", "seven"],
    explanation: "Earth has 7 continents: Africa, Antarctica, Asia, Europe, North America, Australia, and South America.",
    durationSec: 18,
  },
  {
    text: "Which organ pumps blood through the entire human body?",
    mode: "type",
    acceptedAnswers: ["heart"],
    explanation: "The heart is a muscular four-chambered organ that circulates blood continuously.",
    durationSec: 18,
  },
  {
    text: "What is the largest ocean on Earth?",
    mode: "mcq",
    options: ["Atlantic", "Indian", "Pacific", "Arctic"],
    acceptedAnswers: ["C", "pacific", "pacific ocean"],
    explanation: "The Pacific Ocean covers more than 30% of Earth's surface area.",
    durationSec: 20,
  },
  {
    text: "In what year did Nigeria gain independence?",
    mode: "type",
    acceptedAnswers: ["1960"],
    explanation: "Nigeria gained independence from British colonial rule on October 1, 1960.",
    durationSec: 20,
  },
  {
    text: "What is the hardest naturally occurring substance on Earth?",
    mode: "type",
    acceptedAnswers: ["diamond"],
    explanation: "Diamond ranks 10 on the Mohs hardness scale due to its tetrahedral carbon lattice.",
    durationSec: 22,
  },
  {
    text: "Which blood group is known as the universal red-cell donor?",
    mode: "mcq",
    options: ["AB+", "O-", "O+", "A-"],
    acceptedAnswers: ["B", "o-", "o negative"],
    explanation: "O negative red blood cells lack A, B, and Rh antigens.",
    durationSec: 20,
  },
];

const PHYSICS_LAB_BANK: ArenaSeedQuestion[] = [
  {
    text: "What is the SI unit of electrical resistance?",
    mode: "type",
    acceptedAnswers: ["ohm", "ohms"],
    explanation: "Resistance is measured in ohms (Ω), equal to volts per ampere.",
    durationSec: 22,
  },
  {
    text: "What is the SI unit of force?",
    mode: "type",
    acceptedAnswers: ["newton", "newtons", "n"],
    explanation: "One newton equals 1 kg·m/s², named after Sir Isaac Newton.",
    durationSec: 20,
  },
  {
    text: "Which instrument is used to measure electric current?",
    mode: "mcq",
    options: ["Voltmeter", "Ammeter", "Ohmmeter", "Barometer"],
    acceptedAnswers: ["B", "ammeter"],
    explanation: "An ammeter is connected in series in a circuit to measure current in amperes.",
    durationSec: 20,
  },
  {
    text: "What is the SI unit of frequency?",
    mode: "type",
    acceptedAnswers: ["hertz", "hz"],
    explanation: "Frequency counts cycles per second and is measured in hertz (Hz).",
    durationSec: 20,
  },
  {
    text: "Which type of wave requires a material medium to travel?",
    mode: "mcq",
    options: ["Light wave", "Radio wave", "Sound wave", "X-ray"],
    acceptedAnswers: ["C", "sound wave", "sound"],
    explanation: "Sound is a mechanical longitudinal wave; electromagnetic waves travel in a vacuum.",
    durationSec: 20,
  },
  {
    text: "What is the SI unit of power?",
    mode: "type",
    acceptedAnswers: ["watt", "watts", "w"],
    explanation: "Power is work done per unit time: 1 watt = 1 joule per second.",
    durationSec: 20,
  },
  {
    text: "Which mirror converges parallel light rays to a focal point?",
    mode: "type",
    acceptedAnswers: ["concave", "concave mirror"],
    explanation: "A concave mirror curves inward and acts as a converging mirror.",
    durationSec: 25,
  },
  {
    text: "At what temperature in Celsius does pure water boil at 1 atm?",
    mode: "type",
    acceptedAnswers: ["100", "100c"],
    explanation: "Standard boiling point of pure water at sea level is 100°C (373.15 K).",
    durationSec: 18,
  },
  {
    text: "What quantity is the product of mass and velocity?",
    mode: "mcq",
    options: ["Impulse", "Momentum", "Energy", "Acceleration"],
    acceptedAnswers: ["B", "momentum"],
    explanation: "Linear momentum p = mv is a vector quantity in kg·m/s.",
    durationSec: 20,
  },
  {
    text: "What is the SI unit of electric charge?",
    mode: "type",
    acceptedAnswers: ["coulomb", "coulombs", "c"],
    explanation: "One coulomb is the charge transported by 1 ampere in 1 second.",
    durationSec: 22,
  },
];

const CHEMISTRY_CLASH_BANK: ArenaSeedQuestion[] = [
  {
    text: "What is the chemical symbol for Sodium?",
    mode: "type",
    acceptedAnswers: ["na"],
    explanation: "Na comes from the Latin name 'natrium'.",
    durationSec: 20,
  },
  {
    text: "What is the pH of a strictly neutral aqueous solution at 25°C?",
    mode: "type",
    acceptedAnswers: ["7", "seven"],
    explanation: "Pure water has [H+] = [OH-] = 10^-7 M, giving pH 7.",
    durationSec: 18,
  },
  {
    text: "Which gas turns damp blue litmus paper red and dissolves to form carbonic acid?",
    mode: "mcq",
    options: ["Nitrogen", "Carbon dioxide", "Hydrogen", "Methane"],
    acceptedAnswers: ["B", "carbon dioxide", "co2"],
    explanation: "CO2 reacts with water to produce weak carbonic acid (H2CO3).",
    durationSec: 20,
  },
  {
    text: "What is the chemical symbol for Potassium?",
    mode: "type",
    acceptedAnswers: ["k"],
    explanation: "K derives from 'kalium', the Neo-Latin name for potassium.",
    durationSec: 20,
  },
  {
    text: "What type of bond involves the sharing of electron pairs between atoms?",
    mode: "type",
    acceptedAnswers: ["covalent", "covalent bond"],
    explanation: "Covalent bonds form when non-metal atoms share electrons to complete octets.",
    durationSec: 24,
  },
  {
    text: "What is the general formula of alkanes?",
    mode: "mcq",
    options: ["CnH2n", "CnH2n+2", "CnH2n-2", "CnHn"],
    acceptedAnswers: ["B", "cnh2n+2"],
    explanation: "Alkanes are saturated hydrocarbons following CnH2n+2.",
    durationSec: 20,
  },
  {
    text: "What subatomic particle carries a negative charge?",
    mode: "type",
    acceptedAnswers: ["electron", "electrons"],
    explanation: "Electrons orbit the nucleus and carry a charge of -1.6 × 10^-19 C.",
    durationSec: 18,
  },
  {
    text: "Which noble gas is commonly used in glowing bright red advertising signs?",
    mode: "type",
    acceptedAnswers: ["neon", "ne"],
    explanation: "Neon emits a distinctive bright red-orange glow when ionized.",
    durationSec: 22,
  },
  {
    text: "What is the oxidation number of oxygen in H2O?",
    mode: "mcq",
    options: ["+2", "-1", "-2", "0"],
    acceptedAnswers: ["C", "-2"],
    explanation: "In almost all compounds except peroxides, oxygen has oxidation state -2.",
    durationSec: 20,
  },
];

const ENGLISH_LEXIS_BANK: ArenaSeedQuestion[] = [
  {
    text: "Give a one-word synonym for 'enormous'.",
    mode: "type",
    acceptedAnswers: ["huge", "massive", "giant", "gigantic", "immense", "colossal", "vast"],
    explanation: "Huge, massive, immense, and gigantic all share the meaning 'very large'.",
    durationSec: 22,
  },
  {
    text: "What is the opposite (antonym) of 'benevolent'?",
    mode: "mcq",
    options: ["Kind", "Generous", "Malevolent", "Cheerful"],
    acceptedAnswers: ["C", "malevolent"],
    explanation: "Benevolent means well-meaning; malevolent means wishing harm.",
    durationSec: 20,
  },
  {
    text: "What is the plural form of 'criterion'?",
    mode: "type",
    acceptedAnswers: ["criteria"],
    explanation: "Criterion is singular; criteria is its Greek-derived plural.",
    durationSec: 22,
  },
  {
    text: "Choose the correctly spelt word.",
    mode: "mcq",
    options: ["Occurence", "Occurrence", "Ocurrence", "Occurrance"],
    acceptedAnswers: ["B", "occurrence"],
    explanation: "Occurrence has double 'c' and double 'r'.",
    durationSec: 20,
  },
  {
    text: "Give a one-word antonym for 'ancient'.",
    mode: "type",
    acceptedAnswers: ["modern", "new", "recent", "contemporary"],
    explanation: "Ancient means very old; modern or contemporary means current.",
    durationSec: 20,
  },
  {
    text: "What does the idiom 'hit the nail on the head' mean?",
    mode: "mcq",
    options: [
      "Cause trouble",
      "Describe something exactly right",
      "Work very slowly",
      "Make a loud noise",
    ],
    acceptedAnswers: ["B"],
    explanation: "It means to state the exact truth or identify the core point.",
    durationSec: 22,
  },
  {
    text: "What is the plural of 'phenomenon'?",
    mode: "type",
    acceptedAnswers: ["phenomena"],
    explanation: "Phenomenon is singular; phenomena is the plural form.",
    durationSec: 22,
  },
];

const BIOLOGY_SPRINT_BANK: ArenaSeedQuestion[] = [
  {
    text: "What green pigment traps sunlight for photosynthesis?",
    mode: "type",
    acceptedAnswers: ["chlorophyll"],
    explanation: "Chlorophyll inside chloroplasts absorbs blue and red light to power photosynthesis.",
    durationSec: 22,
  },
  {
    text: "Which organelle is responsible for protein synthesis?",
    mode: "type",
    acceptedAnswers: ["ribosome", "ribosomes"],
    explanation: "Ribosomes translate mRNA codons into polypeptide chains.",
    durationSec: 22,
  },
  {
    text: "What is the basic structural and functional unit of the kidney?",
    mode: "type",
    acceptedAnswers: ["nephron", "nephrons"],
    explanation: "Each human kidney contains roughly one million filtering nephrons.",
    durationSec: 24,
  },
  {
    text: "Which vitamin is produced when human skin is exposed to sunlight?",
    mode: "type",
    acceptedAnswers: ["vitamin d", "d", "cholecalciferol"],
    explanation: "UV-B light converts 7-dehydrocholesterol in the skin into vitamin D3.",
    durationSec: 22,
  },
  {
    text: "What is the liquid component of human blood called?",
    mode: "type",
    acceptedAnswers: ["plasma"],
    explanation: "Plasma makes up about 55% of blood volume and transports nutrients, hormones, and wastes.",
    durationSec: 22,
  },
  {
    text: "Which plant tissue transports water upward from roots to leaves?",
    mode: "type",
    acceptedAnswers: ["xylem"],
    explanation: "Xylem vessels carry water and dissolved minerals upward by transpiration pull.",
    durationSec: 22,
  },
  {
    text: "What type of cell division produces four haploid gametes?",
    mode: "type",
    acceptedAnswers: ["meiosis"],
    explanation: "Meiosis halves chromosome number from diploid (2n) to haploid (n).",
    durationSec: 24,
  },
];

const FUTA_BIOCHEM_BANK: ArenaSeedQuestion[] = [
  {
    text: "Which enzyme catalyzes the committed, rate-limiting step of glycolysis?",
    mode: "mcq",
    options: ["Hexokinase", "Phosphofructokinase-1", "Pyruvate kinase", "Aldolase"],
    acceptedAnswers: ["B", "pfk-1", "phosphofructokinase-1"],
    explanation: "PFK-1 converts fructose-6-phosphate to fructose-1,6-bisphosphate and is tightly regulated.",
    durationSec: 22,
  },
  {
    text: "Which amino acid lacks a chiral alpha-carbon?",
    mode: "mcq",
    options: ["Alanine", "Valine", "Glycine", "Serine"],
    acceptedAnswers: ["C", "glycine"],
    explanation: "Glycine has two hydrogen atoms attached to its alpha-carbon.",
    durationSec: 20,
  },
  {
    text: "Where does beta-oxidation of long-chain fatty acids primarily occur?",
    mode: "mcq",
    options: ["Cytosol", "Mitochondrial matrix", "Golgi apparatus", "Nucleus"],
    acceptedAnswers: ["B", "mitochondrial matrix"],
    explanation: "Long-chain fatty acids enter the mitochondrial matrix via the carnitine shuttle.",
    durationSec: 22,
  },
  {
    text: "Which enzyme is the rate-limiting step of cholesterol synthesis?",
    mode: "mcq",
    options: ["Acetyl-CoA carboxylase", "HMG-CoA reductase", "Lipoprotein lipase", "LCAT"],
    acceptedAnswers: ["B", "hmg-coa reductase"],
    explanation: "Statins competitively inhibit HMG-CoA reductase to lower LDL cholesterol.",
    durationSec: 22,
  },
  {
    text: "Which cycle detoxifies ammonia into urea mainly in the liver?",
    mode: "mcq",
    options: ["Cori cycle", "Urea cycle", "TCA cycle", "Pentose phosphate pathway"],
    acceptedAnswers: ["B", "urea cycle", "ornithine cycle"],
    explanation: "The urea (Krebs-Henseleit) cycle spans the mitochondrial matrix and cytosol of hepatocytes.",
    durationSec: 20,
  },
  {
    text: "Which ketone body is NOT converted back into fuel by extrahepatic tissues?",
    mode: "mcq",
    options: ["Acetoacetate", "Beta-hydroxybutyrate", "Acetone", "Acetoacetyl-CoA"],
    acceptedAnswers: ["C", "acetone"],
    explanation: "Acetone is volatile and is largely exhaled through the lungs.",
    durationSec: 22,
  },
  {
    text: "What is the rate-limiting enzyme of glycolysis?",
    mode: "type",
    acceptedAnswers: ["pfk-1", "pfk1", "phosphofructokinase-1", "phosphofructokinase 1", "phosphofructokinase"],
    explanation: "Phosphofructokinase-1 (PFK-1) converts fructose-6-phosphate to fructose-1,6-bisphosphate.",
    durationSec: 22,
  },
  {
    text: "What is the end product of aerobic glycolysis?",
    mode: "type",
    acceptedAnswers: ["pyruvate", "pyruvic acid"],
    explanation: "Each glucose molecule yields two molecules of pyruvate at the end of glycolysis.",
    durationSec: 20,
  },
  {
    text: "In which organelle does the urea cycle begin?",
    mode: "type",
    acceptedAnswers: ["mitochondria", "mitochondrion", "mitochondrial matrix"],
    explanation: "Carbamoyl phosphate synthetase I (CPS-I) operates inside the mitochondrial matrix.",
    durationSec: 22,
  },
  {
    text: "Which node is the primary pacemaker of the human heart?",
    mode: "type",
    acceptedAnswers: ["sa node", "sinoatrial node", "san"],
    explanation: "The sinoatrial (SA) node in the right atrium initiates each cardiac impulse.",
    durationSec: 20,
  },
  {
    text: "Which enzyme is deficient in classical phenylketonuria (PKU)?",
    mode: "type",
    acceptedAnswers: ["phenylalanine hydroxylase", "pah"],
    explanation: "Deficiency of phenylalanine hydroxylase blocks conversion of phenylalanine to tyrosine.",
    durationSec: 24,
  },
  {
    text: "What is the main nitrogen-transporting amino acid from muscle to liver in the glucose-alanine cycle?",
    mode: "type",
    acceptedAnswers: ["alanine"],
    explanation: "Skeletal muscle transfers amino groups to pyruvate to form alanine, which travels to the liver.",
    durationSec: 24,
  },
];

export const ARENA_BANKS: Record<string, ArenaSeedQuestion[]> = {
  "general-knowledge": GENERAL_KNOWLEDGE_BANK,
  "physics-lab": PHYSICS_LAB_BANK,
  "chemistry-clash": CHEMISTRY_CLASH_BANK,
  "english-lexis": ENGLISH_LEXIS_BANK,
  "biology-sprint": BIOLOGY_SPRINT_BANK,
  "futa-biochem": FUTA_BIOCHEM_BANK,
};

export function pickRandomArenaQuestion(
  slug: string,
  avoidText?: string | null,
  forceMode?: "type" | "mcq"
): ArenaSeedQuestion {
  const bank = ARENA_BANKS[slug] || GENERAL_KNOWLEDGE_BANK;
  const modePool = forceMode ? bank.filter((q) => q.mode === forceMode) : bank;
  const basePool = modePool.length > 0 ? modePool : bank;
  const pool = avoidText ? basePool.filter((q) => q.text !== avoidText) : basePool;
  const finalPool = pool.length > 0 ? pool : basePool;
  return finalPool[Math.floor(Math.random() * finalPool.length)];
}

export function getSoloMcqSeeds(slug: string): ArenaSeedQuestion[] {
  const bank = ARENA_BANKS[slug] || GENERAL_KNOWLEDGE_BANK;
  const mcqs = bank.filter(
    (q) => q.mode === "mcq" && Array.isArray(q.options) && q.options.length >= 2
  );
  if (mcqs.length > 0) return mcqs;
  return Object.values(ARENA_BANKS)
    .flat()
    .filter(
      (q) => q.mode === "mcq" && Array.isArray(q.options) && q.options.length >= 2
    );
}

/** "B. Mars" for MCQ rounds, "Abuja" for fast-type rounds. */
export function formatArenaAnswer(
  accepted: unknown,
  options: unknown,
  mode: string
): string {
  const first = Array.isArray(accepted) ? String(accepted[0] ?? "") : "";
  if (!first) return "see explanation";
  if (mode === "mcq" && Array.isArray(options)) {
    const index = ["A", "B", "C", "D"].indexOf(first.toUpperCase());
    if (index >= 0 && options[index] != null) {
      return `${first.toUpperCase()}. ${String(options[index])}`;
    }
  }
  return first.charAt(0).toUpperCase() + first.slice(1);
}

export function normalizeGuess(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9\s+\-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[] = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[n];
}

export function isArenaGuessCorrect(
  rawGuess: string,
  acceptedAnswers: string[],
  mode: "type" | "mcq"
): boolean {
  const guess = normalizeGuess(rawGuess);
  if (!guess) return false;

  for (const rawAns of acceptedAnswers) {
    const ans = normalizeGuess(rawAns);
    if (!ans) continue;
    if (guess === ans) return true;
    // Allow 1-letter typo tolerance only on longer fast-type words
    if (mode === "type" && ans.length >= 6 && Math.abs(guess.length - ans.length) <= 1) {
      if (levenshtein(guess, ans) <= 1) return true;
    }
  }
  return false;
}
