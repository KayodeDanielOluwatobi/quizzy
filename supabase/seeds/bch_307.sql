-- Seed BCH 307: Metabolism of Lipids (FUTA 300L Physiology & Biochemistry)
-- 6 stacked modules, 86 MCQ questions total, zero MTF

DELETE FROM public.course_sections WHERE course_code = 'BCH 307';
DELETE FROM public.study_materials WHERE course_code = 'BCH 307';

INSERT INTO public.course_sections (course_code, section_title, questions)
VALUES (
  'BCH 307',
  'Lipid Classification, Fatty Acids & Simple Lipids',
  $json$[
    {
      "id": 1,
      "type": "mcq",
      "question": "Which physical property best defines lipids as a broad class of biomolecules?",
      "options": [
        "They are polymers of repeating amino acid monomers",
        "They are insoluble in water but soluble in non-polar organic solvents",
        "They are highly soluble in water and insoluble in chloroform or ether",
        "They always contain a nitrogenous base attached to a pentose sugar"
      ],
      "correct": "They are insoluble in water but soluble in non-polar organic solvents",
      "difficulty": "easy",
      "explanation": "Lipids are chemically diverse biomolecules united primarily by a solubility property: they are largely insoluble in polar water but dissolve readily in non-polar organic solvents such as chloroform, ether, and benzene.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 307 Lecture 1: Properties & Classification of Lipids",
          "page": "Introduction & general properties",
          "excerpt": "Lipids are heterogeneous organic compounds insoluble in water and soluble in organic solvents like ether, chloroform, and benzene."
        }
      ]
    },
    {
      "id": 2,
      "type": "mcq",
      "question": "Approximately how much metabolic energy is yielded per gram of dietary fat (triacylglycerol) compared with carbohydrates and alcohol?",
      "options": [
        "4 kcal/g for fat, 9 kcal/g for carbohydrate, and 7 kcal/g for alcohol",
        "9 kcal/g for fat, 4 kcal/g for carbohydrate, and 7 kcal/g for alcohol",
        "7 kcal/g for fat, 4 kcal/g for carbohydrate, and 9 kcal/g for alcohol",
        "9 kcal/g for fat, 7 kcal/g for carbohydrate, and 4 kcal/g for alcohol"
      ],
      "correct": "9 kcal/g for fat, 4 kcal/g for carbohydrate, and 7 kcal/g for alcohol",
      "difficulty": "easy",
      "explanation": "Because fatty acid hydrocarbon chains are highly reduced and anhydrous, fats yield approximately 9 kcal/g on oxidation, more than double the 4 kcal/g from carbohydrates or proteins, while alcohol yields about 7 kcal/g.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 307 Lecture 1: Properties & Classification of Lipids",
          "page": "Energy value of lipids",
          "excerpt": "Fat supplies about 9 kcal/g, compared with 4 kcal/g for carbohydrates and proteins and 7 kcal/g for alcohol."
        }
      ]
    },
    {
      "id": 3,
      "type": "mcq",
      "question": "Which of the following is an example of a non-saponifiable lipid?",
      "options": [
        "Triacylglycerol",
        "Beeswax",
        "Cholesterol",
        "Phosphatidylcholine"
      ],
      "correct": "Cholesterol",
      "difficulty": "easy",
      "explanation": "Saponifiable lipids contain ester bonds that can be hydrolyzed by alkali to form soap (such as triacylglycerols, waxes, and phospholipids). Steroids like cholesterol and isoprenoids lack hydrolyzable fatty acid ester bonds and are non-saponifiable.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 307 Lecture 1: Properties & Classification of Lipids",
          "page": "Saponifiable vs non-saponifiable lipids",
          "excerpt": "Non-saponifiable lipids such as steroids, terpenes, and prostaglandins do not undergo alkaline hydrolysis to yield soaps."
        }
      ]
    },
    {
      "id": 4,
      "type": "mcq",
      "question": "Triacylglycerols (fats and oils) are classified as simple lipids because they are esters of fatty acids with which alcohol?",
      "options": [
        "Sphingosine",
        "Glycerol",
        "Cholesterol",
        "Ethanolamine"
      ],
      "correct": "Glycerol",
      "difficulty": "easy",
      "explanation": "Simple lipids yield only fatty acids and alcohols upon hydrolysis. Triacylglycerols are triesters of three fatty acid molecules linked to the three hydroxyl groups of glycerol.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 307 Lecture 1: Properties & Classification of Lipids",
          "page": "Simple lipids",
          "excerpt": "Simple lipids include fats and oils (triacylglycerols: esters of fatty acids with glycerol) and waxes (esters of fatty acids with long-chain monohydric alcohols)."
        }
      ]
    },
    {
      "id": 5,
      "type": "mcq",
      "question": "Which natural wax is derived from the leaves of a Brazilian palm tree and is widely used for glossy coatings and polishes?",
      "options": [
        "Spermaceti",
        "Beeswax",
        "Carnauba wax",
        "Lanolin"
      ],
      "correct": "Carnauba wax",
      "difficulty": "easy",
      "explanation": "Carnauba wax is a hard plant wax harvested from palm leaves. Beeswax is secreted by honeybees, and spermaceti is a waxy ester found in the head cavity of the sperm whale.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 307 Lecture 1: Properties & Classification of Lipids",
          "page": "Waxes",
          "excerpt": "Examples of biologically and commercially important waxes include carnauba wax, beeswax, and spermaceti."
        }
      ]
    },
    {
      "id": 6,
      "type": "mcq",
      "question": "Why are lipids stored as anhydrous droplets in adipose tissue without disrupting cellular osmotic pressure?",
      "options": [
        "They are water-insoluble and therefore do not attract hydration shells or raise cytosolic osmolarity",
        "They rapidly bind sodium and potassium ions to buffer intracellular tonicity",
        "They dissociate into weak acids that lower intracellular osmotic pressure",
        "They are stored exclusively inside the cell nucleus behind a double membrane"
      ],
      "correct": "They are water-insoluble and therefore do not attract hydration shells or raise cytosolic osmolarity",
      "difficulty": "medium",
      "explanation": "Unlike glycogen, which binds large amounts of water, hydrophobic triacylglycerols coalesce into compact anhydrous lipid droplets that exert negligible osmotic pressure and yield substantial metabolic water upon complete oxidation.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 307 Lecture 1: Properties & Classification of Lipids",
          "page": "Biological roles of lipids",
          "excerpt": "Stored fats are hydrophobic and anhydrous, avoiding osmotic pressure issues and supplying metabolic water during oxidation."
        },
        {
          "type": "past_question",
          "title": "FUTA BCH 307 Past Question (2023/2024)",
          "page": "Q1",
          "excerpt": "Discuss the properties and biological roles of lipids."
        }
      ]
    },
    {
      "id": 7,
      "type": "mcq",
      "question": "How does a cis double bond affect the structure and melting point of an unsaturated fatty acid compared with a saturated fatty acid of equal chain length?",
      "options": [
        "It creates a rigid kink that disrupts tight packing, lowering the melting point",
        "It straightens the hydrocarbon chain and promotes dense packing, raising the melting point",
        "It removes the carboxyl group, preventing hydrogen bonding with water",
        "It converts the fatty acid into a water-soluble amphipathic sterol"
      ],
      "correct": "It creates a rigid kink that disrupts tight packing, lowering the melting point",
      "difficulty": "medium",
      "explanation": "A cis double bond introduces a ~30-degree bend in the acyl tail. This kink prevents adjacent chains from packing tightly through van der Waals interactions, reducing the energy required to melt the lipid so unsaturated fats tend to be liquid oils at room temperature.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 307 Lecture 1: Properties & Classification of Lipids",
          "page": "Saturated vs unsaturated fatty acids",
          "excerpt": "Cis double bonds introduce kinks in unsaturated fatty acid chains, disrupting packing and lowering melting points compared with saturated fatty acids."
        },
        {
          "type": "past_question",
          "title": "FUTA BCH 307 Past Question (2022/2023 & 2023/2024)",
          "page": "Saturated vs unsaturated FA question",
          "excerpt": "Differentiate between saturated and unsaturated fatty acids in terms of structure and physical properties."
        }
      ]
    },
    {
      "id": 8,
      "type": "mcq",
      "question": "Which structural feature distinguishes biological waxes from triacylglycerols?",
      "options": [
        "Waxes contain phosphate groups esterified to glycerol",
        "Waxes are esters of long-chain fatty acids with long-chain monohydric alcohols",
        "Waxes contain four fused carbon rings instead of fatty acids",
        "Waxes always include at least one carbohydrate residue"
      ],
      "correct": "Waxes are esters of long-chain fatty acids with long-chain monohydric alcohols",
      "difficulty": "medium",
      "explanation": "Both waxes and triacylglycerols are simple lipids, but triacylglycerols use the trihydric alcohol glycerol, whereas waxes esterify a single long-chain fatty acid to a long-chain (often C16 to C30) monohydric alcohol, making them strongly water-repellent.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 307 Lecture 1: Properties & Classification of Lipids",
          "page": "Simple lipids: waxes",
          "excerpt": "Waxes are esters of long-chain saturated and unsaturated fatty acids with long-chain alcohols."
        }
      ]
    },
    {
      "id": 9,
      "type": "mcq",
      "question": "During lipid digestion in the small intestine, what is the primary physiological role of bile salts?",
      "options": [
        "To directly hydrolyze ester bonds at positions sn-1 and sn-3 of triacylglycerols",
        "To emulsify dietary fat droplets, increasing surface area for pancreatic lipase action",
        "To activate chylomicron triacylglycerol hydrolysis inside capillary beds",
        "To convert free fatty acids into ketone bodies inside intestinal enterocytes"
      ],
      "correct": "To emulsify dietary fat droplets, increasing surface area for pancreatic lipase action",
      "difficulty": "medium",
      "explanation": "Bile salts are amphipathic detergent-like molecules derived from cholesterol. They break large lipid globules into tiny emulsified droplets and mixed micelles so water-soluble pancreatic lipase can efficiently hydrolyze triacylglycerols.",
      "sources": [
        {
          "type": "past_question",
          "title": "FUTA BCH 307 Past Question (2018/2019 & 2019/2020)",
          "page": "Lipid digestion & absorption review",
          "excerpt": "Explain the roles of bile acids and lipases in the digestion and absorption of dietary lipids."
        }
      ]
    },
    {
      "id": 10,
      "type": "mcq",
      "question": "Pancreatic lipase preferentially hydrolyzes triacylglycerols at which ester positions to generate absorption products?",
      "options": [
        "Only the sn-2 position, yielding 1,3-diacylglycerol and one free fatty acid",
        "The sn-1 and sn-3 positions, yielding 2-monoacylglycerol and two free fatty acids",
        "All three positions simultaneously, yielding free glycerol and three fatty acids",
        "Only double-bond carbons within unsaturated fatty acid tails"
      ],
      "correct": "The sn-1 and sn-3 positions, yielding 2-monoacylglycerol and two free fatty acids",
      "difficulty": "medium",
      "explanation": "Pancreatic lipase cleaves the outer primary ester bonds at sn-1 and sn-3, releasing two free fatty acids and a 2-monoacylglycerol, which are then incorporated into mixed micelles for enterocyte absorption.",
      "sources": [
        {
          "type": "past_question",
          "title": "FUTA BCH 307 Past Question (2018/2019 & 2019/2020)",
          "page": "Lipid digestion & absorption review",
          "excerpt": "Explain the roles of bile acids and lipases in lipid digestion and absorption."
        }
      ]
    },
    {
      "id": 11,
      "type": "mcq",
      "question": "What does the chemical process of saponification accomplish when a triacylglycerol is heated with aqueous NaOH?",
      "options": [
        "It adds hydrogen atoms across double bonds to harden liquid oils",
        "It hydrolyzes ester bonds to yield glycerol and sodium salts of fatty acids (soaps)",
        "It oxidizes unsaturated chains into volatile aldehydes and ketones",
        "It esterifies free fatty acids with cholesterol to form cholesteryl esters"
      ],
      "correct": "It hydrolyzes ester bonds to yield glycerol and sodium salts of fatty acids (soaps)",
      "difficulty": "medium",
      "explanation": "Saponification is alkaline hydrolysis of esterified lipids. Heating a triacylglycerol with NaOH (or KOH) cleaves the three ester linkages, producing glycerol and carboxylate salts (soaps) that act as emulsifying agents.",
      "sources": [
        {
          "type": "past_question",
          "title": "FUTA BCH 307 Past Question (2018/2019 & 2019/2020)",
          "page": "Chemical properties of fats and oils",
          "excerpt": "Describe key chemical properties and reactions of fats and oils, including saponification, hydrogenation, and rancidity."
        }
      ]
    },
    {
      "id": 12,
      "type": "mcq",
      "question": "Why does oxidative rancidity develop more rapidly in vegetable oils rich in polyunsaturated fatty acids than in solid saturated fats?",
      "options": [
        "Double bonds (especially methylene-interrupted ones) are easily attacked by oxygen free radicals, forming peroxides and volatile off-odor aldehydes",
        "Saturated chains absorb atmospheric water that prevents bacterial hydrolysis",
        "Polyunsaturated fatty acids spontaneously hydrolyze without enzymes at room temperature",
        "Saturated fatty acids act as strong reducing agents that destroy dissolved oxygen"
      ],
      "correct": "Double bonds (especially methylene-interrupted ones) are easily attacked by oxygen free radicals, forming peroxides and volatile off-odor aldehydes",
      "difficulty": "hard",
      "explanation": "Autoxidation targets bis-allylic hydrogen atoms adjacent to double bonds in polyunsaturated fatty acids. Lipid peroxidation generates hydroperoxides that break down into short-chain aldehydes and ketones responsible for rancid odor and flavor.",
      "sources": [
        {
          "type": "past_question",
          "title": "FUTA BCH 307 Past Question (2018/2019 & 2019/2020)",
          "page": "Chemical properties of fats and oils",
          "excerpt": "Review chemical properties of fats and oils including hydrogenation and rancidity."
        }
      ]
    },
    {
      "id": 13,
      "type": "mcq",
      "question": "How does complete oxidation of fat produce more metabolic water per gram than oxidation of carbohydrate or protein, an adaptation crucial for desert animals like camels?",
      "options": [
        "Fat contains a higher proportion of hydrogen atoms relative to carbon and oxygen, generating more H2O when reduced coenzymes transfer electrons to O2",
        "Triacylglycerols store intact water molecules trapped inside their ester linkages",
        "Fatty acids bypass the electron transport chain and condense directly into water",
        "Beta-oxidation generates water through direct decarboxylation of acetyl-CoA"
      ],
      "correct": "Fat contains a higher proportion of hydrogen atoms relative to carbon and oxygen, generating more H2O when reduced coenzymes transfer electrons to O2",
      "difficulty": "hard",
      "explanation": "Because fatty acids are far more reduced (rich in C-H bonds and low in oxygen) than carbohydrates, their complete oxidation delivers many more NADH and FADH2 electrons to molecular oxygen in Complex IV, producing roughly 1.07 g of metabolic water per gram of fat oxidized.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 307 Lecture 1: Properties & Classification of Lipids",
          "page": "Metabolic water & physiological roles",
          "excerpt": "Oxidation of lipids yields a high amount of metabolic water alongside 9 kcal/g of energy."
        }
      ]
    },
    {
      "id": 14,
      "type": "mcq",
      "question": "During partial catalytic hydrogenation of liquid vegetable oils, which unwanted structural change can occur alongside increasing the melting point?",
      "options": [
        "Isomerization of some remaining cis double bonds into trans double bonds",
        "Conversion of glycerol into a four-ring steroid nucleus",
        "Cleavage of all ester bonds into free cholesterol and water",
        "Substitution of oxygen atoms into every hydrocarbon tail"
      ],
      "correct": "Isomerization of some remaining cis double bonds into trans double bonds",
      "difficulty": "hard",
      "explanation": "Partial hydrogenation saturates some double bonds to raise melting point and shelf stability, but the metal catalyst can also allow remaining double bonds to rotate into the more thermodynamically stable trans configuration, which packs like a saturated fat and raises cardiovascular risk.",
      "sources": [
        {
          "type": "past_question",
          "title": "FUTA BCH 307 Past Question (2018/2019 & 2019/2020)",
          "page": "Chemical properties of fats and oils",
          "excerpt": "Explain hydrogenation and chemical properties of fats and oils."
        },
        {
          "type": "lecture_note",
          "title": "BCH 307 Lecture 1: Properties & Classification of Lipids",
          "page": "Saturated vs unsaturated fatty acids",
          "excerpt": "Double-bond geometry (cis vs trans) governs chain packing and melting behavior."
        }
      ]
    }
  ]$json$::jsonb
);

