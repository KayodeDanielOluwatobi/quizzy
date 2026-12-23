export interface ArenaSeedQuestion {
  text: string;
  mode: "type" | "mcq";
  options?: [string, string, string, string];
  acceptedAnswers: string[];
  explanation: string;
  durationSec?: number;
  difficulty?: 1 | 2 | 3 | 4;
  imageUrl?: string;
}

const GENERAL_KNOWLEDGE_BANK: ArenaSeedQuestion[] = [
  // Fast-Type (20)
  { text: "Capital city of Nigeria?", mode: "type", acceptedAnswers: ["abuja"], explanation: "Abuja became Nigeria's capital in December 1991.", durationSec: 20 },
  { text: "Powerhouse of the cell?", mode: "type", acceptedAnswers: ["mitochondria", "mitochondrion"], explanation: "Mitochondria generate ATP through aerobic respiration.", durationSec: 20 },
  { text: "Chemical symbol for Gold?", mode: "type", acceptedAnswers: ["au"], explanation: "Au comes from the Latin word 'aurum'.", durationSec: 18 },
  { text: "Most abundant gas in air?", mode: "type", acceptedAnswers: ["nitrogen", "n2"], explanation: "Dry air is roughly 78% nitrogen.", durationSec: 20 },
  { text: "Number of continents on Earth?", mode: "type", acceptedAnswers: ["7", "seven"], explanation: "Earth has 7 continents.", durationSec: 16 },
  { text: "Organ that pumps blood?", mode: "type", acceptedAnswers: ["heart"], explanation: "The heart circulates blood throughout the body.", durationSec: 16 },
  { text: "Year Nigeria gained independence?", mode: "type", acceptedAnswers: ["1960"], explanation: "October 1, 1960.", durationSec: 18 },
  { text: "Hardest natural substance?", mode: "type", acceptedAnswers: ["diamond"], explanation: "Diamond ranks 10 on the Mohs scale.", durationSec: 18 },
  { text: "Nigeria's central bank abbreviation?", mode: "type", acceptedAnswers: ["cbn"], explanation: "Central Bank of Nigeria.", durationSec: 18 },
  { text: "Largest desert in Africa?", mode: "type", acceptedAnswers: ["sahara"], explanation: "The Sahara is the largest hot desert on Earth.", durationSec: 18 },
  { text: "Chemical symbol for Silver?", mode: "type", acceptedAnswers: ["ag"], explanation: "Ag comes from the Latin 'argentum'.", durationSec: 18 },
  { text: "Longest river in Africa?", mode: "type", acceptedAnswers: ["nile"], explanation: "The Nile flows northward through northeastern Africa.", durationSec: 18 },
  { text: "Nigeria's official currency?", mode: "type", acceptedAnswers: ["naira", "ngn"], explanation: "The Naira replaced the Nigerian pound in 1973.", durationSec: 16 },
  { text: "Smallest prime number?", mode: "type", acceptedAnswers: ["2", "two"], explanation: "2 is the only even prime number.", durationSec: 16 },
  { text: "Hottest planet in our solar system?", mode: "type", acceptedAnswers: ["venus"], explanation: "Venus traps heat with a dense CO2 atmosphere.", durationSec: 20 },
  { text: "Gas plants absorb in photosynthesis?", mode: "type", acceptedAnswers: ["carbon dioxide", "co2"], explanation: "Plants fix CO2 into glucose using sunlight.", durationSec: 20 },
  { text: "Capital of Ghana?", mode: "type", acceptedAnswers: ["accra"], explanation: "Accra is Ghana's coastal capital city.", durationSec: 18 },
  { text: "First Nigerian Nobel laureate?", mode: "type", acceptedAnswers: ["wole soyinka", "soyinka"], explanation: "Wole Soyinka won the 1986 Nobel Prize in Literature.", durationSec: 22 },
  { text: "Liquid metal at room temperature?", mode: "type", acceptedAnswers: ["mercury", "hg"], explanation: "Mercury stays liquid down to -39°C.", durationSec: 20 },
  { text: "Headquarters city of ECOWAS?", mode: "type", acceptedAnswers: ["abuja"], explanation: "ECOWAS is headquartered in Abuja, Nigeria.", durationSec: 20 },

  // Graded MCQ (20: 5 each for difficulty 1..4, 1-2 word options)
  { text: "Which planet is the Red Planet?", mode: "mcq", difficulty: 1, options: ["Venus", "Mars", "Jupiter", "Mercury"], acceptedAnswers: ["B", "mars"], explanation: "Iron oxide dust gives Mars its red colour.", durationSec: 20 },
  { text: "Largest ocean on Earth?", mode: "mcq", difficulty: 1, options: ["Atlantic", "Indian", "Pacific", "Arctic"], acceptedAnswers: ["C", "pacific"], explanation: "The Pacific covers over 30% of Earth's surface.", durationSec: 20 },
  { text: "Author of 'Things Fall Apart'?", mode: "mcq", difficulty: 1, options: ["Wole Soyinka", "Chinua Achebe", "Ben Okri", "Cyprian Ekwensi"], acceptedAnswers: ["B", "chinua achebe"], explanation: "Published by Chinua Achebe in 1958.", durationSec: 20 },
  { text: "How many states are in Nigeria?", mode: "mcq", difficulty: 1, options: ["34", "35", "36", "37"], acceptedAnswers: ["C", "36"], explanation: "Nigeria has 36 states plus the FCT.", durationSec: 20 },
  { text: "Metal with symbol Fe?", mode: "mcq", difficulty: 1, options: ["Lead", "Iron", "Tin", "Zinc"], acceptedAnswers: ["B", "iron"], explanation: "Fe comes from Latin 'ferrum'.", durationSec: 20 },

  { text: "Universal red-cell donor blood group?", mode: "mcq", difficulty: 2, options: ["AB+", "O-", "O+", "A-"], acceptedAnswers: ["B", "o-"], explanation: "O negative cells lack A, B, and Rh antigens.", durationSec: 20 },
  { text: "Capital of Kenya?", mode: "mcq", difficulty: 2, options: ["Kampala", "Nairobi", "Kigali", "Dodoma"], acceptedAnswers: ["B", "nairobi"], explanation: "Nairobi is Kenya's capital and largest city.", durationSec: 20 },
  { text: "Longest river in Nigeria?", mode: "mcq", difficulty: 2, options: ["Benue", "Ogun", "Niger", "Cross River"], acceptedAnswers: ["C", "niger"], explanation: "River Niger runs into the Niger Delta.", durationSec: 20 },
  { text: "Highest mountain in Africa?", mode: "mcq", difficulty: 2, options: ["Kenya", "Kilimanjaro", "Elgon", "Atlas"], acceptedAnswers: ["B", "kilimanjaro"], explanation: "Mount Kilimanjaro rises to 5,895 m in Tanzania.", durationSec: 20 },
  { text: "Vitamin synthesized by sunlight?", mode: "mcq", difficulty: 2, options: ["Vitamin A", "Vitamin B12", "Vitamin C", "Vitamin D"], acceptedAnswers: ["D", "vitamin d"], explanation: "UV-B light converts skin cholesterol to vitamin D.", durationSec: 20 },

  { text: "Nigeria became a republic in?", mode: "mcq", difficulty: 3, options: ["1960", "1963", "1966", "1979"], acceptedAnswers: ["B", "1963"], explanation: "Nigeria became a republic on October 1, 1963.", durationSec: 20 },
  { text: "Largest country in Africa by area?", mode: "mcq", difficulty: 3, options: ["Nigeria", "Sudan", "Algeria", "DR Congo"], acceptedAnswers: ["C", "algeria"], explanation: "Algeria covers about 2.38 million km².", durationSec: 20 },
  { text: "Speed of light in vacuum (m/s)?", mode: "mcq", difficulty: 3, options: ["3×10^6", "3×10^7", "3×10^8", "3×10^9"], acceptedAnswers: ["C", "3x10^8"], explanation: "Light travels at approximately 3×10^8 m/s.", durationSec: 20 },
  { text: "Currency of South Africa?", mode: "mcq", difficulty: 3, options: ["Cedi", "Shilling", "Rand", "Kwacha"], acceptedAnswers: ["C", "rand"], explanation: "South Africa uses the Rand (ZAR).", durationSec: 20 },
  { text: "City hosting the UN headquarters?", mode: "mcq", difficulty: 3, options: ["Geneva", "New York", "Paris", "Vienna"], acceptedAnswers: ["B", "new york"], explanation: "UN HQ sits in Manhattan, New York.", durationSec: 20 },

  { text: "Nigeria's only Nobel Prize category won?", mode: "mcq", difficulty: 4, options: ["Peace", "Physics", "Literature", "Chemistry"], acceptedAnswers: ["C", "literature"], explanation: "Wole Soyinka won Literature in 1986.", durationSec: 20 },
  { text: "Element with symbol W?", mode: "mcq", difficulty: 4, options: ["Tungsten", "Tin", "Titanium", "Thallium"], acceptedAnswers: ["A", "tungsten"], explanation: "W comes from 'wolfram', Tungsten's German name.", durationSec: 20 },
  { text: "AU headquarters city?", mode: "mcq", difficulty: 4, options: ["Abuja", "Cairo", "Addis Ababa", "Pretoria"], acceptedAnswers: ["C", "addis ababa"], explanation: "The African Union is based in Addis Ababa.", durationSec: 20 },
  { text: "Deepest trench in the ocean?", mode: "mcq", difficulty: 4, options: ["Tonga", "Mariana", "Java", "Puerto Rico"], acceptedAnswers: ["B", "mariana"], explanation: "Challenger Deep sits ~11 km down in Mariana Trench.", durationSec: 20 },
  { text: "Year the Euro entered circulation?", mode: "mcq", difficulty: 4, options: ["1999", "2002", "2004", "2008"], acceptedAnswers: ["B", "2002"], explanation: "Euro notes and coins launched on Jan 1, 2002.", durationSec: 20 },
];

