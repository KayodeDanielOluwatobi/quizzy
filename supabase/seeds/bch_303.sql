-- Seed BCH 303: Metabolism of Amino Acids (FUTA 300L Physiology & Biochemistry)
-- 5 stacked modules, 78 MCQ questions total, zero MTF

DELETE FROM public.course_sections WHERE course_code = 'BCH 303';
DELETE FROM public.study_materials WHERE course_code = 'BCH 303';

INSERT INTO public.course_sections (course_code, section_title, questions)
VALUES (
  'BCH 303',
  'Protein Turnover, Proteases & Signals for Degradation',
  $json$[
    {
      "id": 1,
      "type": "mcq",
      "question": "In the body's protein matrix, which category consists of proteins that are indispensable for normal cell activity?",
      "options": [
        "Fixed cell proteins",
        "Dispensable reserve proteins",
        "Labile plasma reserve proteins",
        "Dietary exogenous proteins"
      ],
      "correct": "Fixed cell proteins",
      "difficulty": "easy",
      "explanation": "The lecture classifies body proteins into three groups: fixed cell proteins (indispensable for cell activity), dispensable reserve proteins (used for energy and other purposes), and labile reserve proteins (maintain plasma protein concentration).",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 15: Protein Catabolism",
          "page": "Protein matrix of body",
          "excerpt": "Fixed cell proteins: Indispensable for cell activity. Dispensable reserve proteins: Energy transformations and other purposes. Labile reserve proteins: Maintain plasma protein concentration."
        }
      ]
    },
    {
      "id": 2,
      "type": "mcq",
      "question": "Which scientist first demonstrated dynamic protein turnover in humans using 15N-labeled amino acids during World War II?",
      "options": [
        "Hans Krebs",
        "Rudolf Schoenheimer",
        "Pehr Edman",
        "Otto Warburg"
      ],
      "correct": "Rudolf Schoenheimer",
      "difficulty": "easy",
      "explanation": "Schoenheimer pioneered isotopic tracing with 15N-labeled amino acids during the Second World War, proving that body proteins are in constant dynamic equilibrium of synthesis and degradation.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 15: Protein Catabolism",
          "page": "Protein turnover",
          "excerpt": "Combined process of protein synthesis and degradation. First demonstrated in humans by Schoenheimer during the 2nd world war (use of 15N-labeled AA)."
        }
      ]
    },
    {
      "id": 3,
      "type": "mcq",
      "question": "Approximately how much protein turns over daily in a typical adult human body?",
      "options": [
        "About 40 g per day",
        "About 120 g per day",
        "About 400 g per day",
        "About 1,200 g per day"
      ],
      "correct": "About 400 g per day",
      "difficulty": "easy",
      "explanation": "Roughly 400 g of body protein is simultaneously degraded and resynthesized every day, far exceeding average daily dietary protein intake because most released amino acids are reutilized.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 15: Protein Catabolism",
          "page": "Protein turnover",
          "excerpt": "Daily protein turnover = ~ 400 g."
        }
      ]
    },
    {
      "id": 4,
      "type": "mcq",
      "question": "How do the metabolic half-lives of secreted extracellular proteins generally compare with structural proteins like collagen?",
      "options": [
        "Secreted proteins have short half-lives (hours to 10 days), while structural proteins last over 6 months",
        "Secreted proteins last over 6 months, while structural proteins last only a few hours",
        "Both classes have identical half-lives of roughly 48 hours",
        "Collagens degrade within minutes because they lack peptide bonds"
      ],
      "correct": "Secreted proteins have short half-lives (hours to 10 days), while structural proteins last over 6 months",
      "difficulty": "easy",
      "explanation": "Extracellular secreted proteins (digestive enzymes, polypeptide hormones, antibodies) turn over rapidly (few hours to 10 days), whereas structural proteins (collagen, connective tissue, muscle proteins) persist for over 6 months.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 15: Protein Catabolism",
          "page": "Metabolic half-lives",
          "excerpt": "Proteins secreted into extracellular environment (digestive enzymes, polypeptide hormones, antibodies): short half-lives (few hours to 10 days). Structural proteins (collagen, muscle): even over 6 months."
        }
      ]
    },
    {
      "id": 5,
      "type": "mcq",
      "question": "Which class of enzymes typically displays the shortest intracellular half-life?",
      "options": [
        "Enzymes catalyzing rate-controlling steps in metabolic pathways",
        "Enzymes operating near equilibrium outside metabolic control",
        "Structural filament proteins supporting the cytoskeleton",
        "Extracellular matrix proteoglycans in cartilage"
      ],
      "correct": "Enzymes catalyzing rate-controlling steps in metabolic pathways",
      "difficulty": "easy",
      "explanation": "Short half-lives allow cells to rapidly adjust the concentration of key rate-controlling (regulatory) enzymes in response to metabolic or hormonal signals, while non-regulatory enzymes turn over much more slowly.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 15: Protein Catabolism",
          "page": "Half lives of enzymes",
          "excerpt": "Short t1/2: Those that catalyze rate controlling steps in metabolic pathways. Longer t1/2: Those that are not involved in metabolic control."
        }
      ]
    },
    {
      "id": 6,
      "type": "mcq",
      "question": "Which physiological state is characterized by a markedly elevated mean rate of protein degradation?",
      "options": [
        "Severe starvation breaking down skeletal muscle proteins",
        "Resting adult bone maintenance under normal nutrition",
        "Long-term storage of keratin inside mature hair shafts",
        "Static preservation of collagen in healthy tendon fibers"
      ],
      "correct": "Severe starvation breaking down skeletal muscle proteins",
      "difficulty": "easy",
      "explanation": "Tissues undergoing major structural remodeling or catabolic stress show high protein degradation rates, such as uterine tissue remodeling during pregnancy and muscle protein breakdown during severe starvation.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 15: Protein Catabolism",
          "page": "Physiologic demands",
          "excerpt": "High mean rates of protein degradation characterize tissues undergoing major structural changes (e.g. uterine tissue during pregnancy, degradation of muscle proteins during severe starvation)."
        }
      ]
    },
    {
      "id": 7,
      "type": "mcq",
      "question": "How do endopeptidases differ from exopeptidases during protein degradation?",
      "options": [
        "Endopeptidases cleave internal peptide bonds, while exopeptidases remove terminal amino acids",
        "Endopeptidases act only in plasma, while exopeptidases act only in the nucleus",
        "Endopeptidases remove C-terminal residues only, while exopeptidases cleave internal bonds",
        "Endopeptidases synthesize new proteins, while exopeptidases hydrolyze nucleic acids"
      ],
      "correct": "Endopeptidases cleave internal peptide bonds, while exopeptidases remove terminal amino acids",
      "difficulty": "medium",
      "explanation": "Endopeptidases cut internal peptide bonds to generate shorter peptides, whereas exopeptidases trim single amino acids from either the N-terminus (aminopeptidases) or the C-terminus (carboxypeptidases).",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 15: Protein Catabolism",
          "page": "Enzymes participating in protein degradation",
          "excerpt": "Endopeptidases: Cleaves internal peptide bonds forming shorter peptides. Exopeptidases: Removes amino acids from N-terminal (Aminopeptidases) or C-terminal (Carboxypeptidases) ends."
        }
      ]
    },
    {
      "id": 8,
      "type": "mcq",
      "question": "Which pairing correctly matches eukaryotic cellular proteases with their primary subcellular location?",
      "options": [
        "Cathepsins in lysosomes; calpains and proteasomes in the cytosol",
        "Cathepsins in the cytosol; proteasomes inside lysosomes",
        "Calpains exclusively inside mitochondria; cathepsins in the nucleus",
        "Proteasomes strictly in the Golgi; caspases inside peroxisomes"
      ],
      "correct": "Cathepsins in lysosomes; calpains and proteasomes in the cytosol",
      "difficulty": "medium",
      "explanation": "In eukaryotes, lysosomes contain cathepsins, whereas the cytosol houses Ca2+-activated calpains, the 700 kDa neutral protease, and the large ATP-dependent proteasome.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 15: Protein Catabolism",
          "page": "Cellular proteases",
          "excerpt": "Lysosomes: Cathepsins. Cytosol: Calpains (2 Ca2+-activated proteases), Neutral protease (700 kDa), Proteasome (larger, ATP-dependent protease)."
        }
      ]
    },
    {
      "id": 9,
      "type": "mcq",
      "question": "Which structural feature distinguishes eukaryotic 26S proteasomes from prokaryotic 20S proteasomes?",
      "options": [
        "Prokaryotes contain only 20S proteasomes with an ATP-independent proteolytic core, while eukaryotes also use ATP-dependent 26S proteasomes",
        "Prokaryotes use 26S proteasomes exclusively inside lysosomes",
        "20S proteasomes require ubiquitin and three ATP molecules per peptide bond",
        "26S proteasomes lack both alpha-type and beta-type subunits"
      ],
      "correct": "Prokaryotes contain only 20S proteasomes with an ATP-independent proteolytic core, while eukaryotes also use ATP-dependent 26S proteasomes",
      "difficulty": "medium",
      "explanation": "The proteasome is a tubular complex of about 28 subunits (7 different alpha-type at the ends and 7 different beta-type in between). Prokaryotes have only the 20S ATP-independent proteolytic core, whereas eukaryotes use ATP-dependent 26S proteasomes to mark and thread substrates.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 15: Protein Catabolism",
          "page": "Proteasome",
          "excerpt": "Tubular structure (26S and 20S) of about 28 subunits. Prokaryotes have only 20S proteasomes. ATP required for marking and moving protein through tube; 20S has ATP-independent proteolysis core."
        }
      ]
    },
    {
      "id": 10,
      "type": "mcq",
      "question": "What is the role of limited proteolysis in processes such as apoptosis and the blood clotting cascade?",
      "options": [
        "Cleaving specific peptide bonds to activate enzymes, regulate gene expression, or trigger cell signaling",
        "Completely breaking every cellular protein down to free ammonia for urea excretion",
        "Randomly oxidizing lysine and proline residues to slow protein turnover",
        "Removing all sialic acid sugars from circulating red blood cells"
      ],
      "correct": "Cleaving specific peptide bonds to activate enzymes, regulate gene expression, or trigger cell signaling",
      "difficulty": "medium",
      "explanation": "Unlike bulk catabolism to amino acids, limited proteolysis makes targeted cuts to switch pathways on, such as activating procaspases during apoptosis and zymogens in the blood clotting cascade.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 15: Protein Catabolism",
          "page": "Limited proteolysis",
          "excerpt": "Limited proteolysis assists in regulation of gene expression, cell signaling pathways (e.g. apoptosis), and enzyme activation (e.g. blood clotting cascade)."
        }
      ]
    },
    {
      "id": 11,
      "type": "mcq",
      "question": "Which amino acid residues make up a PEST sequence found in short-lived proteins with half-lives of 2 hours or less?",
      "options": [
        "Proline, Glutamate, Serine, and Threonine",
        "Phenylalanine, Glutamine, Cysteine, and Tyrosine",
        "Proline, Aspartate, Alanine, and Tryptophan",
        "Pyruvate, Ethanolamine, Serine, and Tyrosine"
      ],
      "correct": "Proline, Glutamate, Serine, and Threonine",
      "difficulty": "medium",
      "explanation": "PEST sequences are stretches of 12 to 60 amino acids enriched in Proline (P), Glutamate (E), Serine (S), and Threonine (T) found in almost all short-lived proteins (t1/2 <= 2 h).",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 15: Protein Catabolism",
          "page": "Chemical signals: PEST sequences",
          "excerpt": "PEST Sequences (12-60 residues): Proline (P), Glutamate (E), Serine (S), Threonine (T). Found in almost all short-lived proteins (t1/2 <= 2h)."
        }
      ]
    },
    {
      "id": 12,
      "type": "mcq",
      "question": "According to the N-end rule described in the lecture, which pair of N-terminal amino acids confers the greatest protein stability (half-life > 20 hours)?",
      "options": [
        "Methionine or Serine",
        "Phenylalanine or Arginine",
        "Leucine or Aspartate",
        "Tyrosine or Tryptophan"
      ],
      "correct": "Methionine or Serine",
      "difficulty": "medium",
      "explanation": "Proteins bearing N-terminal Met or Ser are stable (t1/2 > 20 h), whereas N-terminal Phe, Leu, Tyr, Trp, Arg, or Asp trigger very rapid degradation (t1/2 of a few minutes).",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 15: Protein Catabolism",
          "page": "Chemical signals: N-terminal AA residues",
          "excerpt": "Very rapid degradation: Phe, Leu, Tyr, Trp, Arg, Asp (t1/2 = few mins). More stable: N-terminal Met or Ser (t1/2 > 20 h)."
        }
      ]
    },
    {
      "id": 13,
      "type": "mcq",
      "question": "Which residues are especially vulnerable to oxidation by reactive oxygen intermediates (ROI), flagging proteins for cytosolic proteolysis?",
      "options": [
        "Lysine, Arginine, and Proline",
        "Glycine, Alanine, and Valine",
        "Leucine, Isoleucine, and Phenylalanine",
        "Asparagine, Cystine, and Methionine only"
      ],
      "correct": "Lysine, Arginine, and Proline",
      "difficulty": "hard",
      "explanation": "Reactive oxygen intermediates such as hydroxyl and superoxide radicals (in the presence of Fe2+) oxidize specific side chains, especially Lys, Arg, and Pro, marking damaged proteins for cytosolic proteases.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 15: Protein Catabolism",
          "page": "Chemical signals: Oxidized AA residues",
          "excerpt": "ROI (e.g. hydroxyl radical, superoxide radical) oxidize particular residues (esp. Lys, Arg, Pro), marking proteins for degradation by cytosolic proteases."
        }
      ]
    },
    {
      "id": 14,
      "type": "mcq",
      "question": "During ubiquitination, how is the 76-amino-acid (8.5 kDa) ubiquitin tag covalently linked to a target protein?",
      "options": [
        "The C-terminal glycine of ubiquitin forms an amide bond with the amino group of a lysine residue on the target protein",
        "The N-terminal methionine of ubiquitin forms a disulfide bond with a cysteine residue on the target protein",
        "An internal aspartate of ubiquitin attaches to a serine hydroxyl on the target protein",
        "The C-terminal lysine of ubiquitin attaches to the sialic acid cap of the target protein"
      ],
      "correct": "The C-terminal glycine of ubiquitin forms an amide bond with the amino group of a lysine residue on the target protein",
      "difficulty": "hard",
      "explanation": "Ubiquitin (76 AA, 8.5 kDa, heat-stable) is activated sequentially by E1, E2, and E3 using ATP (yielding AMP + PPi), covalently joining ubiquitin's C-terminal glycine to the epsilon-amino group of a lysine residue on the substrate.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 15: Protein Catabolism",
          "page": "Ubiquitination",
          "excerpt": "Ubiquitin (76 AA, 8.5 kDa, heat stable). C-terminal glycine of ubiquitin becomes covalently attached to amino group of Lys residue in protein to be degraded via E1, E2, E3."
        }
      ]
    },
    {
      "id": 15,
      "type": "mcq",
      "question": "How does asialysation target aging circulating glycoproteins for clearance?",
      "options": [
        "Loss of sialic acid exposes galactose residues, which bind hepatic ASG receptors for lysosomal degradation by cathepsins",
        "Addition of extra sialic acid blocks liver uptake and drives proteasome degradation in plasma",
        "Loss of galactose exposes lysine residues that directly bind E1 ubiquitin-activating enzyme",
        "Phosphorylation of sialic acid routes the glycoprotein straight to renal tubular excretion"
      ],
      "correct": "Loss of sialic acid exposes galactose residues, which bind hepatic ASG receptors for lysosomal degradation by cathepsins",
      "difficulty": "hard",
      "explanation": "Removing terminal sialic acid from circulating glycoproteins exposes underlying galactose residues (asialoglycoproteins). Liver asialoglycoprotein (ASG) receptors bind them and internalize them for degradation by lysosomal cathepsins.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 15: Protein Catabolism",
          "page": "Asialysation",
          "excerpt": "Loss of sialic acid from non-reducing end exposes galactose residue; transported to liver cells after binding to ASG receptor for degradation by cathepsins."
        }
      ]
    },
    {
      "id": 16,
      "type": "mcq",
      "question": "Which statement accurately describes how caspases execute programmed cell death (apoptosis)?",
      "options": [
        "Procaspases are activated by cleavage at aspartic acid residues, triggering a cascade that degrades nuclear lamins and frees a DNAse",
        "Active caspases synthesize new nuclear lamins while inhibiting all cellular DNAses",
        "Caspases are lysosomal exopeptidases that only remove C-terminal glycine from ubiquitin",
        "Procaspases require direct activation by sialic acid cleavage at the liver ASG receptor"
      ],
      "correct": "Procaspases are activated by cleavage at aspartic acid residues, triggering a cascade that degrades nuclear lamins and frees a DNAse",
      "difficulty": "hard",
      "explanation": "Caspases are synthesized as inactive procaspases and activated by cleavage at aspartic acid residues by other caspases. This amplifying proteolytic cascade destroys nuclear lamins and frees an inhibitory-bound DNAse to fragment nuclear DNA neatly.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 15: Protein Catabolism",
          "page": "Caspases note",
          "excerpt": "Procaspases are activated by cleavage at aspartic acids by other caspases, resulting in an amplifying cascade that cleaves nuclear lamins and frees a DNA-degrading enzyme (DNAse)."
        }
      ]
    }
  ]$json$::jsonb
);