INSERT INTO public.course_sections (course_code, section_title, questions)
VALUES (
  'BCH 307',
  'Complex Lipids, Membranes & Plasma Lipoproteins',
  $json$[
    {
      "id": 1,
      "type": "mcq",
      "question": "What is the simplest glycerophospholipid, serving as the metabolic precursor for other phospholipids such as PC, PE, PS, and PI?",
      "options": [
        "Sphingomyelin",
        "Phosphatidate (phosphatidic acid)",
        "Cerebroside",
        "Dipalmitoylphosphatidylcholine"
      ],
      "correct": "Phosphatidate (phosphatidic acid)",
      "difficulty": "easy",
      "explanation": "Phosphatidate consists of a glycerol backbone esterified to two fatty acids at sn-1 and sn-2 and a single unsubstituted phosphate group at sn-3, making it the simplest phospholipid and key biosynthetic intermediate.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 307 Lecture 2: Complex Lipids & Steroids",
          "page": "Glycerophospholipids",
          "excerpt": "Phosphatidate is the simplest phospholipid; addition of head groups such as choline, ethanolamine, glycerol, inositol, or serine produces PC, PE, PG, PI, and PS."
        }
      ]
    },
    {
      "id": 2,
      "type": "mcq",
      "question": "In glycerophospholipids, which backbone carbons carry the two fatty acid chains versus the polar phosphate head group?",
      "options": [
        "Fatty acids at sn-1 and sn-2; phosphate head group at sn-3",
        "Fatty acids at sn-2 and sn-3; phosphate head group at sn-1",
        "Fatty acids at sn-1 and sn-3; phosphate head group at sn-2",
        "All three fatty acids at sn-1 to sn-3; phosphate attached to a fatty acid tail"
      ],
      "correct": "Fatty acids at sn-1 and sn-2; phosphate head group at sn-3",
      "difficulty": "easy",
      "explanation": "Under stereospecific numbering (sn) of glycerol, sn-1 typically holds a saturated fatty acid, sn-2 often holds an unsaturated fatty acid, and sn-3 carries the phosphodiester-linked polar head group.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 307 Lecture 2: Complex Lipids & Steroids",
          "page": "Glycerol sn-numbering",
          "excerpt": "Phospholipids contain fatty acyl chains at sn-1 and sn-2 of glycerol and a polar phosphate-containing head group at sn-3."
        }
      ]
    },
    {
      "id": 3,
      "type": "mcq",
      "question": "Which phospholipid acts as the principal pulmonary surfactant preventing alveolar collapse in newborns?",
      "options": [
        "Phosphatidylinositol (PI)",
        "Dipalmitoylphosphatidylcholine (DPPC)",
        "Sphingomyelin",
        "Phosphatidylserine (PS)"
      ],
      "correct": "Dipalmitoylphosphatidylcholine (DPPC)",
      "difficulty": "easy",
      "explanation": "DPPC (a saturated lecithin with two palmitoyl chains) lowers surface tension inside the alveoli. Insufficient DPPC production in premature infants causes neonatal respiratory distress syndrome (alveolar collapse).",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 307 Lecture 2: Complex Lipids & Steroids",
          "page": "Functions of phospholipids",
          "excerpt": "Dipalmitoylphosphatidylcholine (DPPC) functions as lung surfactant to prevent collapse of alveoli, especially critical in premature newborns."
        }
      ]
    },
    {
      "id": 4,
      "type": "mcq",
      "question": "How is the fatty acid attached to the sphingosine backbone in sphingomyelin?",
      "options": [
        "By an ester bond to a hydroxyl group",
        "By an amide bond to the amino group",
        "By a glycosidic bond to a glucose ring",
        "By a thioester bond to coenzyme A"
      ],
      "correct": "By an amide bond to the amino group",
      "difficulty": "easy",
      "explanation": "Unlike glycerophospholipids (which use ester bonds to glycerol), sphingomyelin links a fatty acid to sphingosine via an amide bond (forming ceramide) and attaches phosphocholine at the terminal hydroxyl group.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 307 Lecture 2: Complex Lipids & Steroids",
          "page": "Sphingolipids & sphingomyelin",
          "excerpt": "Sphingomyelin contains a fatty acid linked via an amide bond to sphingosine and is abundant in the myelin sheath surrounding nerve axons."
        }
      ]
    },
    {
      "id": 5,
      "type": "mcq",
      "question": "Which plasma lipoprotein class is the largest in diameter and lowest in density, carrying dietary triacylglycerols from the intestine?",
      "options": [
        "HDL",
        "LDL",
        "VLDL",
        "Chylomicrons"
      ],
      "correct": "Chylomicrons",
      "difficulty": "easy",
      "explanation": "Chylomicrons have a density below 0.95 g/cm3 and diameters of 750 to 12,000 Angstroms. They are 84 to 89% triacylglycerol and only 1.5 to 2.5% protein, transporting exogenous dietary fat from intestinal epithelial cells via lymph to blood.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 307 Lecture 4.2: Lipoproteins",
          "page": "Page 4 table: Characteristics of major plasma lipoproteins",
          "excerpt": "Chylomicrons: density <0.95 g/cm3, diameter 750-12,000 A, mass 400,000 kD, 84-89% TAG, 1.5-2.5% protein."
        },
        {
          "type": "lecture_note",
          "title": "BCH 307 Lecture 3: Eicosanoids & Lipoproteins",
          "page": "Lipoprotein classes",
          "excerpt": "Chylomicrons are the largest and least dense lipoproteins, transporting dietary triacylglycerols from the intestine."
        }
      ]
    },
    {
      "id": 6,
      "type": "mcq",
      "question": "Which lipid aggregate forms a single-layered sphere with hydrophobic tails packed inward and polar head groups facing water, characteristic of soaps and bile salt carriers?",
      "options": [
        "Lipid bilayer",
        "Liposome",
        "Micelle",
        "Monolayer film at an air-water interface"
      ],
      "correct": "Micelle",
      "difficulty": "easy",
      "explanation": "Single-tailed amphipathic molecules are wedge-shaped and spontaneously assemble into spherical micelles driven by the hydrophobic effect, concealing non-polar tails inside the core while exposing charged or polar heads to water.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 307 Lecture 3: Eicosanoids & Lipoproteins",
          "page": "Micelles, monolayers & bilayers",
          "excerpt": "Amphipathic lipids form micelles, monolayers, and bilayers in water due to the hydrophobic effect."
        },
        {
          "type": "past_question",
          "title": "FUTA BCH 307 Past Question (2022/2023 & 2023/2024)",
          "page": "Micelles & bilayers",
          "excerpt": "Describe the formation and structures of micelles, monolayers, and lipid bilayers."
        }
      ]
    },
    {
      "id": 7,
      "type": "mcq",
      "question": "Which phospholipid component is notably enriched in brain white matter and contributes to neural membrane structure and function?",
      "options": [
        "Docosahexaenoic acid (DHA)",
        "Stearic acid only",
        "Carnauba wax esters",
        "Unesterified squalene"
      ],
      "correct": "Docosahexaenoic acid (DHA)",
      "difficulty": "medium",
      "explanation": "BCH 307 notes highlight DHA (a long-chain polyunsaturated omega-3 fatty acid) incorporated into phospholipids as important for brain white matter composition and fluidity.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 307 Lecture 2: Complex Lipids & Steroids",
          "page": "Phospholipid functions",
          "excerpt": "Roles of phospholipids include DHA in brain white matter, DPPC lung surfactant, lymphocyte membrane cholesterol:phospholipid ratio, and pharmaceutical drug solubilizers."
        }
      ]
    },
    {
      "id": 8,
      "type": "mcq",
      "question": "What happens to the cholesterol-to-phospholipid ratio in lymphocyte plasma membranes with advancing age, as highlighted in the lecture notes?",
      "options": [
        "It affects membrane fluidity and contributes to altered lymphocyte immune function with age",
        "It converts lymphocytes into myelin-producing Schwann cells",
        "It eliminates all phospholipids from the outer leaflet of the bilayer",
        "It replaces the nucleus with a triacylglycerol droplet"
      ],
      "correct": "It affects membrane fluidity and contributes to altered lymphocyte immune function with age",
      "difficulty": "medium",
      "explanation": "Changes in the cholesterol:phospholipid ratio alter plasma membrane fluidity and receptor mobility in lymphocytes, influencing immune responsiveness during aging.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 307 Lecture 2: Complex Lipids & Steroids",
          "page": "Phospholipid functions",
          "excerpt": "The cholesterol:phospholipid ratio in lymphocyte membranes is linked to changes in immunity with age."
        }
      ]
    },
    {
      "id": 9,
      "type": "mcq",
      "question": "What are the five sequential stages of general lipoprotein metabolism listed in BCH 307 Lecture 4.2?",
      "options": [
        "Activation, Carnitine import, Oxidation, Thiolysis, Ketogenesis",
        "Synthesis, Transport, Uptake (receptor-mediated endocytosis), Degradation (LPL/HL), and Recycling",
        "Emulsification, Hydrogenation, Saponification, Peroxidation, and Excretion",
        "Transcription, Translation, Phosphorylation, Glycosylation, and Apoptosis"
      ],
      "correct": "Synthesis, Transport, Uptake (receptor-mediated endocytosis), Degradation (LPL/HL), and Recycling",
      "difficulty": "medium",
      "explanation": "Lipoprotein metabolism proceeds through five core phases: (1) synthesis in intestine/liver/periphery, (2) transport in blood, (3) tissue uptake via receptor-mediated endocytosis, (4) degradation by lipases like LPL and hepatic lipase (HL), and (5) recycling of components.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 307 Lecture 4.2: Lipoproteins",
          "page": "Page 6: Basic mechanisms of lipoprotein metabolism",
          "excerpt": "1. Synthesis, 2. Transport, 3. Uptake (receptor-mediated endocytosis), 4. Degradation (LPL and HL), 5. Recycling."
        }
      ]
    },
    {
      "id": 10,
      "type": "mcq",
      "question": "Which apolipoprotein on the surface of chylomicrons activates lipoprotein lipase (LPL) on capillary endothelial walls?",
      "options": [
        "Apo B-48",
        "Apo C-II",
        "Apo A-I",
        "Apo B-100"
      ],
      "correct": "Apo C-II",
      "difficulty": "medium",
      "explanation": "Apo C-II activates capillary-bound LPL, which hydrolyzes core triacylglycerols of chylomicrons (and VLDL) into free fatty acids and monoacylglycerols for uptake by muscle and adipose tissue. Deficiency of Apo C-II causes severe hypertriglyceridemia.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 307 Lecture 4.2: Lipoproteins",
          "page": "Page 1: Formation of lipoproteins",
          "excerpt": "Apoprotein CII on the chylomicron surface activates Lipoprotein Lipase, an enzyme attached to the lumenal surface of small blood vessels."
        }
      ]
    },
    {
      "id": 11,
      "type": "mcq",
      "question": "After LPL strips triacylglycerols from chylomicrons, which apolipoprotein mediates receptor-mediated uptake of chylomicron remnants by liver cells?",
      "options": [
        "Apoprotein E (Apo E)",
        "Apoprotein A-I (Apo A-I)",
        "Apoprotein D (Apo D)",
        "Apoprotein C-I (Apo C-I)"
      ],
      "correct": "Apoprotein E (Apo E)",
      "difficulty": "medium",
      "explanation": "Shrunken chylomicron remnants are relatively enriched in cholesteryl esters. Hepatocyte surface receptors recognize Apo E on the remnant particle and internalize it via receptor-mediated endocytosis.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 307 Lecture 4.2: Lipoproteins",
          "page": "Page 2: Chylomicron remnant clearance",
          "excerpt": "Chylomicron remnants are taken up by liver cells via receptor-mediated endocytosis. The process involves recognition of apoprotein E by receptors on the liver cell surface."
        }
      ]
    },
    {
      "id": 12,
      "type": "mcq",
      "question": "Which structural protein constitutes approximately 70% of the total protein in HDL and inversely correlates with atherosclerosis risk?",
      "options": [
        "Apolipoprotein B-100",
        "Apolipoprotein A-I (apo A-I)",
        "Apolipoprotein B-48",
        "Apolipoprotein C-III"
      ],
      "correct": "Apolipoprotein A-I (apo A-I)",
      "difficulty": "medium",
      "explanation": "Apo A-I is the primary structural and functional apolipoprotein of HDL (~70% of HDL protein). High HDL (optimal >= 60 mg/dL) and elevated apo A-I drive reverse cholesterol transport from peripheral arteries back to the liver.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 307 Lecture 4.2: Lipoproteins",
          "page": "Page 4: HDL and apo A-I",
          "excerpt": "Apolipoprotein A-I (apo-A-1) constitutes approximately 70% of the protein in HDL and correlates with a low atherosclerosis risk. HDL drops with smoking and rises with exercise, moderate alcohol use, estrogen, and weight loss."
        }
      ]
    },
    {
      "id": 13,
      "type": "mcq",
      "question": "What are the optimal clinical plasma concentration targets cited in the notes for LDL ('bad' cholesterol) and HDL ('good' cholesterol)?",
      "options": [
        "LDL <= 100 mg/dL and HDL >= 60 mg/dL",
        "LDL >= 160 mg/dL and HDL <= 30 mg/dL",
        "LDL <= 200 mg/dL and HDL <= 40 mg/dL",
        "LDL = 0 mg/dL and HDL >= 10 mg/dL"
      ],
      "correct": "LDL <= 100 mg/dL and HDL >= 60 mg/dL",
      "difficulty": "medium",
      "explanation": "Keeping LDL at or below 100 mg/dL reduces the risk of oxidized LDL deposition and plaque formation in arterial walls, while HDL of 60 mg/dL or higher is considered protective against cardiovascular disease.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 307 Lecture 3: Eicosanoids & Lipoproteins",
          "page": "LDL & HDL clinical levels",
          "excerpt": "LDL optimal level is <= 100 mg/dL; HDL optimal level is >= 60 mg/dL."
        }
      ]
    },
    {
      "id": 14,
      "type": "mcq",
      "question": "Which ER-lumen protein plays an essential role during VLDL assembly in the liver by transferring lipids onto nascent apolipoprotein B-100 during translation?",
      "options": [
        "Lipoprotein lipase (LPL)",
        "Microsomal triglyceride transfer protein (MTP)",
        "Paraoxonase-1 (PON1)",
        "Carnitine palmitoyltransferase I (CPT-I)"
      ],
      "correct": "Microsomal triglyceride transfer protein (MTP)",
      "difficulty": "hard",
      "explanation": "MTP resides in the lumen of the hepatocyte endoplasmic reticulum and loads neutral lipids onto apo B-100 as it is translated into the ER lumen. Without sufficient lipid loading, apo B-100 is retro-translocated out of the ER for proteasomal degradation.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 307 Lecture 4.2: Lipoproteins",
          "page": "Pages 2-3: VLDL assembly & control",
          "excerpt": "MTP (microsomal triglyceride transfer protein), in the lumen of the ER in liver, facilitates transfer of lipids to apo B-100 while B-100 is being translocated during translation."
        }
      ]
    },
    {
      "id": 15,
      "type": "mcq",
      "question": "As VLDL is progressively converted to IDL and then to LDL in the bloodstream, how do its apolipoprotein profile and lipid core change?",
      "options": [
        "It loses Apo C and Apo E until only Apo B-100 remains on LDL, while % weight as cholesteryl esters rises sharply (35-40%)",
        "It acquires Apo B-48 and Apo A-I while its core fills with 85% triacylglycerol",
        "It loses all apolipoproteins and becomes a protein-free lipid droplet",
        "Its density drops below 0.95 g/cm3 and its diameter expands past 1,000 Angstroms"
      ],
      "correct": "It loses Apo C and Apo E until only Apo B-100 remains on LDL, while % weight as cholesteryl esters rises sharply (35-40%)",
      "difficulty": "hard",
      "explanation": "VLDL carries five apolipoprotein types (B-100, C-I, C-II, C-III, E) and 50-65% TAG. As LPL hydrolyzes TAG, particles shrink through IDL (density 1.006-1.019) to LDL (density 1.019-1.063, 35-40% cholesteryl esters, 7-10% TAG), retaining only Apo B-100 on its monolayer.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 307 Lecture 4.2: Lipoproteins",
          "page": "Pages 3-4: VLDL to LDL transition & table",
          "excerpt": "Whereas VLDL contains 5 apoprotein types (B-100, C-I, C-II, C-III, & E), only one protein, apoprotein B-100, is associated with the surface monolayer of LDL. LDL core is 35-40% cholesteryl esters."
        }
      ]
    },
    {
      "id": 16,
      "type": "mcq",
      "question": "In the overview diagram of lipoprotein metabolism (Lecture 4.2, page 8), which HDL-associated gene product protects against atherogenesis by inhibiting oxidation of LDL?",
      "options": [
        "Apo C-III",
        "Paraoxonase-1",
        "Apo B-48",
        "Microsomal triglyceride transfer protein"
      ],
      "correct": "Paraoxonase-1",
      "difficulty": "hard",
      "explanation": "HDL carries paraoxonase-1, an antioxidant enzyme that inhibits the oxidation of LDL particles. Because oxidized LDL promotes plaque formation in arterial walls, paraoxonase-1 contributes to HDL's atheroprotective function.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 307 Lecture 4.2: Lipoproteins",
          "page": "Pages 7-8: Lipoprotein overview & evaluated gene products",
          "excerpt": "LDL can become oxidized and lead to atherosclerosis; HDL-associated paraoxonase-1 inhibits oxidation. Apo A-V (APOA5) on TG-rich lipoproteins mediates hydrolysis by LPL."
        }
      ]
    }
  ]$json$::jsonb
);

