-- Seed PHS 303: Principles of Environmental Health
-- Target cohort: FUTA, Akure | Public Health Science | 300L
-- 4 stacked modules, 60 questions total (40 MCQ + 20 German fill-in-the-gap)
-- Drive Folder: https://drive.google.com/drive/folders/1VxzJcZQOCv5L0_ZJgXBt0p70N3jIHRXQ
-- Lecture 1 Reference: https://drive.google.com/file/d/1Twj6aox6SjyL-wrfDD_kz7KWbfieJyx2/view
-- Lecture 2 Reference: https://drive.google.com/file/d/1itSUpuH6iMNrq267oojwy1DyiFCNRpvX/view

DELETE FROM public.course_sections WHERE course_code = 'PHS 303';

-- ============================================================================
-- MODULE 1: Concepts of Environment, Domains & Environmental Hazards (15 Qs: 10 MCQ + 5 German)
-- ============================================================================
INSERT INTO public.course_sections (course_code, section_title, questions)
VALUES (
  'PHS 303',
  'Module 1: Concepts of Environment, Domains & Environmental Hazards',
  $json$[
    {
      "id": 1,
      "type": "mcq",
      "question": "Which statement best captures the public health definition of the environment given in PHS 303 Lecture 1?",
      "options": [
        "Everything living and non-living around a building perimeter as measured by engineers",
        "All factors external to the individual human host that continuously interact to shape health and disease susceptibility",
        "Only the physical gases, rocks, and water bodies within an ecosystem excluding human culture",
        "The genetic traits inherited by a host population that govern metabolic tolerance to toxins"
      ],
      "correct": "All factors external to the individual human host that continuously interact to shape health and disease susceptibility",
      "difficulty": "easy",
      "explanation": "In public health practice, environment denotes all that is external to the individual human host (physical, biological, social, and cultural), continuously interacting with the host to determine population health status, longevity, and disease susceptibility. Asthana and Asthana frame environment as a surrounding, while Barrow describes it as the sum total of conditions.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 1: Principles of Environmental Health",
          "page": "Section 1.0",
          "excerpt": "In public health practice, environment denotes all that which is external to the individual human host (physical, biological, social, and cultural), interacting continuously with the host.",
          "url": "https://drive.google.com/file/d/1Twj6aox6SjyL-wrfDD_kz7KWbfieJyx2/view"
        }
      ]
    },
    {
      "id": 2,
      "type": "german",
      "question": "Living organisms that lack chlorophyll and depend directly or indirectly on producers for energy are known as consumers or ______.",
      "correct": "Heterotrophs",
      "acceptedAnswers": ["heterotroph", "consumer", "consumers"],
      "hint": "Trophic term starting with H",
      "difficulty": "easy",
      "explanation": "Heterotrophs (consumers) include herbivores, carnivores, and omnivores. Unlike autotrophs (producers), they cannot perform photosynthesis to manufacture their own food.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 1: Principles of Environmental Health",
          "page": "Section 2.1",
          "excerpt": "Consumers (Heterotrophs): Organisms lacking chlorophyll that cannot manufacture their own food. They rely directly or indirectly on producers for energy.",
          "url": "https://drive.google.com/file/d/1Twj6aox6SjyL-wrfDD_kz7KWbfieJyx2/view"
        }
      ]
    },
    {
      "id": 3,
      "type": "mcq",
      "question": "Which group lists all four principal structural segments of the physical (abiotic) environment?",
      "options": [
        "Atmosphere, troposphere, stratosphere, and mesosphere",
        "Lithosphere, hydrosphere, atmosphere, and biosphere",
        "Autotrophs, heterotrophs, saprotrophs, and parasites",
        "Lithosphere, culture, governance, and economy"
      ],
      "correct": "Lithosphere, hydrosphere, atmosphere, and biosphere",
      "difficulty": "easy",
      "explanation": "The abiotic (physical/chemical) domain is divided into four segments: lithosphere (solid outer crust), hydrosphere (surface and groundwater), atmosphere (gaseous envelope up to about 500 km), and biosphere (the life-supporting zone overlapping the other three).",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 1: Principles of Environmental Health",
          "page": "Section 2.0",
          "excerpt": "The physical environment is further subdivided into four principal segments: Lithosphere, Hydrosphere, Atmosphere, and Biosphere.",
          "url": "https://drive.google.com/file/d/1Twj6aox6SjyL-wrfDD_kz7KWbfieJyx2/view"
        }
      ]
    },
    {
      "id": 4,
      "type": "german",
      "question": "According to Lecture 1, the biosphere extends from approximately 10,000 meters below sea level to ______ meters above sea level.",
      "correct": "6,000",
      "acceptedAnswers": ["6000", "6000 m", "6,000 m", "6,000 meters", "6000 meters", "6 km"],
      "hint": "Four-digit elevation figure in meters",
      "difficulty": "easy",
      "explanation": "The biosphere is the thin life-supporting capsule encircling Earth where living organisms exist, spanning from roughly 10,000 m below sea level (deep ocean trenches) to 6,000 m above sea level.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 1: Principles of Environmental Health",
          "page": "Section 2.0",
          "excerpt": "It extends from approximately 10,000 meters below sea level to 6,000 meters above sea level, overlapping the lower atmosphere, upper lithosphere, and hydrosphere.",
          "url": "https://drive.google.com/file/d/1Twj6aox6SjyL-wrfDD_kz7KWbfieJyx2/view"
        }
      ]
    },
    {
      "id": 5,
      "type": "mcq",
      "question": "Which baseline composition of clean dry air in the lower atmosphere matches the values taught in PHS 303 Lecture 1?",
      "options": [
        "Nitrogen 78.1%, oxygen 20.9%, carbon dioxide 0.03%, water vapor 0.1% to 5.0%",
        "Nitrogen 68.5%, oxygen 29.0%, carbon dioxide 1.50%, water vapor 0.01% to 0.5%",
        "Nitrogen 70.0%, oxygen 25.0%, carbon dioxide 0.30%, water vapor 5.0% to 10.0%",
        "Nitrogen 82.0%, oxygen 16.0%, carbon dioxide 0.03%, water vapor 2.0% to 8.0%"
      ],
      "correct": "Nitrogen 78.1%, oxygen 20.9%, carbon dioxide 0.03%, water vapor 0.1% to 5.0%",
      "difficulty": "easy",
      "explanation": "Lecture 1 specifies nitrogen at 78.1%, oxygen at 20.9%, variable water vapor between 0.1% and 5.0% depending on climate and humidity, baseline carbon dioxide at 0.03%, and trace gases including argon, helium, methane, krypton, and neon.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 1: Principles of Environmental Health",
          "page": "Section 2.0",
          "excerpt": "Nitrogen: 78.1%; Oxygen: 20.9%; Water Vapor: 0.1% - 5.0%; Carbon Dioxide: 0.03%; Trace Gases: Argon, Helium, Methane, Krypton, and Neon.",
          "url": "https://drive.google.com/file/d/1Twj6aox6SjyL-wrfDD_kz7KWbfieJyx2/view"
        }
      ]
    },
    {
      "id": 6,
      "type": "mcq",
      "question": "How do decomposers (saprotrophs) sustain the ecological nutrient cycle inside the biological environment?",
      "options": [
        "By using sunlight and chlorophyll to store excess glucose for herbivores",
        "By breaking down dead organic matter into simple inorganic nutrients returned to the lithosphere and hydrosphere",
        "By filtering suspended clay particles from surface water inside river basins",
        "By manufacturing toxic heavy metals that prevent plant overgrowth in wetlands"
      ],
      "correct": "By breaking down dead organic matter into simple inorganic nutrients returned to the lithosphere and hydrosphere",
      "difficulty": "medium",
      "explanation": "Decomposers (predominantly bacteria and fungi) feed on dead organic material from producers and consumers, mineralizing complex organic compounds back into inorganic nutrients that producers reabsorb to complete the nutrient cycle.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 1: Principles of Environmental Health",
          "page": "Section 2.1",
          "excerpt": "During feeding, saprotrophs break down complex organic matter into simple inorganic compounds (nutrients), releasing them back into the lithosphere and hydrosphere for reabsorption by producers.",
          "url": "https://drive.google.com/file/d/1Twj6aox6SjyL-wrfDD_kz7KWbfieJyx2/view"
        }
      ]
    },
    {
      "id": 7,
      "type": "german",
      "question": "Within Nigeria's socio-cultural regulatory framework, the Environmental Health Officers Registration Council of Nigeria is abbreviated ______.",
      "correct": "EHORECON",
      "acceptedAnswers": ["ehorecon"],
      "hint": "Eight-letter Nigerian council acronym",
      "difficulty": "medium",
      "explanation": "Lecture 1 identifies EHORECON (Environmental Health Officers Registration Council of Nigeria) alongside NESREA (National Environmental Standards and Regulations Enforcement Agency) as core institutional bodies inside the socio-cultural environment.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 1: Principles of Environmental Health",
          "page": "Section 2.2",
          "excerpt": "Administrative agencies such as the Environmental Health Officers Registration Council of Nigeria (EHORECON) and the National Environmental Standards and Regulations Enforcement Agency (NESREA).",
          "url": "https://drive.google.com/file/d/1Twj6aox6SjyL-wrfDD_kz7KWbfieJyx2/view"
        }
      ]
    },
    {
      "id": 8,
      "type": "mcq",
      "question": "Which comparison accurately distinguishes anthropogenic environmental hazards from non-anthropogenic factors?",
      "options": [
        "Anthropogenic events arise solely from earthquakes and floods, whereas non-anthropogenic events arise from factories",
        "Anthropogenic hazards result from human activities and are preventable through sanitary enforcement, whereas natural disasters are generally non-preventable",
        "Non-anthropogenic factors are easily stopped by building codes, whereas anthropogenic hazards cannot be regulated",
        "Both categories are completely unpredictable and respond only to hospital treatment after outbreaks begin"
      ],
      "correct": "Anthropogenic hazards result from human activities and are preventable through sanitary enforcement, whereas natural disasters are generally non-preventable",
      "difficulty": "medium",
      "explanation": "Human-made hazards (industrial effluents, deforestation, urban slum formation, unsafe waste dumping) can be prevented by enforcing sanitary regulations. Natural events (earthquakes, tsunamis, volcanoes, hurricanes, floods) cannot generally be prevented, though risk assessment and disaster management reduce loss of life.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 1: Principles of Environmental Health",
          "page": "Section 2.3",
          "excerpt": "Anthropogenic hazards are preventable when environmental health practitioners strictly implement sanitary regulations and enforcement protocols.",
          "url": "https://drive.google.com/file/d/1Twj6aox6SjyL-wrfDD_kz7KWbfieJyx2/view"
        }
      ]
    },
    {
      "id": 9,
      "type": "mcq",
      "question": "A residential building displays sagging rafters and major roof defects requiring repairs beyond routine maintenance to keep occupants safe. How is this structure classified?",
      "options": [
        "Sound housing",
        "Deteriorating housing",
        "Dilapidated housing",
        "Temporary spontaneous housing"
      ],
      "correct": "Deteriorating housing",
      "difficulty": "medium",
      "explanation": "Sound housing has no or minor flaws fixed by routine maintenance. Deteriorating housing has structural defects requiring major repairs beyond routine maintenance. Dilapidated housing has critical structural failure that can no longer provide safe shelter, needing reconstruction or demolition.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 1: Principles of Environmental Health",
          "page": "Section 2.4.1",
          "excerpt": "Deteriorating Housing: Buildings exhibiting structural defects requiring major repairs beyond routine maintenance to ensure occupant safety.",
          "url": "https://drive.google.com/file/d/1Twj6aox6SjyL-wrfDD_kz7KWbfieJyx2/view"
        }
      ]
    },
    {
      "id": 10,
      "type": "german",
      "question": "Substandard slums frequently fall below the recommended minimum of 50 to 100 square feet of floor space or ______ cubic feet of air space per capita.",
      "correct": "500",
      "acceptedAnswers": ["500 cu ft", "500 cubic feet", "500 cu. ft."],
      "hint": "Three-digit air volume figure",
      "difficulty": "medium",
      "explanation": "Lecture 1 notes that 50% to 75% of urban populations in developing nations live in inadequate housing characterized by crowding, lack of piped water within 100 m, daylight factor below 1%, and under 500 cubic feet of air space per person.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 1: Principles of Environmental Health",
          "page": "Section 2.4.1",
          "excerpt": "Inadequate per capita floor space (falling below the recommended minimum of 50 to 100 square feet per person or 500 cubic feet of air space per capita).",
          "url": "https://drive.google.com/file/d/1Twj6aox6SjyL-wrfDD_kz7KWbfieJyx2/view"
        }
      ]
    },
    {
      "id": 11,
      "type": "mcq",
      "question": "Why does the 100-acre Olusosun dumpsite in Lagos State exemplify severe man-made environmental deterioration?",
      "options": [
        "Over 500 informal shanty homes sit directly at the landfill, exposing people to toxic gas fires, airborne heavy metals, disease vectors, and leachate",
        "It functions exclusively as a sealed underground sanitary landfill with zero informal dwellings or air emissions",
        "Its surrounding boreholes remain naturally protected because municipal solid waste blocks rainwater percolation",
        "Its main hazard is volcanic ash fall originating from offshore tectonic activity in the Gulf of Guinea"
      ],
      "correct": "Over 500 informal shanty homes sit directly at the landfill, exposing people to toxic gas fires, airborne heavy metals, disease vectors, and leachate",
      "difficulty": "hard",
      "explanation": "Africa's largest landfill illustrates converging urban waste hazards: landfill gas fires, airborne lead/mercury/cadmium, proliferation of flies and rats, and toxic leachate percolating down into drinking water aquifers.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 1: Principles of Environmental Health",
          "page": "Section 2.4.2",
          "excerpt": "Over 500 informal shanty homes now exist directly at the site. Scavengers and neighboring residents face toxic landfill gas fires, airborne heavy metals (lead, mercury, cadmium), disease vectors, and toxic leachate.",
          "url": "https://drive.google.com/file/d/1Twj6aox6SjyL-wrfDD_kz7KWbfieJyx2/view"
        }
      ]
    },
    {
      "id": 12,
      "type": "german",
      "question": "National sanitation statistics highlighted in PHS 303 Lecture 1 indicate that over ______ million people in Nigeria practice open defecation.",
      "correct": "34",
      "acceptedAnswers": ["34 million"],
      "hint": "Two-digit figure in millions",
      "difficulty": "hard",
      "explanation": "Over 34 million Nigerians practice open defecation, driving widespread faecal coliform contamination of surface water sources and agricultural soils.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 1: Principles of Environmental Health",
          "page": "Section 2.4.2",
          "excerpt": "National sanitation statistics highlight that over 34 million people in Nigeria practice open defecation, leading to widespread contamination of surface water resources and agricultural soil with faecal coliforms.",
          "url": "https://drive.google.com/file/d/1Twj6aox6SjyL-wrfDD_kz7KWbfieJyx2/view"
        }
      ]
    },
    {
      "id": 13,
      "type": "mcq",
      "question": "Which pairing correctly links an industrial emission pathway from Lecture 1 to its characteristic pollutants and primary health or environmental impact?",
      "options": [
        "Indoor biomass combustion: sulfur dioxide and lead causing acid rain in the Niger Delta",
        "Indoor biomass combustion: carbon monoxide, fine particulates, and carcinogens causing acute lower respiratory infections and chronic lung disease",
        "Outdoor fossil fuel combustion: solely faecal coliforms causing typhoid and amoebic dysentery",
        "Aquatic effluent discharge: excessive ultraviolet radiation causing cataract formation and skin carcinoma"
      ],
      "correct": "Indoor biomass combustion: carbon monoxide, fine particulates, and carcinogens causing acute lower respiratory infections and chronic lung disease",
      "difficulty": "hard",
      "explanation": "Open burning of biomass fuels (wood, crop residue, sawdust, dung) indoors emits smoke, CO, fine particulates, and carcinogenic hydrocarbons, hitting women and young children hardest. Outdoor fossil combustion releases SO2, NOx, PM, Pb, and VOCs (driving acid rain in regions like the Niger Delta).",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 1: Principles of Environmental Health",
          "page": "Section 2.4.3",
          "excerpt": "Combustion of solid biomass fuels in open domestic fires releases heavy smoke, carbon monoxide, fine particulate matter, and carcinogenic hydrocarbons. Women and young children face the highest exposure.",
          "url": "https://drive.google.com/file/d/1Twj6aox6SjyL-wrfDD_kz7KWbfieJyx2/view"
        }
      ]
    },
    {
      "id": 14,
      "type": "mcq",
      "question": "A rural community involuntarily resettled to make way for a hydroelectric dam experiences elevated PTSD, clinical anxiety, and chronic stress. Under which environmental hazard category does this fall?",
      "options": [
        "Chemical hazard category",
        "Sociological hazard category",
        "Psychological hazard category",
        "Physical hazard category"
      ],
      "correct": "Psychological hazard category",
      "difficulty": "hard",
      "explanation": "Lecture 1 explicitly classifies involuntary resettlement from dam construction, urban disaster trauma, loss of family property, and living in structurally unsafe housing as psychological hazards producing PTSD, severe anxiety, depression, and chronic mental stress.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 1: Principles of Environmental Health",
          "page": "Section 2.5",
          "excerpt": "Psychological Hazards category: Involuntary resettlement from dam construction, urban disaster trauma, loss of family property, and living in structurally unsafe housing.",
          "url": "https://drive.google.com/file/d/1Twj6aox6SjyL-wrfDD_kz7KWbfieJyx2/view"
        }
      ]
    },
    {
      "id": 15,
      "type": "mcq",
      "question": "Which set of conditions represents the attendant health consequences specifically attributed to physical environmental hazards in Lecture 1?",
      "options": [
        "Skin carcinomas, cataract formation, cellular genetic mutations, heat stroke, and noise-induced hearing loss",
        "Cholera, typhoid fever, amoebic dysentery, rotavirus diarrhoea, and schistosomiasis",
        "Lead-induced neurodevelopmental impairment, asthma exacerbation, and ischemic heart disease from biomass smoke",
        "Increased crime rates, social tension, and tuberculosis spread from severe slum crowding"
      ],
      "correct": "Skin carcinomas, cataract formation, cellular genetic mutations, heat stroke, and noise-induced hearing loss",
      "difficulty": "hard",
      "explanation": "Physical hazards encompass UV and ionizing radiation, extreme temperature fluctuations, equipment design flaws, and excessive noise, causing skin cancers, cataracts, mutations, heat stroke, NIHL, hypertension, and chronic sleep disruption.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 1: Principles of Environmental Health",
          "page": "Section 2.5",
          "excerpt": "Physical Hazards category: Skin carcinomas, thermal heat stroke, cataract formation, cellular genetic mutations, Noise-Induced Hearing Loss (NIHL), hypertension, and chronic sleep disruption.",
          "url": "https://drive.google.com/file/d/1Twj6aox6SjyL-wrfDD_kz7KWbfieJyx2/view"
        }
      ]
    }
  ]$json$::jsonb
);