INSERT INTO public.course_sections (course_code, section_title, questions)
VALUES (
  'BCH 303',
  'Amino Acid Pool, Transamination & Clinical Aminotransferases',
  $json$[
    {
      "id": 1,
      "type": "mcq",
      "question": "Which tissue holds roughly 50% of the body's free amino acid pool, and which two amino acids dominate that pool?",
      "options": [
        "Muscle tissue; mainly glutamate and alanine",
        "Adipose tissue; mainly leucine and valine",
        "Bone marrow; mainly histidine and proline",
        "Plasma alone; mainly tryptophan and cysteine"
      ],
      "correct": "Muscle tissue; mainly glutamate and alanine",
      "difficulty": "easy",
      "explanation": "About 50% of the body's free amino acid pool resides in skeletal muscle (with only a small proportion in plasma), dominated by glutamate and alanine.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 16: Catabolism of Amino Acids",
          "page": "Amino acid pool",
          "excerpt": "AA pool: mainly Glu, Ala. 50% AA in muscle tissue. Small proportion in plasma."
        }
      ]
    },
    {
      "id": 2,
      "type": "mcq",
      "question": "What happens to excess dietary amino acids that the body does not need for protein or non-protein biosynthesis?",
      "options": [
        "They are not stored as amino acids; their alpha-amino groups are removed and their carbon skeletons are degraded",
        "They are polymerized into permanent amino acid reserve granules inside the liver",
        "They are stored unchanged inside adipose tissue droplets alongside triglycerides",
        "They are excreted completely intact in sweat and expired air"
      ],
      "correct": "They are not stored as amino acids; their alpha-amino groups are removed and their carbon skeletons are degraded",
      "difficulty": "easy",
      "explanation": "Unlike glucose (glycogen) or fat (triglycerides), excess amino acids are not stored. Their alpha-amino nitrogen is liberated as NH3 (converted to urea or other N-compounds), while the carbon skeletons enter energy, glucose, or fat pathways.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 16: Catabolism of Amino Acids",
          "page": "Fate of excess amino acids",
          "excerpt": "Excess AA are not stored but degraded: alpha-amino group liberated as NH3; C-skeleton used for energy, glucose, or fat."
        }
      ]
    },
    {
      "id": 3,
      "type": "mcq",
      "question": "Which three classic metabolic circumstances drive increased amino acid catabolism (as asked in FUTA BCH 303 past questions)?",
      "options": [
        "Normal protein turnover, high-protein diet exceeding synthesis needs, and starvation or uncontrolled diabetes mellitus",
        "Adequate carbohydrate feeding, prolonged sleep, and iron deficiency anemia",
        "Vitamin C excess, dehydration alone, and mild lactose intolerance",
        "Bone mineralization, antibody secretion, and red cell maturation"
      ],
      "correct": "Normal protein turnover, high-protein diet exceeding synthesis needs, and starvation or uncontrolled diabetes mellitus",
      "difficulty": "easy",
      "explanation": "Amino acids undergo significant oxidative degradation under three special situations: (1) normal turnover when released AAs are not needed for new protein, (2) diets rich in protein exceeding body needs, and (3) starvation or uncontrolled diabetes when carbohydrates are unavailable or unusable.",
      "sources": [
        {
          "type": "past_question",
          "title": "FUTA BCH 303 Past Question (2019/2020)",
          "page": "Q1(a)",
          "excerpt": "Amino acids undergo metabolism under three special situations. Outline these metabolic circumstances."
        }
      ]
    },
    {
      "id": 4,
      "type": "mcq",
      "question": "What coenzyme (and parent vitamin) is required by all transaminases (aminotransferases)?",
      "options": [
        "Pyridoxal phosphate (PLP), derived from vitamin B6",
        "Flavin mononucleotide (FMN), derived from vitamin B2",
        "Tetrahydrofolate (H4F), derived from folic acid",
        "Thiamine pyrophosphate (TPP), derived from vitamin B1"
      ],
      "correct": "Pyridoxal phosphate (PLP), derived from vitamin B6",
      "difficulty": "easy",
      "explanation": "Transaminases catalyze the reversible transfer of an alpha-amino group from an amino acid to an alpha-keto acid and strictly depend on pyridoxal phosphate (PLP), the active form of vitamin B6.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 16: Catabolism of Amino Acids",
          "page": "Transamination",
          "excerpt": "Transaminases/aminotransferases: PLP (Vit B6) dependent, reversible."
        }
      ]
    },
    {
      "id": 5,
      "type": "mcq",
      "question": "In most mammalian tissues, which alpha-keto acid is the most active and most widely distributed amino group acceptor in transamination?",
      "options": [
        "alpha-Ketoglutarate (alpha-KG)",
        "Acetoacetate",
        "Succinyl-CoA",
        "alpha-Ketobutyrate"
      ],
      "correct": "alpha-Ketoglutarate (alpha-KG)",
      "difficulty": "easy",
      "explanation": "Pyruvate and alpha-ketoglutarate are the predominant alpha-keto acids participating in transaminations, and alpha-KG is the most active and widely distributed acceptor, channeling amino groups into glutamate.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 16: Catabolism of Amino Acids",
          "page": "Facts concerning transaminations",
          "excerpt": "In most mammalian tissues, pyruvate and alpha-KG are the predominant alpha-keto acids. Of these, alpha-KG is the most active and most widely distributed keto acid substrate."
        }
      ]
    },
    {
      "id": 6,
      "type": "mcq",
      "question": "How many amino acids are listed as essential in adults in the BCH 303 lecture notes?",
      "options": [
        "8 essential amino acids",
        "4 essential amino acids",
        "14 essential amino acids",
        "18 essential amino acids"
      ],
      "correct": "8 essential amino acids",
      "difficulty": "easy",
      "explanation": "The lecture notes highlight 8 essential amino acids in adults that cannot be synthesized fast enough by transamination and must come from the diet.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 16: Catabolism of Amino Acids",
          "page": "Speaker notes",
          "excerpt": "8 essential AAs in adults."
        }
      ]
    },
    {
      "id": 7,
      "type": "mcq",
      "question": "Which set of amino acids serves as the direct non-essential amino acid products when pyruvate, alpha-ketoglutarate, and oxaloacetate are transaminated?",
      "options": [
        "Alanine, glutamate, and aspartate respectively",
        "Serine, glutamine, and asparagine respectively",
        "Glycine, arginine, and histidine respectively",
        "Valine, leucine, and isoleucine respectively"
      ],
      "correct": "Alanine, glutamate, and aspartate respectively",
      "difficulty": "medium",
      "explanation": "Pyruvate + -NH2 yields Alanine; alpha-KG + -NH2 yields Glutamate; Oxaloacetate + -NH2 yields Aspartate. This is a major route for synthesizing non-essential amino acids.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 16: Catabolism of Amino Acids",
          "page": "Biological importance of transaminases",
          "excerpt": "Pyruvate + -NH2 -> Alanine; alpha-KG + -NH2 -> Glutamate; Oxaloacetate + -NH2 -> Aspartate."
        }
      ]
    },
    {
      "id": 8,
      "type": "mcq",
      "question": "Which four amino acids do NOT undergo transamination according to the lecture notes?",
      "options": [
        "Histidine, lysine, threonine, and proline",
        "Alanine, aspartate, glutamate, and glycine",
        "Leucine, isoleucine, valine, and phenylalanine",
        "Serine, cysteine, tyrosine, and tryptophan"
      ],
      "correct": "Histidine, lysine, threonine, and proline",
      "difficulty": "medium",
      "explanation": "Although only L-amino acids undergo transamination, His, Lys, Thr, and Pro cannot participate in standard transamination reactions.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 16: Catabolism of Amino Acids",
          "page": "Facts concerning transaminations",
          "excerpt": "Only L-amino acids undergo transaminations. His, Lys, Thr, and Pro cannot undergo transaminations."
        }
      ]
    },
    {
      "id": 9,
      "type": "mcq",
      "question": "Which statement accurately describes the substrate specificity and stereochemistry of mammalian transaminases?",
      "options": [
        "They act only on L-amino acids and are specific for one substrate pair while non-specific for the other pair",
        "They act equally well on both D- and L-amino acids in the plasma only",
        "They are strictly non-reversible and restricted solely to hepatic mitochondria",
        "They can never act on non-alpha-amino groups such as ornithine"
      ],
      "correct": "They act only on L-amino acids and are specific for one substrate pair while non-specific for the other pair",
      "difficulty": "medium",
      "explanation": "Transaminases occur in both mitochondria and cytosol, act only on L-amino acids, and are typically specific for one donor/acceptor pair while flexible for the second pair. Non-alpha groups can also transaminate, such as the epsilon-amino group of ornithine.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 16: Catabolism of Amino Acids",
          "page": "Facts concerning transaminations",
          "excerpt": "Found in both mito and cytosol. Specific for only one pair of substrates, non-specific for the other. Non-alpha-amino group exception: epsilon-amino group of ornithine."
        }
      ]
    },
    {
      "id": 10,
      "type": "mcq",
      "question": "In the PLP-dependent transamination mechanism, what is the correct order of intermediates formed after the incoming amino acid displaces the enzyme lysine from PLP?",
      "options": [
        "Schiff base (PLP-AA) -> quinonoid intermediate -> ketimine -> alpha-keto acid + PMP",
        "Ketimine -> PMP -> quinonoid intermediate -> Schiff base (PLP-AA)",
        "Quinonoid intermediate -> alpha-keto acid -> Schiff base (PLP-AA) -> pyridoxine",
        "PMP -> pyridoxine -> acyl-enzyme -> carbamoyl phosphate"
      ],
      "correct": "Schiff base (PLP-AA) -> quinonoid intermediate -> ketimine -> alpha-keto acid + PMP",
      "difficulty": "hard",
      "explanation": "PLP starts as a Schiff base with an enzyme lysine. The incoming AA forms an external Schiff base (aldimine), loses H+ to form a quinonoid intermediate, reprotonates to a ketimine, and hydrolyzes to release the alpha-keto acid leaving pyridoxamine phosphate (PMP).",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 16: Catabolism of Amino Acids",
          "page": "PLP mechanism",
          "excerpt": "Schiff-base of PLP & enzyme -> Schiff-base of PLP & AA -> Quinonoid intermediate -> Ketimine -> H2O -> PMP + alpha-Keto acid."
        }
      ]
    },
    {
      "id": 11,
      "type": "mcq",
      "question": "Which two amino acids are purely ketogenic (generating only acetyl-CoA or acetoacetyl-CoA)?",
      "options": [
        "Leucine and lysine",
        "Alanine and glycine",
        "Aspartate and asparagine",
        "Glutamate and arginine"
      ],
      "correct": "Leucine and lysine",
      "difficulty": "medium",
      "explanation": "Leucine and lysine are purely ketogenic because their carbon skeletons degrade solely to acetyl-CoA or acetoacetyl-CoA, which cannot produce net glucose. Isoleucine, phenylalanine, tyrosine, and tryptophan are both glucogenic and ketogenic.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 16: Catabolism of Amino Acids",
          "page": "Glucogenic and ketogenic AA map",
          "excerpt": "Purely ketogenic: Leu, Lys. Both ketogenic and glucogenic: Ile, Phe, Tyr, Trp."
        },
        {
          "type": "past_question",
          "title": "FUTA BCH 303 Past Question (2022/2023)",
          "page": "Q6(b)",
          "excerpt": "Compare and contrast glucogenic and ketogenic amino acids."
        }
      ]
    },
    {
      "id": 12,
      "type": "mcq",
      "question": "Which group of glucogenic amino acids feeds into the TCA cycle at succinyl-CoA?",
      "options": [
        "Isoleucine, methionine, and valine",
        "Glutamate, glutamine, histidine, proline, and arginine",
        "Alanine, glycine, cysteine, and serine",
        "Aspartate and asparagine"
      ],
      "correct": "Isoleucine, methionine, and valine",
      "difficulty": "hard",
      "explanation": "From the lecture carbon-skeleton map: Ile, Met, and Val enter at succinyl-CoA; Glu, Gln, His, Pro, and Arg enter at alpha-KG; Tyr, Phe, and Asp enter at fumarate; Asn and Asp enter at oxaloacetate.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 16: Catabolism of Amino Acids",
          "page": "TCA entry points",
          "excerpt": "Ile, Met, Val -> Succinyl-CoA. Glu, Gln, His, Pro, Arg -> alpha-KG. Tyr, Phe, Asp -> Fumarate. Asn, Asp -> Oxaloacetate."
        }
      ]
    },
    {
      "id": 13,
      "type": "mcq",
      "question": "Which enzyme is a more specific serum indicator of liver inflammation, and why?",
      "options": [
        "ALT (GPT), because it is found predominantly in the liver with clinically negligible levels in heart and muscle",
        "AST (GOT), because it exists exclusively in liver lysosomes",
        "ALT (GPT), because it is elevated only after acute myocardial infarction",
        "AST (GOT), because red blood cells and brain contain no AST"
      ],
      "correct": "ALT (GPT), because it is found predominantly in the liver with clinically negligible levels in heart and muscle",
      "difficulty": "medium",
      "explanation": "ALT (glutamate pyruvate transaminase) is concentrated predominantly in the liver, making it more liver-specific. AST (GOT) is abundant in liver, heart, skeletal muscle, kidneys, brain, and RBCs, so it rises in many non-hepatic disorders.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 16: Catabolism of Amino Acids",
          "page": "Clinical importance of transaminases",
          "excerpt": "ALT is found predominantly in the liver... therefore a more specific indicator of liver inflammation than AST."
        }
      ]
    },
    {
      "id": 14,
      "type": "mcq",
      "question": "How does the serum AST:ALT pattern typically differ between acute myocardial infarction and early liver disease?",
      "options": [
        "AST > ALT in myocardial infarction; ALT > AST in early liver disease",
        "ALT > AST in myocardial infarction; AST > ALT in early liver disease",
        "Both enzymes drop to zero in early liver inflammation",
        "AST is strictly cytosolic in heart muscle and absent from mitochondria"
      ],
      "correct": "AST > ALT in myocardial infarction; ALT > AST in early liver disease",
      "difficulty": "medium",
      "explanation": "Heart muscle is rich in AST (both cytosolic and mitochondrial), so AST exceeds ALT in myocardial infarction. In early liver inflammation, cytosolic ALT leaks out first so ALT exceeds AST; both rise together in later liver disease.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 16: Catabolism of Amino Acids",
          "page": "AST vs ALT pattern",
          "excerpt": "AST > ALT in MI. ALT > AST in early liver disease. Both ALT + AST in later stages."
        }
      ]
    },
    {
      "id": 15,
      "type": "mcq",
      "question": "Which cardiac biomarker has superseded AST for confirming the diagnosis of acute myocardial infarction?",
      "options": [
        "Cardiac troponins",
        "Glutamate dehydrogenase",
        "Serine dehydratase",
        "Argininosuccinase"
      ],
      "correct": "Cardiac troponins",
      "difficulty": "hard",
      "explanation": "Although AST is elevated in myocardial infarction, it is also raised in pancreatitis, hemolytic anemia, severe burns, renal disease, and muscle trauma. Its diagnostic use for MI has been superseded by cardiac troponins.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 16: Catabolism of Amino Acids",
          "page": "Clinical importance of transaminases",
          "excerpt": "AST is often used as a biochemical marker of acute myocardial infarction. However, its diagnostic role was superseded by the cardiac troponins."
        }
      ]
    },
    {
      "id": 16,
      "type": "mcq",
      "question": "Which non-alpha-amino group is explicitly cited as capable of undergoing transamination?",
      "options": [
        "The epsilon-amino group of ornithine",
        "The amide nitrogen of asparagine",
        "The indole nitrogen of tryptophan",
        "The guanidino core of arginine inside the proteasome"
      ],
      "correct": "The epsilon-amino group of ornithine",
      "difficulty": "hard",
      "explanation": "Most transaminations transfer alpha-amino groups, but the lecture specifically highlights the epsilon-amino group of ornithine as a non-alpha-amino group that is readily transaminated.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 16: Catabolism of Amino Acids",
          "page": "Facts concerning transaminations",
          "excerpt": "Non-alpha-amino groups may also be transaminated. For e.g. epsilon-amino group of ornithine is readily transaminated."
        }
      ]
    }
  ]$json$::jsonb
);