INSERT INTO public.course_sections (course_code, section_title, questions)
VALUES (
  'BCH 307',
  'Isoprenoids, Steroids & Eicosanoids (Prostaglandins)',
  $json$[
    {
      "id": 1,
      "type": "mcq",
      "question": "What is the basic five-carbon building block of all isoprenoids (terpenoids)?",
      "options": [
        "Isoprene (2-methyl-1,3-butadiene, C5H8)",
        "Acetyl-CoA (C2)",
        "Glycerol (C3H8O3)",
        "Malonyl-CoA (C3)"
      ],
      "correct": "Isoprene (2-methyl-1,3-butadiene, C5H8)",
      "difficulty": "easy",
      "explanation": "Isoprenoids are built from repeating five-carbon isoprene (C5H8) units derived biochemically from activated precursors such as isopentenyl pyrophosphate (IPP).",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 307 Lecture 1: Properties & Classification of Lipids",
          "page": "Isoprenoids",
          "excerpt": "Isoprenoids are constructed from repeating 5-carbon isoprene (C5H8) units."
        }
      ]
    },
    {
      "id": 2,
      "type": "mcq",
      "question": "The characteristic fused four-ring nucleus of all steroids consists of:",
      "options": [
        "Three cyclohexane rings (6-membered) and one cyclopentane ring (5-membered)",
        "Four aromatic benzene rings arranged linearly",
        "Two cyclohexane rings and two cyclopentane rings",
        "Three cyclopentane rings and one cyclohexane ring"
      ],
      "correct": "Three cyclohexane rings (6-membered) and one cyclopentane ring (5-membered)",
      "difficulty": "easy",
      "explanation": "Steroids share the cyclopentanoperhydrophenanthrene core: three fused six-membered cyclohexane rings (A, B, C) and one five-membered cyclopentane ring (D).",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 307 Lecture 1 & Lecture 2",
          "page": "Steroids structure",
          "excerpt": "Steroids possess a fused four-ring nucleus composed of three cyclohexane rings and one cyclopentane ring."
        }
      ]
    },
    {
      "id": 3,
      "type": "mcq",
      "question": "Which 20-carbon polyunsaturated fatty acid released from membrane phospholipids serves as the primary precursor of most eicosanoids?",
      "options": [
        "Palmitic acid (C16:0)",
        "Stearic acid (C18:0)",
        "Arachidonic acid (C20:4)",
        "Butyric acid (C4:0)"
      ],
      "correct": "Arachidonic acid (C20:4)",
      "difficulty": "easy",
      "explanation": "Prostaglandins, thromboxanes, and leukotrienes (collectively eicosanoids, from Greek eikosi = 20) are synthesized primarily from arachidonic acid (20 carbons) liberated from the sn-2 position of membrane phospholipids.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 307 Lecture 3: Eicosanoids & Lipoproteins",
          "page": "Prostaglandin biosynthesis",
          "excerpt": "Arachidonic acid (20C) released from membrane phospholipids is the precursor for prostaglandins, thromboxanes, and leukotrienes."
        }
      ]
    },
    {
      "id": 4,
      "type": "mcq",
      "question": "Which enzyme releases arachidonic acid from membrane phospholipids to initiate eicosanoid synthesis?",
      "options": [
        "Phospholipase A2",
        "HMG-CoA reductase",
        "Lipoprotein lipase",
        "Thiolase"
      ],
      "correct": "Phospholipase A2",
      "difficulty": "easy",
      "explanation": "Phospholipase A2 cleaves the ester bond at the sn-2 position of membrane phospholipids (often phosphatidylinositol or phosphatidylcholine), freeing arachidonic acid for the COX and lipoxygenase pathways.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 307 Lecture 3: Eicosanoids & Lipoproteins",
          "page": "Release of arachidonic acid",
          "excerpt": "Phospholipase A2 catalyzes release of arachidonic acid from membrane phospholipids and is inhibited by corticosteroids."
        }
      ]
    },
    {
      "id": 5,
      "type": "mcq",
      "question": "Which class of anti-inflammatory drugs acts furthest upstream by inhibiting Phospholipase A2, blocking both prostaglandin and leukotriene production?",
      "options": [
        "Aspirin",
        "Ibuprofen",
        "Corticosteroids",
        "Statins"
      ],
      "correct": "Corticosteroids",
      "difficulty": "easy",
      "explanation": "Corticosteroids inhibit Phospholipase A2, preventing the release of arachidonic acid itself. By contrast, aspirin and other NSAIDs act downstream on cyclooxygenase (COX) only.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 307 Lecture 3: Eicosanoids & Lipoproteins",
          "page": "Inhibition of eicosanoid pathways",
          "excerpt": "Corticosteroids inhibit Phospholipase A2 (blocking arachidonate release), whereas aspirin and NSAIDs inhibit cyclooxygenase (COX)."
        }
      ]
    },
    {
      "id": 6,
      "type": "mcq",
      "question": "In eukaryotes, the activated isoprenoid precursor isopentenyl pyrophosphate (IPP) is synthesized from three molecules of which metabolite?",
      "options": [
        "Pyruvate and glyceraldehyde-3-phosphate",
        "Acetyl-CoA (via the mevalonate pathway)",
        "Glucose-6-phosphate",
        "Succinyl-CoA"
      ],
      "correct": "Acetyl-CoA (via the mevalonate pathway)",
      "difficulty": "medium",
      "explanation": "Eukaryotes (animals, fungi, and plant cytosol) synthesize IPP from three acetyl-CoA units via the mevalonate pathway, whereas bacteria and plant plastids use an alternate non-mevalonate pathway starting from pyruvate and glyceraldehyde-3-phosphate.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 307 Lecture 1: Properties & Classification of Lipids",
          "page": "Biosynthesis of IPP",
          "excerpt": "In eukaryotes, IPP arises from 3 acetyl-CoA molecules; in bacteria and plastids, it arises from pyruvate and glyceraldehyde-3-phosphate (GAP)."
        }
      ]
    },
    {
      "id": 7,
      "type": "mcq",
      "question": "Which two clinical conditions are specifically associated with excess cholesterol deposition or crystallization in the bloodstream and biliary tract?",
      "options": [
        "Atherosclerosis and gallstones",
        "Kwashiorkor and pellagra",
        "Rickets and scurvy",
        "Ketoacidosis and gout"
      ],
      "correct": "Atherosclerosis and gallstones",
      "difficulty": "medium",
      "explanation": "Although cholesterol is essential for cell membranes, bile acids, and steroid hormones, excess cholesterol promotes atherosclerotic plaques in arterial walls and precipitates as cholesterol gallstones in the gallbladder.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 307 Lecture 1: Properties & Classification of Lipids",
          "page": "Cholesterol & clinical relevance",
          "excerpt": "Cholesterol is a precursor to sex hormones and bile acids, but excess levels are implicated in atherosclerosis and gallstones."
        }
      ]
    },
    {
      "id": 8,
      "type": "mcq",
      "question": "Which two enzymatic pathways diverge from free arachidonic acid to form prostaglandins/thromboxanes versus leukotrienes?",
      "options": [
        "Cyclooxygenase (COX) pathway produces prostaglandins/thromboxanes; Lipoxygenase (LOX) pathway produces leukotrienes",
        "Lipoxygenase (LOX) pathway produces prostaglandins; Cyclooxygenase (COX) pathway produces leukotrienes",
        "Beta-oxidation produces prostaglandins; Ketogenesis produces leukotrienes",
        "HMG-CoA reductase produces prostaglandins; Phospholipase A2 produces leukotrienes"
      ],
      "correct": "Cyclooxygenase (COX) pathway produces prostaglandins/thromboxanes; Lipoxygenase (LOX) pathway produces leukotrienes",
      "difficulty": "medium",
      "explanation": "COX converts arachidonic acid to the cyclic endoperoxides PGG2 and PGH2 (precursors of PGD2, PGE2, PGF2a, PGI2, and TXA2). Lipoxygenase generates linear hydroperoxides (HPETEs), HETEs, and leukotrienes (LTA4 to LTE4).",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 307 Lecture 3: Eicosanoids & Lipoproteins",
          "page": "COX vs Lipoxygenase pathways",
          "excerpt": "COX yields PGG2/PGH2 -> PGD2, PGE2, PGF2a, PGI2, TXA2; Lipoxygenase yields HPETE -> HETE and leukotrienes (LTA4-E4)."
        }
      ]
    },
    {
      "id": 9,
      "type": "mcq",
      "question": "How do thromboxane A2 (TXA2) and prostacyclin (PGI2) act as physiological antagonists in vascular hemostasis?",
      "options": [
        "TXA2 promotes platelet aggregation and vasoconstriction; PGI2 inhibits clotting and promotes vasodilation",
        "TXA2 inhibits platelet aggregation; PGI2 stimulates blood clot formation",
        "Both TXA2 and PGI2 exclusively induce bronchoconstriction in asthma",
        "TXA2 protects gastric mucosa; PGI2 induces uterine contractions during labor"
      ],
      "correct": "TXA2 promotes platelet aggregation and vasoconstriction; PGI2 inhibits clotting and promotes vasodilation",
      "difficulty": "medium",
      "explanation": "Platelets synthesize TXA2 to trigger aggregation and vasoconstriction during clot formation, while vascular endothelial cells produce prostacyclin (PGI2) to oppose clotting and dilate blood vessels.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 307 Lecture 1 & Lecture 3",
          "page": "Physiological actions of prostaglandins",
          "excerpt": "TXA2 stimulates clotting/platelet aggregation whereas PGI2 (prostacyclin) opposes clotting."
        }
      ]
    },
    {
      "id": 10,
      "type": "mcq",
      "question": "Which eicosanoid subclass generated by the lipoxygenase pathway is strongly implicated in airway bronchoconstriction during asthma?",
      "options": [
        "Leukotrienes (LTA4 to LTE4)",
        "Prostacyclin (PGI2)",
        "Prostaglandin E2 (PGE2)",
        "Cholesteryl esters"
      ],
      "correct": "Leukotrienes (LTA4 to LTE4)",
      "difficulty": "medium",
      "explanation": "Leukotrienes (especially cysteinyl leukotrienes LTC4, LTD4, and LTE4) are potent bronchoconstrictors and inflammatory mediators in asthma and allergic reactions.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 307 Lecture 1 & Lecture 3",
          "page": "Leukotrienes & asthma",
          "excerpt": "Leukotrienes derived from the lipoxygenase pathway mediate bronchoconstriction and inflammation in asthma."
        }
      ]
    },
    {
      "id": 11,
      "type": "mcq",
      "question": "Which prostaglandin is clinically used to soften the cervix and induce labor, and also helps protect the stomach lining by stimulating mucus secretion?",
      "options": [
        "PGE2",
        "TXA2",
        "LTA4",
        "HMG-CoA"
      ],
      "correct": "PGE2",
      "difficulty": "medium",
      "explanation": "PGE2 promotes uterine smooth muscle contraction (labor induction) and protects the gastric mucosa by stimulating protective mucus/bicarbonate secretion and limiting acid output.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 307 Lecture 1 & Lecture 3",
          "page": "Prostaglandin functions",
          "excerpt": "Prostaglandins such as PGE2 stimulate labor contractions and promote protective GI mucus secretion."
        }
      ]
    },
    {
      "id": 12,
      "type": "mcq",
      "question": "Why does long-term high-dose use of aspirin or non-selective NSAIDs increase the risk of gastric ulcers?",
      "options": [
        "They inhibit COX-dependent synthesis of gastroprotective prostaglandins (like PGE2), reducing mucus secretion and mucosal blood flow",
        "They stimulate Phospholipase A2 to digest gastric epithelial phospholipids",
        "They block bile salt synthesis so dietary fats erode the stomach wall",
        "They irreversibly convert prostacyclin into leukotrienes inside parietal cells"
      ],
      "correct": "They inhibit COX-dependent synthesis of gastroprotective prostaglandins (like PGE2), reducing mucus secretion and mucosal blood flow",
      "difficulty": "hard",
      "explanation": "By blocking cyclooxygenase, NSAIDs suppress not only inflammatory pain mediators but also basal PGE2/PGI2 needed to maintain the gastric mucus-bicarbonate barrier, exposing the lining to hydrochloric acid.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 307 Lecture 1 & Lecture 3",
          "page": "COX inhibition & GI mucosa",
          "excerpt": "NSAIDs/aspirin inhibit COX; prostaglandins maintain protective GI mucus secretion."
        }
      ]
    },
    {
      "id": 13,
      "type": "mcq",
      "question": "Why can low-dose aspirin selectively reduce blood clotting risk over time while endothelial cells recover prostacyclin (PGI2) production faster than platelets recover TXA2?",
      "options": [
        "Platelets lack a nucleus and cannot synthesize new COX after irreversible aspirin inhibition, whereas endothelial cells can transcribe new COX enzyme",
        "Aspirin binds reversibly to platelets but destroys endothelial DNA",
        "Endothelial cells synthesize PGI2 exclusively through the lipoxygenase pathway",
        "Platelets store aspirin inside mitochondria for 30 days"
      ],
      "correct": "Platelets lack a nucleus and cannot synthesize new COX after irreversible aspirin inhibition, whereas endothelial cells can transcribe new COX enzyme",
      "difficulty": "hard",
      "explanation": "Aspirin irreversibly inhibits COX. Anucleate platelets cannot replace inhibited COX for their 7 to 10 day lifespan, permanently reducing TXA2, whereas nucleated endothelial cells rapidly resynthesize COX to restore protective PGI2.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 307 Lecture 3: Eicosanoids & Lipoproteins",
          "page": "COX inhibition, TXA2 vs PGI2",
          "excerpt": "Aspirin inhibits COX; TXA2 promotes clotting while PGI2 opposes clotting."
        }
      ]
    },
    {
      "id": 14,
      "type": "mcq",
      "question": "In the COX pathway, which two short-lived cyclic endoperoxide intermediates serve as the direct common precursors of PGD2, PGE2, PGF2a, PGI2, and TXA2?",
      "options": [
        "PGG2 and PGH2",
        "HPETE and HETE",
        "LTA4 and LTB4",
        "GPP and FPP"
      ],
      "correct": "PGG2 and PGH2",
      "difficulty": "hard",
      "explanation": "Cyclooxygenase first adds two oxygen molecules to arachidonic acid to form PGG2, then its peroxidase activity reduces PGG2 to PGH2. Cell-specific synthases then convert PGH2 into the biologically active prostaglandins, prostacyclin, or thromboxanes.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 307 Lecture 3: Eicosanoids & Lipoproteins",
          "page": "COX pathway intermediates",
          "excerpt": "Arachidonic acid via COX -> PGG2 -> PGH2 -> PGD2, PGE2, PGF2a, PGI2, TXA2."
        },
        {
          "type": "past_question",
          "title": "FUTA BCH 307 Past Question (2022/2023 & 2023/2024)",
          "page": "Prostaglandins",
          "excerpt": "Discuss the biosynthesis, classification, and physiological roles of prostaglandins."
        }
      ]
    }
  ]$json$::jsonb
);

