-- Seed PHS 309: Health Equity and Social Justice (Dr. Cyril Ikeanyionwu)
-- Target cohort: FUTA, Akure | Public Health Science | 300L
-- 3 stacked modules, 45 questions total (30 MCQ + 15 German fill-in-the-gap)
-- Drive PDF Reference: https://drive.google.com/file/d/11qi-OmG1Trmu7afVatoxzStBdcwfXqyE/view

DELETE FROM public.course_sections WHERE course_code = 'PHS 309';

-- ============================================================================
-- MODULE 1: Health Equity, Social Justice & Maternal Disparities (15 Qs: 10 MCQ + 5 German)
-- ============================================================================
INSERT INTO public.course_sections (course_code, section_title, questions)
VALUES (
  'PHS 309',
  'Module 1: Health Equity, Social Justice & Maternal Disparities',
  $json$[
    {
      "id": 1,
      "type": "mcq",
      "question": "Which standardized definition and citation correctly satisfies Dr. Cyril's Rule #1 ('always reference your answers') for defining health?",
      "options": [
        "Absence of hospital admissions and fever (World Bank, 1995)",
        "A complete state of physical, mental, and social well-being and not merely the absence of disease or infirmity (WHO, 1948)",
        "Ability to work 40 hours per week without taking analgesics (ILO, 1962)",
        "Normal blood pressure and body mass index below 25 (CDC, 2001)"
      ],
      "correct": "A complete state of physical, mental, and social well-being and not merely the absence of disease or infirmity (WHO, 1948)",
      "difficulty": "easy",
      "explanation": "WHO (1948) defines health holistically as physical, mental, and social well-being, not merely the absence of disease or infirmity. Watch the notebook slip ('mainly' instead of 'merely') and always cite WHO (1948) on Dr. Cyril's scripts.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 309 Reference Lecture Note: Health Equity and Social Justice",
          "page": "Module 1.1 (Page 1)",
          "excerpt": "WHO (1948): Health is a complete state of physical, mental, and social well-being and not merely the absence of disease or infirmity.",
          "url": "https://drive.google.com/file/d/11qi-OmG1Trmu7afVatoxzStBdcwfXqyE/view"
        }
      ]
    },
    {
      "id": 2,
      "type": "mcq",
      "question": "Which group lists all six introductory social determinants of health written on Page 1 of PHS 309?",
      "options": [
        "Socio-economic factors, income, education, environment, employment, and housing",
        "Blood group, eye colour, dental hygiene, gym membership, Wi-Fi speed, and diet soda",
        "Vaccination card, ambulance siren, hospital paint colour, genetics, climate, and altitude",
        "Antibiotics, surgery, X-rays, MRI scanners, blood transfusions, and anaesthesia"
      ],
      "correct": "Socio-economic factors, income, education, environment, employment, and housing",
      "difficulty": "easy",
      "explanation": "Health equity sits between health and society. Page 1 specifically lists six non-medical social determinants: socio-economic factors, income, education, environment, employment, and housing.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 309 Reference Lecture Note: Health Equity and Social Justice",
          "page": "Module 1.1 (Page 1)",
          "excerpt": "Social determinants of health: 1) Socio-economic factors, 2) Income, 3) Education, 4) Environment, 5) Employment, 6) Housing.",
          "url": "https://drive.google.com/file/d/11qi-OmG1Trmu7afVatoxzStBdcwfXqyE/view"
        }
      ]
    },
    {
      "id": 3,
      "type": "german",
      "question": "Distributing healthcare resources according to different population needs so everyone has a fair chance to reach maximum health potential is called health ______.",
      "correct": "Equity",
      "acceptedAnswers": ["health equity"],
      "hint": "Starts with E (not equality)",
      "difficulty": "easy",
      "explanation": "Health equity prioritizes fairness by matching resource allocation to need (for example, giving a 200,000-person community twice the hospitals and ambulances of a 100,000-person community).",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 309 Reference Lecture Note: Health Equity and Social Justice",
          "page": "Module 1.2 (Page 1)",
          "excerpt": "Health equity: distribute resources according to different needs; fairness is prioritized.",
          "url": "https://drive.google.com/file/d/11qi-OmG1Trmu7afVatoxzStBdcwfXqyE/view"
        }
      ]
    },
    {
      "id": 4,
      "type": "german",
      "question": "Providing the exact same resources and health care to every group irrespective of status, need, or population size is called health ______.",
      "correct": "Equality",
      "acceptedAnswers": ["health equality"],
      "hint": "Focuses on sameness",
      "difficulty": "easy",
      "explanation": "Health equality focuses strictly on sameness rather than fairness, giving identical resources even when one population has twice the need.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 309 Reference Lecture Note: Health Equity and Social Justice",
          "page": "Module 1.2 (Page 1)",
          "excerpt": "Health equality: providing same resources irrespective of status or population.",
          "url": "https://drive.google.com/file/d/11qi-OmG1Trmu7afVatoxzStBdcwfXqyE/view"
        }
      ]
    },
    {
      "id": 5,
      "type": "mcq",
      "question": "Community A has 200,000 residents and Community B has 100,000 residents. A state health commissioner allocates 2 hospitals and 2 ambulances to Community A, and 1 hospital and 1 ambulance to Community B. Which principle does this demonstrate?",
      "options": [
        "Health equality, because every town should get identical equipment counts",
        "Health equity, because resources are scaled fairly to population need",
        "Health disparity, because Community B received fewer buildings regardless of size",
        "Libertarian deregulation, because private clinics were abolished"
      ],
      "correct": "Health equity, because resources are scaled fairly to population need",
      "difficulty": "easy",
      "explanation": "Both communities receive the same proportional ratio (1 hospital and 1 ambulance per 100,000 people). Scaling resources to different needs exemplifies health equity rather than rigid sameness.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 309 Reference Lecture Note: Health Equity and Social Justice",
          "page": "Module 1.2 (Page 1)",
          "excerpt": "Community A (200,000) -> 2 hospitals, 2 ambulances; Community B (100,000) -> 1 hospital, 1 ambulance.",
          "url": "https://drive.google.com/file/d/11qi-OmG1Trmu7afVatoxzStBdcwfXqyE/view"
        }
      ]
    },
    {
      "id": 6,
      "type": "mcq",
      "question": "Which comparison accurately reflects the PHS 309 table contrasting health equality with health equity?",
      "options": [
        "Equality prioritizes fairness; equity ignores population size",
        "Equality focuses on sameness without guaranteed fairness; equity matches need and prioritizes fairness",
        "Equality treats only rural patients; equity treats only urban residents",
        "Equality applies only to malaria control; equity applies only to cancer surgery"
      ],
      "correct": "Equality focuses on sameness without guaranteed fairness; equity matches need and prioritizes fairness",
      "difficulty": "medium",
      "explanation": "Across Pages 1 and 2, the table contrasts equality (same resources irrespective of need, focuses on sameness, no fairness when needs differ) against equity (resources according to need, fairness prioritized).",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 309 Reference Lecture Note: Health Equity and Social Justice",
          "page": "Module 1.2 (Pages 1-2)",
          "excerpt": "Equality focuses on sameness, no fairness; Equity distributes according to need, fairness is prioritized.",
          "url": "https://drive.google.com/file/d/11qi-OmG1Trmu7afVatoxzStBdcwfXqyE/view"
        }
      ]
    },
    {
      "id": 7,
      "type": "german",
      "question": "Having equal rights and opportunities to access social benefits across society is defined as ______ justice.",
      "correct": "Social",
      "acceptedAnswers": ["social justice"],
      "hint": "One word before justice",
      "difficulty": "medium",
      "explanation": "Social justice means equal rights and opportunities to social benefits. Health equity applies social justice specifically to health.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 309 Reference Lecture Note: Health Equity and Social Justice",
          "page": "Module 1.3 (Page 2)",
          "excerpt": "Social justice: having equal rights and opportunities to social benefits. Health equity relates this to health.",
          "url": "https://drive.google.com/file/d/11qi-OmG1Trmu7afVatoxzStBdcwfXqyE/view"
        }
      ]
    },
    {
      "id": 8,
      "type": "mcq",
      "question": "How does health inequity differ specifically from a general health disparity?",
      "options": [
        "Health inequity describes avoidable, preventable, and unjust differences in care or outcomes",
        "Health disparity only affects wealthy urban executives",
        "Health inequity refers purely to unavoidable biological height differences",
        "Health disparity cannot be influenced by rural/urban location or income"
      ],
      "correct": "Health inequity describes avoidable, preventable, and unjust differences in care or outcomes",
      "difficulty": "medium",
      "explanation": "Health disparity notes differences in healthcare access due to factors like rural/urban location or income. Health inequity specifies that those differences in access or outcomes are avoidable and preventable (and unfair).",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 309 Reference Lecture Note: Health Equity and Social Justice",
          "page": "Module 1.3 (Page 2)",
          "excerpt": "Health disparity: rural/urban, income differences. Health inequity: differences that are avoidable and preventable.",
          "url": "https://drive.google.com/file/d/11qi-OmG1Trmu7afVatoxzStBdcwfXqyE/view"
        }
      ]
    },
    {
      "id": 9,
      "type": "mcq",
      "question": "Which option captures the five reasons health equity matters plus the vulnerable populations listed in PHS 309?",
      "options": [
        "Fair access, reducing preventable death, human rights/dignity, national development, and protecting vulnerable groups (children, pregnant women, handicapped, elderly)",
        "Higher private clinic profits, limiting rural vaccines, restricting education, raising user fees, and reducing maternal care",
        "Eliminating primary health care, closing community clinics, and funding only cosmetic surgery",
        "Expanding ambulance imports solely for capital-city airports and university hostels"
      ],
      "correct": "Fair access, reducing preventable death, human rights/dignity, national development, and protecting vulnerable groups (children, pregnant women, handicapped, elderly)",
      "difficulty": "medium",
      "explanation": "Vulnerable populations face difficulty accessing care, risk exploitation, or suffer higher health burdens. Protecting children, pregnant women, handicapped persons, and elderly people sits at the core of health equity.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 309 Reference Lecture Note: Health Equity and Social Justice",
          "page": "Module 2.1 (Page 3)",
          "excerpt": "5 reasons: fair access, reduce preventable disease/death, human rights & dignity, national development, protect vulnerable populations.",
          "url": "https://drive.google.com/file/d/11qi-OmG1Trmu7afVatoxzStBdcwfXqyE/view"
        }
      ]
    },
    {
      "id": 10,
      "type": "german",
      "question": "Differences in accessing healthcare or in health outcomes that are avoidable and preventable are termed health ______.",
      "correct": "Inequity",
      "acceptedAnswers": ["health inequity", "inequities"],
      "hint": "Starts with I",
      "difficulty": "medium",
      "explanation": "Health inequity specifically captures unjust gaps in care or health outcomes that public health policy and resources could have avoided or prevented.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 309 Reference Lecture Note: Health Equity and Social Justice",
          "page": "Module 1.3 (Page 2)",
          "excerpt": "Health inequity: differences in accessing care or health outcomes that can be avoidable, preventable.",
          "url": "https://drive.google.com/file/d/11qi-OmG1Trmu7afVatoxzStBdcwfXqyE/view"
        }
      ]
    },
    {
      "id": 11,
      "type": "mcq",
      "question": "A 26-year-old woman in a remote village develops obstructed labour for 36 hours because the nearest clinic has no emergency obstetric care or ambulance, whereas a similar patient in the state capital receives a Caesarean section within 30 minutes. Which PHS 309 concept does the village outcome best illustrate?",
      "options": [
        "Avoidable health inequity caused by unequal emergency obstetric care access",
        "Strict health equality producing fair maternal survival",
        "Unavoidable genetic difference immune to health system action",
        "Tertiary rehabilitation after a sports fracture"
      ],
      "correct": "Avoidable health inequity caused by unequal emergency obstetric care access",
      "difficulty": "hard",
      "explanation": "Obstructed labour without emergency obstetric care (explicit margin note on Page 2) is preventable with skilled birth attendance and referral transport, making rural maternal death or fistula a classic avoidable health inequity.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 309 Reference Lecture Note: Health Equity and Social Justice",
          "page": "Module 1.3 Clinical Tangent (Page 2)",
          "excerpt": "Obstetrics: pregnant woman, no emergency obstetric care, obstructed labour.",
          "url": "https://drive.google.com/file/d/11qi-OmG1Trmu7afVatoxzStBdcwfXqyE/view"
        }
      ]
    },
    {
      "id": 12,
      "type": "german",
      "question": "Under the WHO standard definition assigned on Page 2, the Maternal Mortality Ratio (MMR) counts maternal deaths (during pregnancy or within 42 days postpartum) per ______ live births.",
      "correct": "100,000",
      "acceptedAnswers": ["100000", "100 000", "one hundred thousand"],
      "hint": "Six-digit number",
      "difficulty": "hard",
      "explanation": "WHO defines MMR as maternal deaths during pregnancy or within 42 days of termination (from pregnancy-related/aggravated causes, excluding accidental causes) per 100,000 live births.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 309 Reference Lecture Note: Health Equity and Social Justice",
          "page": "Module 1.3 Assignment (Page 2)",
          "excerpt": "MMR: maternal deaths during pregnancy or within 42 days of termination per 100,000 live births (WHO).",
          "url": "https://drive.google.com/file/d/11qi-OmG1Trmu7afVatoxzStBdcwfXqyE/view"
        }
      ]
    },
    {
      "id": 13,
      "type": "mcq",
      "question": "Which denominator distinguishes Maternal Mortality Ratio (MMR) from Maternal Mortality Rate (MMRate) under WHO standardized definitions?",
      "options": [
        "MMR uses 100,000 live births; MMRate uses 100,000 women of reproductive age (15 to 49 years)",
        "MMR uses 1,000 elderly men; MMRate uses 10,000 hospital beds",
        "MMR uses total national population; MMRate uses only live births under 28 days",
        "Both strictly use 100,000 Caesarean sections performed annually"
      ],
      "correct": "MMR uses 100,000 live births; MMRate uses 100,000 women of reproductive age (15 to 49 years)",
      "difficulty": "hard",
      "explanation": "Always verify denominators on Dr. Cyril's scripts: MMR measures obstetric risk per 100,000 live births, whereas MMRate measures population risk per 100,000 women aged 15 to 49 years.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 309 Reference Lecture Note: Health Equity and Social Justice",
          "page": "Module 1.3 Assignment (Page 2)",
          "excerpt": "MMR per 100,000 live births; MMRate per 100,000 women of reproductive age (15-49 years).",
          "url": "https://drive.google.com/file/d/11qi-OmG1Trmu7afVatoxzStBdcwfXqyE/view"
        }
      ]
    },
    {
      "id": 14,
      "type": "mcq",
      "question": "Regarding the Page 1 clinical note 'MRI -> for back pain', what equity-conscious clinical practice protects scarce diagnostic resources?",
      "options": [
        "Ordering routine MRI scans for every patient with mild one-day muscle strain",
        "Reserving MRI scans for red-flag back pain while managing uncomplicated acute back pain clinically",
        "Restricting MRI access strictly to patients who can pay out of pocket without clinical need",
        "Replacing physical examination entirely with weekly MRI scans"
      ],
      "correct": "Reserving MRI scans for red-flag back pain while managing uncomplicated acute back pain clinically",
      "difficulty": "hard",
      "explanation": "Overusing high-cost imaging like MRI for uncomplicated acute back pain wastes limited public resources and lengthens queues for urgent neurological red-flag patients who truly need it.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 309 Reference Lecture Note: Health Equity and Social Justice",
          "page": "Module 1.1 Margin Cue (Page 1)",
          "excerpt": "MRI -> for back pain (reserve for red-flag cases to prevent inequitable overuse).",
          "url": "https://drive.google.com/file/d/11qi-OmG1Trmu7afVatoxzStBdcwfXqyE/view"
        }
      ]
    },
    {
      "id": 15,
      "type": "mcq",
      "question": "Which exam-script approach obeys BOTH Dr. Cyril's Rule #1 (Page 1) and Rule #2 (Page 2) simultaneously?",
      "options": [
        "Give a brief personal opinion with no author, no year, and no examples",
        "Provide a standardized WHO/scholar definition, cite author and year, and illustrate with a clear community or clinical example",
        "List bullet keywords only and omit definitions to save ink",
        "Quote a blog rumor and invent a fictional community statistic"
      ],
      "correct": "Provide a standardized WHO/scholar definition, cite author and year, and illustrate with a clear community or clinical example",
      "difficulty": "hard",
      "explanation": "Dr. Cyril wrote in ALL CAPS: (1) Always reference your answers, and (2) Standardized answers with examples. Combining exact phrasing, citation/year, and concrete examples maximizes marks.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 309 Reference Lecture Note: Health Equity and Social Justice",
          "page": "Golden Exam Survival Rules (Pages 1-2)",
          "excerpt": "Rule #1: Always reference your answers. Rule #2: Standardized answers and give examples.",
          "url": "https://drive.google.com/file/d/11qi-OmG1Trmu7afVatoxzStBdcwfXqyE/view"
        }
      ]
    }
  ]$json$::jsonb
);