const PHYSICS_LAB_BANK: ArenaSeedQuestion[] = [
  // Fast-Type (20)
  { text: "SI unit of resistance?", mode: "type", acceptedAnswers: ["ohm", "ohms"], explanation: "Resistance is measured in ohms (Ω).", durationSec: 18 },
  { text: "SI unit of force?", mode: "type", acceptedAnswers: ["newton", "newtons", "n"], explanation: "1 N = 1 kg·m/s².", durationSec: 18 },
  { text: "SI unit of power?", mode: "type", acceptedAnswers: ["watt", "watts", "w"], explanation: "1 watt = 1 joule per second.", durationSec: 18 },
  { text: "SI unit of frequency?", mode: "type", acceptedAnswers: ["hertz", "hz"], explanation: "1 Hz = 1 cycle per second.", durationSec: 18 },
  { text: "SI unit of electric charge?", mode: "type", acceptedAnswers: ["coulomb", "coulombs", "c"], explanation: "1 coulomb = 1 ampere-second.", durationSec: 18 },
  { text: "SI unit of energy?", mode: "type", acceptedAnswers: ["joule", "joules", "j"], explanation: "Energy and work are measured in joules.", durationSec: 18 },
  { text: "SI unit of pressure?", mode: "type", acceptedAnswers: ["pascal", "pascals", "pa"], explanation: "1 Pa = 1 N/m².", durationSec: 18 },
  { text: "SI unit of electric current?", mode: "type", acceptedAnswers: ["ampere", "amperes", "amp", "a"], explanation: "Measured using an ammeter in series.", durationSec: 18 },
  { text: "SI unit of capacitance?", mode: "type", acceptedAnswers: ["farad", "farads", "f"], explanation: "C = Q/V, measured in farads.", durationSec: 20 },
  { text: "SI unit of inductance?", mode: "type", acceptedAnswers: ["henry", "henrys", "h"], explanation: "Named after Joseph Henry.", durationSec: 20 },
  { text: "SI unit of magnetic flux?", mode: "type", acceptedAnswers: ["weber", "webers", "wb"], explanation: "Flux density is measured in tesla.", durationSec: 20 },
  { text: "SI unit of magnetic flux density?", mode: "type", acceptedAnswers: ["tesla", "t"], explanation: "1 T = 1 Wb/m².", durationSec: 20 },
  { text: "SI unit of voltage?", mode: "type", acceptedAnswers: ["volt", "volts", "v"], explanation: "1 V = 1 J/C.", durationSec: 18 },
  { text: "Rate of change of velocity?", mode: "type", acceptedAnswers: ["acceleration"], explanation: "a = (v - u)/t.", durationSec: 20 },
  { text: "Product of mass and velocity?", mode: "type", acceptedAnswers: ["momentum"], explanation: "p = mv.", durationSec: 18 },
  { text: "Bending of light between media?", mode: "type", acceptedAnswers: ["refraction"], explanation: "Caused by a change in wave speed.", durationSec: 20 },
  { text: "Energy stored due to position?", mode: "type", acceptedAnswers: ["potential energy", "potential"], explanation: "PE = mgh for gravitational height.", durationSec: 20 },
  { text: "Instrument measuring atmospheric pressure?", mode: "type", acceptedAnswers: ["barometer"], explanation: "Commonly mercury or aneroid barometer.", durationSec: 20 },
  { text: "Ratio of stress to strain?", mode: "type", acceptedAnswers: ["youngs modulus", "young's modulus", "modulus"], explanation: "Applies within the elastic limit.", durationSec: 22 },
  { text: "Particles orbiting an atomic nucleus?", mode: "type", acceptedAnswers: ["electrons", "electron"], explanation: "Electrons carry a negative charge.", durationSec: 18 },

  // Graded MCQ (20: 1-2 word options)
  { text: "Instrument to measure current?", mode: "mcq", difficulty: 1, options: ["Voltmeter", "Ammeter", "Ohmmeter", "Barometer"], acceptedAnswers: ["B", "ammeter"], explanation: "Connected in series with the circuit.", durationSec: 20 },
  { text: "Which is a vector quantity?", mode: "mcq", difficulty: 1, options: ["Speed", "Mass", "Velocity", "Distance"], acceptedAnswers: ["C", "velocity"], explanation: "Velocity has magnitude and direction.", durationSec: 20 },
  { text: "SI unit of work?", mode: "mcq", difficulty: 1, options: ["Watt", "Joule", "Newton", "Pascal"], acceptedAnswers: ["B", "joule"], explanation: "Work = Force × displacement.", durationSec: 20 },
  { text: "Instrument to measure potential difference?", mode: "mcq", difficulty: 1, options: ["Ammeter", "Voltmeter", "Manometer", "Hydrometer"], acceptedAnswers: ["B", "voltmeter"], explanation: "Connected in parallel across a load.", durationSec: 20 },
  { text: "Approx acceleration due to gravity?", mode: "mcq", difficulty: 1, options: ["5 m/s^2", "9.8 m/s^2", "15 m/s^2", "20 m/s^2"], acceptedAnswers: ["B", "9.8 m/s^2"], explanation: "Near Earth's surface g ≈ 9.8 m/s^2.", durationSec: 20 },

  { text: "Force = mass × ?", mode: "mcq", difficulty: 2, options: ["Speed", "Velocity", "Acceleration", "Momentum"], acceptedAnswers: ["C", "acceleration"], explanation: "Newton's second law: F = ma.", durationSec: 20 },
  { text: "Wave type requiring no medium?", mode: "mcq", difficulty: 2, options: ["Sound", "Water", "Electromagnetic", "Seismic"], acceptedAnswers: ["C", "electromagnetic"], explanation: "EM waves travel through vacuum.", durationSec: 20 },
  { text: "Two 6Ω resistors in parallel equal?", mode: "mcq", difficulty: 2, options: ["12 Ω", "6 Ω", "3 Ω", "1 Ω"], acceptedAnswers: ["C", "3"], explanation: "1/R = 1/6 + 1/6 -> R = 3 Ω.", durationSec: 20 },
  { text: "Highest penetrating radiation?", mode: "mcq", difficulty: 2, options: ["Alpha", "Beta", "Gamma", "Infrared"], acceptedAnswers: ["C", "gamma"], explanation: "Gamma rays are high-energy photons.", durationSec: 20 },
  { text: "Heat transfer in solids?", mode: "mcq", difficulty: 2, options: ["Conduction", "Convection", "Radiation", "Diffusion"], acceptedAnswers: ["A", "conduction"], explanation: "Particles pass vibrations without moving.", durationSec: 20 },

  { text: "Elastic extension law?", mode: "mcq", difficulty: 3, options: ["Boyle's", "Hooke's", "Ohm's", "Snell's"], acceptedAnswers: ["B", "hooke's"], explanation: "F = ke within the elastic limit.", durationSec: 20 },
  { text: "SI unit of luminance?", mode: "mcq", difficulty: 3, options: ["Lumen", "Candela", "Lux", "Watt"], acceptedAnswers: ["B", "candela"], explanation: "Candela is luminous intensity.", durationSec: 20 },
  { text: "Mirror giving wide rear view?", mode: "mcq", difficulty: 3, options: ["Plane", "Concave", "Convex", "Flat"], acceptedAnswers: ["C", "convex"], explanation: "Convex mirrors form upright diminished images.", durationSec: 20 },
  { text: "Color with shortest wavelength?", mode: "mcq", difficulty: 3, options: ["Red", "Green", "Blue", "Violet"], acceptedAnswers: ["D", "violet"], explanation: "Violet sits near 400 nm.", durationSec: 20 },
  { text: "Time period × frequency equals?", mode: "mcq", difficulty: 3, options: ["0", "0.5", "1", "2"], acceptedAnswers: ["C", "1"], explanation: "T = 1/f, so T·f = 1.", durationSec: 20 },

  { text: "Unit of radioactive activity?", mode: "mcq", difficulty: 4, options: ["Tesla", "Becquerel", "Henry", "Weber"], acceptedAnswers: ["B", "becquerel"], explanation: "1 Bq = 1 decay per second.", durationSec: 20 },
  { text: "Photoelectric effect proved light is?", mode: "mcq", difficulty: 4, options: ["Longitudinal", "Quantized", "Magnetic", "Thermal"], acceptedAnswers: ["B", "quantized"], explanation: "Photons deliver energy E = hf.", durationSec: 20 },
  { text: "Process joining light nuclei?", mode: "mcq", difficulty: 4, options: ["Fission", "Fusion", "Decay", "Ionization"], acceptedAnswers: ["B", "fusion"], explanation: "Fusion powers the Sun.", durationSec: 20 },
  { text: "Constant quantity in adiabatic gas?", mode: "mcq", difficulty: 4, options: ["Temperature", "Heat", "Pressure", "Volume"], acceptedAnswers: ["B", "heat"], explanation: "No heat enters or leaves (Q = 0).", durationSec: 20 },
  { text: "Dimensional formula of force?", mode: "mcq", difficulty: 4, options: ["MLT^-1", "MLT^-2", "ML^2T^-2", "MT^-2"], acceptedAnswers: ["B", "mlt^-2"], explanation: "kg·m/s^2 = MLT^-2.", durationSec: 20 },
];