-- ============================================================================
-- MODULE 2: Human Settlements, Statutory Building Codes & Overcrowding (15 Qs: 10 MCQ + 5 German)
-- ============================================================================
INSERT INTO public.course_sections (course_code, section_title, questions)
VALUES (
  'PHS 303',
  'Module 2: Human Settlements, Statutory Building Codes & Overcrowding',
  $json$[
    {
      "id": 1,
      "type": "mcq",
      "question": "Which feature specifically distinguishes temporary and spontaneous settlements from traditional rural villages and permanent urban centers?",
      "options": [
        "Low population density with durable brick homes connected to centralized stormwater drains",
        "Absolute tenure insecurity, makeshift building materials, and densities exceeding environmental carrying capacity",
        "Strict zoning governance enforced by municipal master plans and legal occupancy permits",
        "Complete absence of vector breeding grounds due to elevated concrete foundations"
      ],
      "correct": "Absolute tenure insecurity, makeshift building materials, and densities exceeding environmental carrying capacity",
      "difficulty": "easy",
      "explanation": "Temporary and spontaneous settlements (squatter camps, refugee settlements, peri-urban slums) arise from socio-economic shocks, disasters, or conflicts. They feature absolute tenure insecurity, makeshift sheets/iron/timber, near-total utility absence, and densities exceeding carrying capacity.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 2: Urban and Rural Environments, Housing, Food, Water and Sanitation",
          "page": "Section 1.1",
          "excerpt": "Characterized by absolute tenure insecurity, makeshift building materials (corrugated iron, plastic sheeting, salvaged timber), and near-total absence of municipal utility services.",
          "url": "https://drive.google.com/file/d/1itSUpuH6iMNrq267oojwy1DyiFCNRpvX/view"
        }
      ]
    },
    {
      "id": 2,
      "type": "german",
      "question": "Despite abundant natural ventilation, traditional rural settlements face heavy respiratory risk from indoor combustion of solid ______ fuels.",
      "correct": "Biomass",
      "acceptedAnswers": ["solid biomass", "wood"],
      "hint": "Organic fuel category (wood, crop residue, dung)",
      "difficulty": "easy",
      "explanation": "Rural dwellings built of mud, bamboo, thatch, or unburnt bricks commonly rely on indoor burning of biomass fuels (wood, crop residue, animal dung), releasing smoke, particulates, and carbon monoxide.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 2: Urban and Rural Environments, Housing, Food, Water and Sanitation",
          "page": "Section 1.1",
          "excerpt": "Reliance on unimproved pit latrines or open defecation, and indoor combustion of biomass fuels (wood, crop residue, animal dung).",
          "url": "https://drive.google.com/file/d/1itSUpuH6iMNrq267oojwy1DyiFCNRpvX/view"
        }
      ]
    },
    {
      "id": 3,
      "type": "mcq",
      "question": "What legal action does an Environmental Health Officer pursue when a dwelling has fractured load-bearing walls and severe subsidence rendering it unsafe for habitation?",
      "options": [
        "Schedule a routine annual inspection without issuing any notice",
        "Issue an oral warning advising the landlord to repaint exterior plaster",
        "Invalidate the occupancy permit and apply for a judicial Closing Order or Demolition Order under Public Health Law",
        "Grant a temporary waiver permitting double occupancy until rainy season ends"
      ],
      "correct": "Invalidate the occupancy permit and apply for a judicial Closing Order or Demolition Order under Public Health Law",
      "difficulty": "easy",
      "explanation": "Deteriorating housing triggers a Statutory Abatement Notice for repairs within a fixed timeframe. Dilapidated housing (critical structural failure such as fractured load-bearing walls, buckled foundations, dry rot, or subsidence) requires occupancy permit invalidation plus a judicial Closing Order or Demolition Order.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 2: Urban and Rural Environments, Housing, Food, Water and Sanitation",
          "page": "Section 2.1",
          "excerpt": "Dilapidated Housing: Invalidation of occupancy permit; application for a judicial Closing Order or Demolition Order under Public Health Law.",
          "url": "https://drive.google.com/file/d/1itSUpuH6iMNrq267oojwy1DyiFCNRpvX/view"
        }
      ]
    },
    {
      "id": 4,
      "type": "german",
      "question": "To prevent persistent structural dampness, statutory site standards mandate that the subsoil water table remain at least ______ meters (10 feet) below ground level.",
      "correct": "3",
      "acceptedAnswers": ["3 m", "3 meters", "3.0", "10 ft", "10 feet"],
      "hint": "Metric equivalent of 10 feet",
      "difficulty": "easy",
      "explanation": "Buildings should sit on elevated, dry, low-water-retention terrain well above seasonal floodplains with the subsoil water table at least 10 feet (3 meters) below ground surface.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 2: Urban and Rural Environments, Housing, Food, Water and Sanitation",
          "page": "Section 2.2",
          "excerpt": "Soil must possess low water-retention characteristics, with subsoil water tables remaining at least 10 feet (3 meters) below ground level to prevent persistent structural dampness.",
          "url": "https://drive.google.com/file/d/1itSUpuH6iMNrq267oojwy1DyiFCNRpvX/view"
        }
      ]
    },
    {
      "id": 5,
      "type": "mcq",
      "question": "Which trio correctly states the maximum statutory plot coverage ratios for low-, medium-, and high-density residential areas respectively?",
      "options": [
        "25%, 35%, and 45%",
        "35%, 45%, and 50%",
        "40%, 55%, and 75%",
        "30%, 50%, and 65%"
      ],
      "correct": "35%, 45%, and 50%",
      "difficulty": "easy",
      "explanation": "Statutory plot coverage caps preserve light, air circulation, and green space: low-density residential zones are capped at 35%, medium-density at 45%, and high-density at 50%.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 2: Urban and Rural Environments, Housing, Food, Water and Sanitation",
          "page": "Section 2.2",
          "excerpt": "Low-Density: 35%; Medium-Density: 45%; High-Density: 50%.",
          "url": "https://drive.google.com/file/d/1itSUpuH6iMNrq267oojwy1DyiFCNRpvX/view"
        }
      ]
    },
    {
      "id": 6,
      "type": "mcq",
      "question": "During building plan vetting, which setback distances must an Environmental Health Officer enforce for the main facade and the perimeter fence?",
      "options": [
        "Main facade 3.0 m from boundary fence; boundary fence 0.5 m from public stormwater drain",
        "Main facade 6.0 m from boundary fence; boundary fence 1.2 m from public stormwater drain",
        "Main facade 1.2 m from boundary fence; boundary fence 6.0 m from public stormwater drain",
        "Main facade 9.0 m from boundary fence; boundary fence 3.0 m from public stormwater drain"
      ],
      "correct": "Main facade 6.0 m from boundary fence; boundary fence 1.2 m from public stormwater drain",
      "difficulty": "medium",
      "explanation": "The main building facade requires at least a 6.0 m setback from the property boundary fence, and the fence itself must sit at least 1.2 m from public stormwater drains so municipal crews can maintain drainage channels.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 2: Urban and Rural Environments, Housing, Food, Water and Sanitation",
          "page": "Section 2.2",
          "excerpt": "The main building facade must maintain a setback of at least 6.0 meters from the property boundary fence. The perimeter boundary fence itself must maintain a minimum distance of 1.2 meters from public stormwater drains.",
          "url": "https://drive.google.com/file/d/1itSUpuH6iMNrq267oojwy1DyiFCNRpvX/view"
        }
      ]
    },
    {
      "id": 7,
      "type": "german",
      "question": "In tropical climates, statutory building codes require a minimum floor-to-ceiling height of ______ meters (9.0 to 10.0 feet).",
      "correct": "2.7",
      "acceptedAnswers": ["2.7 m", "2.7 meters"],
      "hint": "Decimal height between 2 and 3 meters",
      "difficulty": "medium",
      "explanation": "A minimum ceiling height of 2.7 m (9.0 to 10.0 ft) helps sustain 500 to 1,000 cubic feet of air volume per occupant, lowering thermal stress and airborne pathogen concentration.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 2: Urban and Rural Environments, Housing, Food, Water and Sanitation",
          "page": "Section 2.2",
          "excerpt": "Floor-to-ceiling height must measure at least 2.7 meters (9.0 to 10.0 feet) in tropical climates to maintain a minimum air volume of 500 to 1,000 cubic feet per occupant.",
          "url": "https://drive.google.com/file/d/1itSUpuH6iMNrq267oojwy1DyiFCNRpvX/view"
        }
      ]
    },
    {
      "id": 8,
      "type": "mcq",
      "question": "Which combination satisfies the statutory room dimensions and combined doors-plus-windows ventilation standard for a dual-occupancy living room?",
      "options": [
        "Floor area 80 sq ft, width 1.8 m, combined doors and windows equal to one-eighth of floor area",
        "Floor area 120 sq ft (12 m²), minimum width 2.4 m, combined doors and windows at least two-fifths of floor area",
        "Floor area 100 sq ft (10 m²), minimum width 2.0 m, daylight factor below 1% across the whole room",
        "Floor area 110 sq ft (11 m²), minimum width 1.5 m, windows only equal to one-tenth of floor area"
      ],
      "correct": "Floor area 120 sq ft (12 m²), minimum width 2.4 m, combined doors and windows at least two-fifths of floor area",
      "difficulty": "medium",
      "explanation": "Dual-occupancy habitable rooms need at least 120 sq ft (12 m²); single occupancy needs 100 sq ft; minimum width is 2.4 m. Window openings alone must be >= 1/8 of floor area, combined doors and windows >= 2/5, and daylight factor > 1% over at least half the floor area.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 2: Urban and Rural Environments, Housing, Food, Water and Sanitation",
          "page": "Section 2.2",
          "excerpt": "Minimum floor area of 120 square feet (12 square meters) for dual occupancy, minimum room width 2.4 meters; total combined area of doors and windows must equal at least two-fifths of the total floor space.",
          "url": "https://drive.google.com/file/d/1itSUpuH6iMNrq267oojwy1DyiFCNRpvX/view"
        }
      ]
    },
    {
      "id": 9,
      "type": "german",
      "question": "To guarantee adequate natural airflow, the aggregate clear opening area of windows alone in a habitable room must equal at least ______ of the floor area.",
      "correct": "1/8",
      "acceptedAnswers": ["one-eighth", "one eighth", "12.5%", "1/8th"],
      "hint": "Fraction (compare with 2/5 combined)",
      "difficulty": "medium",
      "explanation": "Clear window opening area must be at least 1/8 (one-eighth) of the room's total floor area, whereas combined doors and windows must reach at least 2/5 (two-fifths).",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 2: Urban and Rural Environments, Housing, Food, Water and Sanitation",
          "page": "Section 2.2",
          "excerpt": "The aggregate clear opening area of windows in any habitable room must equal at least one-eighth of the total floor area.",
          "url": "https://drive.google.com/file/d/1itSUpuH6iMNrq267oojwy1DyiFCNRpvX/view"
        }
      ]
    },
    {
      "id": 10,
      "type": "mcq",
      "question": "Under the legal Persons-per-Room overcrowding standard, what is the maximum permitted capacity of a 4-room dwelling?",
      "options": [
        "5 persons",
        "7 persons",
        "8 persons",
        "10 persons"
      ],
      "correct": "7 persons",
      "difficulty": "medium",
      "explanation": "The statutory scale permits: 1 room = 2 persons, 2 rooms = 3 persons, 3 rooms = 5 persons, 4 rooms = 7 persons, and 5 or more rooms = 10 persons plus 2 for each extra room.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 2: Urban and Rural Environments, Housing, Food, Water and Sanitation",
          "page": "Section 2.3",
          "excerpt": "1 Room: 2; 2 Rooms: 3; 3 Rooms: 5; 4 Rooms: 7; 5 or more Rooms: 10 (plus 2 persons for each additional room).",
          "url": "https://drive.google.com/file/d/1itSUpuH6iMNrq267oojwy1DyiFCNRpvX/view"
        }
      ]
    },
    {
      "id": 11,
      "type": "mcq",
      "question": "A 2-room apartment houses 2 adults, a 9-month-old infant, and two children aged 4 and 8 years. Under the Persons-per-Room standard, what is its statutory occupancy count and status?",
      "options": [
        "5.0 units, legally overcrowded",
        "4.0 units, legally overcrowded",
        "3.0 units, within the maximum limit of 3 persons",
        "2.5 units, strictly below minimum legal occupancy"
      ],
      "correct": "3.0 units, within the maximum limit of 3 persons",
      "difficulty": "hard",
      "explanation": "Infants under 12 months are excluded (0 units). Children aged 1 to 10 years count as 0.5 unit each (0.5 + 0.5 = 1.0). Adding the 2 adults gives 3.0 units, which equals (does not exceed) the 2-room maximum of 3 persons.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 2: Urban and Rural Environments, Housing, Food, Water and Sanitation",
          "page": "Section 2.3",
          "excerpt": "2 Rooms: Maximum 3 persons. (Note: Infants under 12 months are excluded; children aged 1 to 10 years count as half a unit).",
          "url": "https://drive.google.com/file/d/1itSUpuH6iMNrq267oojwy1DyiFCNRpvX/view"
        }
      ]
    },
    {
      "id": 12,
      "type": "german",
      "question": "Under the Floor Area Standard for overcrowding, any room measuring under ______ square feet has a capacity of 0 persons and is unfit for human habitation.",
      "correct": "50",
      "acceptedAnswers": ["50 sq ft", "50 square feet", "50 sq. ft."],
      "hint": "Lowest square-footage cutoff",
      "difficulty": "hard",
      "explanation": "Floor Area Standard capacities: >=110 sq ft = 2 persons, 90-100 = 1.5, 70-90 = 1, 50-70 = 0.5, and under 50 sq ft = 0 persons (unfit for human habitation).",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 2: Urban and Rural Environments, Housing, Food, Water and Sanitation",
          "page": "Section 2.3",
          "excerpt": "Under 50 sq ft: 0 persons (unfit for human habitation).",
          "url": "https://drive.google.com/file/d/1itSUpuH6iMNrq267oojwy1DyiFCNRpvX/view"
        }
      ]
    },
    {
      "id": 13,
      "type": "mcq",
      "question": "Which trio of contagious dermatological conditions is explicitly linked to direct physical contact in overcrowded dwellings in Lecture 2?",
      "options": [
        "Scabies (Sarcoptes scabiei), tinea capitis (ringworm), and bacterial impetigo",
        "Diphtheria, pertussis, and measles",
        "Botulism, trichinellosis, and aflatoxicosis",
        "Schistosomiasis, guinea worm, and yellow fever"
      ],
      "correct": "Scabies (Sarcoptes scabiei), tinea capitis (ringworm), and bacterial impetigo",
      "difficulty": "hard",
      "explanation": "Direct skin-to-skin contact in cramped quarters accelerates epidemic spread of scabies (Sarcoptes scabiei), tinea capitis/ringworm, and bacterial impetigo. Diphtheria, pertussis, and measles are listed under airborne respiratory illnesses.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 2: Urban and Rural Environments, Housing, Food, Water and Sanitation",
          "page": "Section 2.3",
          "excerpt": "Direct physical contact in cramped quarters promotes epidemic transmission of contagious skin pathogens, including scabies (Sarcoptes scabiei), tinea capitis/ringworm, and bacterial impetigo.",
          "url": "https://drive.google.com/file/d/1itSUpuH6iMNrq267oojwy1DyiFCNRpvX/view"
        }
      ]
    },
    {
      "id": 14,
      "type": "mcq",
      "question": "Residents encroaching on the Olusosun dumpsite face multi-vector exposure. Which matching correctly links the biological vectors and chemical hazards described in Lecture 2?",
      "options": [
        "Rattus norvegicus and Musca domestica amplify Lassa fever and cholera risk; subsurface waste fires emit methane, hydrogen sulfide, CO, and VOCs",
        "Aedes aegypti drives aflatoxin exposure; subsurface fires release primarily pure oxygen and nitrogen",
        "Cyclops copepods transmit tuberculosis; windblown e-waste dust contains mainly calcium carbonate",
        "Taenia solium drives chronic asthma; leachates enrich deep boreholes with beneficial fluoride"
      ],
      "correct": "Rattus norvegicus and Musca domestica amplify Lassa fever and cholera risk; subsurface waste fires emit methane, hydrogen sulfide, CO, and VOCs",
      "difficulty": "hard",
      "explanation": "Lecture 2 lists four Olusosun hazard streams: gaseous emissions (methane, H2S, CO, VOCs), windblown heavy metals from e-waste/industrial dust (Pb, Hg, Cd, As), chemical leachates reaching shallow groundwater, and vectors (Rattus norvegicus, Musca domestica, mosquitoes) raising Lassa fever, cholera, and malaria risk.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 2: Urban and Rural Environments, Housing, Food, Water and Sanitation",
          "page": "Section 1.2",
          "excerpt": "Methane, hydrogen sulfide, carbon monoxide, and volatile organic compounds... rodents (Rattus norvegicus), houseflies (Musca domestica), and mosquitoes, dramatically elevating the risk of Lassa fever, cholera, and malaria epidemics.",
          "url": "https://drive.google.com/file/d/1itSUpuH6iMNrq267oojwy1DyiFCNRpvX/view"
        }
      ]
    },
    {
      "id": 15,
      "type": "mcq",
      "question": "Through which physiological stress mediator does chronic household noise, lack of privacy, and spatial confinement contribute to hypertension and anxiety?",
      "options": [
        "Elevated systemic cortisol levels",
        "Suppressed salivary amylase activity",
        "Acute serum bilirubin elevation",
        "Decreased gastric hydrochloric acid secretion"
      ],
      "correct": "Elevated systemic cortisol levels",
      "difficulty": "hard",
      "explanation": "Persistent environmental noise, lack of privacy, and overcrowding sustain elevated systemic cortisol, promoting sleep deprivation, domestic tension, anxiety, hypertension, and childhood behavioral disorders.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 2: Urban and Rural Environments, Housing, Food, Water and Sanitation",
          "page": "Section 2.3",
          "excerpt": "Chronic noise pollution, lack of personal privacy, and spatial confinement elevate systemic cortisol levels, contributing to sleep deprivation, domestic tension, heightened anxiety, hypertension, and behavioral disorders among children.",
          "url": "https://drive.google.com/file/d/1itSUpuH6iMNrq267oojwy1DyiFCNRpvX/view"
        }
      ]
    }
  ]$json$::jsonb
);