INSERT INTO public.course_sections (course_code, section_title, questions)
VALUES (
  'BCH 307',
  'Fatty Acid Activation, Carnitine Shuttle & Beta-Oxidation',
  $json$[
    {
      "id": 1,
      "type": "mcq",
      "question": "In which subcellular compartment does the main pathway of fatty acid beta-oxidation take place in eukaryotic cells?",
      "options": [
        "Cytosol",
        "Mitochondrial matrix",
        "Lysosomal lumen",
        "Smooth endoplasmic reticulum"
      ],
      "correct": "Mitochondrial matrix",
      "difficulty": "easy",
      "explanation": "Beta-oxidation occurs primarily in the mitochondrial matrix (with very-long-chain fatty acids initially shortened in peroxisomes), allowing immediate delivery of acetyl-CoA, NADH, and FADH2 to the TCA cycle and electron transport chain.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 307 Lecture 4.2: Beta-Oxidation of Fatty Acids",
          "page": "Pages 9-10: Subcellular location",
          "excerpt": "Subcellular location: matrix of mitochondria. Although some fatty acids are oxidized in peroxisomes."
        }
      ]
    },
    {
      "id": 2,
      "type": "mcq",
      "question": "Why is the catabolic pathway named 'beta-oxidation'?",
      "options": [
        "It oxidizes the beta-carbon (C3, counting from the carboxyl carbon inclusively) to form a C=O keto bond",
        "It oxidizes only beta-carotene and related isoprenoids",
        "It takes place exclusively in pancreatic beta-cells",
        "It removes only branched methyl groups at the omega end of the fatty acid"
      ],
      "correct": "It oxidizes the beta-carbon (C3, counting from the carboxyl carbon inclusively) to form a C=O keto bond",
      "difficulty": "easy",
      "explanation": "During each cycle, C3 (the beta-carbon counting from the carboxyl carbon C1) is progressively oxidized to a carbonyl (C=O) group before thiolase cleaves between C2 (alpha) and C3 (beta).",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 307 Lecture 4.2: Beta-Oxidation of Fatty Acids",
          "page": "Page 9: Definition",
          "excerpt": "The beta carbon of the fatty acid is oxidized, and a C=O bond is formed. The beta carbon is C3 counting from the carboxyl carbon inclusively."
        }
      ]
    },
    {
      "id": 3,
      "type": "mcq",
      "question": "Which regulatory enzyme controls the entry of long-chain fatty acyl groups into the mitochondrial matrix via the carnitine shuttle?",
      "options": [
        "Carnitine acyltransferase I (CPT-I / CAT-I)",
        "Acyl-CoA dehydrogenase",
        "Enoyl-CoA hydratase",
        "Thiolase"
      ],
      "correct": "Carnitine acyltransferase I (CPT-I / CAT-I)",
      "difficulty": "easy",
      "explanation": "Located on the outer mitochondrial membrane, CPT-I (CAT-I) transfers the fatty acyl group from CoA to carnitine and is the key rate-limiting, malonyl-CoA-inhibited step controlling beta-oxidation.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 307 Lecture 4.2: Beta-Oxidation of Fatty Acids",
          "page": "Page 10: Regulatory enzyme",
          "excerpt": "Regulatory enzyme: carnitine acyltransferase I."
        },
        {
          "type": "past_question",
          "title": "FUTA BCH 307 Past Question (2018/2019 & 2019/2020)",
          "page": "FA activation & carnitine shuttle",
          "excerpt": "Explain fatty acid activation and transport into mitochondria via the carnitine shuttle."
        }
      ]
    },
    {
      "id": 4,
      "type": "mcq",
      "question": "What are the three sequential products released during every regular cycle of fatty acid beta-oxidation?",
      "options": [
        "1 FADH2, 1 NADH (+ H+), and 1 Acetyl-CoA",
        "2 FADH2, 1 NADPH, and 1 Malonyl-CoA",
        "1 ATP, 2 CO2, and 1 Citrate",
        "1 GTP, 1 FADH2, and 1 Pyruvate"
      ],
      "correct": "1 FADH2, 1 NADH (+ H+), and 1 Acetyl-CoA",
      "difficulty": "easy",
      "explanation": "Each round of beta-oxidation shortens the acyl-CoA chain by two carbons and yields one FADH2, one NADH (+ H+), and one acetyl-CoA molecule.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 307 Lecture 4.2: Beta-Oxidation of Fatty Acids",
          "page": "Page 12: Products per cycle",
          "excerpt": "For every cycle, the acyl-CoA unit is shortened by two carbon atoms. Concomitantly, one molecule of FADH2, NADH and acetyl-CoA are formed."
        }
      ]
    },
    {
      "id": 5,
      "type": "mcq",
      "question": "Which human tissues rely on fuels other than fatty acids for their primary energy requirements (listed as exceptions in Lecture 4.2)?",
      "options": [
        "Liver and skeletal muscle",
        "Central nervous system (brain) and adrenal medulla",
        "Cardiac muscle and renal cortex",
        "Adipose tissue and liver"
      ],
      "correct": "Central nervous system (brain) and adrenal medulla",
      "difficulty": "easy",
      "explanation": "Lecture 4.2 notes that fatty acids are oxidized in liver, skeletal muscle, and most tissues with the exception of the CNS (blood-brain barrier limits long-chain fatty acid entry) and the adrenal medulla.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 307 Lecture 4.2: Beta-Oxidation of Fatty Acids",
          "page": "Pages 10-11: Organ location",
          "excerpt": "Organ location: liver, skeletal muscles and other tissues with exception to CNS. Tissues such as the adrenal medulla do not use fatty acids for their energy requirements."
        }
      ]
    },
    {
      "id": 6,
      "type": "mcq",
      "question": "What are the three overarching stages of fatty acid degradation in the cell?",
      "options": [
        "1. Activation to acyl-CoA, 2. Transport into mitochondria via carnitine, 3. Beta-oxidation in the mitochondrial matrix",
        "1. Hydrogenation, 2. Saponification, 3. Esterification",
        "1. Glycolysis, 2. Pentose phosphate pathway, 3. Urea cycle",
        "1. Citrate export, 2. Carboxylation to malonyl-CoA, 3. Reduction by NADPH"
      ],
      "correct": "1. Activation to acyl-CoA, 2. Transport into mitochondria via carnitine, 3. Beta-oxidation in the mitochondrial matrix",
      "difficulty": "medium",
      "explanation": "Complete fatty acid degradation proceeds through three classic stages: cytosolic activation to acyl-CoA (acyl-CoA synthetase), transport across the inner mitochondrial membrane via the carnitine shuttle, and four-step cyclic beta-oxidation in the matrix (followed by TCA/ETC).",
      "sources": [
        {
          "type": "past_question",
          "title": "FUTA BCH 307 Past Question (2022/2023)",
          "page": "FA degradation",
          "excerpt": "Outline the three steps involved in fatty acid degradation."
        }
      ]
    },
    {
      "id": 7,
      "type": "mcq",
      "question": "During activation of a free fatty acid by acyl-CoA synthetase, ATP is cleaved to AMP + PPi (which is rapidly hydrolyzed to 2 Pi). What is the net energy cost of activation?",
      "options": [
        "1 ATP equivalent",
        "2 ATP equivalents",
        "4 ATP equivalents",
        "Zero ATP (it generates 1 GTP)"
      ],
      "correct": "2 ATP equivalents",
      "difficulty": "medium",
      "explanation": "Breaking two high-energy phosphoanhydride bonds (ATP -> AMP + PPi, then PPi -> 2 Pi via inorganic pyrophosphatase) drives activation irreversibly forward at the cost of 2 ATP equivalents.",
      "sources": [
        {
          "type": "past_question",
          "title": "FUTA BCH 307 Past Question (2018/2019 & 2019/2020)",
          "page": "FA activation & ATP accounting",
          "excerpt": "Explain fatty acid activation and calculate the net ATP yield of palmitate and arachidic acid."
        }
      ]
    },
    {
      "id": 8,
      "type": "mcq",
      "question": "Which enzyme catalyzes Step 1 of beta-oxidation, creating a trans-delta2 double bond between C2 and C3?",
      "options": [
        "Acyl-CoA dehydrogenase (using FAD)",
        "Enoyl-CoA hydratase (adding H2O)",
        "3-hydroxyacyl-CoA dehydrogenase (using NAD+)",
        "Thiolase (using CoA-SH)"
      ],
      "correct": "Acyl-CoA dehydrogenase (using FAD)",
      "difficulty": "medium",
      "explanation": "Step 1 is an FAD-dependent oxidation catalyzed by acyl-CoA dehydrogenase, forming trans-delta2-enoyl-CoA and reducing FAD to FADH2.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 307 Lecture 4.2: Beta-Oxidation of Fatty Acids",
          "page": "Page 11: Steps in beta-oxidation",
          "excerpt": "1. Acyl-CoA dehydrogenase creates a trans double bond between C2 and C3 to produce trans-delta2-enoyl-CoA, reducing FAD to FADH2."
        }
      ]
    },
    {
      "id": 9,
      "type": "mcq",
      "question": "Which is the correct sequence of the four recurring enzymes in one cycle of mitochondrial beta-oxidation?",
      "options": [
        "Acyl-CoA dehydrogenase -> Enoyl-CoA hydratase -> 3-hydroxyacyl-CoA dehydrogenase -> Thiolase",
        "Enoyl-CoA hydratase -> Acyl-CoA dehydrogenase -> Thiolase -> 3-hydroxyacyl-CoA dehydrogenase",
        "Thiolase -> 3-hydroxyacyl-CoA dehydrogenase -> Enoyl-CoA hydratase -> Acyl-CoA dehydrogenase",
        "Acyl-CoA synthetase -> CPT-I -> HMG-CoA lyase -> Thiolase"
      ],
      "correct": "Acyl-CoA dehydrogenase -> Enoyl-CoA hydratase -> 3-hydroxyacyl-CoA dehydrogenase -> Thiolase",
      "difficulty": "medium",
      "explanation": "The classic four-step rhythm is: Oxidation (FAD), Hydration (H2O), Oxidation (NAD+), and Thiolytic cleavage (CoA-SH). Notice how this mirrors succinate -> fumarate -> malate -> oxaloacetate in the TCA cycle.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 307 Lecture 4.2: Beta-Oxidation of Fatty Acids",
          "page": "Page 11: Steps in beta-oxidation",
          "excerpt": "1. Acyl-CoA dehydrogenase, 2. Enoyl-CoA hydratase, 3. 3-hydroxyacyl-CoA dehydrogenase, 4. Thiolase."
        }
      ]
    },
    {
      "id": 10,
      "type": "mcq",
      "question": "What occurs during the final cycle of beta-oxidation of an even-chain fatty acid (when a 4-carbon acetoacetyl-CoA remains)?",
      "options": [
        "Thiolase cleaves it into two separate acetyl-CoA molecules instead of one acyl-CoA and one acetyl-CoA",
        "It is released intact as free butyric acid into the bloodstream",
        "It yields three acetyl-CoA molecules plus one CO2",
        "It skips both oxidation steps and undergoes direct hydration"
      ],
      "correct": "Thiolase cleaves it into two separate acetyl-CoA molecules instead of one acyl-CoA and one acetyl-CoA",
      "difficulty": "medium",
      "explanation": "For an even-chain fatty acid with 2n carbons, complete cleavage requires (n - 1) cycles and yields n molecules of acetyl-CoA because the last thiolase cleavage splits C4 into two C2 acetyl-CoA units.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 307 Lecture 4.2: Beta-Oxidation of Fatty Acids",
          "page": "Page 12: Final cycle",
          "excerpt": "The final cycle produces two separate acetyl-CoAs, instead of one acyl-CoA and one acetyl-CoA."
        }
      ]
    },
    {
      "id": 11,
      "type": "mcq",
      "question": "Using the modern P/O ratio presented in Lecture 4.2 (1.5 ATP/FADH2, 2.5 ATP/NADH, 10 ATP/acetyl-CoA), what is the ATP yield per complete cycle (1 FADH2 + 1 NADH + 1 acetyl-CoA)?",
      "options": [
        "10 ATP",
        "12 ATP",
        "14 ATP",
        "17 ATP"
      ],
      "correct": "14 ATP",
      "difficulty": "medium",
      "explanation": "1.5 (from 1 FADH2) + 2.5 (from 1 NADH) + 10 (from 1 acetyl-CoA in the TCA cycle) = 14 ATP per oxidation cycle (note: older textbooks using 2/3/12 quote 17 ATP).",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 307 Lecture 4.2: Beta-Oxidation of Fatty Acids",
          "page": "Page 13: Energy yield",
          "excerpt": "1 FADH2 x 1.5 = 1.5 ATP; 1 NADH x 2.5 = 2.5 ATP; 1 acetyl-CoA x 10 = 10 ATP. TOTAL = 14 ATP."
        }
      ]
    },
    {
      "id": 12,
      "type": "mcq",
      "question": "In the inner mitochondrial membrane, which multi-enzyme complex primarily facilitates beta-oxidation of long-chain fatty acids?",
      "options": [
        "Mitochondrial trifunctional protein (MTP)",
        "Fatty acid synthase (FAS)",
        "Pyruvate dehydrogenase complex (PDH)",
        "ATP synthase (F0F1 complex)"
      ],
      "correct": "Mitochondrial trifunctional protein (MTP)",
      "difficulty": "hard",
      "explanation": "The mitochondrial trifunctional protein is bound to the inner mitochondrial membrane and houses enoyl-CoA hydratase, 3-hydroxyacyl-CoA dehydrogenase, and thiolase activities for efficient substrate channeling of long-chain intermediates.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 307 Lecture 4.2: Beta-Oxidation of Fatty Acids",
          "page": "Page 9: Trifunctional protein",
          "excerpt": "Beta-oxidation is primarily facilitated by the mitochondrial tri-functional protein, an enzyme complex associated with the inner mitochondrial membrane."
        }
      ]
    },
    {
      "id": 13,
      "type": "mcq",
      "question": "Calculate the NET ATP yield from the complete oxidation of one molecule of palmitate (C16:0) using modern P/O ratios (1.5 ATP/FADH2, 2.5 ATP/NADH, 10 ATP/acetyl-CoA, and -2 ATP for activation).",
      "options": [
        "96 ATP",
        "106 ATP",
        "108 ATP",
        "129 ATP"
      ],
      "correct": "106 ATP",
      "difficulty": "hard",
      "explanation": "Palmitate (C16) undergoes 7 cycles producing 7 FADH2 (10.5 ATP) + 7 NADH (17.5 ATP) + 8 acetyl-CoA (80 ATP) = 108 ATP gross. Subtracting 2 ATP equivalents for initial activation gives 106 net ATP.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 307 Lecture 4.2: Beta-Oxidation of Fatty Acids",
          "page": "Page 13: Energy yield",
          "excerpt": "1 FADH2 = 1.5 ATP, 1 NADH = 2.5 ATP, 1 acetyl-CoA = 10 ATP."
        },
        {
          "type": "past_question",
          "title": "FUTA BCH 307 Past Question (2018/2019 & 2023/2024)",
          "page": "Palmitate ATP calculation",
          "excerpt": "Describe the beta-oxidation of palmitic acid and calculate its total ATP yield."
        }
      ]
    },
    {
      "id": 14,
      "type": "mcq",
      "question": "Calculate the NET ATP yield from complete beta-oxidation of arachidic acid (C20:0, saturated) using modern P/O ratios (1.5/FADH2, 2.5/NADH, 10/acetyl-CoA, minus 2 ATP activation).",
      "options": [
        "120 ATP",
        "134 ATP",
        "136 ATP",
        "148 ATP"
      ],
      "correct": "134 ATP",
      "difficulty": "hard",
      "explanation": "Arachidic acid (C20) undergoes 9 cycles -> 9 FADH2 (13.5 ATP) + 9 NADH (22.5 ATP) + 10 acetyl-CoA (100 ATP) = 136 ATP gross. Subtracting 2 ATP equivalents for activation yields 134 net ATP.",
      "sources": [
        {
          "type": "past_question",
          "title": "FUTA BCH 307 Past Question (2018/2019 & 2019/2020)",
          "page": "Arachidic acid ATP yield",
          "excerpt": "Compute the complete ATP yield from beta-oxidation of arachidic acid (C20) and palmitate (C16)."
        }
      ]
    },
    {
      "id": 15,
      "type": "mcq",
      "question": "Why does beta-oxidation of an unsaturated fatty acid yield slightly less ATP than a saturated fatty acid of identical carbon length?",
      "options": [
        "A pre-existing cis double bond bypasses the FAD-dependent acyl-CoA dehydrogenase step (losing 1.5 ATP per double bond) and requires auxiliary enzymes like enoyl-CoA isomerase",
        "Unsaturated fatty acids cannot be activated by acyl-CoA synthetase",
        "Double bonds force the cell to export acetyl-CoA without entering the TCA cycle",
        "Enoyl-CoA isomerase hydrolyzes 4 ATP molecules for every carbon atom"
      ],
      "correct": "A pre-existing cis double bond bypasses the FAD-dependent acyl-CoA dehydrogenase step (losing 1.5 ATP per double bond) and requires auxiliary enzymes like enoyl-CoA isomerase",
      "difficulty": "hard",
      "explanation": "Because the substrate is already partially oxidized (has a double bond), enoyl-CoA isomerase (and 2,4-dienoyl-CoA reductase for polyunsaturated chains) converts cis bonds into the trans-delta2 intermediate, skipping the FADH2-generating Step 1 (and sometimes consuming NADPH).",
      "sources": [
        {
          "type": "past_question",
          "title": "FUTA BCH 307 Past Question (2018/2019 & 2019/2020)",
          "page": "Unsaturated & odd-chain FA oxidation",
          "excerpt": "Discuss the beta-oxidation of unsaturated and odd-chain fatty acids."
        }
      ]
    },
    {
      "id": 16,
      "type": "mcq",
      "question": "How does the final 3-carbon product of odd-chain fatty acid beta-oxidation uniquely replenish (anaplerotically boost) the citric acid cycle?",
      "options": [
        "Propionyl-CoA is converted into succinyl-CoA in a three-step pathway requiring biotin and vitamin B12",
        "Propionyl-CoA is converted directly into glucose inside mitochondria without enzymes",
        "Propionyl-CoA leaves the liver as acetone vapor in the lungs",
        "Propionyl-CoA permanently inhibits citrate synthase"
      ],
      "correct": "Propionyl-CoA is converted into succinyl-CoA in a three-step pathway requiring biotin and vitamin B12",
      "difficulty": "hard",
      "explanation": "Unlike even-chain fatty acids (which produce only acetyl-CoA, contributing no net carbon for gluconeogenesis), odd-chain fatty acids end with propionyl-CoA (C3). Propionyl-CoA carboxylase (biotin), epimerase, and methylmalonyl-CoA mutase (vitamin B12) convert it into the TCA intermediate succinyl-CoA.",
      "sources": [
        {
          "type": "past_question",
          "title": "FUTA BCH 307 Past Question (2018/2019 & 2019/2020)",
          "page": "Odd-chain FA oxidation",
          "excerpt": "Explain why odd-chain fatty acid oxidation boosts the TCA cycle via propionyl-CoA to succinyl-CoA."
        }
      ]
    }
  ]$json$::jsonb
);