const CHEMISTRY_CLASH_BANK: ArenaSeedQuestion[] = [
  // Fast-Type (20)
  { text: "Chemical symbol for Sodium?", mode: "type", acceptedAnswers: ["na"], explanation: "Na comes from Latin 'natrium'.", durationSec: 18 },
  { text: "Chemical symbol for Potassium?", mode: "type", acceptedAnswers: ["k"], explanation: "K comes from Latin 'kalium'.", durationSec: 18 },
  { text: "Chemical symbol for Iron?", mode: "type", acceptedAnswers: ["fe"], explanation: "Fe comes from Latin 'ferrum'.", durationSec: 18 },
  { text: "Chemical symbol for Copper?", mode: "type", acceptedAnswers: ["cu"], explanation: "Cu comes from Latin 'cuprum'.", durationSec: 18 },
  { text: "Chemical symbol for Lead?", mode: "type", acceptedAnswers: ["pb"], explanation: "Pb comes from Latin 'plumbum'.", durationSec: 18 },
  { text: "pH of pure neutral water?", mode: "type", acceptedAnswers: ["7", "seven"], explanation: "At 25°C pure water has pH 7.", durationSec: 16 },
  { text: "Atomic number of Carbon?", mode: "type", acceptedAnswers: ["6", "six"], explanation: "Carbon has 6 protons.", durationSec: 18 },
  { text: "Atomic number of Oxygen?", mode: "type", acceptedAnswers: ["8", "eight"], explanation: "Oxygen has 8 protons.", durationSec: 18 },
  { text: "Loss of electrons is called?", mode: "type", acceptedAnswers: ["oxidation"], explanation: "OIL RIG: Oxidation Is Loss.", durationSec: 20 },
  { text: "Gain of electrons is called?", mode: "type", acceptedAnswers: ["reduction"], explanation: "OIL RIG: Reduction Is Gain.", durationSec: 20 },
  { text: "Lightest chemical element?", mode: "type", acceptedAnswers: ["hydrogen", "h"], explanation: "Hydrogen has atomic number 1.", durationSec: 18 },
  { text: "Formula for sulfuric acid?", mode: "type", acceptedAnswers: ["h2so4"], explanation: "A strong diprotic mineral acid.", durationSec: 20 },
  { text: "Formula for table salt?", mode: "type", acceptedAnswers: ["nacl"], explanation: "Sodium chloride.", durationSec: 18 },
  { text: "Formula for ammonia gas?", mode: "type", acceptedAnswers: ["nh3"], explanation: "Made industrially by the Haber process.", durationSec: 18 },
  { text: "Formula for methane?", mode: "type", acceptedAnswers: ["ch4"], explanation: "The simplest alkane.", durationSec: 18 },
  { text: "Gas released by acid + zinc?", mode: "type", acceptedAnswers: ["hydrogen", "h2"], explanation: "Zn + 2HCl -> ZnCl2 + H2.", durationSec: 20 },
  { text: "Solid to gas directly?", mode: "type", acceptedAnswers: ["sublimation"], explanation: "Examples: iodine, dry ice.", durationSec: 20 },
  { text: "Positively charged ion?", mode: "type", acceptedAnswers: ["cation"], explanation: "Formed by losing electrons.", durationSec: 18 },
  { text: "Negatively charged ion?", mode: "type", acceptedAnswers: ["anion"], explanation: "Formed by gaining electrons.", durationSec: 18 },
  { text: "Alkene functional bond type?", mode: "type", acceptedAnswers: ["double bond", "double"], explanation: "Alkenes contain C=C double bonds.", durationSec: 20 },

  // Graded MCQ (20: 1-2 word options)
  { text: "Most electronegative element?", mode: "mcq", difficulty: 1, options: ["Oxygen", "Chlorine", "Fluorine", "Nitrogen"], acceptedAnswers: ["C", "fluorine"], explanation: "Fluorine has electronegativity 3.98.", durationSec: 20 },
  { text: "Group 18 elements are called?", mode: "mcq", difficulty: 1, options: ["Halogens", "Noble gases", "Alkali", "Actinides"], acceptedAnswers: ["B", "noble gases"], explanation: "They have full valence shells.", durationSec: 20 },
  { text: "Bond formed by electron transfer?", mode: "mcq", difficulty: 1, options: ["Covalent", "Ionic", "Metallic", "Hydrogen"], acceptedAnswers: ["B", "ionic"], explanation: "Metal transfers electrons to non-metal.", durationSec: 20 },
  { text: "Functional group of alcohols?", mode: "mcq", difficulty: 1, options: ["-COOH", "-OH", "-CHO", "-CO-"], acceptedAnswers: ["B", "-oh"], explanation: "Alkanols carry the hydroxyl (-OH) group.", durationSec: 20 },
  { text: "Litmus color in acid?", mode: "mcq", difficulty: 1, options: ["Blue", "Red", "Yellow", "Green"], acceptedAnswers: ["B", "red"], explanation: "Acids turn blue litmus red.", durationSec: 20 },

  { text: "IUPAC name of CH3-CH2-CH3?", mode: "mcq", difficulty: 2, options: ["Methane", "Ethane", "Propane", "Butane"], acceptedAnswers: ["C", "propane"], explanation: "3-carbon alkane is propane.", durationSec: 20 },
  { text: "General formula of alkanes?", mode: "mcq", difficulty: 2, options: ["CnH2n", "CnH2n+2", "CnH2n-2", "CnHn"], acceptedAnswers: ["B", "cnh2n+2"], explanation: "Saturated hydrocarbons follow CnH2n+2.", durationSec: 20 },
  { text: "Molar mass of H2SO4?", mode: "mcq", difficulty: 2, options: ["49 g/mol", "82 g/mol", "98 g/mol", "100 g/mol"], acceptedAnswers: ["C", "98"], explanation: "2 + 32 + 64 = 98 g/mol.", durationSec: 20 },
  { text: "Salt turning red litmus blue?", mode: "mcq", difficulty: 2, options: ["NaCl", "NH4Cl", "Na2CO3", "KNO3"], acceptedAnswers: ["C", "na2co3"], explanation: "Na2CO3 hydrolyzes to a basic solution.", durationSec: 20 },
  { text: "Best for miscible liquid boiling points?", mode: "mcq", difficulty: 2, options: ["Filtration", "Distillation", "Sieving", "Decanting"], acceptedAnswers: ["B", "distillation"], explanation: "Fractional distillation separates by bp.", durationSec: 20 },

  { text: "Industrial ammonia synthesis?", mode: "mcq", difficulty: 3, options: ["Contact", "Haber", "Ostwald", "Solvay"], acceptedAnswers: ["B", "haber"], explanation: "Haber uses Fe catalyst at high pressure.", durationSec: 20 },
  { text: "Catalyst in Contact process?", mode: "mcq", difficulty: 3, options: ["Iron", "Nickel", "V2O5", "Platinum"], acceptedAnswers: ["C", "v2o5"], explanation: "Vanadium(V) oxide oxidizes SO2 to SO3.", durationSec: 20 },
  { text: "Shape of methane (CH4)?", mode: "mcq", difficulty: 3, options: ["Linear", "Planar", "Tetrahedral", "Pyramidal"], acceptedAnswers: ["C", "tetrahedral"], explanation: "Four bonding pairs give 109.5° angles.", durationSec: 20 },
  { text: "Oxidation state of Cr in K2Cr2O7?", mode: "mcq", difficulty: 3, options: ["+3", "+4", "+6", "+7"], acceptedAnswers: ["C", "+6"], explanation: "2(+1) + 2x + 7(-2) = 0 -> x = +6.", durationSec: 20 },
  { text: "Allotrope of carbon conducting electricity?", mode: "mcq", difficulty: 3, options: ["Diamond", "Graphite", "Coal", "Coke"], acceptedAnswers: ["B", "graphite"], explanation: "Delocalized pi electrons conduct charge.", durationSec: 20 },

  { text: "Avogadro's constant magnitude?", mode: "mcq", difficulty: 4, options: ["6.02×10^21", "6.02×10^22", "6.02×10^23", "6.02×10^24"], acceptedAnswers: ["C", "6.02x10^23"], explanation: "Number of entities per mole.", durationSec: 20 },
  { text: "Hybridization in ethyne (C2H2)?", mode: "mcq", difficulty: 4, options: ["sp", "sp^2", "sp^3", "dsp^2"], acceptedAnswers: ["A", "sp"], explanation: "Triple-bonded carbons are linear (sp).", durationSec: 20 },
  { text: "Acidic oxide among these?", mode: "mcq", difficulty: 4, options: ["Na2O", "CaO", "SO2", "MgO"], acceptedAnswers: ["C", "so2"], explanation: "Non-metal oxides form acids in water.", durationSec: 20 },
  { text: "Gas causing rotten egg smell?", mode: "mcq", difficulty: 4, options: ["SO2", "H2S", "NO2", "Cl2"], acceptedAnswers: ["B", "h2s"], explanation: "Hydrogen sulfide has a foul odor.", durationSec: 20 },
  { text: "Bond angle in water (H2O)?", mode: "mcq", difficulty: 4, options: ["90°", "104.5°", "109.5°", "120°"], acceptedAnswers: ["B", "104.5"], explanation: "Two lone pairs compress the angle.", durationSec: 20 },
];