-- ============================================================================
-- MODULE 3: Food Hygiene, Foodborne Pathogens & HACCP System (15 Qs: 10 MCQ + 5 German)
-- ============================================================================
INSERT INTO public.course_sections (course_code, section_title, questions)
VALUES (
  'PHS 303',
  'Module 3: Food Hygiene, Foodborne Pathogens & HACCP System',
  $json$[
    {
      "id": 1,
      "type": "mcq",
      "question": "What defines the fundamental difference between a foodborne infection and a foodborne intoxication?",
      "options": [
        "Food infections always occur within 1 hour of eating, whereas intoxications take several weeks to appear",
        "Food infections involve ingesting live pathogens that multiply in the host, whereas intoxications result from ingesting pre-formed toxins or chemical poisons",
        "Food infections originate only from moldy grains, whereas intoxications occur only from raw poultry",
        "Food intoxications require active viral replication in human hepatocytes before symptoms start"
      ],
      "correct": "Food infections involve ingesting live pathogens that multiply in the host, whereas intoxications result from ingesting pre-formed toxins or chemical poisons",
      "difficulty": "easy",
      "explanation": "In food infections (such as Salmonella, EHEC O157:H7, Campylobacter, Norovirus), live microorganisms enter the body and multiply. In food intoxications (such as Clostridium botulinum, Staphylococcus aureus enterotoxin, and aflatoxins), the harmful pre-formed toxin or chemical poison is already present in the food.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 2: Urban and Rural Environments, Housing, Food, Water and Sanitation",
          "page": "Section 3.2",
          "excerpt": "Foodborne diseases are categorized into food infections (ingestion of food containing live pathogenic microorganisms that multiply within the host) and food intoxications (ingestion of pre-formed bacterial or fungal toxins, or chemical poisons).",
          "url": "https://drive.google.com/file/d/1itSUpuH6iMNrq267oojwy1DyiFCNRpvX/view"
        }
      ]
    },
    {
      "id": 2,
      "type": "german",
      "question": "Hepatotoxic aflatoxins found on moldy peanuts and improperly stored grains are produced by the fungus Aspergillus ______.",
      "correct": "flavus",
      "acceptedAnswers": ["Aspergillus flavus"],
      "hint": "Species epithet starting with F",
      "difficulty": "easy",
      "explanation": "Aflatoxins elaborated by Aspergillus flavus on damp, moldy peanuts and grains cause acute hepatic necrosis and chronic hepatocellular carcinoma.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 2: Urban and Rural Environments, Housing, Food, Water and Sanitation",
          "page": "Section 3.2",
          "excerpt": "Aflatoxins (Aspergillus flavus)... Moldy peanuts, improperly stored grains... Acute hepatic necrosis, chronic hepatocellular carcinoma.",
          "url": "https://drive.google.com/file/d/1itSUpuH6iMNrq267oojwy1DyiFCNRpvX/view"
        }
      ]
    },
    {
      "id": 3,
      "type": "mcq",
      "question": "Which contamination hazard is characteristic of the primary production (farm) stage along the farm-to-table food chain?",
      "options": [
        "Storing cooked rice uncovered on a bukateria display counter inside the danger zone",
        "Using untreated human excreta or sewage-polluted water to irrigate crops and misusing veterinary antibiotics",
        "Improperly thawing frozen poultry inside a household kitchen sink",
        "Cross-contaminating ready-to-eat salads on a soiled domestic cutting board"
      ],
      "correct": "Using untreated human excreta or sewage-polluted water to irrigate crops and misusing veterinary antibiotics",
      "difficulty": "easy",
      "explanation": "Primary production hazards occur on the farm: untreated excreta or sewage irrigation, indiscriminate pesticide/herbicide/fungicide use, and non-therapeutic veterinary antibiotics or synthetic growth hormones leaving residues in meat and milk.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 2: Urban and Rural Environments, Housing, Food, Water and Sanitation",
          "page": "Section 3.1",
          "excerpt": "Primary Production (Farm Level): Use of untreated human excreta or sewage-polluted irrigation water to fertilize crops; indiscriminate application of chemical pesticides; non-therapeutic veterinary antibiotics.",
          "url": "https://drive.google.com/file/d/1itSUpuH6iMNrq267oojwy1DyiFCNRpvX/view"
        }
      ]
    },
    {
      "id": 4,
      "type": "german",
      "question": "Lassa virus contaminates gari, rice, and dried yam flour through the urine or faeces of the multimammate rat, Mastomys ______.",
      "correct": "natalensis",
      "acceptedAnswers": ["Mastomys natalensis"],
      "hint": "Species epithet starting with N",
      "difficulty": "easy",
      "explanation": "Mastomys natalensis is the zoonotic rodent reservoir of Lassa virus; dried grains and tubers exposed to its urine or droppings transmit Lassa fever, which can progress to multi-organ dysfunction and capillary leak syndrome.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 2: Urban and Rural Environments, Housing, Food, Water and Sanitation",
          "page": "Section 3.2",
          "excerpt": "Gari, rice, and dried yam flour contaminated by urine or faeces of the multimammate rat (Mastomys natalensis).",
          "url": "https://drive.google.com/file/d/1itSUpuH6iMNrq267oojwy1DyiFCNRpvX/view"
        }
      ]
    },
    {
      "id": 5,
      "type": "mcq",
      "question": "Which group of foods is the primary vehicle for Salmonella enteritidis and Salmonella typhimurium infections?",
      "options": [
        "Improperly canned low-acid vegetables and home preserves",
        "Raw poultry, unpasteurized eggs, and contaminated dairy products",
        "Raw shellfish harvested from sewage-polluted estuaries only",
        "Moldy stored groundnuts and damp maize cobs"
      ],
      "correct": "Raw poultry, unpasteurized eggs, and contaminated dairy products",
      "difficulty": "easy",
      "explanation": "Salmonellosis (acute gastroenteritis, fever, abdominal cramps, diarrhea) is characteristically transmitted by raw poultry, unpasteurized eggs, and contaminated dairy products.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 2: Urban and Rural Environments, Housing, Food, Water and Sanitation",
          "page": "Section 3.2",
          "excerpt": "Salmonella enteritidis; Salmonella typhimurium: Raw poultry, unpasteurized eggs, contaminated dairy products.",
          "url": "https://drive.google.com/file/d/1itSUpuH6iMNrq267oojwy1DyiFCNRpvX/view"
        }
      ]
    },
    {
      "id": 6,
      "type": "mcq",
      "question": "A patient develops diplopia, dysphagia, and descending flaccid paralysis after eating home-canned low-acid beans, whereas another develops vomiting 3 hours after eating cream-filled pastry left warm. Which pathogens explain these two intoxications?",
      "options": [
        "Clostridium botulinum for the canned beans; Staphylococcus aureus for the cream-filled pastry",
        "Staphylococcus aureus for the canned beans; Campylobacter jejuni for the cream-filled pastry",
        "Norovirus for the canned beans; Shigella dysenteriae for the cream-filled pastry",
        "Trichinella spiralis for the canned beans; Taenia saginata for the cream-filled pastry"
      ],
      "correct": "Clostridium botulinum for the canned beans; Staphylococcus aureus for the cream-filled pastry",
      "difficulty": "medium",
      "explanation": "Clostridium botulinum thrives anaerobically in improperly canned low-acid foods and elaborates a neurotoxin causing diplopia, dysphagia, and descending flaccid paralysis. Staphylococcus aureus produces a heat-stable enterotoxin causing rapid-onset (1 to 6 hours) severe vomiting and diarrhea.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 2: Urban and Rural Environments, Housing, Food, Water and Sanitation",
          "page": "Section 3.2",
          "excerpt": "Clostridium botulinum: neurotoxin-induced diplopia, dysphagia, and descending flaccid paralysis. Staphylococcus aureus: heat-stable enterotoxin causes rapid-onset (1-6 hours) severe vomiting and diarrhea.",
          "url": "https://drive.google.com/file/d/1itSUpuH6iMNrq267oojwy1DyiFCNRpvX/view"
        }
      ]
    },
    {
      "id": 7,
      "type": "german",
      "question": "Enterohemorrhagic E. coli (EHEC O157:H7) from undercooked ground beef causes hemorrhagic colitis and can complicate into Hemolytic Uremic ______.",
      "correct": "Syndrome",
      "acceptedAnswers": ["HUS", "hemolytic uremic syndrome"],
      "hint": "Final word of HUS",
      "difficulty": "medium",
      "explanation": "EHEC O157:H7 (linked to undercooked ground beef, unpasteurized juice, and raw sprouts) causes severe bloody diarrhea (hemorrhagic colitis) and Hemolytic Uremic Syndrome (HUS).",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 2: Urban and Rural Environments, Housing, Food, Water and Sanitation",
          "page": "Section 3.2",
          "excerpt": "Enterohemorrhagic E. coli (EHEC O157:H7)... Hemorrhagic colitis, severe bloody diarrhea, and Hemolytic Uremic Syndrome (HUS).",
          "url": "https://drive.google.com/file/d/1itSUpuH6iMNrq267oojwy1DyiFCNRpvX/view"
        }
      ]
    },
    {
      "id": 8,
      "type": "mcq",
      "question": "Which sequence places the first five core principles of the HACCP system in their correct operational order?",
      "options": [
        "Determine CCPs, Hazard Analysis, Monitoring, Critical Limits, Corrective Actions",
        "Hazard Analysis, Determine CCPs, Establish Critical Limits, Establish Monitoring Procedures, Establish Corrective Actions",
        "Establish Critical Limits, Hazard Analysis, Verification, Determine CCPs, Record-Keeping",
        "Monitoring, Verification, Hazard Analysis, Establish Critical Limits, Determine CCPs"
      ],
      "correct": "Hazard Analysis, Determine CCPs, Establish Critical Limits, Establish Monitoring Procedures, Establish Corrective Actions",
      "difficulty": "medium",
      "explanation": "The seven sequential HACCP principles are: (1) Hazard Analysis, (2) Determine Critical Control Points (CCPs), (3) Establish Critical Limits, (4) Monitoring Procedures, (5) Corrective Actions, (6) Verification Procedures, and (7) Record-Keeping and Documentation.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 2: Urban and Rural Environments, Housing, Food, Water and Sanitation",
          "page": "Section 3.3",
          "excerpt": "The seven core principles of HACCP are executed sequentially: 1. Hazard Analysis, 2. CCPs, 3. Critical Limits, 4. Monitoring, 5. Corrective Actions, 6. Verification, 7. Record-Keeping.",
          "url": "https://drive.google.com/file/d/1itSUpuH6iMNrq267oojwy1DyiFCNRpvX/view"
        }
      ]
    },
    {
      "id": 9,
      "type": "german",
      "question": "In the HACCP Critical Limits example cited in PHS 303 Lecture 2, food must be cooked to a core temperature of at least ______ °C for 15 seconds.",
      "correct": "74",
      "acceptedAnswers": ["74°C", "74 C", "74 degrees", "74°C for 15 seconds"],
      "hint": "Two-digit Celsius limit (higher than WHO's 70°C)",
      "difficulty": "medium",
      "explanation": "Lecture 2 gives a HACCP critical limit example of cooking to at least 74°C core temperature for 15 seconds (and chilling to 4°C or below). Note the separate WHO Five Keys general guideline specifies at least 70°C.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 2: Urban and Rural Environments, Housing, Food, Water and Sanitation",
          "page": "Section 3.3",
          "excerpt": "For example, food should be cooked to a core temperature of at least 74°C for 15 seconds, while chilled food should be stored at 4°C or below.",
          "url": "https://drive.google.com/file/d/1itSUpuH6iMNrq267oojwy1DyiFCNRpvX/view"
        }
      ]
    },
    {
      "id": 10,
      "type": "mcq",
      "question": "Which screening schedule and diagnostic panel are mandated for commercial food handlers to prevent asymptomatic carriers from contaminating public food?",
      "options": [
        "Pre-employment and routine annual exams including chest X-ray (TB), stool cultures (Salmonella, Shigella, ova), and blood serology",
        "One-time lifetime screening consisting only of visual skin inspection and height measurement",
        "Five-yearly dental X-rays and audiometry testing with no stool examination required",
        "Screening only after a customer submits a verified laboratory complaint to the municipal court"
      ],
      "correct": "Pre-employment and routine annual exams including chest X-ray (TB), stool cultures (Salmonella, Shigella, ova), and blood serology",
      "difficulty": "medium",
      "explanation": "Public health legislation requires pre-employment and routine annual certification of food handlers with chest X-ray for tuberculosis, stool cultures for Salmonella, Shigella, and parasitic ova, plus blood serology.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 2: Urban and Rural Environments, Housing, Food, Water and Sanitation",
          "page": "Section 3.4",
          "excerpt": "Compulsory pre-employment and routine annual medical examinations. Screening includes chest X-rays (tuberculosis), stool cultures (Salmonella, Shigella, parasitic ova), and blood serology.",
          "url": "https://drive.google.com/file/d/1itSUpuH6iMNrq267oojwy1DyiFCNRpvX/view"
        }
      ]
    },
    {
      "id": 11,
      "type": "mcq",
      "question": "A patient consuming undercooked pork develops muscle pain (myositis) and periorbital edema, while another patient eating undercooked pork develops seizures from neurocysticercosis. Which two helminths match these syndromes?",
      "options": [
        "Trichinella spiralis causes myositis and periorbital edema; Taenia solium causes neurocysticercosis",
        "Taenia saginata causes myositis and periorbital edema; Trichinella spiralis causes neurocysticercosis",
        "Ascaris lumbricoides causes myositis and periorbital edema; Taenia saginata causes neurocysticercosis",
        "Dracunculus medinensis causes myositis and periorbital edema; Taenia solium causes botulism"
      ],
      "correct": "Trichinella spiralis causes myositis and periorbital edema; Taenia solium causes neurocysticercosis",
      "difficulty": "hard",
      "explanation": "Taenia solium (pork tapeworm) causes taeniasis and human cysticercosis including neurocysticercosis; Taenia saginata is the beef tapeworm; Trichinella spiralis in undercooked pork causes trichinellosis characterized by myositis and periorbital edema.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 2: Urban and Rural Environments, Housing, Food, Water and Sanitation",
          "page": "Section 3.2",
          "excerpt": "Taenia saginata (beef tapeworm); Taenia solium (pork tapeworm); Trichinella spiralis... Taeniasis, human cysticercosis (including neurocysticercosis), and trichinellosis (myositis and periorbital edema).",
          "url": "https://drive.google.com/file/d/1itSUpuH6iMNrq267oojwy1DyiFCNRpvX/view"
        }
      ]
    },
    {
      "id": 12,
      "type": "german",
      "question": "Under the WHO Five Keys to Safer Food, cooked or perishable food should not sit inside the temperature danger zone (10°C to 60°C) for more than ______ hours.",
      "correct": "2",
      "acceptedAnswers": ["two", "2 hours", "two hours", "2 hrs"],
      "hint": "Single-digit hour limit",
      "difficulty": "hard",
      "explanation": "Rapid bacterial multiplication occurs in the temperature danger zone (10°C to 60°C as cited in Lecture 2). Keep foods refrigerated below 5°C or held hot above 60°C, and never leave perishables in the danger zone past 2 hours.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 2: Urban and Rural Environments, Housing, Food, Water and Sanitation",
          "page": "Section 3.4",
          "excerpt": "Avoid leaving cooked or perishable foods at room temperature within the temperature danger zone (10°C-60°C) for more than two hours... below 5°C and keep hot foods above 60°C.",
          "url": "https://drive.google.com/file/d/1itSUpuH6iMNrq267oojwy1DyiFCNRpvX/view"
        }
      ]
    },
    {
      "id": 13,
      "type": "mcq",
      "question": "In a poultry plant running HACCP, a thermometer probe reveals cooked chicken reached only 68°C, so the supervisor immediately sends the batch back for re-cooking and logs the incident. Later that month, a QA auditor calibrates the thermometers and conducts microbial testing on finished batches. Which two HACCP principles are illustrated?",
      "options": [
        "Hazard Analysis for re-cooking; Determine CCPs for the monthly audit",
        "Corrective Actions for re-cooking the failed batch; Verification Procedures for calibration and microbial testing",
        "Record-Keeping for re-cooking the failed batch; Critical Limits for the monthly audit",
        "Verification Procedures for re-cooking the failed batch; Hazard Analysis for the monthly audit"
      ],
      "correct": "Corrective Actions for re-cooking the failed batch; Verification Procedures for calibration and microbial testing",
      "difficulty": "hard",
      "explanation": "Monitoring detects a deviation from a critical limit. Executing pre-determined steps when deviation occurs (re-cooking or isolating/destroying the batch) is Principle 5: Corrective Actions. Secondary audits, instrument calibration, and microbial testing of finished goods constitute Principle 6: Verification.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 2: Urban and Rural Environments, Housing, Food, Water and Sanitation",
          "page": "Section 3.3",
          "excerpt": "Corrective Actions: re-cooking product batches that failed temperature thresholds... Verification Procedures: secondary audits, calibration of testing instruments, microbial testing of finished products.",
          "url": "https://drive.google.com/file/d/1itSUpuH6iMNrq267oojwy1DyiFCNRpvX/view"
        }
      ]
    },
    {
      "id": 14,
      "type": "mcq",
      "question": "Which statement correctly contrasts the exact numerical temperature thresholds stated in Section 3.3 (HACCP) versus Section 3.4 (WHO Five Keys) of Lecture 2?",
      "options": [
        "HACCP cites >= 74°C for 15s and <= 4°C chilling; WHO Five Keys cites >= 70°C cooking, < 5°C cold storage, and > 60°C hot holding",
        "HACCP cites >= 60°C for 15s and <= 10°C chilling; WHO Five Keys cites >= 85°C cooking and < 0°C cold storage",
        "Both sections cite identical numbers of >= 74°C for cooking and < 5°C for cold storage across all foods",
        "HACCP omits thermal cooking limits completely and regulates only metal detector calibration"
      ],
      "correct": "HACCP cites >= 74°C for 15s and <= 4°C chilling; WHO Five Keys cites >= 70°C cooking, < 5°C cold storage, and > 60°C hot holding",
      "difficulty": "hard",
      "explanation": "Exam traps often mix the two sections. Section 3.3 uses >= 74°C for 15 seconds and <= 4°C chilling as an industrial HACCP critical limit example, while Section 3.4 states the WHO Five Keys benchmarks: >= 70°C cooking, < 5°C refrigeration, > 60°C hot holding, and a 10°C to 60°C danger zone.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 2: Urban and Rural Environments, Housing, Food, Water and Sanitation",
          "page": "Sections 3.3 and 3.4",
          "excerpt": "Core temperature of at least 74°C for 15 seconds, chilled at 4°C or below... WHO Five Keys: at least 70°C... below 5°C and keep hot foods above 60°C.",
          "url": "https://drive.google.com/file/d/1itSUpuH6iMNrq267oojwy1DyiFCNRpvX/view"
        }
      ]
    },
    {
      "id": 15,
      "type": "mcq",
      "question": "Raw shellfish harvested from sewage-polluted coastal waters and unwashed produce are primary vehicles for which viral foodborne agents and clinical illnesses?",
      "options": [
        "Norovirus (gastroenteritis) and Hepatitis A and E viruses (acute infectious hepatitis with jaundice)",
        "Lassa virus (capillary leak) and Clostridium botulinum (flaccid paralysis)",
        "Campylobacter jejuni (dysentery) and Aspergillus flavus (hepatocellular carcinoma)",
        "Rotavirus (bone deformities) and Salmonella enteritidis (descending paralysis)"
      ],
      "correct": "Norovirus (gastroenteritis) and Hepatitis A and E viruses (acute infectious hepatitis with jaundice)",
      "difficulty": "hard",
      "explanation": "Filter-feeding shellfish grown in sewage-polluted waters concentrate enteric viruses. Norovirus (Norwalk agent) triggers viral gastroenteritis, while Hepatitis A and E viruses cause acute infectious hepatitis presenting with jaundice and liver dysfunction.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 2: Urban and Rural Environments, Housing, Food, Water and Sanitation",
          "page": "Section 3.2",
          "excerpt": "Norovirus (Norwalk agent); Hepatitis A and E viruses: Raw shellfish harvested from sewage-polluted waters and unwashed produce; viral gastroenteritis and acute infectious hepatitis.",
          "url": "https://drive.google.com/file/d/1itSUpuH6iMNrq267oojwy1DyiFCNRpvX/view"
        }
      ]
    }
  ]$json$::jsonb
);