-- ============================================================================
-- MODULE 2: Public Health Role, EPI Immunization & Clinical Disease Prevention (15 Qs: 10 MCQ + 5 German)
-- ============================================================================
INSERT INTO public.course_sections (course_code, section_title, questions)
VALUES (
  'PHS 309',
  'Module 2: Public Health Role, EPI Immunization & Clinical Disease Prevention',
  $json$[
    {
      "id": 1,
      "type": "mcq",
      "question": "Which definition and citation matches the boxed public health quote on Page 3 of PHS 309?",
      "options": [
        "The art and science of preventing diseases, prolonging life, and promoting health through organized community effort (C.E.A. Winslow, 1920)",
        "The exclusive surgical management of trauma inside tertiary hospitals (John Rawls, 1971)",
        "The private insurance financing of urban specialist clinics (Robert Nozick, 1974)",
        "The elimination of all non-infectious genetic traits through diet (Amartya Sen, 1985)"
      ],
      "correct": "The art and science of preventing diseases, prolonging life, and promoting health through organized community effort (C.E.A. Winslow, 1920)",
      "difficulty": "easy",
      "explanation": "Charles Edward Amory Winslow (C.E.A. Winslow, 1920), an American bacteriologist and public health leader, authored this foundational definition boxed with 'check this' in the notes.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 309 Reference Lecture Note: Health Equity and Social Justice",
          "page": "Module 2.1 (Page 3)",
          "excerpt": "C.E.A. Winslow (1920): Public health is the art and science of preventing diseases, prolonging life and promoting health through organized community effort.",
          "url": "https://drive.google.com/file/d/11qi-OmG1Trmu7afVatoxzStBdcwfXqyE/view"
        }
      ]
    },
    {
      "id": 2,
      "type": "german",
      "question": "The American bacteriologist and public health leader who formulated the classic 1920 definition of public health is Charles Edward Amory ______.",
      "correct": "Winslow",
      "acceptedAnswers": ["C.E.A. Winslow", "CEA Winslow", "Charles Edward Amory Winslow"],
      "hint": "Starts with W",
      "difficulty": "easy",
      "explanation": "C.E.A. Winslow formulated the classic 1920 public health definition highlighting organized community effort.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 309 Reference Lecture Note: Health Equity and Social Justice",
          "page": "Module 2.1 (Page 3)",
          "excerpt": "Charles Edward Amory Winslow (C.E.A. Winslow), formulated in 1920.",
          "url": "https://drive.google.com/file/d/11qi-OmG1Trmu7afVatoxzStBdcwfXqyE/view"
        }
      ]
    },
    {
      "id": 3,
      "type": "mcq",
      "question": "Which option captures ALL five roles of public health in promoting health equity listed across Pages 3 and 4?",
      "options": [
        "Disease prevention, health education, strengthening PHC access, addressing social determinants, and protecting vulnerable populations",
        "Private hospital marketing, restricting rural clinics, eliminating immunization, and raising fees",
        "Solely performing MRI scans, cardiac bypass surgery, and cosmetic dermatology",
        "Replacing health education with mandatory self-medication and delayed reporting"
      ],
      "correct": "Disease prevention, health education, strengthening PHC access, addressing social determinants, and protecting vulnerable populations",
      "difficulty": "easy",
      "explanation": "Pages 3 and 4 list all five roles: (1) disease prevention (e.g. immunization, malaria control), (2) health education, (3) improving access via PHC strengthening (free maternal care, rural services), (4) addressing social determinants, and (5) protecting vulnerable populations.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 309 Reference Lecture Note: Health Equity and Social Justice",
          "page": "Module 2.2 (Pages 3-4)",
          "excerpt": "Disease prevention, health education, PHC strengthening, addressing SDOH, protecting vulnerable populations.",
          "url": "https://drive.google.com/file/d/11qi-OmG1Trmu7afVatoxzStBdcwfXqyE/view"
        }
      ]
    },
    {
      "id": 4,
      "type": "mcq",
      "question": "Which activity is NOT one of the five core roles of public health professionals explicitly enumerated on Pages 3 and 4?",
      "options": [
        "Conducting immunization programmes and health education",
        "Disease surveillance and maternal/child health programmes",
        "Prevention of communicable and non-communicable diseases",
        "Setting commercial bank mortgage interest rates for urban malls"
      ],
      "correct": "Setting commercial bank mortgage interest rates for urban malls",
      "difficulty": "easy",
      "explanation": "The five listed roles are: immunization programmes, health education, disease surveillance, maternal and child health programmes, and prevention of communicable and non-communicable diseases.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 309 Reference Lecture Note: Health Equity and Social Justice",
          "page": "Module 2.3 (Pages 3-4)",
          "excerpt": "1) Immunization, 2) Health education, 3) Disease surveillance, 4) MCH programmes, 5) Communicable & NCD prevention.",
          "url": "https://drive.google.com/file/d/11qi-OmG1Trmu7afVatoxzStBdcwfXqyE/view"
        }
      ]
    },
    {
      "id": 5,
      "type": "german",
      "question": "Strictly defined, the physical act of receiving a vaccine (distinct from developing active immunity) is called ______.",
      "correct": "Vaccination",
      "acceptedAnswers": ["vaccinating"],
      "hint": "Starts with V",
      "difficulty": "easy",
      "explanation": "Vaccination is the act of receiving a vaccine; immunization is giving a vaccine that successfully stimulates an immune response (sensitizing antibodies). Hence 'not all vaccinated are immunized.'",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 309 Reference Lecture Note: Health Equity and Social Justice",
          "page": "Module 2.3 Trap (Page 3)",
          "excerpt": "Vaccination: act of receiving vaccine. Not all vaccinated are immunized.",
          "url": "https://drive.google.com/file/d/11qi-OmG1Trmu7afVatoxzStBdcwfXqyE/view"
        }
      ]
    },
    {
      "id": 6,
      "type": "mcq",
      "question": "A rural health post administers measles vaccines stored overnight in an unpowered, warm refrigerator. Weeks later, vaccinated children still contract measles. Which lecture principle explains this failure?",
      "options": [
        "Vaccination guarantees 100% immunity regardless of vaccine storage",
        "Not all vaccinated are immunized, because cold-chain failure prevents an effective immune response",
        "Measles is caused exclusively by vitamin deficiency rather than a virus",
        "Active immunity develops only when vaccines are injected into clothing"
      ],
      "correct": "Not all vaccinated are immunized, because cold-chain failure prevents an effective immune response",
      "difficulty": "medium",
      "explanation": "Receiving the injection counts as vaccination, not immunization. Heat-inactivated vaccine (cold-chain breakdown), improper route/dose, or severe immunocompromise stops antibody sensitization.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 309 Reference Lecture Note: Health Equity and Social Justice",
          "page": "Module 2.3 Trap (Page 3)",
          "excerpt": "Immunization stimulates immune response (sensitizing antibody). Not all vaccinated are immunized.",
          "url": "https://drive.google.com/file/d/11qi-OmG1Trmu7afVatoxzStBdcwfXqyE/view"
        }
      ]
    },
    {
      "id": 7,
      "type": "mcq",
      "question": "Which pairing accurately matches the epidemiology surveillance triad written on Page 4 to real-world disease patterns?",
      "options": [
        "Endemic: worldwide spread; Pandemic: single village; Epidemic: never exceeds baseline",
        "Endemic: constant local community presence; Epidemic: national/regional outbreak spike; Pandemic: affecting the whole world",
        "Endemic: non-infectious injury; Epidemic: genetic trait; Pandemic: rural water pump",
        "Endemic: global outbreak; Epidemic: household cold; Pandemic: hospital ward infection"
      ],
      "correct": "Endemic: constant local community presence; Epidemic: national/regional outbreak spike; Pandemic: affecting the whole world",
      "difficulty": "medium",
      "explanation": "Endemic describes constant presence inside a local community; epidemic describes cases spiking across a national or regional area; pandemic spreads across countries/continents affecting the whole world.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 309 Reference Lecture Note: Health Equity and Social Justice",
          "page": "Module 2.3 Margin Triad (Page 4)",
          "excerpt": "Endemic: within local community. Epidemic: within national area. Pandemic: affecting the whole world.",
          "url": "https://drive.google.com/file/d/11qi-OmG1Trmu7afVatoxzStBdcwfXqyE/view"
        }
      ]
    },
    {
      "id": 8,
      "type": "german",
      "question": "When a disease remains constantly present within a defined local community, epidemiologists classify it as ______.",
      "correct": "Endemic",
      "acceptedAnswers": ["endemicity"],
      "hint": "Starts with E (not epidemic)",
      "difficulty": "medium",
      "explanation": "Endemic means baseline persistence within a local community, whereas an epidemic spikes above expected baseline regionally/nationally and a pandemic spans the globe.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 309 Reference Lecture Note: Health Equity and Social Justice",
          "page": "Module 2.3 Margin Triad (Page 4)",
          "excerpt": "Endemic: within the local community.",
          "url": "https://drive.google.com/file/d/11qi-OmG1Trmu7afVatoxzStBdcwfXqyE/view"
        }
      ]
    },
    {
      "id": 9,
      "type": "mcq",
      "question": "In the Expanded Programme on Immunization (EPI / NPI) assignment table, which vaccine, dose, timing, and disease match is accurate?",
      "options": [
        "BCG: 0.05 mL intradermal at birth to prevent childhood tuberculosis",
        "Yellow Fever: 5 mL orally at birth to prevent kwashiorkor",
        "OPV 0: 2 mL intramuscularly at 15 months to prevent malaria",
        "Pentavalent: single subcutaneous dose at 5 years to prevent rickets"
      ],
      "correct": "BCG: 0.05 mL intradermal at birth to prevent childhood tuberculosis",
      "difficulty": "medium",
      "explanation": "Under EPI/NPI Nigeria, BCG is given at birth (0.05 mL intradermal) against childhood TB; OPV 0 is 2 oral drops at birth; Pentavalent is 0.5 mL IM at 6, 10, 14 weeks; Measles and Yellow Fever are 0.5 mL subcutaneous at 9 months.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 309 Reference Lecture Note: Health Equity and Social Justice",
          "page": "Module 2.3 EPI Assignment (Page 4)",
          "excerpt": "BCG at birth, 0.05 mL intradermal for childhood tuberculosis.",
          "url": "https://drive.google.com/file/d/11qi-OmG1Trmu7afVatoxzStBdcwfXqyE/view"
        }
      ]
    },
    {
      "id": 10,
      "type": "mcq",
      "question": "Under Leavell and Clark's three levels of prevention, which pairing accurately classifies ITN distribution, hypertension screening, and stroke rehabilitation?",
      "options": [
        "ITN: tertiary; Hypertension screening: primary; Stroke rehab: secondary",
        "ITN: primary; Hypertension screening: secondary; Stroke rehab: tertiary",
        "ITN: secondary; Hypertension screening: tertiary; Stroke rehab: primary",
        "All three belong solely to tertiary prevention"
      ],
      "correct": "ITN: primary; Hypertension screening: secondary; Stroke rehab: tertiary",
      "difficulty": "medium",
      "explanation": "Primary prevention stops disease before onset (immunization, ITNs). Secondary prevention detects disease early via screening (hypertension screening, breast imaging). Tertiary prevention limits complications and disability in established disease.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 309 Reference Lecture Note: Health Equity and Social Justice",
          "page": "Module 2.4 (Page 4)",
          "excerpt": "Primary: immunization, ITN. Secondary: screening for hypertension, mammography. Tertiary: already have disease, reduce complications.",
          "url": "https://drive.google.com/file/d/11qi-OmG1Trmu7afVatoxzStBdcwfXqyE/view"
        }
      ]
    },
    {
      "id": 11,
      "type": "german",
      "question": "The three levels of disease prevention (primary, secondary, tertiary) taught in the 1940s and 1950s are commonly cited together as ______.",
      "correct": "Leavell and Clark",
      "acceptedAnswers": ["Leavell & Clark", "Leavell Clark", "Hugh Rodman Leavell and E. Gurney Clark"],
      "hint": "Two surnames",
      "difficulty": "hard",
      "explanation": "Hugh Rodman Leavell and E. Gurney Clark ('Leavell & Clark') introduced the three-level prevention framework in the 1940s and 1950s.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 309 Reference Lecture Note: Health Equity and Social Justice",
          "page": "Module 2.4 (Page 4)",
          "excerpt": "Hugh Rodman Leavell and E. Gurney Clark, commonly cited together as Leavell & Clark (1940s & 1950s).",
          "url": "https://drive.google.com/file/d/11qi-OmG1Trmu7afVatoxzStBdcwfXqyE/view"
        }
      ]
    },
    {
      "id": 12,
      "type": "mcq",
      "question": "In Dr. Cyril's 'pure clinical' breast cancer screening scenario, which initial imaging modality fits a 20-year-old woman versus a 40-year-old woman?",
      "options": [
        "Age 20: breast ultrasound scan (dense breast tissue); Age 40: mammography (lower breast density)",
        "Age 20: routine CT head scan; Age 40: pelvic X-ray only",
        "Age 20: mammography only; Age 40: breast ultrasound strictly forbidden",
        "Both ages should refuse screening until bone fractures appear"
      ],
      "correct": "Age 20: breast ultrasound scan (dense breast tissue); Age 40: mammography (lower breast density)",
      "difficulty": "hard",
      "explanation": "Younger women (around age 20) have dense glandular breast tissue that lowers mammogram sensitivity, so ultrasound ('scan') is used. By age 40, breast tissue is less dense and more fatty, making mammography effective.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 309 Reference Lecture Note: Health Equity and Social Justice",
          "page": "Module 2.4 Clinical Trap (Page 4)",
          "excerpt": "At 20, you will do scan (ultrasound); at 40, breast thickness/density changes -> mammography.",
          "url": "https://drive.google.com/file/d/11qi-OmG1Trmu7afVatoxzStBdcwfXqyE/view"
        }
      ]
    },
    {
      "id": 13,
      "type": "mcq",
      "question": "Which option accurately decodes the two Page 4 oncology margin cues ('BRCA-1 & BRCA-2' and 'micrometastasis')?",
      "options": [
        "BRCA-1/2 are malaria parasites; micrometastasis is a normal heart valve sound",
        "BRCA-1/2 are hereditary breast/ovarian cancer genes; micrometastasis is tiny microscopic spread of cancer cells",
        "BRCA-1/2 are routine childhood vaccines; micrometastasis is rapid bone lengthening",
        "BRCA-1/2 measure daily household income; micrometastasis measures rural ambulance speed"
      ],
      "correct": "BRCA-1/2 are hereditary breast/ovarian cancer genes; micrometastasis is tiny microscopic spread of cancer cells",
      "difficulty": "hard",
      "explanation": "Inherited BRCA-1 and BRCA-2 mutations markedly elevate breast and ovarian cancer risk. Micrometastasis refers to tiny microscopic cancer cell deposits too small to detect on routine scans.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 309 Reference Lecture Note: Health Equity and Social Justice",
          "page": "Module 2.4 Margin Hints (Page 4)",
          "excerpt": "Check this: BRCA-1 & BRCA-2; Micrometastasis.",
          "url": "https://drive.google.com/file/d/11qi-OmG1Trmu7afVatoxzStBdcwfXqyE/view"
        }
      ]
    },
    {
      "id": 14,
      "type": "german",
      "question": "The orange-peel dimpling of breast skin seen in advanced or inflammatory breast cancer (noted on Page 6) is known by the French term ______.",
      "correct": "Peau d'orange",
      "acceptedAnswers": ["peau d orange", "peau dorange"],
      "hint": "French for orange skin",
      "difficulty": "hard",
      "explanation": "Peau d'orange occurs when lymphatic obstruction causes skin edema around hair follicles, creating dimpling resembling orange peel in inflammatory or locally advanced breast cancer.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 309 Reference Lecture Note: Health Equity and Social Justice",
          "page": "Module 3 Clinical Margin (Page 6)",
          "excerpt": "Margin note: Peau d'orange.",
          "url": "https://drive.google.com/file/d/11qi-OmG1Trmu7afVatoxzStBdcwfXqyE/view"
        }
      ]
    },
    {
      "id": 15,
      "type": "mcq",
      "question": "Which pairing accurately matches the Page 5 vector note ('Aedes / tiger mosquito') and the Page 6 boxed 'PCOS' cue?",
      "options": [
        "Aedes is a black-and-white day-biting mosquito transmitting Yellow Fever/Dengue; PCOS is Polycystic Ovary Syndrome",
        "Aedes causes diabetes by nocturnal soil contact; PCOS is an emergency skull fracture",
        "Aedes only transmits tuberculosis through cough; PCOS is a childhood eye infection",
        "Aedes prevents malaria transmission; PCOS refers strictly to neonatal jaundice"
      ],
      "correct": "Aedes is a black-and-white day-biting mosquito transmitting Yellow Fever/Dengue; PCOS is Polycystic Ovary Syndrome",
      "difficulty": "hard",
      "explanation": "Aedes ('tiger mosquito', black-and-white markings) transmits Yellow Fever, Dengue, Zika, and Chikungunya. The boxed 'PMOS/PCOURSE' notes decode clinically to PMS/PMDD and PCOS (Polycystic Ovary Syndrome).",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 309 Reference Lecture Note: Health Equity and Social Justice",
          "page": "Module 3 Clinical Margins (Pages 5-6)",
          "excerpt": "Aedes/tiger mosquito (black & white). Boxed: PMOS / PCOURSE (PMS/PCOS).",
          "url": "https://drive.google.com/file/d/11qi-OmG1Trmu7afVatoxzStBdcwfXqyE/view"
        }
      ]
    }
  ]$json$::jsonb
);