const ENGLISH_LEXIS_BANK: ArenaSeedQuestion[] = [
  // Fast-Type (20)
  { text: "Plural of 'criterion'?", mode: "type", acceptedAnswers: ["criteria"], explanation: "Greek plural ending: -on -> -a.", durationSec: 18 },
  { text: "Antonym of 'benevolent'?", mode: "type", acceptedAnswers: ["malevolent", "cruel", "unkind", "wicked"], explanation: "Malevolent means wishing evil.", durationSec: 20 },
  { text: "Plural of 'phenomenon'?", mode: "type", acceptedAnswers: ["phenomena"], explanation: "Greek plural: phenomenon -> phenomena.", durationSec: 18 },
  { text: "Opposite of 'opaque'?", mode: "type", acceptedAnswers: ["transparent", "clear"], explanation: "Transparent lets light pass clearly.", durationSec: 18 },
  { text: "Plural of 'cactus'?", mode: "type", acceptedAnswers: ["cacti", "cactuses"], explanation: "Cacti is the classic Latin plural.", durationSec: 18 },
  { text: "Synonym of 'rapid'?", mode: "type", acceptedAnswers: ["fast", "quick", "swift", "speedy"], explanation: "Rapid describes high speed.", durationSec: 16 },
  { text: "Past tense of 'go'?", mode: "type", acceptedAnswers: ["went"], explanation: "Irregular verb: go -> went -> gone.", durationSec: 16 },
  { text: "Past participle of 'write'?", mode: "type", acceptedAnswers: ["written"], explanation: "write -> wrote -> written.", durationSec: 16 },
  { text: "Word that modifies a noun?", mode: "type", acceptedAnswers: ["adjective"], explanation: "Adjectives describe nouns.", durationSec: 18 },
  { text: "Word that modifies a verb?", mode: "type", acceptedAnswers: ["adverb"], explanation: "Adverbs describe how, when, or where.", durationSec: 18 },
  { text: "Plural of 'ox'?", mode: "type", acceptedAnswers: ["oxen"], explanation: "Irregular Old English plural.", durationSec: 16 },
  { text: "Plural of 'syllabus'?", mode: "type", acceptedAnswers: ["syllabi", "syllabuses"], explanation: "Both are standard plurals.", durationSec: 18 },
  { text: "Antonym of 'scarce'?", mode: "type", acceptedAnswers: ["abundant", "plentiful", "plenty"], explanation: "Abundant means existing in large quantity.", durationSec: 18 },
  { text: "Synonym of 'commence'?", mode: "type", acceptedAnswers: ["begin", "start"], explanation: "Commence means to start.", durationSec: 18 },
  { text: "Opposite of 'expand'?", mode: "type", acceptedAnswers: ["contract", "shrink"], explanation: "Contract means to become smaller.", durationSec: 18 },
  { text: "Plural of 'basis'?", mode: "type", acceptedAnswers: ["bases"], explanation: "Words ending in -sis change to -ses.", durationSec: 18 },
  { text: "Plural of 'analysis'?", mode: "type", acceptedAnswers: ["analyses"], explanation: "analysis -> analyses.", durationSec: 18 },
  { text: "A word sounding like another?", mode: "type", acceptedAnswers: ["homophone"], explanation: "E.g. sea/see, pair/pear.", durationSec: 20 },
  { text: "Antonym of 'temporary'?", mode: "type", acceptedAnswers: ["permanent"], explanation: "Permanent lasts indefinitely.", durationSec: 18 },
  { text: "Synonym of 'candid'?", mode: "type", acceptedAnswers: ["honest", "frank", "blunt", "truthful"], explanation: "Candid means truthful and straightforward.", durationSec: 20 },

  // Graded MCQ (20: 1-2 word options)
  { text: "Closest to 'ephemeral'?", mode: "mcq", difficulty: 1, options: ["Eternal", "Short-lived", "Heavy", "Ancient"], acceptedAnswers: ["B", "short-lived"], explanation: "Ephemeral means lasting briefly.", durationSec: 20 },
  { text: "Correct preposition: good ___ maths?", mode: "mcq", difficulty: 1, options: ["in", "at", "on", "for"], acceptedAnswers: ["B", "at"], explanation: "We say 'good at' a subject.", durationSec: 20 },
  { text: "Figure of speech: 'Time is money'?", mode: "mcq", difficulty: 1, options: ["Simile", "Metaphor", "Hyperbole", "Irony"], acceptedAnswers: ["B", "metaphor"], explanation: "Direct comparison without 'like/as'.", durationSec: 20 },
  { text: "Correct spelling?", mode: "mcq", difficulty: 1, options: ["Recieve", "Receive", "Recive", "Receve"], acceptedAnswers: ["B", "receive"], explanation: "I before E except after C.", durationSec: 20 },
  { text: "Plural of 'sheep'?", mode: "mcq", difficulty: 1, options: ["Sheeps", "Sheep", "Sheepes", "Shoop"], acceptedAnswers: ["B", "sheep"], explanation: "Sheep stays unchanged in plural.", durationSec: 20 },

  { text: "Closest to 'pragmatic'?", mode: "mcq", difficulty: 2, options: ["Dreamy", "Practical", "Careless", "Silent"], acceptedAnswers: ["B", "practical"], explanation: "Pragmatic focuses on realistic results.", durationSec: 20 },
  { text: "Opposite of 'audacious'?", mode: "mcq", difficulty: 2, options: ["Bold", "Timid", "Loud", "Clever"], acceptedAnswers: ["B", "timid"], explanation: "Timid means lacking courage.", durationSec: 20 },
  { text: "Correct preposition: fond ___ music?", mode: "mcq", difficulty: 2, options: ["with", "of", "for", "at"], acceptedAnswers: ["B", "of"], explanation: "'Fond' always takes 'of'.", durationSec: 20 },
  { text: "Correct spelling?", mode: "mcq", difficulty: 2, options: ["Accomodate", "Accommodate", "Acommodate", "Acomodate"], acceptedAnswers: ["B", "accommodate"], explanation: "Double c, double m.", durationSec: 20 },
  { text: "Prefix meaning 'before'?", mode: "mcq", difficulty: 2, options: ["Post-", "Pre-", "Sub-", "Anti-"], acceptedAnswers: ["B", "pre-"], explanation: "E.g. preview, prefix, prehistoric.", durationSec: 20 },

  { text: "Closest to 'ubiquitous'?", mode: "mcq", difficulty: 3, options: ["Rare", "Everywhere", "Hidden", "Weak"], acceptedAnswers: ["B", "everywhere"], explanation: "Present everywhere at once.", durationSec: 20 },
  { text: "Opposite of 'laconic'?", mode: "mcq", difficulty: 3, options: ["Brief", "Wordy", "Calm", "Sharp"], acceptedAnswers: ["B", "wordy"], explanation: "Laconic uses very few words.", durationSec: 20 },
  { text: "Figure: 'Wind whispered softly'?", mode: "mcq", difficulty: 3, options: ["Personification", "Irony", "Pun", "Oxymoron"], acceptedAnswers: ["A", "personification"], explanation: "Human trait given to wind.", durationSec: 20 },
  { text: "Idiom: 'spill the beans' means?", mode: "mcq", difficulty: 3, options: ["Cook food", "Reveal secret", "Drop tray", "Run away"], acceptedAnswers: ["B", "reveal secret"], explanation: "Exposing hidden information.", durationSec: 20 },
  { text: "Correct spelling?", mode: "mcq", difficulty: 3, options: ["Embarass", "Embarrass", "Embaras", "Embbarass"], acceptedAnswers: ["B", "embarrass"], explanation: "Double r, double s.", durationSec: 20 },

  { text: "Closest to 'obfuscate'?", mode: "mcq", difficulty: 4, options: ["Clarify", "Confuse", "Delete", "Create"], acceptedAnswers: ["B", "confuse"], explanation: "To make unclear or obscure.", durationSec: 20 },
  { text: "Opposite of 'sycophant'?", mode: "mcq", difficulty: 4, options: ["Flatterer", "Critic", "Helper", "Guest"], acceptedAnswers: ["B", "critic"], explanation: "A sycophant flatters for gain.", durationSec: 20 },
  { text: "Figure: 'deafening silence'?", mode: "mcq", difficulty: 4, options: ["Simile", "Oxymoron", "Alliteration", "Metonymy"], acceptedAnswers: ["B", "oxymoron"], explanation: "Contradictory words side by side.", durationSec: 20 },
  { text: "Closest to 'recalcitrant'?", mode: "mcq", difficulty: 4, options: ["Obedient", "Defiant", "Sleepy", "Cheerful"], acceptedAnswers: ["B", "defiant"], explanation: "Stubbornly resisting authority.", durationSec: 20 },
  { text: "Closest to 'fastidious'?", mode: "mcq", difficulty: 4, options: ["Sloppy", "Fussy", "Quick", "Gentle"], acceptedAnswers: ["B", "fussy"], explanation: "Overly attentive to tiny details.", durationSec: 20 },
];