-- ============================================================================
-- MODULE 4: Water Quality, Treatment, F-Diagram, Sanitation & Sewage (15 Qs: 10 MCQ + 5 German)
-- ============================================================================
INSERT INTO public.course_sections (course_code, section_title, questions)
VALUES (
  'PHS 303',
  'Module 4: Water Quality, Treatment, F-Diagram, Sanitation & Sewage',
  $json$[
    {
      "id": 1,
      "type": "mcq",
      "question": "Which comparison accurately describes the chemical and microbiological profiles of rainwater, deep groundwater, and surface water?",
      "options": [
        "Rainwater is hard and heavily turbid; surface water is sterile; deep groundwater is soft and slightly acidic",
        "Rainwater is soft and slightly acidic; deep groundwater is low-turbidity but often hard with dissolved minerals; surface water is most polluted",
        "Deep groundwater has the highest faecal contamination; rainwater carries high calcium carbonate hardness",
        "Surface water is naturally free of organic load because sunlight kills all bacteria within minutes"
      ],
      "correct": "Rainwater is soft and slightly acidic; deep groundwater is low-turbidity but often hard with dissolved minerals; surface water is most polluted",
      "difficulty": "easy",
      "explanation": "Rainwater is soft, low in mineral salts, and slightly acidic from dissolved atmospheric CO2 (though roofs add dust/bird droppings). Deep groundwater is filtered through soil so it is clear and low in pathogens, yet often hard (Ca/Mg carbonates, Fe, Mn, F, nitrates). Surface water is the most accessible and most polluted.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 2: Urban and Rural Environments, Housing, Food, Water and Sanitation",
          "page": "Section 4.1",
          "excerpt": "Rainwater is naturally soft, low in dissolved mineral salts, slightly acidic... groundwater exhibits high mineral hardness... Surface waters represent the most accessible but most heavily polluted water sources.",
          "url": "https://drive.google.com/file/d/1itSUpuH6iMNrq267oojwy1DyiFCNRpvX/view"
        }
      ]
    },
    {
      "id": 2,
      "type": "german",
      "question": "Safe, potable drinking water should be clear, odourless, and exhibit very low turbidity of less than ______ NTU.",
      "correct": "0.5",
      "acceptedAnswers": ["0.5 NTU", "0.5NTU"],
      "hint": "Decimal threshold below 1 NTU",
      "difficulty": "easy",
      "explanation": "Physical quality standards require potable water to have very low turbidity (less than 0.5 NTU), indicating minimal suspended particles that could shield pathogens from disinfectants.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 2: Urban and Rural Environments, Housing, Food, Water and Sanitation",
          "page": "Section 4.2",
          "excerpt": "It should also have very low turbidity (less than 0.5 NTU), meaning it should contain little or no suspended particles.",
          "url": "https://drive.google.com/file/d/1itSUpuH6iMNrq267oojwy1DyiFCNRpvX/view"
        }
      ]
    },
    {
      "id": 3,
      "type": "mcq",
      "question": "Which set of chemical and biological measurements fulfills the potable water standards listed in PHS 303 Lecture 2?",
      "options": [
        "pH 6.5 to 8.5, TDS below 500 mg/L, and zero detectable E. coli per 100 mL sample",
        "pH 4.5 to 6.0, TDS below 1,500 mg/L, and up to 10 E. coli per 100 mL sample",
        "pH 7.0 to 10.5, TDS below 2,000 mg/L, and zero E. coli per 1 mL sample",
        "pH 5.5 to 7.0, TDS below 100 mg/L, and fewer than 5 helminth ova per 100 mL sample"
      ],
      "correct": "pH 6.5 to 8.5, TDS below 500 mg/L, and zero detectable E. coli per 100 mL sample",
      "difficulty": "easy",
      "explanation": "Potable water must have pH 6.5 to 8.5, TDS < 500 mg/L, absence of harmful heavy metals (Pb, As, Cd, Hg) or pesticides, and zero detectable faecal indicator bacteria (E. coli) in a 100 mL sample.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 2: Urban and Rural Environments, Housing, Food, Water and Sanitation",
          "page": "Section 4.2",
          "excerpt": "pH between 6.5 and 8.5... TDS below 500 mg/L... no detectable faecal indicator bacteria, particularly E. coli, in a 100 mL water sample.",
          "url": "https://drive.google.com/file/d/1itSUpuH6iMNrq267oojwy1DyiFCNRpvX/view"
        }
      ]
    },
    {
      "id": 4,
      "type": "german",
      "question": "Straining drinking water through tightly woven cotton cloth removes copepods, which serve as the vector for Guinea worm, scientifically called Dracunculus ______.",
      "correct": "medinensis",
      "acceptedAnswers": ["Dracunculus medinensis"],
      "hint": "Species epithet starting with M",
      "difficulty": "easy",
      "explanation": "Tightly woven cloth filters trap suspended debris and copepod crustaceans carrying Dracunculus medinensis larvae, preventing Guinea worm transmission at household level.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 2: Urban and Rural Environments, Housing, Food, Water and Sanitation",
          "page": "Section 4.3",
          "excerpt": "Straining water through clean, tightly woven cotton cloths removes large debris, copepods (vector for Dracunculus medinensis / Guinea worm), and suspended solids.",
          "url": "https://drive.google.com/file/d/1itSUpuH6iMNrq267oojwy1DyiFCNRpvX/view"
        }
      ]
    },
    {
      "id": 5,
      "type": "mcq",
      "question": "Which list names all five transmission pathways represented on the F-Diagram for faecal-oral diseases?",
      "options": [
        "Fingers, Flies, Fields, Fluids, and Food",
        "Fingers, Fleas, Forests, Fumes, and Food",
        "Feet, Flies, Filters, Fluids, and Fomites",
        "Fingers, Fog, Fields, Fuels, and Food"
      ],
      "correct": "Fingers, Flies, Fields, Fluids, and Food",
      "difficulty": "easy",
      "explanation": "Pathogens shed in human faeces travel to a new host along five F pathways: Fingers (unwashed hands), Flies (Musca domestica), Fields (contaminated soil), Fluids (polluted water), and Food.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 2: Urban and Rural Environments, Housing, Food, Water and Sanitation",
          "page": "Section 5.1",
          "excerpt": "Pathogens originating in faeces travel along five main pathways to infect a new host: Fingers, Flies, Fields, Fluids, Food.",
          "url": "https://drive.google.com/file/d/1itSUpuH6iMNrq267oojwy1DyiFCNRpvX/view"
        }
      ]
    },
    {
      "id": 6,
      "type": "mcq",
      "question": "Which pairing accurately matches a household Point-of-Use (PoU) water treatment method with its key mechanism or quantitative performance?",
      "options": [
        "Alum or crushed Moringa oleifera seeds neutralize negative clay charges, reducing turbidity by 80% to 99%",
        "WaterGuard (sodium hypochlorite) requires 3 hours of standing time before safe drinking",
        "Rolling boiling must continue for at least 15 minutes to destroy vegetative bacteria",
        "Wide-mouth open buckets with shared dipping cups are recommended for safe post-treatment storage"
      ],
      "correct": "Alum or crushed Moringa oleifera seeds neutralize negative clay charges, reducing turbidity by 80% to 99%",
      "difficulty": "medium",
      "explanation": "Coagulants (alum, Moringa oleifera, cactus extract) achieve 80% to 99% turbidity removal. WaterGuard stands for 30 minutes (not 3 hours), rolling boil lasts 1 to 3 minutes, and safe storage uses a narrow-neck, tightly capped, opaque vessel with a spigot.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 2: Urban and Rural Environments, Housing, Food, Water and Sanitation",
          "page": "Section 4.3",
          "excerpt": "Coagulants neutralize negative surface charges on suspended clay particles... achieving an 80% to 99% reduction in turbidity.",
          "url": "https://drive.google.com/file/d/1itSUpuH6iMNrq267oojwy1DyiFCNRpvX/view"
        }
      ]
    },
    {
      "id": 7,
      "type": "german",
      "question": "Both household chlorination and municipal disinfection target a free residual chlorine concentration of ______ mg/L to guard against re-contamination.",
      "correct": "0.2-0.5",
      "acceptedAnswers": ["0.2 to 0.5", "0.2-0.5 mg/L", "0.2 to 0.5 mg/L", "0.2 - 0.5", "0.2-0.5mg/L"],
      "hint": "Range between zero and one mg/L",
      "difficulty": "medium",
      "explanation": "Maintaining 0.2 to 0.5 mg/L of free residual chlorine protects treated water against microbial re-contamination during storage and movement through distribution pipes.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 2: Urban and Rural Environments, Housing, Food, Water and Sanitation",
          "page": "Sections 4.3 and 4.4",
          "excerpt": "Maintain a free residual chlorine level of approximately 0.2-0.5 mg/L in the treated water.",
          "url": "https://drive.google.com/file/d/1itSUpuH6iMNrq267oojwy1DyiFCNRpvX/view"
        }
      ]
    },
    {
      "id": 8,
      "type": "mcq",
      "question": "In a municipal surface water treatment plant, what is the specific function of the aeration step placed between screening and coagulation?",
      "options": [
        "It supplies compressed chlorine gas to maintain a free residual of 0.2 to 0.5 mg/L in mains",
        "It strips unpleasant gases like H2S and CO2 and oxidizes dissolved iron and manganese into filterable solids",
        "It settles 90% to 95% of heavy inorganic flocs onto the clarifier floor over 3 hours",
        "It adsorbs trace synthetic pesticides through granular activated carbon beds"
      ],
      "correct": "It strips unpleasant gases like H2S and CO2 and oxidizes dissolved iron and manganese into filterable solids",
      "difficulty": "medium",
      "explanation": "Aeration increases dissolved oxygen by spraying or cascading water over steps, stripping odor/taste gases (H2S, CO2) and oxidizing soluble iron and manganese into solid precipitates removed during subsequent filtration.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 2: Urban and Rural Environments, Housing, Food, Water and Sanitation",
          "page": "Section 4.4",
          "excerpt": "Aeration helps to remove unpleasant gases, such as hydrogen sulphide (H2S) and carbon dioxide (CO2). It also helps to convert dissolved iron and manganese into solid particles that can be removed through filtration.",
          "url": "https://drive.google.com/file/d/1itSUpuH6iMNrq267oojwy1DyiFCNRpvX/view"
        }
      ]
    },
    {
      "id": 9,
      "type": "german",
      "question": "When chlorine dissolves in water during municipal disinfection, it forms ______ acid (HOCl), which destroys harmful microorganisms.",
      "correct": "Hypochlorous",
      "acceptedAnswers": ["hypochlorous acid"],
      "hint": "Word preceding 'acid' for HOCl",
      "difficulty": "medium",
      "explanation": "Dissolved chlorine yields hypochlorous acid (HOCl), the primary active disinfecting species that damages microbial cells and disrupts vital cellular processes.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 2: Urban and Rural Environments, Housing, Food, Water and Sanitation",
          "page": "Section 4.4",
          "excerpt": "When chlorine dissolves in water, it forms hypochlorous acid (HOCl), which helps to kill or inactivate disease-causing bacteria and other microorganisms.",
          "url": "https://drive.google.com/file/d/1itSUpuH6iMNrq267oojwy1DyiFCNRpvX/view"
        }
      ]
    },
    {
      "id": 10,
      "type": "mcq",
      "question": "How does the WHO Water Safety Plan (WSP) framework shift drinking water quality assurance, and what are its five operational stages in order?",
      "options": [
        "It replaces end-product testing only with catchment-to-tap risk management: System Assessment, Operational Monitoring, Management & Communication, Supporting Programs, and System Verification & Audit",
        "It relies solely on monthly tap E. coli sampling after complaints: Sampling, Boiling, Distribution, Auditing, and Licensing",
        "It covers only chemical coagulation inside treatment plants: Screening, Aeration, Flocculation, Settling, and Chlorination",
        "It separates water testing from staff training: Audit, Emergency Response, Legislation, Enforcement, and Tariff Billing"
      ],
      "correct": "It replaces end-product testing only with catchment-to-tap risk management: System Assessment, Operational Monitoring, Management & Communication, Supporting Programs, and System Verification & Audit",
      "difficulty": "medium",
      "explanation": "The WHO WSP applies proactive risk assessment and risk management from catchment source to consumer tap across five stages: System Assessment, Operational Monitoring, Management & Communication (SOPs), Supporting Programs, and System Verification & Audit.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 2: Urban and Rural Environments, Housing, Food, Water and Sanitation",
          "page": "Section 4.5",
          "excerpt": "System Assessment, Operational Monitoring, Management and Communication Procedures, Supporting Programs, System Verification and Audit.",
          "url": "https://drive.google.com/file/d/1itSUpuH6iMNrq267oojwy1DyiFCNRpvX/view"
        }
      ]
    },
    {
      "id": 11,
      "type": "mcq",
      "question": "On the F-Diagram, which pairing correctly separates a primary sanitary barrier from a secondary sanitary barrier?",
      "options": [
        "Primary: handwashing with soap after defecation; Secondary: building a sealed sewerage network",
        "Primary: sanitary latrines preventing faeces from entering the environment; Secondary: boiling water and covering food to block pathogen ingestion",
        "Primary: chlorinating stored drinking water; Secondary: constructing lined pit enclosures",
        "Primary: washing raw vegetables; Secondary: burying excreta in watertight septic tanks"
      ],
      "correct": "Primary: sanitary latrines preventing faeces from entering the environment; Secondary: boiling water and covering food to block pathogen ingestion",
      "difficulty": "hard",
      "explanation": "Primary barriers stop human faeces from entering the environment (sanitary latrines, pit enclosures, sealed sewerage). Secondary barriers stop pathogens already in a polluted environment from entering the host (handwashing with soap, boiling/chlorinating water, washing raw produce, covering food).",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 2: Urban and Rural Environments, Housing, Food, Water and Sanitation",
          "page": "Section 5.1",
          "excerpt": "Primary barriers include the construction and consistent use of sanitary latrines, pit enclosures, and sealed sewerage networks. Secondary barriers include handwashing with soap after defecation, boiling/chlorinating drinking water, washing raw produce, and covering stored foods.",
          "url": "https://drive.google.com/file/d/1itSUpuH6iMNrq267oojwy1DyiFCNRpvX/view"
        }
      ]
    },
    {
      "id": 12,
      "type": "german",
      "question": "In an Aqua Privy, the vertical drop-pipe beneath the squatting plate must extend ______ cm below the tank liquid surface to maintain the water seal.",
      "correct": "10",
      "acceptedAnswers": ["10 cm", "10cm", "10 centimeters"],
      "hint": "Two-digit depth in centimeters",
      "difficulty": "hard",
      "explanation": "The Aqua Privy uses a watertight masonry anaerobic digestion tank directly under the squat plate; extending the vertical drop-pipe 10 cm below liquid level maintains the odor- and fly-blocking water seal.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 2: Urban and Rural Environments, Housing, Food, Water and Sanitation",
          "page": "Section 5.2",
          "excerpt": "A vertical drop-pipe extending 10 cm below the liquid surface to maintain a water seal.",
          "url": "https://drive.google.com/file/d/1itSUpuH6iMNrq267oojwy1DyiFCNRpvX/view"
        }
      ]
    },
    {
      "id": 13,
      "type": "mcq",
      "question": "Which explanation accurately describes how a Ventilated Improved Pit (VIP) latrine controls both odors and flies, compared with a septic tank or ECOSAN toilet?",
      "options": [
        "Solar heating of a dark vertical vent pipe creates an upward convective draft that vents odors while a top mesh flyscreen traps and dehydrates phototactic flies",
        "Its open unlined pit relies on direct sunlight entering the squat hole to kill flies immediately",
        "A VIP latrine separates waste into three liquid layers (sludge, effluent, and scum) and discharges into a soakaway",
        "A VIP latrine diverts urine and stores ash-covered faeces for 6 to 12 months to harvest soil conditioner"
      ],
      "correct": "Solar heating of a dark vertical vent pipe creates an upward convective draft that vents odors while a top mesh flyscreen traps and dehydrates phototactic flies",
      "difficulty": "hard",
      "explanation": "The dark superstructure keeps the VIP interior dim while solar warming of the black vent pipe pulls air down through the squat hole and out above the roof, eliminating odor. The top flyscreen blocks incoming flies and traps pit-born flies flying toward light until they dehydrate and die. The 3-layer tank is a septic tank; 6 to 12 months urine-diverting composting is ECOSAN.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 2: Urban and Rural Environments, Housing, Food, Water and Sanitation",
          "page": "Section 5.2",
          "excerpt": "Solar heating of the dark vent pipe creates an upward convective draft... flies entering via the squat hole fly toward the light up the vent pipe, become trapped by the screen, dehydrate, and die.",
          "url": "https://drive.google.com/file/d/1itSUpuH6iMNrq267oojwy1DyiFCNRpvX/view"
        }
      ]
    },
    {
      "id": 14,
      "type": "mcq",
      "question": "In municipal sewage treatment, which operational metrics correctly describe Primary Treatment versus the two main Secondary Treatment systems?",
      "options": [
        "Grit chamber velocity 0.3 m/s and 2 to 3 hr primary sedimentation cut BOD5 by 30% and SS by 60%; Trickling Filters oxidize organics via a zoogleal slime layer",
        "Grit chamber velocity 3.0 m/s cuts BOD5 by 60% and SS by 30%; Activated Sludge relies on strictly anaerobic rock beds",
        "Primary sedimentation lasts 24 hours cutting BOD5 by 90%; Trickling Filters operate without oxygen by sealing tank roofs",
        "Activated Sludge discards all settled microbes without recycling; grit chambers remove dissolved nitrogen and phosphorus"
      ],
      "correct": "Grit chamber velocity 0.3 m/s and 2 to 3 hr primary sedimentation cut BOD5 by 30% and SS by 60%; Trickling Filters oxidize organics via a zoogleal slime layer",
      "difficulty": "hard",
      "explanation": "Primary physical treatment slows sewage to ~0.3 m/s in grit chambers and settles organics over 2 to 3 hours, reducing BOD5 by 30% and suspended solids (SS) by 60%. Secondary aerobic treatment uses either Activated Sludge (with Returned Activated Sludge recycled to aeration) or Trickling Filters (aerobic biofilm / zoogleal slime layer on porous media).",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 2: Urban and Rural Environments, Housing, Food, Water and Sanitation",
          "page": "Section 5.3",
          "excerpt": "Slowed to approximately 0.3 m/s in grit chambers... 2 to 3 hours... reduces biochemical oxygen demand (BOD5) by 30% and suspended solids by 60%... Trickling Filter: thick biological film (zoogleal slime layer).",
          "url": "https://drive.google.com/file/d/1itSUpuH6iMNrq267oojwy1DyiFCNRpvX/view"
        }
      ]
    },
    {
      "id": 15,
      "type": "mcq",
      "question": "Why does Tertiary Wastewater Treatment incorporate Biological Nutrient Removal (BNR) before effluent is discharged into rivers or coastal waters?",
      "options": [
        "To strip coarse rags, glass fragments, and plastic bottles prior to pumping",
        "To remove residual nitrogen and phosphorus via anoxic/anaerobic zones, preventing eutrophication in receiving water bodies",
        "To neutralize hydrogen sulfide odors by exposing incoming grit to solar heat",
        "To eliminate the need for final disinfection with chlorine, ozone, or UV irradiation"
      ],
      "correct": "To remove residual nitrogen and phosphorus via anoxic/anaerobic zones, preventing eutrophication in receiving water bodies",
      "difficulty": "hard",
      "explanation": "Tertiary polishing combines micro-straining/sand filtration, Biological Nutrient Removal (nitrification-denitrification and phosphorus uptake in anoxic/anaerobic zones to prevent algal blooms and eutrophication), and final disinfection (chlorination, ozonation, or UV).",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 303 Lecture 2: Urban and Rural Environments, Housing, Food, Water and Sanitation",
          "page": "Section 5.3",
          "excerpt": "Biological Nutrient Removal (BNR): Anoxic and anaerobic zones designed to achieve biological nitrification-denitrification and phosphorus accumulation, preventing eutrophication in receiving water bodies.",
          "url": "https://drive.google.com/file/d/1itSUpuH6iMNrq267oojwy1DyiFCNRpvX/view"
        }
      ]
    }
  ]$json$::jsonb
);