-- ============================================================================
-- MODULE 3: Theories of Justice (Twisted Scenarios) & Socioeconomic Determinants (15 Qs: 10 MCQ + 5 German)
-- ============================================================================
INSERT INTO public.course_sections (course_code, section_title, questions)
VALUES (
  'PHS 309',
  'Module 3: Theories of Justice (Twisted Scenarios) & Socioeconomic Determinants',
  $json$[
    {
      "id": 1,
      "type": "mcq",
      "question": "Why do public health professionals study theories of justice?",
      "options": [
        "To memorize Latin names of unrelated surgical sutures",
        "To understand how resources, opportunities, rights, and responsibilities should be distributed fairly in society",
        "To eliminate all rural health centres in favour of private gyms",
        "To prevent communities from participating in health decisions"
      ],
      "correct": "To understand how resources, opportunities, rights, and responsibilities should be distributed fairly in society",
      "difficulty": "easy",
      "explanation": "Theories of justice guide ethical distribution of scarce healthcare resources, opportunities, rights, and responsibilities across competing populations.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 309 Reference Lecture Note: Health Equity and Social Justice",
          "page": "Module 3.1 (Page 5)",
          "excerpt": "Explains how resources, opportunities, rights, and responsibilities are shared and distributed; guides public health professionals.",
          "url": "https://drive.google.com/file/d/11qi-OmG1Trmu7afVatoxzStBdcwfXqyE/view"
        }
      ]
    },
    {
      "id": 2,
      "type": "german",
      "question": "The American philosopher who proposed the Rawlsian Theory of Justice in 1971 is ______.",
      "correct": "John Rawls",
      "acceptedAnswers": ["Rawls"],
      "hint": "First and last name",
      "difficulty": "easy",
      "explanation": "John Rawls (1971) argued that fair institutions must guarantee equal basic liberties and fair equality of opportunity while prioritizing the disadvantaged.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 309 Reference Lecture Note: Health Equity and Social Justice",
          "page": "Module 3.1 (Page 5)",
          "excerpt": "Rawlsian Theory: proposed by John Rawls, American philosopher, 1971.",
          "url": "https://drive.google.com/file/d/11qi-OmG1Trmu7afVatoxzStBdcwfXqyE/view"
        }
      ]
    },
    {
      "id": 3,
      "type": "mcq",
      "question": "Which set accurately summarizes John Rawls' (1971) major principles of justice taught in PHS 309?",
      "options": [
        "Equal basic liberties (expression, religion, legal protection), fair equality of opportunity, and prioritizing the disadvantaged",
        "Total ban on personal choice, zero legal protection, and reserving jobs solely for elites",
        "Eliminating all public education while granting tax exemptions only to urban hospitals",
        "Letting only the wealthiest 1% vote on ambulance routes"
      ],
      "correct": "Equal basic liberties (expression, religion, legal protection), fair equality of opportunity, and prioritizing the disadvantaged",
      "difficulty": "easy",
      "explanation": "Rawls combines equal basic liberties, fair equality of opportunity (e.g. employment), and prioritizing fairness for the least advantaged (Difference Principle).",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 309 Reference Lecture Note: Health Equity and Social Justice",
          "page": "Module 3.1 (Page 5)",
          "excerpt": "Equal basic liberties; fair equality and opportunity; fairness especially for the disadvantaged.",
          "url": "https://drive.google.com/file/d/11qi-OmG1Trmu7afVatoxzStBdcwfXqyE/view"
        }
      ]
    },
    {
      "id": 4,
      "type": "mcq",
      "question": "Which three principles anchor Libertarian Theory (e.g. Robert Nozick, 1974)?",
      "options": [
        "Mandatory state allocation, abolishing private property, and banning choice",
        "Protecting individual freedom, property rights, and the right to make one's own decisions/choices",
        "Building free rural clinics solely through 90% income taxation",
        "Focusing purely on WHO immunization coverage tables"
      ],
      "correct": "Protecting individual freedom, property rights, and the right to make one's own decisions/choices",
      "difficulty": "easy",
      "explanation": "Libertarianism emphasizes individual liberty, personal property rights, voluntary choice, and minimal government coercion over personal health decisions.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 309 Reference Lecture Note: Health Equity and Social Justice",
          "page": "Module 3.1 (Page 6)",
          "excerpt": "1) Individual freedom protected, 2) Right over property, 3) Right to make own choice.",
          "url": "https://drive.google.com/file/d/11qi-OmG1Trmu7afVatoxzStBdcwfXqyE/view"
        }
      ]
    },
    {
      "id": 5,
      "type": "german",
      "question": "The scholar most closely associated with formulating the Capability Theory (focusing on what people are genuinely able to achieve and become) is ______.",
      "correct": "Amartya Sen",
      "acceptedAnswers": ["Sen", "Martha Nussbaum"],
      "hint": "Two-word name starting with A",
      "difficulty": "easy",
      "explanation": "Amartya Sen (1980s, further developed with Martha Nussbaum) pioneered the Capability Approach, measuring real freedoms to achieve health rather than only counting buildings on paper.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 309 Reference Lecture Note: Health Equity and Social Justice",
          "page": "Module 3.1 (Page 6)",
          "excerpt": "Capability Theory (Amartya Sen): focuses on what individuals are genuinely able to achieve and become.",
          "url": "https://drive.google.com/file/d/11qi-OmG1Trmu7afVatoxzStBdcwfXqyE/view"
        }
      ]
    },
    {
      "id": 6,
      "type": "mcq",
      "question": "A state government builds a shiny specialist hospital in the capital, but rural residents cannot reach it because there are no roads or affordable buses. Which theory directly exposes this gap between formal availability and real freedom?",
      "options": [
        "Capability Theory (having a hospital does not guarantee real ability to access it)",
        "Strict equality theory (identical buildings guarantee identical outcomes)",
        "Libertarian property theory (transport barriers are irrelevant)",
        "Tertiary rehabilitation theory (disease complications vanish automatically)"
      ],
      "correct": "Capability Theory (having a hospital does not guarantee real ability to access it)",
      "difficulty": "medium",
      "explanation": "Page 6 illustrates Capability Theory with this exact example: having hospitals does not mean everybody can access them if barriers like lack of transportation prevent real use.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 309 Reference Lecture Note: Health Equity and Social Justice",
          "page": "Module 3.1 (Page 6)",
          "excerpt": "Having hospitals does not mean everybody has access because of lack of transportation.",
          "url": "https://drive.google.com/file/d/11qi-OmG1Trmu7afVatoxzStBdcwfXqyE/view"
        }
      ]
    },
    {
      "id": 7,
      "type": "mcq",
      "question": "Twisted Exam Scenario: Ondo State receives N1 billion to improve healthcare. Under a RAWLSIAN approach (John Rawls, 1971), where should the money go first?",
      "options": [
        "To expand luxury private VIP wards in the wealthiest city district",
        "To the least-served, rural, and most disadvantaged communities first",
        "Split strictly equally to every hospital regardless of need or population",
        "Refunded purely as tax cuts to private clinic owners"
      ],
      "correct": "To the least-served, rural, and most disadvantaged communities first",
      "difficulty": "medium",
      "explanation": "Remember Dr. Cyril's Rule #4: he twists the theory into scenarios! Under Rawlsian justice, Ondo State directs the N1 billion to uplift the least-served (rural/disadvantaged) communities first.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 309 Reference Lecture Note: Health Equity and Social Justice",
          "page": "Module 3.1 Ondo N1B Twist (Page 7)",
          "excerpt": "Rawlsian says use the 1 billion naira for the least-served community (rural community).",
          "url": "https://drive.google.com/file/d/11qi-OmG1Trmu7afVatoxzStBdcwfXqyE/view"
        }
      ]
    },
    {
      "id": 8,
      "type": "mcq",
      "question": "Twisted Exam Scenario (Watch the Notebook Slip!): Which Ondo State N1 billion policy genuinely reflects LIBERTARIAN theory (Nozick, 1974)?",
      "options": [
        "The government forcibly assigns every citizen to a state doctor and bans private clinics",
        "Individuals (not government) retain freedom to choose their own healthcare options with minimal state coercion and protected property rights",
        "The state confiscates private hospital equipment to standardize every ward",
        "All residents must follow a single mandatory government health diet"
      ],
      "correct": "Individuals (not government) retain freedom to choose their own healthcare options with minimal state coercion and protected property rights",
      "difficulty": "medium",
      "explanation": "Critical slip alert! The student notebook accidentally dropped 'not' and wrote 'government should take decisions'. Libertarianism strictly favors individual choice, voluntary markets, property rights, and minimal government control!",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 309 Reference Lecture Note: Health Equity and Social Justice",
          "page": "Module 3.1 Slip Correction (Page 7)",
          "excerpt": "Corrected Libertarian note: individuals (not government) make their own decisions with minimal state intervention.",
          "url": "https://drive.google.com/file/d/11qi-OmG1Trmu7afVatoxzStBdcwfXqyE/view"
        }
      ]
    },
    {
      "id": 9,
      "type": "mcq",
      "question": "Twisted Exam Scenario: Which Ondo State N1 billion allocation specifically embodies CAPABILITY theory (Amartya Sen)?",
      "options": [
        "Investing in health services AND removing transport, cost, and access barriers so every citizen can genuinely achieve health",
        "Building one locked monument clinic with zero staff or transport access",
        "Cancelling all community subsidies to maximize private shareholder dividends",
        "Ignoring health literacy and restricting clinic hours to 2 hours per month"
      ],
      "correct": "Investing in health services AND removing transport, cost, and access barriers so every citizen can genuinely achieve health",
      "difficulty": "medium",
      "explanation": "Capability theory goes beyond building facilities: it spends the N1 billion to remove every practical barrier (transport, user fees, geography) preventing people from actually achieving good health.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 309 Reference Lecture Note: Health Equity and Social Justice",
          "page": "Module 3.1 Ondo N1B Twist (Page 7)",
          "excerpt": "Capability theory invests in services and removes all barriers to health care.",
          "url": "https://drive.google.com/file/d/11qi-OmG1Trmu7afVatoxzStBdcwfXqyE/view"
        }
      ]
    },
    {
      "id": 10,
      "type": "german",
      "question": "Under the WHO definition, social determinants of health are non-medical conditions in which people are born, grow, live, work, and ______.",
      "correct": "Age",
      "acceptedAnswers": ["aging"],
      "hint": "Three-letter verb",
      "difficulty": "medium",
      "explanation": "WHO defines social determinants of health as the non-medical conditions in which people are born, grow, live, work, and age that shape health outcomes.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 309 Reference Lecture Note: Health Equity and Social Justice",
          "page": "Module 3.2 (Page 7)",
          "excerpt": "Conditions in which people are born, grow, live, work and age (WHO).",
          "url": "https://drive.google.com/file/d/11qi-OmG1Trmu7afVatoxzStBdcwfXqyE/view"
        }
      ]
    },
    {
      "id": 11,
      "type": "mcq",
      "question": "Which trio accurately represents economic determinants of health as distinct from general non-medical social conditions?",
      "options": [
        "Household income, employment opportunities, and cost of health care",
        "Blood group, skin melanin, and resting heart rate",
        "Mosquito species, ocean tide, and longitude",
        "Language accent, favourite music, and birthday month"
      ],
      "correct": "Household income, employment opportunities, and cost of health care",
      "difficulty": "hard",
      "explanation": "Economic determinants cover the financial and material resources influencing health, specifically household income, employment opportunities, and the cost of accessing healthcare.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 309 Reference Lecture Note: Health Equity and Social Justice",
          "page": "Module 3.2 (Page 7)",
          "excerpt": "Economic determinants: financial & material factors e.g. household income, employment opportunities, cost of health care.",
          "url": "https://drive.google.com/file/d/11qi-OmG1Trmu7afVatoxzStBdcwfXqyE/view"
        }
      ]
    },
    {
      "id": 12,
      "type": "german",
      "question": "The PHS 309 classroom notes cite extreme poverty as living below ______ dollar per day (approx. N1,500; updated World Bank international line: $2.15/day).",
      "correct": "1",
      "acceptedAnswers": ["$1", "one", "1 dollar"],
      "hint": "Single digit",
      "difficulty": "hard",
      "explanation": "The notebook recorded poverty as being unable to afford $1 (N1,500) per day (slip: '1 duma', attributed to WHO in class). Note for standardized citations that the World Bank formally sets the updated extreme poverty line at $2.15/day (2017 PPP).",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 309 Reference Lecture Note: Health Equity and Social Justice",
          "page": "Module 3.2 (Page 7)",
          "excerpt": "Poverty: when someone cannot afford 1 dollar (N1,500) per day.",
          "url": "https://drive.google.com/file/d/11qi-OmG1Trmu7afVatoxzStBdcwfXqyE/view"
        }
      ]
    },
    {
      "id": 13,
      "type": "mcq",
      "question": "A family loses its sole earner's job and can no longer afford balanced meals, roof repairs, or early clinic visits. Which exact set of low-income health consequences from Page 8 is unfolding?",
      "options": [
        "Higher literacy, early symptom detection, and luxury housing",
        "Malnutrition, poor housing, and delayed health-seeking behaviour",
        "Immediate herd immunity, reduced malaria vectors, and lower stress",
        "Improved medication adherence and proactive breast screening"
      ],
      "correct": "Malnutrition, poor housing, and delayed health-seeking behaviour",
      "difficulty": "hard",
      "explanation": "Page 8 contrasts higher income (nutritious food, better education, safe house, quality healthcare) with low income (malnutrition, poor housing, and delayed health-seeking behaviour).",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 309 Reference Lecture Note: Health Equity and Social Justice",
          "page": "Module 3.3 (Page 8)",
          "excerpt": "Low income may contribute to: malnutrition, poor housing, delayed health-seeking behaviour.",
          "url": "https://drive.google.com/file/d/11qi-OmG1Trmu7afVatoxzStBdcwfXqyE/view"
        }
      ]
    },
    {
      "id": 14,
      "type": "german",
      "question": "Besides malnutrition and poor housing, low household income commonly contributes to delayed ______ behaviour.",
      "correct": "Health-seeking",
      "acceptedAnswers": ["health seeking", "care-seeking", "care seeking"],
      "hint": "Hyphenated two-word phrase",
      "difficulty": "hard",
      "explanation": "Financial barriers cause low-income households to postpone clinic visits until illnesses become advanced or life-threatening (delayed health-seeking behaviour).",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 309 Reference Lecture Note: Health Equity and Social Justice",
          "page": "Module 3.3 (Page 8)",
          "excerpt": "Low income may contribute to delayed health-seeking behaviour.",
          "url": "https://drive.google.com/file/d/11qi-OmG1Trmu7afVatoxzStBdcwfXqyE/view"
        }
      ]
    },
    {
      "id": 15,
      "type": "mcq",
      "question": "Why do two patients with the same income often experience different survival rates when one has higher formal education?",
      "options": [
        "Higher education eliminates genetic chromosomes responsible for illness",
        "Education builds skills to understand health information, follow medication instructions accurately, and recognize symptoms very early",
        "Higher education guarantees free private ambulances regardless of location",
        "Education replaces the need for clean water and immunization entirely"
      ],
      "correct": "Education builds skills to understand health information, follow medication instructions accurately, and recognize symptoms very early",
      "difficulty": "hard",
      "explanation": "Page 8 highlights three education-health pathways: informed health decisions (understanding health information), accurate adherence to medication instructions, and recognizing disease symptoms at a very early stage.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 309 Reference Lecture Note: Health Equity and Social Justice",
          "page": "Module 3.3 (Page 8)",
          "excerpt": "Understand health information, medication instructions, and recognize symptoms at a very early stage.",
          "url": "https://drive.google.com/file/d/11qi-OmG1Trmu7afVatoxzStBdcwfXqyE/view"
        }
      ]
    }
  ]$json$::jsonb
);

-- ============================================================================
-- STUDY MATERIALS (Drive Reference PDF + Original Drive Photo Folder)
-- ============================================================================
DELETE FROM public.study_materials WHERE course_code = 'PHS 309';

INSERT INTO public.study_materials (course_code, section_title, title, url, material_type, description)
VALUES
  (
    'PHS 309',
    NULL,
    'PHS 309 Reconstructed Reference Lecture Note (Text-Only PDF)',
    'https://drive.google.com/file/d/11qi-OmG1Trmu7afVatoxzStBdcwfXqyE/view',
    'lecture_note',
    'Ordered, text-only reconstruction of all 8 PHS 309 lecture pages (Dr. Cyril Ikeanyionwu) with 4 exam rules, WHO/Winslow/Leavell & Clark/Rawls citations, EPI schedule, clinical pearls, and Libertarian slip correction.'
  ),
  (
    'PHS 309',
    NULL,
    'PHS 309 Original Handwritten Notes Folder (Google Drive)',
    'https://drive.google.com/drive/folders/1JENadVgG2JpkwYWscy8Opbe3VoOzcwrf',
    'drive_folder',
    'Original 8 handwritten lecture notebook photographs uploaded for PHS 309 (Health Equity and Social Justice).'
  );
