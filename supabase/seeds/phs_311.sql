-- Seed PHS 311: Health Problems of Special Groups (Children, Handicapped and the Aged)
-- Target cohort: FUTA, Akure | Public Health Science | 300L
-- 3 stacked modules, 46 questions total (30 MCQ + 16 German fill-in-the-gap)

DELETE FROM public.course_sections WHERE course_code = 'PHS 311';

-- ============================================================================
-- MODULE 1: Special Groups, Child Health & Growth vs. Development (15 Qs: 10 MCQ + 5 German)
-- ============================================================================
INSERT INTO public.course_sections (course_code, section_title, questions)
VALUES (
  'PHS 311',
  'Module 1: Special Groups, Child Health & Growth vs. Development',
  $json$[
    {
      "id": 1,
      "type": "mcq",
      "question": "Which combination lists the three special (vulnerable) groups highlighted in PHS 311?",
      "options": [
        "Children, people with disability, and elderly people",
        "University students, civil servants, and athletes",
        "Factory workers, commercial drivers, and traders",
        "Adolescents, pregnant doctors, and hospital clerks"
      ],
      "correct": "Children, people with disability, and elderly people",
      "difficulty": "easy",
      "explanation": "PHS 311 defines special (vulnerable) groups as people who face barriers accessing healthcare and risk discrimination: children (growth and development needs), people with disability (the handicapped), and elderly people (the aged).",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 311 Reference Lecture Note: Health Problems of Special Groups",
          "page": "Module 1.1 (Page 2)",
          "excerpt": "Vulnerable / special groups: 1) Children = Growth & Development; 2) People with disability; 3) Elderly people.",
          "url": "https://drive.google.com/file/d/17AypNh41xVfd1A1Bfy_5VUB-q43rW5bE/view"
        }
      ]
    },
    {
      "id": 2,
      "type": "mcq",
      "question": "Which pairing correctly matches a PHS 311 need category with an accurate example from the lecture?",
      "options": [
        "Material need: respect and dignity",
        "Social need: family love, support, and education",
        "Health need: housing and pocket money",
        "Social need: physiotherapy and regular screening"
      ],
      "correct": "Social need: family love, support, and education",
      "difficulty": "easy",
      "explanation": "Social needs enable safe, dignified participation in society (education, family love and support, respect and dignity). Material needs are physical survival resources (clothing, housing, food, money). Health needs are preventive, medical, supportive, and rehabilitative services (immunization, physiotherapy, screening).",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 311 Reference Lecture Note: Health Problems of Special Groups",
          "page": "Module 1.2 (Page 2)",
          "excerpt": "Social needs enable people to live safely, comfortably and participate in society, e.g. education, family love and support, respect and dignity.",
          "url": "https://drive.google.com/file/d/17AypNh41xVfd1A1Bfy_5VUB-q43rW5bE/view"
        }
      ]
    },
    {
      "id": 3,
      "type": "german",
      "question": "According to the United Nations Convention on the Rights of the Child (UNCRC), a child is anyone younger than ______ years old.",
      "correct": "18",
      "acceptedAnswers": ["18 years", "18 yrs", "eighteen"],
      "hint": "Whole number",
      "difficulty": "easy",
      "explanation": "The UN Convention defines a child as any person under 18 years of age. Watch out for the exam distinction: the WHO defines adolescence as 10 to 19 years, which extends past 18.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 311 Reference Lecture Note: Health Problems of Special Groups",
          "page": "Module 2.1 (Page 3)",
          "excerpt": "Child: someone less than 18 years old according to the United Nations Convention (UN).",
          "url": "https://drive.google.com/file/d/17AypNh41xVfd1A1Bfy_5VUB-q43rW5bE/view"
        }
      ]
    },
    {
      "id": 4,
      "type": "mcq",
      "question": "A 9-year-old boy has no infection, normal weight, and good housing, but his parents keep him out of school completely. Under the PHS 311 lecturer's definition, how is his health classified?",
      "options": [
        "Healthy because he has no active disease or infirmity",
        "Not healthy because child health requires education and social well-being",
        "Partially healthy because housing alone satisfies social needs",
        "Healthy as long as his childhood immunizations are up to date"
      ],
      "correct": "Not healthy because child health requires education and social well-being",
      "difficulty": "easy",
      "explanation": "This is an explicit lecturer NB trap: child health is a complete state of physical, mental, and social well-being (including nutrition, safety, education, environment, and support). If a child is not receiving education, the child is not healthy.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 311 Reference Lecture Note: Health Problems of Special Groups",
          "page": "Module 2.1 (Page 3)",
          "excerpt": "NB: If a child is not receiving education, the child is not healthy.",
          "url": "https://drive.google.com/file/d/17AypNh41xVfd1A1Bfy_5VUB-q43rW5bE/view"
        }
      ]
    },
    {
      "id": 5,
      "type": "mcq",
      "question": "Which childhood stage spans strictly from the moment of birth up to 28 completed days of life?",
      "options": [
        "Infancy period",
        "Neonatal period",
        "Early childhood",
        "Middle childhood"
      ],
      "correct": "Neonatal period",
      "difficulty": "easy",
      "explanation": "The neonatal period covers birth to 28 days. Infancy spans 1 to 12 months, early childhood (under-5 / toddler) spans 1 to 5 years, middle childhood spans 6 to 9 years, and the UN child adolescent stage spans 10 to 17 years.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 311 Reference Lecture Note: Health Problems of Special Groups",
          "page": "Module 2.2 (Page 3)",
          "excerpt": "Neonatal period: newborn from the moment of delivery up to 28 days.",
          "url": "https://drive.google.com/file/d/17AypNh41xVfd1A1Bfy_5VUB-q43rW5bE/view"
        }
      ]
    },
    {
      "id": 6,
      "type": "german",
      "question": "A newborn who weighs more than 4 kg at birth is clinically described as having ______.",
      "correct": "Macrosomia",
      "acceptedAnswers": ["macrosomic", "fetal macrosomia"],
      "hint": "One medical term",
      "difficulty": "easy",
      "explanation": "Normal birth weight ranges from 2.5 to 4.0 kg (average 3.2 to 3.5 kg). Any newborn weighing strictly more than 4 kg at birth has macrosomia.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 311 Reference Lecture Note: Health Problems of Special Groups",
          "page": "Module 2.3 (Page 4)",
          "excerpt": "NB: Macrosomia is when a newborn weighs more than 4 kg at birth.",
          "url": "https://drive.google.com/file/d/17AypNh41xVfd1A1Bfy_5VUB-q43rW5bE/view"
        }
      ]
    },
    {
      "id": 7,
      "type": "mcq",
      "question": "Which pair correctly states the normal newborn birth weight range and the healthy average birth weight taught in lecture?",
      "options": [
        "Normal 1.5 to 2.5 kg; average 2.0 kg",
        "Normal 2.5 to 4.0 kg; average 3.2 to 3.5 kg",
        "Normal 3.5 to 5.0 kg; average 4.2 to 4.5 kg",
        "Normal 2.0 to 3.0 kg; average 2.6 to 2.8 kg"
      ],
      "correct": "Normal 2.5 to 4.0 kg; average 3.2 to 3.5 kg",
      "difficulty": "medium",
      "explanation": "A healthy term newborn weighs between 2.5 and 4.0 kg, with an average around 3.2 to 3.5 kg. Below 2.5 kg is low birth weight, and above 4.0 kg is macrosomia.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 311 Reference Lecture Note: Health Problems of Special Groups",
          "page": "Module 2.3 (Page 4)",
          "excerpt": "Normal baby birth weight: 2.5 to 4 kg. Average weight: 3.2 to 3.5 kg.",
          "url": "https://drive.google.com/file/d/17AypNh41xVfd1A1Bfy_5VUB-q43rW5bE/view"
        }
      ]
    },
    {
      "id": 8,
      "type": "german",
      "question": "In the lecture formula for estimating the weight (kg) of an infant under 1 year old (where n is age in months), Weight = ______.",
      "correct": "(n + 9) / 2",
      "acceptedAnswers": ["(n+9)/2", "n+9/2", "(n + 9)/2"],
      "hint": "Formula using n",
      "difficulty": "medium",
      "explanation": "For infants younger than 1 year (standard Weech formula, 3 to 12 months), expected weight in kg is (n + 9) / 2, where n is age in months. For example, a 7-month-old has an expected weight of (7 + 9) / 2 = 8 kg.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 311 Reference Lecture Note: Health Problems of Special Groups",
          "page": "Module 2.3 (Page 4)",
          "excerpt": "Weight of a baby < 1 yr = (n + 9) / 2, where n = age in months.",
          "url": "https://drive.google.com/file/d/17AypNh41xVfd1A1Bfy_5VUB-q43rW5bE/view"
        }
      ]
    },
    {
      "id": 9,
      "type": "mcq",
      "question": "Using the PHS 311 lecture formula for children over 1 year (Weight = 2n + 8, where n is age in years), what is the estimated weight of a 4-year-old child?",
      "options": [
        "12 kg",
        "14 kg",
        "16 kg",
        "18 kg"
      ],
      "correct": "16 kg",
      "difficulty": "medium",
      "explanation": "Substituting n = 4 into Weight = 2n + 8 gives 2(4) + 8 = 16 kg. Note that standard pediatric texts apply 2n + 8 from 1 to 6 years and (7n - 5) / 2 from 7 to 12 years.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 311 Reference Lecture Note: Health Problems of Special Groups",
          "page": "Module 2.3 (Page 4)",
          "excerpt": "Weight of a baby > 1 yr till 12 yrs = 2n + 8, where n = age in years.",
          "url": "https://drive.google.com/file/d/17AypNh41xVfd1A1Bfy_5VUB-q43rW5bE/view"
        }
      ]
    },
    {
      "id": 10,
      "type": "german",
      "question": "Using the lecture formula HC = (Length / 2) + 10, a newborn with a length of 50 cm has an expected head circumference of ______ cm.",
      "correct": "35",
      "acceptedAnswers": ["35 cm", "35cm"],
      "hint": "Number in cm",
      "difficulty": "medium",
      "explanation": "Expected head circumference is (Length / 2) + 10. With a length of 50 cm, (50 / 2) + 10 = 25 + 10 = 35 cm, which sits squarely within the normal newborn range of 34 to 35 cm.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 311 Reference Lecture Note: Health Problems of Special Groups",
          "page": "Module 2.3 (Page 4)",
          "excerpt": "Head circumference at birth = 34 to 35 cm. Formula: (Length of the baby / 2) + 10.",
          "url": "https://drive.google.com/file/d/17AypNh41xVfd1A1Bfy_5VUB-q43rW5bE/view"
        }
      ]
    },
    {
      "id": 11,
      "type": "mcq",
      "question": "What are the normal head circumference values at birth and at 1 year of age respectively?",
      "options": [
        "28 to 30 cm at birth; 36 to 38 cm at 1 year",
        "34 to 35 cm at birth; 45 to 46 cm at 1 year",
        "40 to 42 cm at birth; 52 to 54 cm at 1 year",
        "31 to 32 cm at birth; 40 to 41 cm at 1 year"
      ],
      "correct": "34 to 35 cm at birth; 45 to 46 cm at 1 year",
      "difficulty": "medium",
      "explanation": "Normal head circumference increases rapidly from 34 to 35 cm at birth to 45 to 46 cm at 1 year, reflecting accelerated brain growth during infancy.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 311 Reference Lecture Note: Health Problems of Special Groups",
          "page": "Module 2.3 (Page 4)",
          "excerpt": "Head circumference at birth = 34 to 35 cm; at 1 yr = 45 to 46 cm.",
          "url": "https://drive.google.com/file/d/17AypNh41xVfd1A1Bfy_5VUB-q43rW5bE/view"
        }
      ]
    },
    {
      "id": 12,
      "type": "mcq",
      "question": "According to the WHO developmental milestones taught in class, at what age do most infants sit without support and begin crawling?",
      "options": [
        "2 to 3 months",
        "6 to 7 months",
        "10 to 12 months",
        "14 to 16 months"
      ],
      "correct": "6 to 7 months",
      "difficulty": "medium",
      "explanation": "Head control and social smile emerge around 2 to 3 months. Sitting without support happens at 6 to 7 months, crawling begins around 7 months, and walking typically begins at 12 months (some by 14 months).",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 311 Reference Lecture Note: Health Problems of Special Groups",
          "page": "Module 3.1 (Page 4)",
          "excerpt": "At 6-7 months, the baby sits without support. At 7 months, the baby starts crawling.",
          "url": "https://drive.google.com/file/d/17AypNh41xVfd1A1Bfy_5VUB-q43rW5bE/view"
        }
      ]
    },
    {
      "id": 13,
      "type": "mcq",
      "question": "Which statement accurately distinguishes growth from development in pediatric assessment?",
      "options": [
        "Growth is assessed by milestones, whereas development is weighed in kilograms",
        "Growth is an increase in physical size measured in kg or cm, whereas development is acquisition of skills assessed by milestones",
        "Growth occurs only after puberty, whereas development ends at 12 months",
        "Growth measures learning and speech, whereas development measures organ weight"
      ],
      "correct": "Growth is an increase in physical size measured in kg or cm, whereas development is acquisition of skills assessed by milestones",
      "difficulty": "medium",
      "explanation": "Growth is quantitative physical enlargement (height, weight, organ size, head circumference in kg or cm). Development is qualitative skill acquisition (neck control, social smile, sitting, walking) evaluated through WHO developmental milestones.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 311 Reference Lecture Note: Health Problems of Special Groups",
          "page": "Module 3.2 (Page 5)",
          "excerpt": "Growth: increase in size measured in kg or cm. Development: acquisition of skills assessed through developmental milestones.",
          "url": "https://drive.google.com/file/d/17AypNh41xVfd1A1Bfy_5VUB-q43rW5bE/view"
        }
      ]
    },
    {
      "id": 14,
      "type": "german",
      "question": "The childhood vaccine abbreviated BCG, given to prevent childhood tuberculosis, stands for ______.",
      "correct": "Bacillus Calmette-Guerin",
      "acceptedAnswers": ["Bacillus Calmette Guerin", "BCG"],
      "hint": "Three-word full name",
      "difficulty": "hard",
      "explanation": "BCG (Bacillus Calmette-Guerin) is a live attenuated vaccine that protects infants against severe bacterial infection caused by Mycobacterium tuberculosis (especially TB meningitis and miliary TB).",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 311 Reference Lecture Note: Health Problems of Special Groups",
          "page": "Module 3.3 (Page 5)",
          "excerpt": "BCG -> Bacillus Calmette-Guerin, to prevent bacterial infection (tuberculosis).",
          "url": "https://drive.google.com/file/d/17AypNh41xVfd1A1Bfy_5VUB-q43rW5bE/view"
        }
      ]
    },
    {
      "id": 15,
      "type": "mcq",
      "question": "In the lecture margin diagram showing 'BBB', 'bilirubin jaundice', and 'basal ganglia', what mechanism explains why severe neonatal jaundice can cause cerebral palsy?",
      "options": [
        "Excess bilirubin blocks red blood cell production in the bone marrow",
        "Unconjugated bilirubin crosses the immature blood-brain barrier and damages the basal ganglia",
        "Conjugated bilirubin triggers severe kidney failure before reaching the liver",
        "Bilirubin crystals obstruct the airway and lower infant blood sugar"
      ],
      "correct": "Unconjugated bilirubin crosses the immature blood-brain barrier and damages the basal ganglia",
      "difficulty": "hard",
      "explanation": "This condition is kernicterus (acute bilirubin encephalopathy). In severe newborn jaundice, unconjugated bilirubin crosses the immature blood-brain barrier (BBB) and deposits in the basal ganglia, producing permanent brain damage such as cerebral palsy.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 311 Reference Lecture Note: Health Problems of Special Groups",
          "page": "Module 3.1 Margin Sketch (Page 5)",
          "excerpt": "Margin sketch: bbb basal ganglia, blood brain barrier, bilirubin jaundice, cerebral palsy -> brain is damaged.",
          "url": "https://drive.google.com/file/d/17AypNh41xVfd1A1Bfy_5VUB-q43rW5bE/view"
        }
      ]
    }
  ]$json$::jsonb
);