-- ============================================================================
-- STUDY MATERIALS (Drive Folder + Lecture 1 DOCX + Lecture 2 DOCX)
-- ============================================================================
DELETE FROM public.study_materials WHERE course_code = 'PHS 303';

INSERT INTO public.study_materials (course_code, section_title, title, url, material_type, description)
VALUES
  (
    'PHS 303',
    NULL,
    'PHS 303 Course Lecture Notes Folder (Google Drive)',
    'https://drive.google.com/drive/folders/1VxzJcZQOCv5L0_ZJgXBt0p70N3jIHRXQ',
    'drive_folder',
    'Google Drive folder hosting the original PHS 303 (Principles of Environmental Health) lecture note documents.'
  ),
  (
    'PHS 303',
    NULL,
    'PHS 303 Lecture 1: Principles of Environmental Health (.docx)',
    'https://drive.google.com/file/d/1Twj6aox6SjyL-wrfDD_kz7KWbfieJyx2/view',
    'lecture_note',
    'Covers definitions of environment, 3 cardinal domains, abiotic/biotic segments, EHORECON and NESREA, Olusosun dumpsite, open defecation statistics, industrial emissions, and 5 hazard categories.'
  ),
  (
    'PHS 303',
    NULL,
    'PHS 303 Lecture 2: Urban and Rural Environments, Housing, Food, Water and Sanitation (.docx)',
    'https://drive.google.com/file/d/1itSUpuH6iMNrq267oojwy1DyiFCNRpvX/view',
    'lecture_note',
    'Covers settlement typologies, statutory building codes, overcrowding metrics, foodborne pathogens, 7 HACCP principles, WHO Five Keys, potable/PoU/municipal water treatment, WSP, F-diagram, Sanitation Ladder, and primary/secondary/tertiary sewage treatment.'
  );