const BIOLOGY_SPRINT_BANK: ArenaSeedQuestion[] = [
  // Fast-Type (20)
  { text: "Green pigment in plants?", mode: "type", acceptedAnswers: ["chlorophyll"], explanation: "Absorbs sunlight for photosynthesis.", durationSec: 18 },
  { text: "Largest organ in humans?", mode: "type", acceptedAnswers: ["skin"], explanation: "Covers and protects the entire body.", durationSec: 16 },
  { text: "Functional unit of the kidney?", mode: "type", acceptedAnswers: ["nephron"], explanation: "Each kidney has ~1 million nephrons.", durationSec: 20 },
  { text: "Vessels carrying blood FROM heart?", mode: "type", acceptedAnswers: ["arteries", "artery"], explanation: "Arteries carry blood away from the heart.", durationSec: 18 },
  { text: "Vessels carrying blood TO heart?", mode: "type", acceptedAnswers: ["veins", "vein"], explanation: "Veins have valves to prevent backflow.", durationSec: 18 },
  { text: "Male gamete in humans?", mode: "type", acceptedAnswers: ["sperm", "spermatozoa"], explanation: "Haploid cell with 23 chromosomes.", durationSec: 16 },
  { text: "Female gamete in humans?", mode: "type", acceptedAnswers: ["ovum", "egg"], explanation: "Released during ovulation.", durationSec: 16 },
  { text: "Process of cell division in growth?", mode: "type", acceptedAnswers: ["mitosis"], explanation: "Produces two identical diploid cells.", durationSec: 18 },
  { text: "Tissue moving water in plants?", mode: "type", acceptedAnswers: ["xylem"], explanation: "Moves water and minerals upward.", durationSec: 18 },
  { text: "Tissue moving food in plants?", mode: "type", acceptedAnswers: ["phloem"], explanation: "Translocates sucrose from leaves.", durationSec: 18 },
  { text: "Bones in an adult human?", mode: "type", acceptedAnswers: ["206"], explanation: "Babies start with ~270 bones.", durationSec: 18 },
  { text: "Organ producing insulin?", mode: "type", acceptedAnswers: ["pancreas"], explanation: "Beta cells of islets of Langerhans.", durationSec: 18 },
  { text: "Molecule carrying genetic code?", mode: "type", acceptedAnswers: ["dna"], explanation: "Deoxyribonucleic acid.", durationSec: 16 },
  { text: "Protein making red blood cells red?", mode: "type", acceptedAnswers: ["hemoglobin", "haemoglobin"], explanation: "Binds oxygen reversibly.", durationSec: 20 },
  { text: "Normal human chromosome count?", mode: "type", acceptedAnswers: ["46"], explanation: "23 pairs in somatic cells.", durationSec: 18 },
  { text: "Leaf pores for gas exchange?", mode: "type", acceptedAnswers: ["stomata", "stoma"], explanation: "Controlled by guard cells.", durationSec: 18 },
  { text: "Organ secreting bile?", mode: "type", acceptedAnswers: ["liver"], explanation: "Bile is stored in the gallbladder.", durationSec: 18 },
  { text: "Organ storing bile?", mode: "type", acceptedAnswers: ["gallbladder", "gall bladder"], explanation: "Releases bile into duodenum.", durationSec: 18 },
  { text: "Basic unit of life?", mode: "type", acceptedAnswers: ["cell"], explanation: "All living things are made of cells.", durationSec: 16 },
  { text: "Organelle making proteins?", mode: "type", acceptedAnswers: ["ribosome", "ribosomes"], explanation: "Translates mRNA into polypeptides.", durationSec: 18 },

  // Graded MCQ (20: 1-2 word options)
  { text: "Plant organelle for photosynthesis?", mode: "mcq", difficulty: 1, options: ["Ribosome", "Chloroplast", "Nucleus", "Vacuole"], acceptedAnswers: ["B", "chloroplast"], explanation: "Contains chlorophyll pigments.", durationSec: 20 },
  { text: "Human heart chambers?", mode: "mcq", difficulty: 1, options: ["2", "3", "4", "5"], acceptedAnswers: ["C", "4"], explanation: "Two atria and two ventricles.", durationSec: 20 },
  { text: "Cells defending against infection?", mode: "mcq", difficulty: 1, options: ["RBCs", "WBCs", "Platelets", "Plasma"], acceptedAnswers: ["B", "wbcs"], explanation: "White blood cells power immunity.", durationSec: 20 },
  { text: "Blood clotting cell fragments?", mode: "mcq", difficulty: 1, options: ["Platelets", "RBCs", "Neurons", "Alveoli"], acceptedAnswers: ["A", "platelets"], explanation: "Thrombocytes seal damaged vessels.", durationSec: 20 },
  { text: "Control center of the cell?", mode: "mcq", difficulty: 1, options: ["Lysosome", "Nucleus", "Golgi", "Ribosome"], acceptedAnswers: ["B", "nucleus"], explanation: "Houses chromosomal DNA.", durationSec: 20 },

  { text: "Enzyme breaking starch to maltose?", mode: "mcq", difficulty: 2, options: ["Pepsin", "Amylase", "Lipase", "Trypsin"], acceptedAnswers: ["B", "amylase"], explanation: "Present in saliva and pancreatic juice.", durationSec: 20 },
  { text: "Site of gaseous exchange in lungs?", mode: "mcq", difficulty: 2, options: ["Trachea", "Bronchi", "Alveoli", "Larynx"], acceptedAnswers: ["C", "alveoli"], explanation: "Thin-walled air sacs maximize diffusion.", durationSec: 20 },
  { text: "Gas released during photosynthesis?", mode: "mcq", difficulty: 2, options: ["CO2", "Oxygen", "Nitrogen", "Methane"], acceptedAnswers: ["B", "oxygen"], explanation: "Comes from photolysis of water.", durationSec: 20 },
  { text: "Division making gametes?", mode: "mcq", difficulty: 2, options: ["Mitosis", "Meiosis", "Fission", "Budding"], acceptedAnswers: ["B", "meiosis"], explanation: "Halves chromosome number to haploid.", durationSec: 20 },
  { text: "Hormone lowering blood glucose?", mode: "mcq", difficulty: 2, options: ["Glucagon", "Insulin", "Adrenaline", "Thyroxine"], acceptedAnswers: ["B", "insulin"], explanation: "Promotes glucose uptake and glycogenesis.", durationSec: 20 },

  { text: "Vitamin preventing scurvy?", mode: "mcq", difficulty: 3, options: ["Vitamin A", "Vitamin B", "Vitamin C", "Vitamin K"], acceptedAnswers: ["C", "vitamin c"], explanation: "Ascorbic acid aids collagen synthesis.", durationSec: 20 },
  { text: "Longest bone in the body?", mode: "mcq", difficulty: 3, options: ["Tibia", "Humerus", "Femur", "Radius"], acceptedAnswers: ["C", "femur"], explanation: "The thigh bone is the longest and strongest.", durationSec: 20 },
  { text: "Vector of malaria parasite?", mode: "mcq", difficulty: 3, options: ["Housefly", "Anopheles", "Tsetse fly", "Aedes"], acceptedAnswers: ["B", "anopheles"], explanation: "Female Anopheles transmits Plasmodium.", durationSec: 20 },
  { text: "Brain part controlling balance?", mode: "mcq", difficulty: 3, options: ["Cerebrum", "Cerebellum", "Medulla", "Pons"], acceptedAnswers: ["B", "cerebellum"], explanation: "Coordinates posture and movement.", durationSec: 20 },
  { text: "Organelle called suicide bag?", mode: "mcq", difficulty: 3, options: ["Ribosome", "Lysosome", "Vacuole", "Centriole"], acceptedAnswers: ["B", "lysosome"], explanation: "Contains hydrolytic enzymes.", durationSec: 20 },

  { text: "Nitrogen base only in RNA?", mode: "mcq", difficulty: 4, options: ["Adenine", "Thymine", "Uracil", "Guanine"], acceptedAnswers: ["C", "uracil"], explanation: "Uracil replaces thymine in RNA.", durationSec: 20 },
  { text: "Antibody dominant in mucosa?", mode: "mcq", difficulty: 4, options: ["IgG", "IgM", "IgA", "IgE"], acceptedAnswers: ["C", "iga"], explanation: "Secretory IgA protects mucosal linings.", durationSec: 20 },
  { text: "Cranial nerve controlling vision?", mode: "mcq", difficulty: 4, options: ["CN I", "CN II", "CN III", "CN X"], acceptedAnswers: ["B", "cn ii"], explanation: "Optic nerve carries visual signals.", durationSec: 20 },
  { text: "Phase of mitosis aligning chromosomes?", mode: "mcq", difficulty: 4, options: ["Prophase", "Metaphase", "Anaphase", "Telophase"], acceptedAnswers: ["B", "metaphase"], explanation: "Line up at the equatorial plate.", durationSec: 20 },
  { text: "Final electron acceptor in ETC?", mode: "mcq", difficulty: 4, options: ["CO2", "Oxygen", "NAD+", "Water"], acceptedAnswers: ["B", "oxygen"], explanation: "Forms H2O at Complex IV.", durationSec: 20 },
];