-- ============================================================================
-- MODULE 2: Childhood Malnutrition, Infectious Diseases & Public Health Control (16 Qs: 10 MCQ + 6 German)
-- ============================================================================
INSERT INTO public.course_sections (course_code, section_title, questions)
VALUES (
  'PHS 311',
  'Module 2: Childhood Malnutrition, Infectious Diseases & Public Health Control',
  $json$[
    {
      "id": 1,
      "type": "mcq",
      "question": "According to PHS 311, what are the three broad categories of malnutrition?",
      "options": [
        "Kwashiorkor, pneumonia, and meningitis",
        "Overnutrition (obesity), undernutrition, and micronutrient deficiency",
        "Underweight, anaemia, and dehydration",
        "Growth monitoring, exclusive breastfeeding, and sanitation"
      ],
      "correct": "Overnutrition (obesity), undernutrition, and micronutrient deficiency",
      "difficulty": "easy",
      "explanation": "Malnutrition means any abnormality of nutrition, covering excess (overnutrition/obesity), insufficient intake (undernutrition), and missing vitamins or minerals (micronutrient deficiency).",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 311 Reference Lecture Note: Health Problems of Special Groups",
          "page": "Module 4.1 (Page 6)",
          "excerpt": "Malnutrition: abnormality of nutrition -> Overnutrition (obesity), Undernutrition, Micronutrient deficiency.",
          "url": "https://drive.google.com/file/d/17AypNh41xVfd1A1Bfy_5VUB-q43rW5bE/view"
        }
      ]
    },
    {
      "id": 2,
      "type": "german",
      "question": "A deficiency of Vitamin D in growing children impairs bone mineralization and causes ______.",
      "correct": "Rickets",
      "acceptedAnswers": ["ricket"],
      "hint": "Bone disorder",
      "difficulty": "easy",
      "explanation": "Vitamin D deficiency lowers calcium and phosphate mineralization in growing bones, leading to soft, bowed bones known as rickets (explicit margin hint on Page 6).",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 311 Reference Lecture Note: Health Problems of Special Groups",
          "page": "Module 4 Margin Hint (Page 6)",
          "excerpt": "Vitamin D -> rickets.",
          "url": "https://drive.google.com/file/d/17AypNh41xVfd1A1Bfy_5VUB-q43rW5bE/view"
        }
      ]
    },
    {
      "id": 3,
      "type": "mcq",
      "question": "Why did the lecturer warn students to avoid buying open, uncovered cooking salt?",
      "options": [
        "Open salt absorbs excess iron that causes liver failure in infants",
        "Iodine in iodized salt gradually escapes when exposed to open air, increasing iodine deficiency risk",
        "Open salt loses its sodium chloride ions completely within one hour",
        "Exposure to air converts cooking salt directly into cholesterol crystals"
      ],
      "correct": "Iodine in iodized salt gradually escapes when exposed to open air, increasing iodine deficiency risk",
      "difficulty": "easy",
      "explanation": "Heat, humidity, air, and light degrade iodine in uncovered iodized salt. Keeping salt tightly sealed protects children and families from iodine deficiency disorders such as goitre and cretinism.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 311 Reference Lecture Note: Health Problems of Special Groups",
          "page": "Module 4 Margin Hint (Page 6)",
          "excerpt": "Avoid getting open salt because of iodine -> check it out.",
          "url": "https://drive.google.com/file/d/17AypNh41xVfd1A1Bfy_5VUB-q43rW5bE/view"
        }
      ]
    },
    {
      "id": 4,
      "type": "german",
      "question": "A child presenting with a swollen face (edema) and brownish sparse hair due to severe protein deficiency most likely has ______.",
      "correct": "Kwashiorkor",
      "acceptedAnswers": ["kwashiokor"],
      "hint": "Protein-deficiency state",
      "difficulty": "easy",
      "explanation": "Kwashiorkor is driven predominantly by severe protein deficiency and classically causes edema (swollen face/moon face) and brownish, discolored, sparse hair.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 311 Reference Lecture Note: Health Problems of Special Groups",
          "page": "Module 4.2 (Page 6)",
          "excerpt": "Kwashiorkor: protein energy deficiency. Symptoms: swollen face, hair appears brownish.",
          "url": "https://drive.google.com/file/d/17AypNh41xVfd1A1Bfy_5VUB-q43rW5bE/view"
        }
      ]
    },
    {
      "id": 5,
      "type": "mcq",
      "question": "How does marasmus differ clinically from kwashiorkor in childhood undernutrition?",
      "options": [
        "Marasmus involves deficiency of carbohydrate, protein, and overall energy with severe wasting",
        "Marasmus presents only with brownish hair and preserved muscle mass",
        "Marasmus is strictly caused by excessive dietary fat intake",
        "Marasmus occurs solely from Vitamin D deficiency without energy loss"
      ],
      "correct": "Marasmus involves deficiency of carbohydrate, protein, and overall energy with severe wasting",
      "difficulty": "easy",
      "explanation": "Marasmus reflects total caloric deprivation (carbohydrate, protein, and overall energy), leaving the child severely wasted. Kwashiorkor is predominantly severe protein deficiency with edema (swollen face) and brownish hair.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 311 Reference Lecture Note: Health Problems of Special Groups",
          "page": "Module 4.2 (Page 6)",
          "excerpt": "Marasmus: deficiency of carbohydrate, protein and more. The child appears wasted.",
          "url": "https://drive.google.com/file/d/17AypNh41xVfd1A1Bfy_5VUB-q43rW5bE/view"
        }
      ]
    },
    {
      "id": 6,
      "type": "mcq",
      "question": "Which description matches familial hypercholesterolemia noted at the start of the Page 7 lecture?",
      "options": [
        "A bacterial throat infection passed through uncovered drinking water",
        "An inherited condition in which abnormally high cholesterol runs in families",
        "A temporary drop in blood glucose after skipping breakfast",
        "An immune reaction triggered exclusively by mosquito bites"
      ],
      "correct": "An inherited condition in which abnormally high cholesterol runs in families",
      "difficulty": "easy",
      "explanation": "Familial hypercholesterolemia is a genetic disorder running in families/genes that causes persistently elevated blood cholesterol from an early age.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 311 Reference Lecture Note: Health Problems of Special Groups",
          "page": "Module 5 Margin Hint (Page 7)",
          "excerpt": "Familial hypercholesterolemia -> family where cholesterol runs in genes.",
          "url": "https://drive.google.com/file/d/17AypNh41xVfd1A1Bfy_5VUB-q43rW5bE/view"
        }
      ]
    },
    {
      "id": 7,
      "type": "german",
      "question": "In children, diarrhoea is defined as passing ______ or more watery stools per day.",
      "correct": "3",
      "acceptedAnswers": ["three"],
      "hint": "Whole number",
      "difficulty": "medium",
      "explanation": "Diarrhoea is 3 or more watery stools per day. The primary immediate cause of death in children is dehydration, which is treated early in mild cases using ORS and SSS.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 311 Reference Lecture Note: Health Problems of Special Groups",
          "page": "Module 5.1 (Page 7)",
          "excerpt": "Diarrhoea -> 3 or more watery stool, die from dehydration. Mild: ORS, SSS.",
          "url": "https://drive.google.com/file/d/17AypNh41xVfd1A1Bfy_5VUB-q43rW5bE/view"
        }
      ]
    },
    {
      "id": 8,
      "type": "mcq",
      "question": "What is the main fatal complication of acute childhood diarrhoea, and what two mild-case solutions are recommended?",
      "options": [
        "Hyperglycemia; treated with insulin and salt tablets",
        "Dehydration; treated with ORS (Oral Rehydration Salt) and SSS (Salt Sugar Solution)",
        "Jaundice; treated with Vitamin D capsules and open salt",
        "Hypertension; treated with diuretics and aspirin"
      ],
      "correct": "Dehydration; treated with ORS (Oral Rehydration Salt) and SSS (Salt Sugar Solution)",
      "difficulty": "medium",
      "explanation": "Children with diarrhoea die mainly from fluid and electrolyte loss (dehydration). Mild dehydration is prevented and reversed with ORS or home-made Salt Sugar Solution (SSS).",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 311 Reference Lecture Note: Health Problems of Special Groups",
          "page": "Module 5.1 (Page 7)",
          "excerpt": "Die from dehydration. Mild (ORS), SSS (salt, sugar solution).",
          "url": "https://drive.google.com/file/d/17AypNh41xVfd1A1Bfy_5VUB-q43rW5bE/view"
        }
      ]
    },
    {
      "id": 9,
      "type": "german",
      "question": "Severe and cerebral malaria in Nigerian children is caused by the parasite ______.",
      "correct": "Plasmodium falciparum",
      "acceptedAnswers": ["P. falciparum", "P falciparum"],
      "hint": "Species scientific name",
      "difficulty": "medium",
      "explanation": "Plasmodium falciparum causes severe malaria and cerebral malaria, the most dangerous neurological form of malaria in children.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 311 Reference Lecture Note: Health Problems of Special Groups",
          "page": "Module 5.1 (Page 7)",
          "excerpt": "Malaria = Plasmodium falciparum. Cerebral malaria: severer form of malaria.",
          "url": "https://drive.google.com/file/d/17AypNh41xVfd1A1Bfy_5VUB-q43rW5bE/view"
        }
      ]
    },
    {
      "id": 10,
      "type": "mcq",
      "question": "Which option accurately pairs meningitis with two common bacterial causes and notes a severe post-infectious CNS complication flagged in the margin?",
      "options": [
        "Inflammation of the lungs; caused by HIV and Plasmodium; complication is rickets",
        "Inflammation of the brain coverings (meninges); Streptococcus and E. coli; complication includes cerebral epilepsy",
        "Inflammation of the kidneys; caused by Salmonella and polio virus; complication is macrosomia",
        "Inflammation of the heart muscle; caused by yeast and tetanus; complication is kwashiorkor"
      ],
      "correct": "Inflammation of the brain coverings (meninges); Streptococcus and E. coli; complication includes cerebral epilepsy",
      "difficulty": "medium",
      "explanation": "Meningitis is inflammation of the coverings of the brain (meninges), commonly caused by bacteria such as Streptococcus and E. coli. Severe CNS infections (cerebral malaria or meningitis) can leave survivors with cerebral epilepsy, and immunocompromised children face heightened risk.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 311 Reference Lecture Note: Health Problems of Special Groups",
          "page": "Module 5.1 & Margin Hints (Page 7)",
          "excerpt": "Meningitis: inflammation of the covering of the head. Common bacteria e.g. Streptococcus, E. coli. Boxed: Cerebral epilepsy, Immunocompromised.",
          "url": "https://drive.google.com/file/d/17AypNh41xVfd1A1Bfy_5VUB-q43rW5bE/view"
        }
      ]
    },
    {
      "id": 11,
      "type": "mcq",
      "question": "Which of the following is NOT one of the six childhood immunization barriers explicitly listed in PHS 311?",
      "options": [
        "Vaccine hesitancy and poor awareness",
        "Poverty (including transportation costs) and lack of access",
        "Conflict, displacement, and poor health information",
        "Excessive availability of free pediatric ambulances in every ward"
      ],
      "correct": "Excessive availability of free pediatric ambulances in every ward",
      "difficulty": "medium",
      "explanation": "The six listed barriers are: (1) lack of access to health care, (2) poverty/transportation, (3) poor awareness, (4) vaccine hesitancy, (5) conflict and displacement, and (6) poor health information.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 311 Reference Lecture Note: Health Problems of Special Groups",
          "page": "Module 5.2 (Page 7)",
          "excerpt": "Immunization barriers: lack of access, poverty (transportation), poor awareness, vaccine hesitancy, conflict and displacement, poor health information.",
          "url": "https://drive.google.com/file/d/17AypNh41xVfd1A1Bfy_5VUB-q43rW5bE/view"
        }
      ]
    },
    {
      "id": 12,
      "type": "mcq",
      "question": "Which triad of signs was explicitly listed under Autism Spectrum Disorder (ASD) in the childhood mental health lecture?",
      "options": [
        "High fever, watery stool, and neck stiffness",
        "Lacks eye contact, repetitive behaviour, and withdrawn communication",
        "Brownish hair, swollen face, and bowed legs",
        "Weight gain, joint pain, and persistent cough"
      ],
      "correct": "Lacks eye contact, repetitive behaviour, and withdrawn communication",
      "difficulty": "medium",
      "explanation": "Under mental health and behavioural problems (anxiety, depression, ADHD, ASD, behavioural disorder), Autism Spectrum Disorder is characterized in the notes by lacking eye contact, repetitive behaviour, and withdrawn communication.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 311 Reference Lecture Note: Health Problems of Special Groups",
          "page": "Module 6.1 (Page 8)",
          "excerpt": "Autism / Autistic spectrum disorder: lacks eye contact, repetitive behaviour, withdrawn communication.",
          "url": "https://drive.google.com/file/d/17AypNh41xVfd1A1Bfy_5VUB-q43rW5bE/view"
        }
      ]
    },
    {
      "id": 13,
      "type": "mcq",
      "question": "Which list contains ALL four childhood injuries and accidents specified in the PHS 311 notes?",
      "options": [
        "Road traffic accidents, drowning, falls, and poisoning",
        "Sunburn, frostbite, lightning strikes, and snake bites",
        "Sports fractures, dental caries, earwax buildup, and myopia",
        "Altitude sickness, decompression injury, hypothermia, and radiation"
      ],
      "correct": "Road traffic accidents, drowning, falls, and poisoning",
      "difficulty": "medium",
      "explanation": "The lecture specifically highlights four major unintentional childhood injuries: road traffic accidents (RTAs), drowning, falling of a child (falls), and poisoning.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 311 Reference Lecture Note: Health Problems of Special Groups",
          "page": "Module 6.2 (Page 8)",
          "excerpt": "Childhood injuries and accidents: 1) Road traffic accident, 2) drowning, 3) falling of child, 4) poisoning.",
          "url": "https://drive.google.com/file/d/17AypNh41xVfd1A1Bfy_5VUB-q43rW5bE/view"
        }
      ]
    },
    {
      "id": 14,
      "type": "german",
      "question": "During exclusive breastfeeding for the first 6 months, the protective antibody-rich first milk produced right after delivery is called ______.",
      "correct": "Colostrum",
      "acceptedAnswers": ["first milk"],
      "hint": "Starts with C",
      "difficulty": "hard",
      "explanation": "Colostrum (first milk) is rich in protective antibodies and nutrients that shield newborns from early infections. WHO recommends exclusive breastfeeding for 6 months and continued breastfeeding alongside complementary feeding for at least 2 years.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 311 Reference Lecture Note: Health Problems of Special Groups",
          "page": "Module 6.3 (Page 8)",
          "excerpt": "Exclusive breastfeeding for 6 months; first milk contains protective factors. WHO: breastfeeding for at least 2 years.",
          "url": "https://drive.google.com/file/d/17AypNh41xVfd1A1Bfy_5VUB-q43rW5bE/view"
        }
      ]
    },
    {
      "id": 15,
      "type": "mcq",
      "question": "To answer the lecturer's Hint Question #1 on major childhood illnesses in Nigeria (pneumonia, diarrhoea, malaria, malnutrition, TB/polio/meningitis), which public health package matches WHO guidance from the notes?",
      "options": [
        "Stop breastfeeding at 2 months and delay immunization until secondary school",
        "Exclusive breastfeeding for 6 months (continue >= 2 yrs), complementary feeding, routine immunization, ITNs, safe water, and improved sanitation",
        "Rely solely on hospital ICU care while withholding household hygiene education",
        "Replace routine BCG and polio vaccines with unsealed cooking salt"
      ],
      "correct": "Exclusive breastfeeding for 6 months (continue >= 2 yrs), complementary feeding, routine immunization, ITNs, safe water, and improved sanitation",
      "difficulty": "hard",
      "explanation": "Combining all 6 preventive interventions from Pages 8 and 9 directly addresses the leading causes of under-5 morbidity in Nigeria, including pneumonia (respiratory killer), diarrhoea, malaria (ITNs), and malnutrition.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 311 Reference Lecture Note: Health Problems of Special Groups",
          "page": "Module 6.3 & Exam Hint #1 (Pages 8-9)",
          "excerpt": "Identify 5 major causes of childhood illnesses in Nigeria and suggest public health interventions.",
          "url": "https://drive.google.com/file/d/17AypNh41xVfd1A1Bfy_5VUB-q43rW5bE/view"
        }
      ]
    },
    {
      "id": 16,
      "type": "german",
      "question": "The acute stress-triggered cardiac condition ('broken heart syndrome') flagged as 'stress induced heart attack -> check it out' is clinically known as ______.",
      "correct": "Takotsubo cardiomyopathy",
      "acceptedAnswers": ["takotsubo", "stress cardiomyopathy", "broken heart syndrome"],
      "hint": "Japanese name + cardiomyopathy",
      "difficulty": "hard",
      "explanation": "Takotsubo cardiomyopathy (stress-induced cardiomyopathy or broken heart syndrome) happens when intense emotional or physical stress surges catecholamines and temporarily weakens the left ventricle, closely mimicking a heart attack.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 311 Reference Lecture Note: Health Problems of Special Groups",
          "page": "Module 5 Margin Hint (Page 7)",
          "excerpt": "Boxed hint: Stress induced heart attack -> check it out.",
          "url": "https://drive.google.com/file/d/17AypNh41xVfd1A1Bfy_5VUB-q43rW5bE/view"
        }
      ]
    }
  ]$json$::jsonb
);