INSERT INTO public.course_sections (course_code, section_title, questions)
VALUES (
  'BCH 307',
  'Ketogenesis, Fatty Acid Biosynthesis & Reciprocal Regulation',
  $json$[
    {
      "id": 1,
      "type": "mcq",
      "question": "Which three compounds are collectively classified as the ketone bodies?",
      "options": [
        "Acetoacetate, D-beta-hydroxybutyrate, and acetone",
        "Acetyl-CoA, malonyl-CoA, and propionyl-CoA",
        "Pyruvate, lactate, and oxaloacetate",
        "Mevalonate, squalene, and cholesterol"
      ],
      "correct": "Acetoacetate, D-beta-hydroxybutyrate, and acetone",
      "difficulty": "easy",
      "explanation": "The three ketone bodies synthesized from excess acetyl-CoA are acetoacetate, D-beta-hydroxybutyrate (the major circulating fuel form), and acetone (formed by spontaneous decarboxylation of acetoacetate and exhaled).",
      "sources": [
        {
          "type": "past_question",
          "title": "FUTA BCH 307 Past Question (2022/2023 & 2023/2024)",
          "page": "Ketone bodies",
          "excerpt": "Discuss ketone bodies as metabolic fuels, including their synthesis and utilization."
        }
      ]
    },
    {
      "id": 2,
      "type": "mcq",
      "question": "Which organ is the primary site of ketone body synthesis (ketogenesis) in humans?",
      "options": [
        "Skeletal muscle",
        "Brain",
        "Liver (hepatocyte mitochondria)",
        "Adipose tissue"
      ],
      "correct": "Liver (hepatocyte mitochondria)",
      "difficulty": "easy",
      "explanation": "Ketogenesis occurs exclusively in the mitochondrial matrix of liver cells when acetyl-CoA production from beta-oxidation exceeds TCA cycle capacity.",
      "sources": [
        {
          "type": "past_question",
          "title": "FUTA BCH 307 Past Question (2018/2019 & 2019/2020)",
          "page": "Ketogenesis",
          "excerpt": "Describe the synthesis and degradation of ketone bodies and the fate of acetyl-CoA in diabetes or starvation."
        }
      ]
    },
    {
      "id": 3,
      "type": "mcq",
      "question": "In which cellular compartment does de novo fatty acid biosynthesis (lipogenesis) primarily occur?",
      "options": [
        "Mitochondrial matrix",
        "Cytosol",
        "Nucleolus",
        "Peroxisomes"
      ],
      "correct": "Cytosol",
      "difficulty": "easy",
      "explanation": "De novo fatty acid synthesis takes place in the cytosol (primarily in liver, adipose tissue, and lactating mammary gland), spatially separated from mitochondrial beta-oxidation.",
      "sources": [
        {
          "type": "past_question",
          "title": "FUTA BCH 307 Past Question (2022/2023 & 2023/2024)",
          "page": "FA biosynthesis",
          "excerpt": "Outline the biosynthesis of fatty acids and the stoichiometry of palmitate synthesis."
        }
      ]
    },
    {
      "id": 4,
      "type": "mcq",
      "question": "Which enzyme catalyzes the committed, rate-limiting step of fatty acid biosynthesis, converting acetyl-CoA to malonyl-CoA?",
      "options": [
        "Acetyl-CoA carboxylase (ACC)",
        "Carnitine palmitoyltransferase I (CPT-I)",
        "HMG-CoA reductase",
        "Thiolase"
      ],
      "correct": "Acetyl-CoA carboxylase (ACC)",
      "difficulty": "easy",
      "explanation": "ACC requires biotin, ATP, and bicarbonate (HCO3-) to carboxylate acetyl-CoA into malonyl-CoA, the 3-carbon donor that drives chain elongation on fatty acid synthase.",
      "sources": [
        {
          "type": "past_question",
          "title": "FUTA BCH 307 Past Question (2022/2023 & 2023/2024)",
          "page": "FA biosynthesis regulation",
          "excerpt": "Explain the steps and regulation of fatty acid biosynthesis."
        }
      ]
    },
    {
      "id": 5,
      "type": "mcq",
      "question": "Which reduced coenzyme supplies the reducing power for de novo fatty acid synthesis in the cytosol?",
      "options": [
        "FADH2",
        "NADPH",
        "FMNH2",
        "Ubiquinol (QH2)"
      ],
      "correct": "NADPH",
      "difficulty": "easy",
      "explanation": "Two reduction steps per elongation cycle on fatty acid synthase consume NADPH, supplied primarily by the pentose phosphate pathway (G6PD / 6-phosphogluconate dehydrogenase) and malic enzyme.",
      "sources": [
        {
          "type": "past_question",
          "title": "FUTA BCH 307 Past Question (2022/2023)",
          "page": "Palmitate stoichiometry",
          "excerpt": "Write out the overall stoichiometry for the biosynthesis of palmitate."
        }
      ]
    },
    {
      "id": 6,
      "type": "mcq",
      "question": "Why can the liver synthesize and export ketone bodies during fasting but CANNOT use them as a fuel for itself?",
      "options": [
        "The liver lacks the mitochondrial enzyme succinyl-CoA:acetoacetate CoA transferase (thiophorase)",
        "Ketone bodies cannot diffuse across hepatocyte membranes",
        "The liver lacks mitochondria",
        "Ketone bodies are instantly converted into glycogen in the liver"
      ],
      "correct": "The liver lacks the mitochondrial enzyme succinyl-CoA:acetoacetate CoA transferase (thiophorase)",
      "difficulty": "medium",
      "explanation": "To burn acetoacetate, extrahepatic tissues (brain, heart, skeletal muscle, kidney cortex) activate it to acetoacetyl-CoA using thiophorase. Because liver lacks thiophorase, all ketone bodies it produces are reserved for export to other organs.",
      "sources": [
        {
          "type": "past_question",
          "title": "FUTA BCH 307 Past Question (2018/2019 & 2019/2020)",
          "page": "Ketone body degradation",
          "excerpt": "Describe the synthesis and utilization (degradation) of ketone bodies."
        }
      ]
    },
    {
      "id": 7,
      "type": "mcq",
      "question": "In prolonged starvation or untreated type 1 diabetes mellitus, why does acetyl-CoA accumulate and divert into massive ketogenesis?",
      "options": [
        "Oxaloacetate (OAA) is drained into gluconeogenesis, preventing acetyl-CoA from entering the citric acid cycle efficiently",
        "Insulin strongly stimulates malonyl-CoA formation, locking fat inside mitochondria",
        "Lipase activity ceases completely, halting fatty acid breakdown",
        "Glucose inhibits beta-oxidation directly inside the cytosol"
      ],
      "correct": "Oxaloacetate (OAA) is drained into gluconeogenesis, preventing acetyl-CoA from entering the citric acid cycle efficiently",
      "difficulty": "medium",
      "explanation": "Low insulin and high glucagon accelerate both adipose lipolysis/hepatic beta-oxidation and gluconeogenesis. Depleting OAA slows citrate synthase, funneling surplus acetyl-CoA into HMG-CoA and ketone bodies (which in excess cause diabetic ketoacidosis).",
      "sources": [
        {
          "type": "past_question",
          "title": "FUTA BCH 307 Past Question (2018/2019 & 2019/2020)",
          "page": "Acetyl-CoA fate in diabetes & starvation",
          "excerpt": "Explain the fate of acetyl-CoA in diabetes mellitus and prolonged starvation."
        }
      ]
    },
    {
      "id": 8,
      "type": "mcq",
      "question": "How is mitochondrial acetyl-CoA transferred into the cytosol to supply carbons for fatty acid biosynthesis?",
      "options": [
        "By condensation with oxaloacetate to form citrate, which exits via the citrate shuttle and is cleaved by ATP-citrate lyase",
        "By direct passive diffusion of acetyl-CoA through the inner mitochondrial membrane",
        "By transport through the carnitine shuttle in reverse",
        "By conversion into urea and export through aquaporins"
      ],
      "correct": "By condensation with oxaloacetate to form citrate, which exits via the citrate shuttle and is cleaved by ATP-citrate lyase",
      "difficulty": "medium",
      "explanation": "The inner mitochondrial membrane is impermeable to acetyl-CoA. Excess mitochondrial acetyl-CoA condenses with OAA to citrate, exits via the tricarboxylate (citrate) transporter, and ATP-citrate lyase regenerates cytosolic acetyl-CoA and OAA.",
      "sources": [
        {
          "type": "past_question",
          "title": "FUTA BCH 307 Past Question (2022/2023 & 2023/2024)",
          "page": "FA biosynthesis",
          "excerpt": "Describe the steps of fatty acid biosynthesis starting from cytosolic acetyl-CoA transport."
        }
      ]
    },
    {
      "id": 9,
      "type": "mcq",
      "question": "Which balanced overall equation represents the de novo synthesis of one molecule of palmitate (C16:0) from acetyl-CoA?",
      "options": [
        "8 Acetyl-CoA + 7 ATP + 14 NADPH + 14 H+ -> Palmitate + 14 NADP+ + 8 CoA + 6 H2O + 7 ADP + 7 Pi",
        "8 Acetyl-CoA + 14 ATP + 7 NADH + 7 H+ -> Palmitate + 7 NAD+ + 8 CoA + 14 ADP + 14 Pi",
        "7 Acetyl-CoA + 8 ATP + 14 FADH2 -> Palmitate + 14 FAD + 7 CoA",
        "16 Acetyl-CoA + 2 ATP + 8 NADPH -> Palmitate + 8 NADP+ + 16 CoA"
      ],
      "correct": "8 Acetyl-CoA + 7 ATP + 14 NADPH + 14 H+ -> Palmitate + 14 NADP+ + 8 CoA + 6 H2O + 7 ADP + 7 Pi",
      "difficulty": "medium",
      "explanation": "One acetyl-CoA acts as the primer and seven more are carboxylated to malonyl-CoA (costing 7 ATP). Seven condensation cycles each require 2 NADPH (14 NADPH total) to produce the 16-carbon saturated chain palmitate.",
      "sources": [
        {
          "type": "past_question",
          "title": "FUTA BCH 307 Past Question (2022/2023)",
          "page": "Palmitate synthesis stoichiometry",
          "excerpt": "Give the complete stoichiometry of palmitate biosynthesis."
        }
      ]
    },
    {
      "id": 10,
      "type": "mcq",
      "question": "Which carrier domain holds the growing fatty acyl chain during elongation on the multi-enzyme fatty acid synthase (FAS) complex?",
      "options": [
        "Acyl carrier protein (ACP) via a phosphopantetheine -SH group",
        "Free carnitine in the mitochondrial matrix",
        "Apolipoprotein B-100",
        "Pyridoxal phosphate (PLP)"
      ],
      "correct": "Acyl carrier protein (ACP) via a phosphopantetheine -SH group",
      "difficulty": "medium",
      "explanation": "Instead of free CoA, mammalian FAS tethers intermediates via a thioester bond to the flexible 4'-phosphopantetheine arm of its acyl carrier protein (ACP) domain, swinging the chain between active sites.",
      "sources": [
        {
          "type": "past_question",
          "title": "FUTA BCH 307 Past Question (2022/2023 & 2023/2024)",
          "page": "FA biosynthesis mechanism",
          "excerpt": "Explain the enzymes and cofactor requirements of fatty acid synthesis."
        }
      ]
    },
    {
      "id": 11,
      "type": "mcq",
      "question": "What single metabolite serves as the linchpin of reciprocal regulation, preventing simultaneous fatty acid synthesis and beta-oxidation in the same cell?",
      "options": [
        "Malonyl-CoA (the product of ACC) potently inhibits CPT-I on the outer mitochondrial membrane",
        "Citrate directly destroys fatty acid synthase",
        "Acetone stimulates both CPT-I and ACC simultaneously",
        "Lactate activates beta-oxidation during the fed state"
      ],
      "correct": "Malonyl-CoA (the product of ACC) potently inhibits CPT-I on the outer mitochondrial membrane",
      "difficulty": "medium",
      "explanation": "In the well-fed state, active ACC raises cytosolic malonyl-CoA. Malonyl-CoA both fuels fatty acid synthesis and allosterically blocks CPT-I, halting entry of newly made fatty acids into mitochondria for futile oxidation.",
      "sources": [
        {
          "type": "past_question",
          "title": "FUTA BCH 307 Past Question (2018/2019 & 2022/2023)",
          "page": "Reciprocal regulation",
          "excerpt": "Explain the reciprocal regulation of fatty acid synthesis and degradation."
        }
      ]
    },
    {
      "id": 12,
      "type": "mcq",
      "question": "How do citrate and palmitoyl-CoA allosterically regulate acetyl-CoA carboxylase (ACC)?",
      "options": [
        "Citrate activates ACC (feed-forward signal of abundant energy); palmitoyl-CoA inhibits ACC (feedback signal)",
        "Citrate inhibits ACC; palmitoyl-CoA activates ACC",
        "Both citrate and palmitoyl-CoA irreversibly degrade ACC",
        "Neither metabolite affects ACC activity"
      ],
      "correct": "Citrate activates ACC (feed-forward signal of abundant energy); palmitoyl-CoA inhibits ACC (feedback signal)",
      "difficulty": "hard",
      "explanation": "High cytosolic citrate signals surplus carbons and energy, triggering ACC polymerization into active filaments. Conversely, the end product palmitoyl-CoA depolymerizes ACC to prevent overproduction of fatty acids.",
      "sources": [
        {
          "type": "past_question",
          "title": "FUTA BCH 307 Past Question (2018/2019 & 2022/2023)",
          "page": "Reciprocal regulation",
          "excerpt": "Describe allosteric and hormonal control of fatty acid synthesis and oxidation."
        }
      ]
    },
    {
      "id": 13,
      "type": "mcq",
      "question": "How do insulin versus glucagon/epinephrine covalently regulate ACC activity in the fed versus fasting state?",
      "options": [
        "Insulin activates ACC by dephosphorylation; glucagon and epinephrine inhibit ACC by phosphorylation (via PKA/AMPK)",
        "Insulin inhibits ACC by phosphorylation; glucagon activates ACC by dephosphorylation",
        "Both insulin and glucagon stimulate ACC by irreversible acetylation",
        "Hormones regulate only the mitochondrial matrix, not cytosolic ACC"
      ],
      "correct": "Insulin activates ACC by dephosphorylation; glucagon and epinephrine inhibit ACC by phosphorylation (via PKA/AMPK)",
      "difficulty": "hard",
      "explanation": "In the fed state, insulin triggers protein phosphatase 2A (PP2A) to dephosphorylate and activate ACC (promoting lipogenesis and blocking CPT-I via malonyl-CoA). During fasting or stress, glucagon/epinephrine and low energy (AMPK) phosphorylate and inactivate ACC, dropping malonyl-CoA and unlocking beta-oxidation.",
      "sources": [
        {
          "type": "past_question",
          "title": "FUTA BCH 307 Past Question (2018/2019 & 2022/2023)",
          "page": "Reciprocal regulation",
          "excerpt": "Discuss hormonal and covalent reciprocal regulation of fatty acid biosynthesis and degradation."
        }
      ]
    },
    {
      "id": 14,
      "type": "mcq",
      "question": "During a severe diabetic ketoacidosis episode, why does a patient's breath often have a characteristic fruity odor?",
      "options": [
        "Spontaneous non-enzymatic decarboxylation of accumulated acetoacetate produces volatile acetone, which is exhaled via the lungs",
        "Excess palmitate evaporates directly from alveolar surfactant",
        "Elevated blood glucose ferments to ethanol inside red blood cells",
        "Excess cholesterol precipitates into volatile fatty aldehydes in the trachea"
      ],
      "correct": "Spontaneous non-enzymatic decarboxylation of accumulated acetoacetate produces volatile acetone, which is exhaled via the lungs",
      "difficulty": "hard",
      "explanation": "While D-beta-hydroxybutyrate and acetoacetate serve as acidotic fuels, acetoacetate spontaneously decarboxylates into acetone, a volatile compound eliminated through exhalation that gives the classic fruity breath odor.",
      "sources": [
        {
          "type": "past_question",
          "title": "FUTA BCH 307 Past Question (2018/2019 & 2022/2023)",
          "page": "Ketone bodies & diabetes",
          "excerpt": "Explain ketone body formation and the metabolic consequences of uncontrolled diabetes mellitus."
        }
      ]
    }
  ]$json$::jsonb
);