INSERT INTO public.course_sections (course_code, section_title, questions)
VALUES (
  'BCH 303',
  'Deamination, Trans-deamination & Amino Acid Decarboxylation',
  $json$[
    {
      "id": 1,
      "type": "mcq",
      "question": "Which amino acid is the only one that undergoes oxidative deamination at an appreciable rate in mammals?",
      "options": [
        "L-Glutamate",
        "L-Alanine",
        "L-Leucine",
        "L-Aspartate"
      ],
      "correct": "L-Glutamate",
      "difficulty": "easy",
      "explanation": "L-Glutamate dehydrogenase (GDH) gives glutamate a central role in nitrogen metabolism because glutamate is the only amino acid oxidized rapidly by oxidative deamination to yield alpha-KG and free NH3.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 16: Catabolism of Amino Acids",
          "page": "L-Glutamate dehydrogenase",
          "excerpt": "GDH occupies a central position in N-metabolism because Glut is the only AA that can undergo oxidative deamination at an appreciable rate."
        }
      ]
    },
    {
      "id": 2,
      "type": "mcq",
      "question": "Where is mammalian L-glutamate dehydrogenase (GDH) located, and which coenzymes can it use?",
      "options": [
        "Mitochondria; either NAD+ or NADP+",
        "Cytosol; strictly FAD only",
        "Lysosomes; strictly pyridoxal phosphate",
        "Plasma membrane; strictly FMN"
      ],
      "correct": "Mitochondria; either NAD+ or NADP+",
      "difficulty": "easy",
      "explanation": "GDH is a reversible mitochondrial enzyme most active in liver and kidney that uniquely accepts either NAD+ or NADP+ as its redox coenzyme.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 16: Catabolism of Amino Acids",
          "page": "L-Glutamate dehydrogenase",
          "excerpt": "GDH is widely distributed (most active in liver & kidney). Located in mitochondria (reversible reaction). NAD+ or NADP+ can function as coenzymes."
        }
      ]
    },
    {
      "id": 3,
      "type": "mcq",
      "question": "What does the term 'trans-deamination' describe?",
      "options": [
        "Coupling transamination (channeling amino groups into glutamate) with oxidative deamination by GDH to release NH3",
        "Coupling decarboxylation directly with urea excretion in the kidney",
        "Direct oxidation of amino acids by D-amino acid oxidase in plasma",
        "Dehydration of serine followed by immediate peptide bond formation"
      ],
      "correct": "Coupling transamination (channeling amino groups into glutamate) with oxidative deamination by GDH to release NH3",
      "difficulty": "easy",
      "explanation": "Most amino acids first transfer their alpha-amino group to alpha-KG via transamination to form glutamate; GDH then oxidatively deaminates glutamate to liberate NH3 and regenerate alpha-KG.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 16: Catabolism of Amino Acids",
          "page": "Trans-deamination",
          "excerpt": "AAs channel amino groups into glutamate by transamination. Glu then liberates NH3 by activity of Glu DH. Transamination + oxidative deamination = Trans-deamination."
        }
      ]
    },
    {
      "id": 4,
      "type": "mcq",
      "question": "Which set of molecules acts as allosteric inhibitors vs. activators of vertebrate L-glutamate dehydrogenase?",
      "options": [
        "Inhibitors: ATP and GTP; Activators: ADP, GDP, and leucine",
        "Inhibitors: ADP and GDP; Activators: ATP and GTP",
        "Inhibitors: leucine and alpha-KG; Activators: NH3 and urea",
        "Inhibitors: FMN and catalase; Activators: insulin and glycogen"
      ],
      "correct": "Inhibitors: ATP and GTP; Activators: ADP, GDP, and leucine",
      "difficulty": "medium",
      "explanation": "Vertebrate GDH consists of 6 identical subunits. High energy charge (ATP, GTP) inhibits GDH, whereas low energy charge (ADP, GDP) and amino acids like leucine activate it to accelerate amino acid oxidation for fuel.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 16: Catabolism of Amino Acids",
          "page": "L-Glutamate dehydrogenase regulation",
          "excerpt": "Allosteric inhibitors: GTP, ATP. Allosteric activators: GDP, ADP, Leu & other AA. Lowering of energy charge accelerates oxidation of amino acids."
        }
      ]
    },
    {
      "id": 5,
      "type": "mcq",
      "question": "How many identical subunits compose the basic vertebrate L-glutamate dehydrogenase enzyme?",
      "options": [
        "6 identical subunits",
        "2 identical subunits",
        "14 alpha and 14 beta subunits",
        "76 identical subunits"
      ],
      "correct": "6 identical subunits",
      "difficulty": "medium",
      "explanation": "The lecture notes that vertebrate GDH consists of 6 identical subunits capable of polymerizing further.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 16: Catabolism of Amino Acids",
          "page": "Facts about GDH",
          "excerpt": "The vertebrate enzyme consists of 6 identical subunits which can polymerize further."
        }
      ]
    },
    {
      "id": 6,
      "type": "mcq",
      "question": "Which coenzyme and toxic byproduct are involved when L-amino acid oxidases irreversibly deaminate amino acids via an imino acid intermediate?",
      "options": [
        "FMN (flavoprotein coenzyme) and H2O2, which is decomposed by catalase",
        "PLP and uric acid, which is hydrolyzed by arginase",
        "NADP+ and carbon monoxide, which is cleared by GDH",
        "Biotin and bilirubin, which is excreted by the lungs"
      ],
      "correct": "FMN (flavoprotein coenzyme) and H2O2, which is decomposed by catalase",
      "difficulty": "medium",
      "explanation": "L-amino acid oxidases (mainly in liver and kidney) require flavoproteins (FMN), proceed irreversibly via an imino acid intermediate, and produce H2O2 when FMNH2 reacts with O2. Catalase breaks H2O2 down to water and O2.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 16: Catabolism of Amino Acids",
          "page": "Amino-acid oxidases",
          "excerpt": "Irreversible, require flavoproteins (FMN) as coenzymes, form imino acid, generate H2O2 decomposed by catalase."
        }
      ]
    },
    {
      "id": 7,
      "type": "mcq",
      "question": "Where are D-amino acids known to play a clear biological role according to the lecture notes?",
      "options": [
        "Bacterial cell wall synthesis (function of D-AA oxidases in humans is unknown)",
        "Primary ATP generation in mammalian skeletal muscle",
        "Transporting ammonia from brain astrocytes to liver",
        "Forming all peptide bonds in human collagen"
      ],
      "correct": "Bacterial cell wall synthesis (function of D-AA oxidases in humans is unknown)",
      "difficulty": "medium",
      "explanation": "The lecture notes state that while the function of D-amino acid oxidases in humans is not fully known, D-amino acids function in bacterial cell wall synthesis.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 16: Catabolism of Amino Acids",
          "page": "Amino-acid oxidases",
          "excerpt": "Function of D-amino acid oxidases in humans not known. In bacteria they function in cell wall synthesis."
        }
      ]
    },
    {
      "id": 8,
      "type": "mcq",
      "question": "Which two amino acids undergo PLP-dependent non-oxidative deamination catalyzed by dehydratases?",
      "options": [
        "Serine and threonine",
        "Leucine and isoleucine",
        "Phenylalanine and tyrosine",
        "Arginine and lysine"
      ],
      "correct": "Serine and threonine",
      "difficulty": "medium",
      "explanation": "Serine dehydratase converts serine to pyruvate + NH4+, and threonine dehydratase converts threonine to alpha-ketobutyrate + NH4+. Both require PLP and proceed by dehydration before deamination.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 16: Catabolism of Amino Acids",
          "page": "Non-oxidative deamination",
          "excerpt": "Serine dehydratase: Serine -> Pyruvate + NH4+. Threonine dehydratase: Threonine -> alpha-Ketobutyrate + NH4+. Both PLP-dependent."
        }
      ]
    },
    {
      "id": 9,
      "type": "mcq",
      "question": "What unstable intermediate forms during the conversion of serine to pyruvate by serine dehydratase?",
      "options": [
        "Aminoacrylate",
        "Carbamoyl phosphate",
        "Argininosuccinate",
        "Quinonoid pyruvate"
      ],
      "correct": "Aminoacrylate",
      "difficulty": "hard",
      "explanation": "In serine dehydratase, dehydration precedes deamination: serine loses H2O to form unstable aminoacrylate, which then reacts with H2O to yield pyruvate and NH4+.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 16: Catabolism of Amino Acids",
          "page": "Serine dehydratase mechanism",
          "excerpt": "Serine -H2O -> Aminoacrylate (unstable) +H2O -> Pyruvate + NH4+. Dehydration precedes deamination."
        }
      ]
    },
    {
      "id": 10,
      "type": "mcq",
      "question": "What is the decarboxylation product of glutamate, and what is its biomedical role?",
      "options": [
        "Gamma-aminobutyric acid (GABA), an inhibitory neurotransmitter",
        "Histamine, a mediator of bronchiolar constriction",
        "Beta-alanine, a component of pantothenic acid",
        "Ethanolamine, a component of phospholipids"
      ],
      "correct": "Gamma-aminobutyric acid (GABA), an inhibitory neurotransmitter",
      "difficulty": "easy",
      "explanation": "Removing the carboxyl group (COO-) from glutamate produces GABA, the major inhibitory neurotransmitter in the central nervous system.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 16: Catabolism of Amino Acids",
          "page": "Amino acid decarboxylation",
          "excerpt": "Glu -> gamma-aminobutyric acid (GABA): Inhibitory neurotransmitter."
        }
      ]
    },
    {
      "id": 11,
      "type": "mcq",
      "question": "Which amino acid is decarboxylated to form beta-alanine, a component of pantothenic acid needed for CoA synthesis?",
      "options": [
        "Aspartate",
        "Glutamate",
        "Serine",
        "Histidine"
      ],
      "correct": "Aspartate",
      "difficulty": "medium",
      "explanation": "Decarboxylation of aspartate yields beta-alanine, which forms part of pantothenic acid (vitamin B5) and coenzyme A (CoA).",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 16: Catabolism of Amino Acids",
          "page": "Amino acid decarboxylation",
          "excerpt": "Asp -> beta-Alanine: Component of pantothenic acid (CoA synthesis)."
        }
      ]
    },
    {
      "id": 12,
      "type": "mcq",
      "question": "Which amine is formed by decarboxylation of histidine, and what physiological effects does it cause in allergies?",
      "options": [
        "Histamine; peripheral vasodilation, bronchiolar constriction, edema, and urticaria",
        "Serotonin; exclusively inhibits allergic swelling",
        "Ethanolamine; exclusively synthesizes plasma phospholipids",
        "GABA; prevents smooth muscle relaxation in the lungs"
      ],
      "correct": "Histamine; peripheral vasodilation, bronchiolar constriction, edema, and urticaria",
      "difficulty": "medium",
      "explanation": "Histidine decarboxylation produces histamine, which triggers peripheral vasodilation and bronchiolar constriction and is locally released in allergic reactions (causing edema and urticaria).",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 16: Catabolism of Amino Acids",
          "page": "Amino acid decarboxylation",
          "excerpt": "His -> Histamine: Peripheral vasodilation, bronchiolar constriction. Local release in allergies (oedema, urticaria)."
        }
      ]
    },
    {
      "id": 13,
      "type": "mcq",
      "question": "Decarboxylation of serine yields which phospholipid building block?",
      "options": [
        "Ethanolamine",
        "Choline phosphate",
        "Beta-alanine",
        "5-Hydroxytryptamine"
      ],
      "correct": "Ethanolamine",
      "difficulty": "medium",
      "explanation": "Serine decarboxylation produces ethanolamine, a key head-group component of membrane phospholipids.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 16: Catabolism of Amino Acids",
          "page": "Amino acid decarboxylation",
          "excerpt": "Ser -> Ethanolamine: Component of phospholipids (PL)."
        }
      ]
    },
    {
      "id": 14,
      "type": "mcq",
      "question": "Which clinical association is linked to decreased brain concentration of serotonin (5-hydroxytryptamine, derived from tryptophan)?",
      "options": [
        "Development of endogenous depression",
        "Acute hepatic coma from elevated urea",
        "Primary urticaria and allergic airway edema",
        "Severe gout from uric acid crystal deposition"
      ],
      "correct": "Development of endogenous depression",
      "difficulty": "hard",
      "explanation": "Tryptophan yields 5-HT (serotonin), which causes vasoconstriction in muscle and acts in the brain where decreased levels are implicated in endogenous depression and several psychiatric disorders.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 16: Catabolism of Amino Acids",
          "page": "Amino acid decarboxylation",
          "excerpt": "Trp -> 5-hydroxytryptamine (5-HT, serotonin): vasoconstriction in muscle; decreased brain concn implicated in endogenous depression."
        }
      ]
    }
  ]$json$::jsonb
);