-- ============================================================================
-- MODULE 3: Adolescent Health, Reproductive Risks & Modern Coping (15 Qs: 10 MCQ + 5 German)
-- ============================================================================
INSERT INTO public.course_sections (course_code, section_title, questions)
VALUES (
  'PHS 311',
  'Module 3: Adolescent Health, Reproductive Risks & Modern Coping',
  $json$[
    {
      "id": 1,
      "type": "mcq",
      "question": "Which age range defines adolescence according to the World Health Organization (WHO)?",
      "options": [
        "10 to 17 years",
        "10 to 19 years",
        "12 to 24 years",
        "8 to 15 years"
      ],
      "correct": "10 to 19 years",
      "difficulty": "easy",
      "explanation": "The WHO defines adolescence as 10 to 19 years. Contrast this carefully with the UN Convention definition of a child (< 18 years, which places the adolescent childhood sub-stage at 10 to 17 years).",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 311 Reference Lecture Note: Health Problems of Special Groups",
          "page": "Module 7.1 (Page 9)",
          "excerpt": "According to WHO, adolescence is the period between 10 and 19 years.",
          "url": "https://drive.google.com/file/d/17AypNh41xVfd1A1Bfy_5VUB-q43rW5bE/view"
        }
      ]
    },
    {
      "id": 2,
      "type": "mcq",
      "question": "During which stage of adolescence does peer influence strongly peak according to the lecture notes?",
      "options": [
        "Neonatal period (0 to 28 days)",
        "Early adolescence (10 to 13 years)",
        "Middle adolescence (14 to 16 years)",
        "Middle childhood (6 to 9 years)"
      ],
      "correct": "Middle adolescence (14 to 16 years)",
      "difficulty": "easy",
      "explanation": "Early adolescence (10 to 13 years) marks puberty onset and physical changes (menarche, thelarche). Middle adolescence (14 to 16 years) is specifically highlighted as the stage where peer influence strongly happens. Late adolescence covers 17 to 19 years.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 311 Reference Lecture Note: Health Problems of Special Groups",
          "page": "Module 7.1 (Page 9)",
          "excerpt": "Middle adolescence: 14-16 yrs; peer influence happens during this stage.",
          "url": "https://drive.google.com/file/d/17AypNh41xVfd1A1Bfy_5VUB-q43rW5bE/view"
        }
      ]
    },
    {
      "id": 3,
      "type": "german",
      "question": "A girl experiencing her very first menstruation (typically between 9 and 15 years) is reaching ______.",
      "correct": "Menarche",
      "acceptedAnswers": ["menarchy"],
      "hint": "Starts with M",
      "difficulty": "easy",
      "explanation": "Menarche is the first menstrual period, typically occurring between ages 9 and 15 years. Early menarche is a lecturer-emphasized risk factor for oestrogen-driven breast cancer.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 311 Reference Lecture Note: Health Problems of Special Groups",
          "page": "Module 7.1 (Page 9)",
          "excerpt": "Menarche: between 9-15 years; ladies seeing menstruation for the first time.",
          "url": "https://drive.google.com/file/d/17AypNh41xVfd1A1Bfy_5VUB-q43rW5bE/view"
        }
      ]
    },
    {
      "id": 4,
      "type": "german",
      "question": "The first sign of breast development in girls entering early adolescence is known as ______.",
      "correct": "Thelarche",
      "acceptedAnswers": ["thelarche stage"],
      "hint": "Starts with T",
      "difficulty": "easy",
      "explanation": "Thelarche refers specifically to the onset of breast development during early puberty (10 to 13 years), distinct from menarche (first menstruation).",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 311 Reference Lecture Note: Health Problems of Special Groups",
          "page": "Module 7.1 (Page 9)",
          "excerpt": "Thelarche: first breast development.",
          "url": "https://drive.google.com/file/d/17AypNh41xVfd1A1Bfy_5VUB-q43rW5bE/view"
        }
      ]
    },
    {
      "id": 5,
      "type": "mcq",
      "question": "Which option accurately pairs the ovarian reserve facts and menopause age taught in PHS 311?",
      "options": [
        "65,000 ova remain at age 25; loss occurs via apoptosis; menopause at 50 to 55 years",
        "10 million ova remain at age 25; loss occurs via mitosis; menopause at 30 to 35 years",
        "5,000 ova remain at age 25; ovulation happens yearly; menopause at 65 to 70 years",
        "Zero ova remain at age 25; follicles regenerate after menopause at 40 to 45 years"
      ],
      "correct": "65,000 ova remain at age 25; loss occurs via apoptosis; menopause at 50 to 55 years",
      "difficulty": "easy",
      "explanation": "The lecture notes record approximately 65,000 ova at age 25, ongoing programmed cell death (apoptosis / follicular atresia), monthly ovulation, and cessation of ovarian follicles (menopause) around 50 to 55 years.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 311 Reference Lecture Note: Health Problems of Special Groups",
          "page": "Module 7.2 (Page 10)",
          "excerpt": "25 yrs = 65,000 ovum; apoptosis = programmed cell death; 50-55 yrs = menopause.",
          "url": "https://drive.google.com/file/d/17AypNh41xVfd1A1Bfy_5VUB-q43rW5bE/view"
        }
      ]
    },
    {
      "id": 6,
      "type": "mcq",
      "question": "Why does early menarche increase a woman's risk of breast cancer according to the lecturer's clinical trap?",
      "options": [
        "It increases lifelong Vitamin D depletion in breast tissue",
        "It extends cumulative lifetime exposure to oestrogen, which drives hormone-sensitive breast cancer",
        "It prevents pelvic hip bone widening during puberty",
        "It accelerates apoptosis of all bone marrow stem cells"
      ],
      "correct": "It extends cumulative lifetime exposure to oestrogen, which drives hormone-sensitive breast cancer",
      "difficulty": "medium",
      "explanation": "The lecturer explicitly flagged: 'Breast cancer goes with early menarche. Oestrogen drives early cancer.' Earlier onset of cycling increases total years of endogenous oestrogen exposure.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 311 Reference Lecture Note: Health Problems of Special Groups",
          "page": "Module 7.1 Clinical Trap (Page 9)",
          "excerpt": "Breast cancer goes with early menarche. Oestrogen drives early cancer.",
          "url": "https://drive.google.com/file/d/17AypNh41xVfd1A1Bfy_5VUB-q43rW5bE/view"
        }
      ]
    },
    {
      "id": 7,
      "type": "german",
      "question": "The clinical term for a person's first time of sexual contact (sexual debut) is ______.",
      "correct": "Coitarche",
      "acceptedAnswers": ["coitage", "sexual debut"],
      "hint": "Starts with C",
      "difficulty": "medium",
      "explanation": "Coitarche (written as 'Coitage' in the student notebook) denotes first sexual intercourse. Early coitarche raises vulnerability to unwanted pregnancy, STIs, and HIV.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 311 Reference Lecture Note: Health Problems of Special Groups",
          "page": "Module 7.2 Margin Gem (Page 10)",
          "excerpt": "Coitarche: first time of sexual contact.",
          "url": "https://drive.google.com/file/d/17AypNh41xVfd1A1Bfy_5VUB-q43rW5bE/view"
        }
      ]
    },
    {
      "id": 8,
      "type": "mcq",
      "question": "What public health lesson sits behind the lecturer's remark: 'Anybody that gives you gonorrhoea would equally give you HIV'?",
      "options": [
        "Gonorrhoea bacteria directly mutate into the HIV virus inside the blood",
        "Both share unprotected sexual transmission routes, and STIs increase risk of HIV co-infection",
        "HIV can only ever be transmitted by someone currently taking TLD",
        "Gonorrhoea guarantees lifelong immunity against every other STI"
      ],
      "correct": "Both share unprotected sexual transmission routes, and STIs increase risk of HIV co-infection",
      "difficulty": "medium",
      "explanation": "Gonorrhoea and HIV are separate pathogens, but they share the exact same unprotected sexual transmission route. Having an active STI also disrupts mucosal barriers, markedly raising HIV transmission risk.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 311 Reference Lecture Note: Health Problems of Special Groups",
          "page": "Module 7.2 Margin Gem (Page 10)",
          "excerpt": "Anybody that gives you gonorrhoea would equally give you HIV.",
          "url": "https://drive.google.com/file/d/17AypNh41xVfd1A1Bfy_5VUB-q43rW5bE/view"
        }
      ]
    },
    {
      "id": 9,
      "type": "german",
      "question": "The three-letter abbreviation for Nigeria's first-line fixed-dose HIV antiretroviral regimen (Tenofovir + Lamivudine + Dolutegravir) is ______.",
      "correct": "TLD",
      "acceptedAnswers": ["Tenofovir Lamivudine Dolutegravir", "Tenofovir + Lamivudine + Dolutegravir"],
      "hint": "Three capital letters",
      "difficulty": "medium",
      "explanation": "TLD (Tenofovir + Lamivudine + Dolutegravir) is boxed in the Page 10 lecture notes as the key drug regimen for HIV treatment.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 311 Reference Lecture Note: Health Problems of Special Groups",
          "page": "Module 7.3 (Page 10)",
          "excerpt": "Boxed hint: TLD -> drug for HIV.",
          "url": "https://drive.google.com/file/d/17AypNh41xVfd1A1Bfy_5VUB-q43rW5bE/view"
        }
      ]
    },
    {
      "id": 10,
      "type": "mcq",
      "question": "How is spontaneous abortion distinguished from induced abortion in the PHS 311 notes?",
      "options": [
        "Spontaneous abortion is intentional self-termination; induced abortion is natural miscarriage",
        "Spontaneous abortion occurs through natural miscarriage; induced abortion is deliberately performed",
        "Spontaneous abortion requires D&C before conception; induced abortion occurs only after menopause",
        "Spontaneous abortion is caused solely by poor menstrual hygiene; induced abortion is strictly genetic"
      ],
      "correct": "Spontaneous abortion occurs through natural miscarriage; induced abortion is deliberately performed",
      "difficulty": "medium",
      "explanation": "Spontaneous abortion is an unintended natural miscarriage. Induced abortion is intentional termination of pregnancy, and when performed unsafely by untrained providers it becomes a leading adolescent health hazard.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 311 Reference Lecture Note: Health Problems of Special Groups",
          "page": "Module 7.4 (Page 10)",
          "excerpt": "Induced abortion: done by oneself. Spontaneous abortion: through miscarriage.",
          "url": "https://drive.google.com/file/d/17AypNh41xVfd1A1Bfy_5VUB-q43rW5bE/view"
        }
      ]
    },
    {
      "id": 11,
      "type": "german",
      "question": "The surgical stitch placed around the cervix to manage cervical incompetence after an unsafe D&C is called cervical ______.",
      "correct": "Cerclage",
      "acceptedAnswers": ["cervical cerclage"],
      "hint": "Starts with C",
      "difficulty": "medium",
      "explanation": "Cervical incompetence (weakening or damage of the cervix caused by an untrained provider or unsafe D&C) is treated with a cervical cerclage stitch to hold the cervix closed and protect future pregnancies.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 311 Reference Lecture Note: Health Problems of Special Groups",
          "page": "Module 7.4 (Page 10)",
          "excerpt": "Cervical incompetence: damage of cervix by quack or D&C. Cervical cerclage is done for cervical incompetence.",
          "url": "https://drive.google.com/file/d/17AypNh41xVfd1A1Bfy_5VUB-q43rW5bE/view"
        }
      ]
    },
    {
      "id": 12,
      "type": "mcq",
      "question": "Which obstetric consequence follows cervical damage caused by a quack or poorly performed D&C (Dilatation and Curettage), alongside the pelvic adaptation preparing girls for childbirth?",
      "options": [
        "Cervical incompetence (risking premature pregnancy loss); widening of the hip bones prepares the pelvis for childbirth",
        "Permanent ovarian enlargement; narrowing of the hip bones protects against STIs",
        "Early menopause at age 25; apoptosis halts hip bone growth",
        "Immediate immunity to HIV; widening of the trachea supports ovulation"
      ],
      "correct": "Cervical incompetence (risking premature pregnancy loss); widening of the hip bones prepares the pelvis for childbirth",
      "difficulty": "hard",
      "explanation": "Unsafe D&C can tear or weaken the cervix, producing cervical incompetence that later requires cervical cerclage. Separately, widening of the hip bones (pelvis) during puberty prepares the female body for childbirth.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 311 Reference Lecture Note: Health Problems of Special Groups",
          "page": "Module 7.2 & 7.4 (Page 10)",
          "excerpt": "Widening of the hip bones preparing for childbirth. D&C -> opening; cervical incompetence -> damage of cervix by quack or D&C.",
          "url": "https://drive.google.com/file/d/17AypNh41xVfd1A1Bfy_5VUB-q43rW5bE/view"
        }
      ]
    },
    {
      "id": 13,
      "type": "mcq",
      "question": "Using the accurate clinical unit (g/dL rather than the notebook slip mg/dl), which haemoglobin thresholds define possible anaemia in the lecture, and which group faces the greatest danger?",
      "options": [
        "Men < 13 g/dL, women < 11 g/dL (WHO non-pregnant < 12 g/dL); anaemia is most dangerous in pregnant women",
        "Men < 8 g/dL, women < 6 g/dL; anaemia is most dangerous in elderly runners",
        "Men < 18 mg/dL, women < 16 mg/dL; anaemia is dangerous only before puberty",
        "Men < 11 g/dL, women < 15 g/dL; anaemia carries zero risk during pregnancy"
      ],
      "correct": "Men < 13 g/dL, women < 11 g/dL (WHO non-pregnant < 12 g/dL); anaemia is most dangerous in pregnant women",
      "difficulty": "hard",
      "explanation": "Watch the unit trap: the student notebook wrote 'mg/dl', but haemoglobin is always measured in g/dL! Men < 13 g/dL and women < 11 g/dL (standard WHO cutoffs: < 12 g/dL non-pregnant, < 11 g/dL pregnant). Anaemia is especially dangerous in pregnancy due to maternal bleeding and fetal risks.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 311 Reference Lecture Note: Health Problems of Special Groups",
          "page": "Module 8.2 (Page 11)",
          "excerpt": "Men < 13 g/dL; women < 11 g/dL (notebook slip: mg/dl). Anaemia is more dangerous in pregnant women.",
          "url": "https://drive.google.com/file/d/17AypNh41xVfd1A1Bfy_5VUB-q43rW5bE/view"
        }
      ]
    },
    {
      "id": 14,
      "type": "mcq",
      "question": "Which option combines social challenges and non-reproductive health issues explicitly tied to Nigerian adolescents in Exam Hint #2?",
      "options": [
        "Unemployment and school dropout alongside depression, low self-esteem, suicidal thoughts, anxiety, substance use, and anaemia",
        "Retirement pension loss and arthritis alongside neonatal jaundice and macrosomia",
        "Vitamin D excess and high birth weight alongside delayed sitting and crawling",
        "Early retirement and presbyopia alongside exclusive breastfeeding deficits"
      ],
      "correct": "Unemployment and school dropout alongside depression, low self-esteem, suicidal thoughts, anxiety, substance use, and anaemia",
      "difficulty": "hard",
      "explanation": "Exam Hint #2 asks for the five most important health challenges facing adolescents in Nigeria. A strong answer covers reproductive risks (unwanted pregnancy, unsafe abortion, STIs/HIV, sexual violence, menstrual hygiene), mental health/substance use, nutritional problems/anaemia, and social drivers like unemployment and school dropout.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 311 Reference Lecture Note: Health Problems of Special Groups",
          "page": "Module 8.1, 8.3 & Exam Hint #2 (Pages 10-11)",
          "excerpt": "Social changes: unemployment, school dropout. Issues: depression, low self-esteem, suicidal thoughts, anxiety, substance use, anaemia.",
          "url": "https://drive.google.com/file/d/17AypNh41xVfd1A1Bfy_5VUB-q43rW5bE/view"
        }
      ]
    },
    {
      "id": 15,
      "type": "mcq",
      "question": "Which set accurately lists the four strategies taught in PHS 311 for helping adolescents cope with modern life?",
      "options": [
        "Withholding reproductive facts, discouraging counselling, avoiding career advice, and promoting isolation",
        "Age-appropriate comprehensive sexual education, mental health awareness, counselling services, and career guidance",
        "Mandatory early marriage, stopping secondary school, routine D&C, and strict silence on HIV",
        "Daily antibiotics, unsealed salt intake, complete bed rest, and delayed immunization"
      ],
      "correct": "Age-appropriate comprehensive sexual education, mental health awareness, counselling services, and career guidance",
      "difficulty": "hard",
      "explanation": "Echoing the lecture gem 'When you are uninformed, you are deformed', PHS 311 teaches four coping pillars: age-appropriate comprehensive sexual education, mental health awareness, counselling services, and career guidance.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 311 Reference Lecture Note: Health Problems of Special Groups",
          "page": "Module 8.4 (Page 11)",
          "excerpt": "1) Comprehensive sexual education appropriate to their age, 2) Mental health awareness, 3) Counselling services, 4) Career guidance.",
          "url": "https://drive.google.com/file/d/17AypNh41xVfd1A1Bfy_5VUB-q43rW5bE/view"
        }
      ]
    }
  ]$json$::jsonb
);

-- ============================================================================
-- STUDY MATERIALS (Reconstructed Reference PDF + Original Drive Photo Folder)
-- ============================================================================
DELETE FROM public.study_materials WHERE course_code = 'PHS 311';

INSERT INTO public.study_materials (course_code, section_title, title, url, material_type, description)
VALUES
  (
    'PHS 311',
    NULL,
    'PHS 311 Reconstructed Reference Lecture Note (Text-Only PDF)',
    'https://drive.google.com/file/d/17AypNh41xVfd1A1Bfy_5VUB-q43rW5bE/view',
    'lecture_note',
    'Ordered, text-only reconstruction of all 11 unique handwritten PHS 311 lecture pages with decoded margin hints, clinical pearls, notebook-slip corrections, and both explicit exam questions.'
  ),
  (
    'PHS 311',
    NULL,
    'PHS 311 Original Handwritten Notes Folder (Google Drive)',
    'https://drive.google.com/drive/folders/1Xl46Lu6fwpjV4umXtrRxv1atwn8u06JR',
    'drive_folder',
    'Original 12 handwritten lecture notebook photographs uploaded for PHS 311 (Health Problems of Special Groups: Children, Handicapped and the Aged).'
  );