INSERT INTO public.course_sections (course_code, section_title, questions)
VALUES (
  'BCH 307',
  'Cholesterol Biosynthesis, Regulation & Statins',
  $json$[
    {
      "id": 1,
      "type": "mcq",
      "question": "Which two organs are the principal sites of endogenous cholesterol biosynthesis in humans?",
      "options": [
        "Brain and skeletal muscle",
        "Liver and small intestine",
        "Kidney and lungs",
        "Pancreas and spleen"
      ],
      "correct": "Liver and small intestine",
      "difficulty": "easy",
      "explanation": "While nearly all nucleated cells can make small amounts of cholesterol, the liver and intestinal mucosa synthesize the bulk of endogenous cholesterol in the cytosol and endoplasmic reticulum (ER).",
      "sources": [
        {
          "type": "past_question",
          "title": "FUTA BCH 307 Past Question (2018/2019 & 2019/2020)",
          "page": "Cholesterol biosynthesis",
          "excerpt": "Outline the pathway and regulation of cholesterol biosynthesis."
        }
      ]
    },
    {
      "id": 2,
      "type": "mcq",
      "question": "What is the single two-carbon starting precursor from which ALL 27 carbon atoms of cholesterol are derived?",
      "options": [
        "Malonyl-CoA",
        "Acetyl-CoA",
        "Glycerol",
        "Pyruvate"
      ],
      "correct": "Acetyl-CoA",
      "difficulty": "easy",
      "explanation": "Every carbon atom in cholesterol originates from acetyl-CoA, condensed first into HMG-CoA, reduced to mevalonate, activated to 5-carbon isoprene units, and cyclized into the 27-carbon sterol.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 307 Lecture 1: Properties & Classification of Lipids",
          "page": "Isoprenoids & cholesterol precursor",
          "excerpt": "In eukaryotes, isoprenoid units (IPP) are built from 3 molecules of acetyl-CoA."
        },
        {
          "type": "past_question",
          "title": "FUTA BCH 307 Past Question (2018/2019 & 2019/2020)",
          "page": "Cholesterol synthesis",
          "excerpt": "Describe the steps of cholesterol biosynthesis starting from acetyl-CoA."
        }
      ]
    },
    {
      "id": 3,
      "type": "mcq",
      "question": "Which ER-bound enzyme catalyzes the major rate-limiting, committed step of cholesterol biosynthesis (converting HMG-CoA to mevalonate)?",
      "options": [
        "HMG-CoA synthase",
        "HMG-CoA reductase",
        "Squalene synthase",
        "Acetyl-CoA carboxylase"
      ],
      "correct": "HMG-CoA reductase",
      "difficulty": "easy",
      "explanation": "HMG-CoA reductase reduces 3-hydroxy-3-methylglutaryl-CoA (HMG-CoA) to mevalonate using 2 NADPH. It is the primary target of hormonal, transcriptional, and pharmacological (statin) regulation.",
      "sources": [
        {
          "type": "past_question",
          "title": "FUTA BCH 307 Past Question (2018/2019 & 2019/2020)",
          "page": "Cholesterol synthesis & statins",
          "excerpt": "Identify the committed step of cholesterol biosynthesis and explain the mechanism of action of statins."
        }
      ]
    },
    {
      "id": 4,
      "type": "mcq",
      "question": "What are the correct reducing coenzyme and stoichiometry consumed by HMG-CoA reductase to reduce one molecule of HMG-CoA to mevalonate?",
      "options": [
        "1 NADH",
        "2 NADPH",
        "2 FADH2",
        "1 ATP only"
      ],
      "correct": "2 NADPH",
      "difficulty": "easy",
      "explanation": "HMG-CoA reductase performs two successive reductions of the thioester carboxyl group to an alcohol, consuming 2 NADPH + 2 H+ and releasing CoA-SH.",
      "sources": [
        {
          "type": "past_question",
          "title": "FUTA BCH 307 Past Question (2018/2019 & 2019/2020)",
          "page": "Cholesterol biosynthesis steps",
          "excerpt": "Detail the enzymatic conversion from acetyl-CoA through HMG-CoA and mevalonate to cholesterol."
        }
      ]
    },
    {
      "id": 5,
      "type": "mcq",
      "question": "Which class of widely prescribed cholesterol-lowering drugs acts as competitive inhibitors of HMG-CoA reductase?",
      "options": [
        "Corticosteroids",
        "Statins (e.g., lovastatin, atorvastatin, simvastatin)",
        "NSAIDs (e.g., aspirin, ibuprofen)",
        "Bile acid sequestrants"
      ],
      "correct": "Statins (e.g., lovastatin, atorvastatin, simvastatin)",
      "difficulty": "easy",
      "explanation": "Statins structurally resemble HMG-CoA and bind competitively to the active site of HMG-CoA reductase, blocking mevalonate formation and lowering endogenous cholesterol synthesis.",
      "sources": [
        {
          "type": "past_question",
          "title": "FUTA BCH 307 Past Question (2018/2019 & 2019/2020)",
          "page": "Statins mechanism",
          "excerpt": "Explain the mechanism of action of statins in lowering blood cholesterol."
        }
      ]
    },
    {
      "id": 6,
      "type": "mcq",
      "question": "Which sequence correctly orders the key intermediates of cholesterol biosynthesis from mevalonate to cholesterol?",
      "options": [
        "Mevalonate -> IPP/DMAPP -> GPP (C10) -> FPP (C15) -> Squalene (C30) -> Lanosterol (C30) -> Cholesterol (C27)",
        "Mevalonate -> Squalene (C30) -> GPP (C10) -> IPP (C5) -> Lanosterol (C30) -> Cholesterol (C27)",
        "Mevalonate -> Palmitate (C16) -> Arachidonate (C20) -> Prostaglandin -> Cholesterol (C27)",
        "Mevalonate -> Lanosterol (C30) -> FPP (C15) -> Squalene (C30) -> Cholesterol (C27)"
      ],
      "correct": "Mevalonate -> IPP/DMAPP -> GPP (C10) -> FPP (C15) -> Squalene (C30) -> Lanosterol (C30) -> Cholesterol (C27)",
      "difficulty": "medium",
      "explanation": "Mevalonate is phosphorylated and decarboxylated to 5C IPP and its isomer DMAPP. Head-to-tail condensations build geranyl-PP (C10) and farnesyl-PP (C15); two FPP condense head-to-head to form linear squalene (C30), which cyclizes to lanosterol (C30) and undergoes 19 steps (losing 3 methyl carbons) to yield cholesterol (C27).",
      "sources": [
        {
          "type": "past_question",
          "title": "FUTA BCH 307 Past Question (2018/2019 & 2019/2020)",
          "page": "Cholesterol biosynthesis intermediates",
          "excerpt": "Outline the conversion of mevalonate through IPP, DMAPP, GPP, FPP, squalene, and lanosterol to cholesterol."
        }
      ]
    },
    {
      "id": 7,
      "type": "mcq",
      "question": "What is the first linear 30-carbon intermediate formed by the head-to-head condensation of two molecules of farnesyl pyrophosphate (FPP, C15)?",
      "options": [
        "Geranyl pyrophosphate (GPP)",
        "Squalene",
        "Lanosterol",
        "Cholesteryl ester"
      ],
      "correct": "Squalene",
      "difficulty": "medium",
      "explanation": "Squalene synthase joins two 15-carbon FPP molecules in a reductive head-to-head condensation (using NADPH) to produce squalene, a symmetrical 30-carbon linear hydrocarbon that folds and cyclizes into the steroid ring system.",
      "sources": [
        {
          "type": "past_question",
          "title": "FUTA BCH 307 Past Question (2018/2019 & 2019/2020)",
          "page": "Cholesterol biosynthesis",
          "excerpt": "Describe cholesterol synthesis from FPP to squalene, lanosterol, and cholesterol."
        }
      ]
    },
    {
      "id": 8,
      "type": "mcq",
      "question": "Which cyclic 30-carbon sterol intermediate is formed immediately upon oxidation and cyclization of squalene, before removal of three methyl groups produces cholesterol (C27)?",
      "options": [
        "Lanosterol",
        "Isopentenyl pyrophosphate (IPP)",
        "Mevalonate",
        "Arachidonic acid"
      ],
      "correct": "Lanosterol",
      "difficulty": "medium",
      "explanation": "Squalene monooxygenase (requiring O2 and NADPH) converts squalene to squalene 2,3-epoxide, which cyclase transforms into the fused four-ring sterol lanosterol (C30). Subsequent trimming of three methyl groups yields C27 cholesterol.",
      "sources": [
        {
          "type": "past_question",
          "title": "FUTA BCH 307 Past Question (2018/2019 & 2019/2020)",
          "page": "Cholesterol biosynthesis",
          "excerpt": "Trace the cyclization of squalene to lanosterol and cholesterol."
        }
      ]
    },
    {
      "id": 9,
      "type": "mcq",
      "question": "How does the transcription factor SREBP (sterol regulatory element-binding protein) respond when intracellular cholesterol levels drop?",
      "options": [
        "It activates transcription of genes encoding lipid-synthesizing enzymes, HMG-CoA reductase, and LDL receptors",
        "It permanently silences LDL receptor genes so cells stop taking up plasma cholesterol",
        "It enters mitochondria to stimulate beta-oxidation of cholesterol",
        "It blocks transcription of VLDL assembly enzymes while activating lipase"
      ],
      "correct": "It activates transcription of genes encoding lipid-synthesizing enzymes, HMG-CoA reductase, and LDL receptors",
      "difficulty": "medium",
      "explanation": "Low cellular cholesterol triggers SREBP activation and nuclear translocation, upregulating transcription of HMG-CoA reductase, other lipid synthesis enzymes (as noted in Lecture 4.2 for VLDL control), and cell-surface LDL receptors.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 307 Lecture 4.2: Lipoproteins",
          "page": "Page 3: SREBP control",
          "excerpt": "Transcription of genes for enzymes that catalyze lipid synthesis is controlled by SREBP (sterol regulatory element binding protein)."
        },
        {
          "type": "lecture_note",
          "title": "BCH 307 Lecture 4.2: Lipoproteins",
          "page": "Page 6: Liver LDL receptor compensation",
          "excerpt": "As the liver senses a decrease in cholesterol production, it compensates by increasing the number of LDL receptors on the surface of its cells."
        }
      ]
    },
    {
      "id": 10,
      "type": "mcq",
      "question": "How does AMPK (AMP-activated protein kinase) short-term regulation control HMG-CoA reductase when cellular energy (ATP) is low?",
      "options": [
        "AMPK phosphorylates and inactivates HMG-CoA reductase to conserve ATP and NADPH",
        "AMPK dephosphorylates and hyperactivates HMG-CoA reductase",
        "AMPK directly cleaves squalene into acetyl-CoA",
        "AMPK converts cholesterol into bile salts"
      ],
      "correct": "AMPK phosphorylates and inactivates HMG-CoA reductase to conserve ATP and NADPH",
      "difficulty": "hard",
      "explanation": "Because cholesterol synthesis is energetically expensive (consuming ATP and NADPH), a rise in the AMP:ATP ratio activates AMPK, which phosphorylates HMG-CoA reductase and rapidly switches off sterol synthesis.",
      "sources": [
        {
          "type": "past_question",
          "title": "FUTA BCH 307 Past Question (2018/2019 & 2019/2020)",
          "page": "Regulation of cholesterol synthesis",
          "excerpt": "Explain covalent, hormonal, and transcriptional regulation of HMG-CoA reductase."
        }
      ]
    },
    {
      "id": 11,
      "type": "mcq",
      "question": "What is the key SECONDARY physiological mechanism by which statins dramatically lower circulating plasma LDL cholesterol in patients?",
      "options": [
        "Decreased hepatocyte cholesterol triggers SREBP-mediated upregulation of hepatic LDL receptors, pulling more LDL (and VLDL remnants) out of the bloodstream",
        "Statins directly bind LDL particles in the blood and excrete them unchanged in urine",
        "Statins convert plasma LDL directly into HDL inside capillary walls",
        "Statins permanently block pancreatic lipase so dietary fat cannot enter the body"
      ],
      "correct": "Decreased hepatocyte cholesterol triggers SREBP-mediated upregulation of hepatic LDL receptors, pulling more LDL (and VLDL remnants) out of the bloodstream",
      "difficulty": "hard",
      "explanation": "Inhibiting HMG-CoA reductase depletes intracellular cholesterol inside liver cells. Sensing low cholesterol (Lecture 4.2, p. 6), hepatocytes upregulate surface LDL receptors via SREBP, sharply increasing receptor-mediated clearance of circulating LDL and VLDL.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 307 Lecture 4.2: Lipoproteins",
          "page": "Page 6: Liver LDL receptor compensation",
          "excerpt": "As the liver senses a decrease in cholesterol production, it attempts to compensate by increasing the number of LDL receptors on the surface of its cells, which leads to increased uptake of LDL and VLDL."
        },
        {
          "type": "past_question",
          "title": "FUTA BCH 307 Past Question (2018/2019 & 2019/2020)",
          "page": "Statins mechanism",
          "excerpt": "Explain how inhibition of HMG-CoA reductase by statins lowers plasma cholesterol levels."
        }
      ]
    },
    {
      "id": 12,
      "type": "mcq",
      "question": "Why are cholesterol-lowering statins classically recommended to be taken at night (or are most effective on nocturnal synthesis)?",
      "options": [
        "Endogenous hepatic HMG-CoA reductase activity and cholesterol synthesis peak during the night (fasting hours)",
        "Statins are destroyed by visible daylight inside the stomach",
        "Bile salts are synthesized only at midnight",
        "LDL receptors exist on hepatocytes only during REM sleep"
      ],
      "correct": "Endogenous hepatic HMG-CoA reductase activity and cholesterol synthesis peak during the night (fasting hours)",
      "difficulty": "hard",
      "explanation": "Hepatic cholesterol synthesis follows a circadian rhythm that peaks overnight when dietary cholesterol intake is lowest. Taking shorter-acting statins in the evening maximizes competitive blockade of HMG-CoA reductase at peak activity.",
      "sources": [
        {
          "type": "past_question",
          "title": "FUTA BCH 307 Past Question (2018/2019 & 2019/2020)",
          "page": "Clinical pharmacology of statins",
          "excerpt": "Discuss HMG-CoA reductase inhibition by statins and factors affecting cholesterol synthesis."
        }
      ]
    }
  ]$json$::jsonb
);

INSERT INTO public.study_materials (
  course_code,
  section_title,
  title,
  url,
  material_type,
  description
)
VALUES (
  'BCH 307',
  NULL,
  'BCH 307 Lecture Slides & Past Questions (Google Drive)',
  'https://drive.google.com/drive/folders/1KAPN4TNsw_A_HbtCdEQrapc0ahUT_7xV',
  'drive_folder',
  'Original FUTA BCH 307 lecture notes (Lipid Classification, Complex Lipids, Eicosanoids, Lipoproteins & Beta-Oxidation) and past examination papers.'
);