INSERT INTO public.course_sections (course_code, section_title, questions)
VALUES (
  'BCH 303',
  'Ammonia Transport, The Urea Cycle & Its Regulation',
  $json$[
    {
      "id": 1,
      "type": "mcq",
      "question": "Which of the following is a major source of ammonia (NH3) in the body besides amino acid deamination?",
      "options": [
        "Hydrolytic deamination of glutamine by glutaminase and bacterial action in the intestine",
        "Direct breakdown of glycogen by glycogen phosphorylase",
        "Hydrolysis of adipose triglycerides in subcutaneous tissue",
        "Reduction of glucose to lactate inside red blood cells"
      ],
      "correct": "Hydrolytic deamination of glutamine by glutaminase and bacterial action in the intestine",
      "difficulty": "easy",
      "explanation": "The lecture lists five NH3 sources: amino acid deamination (oxidative and non-oxidative), hydrolytic deamination of glutamine (liver, kidney, intestine), gut bacterial action on dietary protein/urea, amine oxidase action on amines, and minor purine/pyrimidine catabolism.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 17: NH3 Metabolism & Urea Cycle",
          "page": "Sources of ammonia",
          "excerpt": "AA deamination; hydrolytic deamination of glutamine (glutaminase); bacterial action on dietary protein/urea in intestine; amine oxidase; purine/pyrimidine catabolism."
        }
      ]
    },
    {
      "id": 2,
      "type": "mcq",
      "question": "How do aquatic animals, birds/reptiles, and most mammals primarily excrete excess ammonia nitrogen?",
      "options": [
        "Fish diffuse NH3 into water; birds and reptiles excrete uric acid; most mammals excrete urea",
        "Fish excrete urea; birds diffuse NH3; most mammals excrete uric acid",
        "All vertebrates excrete pure uric acid in urine",
        "Most mammals diffuse NH3 directly across skin pores"
      ],
      "correct": "Fish diffuse NH3 into water; birds and reptiles excrete uric acid; most mammals excrete urea",
      "difficulty": "easy",
      "explanation": "Fish and aquatic animals are ammonotelic (direct NH3 diffusion), birds/reptiles/insects (and notably Dalmatian dogs) are uricotelic (uric acid), and most mammals are ureotelic (urea).",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 17: NH3 Metabolism & Urea Cycle",
          "page": "Ammonia disposal",
          "excerpt": "Fish: NH3 diffuses into water. Birds, reptiles, insects & Dalmatian dogs: uric acid (uricotelic). Most mammals: urea (ureotelic)."
        }
      ]
    },
    {
      "id": 3,
      "type": "mcq",
      "question": "Which enzyme provides the major ammonia detoxification mechanism inside the brain?",
      "options": [
        "Glutamine synthetase",
        "Carbamoyl phosphate synthetase I",
        "Arginase",
        "Alanine aminotransferase"
      ],
      "correct": "Glutamine synthetase",
      "difficulty": "easy",
      "explanation": "Because the brain lacks a complete urea cycle, mitochondrial glutamine synthetase safely traps toxic NH3 with glutamate and ATP to form non-toxic glutamine for transport to the liver and kidneys.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 17: NH3 Metabolism & Urea Cycle",
          "page": "Synthesis of glutamine",
          "excerpt": "Major detoxification mechanism in brain: NH3 + Glutamate + ATP -> Glutamine + ADP + Pi + H+ via mitochondrial glutamine synthetase."
        }
      ]
    },
    {
      "id": 4,
      "type": "mcq",
      "question": "Which two amino acids serve as the primary non-toxic carriers transporting ammonia from peripheral tissues to the liver for urea synthesis?",
      "options": [
        "Glutamine (most tissues) and alanine (muscle via the Glucose-Alanine cycle)",
        "Cysteine (brain) and lysine (muscle)",
        "Tyrosine (kidney) and leucine (liver)",
        "Citrulline (muscle) and proline (brain)"
      ],
      "correct": "Glutamine (most tissues) and alanine (muscle via the Glucose-Alanine cycle)",
      "difficulty": "easy",
      "explanation": "Most tissues convert NH3 to glutamine (released in the liver by glutaminase). Skeletal muscle additionally ships NH3 safely to the liver as alanine via the Glucose-Alanine cycle (ALT).",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 17: NH3 Metabolism & Urea Cycle",
          "page": "Summary of NH3 transport",
          "excerpt": "Most tissues transport NH3 as glutamine. Muscle transports NH3 to liver as alanine via the Glu-Ala cycle."
        }
      ]
    },
    {
      "id": 5,
      "type": "mcq",
      "question": "In the Glucose-Alanine cycle, what enzyme inside muscle transfers the amino group from glutamate to pyruvate to form alanine?",
      "options": [
        "Alanine aminotransferase (ALT)",
        "Glutaminase",
        "Ornithine transcarbamoylase",
        "Argininosuccinate synthase"
      ],
      "correct": "Alanine aminotransferase (ALT)",
      "difficulty": "medium",
      "explanation": "In muscle, ALT converts pyruvate + glutamate into alanine + alpha-KG. Alanine travels to the liver, where ALT reverses the reaction to regenerate pyruvate (for gluconeogenesis) and glutamate (releasing NH4+ for urea).",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 17: NH3 Metabolism & Urea Cycle",
          "page": "Glu-Ala cycle speaker notes",
          "excerpt": "NH3 from AA catabolism in muscle goes to Glu, then ALT converts pyruvate to Ala. Ala enters liver, converts back to pyruvate and Glu, releasing NH4+ to urea."
        }
      ]
    },
    {
      "id": 6,
      "type": "mcq",
      "question": "Which two reactions of the urea cycle take place inside the mitochondria?",
      "options": [
        "Carbamoyl phosphate synthetase I (CPS I) and ornithine transcarbamoylase (OTC)",
        "Argininosuccinate synthase and argininosuccinase",
        "Arginase and ornithine transcarbamoylase",
        "CPS I and arginase"
      ],
      "correct": "Carbamoyl phosphate synthetase I (CPS I) and ornithine transcarbamoylase (OTC)",
      "difficulty": "medium",
      "explanation": "The first two steps (CPS I forming carbamoyl phosphate, and OTC forming citrulline) occur in mitochondria right where GDH generates NH3. The remaining three steps occur in the cytosol.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 17: NH3 Metabolism & Urea Cycle",
          "page": "Points to note about the urea cycle",
          "excerpt": "The 1st two reactions (CPS I & OTC) occur in mitochondria, where NH3 is also produced by GDH."
        },
        {
          "type": "past_question",
          "title": "FUTA BCH 303 Past Question (2022/2023)",
          "page": "Q2",
          "excerpt": "Discuss the Urea Cycle using relevant biochemical pathway."
        }
      ]
    },
    {
      "id": 7,
      "type": "mcq",
      "question": "What two essential factors are required for carbamoyl phosphate synthetase I (CPS I) activity?",
      "options": [
        "N-acetylglutamate (NAG, catalytic allosteric activator) and Mg2+",
        "Pyridoxal phosphate (PLP) and Ca2+",
        "Tetrahydrofolate and Zn2+",
        "FMN and free copper ions"
      ],
      "correct": "N-acetylglutamate (NAG, catalytic allosteric activator) and Mg2+",
      "difficulty": "medium",
      "explanation": "CPS I is strictly dependent on catalytic amounts of its obligate allosteric activator N-acetylglutamate (NAG) plus Mg2+ ions.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 17: NH3 Metabolism & Urea Cycle",
          "page": "Points to note about the urea cycle",
          "excerpt": "Catalytic amounts of N-acetylglutamate and Mg2+ are needed for CPS I activity."
        }
      ]
    },
    {
      "id": 8,
      "type": "mcq",
      "question": "How many moles of ATP are consumed per mole of urea synthesized in the net urea cycle equation?",
      "options": [
        "3 ATP (yielding 2 ADP + 2 Pi + AMP + PPi)",
        "1 ATP (yielding 1 ADP + Pi)",
        "2 ATP (yielding 2 AMP + 2 PPi)",
        "6 ATP (yielding 6 ADP + 6 Pi)"
      ],
      "correct": "3 ATP (yielding 2 ADP + 2 Pi + AMP + PPi)",
      "difficulty": "medium",
      "explanation": "Net reaction: CO2 + NH4+ + 3 ATP + Asp + 2 H2O -> Urea + 2 ADP + 2 Pi + AMP + PPi + Fumarate. Two ATP are spent at CPS I and one ATP (cleaved to AMP + PPi) is spent at argininosuccinate synthase.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 17: NH3 Metabolism & Urea Cycle",
          "page": "Net urea cycle reaction",
          "excerpt": "CO2 + NH4+ + 3 ATP + Asp + 2 H2O -> Urea + 2 ADP + 2 Pi + AMP + PPi + Fumarate."
        }
      ]
    },
    {
      "id": 9,
      "type": "mcq",
      "question": "In a molecule of urea, where do the single carbon atom and the two nitrogen atoms originate?",
      "options": [
        "Carbon from carbamoyl phosphate (CO2); one nitrogen from carbamoyl phosphate (NH4+) and the second nitrogen from aspartate",
        "Carbon from aspartate; both nitrogens from glutamine",
        "Carbon from ornithine; both nitrogens from fumarate",
        "Carbon from arginine side chain; both nitrogens from free NH3"
      ],
      "correct": "Carbon from carbamoyl phosphate (CO2); one nitrogen from carbamoyl phosphate (NH4+) and the second nitrogen from aspartate",
      "difficulty": "medium",
      "explanation": "The lecture explicitly notes that the carbon atom comes from carbamoyl phosphate (derived from CO2/bicarbonate), while the two nitrogens come from carbamoyl phosphate (NH4+) and aspartate.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 17: NH3 Metabolism & Urea Cycle",
          "page": "Origin of atoms in urea",
          "excerpt": "The source of C atoms in urea is carbamoyl phosphate. N comes from carbamoyl phosphate and aspartate."
        }
      ]
    },
    {
      "id": 10,
      "type": "mcq",
      "question": "Which two metabolites directly link the urea cycle with the citric acid (TCA) cycle?",
      "options": [
        "Fumarate and aspartate",
        "Pyruvate and lactate",
        "Citrate and acetyl-CoA",
        "Succinyl-CoA and malonyl-CoA"
      ],
      "correct": "Fumarate and aspartate",
      "difficulty": "medium",
      "explanation": "Fumarate released by argininosuccinase enters the TCA cycle where it is converted to oxaloacetate, which can be transaminated back to aspartate to re-enter the urea cycle.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 17: NH3 Metabolism & Urea Cycle",
          "page": "TCA cycle link",
          "excerpt": "Urea cycle is linked with TCA cycle via fumarate and aspartate. C-balance is maintained by conversion of fumarate to OAA in TCA cycle."
        }
      ]
    },
    {
      "id": 11,
      "type": "mcq",
      "question": "What is the exact sequence of cytosolic enzymes in the urea cycle after citrulline exits the mitochondria?",
      "options": [
        "Argininosuccinate synthase -> argininosuccinase -> arginase",
        "Arginase -> argininosuccinate synthase -> argininosuccinase",
        "Ornithine transcarbamoylase -> arginase -> CPS I",
        "CPS I -> argininosuccinase -> argininosuccinate synthase"
      ],
      "correct": "Argininosuccinate synthase -> argininosuccinase -> arginase",
      "difficulty": "medium",
      "explanation": "In the cytosol, argininosuccinate synthase joins citrulline + aspartate (using ATP -> AMP + PPi); argininosuccinase cleaves off fumarate leaving arginine; arginase hydrolyzes arginine to urea + ornithine.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 17: NH3 Metabolism & Urea Cycle",
          "page": "Urea cycle pathway",
          "excerpt": "Citrulline + Asp -> Argininosuccinate (synthase) -> Arginine + Fumarate (argininosuccinase) -> Urea + Ornithine (arginase)."
        }
      ]
    },
    {
      "id": 12,
      "type": "mcq",
      "question": "How do extensive starvation and a high-protein diet affect liver urea cycle enzymes?",
      "options": [
        "Both increase urea cycle enzyme levels (starvation via muscle AA breakdown; high-protein diet via elevated arginase and NAG)",
        "Both completely shut down CPS I and arginase transcription",
        "Starvation activates arginase while high-protein diet inhibits NAG completely",
        "Only carbohydrate loading induces urea cycle enzymes"
      ],
      "correct": "Both increase urea cycle enzyme levels (starvation via muscle AA breakdown; high-protein diet via elevated arginase and NAG)",
      "difficulty": "hard",
      "explanation": "Urea cycle regulation occurs both short-term via NAG activation of CPS I and long-term by altering liver enzyme levels during extensive starvation (muscle breakdown) and high-protein feeding (elevated arginase and NAG).",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 17: NH3 Metabolism & Urea Cycle",
          "page": "Regulation of the urea cycle",
          "excerpt": "Extensive starvation increases muscle protein breakdown and urea cycle enzymes. High protein diet increases arginase + NAG and urea cycle activity."
        }
      ]
    },
    {
      "id": 13,
      "type": "mcq",
      "question": "What are the normal blood urea concentration and daily urinary urea excretion rate given in the lecture notes?",
      "options": [
        "Blood: 20 to 40 mg/dL; Urine: 15 to 30 g/day (7 to 15 g N)",
        "Blood: 1 to 3 mg/dL; Urine: 100 to 200 g/day",
        "Blood: 120 to 180 mg/dL; Urine: 0.5 to 1 g/day",
        "Blood: 12 to 15 uM; Urine: zero urea excreted"
      ],
      "correct": "Blood: 20 to 40 mg/dL; Urine: 15 to 30 g/day (7 to 15 g N)",
      "difficulty": "hard",
      "explanation": "Blood urea estimation screens kidney function. Normal blood urea is 20 to 40 mg/dL, and normal urinary excretion is 15 to 30 g/day (equivalent to 7 to 15 g nitrogen).",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 17: NH3 Metabolism & Urea Cycle",
          "page": "Clinical importance of blood urea",
          "excerpt": "Normal conc 20-40 mg/dL. Normal rate of excretion in urine 15-30 g (7-15 g N)."
        }
      ]
    },
    {
      "id": 14,
      "type": "mcq",
      "question": "How is glutamine synthetase regulated allosterically?",
      "options": [
        "Cumulative feedback inhibition by multiple end products of glutamine metabolism (such as Trp, His, CTP, AMP, carbamoyl phosphate, glucosamine) plus Ala and Gly",
        "Direct irreversible activation by free ammonia only",
        "Single-product inhibition by glucose-6-phosphate alone",
        "Allosteric activation by uric acid and oxalate"
      ],
      "correct": "Cumulative feedback inhibition by multiple end products of glutamine metabolism (such as Trp, His, CTP, AMP, carbamoyl phosphate, glucosamine) plus Ala and Gly",
      "difficulty": "hard",
      "explanation": "Glutamine synthetase exhibits cumulative feedback inhibition: each downstream product (Trp, His, glucosamine, carbamoyl phosphate, CTP, AMP) plus Ala and Gly partially lowers enzyme activity independently.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 17: NH3 Metabolism & Urea Cycle",
          "page": "Regulation of glutamine synthetase",
          "excerpt": "Cumulative feedback inhibition by end products of Gln metabolism (Trp, His, glucosamine, CP, CTP, AMP) and by Ala & Gly."
        }
      ]
    },
    {
      "id": 15,
      "type": "mcq",
      "question": "In the covalent modification cascade regulating glutamine synthetase, which form of GS is active and which modification inactivates it?",
      "options": [
        "Unmodified GS is active; adenylylation (adding AMP via adenylyltransferase) inactivates GS",
        "Adenylylated GS is active; deadenylylation inactivates GS",
        "Phosphorylated GS is active; ubiquitination activates GS",
        "Uridylylated GS is exported into urine to lower blood urea"
      ],
      "correct": "Unmodified GS is active; adenylylation (adding AMP via adenylyltransferase) inactivates GS",
      "difficulty": "hard",
      "explanation": "In the regulatory cascade, unmodified GS is active, whereas adenylylation (GS-AMP) mediated by AT/PII turns GS inactive. Uridylylation of PII (PII-UMP) drives deadenylylation back to active GS.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 17: NH3 Metabolism & Urea Cycle",
          "page": "GS covalent modification cascade",
          "excerpt": "GS (active) <-> adenylylation (AT/PII, ATP -> PPi) <-> GS-AMP (inactive). Deadenylylation driven by PII-UMP."
        }
      ]
    },
    {
      "id": 16,
      "type": "mcq",
      "question": "Why does the lecture specifically mention Dalmatian dogs under uricotelic ammonia disposal?",
      "options": [
        "They are listed alongside birds, reptiles, and insects as an exception excreting uric acid",
        "They diffuse ammonia exclusively across their gills",
        "They completely lack liver arginase and glutamine synthetase",
        "They excrete carbamoyl phosphate directly in saliva"
      ],
      "correct": "They are listed alongside birds, reptiles, and insects as an exception excreting uric acid",
      "difficulty": "hard",
      "explanation": "Most mammals are ureotelic (excreting urea), but the lecture specifically notes Dalmatian dogs alongside birds, reptiles, and insects for excreting uric acid.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 17: NH3 Metabolism & Urea Cycle",
          "page": "Ammonia disposal",
          "excerpt": "Birds, reptiles, insects & Dalmatian dogs: excreted as uric acid (uricotelic)."
        }
      ]
    }
  ]$json$::jsonb
);