const FUTA_BIOCHEM_BANK: ArenaSeedQuestion[] = [
  // Fast-Type (20 crisp BCH 301/303/307 answers)
  { text: "Rate-limiting enzyme of glycolysis?", mode: "type", acceptedAnswers: ["pfk-1", "pfk1", "phosphofructokinase-1", "phosphofructokinase"], explanation: "PFK-1 converts F6P to F1,6BP.", durationSec: 20 },
  { text: "End product of aerobic glycolysis?", mode: "type", acceptedAnswers: ["pyruvate", "pyruvic acid"], explanation: "Two pyruvate molecules per glucose.", durationSec: 18 },
  { text: "Organelle where urea cycle starts?", mode: "type", acceptedAnswers: ["mitochondria", "mitochondrion"], explanation: "CPS-I acts in the mitochondrial matrix.", durationSec: 20 },
  { text: "Rate-limiting enzyme of gluconeogenesis?", mode: "type", acceptedAnswers: ["fructose-1,6-bisphosphatase", "fbpase-1", "fbpase"], explanation: "FBPase-1 bypasses PFK-1 to regenerate F6P.", durationSec: 22 },
  { text: "Enzyme deficient in classical PKU?", mode: "type", acceptedAnswers: ["phenylalanine hydroxylase", "pah"], explanation: "Blocks phenylalanine -> tyrosine.", durationSec: 22 },
  { text: "Main muscle-to-liver nitrogen carrier?", mode: "type", acceptedAnswers: ["alanine"], explanation: "Key amino acid in glucose-alanine cycle.", durationSec: 20 },
  { text: "Carrier moving acyl-CoA into mitochondria?", mode: "type", acceptedAnswers: ["carnitine"], explanation: "Required for long-chain fatty acid entry.", durationSec: 20 },
  { text: "Site of fatty acid synthesis?", mode: "type", acceptedAnswers: ["cytosol", "cytoplasm"], explanation: "Beta-oxidation is in mitochondria.", durationSec: 18 },
  { text: "Precursor of all ketone bodies?", mode: "type", acceptedAnswers: ["acetyl-coa", "acetyl coa"], explanation: "Generated from liver beta-oxidation.", durationSec: 20 },
  { text: "Volatile ketone body exhaled?", mode: "type", acceptedAnswers: ["acetone"], explanation: "Causes fruity breath in ketoacidosis.", durationSec: 18 },
  { text: "Rate-limiting enzyme of cholesterol synthesis?", mode: "type", acceptedAnswers: ["hmg-coa reductase", "hmg coa reductase"], explanation: "Inhibited by statin drugs.", durationSec: 22 },
  { text: "Start codon on mRNA?", mode: "type", acceptedAnswers: ["aug"], explanation: "Codes for methionine.", durationSec: 18 },
  { text: "Organ synthesizing urea?", mode: "type", acceptedAnswers: ["liver"], explanation: "Detoxifies ammonia for renal excretion.", durationSec: 18 },
  { text: "Anaerobic product of glycolysis in muscle?", mode: "type", acceptedAnswers: ["lactate", "lactic acid"], explanation: "Regenerates NAD+ via LDH.", durationSec: 20 },
  { text: "Hormone stimulating glycogenolysis?", mode: "type", acceptedAnswers: ["glucagon"], explanation: "Opposes insulin during fasting.", durationSec: 18 },
  { text: "Coenzyme for transamination?", mode: "type", acceptedAnswers: ["plp", "pyridoxal phosphate", "b6"], explanation: "Derived from vitamin B6.", durationSec: 20 },
  { text: "Lipoprotein with highest density?", mode: "type", acceptedAnswers: ["hdl"], explanation: "Mediates reverse cholesterol transport.", durationSec: 18 },
  { text: "Essential fatty acid with 18:2?", mode: "type", acceptedAnswers: ["linoleic acid", "linoleic"], explanation: "Omega-6 essential fatty acid.", durationSec: 22 },
  { text: "Enzyme converting glucose to G6P in liver?", mode: "type", acceptedAnswers: ["glucokinase", "hexokinase iv"], explanation: "High Km, high Vmax liver enzyme.", durationSec: 22 },
  { text: "Rate-limiting enzyme of urea cycle?", mode: "type", acceptedAnswers: ["cps-1", "cps-i", "cps1", "carbamoyl phosphate synthetase i"], explanation: "Activated by N-acetylglutamate.", durationSec: 22 },

  // Graded MCQ (20 crisp Biochemistry questions, 1-2 word options)
  { text: "Where does glycolysis occur?", mode: "mcq", difficulty: 1, options: ["Cytosol", "Matrix", "Nucleus", "Lysosome"], acceptedAnswers: ["A", "cytosol"], explanation: "All 10 enzymes sit in the cytosol.", durationSec: 20 },
  { text: "Final product of urea cycle?", mode: "mcq", difficulty: 1, options: ["Ammonia", "Urea", "Uric acid", "Creatinine"], acceptedAnswers: ["B", "urea"], explanation: "Non-toxic water-soluble nitrogen waste.", durationSec: 20 },
  { text: "Primary ketone body exhaled?", mode: "mcq", difficulty: 1, options: ["Acetoacetate", "Acetone", "Palmitate", "Citrate"], acceptedAnswers: ["B", "acetone"], explanation: "Not reused as extrahepatic fuel.", durationSec: 20 },
  { text: "Storage form of glucose in animals?", mode: "mcq", difficulty: 1, options: ["Starch", "Glycogen", "Cellulose", "Maltose"], acceptedAnswers: ["B", "glycogen"], explanation: "Stored mainly in liver and skeletal muscle.", durationSec: 20 },
  { text: "Energy currency of cells?", mode: "mcq", difficulty: 1, options: ["DNA", "ATP", "Urea", "FAD"], acceptedAnswers: ["B", "atp"], explanation: "Hydrolysis drives cellular work.", durationSec: 20 },

  { text: "Hormone lowering blood glucose?", mode: "mcq", difficulty: 2, options: ["Glucagon", "Cortisol", "Insulin", "Epinephrine"], acceptedAnswers: ["C", "insulin"], explanation: "Promotes GLUT4 uptake in muscle.", durationSec: 20 },
  { text: "Mitochondrial acyl carrier?", mode: "mcq", difficulty: 2, options: ["Biotin", "Carnitine", "Citrate", "Albumin"], acceptedAnswers: ["B", "carnitine"], explanation: "CPT-I links acyl groups to carnitine.", durationSec: 20 },
  { text: "Lipoprotein nicknamed 'good'?", mode: "mcq", difficulty: 2, options: ["LDL", "VLDL", "HDL", "Chylomicron"], acceptedAnswers: ["C", "hdl"], explanation: "Returns cholesterol to the liver.", durationSec: 20 },
  { text: "Strictly ketogenic amino acid?", mode: "mcq", difficulty: 2, options: ["Alanine", "Leucine", "Valine", "Serine"], acceptedAnswers: ["B", "leucine"], explanation: "Leucine and lysine are purely ketogenic.", durationSec: 20 },
  { text: "Primary site of beta-oxidation?", mode: "mcq", difficulty: 2, options: ["Cytosol", "Matrix", "Golgi", "ER"], acceptedAnswers: ["B", "matrix"], explanation: "Occurs inside the mitochondrial matrix.", durationSec: 20 },

  { text: "Pacemaker of glycolysis?", mode: "mcq", difficulty: 3, options: ["Hexokinase", "PFK-1", "Enolase", "Aldolase"], acceptedAnswers: ["B", "pfk-1"], explanation: "Main committed regulatory step.", durationSec: 20 },
  { text: "Statin drug target enzyme?", mode: "mcq", difficulty: 3, options: ["ACC", "HMG-CoA Red.", "CPT-1", "LCAT"], acceptedAnswers: ["B", "hmg-coa red."], explanation: "Blocks de novo cholesterol synthesis.", durationSec: 20 },
  { text: "Vitamin needed for transamination?", mode: "mcq", difficulty: 3, options: ["Vitamin B1", "Vitamin B2", "Vitamin B6", "Vitamin B12"], acceptedAnswers: ["C", "vitamin b6"], explanation: "Forms pyridoxal phosphate (PLP).", durationSec: 20 },
  { text: "Organ lacking glucose-6-phosphatase?", mode: "mcq", difficulty: 3, options: ["Liver", "Kidney", "Muscle", "Intestine"], acceptedAnswers: ["C", "muscle"], explanation: "Muscle cannot export free glucose.", durationSec: 20 },
  { text: "Net ATP from anaerobic glycolysis?", mode: "mcq", difficulty: 3, options: ["1 ATP", "2 ATP", "4 ATP", "32 ATP"], acceptedAnswers: ["B", "2 atp"], explanation: "4 produced minus 2 invested.", durationSec: 20 },

  { text: "Allosteric activator of CPS-I?", mode: "mcq", difficulty: 4, options: ["Citrate", "NAG", "Malonyl-CoA", "AMP"], acceptedAnswers: ["B", "nag"], explanation: "N-acetylglutamate obligately activates CPS-I.", durationSec: 20 },
  { text: "Enzyme deficient in Alkaptonuria?", mode: "mcq", difficulty: 4, options: ["PAH", "HGD", "Tyrosinase", "CPS-I"], acceptedAnswers: ["B", "hgd"], explanation: "Homogentisate dioxygenase deficiency.", durationSec: 20 },
  { text: "Inhibitor of CPT-I during feeding?", mode: "mcq", difficulty: 4, options: ["Acetyl-CoA", "Malonyl-CoA", "Palmitate", "Citrate"], acceptedAnswers: ["B", "malonyl-coa"], explanation: "Prevents futile oxidation during synthesis.", durationSec: 20 },
  { text: "Rate-limiting enzyme of pentose pathway?", mode: "mcq", difficulty: 4, options: ["G6PD", "Transketolase", "Epimerase", "PFK-1"], acceptedAnswers: ["A", "g6pd"], explanation: "Glucose-6-phosphate dehydrogenase.", durationSec: 20 },
  { text: "Enzyme deficient in Maple Syrup Urine?", mode: "mcq", difficulty: 4, options: ["BCKDH", "PAH", "HGD", "G6PD"], acceptedAnswers: ["A", "bckdh"], explanation: "Branched-chain ketoacid dehydrogenase.", durationSec: 20 },
];