INSERT INTO public.course_sections (course_code, section_title, questions)
VALUES (
  'BCH 303',
  'Hyperammonemia, Nitric Oxide, Acid-Base Balance & Past-Question Clinicals',
  $json$[
    {
      "id": 1,
      "type": "mcq",
      "question": "What is the normal blood ammonia (NH3) concentration range cited in the lecture notes?",
      "options": [
        "12 to 15 uM",
        "20 to 40 mg/dL",
        "150 to 300 mM",
        "5 to 10 g/dL"
      ],
      "correct": "12 to 15 uM",
      "difficulty": "easy",
      "explanation": "Blood ammonia must be kept extremely low (12 to 15 uM) because even modest elevations cause CNS toxicity. (Do not confuse this with blood urea, which is 20 to 40 mg/dL.)",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 17: NH3 Metabolism & Urea Cycle",
          "page": "Hyperammonemia",
          "excerpt": "Normal range of NH3 in blood 12-15 uM."
        }
      ]
    },
    {
      "id": 2,
      "type": "mcq",
      "question": "Which pairing correctly matches Hyperammonemia Type I and Type II with their defective urea cycle enzymes?",
      "options": [
        "Type I: CPS I deficiency; Type II: X-linked ornithine transcarbamoylase (OTC) deficiency with elevated glutamine",
        "Type I: Arginase deficiency; Type II: CPS I deficiency",
        "Type I: Argininosuccinase deficiency; Type II: Glutaminase deficiency",
        "Type I: NAG synthase deficiency; Type II: Argininosuccinate synthase deficiency"
      ],
      "correct": "Type I: CPS I deficiency; Type II: X-linked ornithine transcarbamoylase (OTC) deficiency with elevated glutamine",
      "difficulty": "medium",
      "explanation": "Hyperammonemia Type I is CPS I deficiency (leading to hepatic coma). Type II is X-chromosome-linked OTC deficiency, presenting with elevated glutamine in blood, CSF, and urine.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 17: NH3 Metabolism & Urea Cycle",
          "page": "Inherited hyperammonemias",
          "excerpt": "Type I: deficiency of CPS I. Type II: deficiency of OT (X-chromosome linked), elevated Gln in blood, CSF & urine."
        }
      ]
    },
    {
      "id": 3,
      "type": "mcq",
      "question": "Which enzyme defects cause citrullinemia, argininosuccinic aciduria, and hyperargininemia respectively?",
      "options": [
        "Argininosuccinate synthase, argininosuccinase, and arginase",
        "CPS I, OTC, and arginase",
        "Arginase, CPS I, and argininosuccinate synthase",
        "Glutamine synthetase, GDH, and ALT"
      ],
      "correct": "Argininosuccinate synthase, argininosuccinase, and arginase",
      "difficulty": "medium",
      "explanation": "Each cytosolic urea cycle block accumulates its upstream substrate: argininosuccinate synthase -> citrullinemia; argininosuccinase -> argininosuccinic aciduria; arginase -> hyperargininemia.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 17: NH3 Metabolism & Urea Cycle",
          "page": "Inherited hyperammonemias",
          "excerpt": "Citrullinemia: argininosuccinate synthase. Hyperargininemia: arginase. Argininosuccinic aciduria: argininosuccinase."
        }
      ]
    },
    {
      "id": 4,
      "type": "mcq",
      "question": "Which structural analog is used to treat N-acetylglutamate (NAG) synthase deficiency in newborns?",
      "options": [
        "Carbamoyl glutamate",
        "Phenylacetate",
        "Neomycin",
        "Hippurate"
      ],
      "correct": "Carbamoyl glutamate",
      "difficulty": "hard",
      "explanation": "Carbamoyl glutamate is a functional analog of N-acetylglutamate that directly restores activation of CPS I in NAG synthase deficiency.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 17: NH3 Metabolism & Urea Cycle",
          "page": "NAG synthase deficiency",
          "excerpt": "NAG synthase deficiency leads to hyperammonemia & hyperaminoacidemia in newborns. Treatment: carbamoyl glutamate (analog of NAG)."
        }
      ]
    },
    {
      "id": 5,
      "type": "mcq",
      "question": "Which biochemical mechanism explains why severe hyperammonemia triggers encephalopathy and hepatic coma?",
      "options": [
        "Excess NH3 consumes alpha-ketoglutarate and ATP to form glutamine, impairing the brain TCA cycle and depleting neuronal ATP",
        "Excess NH3 hyper-activates the brain urea cycle, flooding CSF with urea crystals",
        "Excess NH3 permanently converts glucose into glycogen inside cortical neurons",
        "Excess NH3 blocks oxygen binding to myoglobin inside skeletal muscle"
      ],
      "correct": "Excess NH3 consumes alpha-ketoglutarate and ATP to form glutamine, impairing the brain TCA cycle and depleting neuronal ATP",
      "difficulty": "hard",
      "explanation": "High NH3 drives glutamate -> glutamine (via ATP-consuming glutamine synthetase) and drains alpha-KG via GDH, crippling the brain's TCA cycle and depleting ATP alongside direct neurotoxic NH3 products.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 17: NH3 Metabolism & Urea Cycle",
          "page": "Hepatic coma",
          "excerpt": "NH3 leads to increased Gln formation, depleting alpha-KG (TCA impaired) and consuming ATP in brain cells, causing encephalopathy and coma."
        }
      ]
    },
    {
      "id": 6,
      "type": "mcq",
      "question": "What are the urinary nitrogen-trapping products formed when hyperammonemia is treated with sodium benzoate and phenylacetate?",
      "options": [
        "Benzoate forms hippurate (with glycine); phenylacetate forms phenylacetylglutamine (with glutamine)",
        "Benzoate forms uric acid; phenylacetate forms allantoin",
        "Benzoate forms citrulline; phenylacetate forms ornithine",
        "Benzoate forms lactulose; phenylacetate forms neomycin"
      ],
      "correct": "Benzoate forms hippurate (with glycine); phenylacetate forms phenylacetylglutamine (with glutamine)",
      "difficulty": "hard",
      "explanation": "Benzoate is activated to benzoyl-CoA and conjugated with glycine to excrete hippurate; phenylacetate conjugates with glutamine to excrete phenylacetylglutamine, bypassing the urea cycle to clear nitrogen.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 17: NH3 Metabolism & Urea Cycle",
          "page": "Treatment of hyperammonemia",
          "excerpt": "Benzoate -> benzoyl-CoA + Gly -> hippurate (urine). Phenylacetate + Gln -> phenylacetylglutamine (urine)."
        }
      ]
    },
    {
      "id": 7,
      "type": "mcq",
      "question": "How do neomycin and lactulose help reduce blood ammonia in patients with acquired hyperammonemia (such as cirrhosis or porto-caval shunt)?",
      "options": [
        "Neomycin suppresses NH3-producing gut flora; lactulose binds NH3 in the gut, prevents absorption, and inhibits NH3-producing bacteria",
        "Both stimulate hepatic CPS I directly by acting as NAG analogs",
        "Neomycin converts urea directly to hippurate inside erythrocytes",
        "Lactulose boosts dietary protein digestion into free portal ammonia"
      ],
      "correct": "Neomycin suppresses NH3-producing gut flora; lactulose binds NH3 in the gut, prevents absorption, and inhibits NH3-producing bacteria",
      "difficulty": "medium",
      "explanation": "Oral neomycin curtails ammonia-producing intestinal bacteria, while lactulose binds NH3 in the lumen, blocks its absorption, and inhibits bacterial NH3 production.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 17: NH3 Metabolism & Urea Cycle",
          "page": "Treatment of hyperammonemia",
          "excerpt": "Neomycin controls growth of gut flora. Lactulose binds NH3 in gut, prevents NH3 absorption, and inhibits NH3-producing bacteria."
        }
      ]
    },
    {
      "id": 8,
      "type": "mcq",
      "question": "How does metabolic acidosis (e.g., in diabetes mellitus) shift hepatic and renal ammonia metabolism to preserve acid-base balance?",
      "options": [
        "Ammonia nitrogen shifts from urea synthesis toward glutamine synthesis, and renal glutaminase releases NH3 to trap H+ as urinary NH4+",
        "Ammonia nitrogen shifts exclusively into urea synthesis, shutting down renal glutaminase",
        "Kidney tubules halt NH4+ excretion to retain extra H+ in blood",
        "Hepatic CPS I activity triples while brain glutamine drops to zero"
      ],
      "correct": "Ammonia nitrogen shifts from urea synthesis toward glutamine synthesis, and renal glutaminase releases NH3 to trap H+ as urinary NH4+",
      "difficulty": "hard",
      "explanation": "Normally urea synthesis exceeds glutamine synthesis. In metabolic acidosis, liver diverts NH3 toward glutamine; renal tubular glutaminase releases NH3, which buffers H+ and is excreted as NH4+ to conserve cations.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 17: NH3 Metabolism & Urea Cycle",
          "page": "Acid-base balance",
          "excerpt": "With increasing acidosis (e.g. diabetes mellitus), NH3 diversion for Gln synthesis > urea production. Kidney glutaminase yields NH3 -> NH4+ in urine."
        }
      ]
    },
    {
      "id": 9,
      "type": "mcq",
      "question": "From which amino acid is nitric oxide (NO) synthesized, and how does NO relax vascular smooth muscle?",
      "options": [
        "Arginine (via NO synthase to citrulline + NO); NO activates guanylate cyclase to raise cGMP",
        "Alanine (via ALT to pyruvate + NO); NO inhibits guanylate cyclase",
        "Glycine (via transamination); NO activates glycogen phosphorylase directly",
        "Aspartate (via CPS I); NO depletes smooth muscle GTP without second messengers"
      ],
      "correct": "Arginine (via NO synthase to citrulline + NO); NO activates guanylate cyclase to raise cGMP",
      "difficulty": "medium",
      "explanation": "Endothelial NO synthase (requiring NADPH, O2, and Ca2+ for eNOS/nNOS) converts L-arginine to L-citrulline + NO. NO diffuses to smooth muscle, activates guanylate cyclase, raises cGMP, and triggers relaxation.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 17: NH3 Metabolism & Urea Cycle",
          "page": "Arginine and NO synthesis",
          "excerpt": "Arg -> Citrulline + NO via NO synthase (NADPH, Ca2+ for nNOS/eNOS). NO activates guanylate cyclase -> cGMP -> smooth muscle relaxation."
        }
      ]
    },
    {
      "id": 10,
      "type": "mcq",
      "question": "Which nitric oxide synthase (NOS) isoform operates independently of Ca2+ and is induced by bacterial endotoxins and cytokines?",
      "options": [
        "Inducible NOS (iNOS)",
        "Neuronal NOS (nNOS)",
        "Constitutive endothelial NOS (eNOS)",
        "Mitochondrial CPS I"
      ],
      "correct": "Inducible NOS (iNOS)",
      "difficulty": "medium",
      "explanation": "Neuronal and constitutive endothelial NOS are Ca2+-activated, whereas inducible NOS (iNOS) is active in the absence of Ca2+ and upregulated by bacterial endotoxins and cytokines to fight microbes.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 17: NH3 Metabolism & Urea Cycle",
          "page": "NOS isoforms",
          "excerpt": "Neuronal & constitutive are activated by Ca2+. Inducible form is active in absence of Ca2+ and increased by bacterial endotoxins & cytokines."
        }
      ]
    },
    {
      "id": 11,
      "type": "mcq",
      "question": "What reactive nitrogen species causes neurotoxicity when excessive NO reacts with superoxide anion (O2-)?",
      "options": [
        "Peroxynitrite, which nitrosylates proteins and initiates lipid peroxidation",
        "Carbamoyl glutamate, which activates CPS I",
        "Hippurate, which precipitates in cerebral capillaries",
        "Fumarate, which uncouples hemoglobin"
      ],
      "correct": "Peroxynitrite, which nitrosylates proteins and initiates lipid peroxidation",
      "difficulty": "hard",
      "explanation": "While low NO is beneficial, excess NO inhibits enzymes (like cyclooxygenase and G3PDH), causes hypotension, and reacts with superoxide anion to form neurotoxic peroxynitrite.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "BCH 303 Lecture 17: NH3 Metabolism & Urea Cycle",
          "page": "High-concentration NO toxicity",
          "excerpt": "Neurotoxicity is due to interaction with superoxide anion to produce peroxynitrite that can nitrosylate proteins and initiate lipid peroxidation."
        }
      ]
    },
    {
      "id": 12,
      "type": "mcq",
      "question": "Which enzyme defect causes classic phenylketonuria (PKU), a repeated FUTA BCH 303 past-question topic?",
      "options": [
        "Phenylalanine hydroxylase deficiency, preventing conversion of phenylalanine to tyrosine",
        "Homogentisate oxidase deficiency, turning urine dark on standing",
        "Arginase deficiency, elevating plasma arginine",
        "Cystathionine synthase deficiency, elevating homocysteine"
      ],
      "correct": "Phenylalanine hydroxylase deficiency, preventing conversion of phenylalanine to tyrosine",
      "difficulty": "medium",
      "explanation": "PKU arises from phenylalanine hydroxylase deficiency (or BH4 cofactor defect), blocking phenylalanine -> tyrosine and diverting phenylalanine into toxic phenylketones that impair brain development if untreated.",
      "sources": [
        {
          "type": "past_question",
          "title": "FUTA BCH 303 Past Question (2022/2023)",
          "page": "Q1(a)",
          "excerpt": "Write short notes on: (a) phenylketonuria."
        }
      ]
    },
    {
      "id": 13,
      "type": "mcq",
      "question": "Which enzyme defect produces alkaptonuria, characterized by urine turning black/dark on exposure to air and later ochronosis?",
      "options": [
        "Homogentisate 1,2-dioxygenase (homogentisate oxidase) deficiency",
        "Phenylalanine hydroxylase deficiency",
        "Tyrosinase deficiency causing albinism",
        "Fumarylacetoacetate hydrolase deficiency"
      ],
      "correct": "Homogentisate 1,2-dioxygenase (homogentisate oxidase) deficiency",
      "difficulty": "medium",
      "explanation": "In alkaptonuria, defective homogentisate oxidase causes homogentisic acid to accumulate in urine (oxidizing to dark pigment in air) and deposit in cartilage/connective tissue (ochronosis).",
      "sources": [
        {
          "type": "past_question",
          "title": "FUTA BCH 303 Past Question (2022/2023)",
          "page": "Q1(b)",
          "excerpt": "Write short notes on: (b) Alkaptonuria."
        }
      ]
    },
    {
      "id": 14,
      "type": "mcq",
      "question": "How is Type I tyrosinemia distinguished biochemically from alkaptonuria in the tyrosine catabolic pathway?",
      "options": [
        "Type I tyrosinemia is caused by fumarylacetoacetate hydrolase deficiency (severe liver/kidney disease), whereas alkaptonuria blocks homogentisate oxidase",
        "Type I tyrosinemia blocks CPS I, whereas alkaptonuria blocks OTC",
        "Type I tyrosinemia results from excess dietary leucine alone",
        "Both disorders are caused by defective serine dehydratase"
      ],
      "correct": "Type I tyrosinemia is caused by fumarylacetoacetate hydrolase deficiency (severe liver/kidney disease), whereas alkaptonuria blocks homogentisate oxidase",
      "difficulty": "hard",
      "explanation": "Tyrosinemia comprises inherited defects in tyrosine breakdown (Type I: fumarylacetoacetate hydrolase; Type II: tyrosine aminotransferase; Type III: 4-hydroxyphenylpyruvate dioxygenase), distinct from alkaptonuria's homogentisate oxidase block.",
      "sources": [
        {
          "type": "past_question",
          "title": "FUTA BCH 303 Past Question (2022/2023)",
          "page": "Q1(c)",
          "excerpt": "Write short notes on: (c) Tyrosinemia (Types I, II, III)."
        }
      ]
    },
    {
      "id": 15,
      "type": "mcq",
      "question": "Which classification correctly matches simple, conjugated, and derived proteins with textbook examples (asked in both 2019/2020 and 2022/2023 FUTA papers)?",
      "options": [
        "Simple: albumin/histones; Conjugated: hemoglobin/lipoproteins; Derived: gelatin/peptones",
        "Simple: hemoglobin/casein; Conjugated: albumin/keratin; Derived: free glycine/urea",
        "Simple: DNA/starch; Conjugated: ATP/NAD+; Derived: cholesterol/glycerol",
        "Simple: peptones/proteoses; Conjugated: histones/collagen; Derived: albumin/hemoglobin"
      ],
      "correct": "Simple: albumin/histones; Conjugated: hemoglobin/lipoproteins; Derived: gelatin/peptones",
      "difficulty": "easy",
      "explanation": "Simple proteins yield only amino acids on hydrolysis (e.g., albumin, histones, globulins). Conjugated proteins include a non-protein prosthetic group (e.g., hemoglobin, lipoproteins, glycoproteins). Derived proteins arise from partial hydrolysis or denaturation (e.g., gelatin, peptones, proteoses).",
      "sources": [
        {
          "type": "past_question",
          "title": "FUTA BCH 303 Past Question (2022/2023 & 2019/2020)",
          "page": "Q6(a) / Q3(b)",
          "excerpt": "Explain simple proteins, conjugated proteins, and derived proteins. Give two examples of each."
        }
      ]
    },
    {
      "id": 16,
      "type": "mcq",
      "question": "In gel filtration chromatography and Edman degradation (classic FUTA BCH 303 analytical questions), which statement is correct?",
      "options": [
        "Gel filtration elutes larger proteins first; Edman reagent (PITC) identifies the N-terminal residue sequentially",
        "Gel filtration elutes smallest proteins first; Edman reagent cleaves only C-terminal carboxyl groups",
        "Both techniques require destroying all peptide bonds with concentrated HCl before analysis",
        "Gel filtration separates proteins strictly by net charge while Edman reagent measures plasma urea"
      ],
      "correct": "Gel filtration elutes larger proteins first; Edman reagent (PITC) identifies the N-terminal residue sequentially",
      "difficulty": "hard",
      "explanation": "In gel filtration (size-exclusion) chromatography, large proteins bypass porous beads and elute first while small molecules enter pores and elute later. Edman degradation uses phenylisothiocyanate (PITC) to label and cleave off the N-terminal amino acid without hydrolyzing the rest of the chain.",
      "sources": [
        {
          "type": "past_question",
          "title": "FUTA BCH 303 Past Question (2019/2020 & 2015/2016)",
          "page": "2019/2020 Q4(b) & 2015/2016 Q4(a)",
          "excerpt": "Explain gel filtration chromatography (principle, materials, method, application). Describe N-terminus determination using Edman's reagent."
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
  'BCH 303',
  NULL,
  'BCH 303 Lecture Slides & Past Questions (Google Drive)',
  'https://drive.google.com/drive/folders/1KADbHhvlYcsvt9lmjbRcgsipSn2ze1oB',
  'drive_folder',
  'Original FUTA BCH 303 lecture slide decks (Protein Catabolism, Catabolism of Amino Acids, Ammonia Metabolism & Urea Cycle) and past examination papers.'
);