export const ARENA_BANKS: Record<string, ArenaSeedQuestion[]> = {
  "general-knowledge": GENERAL_KNOWLEDGE_BANK,
  "physics-lab": PHYSICS_LAB_BANK,
  "chemistry-clash": CHEMISTRY_CLASH_BANK,
  "english-lexis": ENGLISH_LEXIS_BANK,
  "biology-sprint": BIOLOGY_SPRINT_BANK,
  "futa-biochem": FUTA_BIOCHEM_BANK,
};

/** `recent` is newest first. No question repeats until the others have been used. */
export function pickRandomArenaQuestion(
  slug: string,
  recent: string[] = [],
  forceMode?: "type" | "mcq"
): ArenaSeedQuestion {
  const bank = ARENA_BANKS[slug] || GENERAL_KNOWLEDGE_BANK;
  const modePool = forceMode ? bank.filter((q) => q.mode === forceMode) : bank;
  const basePool = modePool.length > 0 ? modePool : bank;
  const lastSeen = (text: string) => {
    const i = recent.indexOf(text);
    return i === -1 ? Infinity : i;
  };
  // Unseen questions first; once all are used, pick from the stalest third.
  const sorted = [...basePool].sort((x, y) => lastSeen(y.text) - lastSeen(x.text) || 0);
  const unseen = sorted.filter((q) => !recent.includes(q.text));
  const pool = unseen.length ? unseen : sorted.slice(0, Math.ceil(sorted.length / 3));
  return pool[Math.floor(Math.random() * pool.length)];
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

/** Pick an MCQ matching target difficulty (1..4) without repeating `recent`. */
export function pickOgaQuestion(
  slug: string,
  qIndex: number,
  recent: string[] = []
): ArenaSeedQuestion {
  const targetDiff: 1 | 2 | 3 | 4 =
    qIndex <= 5 ? 1 : qIndex <= 10 ? 2 : qIndex <= 15 ? 3 : 4;
  const mcqs = getSoloMcqSeeds(slug);
  const diffMatches = mcqs.filter((q) => (q.difficulty ?? 2) === targetDiff);
  const basePool = diffMatches.length > 0 ? diffMatches : mcqs;
  const unseen = basePool.filter((q) => !recent.includes(q.text));
  const finalPool = unseen.length > 0 ? unseen : basePool;
  return finalPool[Math.floor(Math.random() * finalPool.length)];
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
