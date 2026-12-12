-- Seed PHS 315: Health System Management & Health Economics (FUTA 300L Public Health Science)
-- 3 stacked modules, 45 MCQ questions total

DELETE FROM public.course_sections WHERE course_code = 'PHS 315';

INSERT INTO public.course_sections (course_code, section_title, questions)
VALUES (
  'PHS 315',
  'Lecture 1: Introduction to Health Systems, Management and Administration',
  $json$[
    {
      "id": 1,
      "type": "mcq",
      "question": "How do health economics and health system management complement each other in healthcare delivery?",
      "options": [
        "Health economics allocates scarce resources while management ensures their effective use",
        "Health economics trains clinical doctors while management purchases hospital equipment",
        "Health economics treats chronic diseases while management records patient attendance",
        "Health economics drafts national laws while management inspects private pharmacies"
      ],
      "correct": "Health economics allocates scarce resources while management ensures their effective use",
      "difficulty": "easy",
      "explanation": "Health economics focuses on how limited resources are allocated to meet population health needs, whereas health system management ensures those available resources are effectively organized and utilized.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 315 Lecture 1: Health Systems, Management & Administration",
          "page": "Section 1.0",
          "excerpt": "While health economics helps determine how limited resources should be allocated, health system management ensures that available resources are effectively utilised."
        }
      ]
    },
    {
      "id": 2,
      "type": "mcq",
      "question": "Which statement best defines a functional health system?",
      "options": [
        "A network of private clinics offering only specialist surgical care",
        "All organisations, people, resources and activities aimed at promoting, restoring or maintaining health",
        "A government ministry responsible solely for importing essential medicines",
        "A group of teaching hospitals focused exclusively on medical research"
      ],
      "correct": "All organisations, people, resources and activities aimed at promoting, restoring or maintaining health",
      "difficulty": "easy",
      "explanation": "A health system is broader than hospitals and clinical care; it encompasses all institutions, people, resources, and preventive or promotive activities whose primary purpose is health.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 315 Lecture 1: Health Systems, Management & Administration",
          "page": "Section 2.1",
          "excerpt": "A health system consists of all organisations, people, resources and activities whose primary purpose is to promote, restore or maintain health."
        }
      ]
    },
    {
      "id": 3,
      "type": "mcq",
      "question": "Which objective of a health system specifically aims to prevent families from falling into poverty due to medical bills?",
      "options": [
        "Improving clinical quality of care",
        "Expanding hospital infrastructure",
        "Providing financial protection",
        "Increasing workforce recruitment"
      ],
      "correct": "Providing financial protection",
      "difficulty": "easy",
      "explanation": "Financial protection reduces the risk of financial hardship arising from the cost of obtaining health services.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 315 Lecture 1: Health Systems, Management & Administration",
          "page": "Section 2.2",
          "excerpt": "Provide Financial Protection: Reduce the risk of financial hardship arising from the cost of obtaining health services."
        }
      ]
    },
    {
      "id": 4,
      "type": "mcq",
      "question": "In the WHO six building blocks mnemonic S-H-I-M-F-L, what does the letter 'M' represent?",
      "options": [
        "Management and Supervision",
        "Medical Products, Vaccines and Technologies",
        "Maternal and Child Health",
        "Monitoring and Evaluation"
      ],
      "correct": "Medical Products, Vaccines and Technologies",
      "difficulty": "easy",
      "explanation": "In S-H-I-M-F-L (Service Delivery, Health Workforce, Health Information Systems, Medical Products/Vaccines/Technologies, Health Financing, Leadership & Governance), M stands for Medical Products, Vaccines and Technologies.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 315 Lecture 1: Health Systems, Management & Administration",
          "page": "Section 3.0",
          "excerpt": "M: Medical Products, Vaccines and Technologies - Essential medicines, vaccines, medical equipment, diagnostic supplies and health technologies."
        }
      ]
    },
    {
      "id": 5,
      "type": "mcq",
      "question": "Which WHO health system building block answers the practical question: 'What information guides decisions?'",
      "options": [
        "Service Delivery",
        "Health Financing",
        "Health Information Systems",
        "Leadership and Governance"
      ],
      "correct": "Health Information Systems",
      "difficulty": "easy",
      "explanation": "Health Information Systems handle the collection, analysis, and use of health data for surveillance, planning, reporting, and decision-making.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 315 Lecture 1: Health Systems, Management & Administration",
          "page": "Section 3.0",
          "excerpt": "What information guides decisions? -> Health Information"
        }
      ]
    },
    {
      "id": 6,
      "type": "mcq",
      "question": "How does administration differ from management in a health care organisation?",
      "options": [
        "Administration sets policies and rules while management handles daily implementation",
        "Administration supervises ward nurses while management writes national legislation",
        "Administration focuses on motivating staff while management approves hospital budgets",
        "Administration distributes vaccines while management recruits community volunteers"
      ],
      "correct": "Administration sets policies and rules while management handles daily implementation",
      "difficulty": "medium",
      "explanation": "Administration establishes organisational policies, objectives, and procedures ('what should be done'), while management focuses on implementing those plans and utilizing resources ('how should it be done').",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 315 Lecture 1: Health Systems, Management & Administration",
          "page": "Section 4.4",
          "excerpt": "Administration provides the framework within which management operates."
        }
      ]
    },
    {
      "id": 7,
      "type": "mcq",
      "question": "A chief medical officer encourages teamwork and inspires nurses during a busy outbreak response. Which function is being demonstrated most directly?",
      "options": [
        "Administration",
        "Leadership",
        "Budgeting",
        "Regulation"
      ],
      "correct": "Leadership",
      "difficulty": "easy",
      "explanation": "Leadership is the ability to influence, guide, motivate, and inspire individuals or groups towards achieving common goals.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 315 Lecture 1: Health Systems, Management & Administration",
          "page": "Section 4.3",
          "excerpt": "Leadership is the ability to influence, guide, motivate and inspire individuals or groups towards achieving common goals."
        }
      ]
    },
    {
      "id": 8,
      "type": "mcq",
      "question": "Which management principle ensures that every staff member has a clear reporting line to avoid conflicting instructions?",
      "options": [
        "Division of labour",
        "Unity of command",
        "Goal orientation",
        "Resource efficiency"
      ],
      "correct": "Unity of command",
      "difficulty": "medium",
      "explanation": "Unity of command means staff should have clear reporting and supervisory relationships so instructions do not conflict.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 315 Lecture 1: Health Systems, Management & Administration",
          "page": "Section 4.5",
          "excerpt": "Unity of command: Staff should have clear reporting and supervisory relationships."
        }
      ]
    },
    {
      "id": 9,
      "type": "mcq",
      "question": "What is the key difference between efficiency and effectiveness in health management?",
      "options": [
        "Efficiency achieves results with minimal waste while effectiveness achieves intended objectives",
        "Efficiency measures patient satisfaction while effectiveness measures staff attendance",
        "Efficiency applies to private clinics while effectiveness applies to public hospitals",
        "Efficiency focuses on long-term policy while effectiveness focuses on daily rosters"
      ],
      "correct": "Efficiency achieves results with minimal waste while effectiveness achieves intended objectives",
      "difficulty": "medium",
      "explanation": "Efficiency is about using resources without unnecessary waste, whereas effectiveness is about actually achieving the intended health objectives.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 315 Lecture 1: Health Systems, Management & Administration",
          "page": "Section 4.5",
          "excerpt": "Efficiency means achieving results with minimum unnecessary resource use, while effectiveness means achieving the intended objectives."
        }
      ]
    },
    {
      "id": 10,
      "type": "mcq",
      "question": "In the POSDCC management functions mnemonic, which function is considered the foundation because it sets direction for all other activities?",
      "options": [
        "Organising",
        "Staffing",
        "Planning",
        "Controlling"
      ],
      "correct": "Planning",
      "difficulty": "easy",
      "explanation": "Planning decides in advance what should be achieved, how, when, and with what resources, providing direction for organising, staffing, directing, coordinating, and controlling.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 315 Lecture 1: Health Systems, Management & Administration",
          "page": "Section 5.0",
          "excerpt": "It is the foundation of management because it provides direction for other activities."
        }
      ]
    },
    {
      "id": 11,
      "type": "mcq",
      "question": "A health facility planned to immunise 500 children but reached only 350, so the manager investigates the shortfall and adjusts outreach. Which management function is this?",
      "options": [
        "Staffing",
        "Organising",
        "Controlling",
        "Coordinating"
      ],
      "correct": "Controlling",
      "difficulty": "medium",
      "explanation": "Controlling involves monitoring actual performance, comparing results against expected standards, identifying deviations, and taking corrective action.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 315 Lecture 1: Health Systems, Management & Administration",
          "page": "Section 5.0",
          "excerpt": "If a health facility plans to immunise 500 children but reaches only 350, the manager should investigate the reasons and implement corrective measures."
        }
      ]
    },
    {
      "id": 12,
      "type": "mcq",
      "question": "During an immunisation campaign, linking vaccination teams, cold-chain logistics teams, and community mobilisers to prevent duplication is an example of:",
      "options": [
        "Coordinating",
        "Directing",
        "Staffing",
        "Planning"
      ],
      "correct": "Coordinating",
      "difficulty": "easy",
      "explanation": "Coordination harmonises the activities of different individuals, departments, or teams to prevent duplication, confusion, and competition for resources.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 315 Lecture 1: Health Systems, Management & Administration",
          "page": "Section 5.0",
          "excerpt": "Coordination involves harmonising the activities of different individuals, departments or organisations to achieve common objectives."
        }
      ]
    },
    {
      "id": 13,
      "type": "mcq",
      "question": "At which level of health care management do Heads of Nursing Services and Programme Managers typically operate?",
      "options": [
        "Top-level management",
        "Middle-level management",
        "Lower-level management",
        "Executive board level"
      ],
      "correct": "Middle-level management",
      "difficulty": "medium",
      "explanation": "Middle-level managers (such as heads of hospital departments, programme managers, and heads of nursing services) translate organisational policies into departmental activities.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 315 Lecture 1: Health Systems, Management & Administration",
          "page": "Section 6.0",
          "excerpt": "Middle-level managers translate organisational policies and plans into departmental or programme activities."
        }
      ]
    },
    {
      "id": 14,
      "type": "mcq",
      "question": "Which role belongs primarily to lower-level (supervisory) management in a hospital?",
      "options": [
        "Setting national health financing policy",
        "Approving five-year strategic hospital plans",
        "Supervising daily ward and laboratory operations",
        "Negotiating international donor grants"
      ],
      "correct": "Supervising daily ward and laboratory operations",
      "difficulty": "easy",
      "explanation": "Lower-level or supervisory management (unit supervisors, ward managers, lab unit heads) focuses on day-to-day supervision of staff and routine operational activities.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 315 Lecture 1: Health Systems, Management & Administration",
          "page": "Section 6.0",
          "excerpt": "Lower-level management is concerned mainly with the day-to-day supervision of staff and operational activities."
        }
      ]
    },
    {
      "id": 15,
      "type": "mcq",
      "question": "In the Nigerian health system, what is the direct implication of weak health information systems?",
      "options": [
        "Excessive equipment breakdown and medicine wastage",
        "Inaccurate reports and poor decision-making",
        "High staff absenteeism and low retention",
        "Duplication of outreach activities across wards"
      ],
      "correct": "Inaccurate reports and poor decision-making",
      "difficulty": "medium",
      "explanation": "Weak health information systems lead to inaccurate reports and poor evidence for planning and decision-making.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 315 Lecture 1: Health Systems, Management & Administration",
          "page": "Section 9.0",
          "excerpt": "Weak Health Information Systems: Inaccurate reports and poor decision-making."
        }
      ]
    }
  ]$json$::jsonb
);

INSERT INTO public.course_sections (course_code, section_title, questions)
VALUES (
  'PHS 315',
  'Lecture 2: Health Policy: Concepts, Development and Implementation',
  $json$[
    {
      "id": 1,
      "type": "mcq",
      "question": "In public health, what does health policy fundamentally determine?",
      "options": [
        "What should be done, why, who benefits and how it is achieved",
        "How individual surgeons perform operations inside teaching hospitals",
        "Which private pharmacies receive tax exemptions each fiscal year",
        "How laboratory reagents are mixed during routine blood tests"
      ],
      "correct": "What should be done, why, who benefits and how it is achieved",
      "difficulty": "easy",
      "explanation": "Health policy refers to decisions, principles, and courses of action adopted by governments or organisations to improve population health and guide healthcare delivery.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 315 Lecture 2: Health Policy",
          "page": "Section 1",
          "excerpt": "In simple terms, health policy determines what should be done, why it should be done, who should benefit and how it should be achieved."
        }
      ]
    },
    {
      "id": 2,
      "type": "mcq",
      "question": "In the CLEAR mnemonic for a good health policy, what does the letter 'E' stand for?",
      "options": [
        "Economic and Emergency-ready",
        "Evidence-based and equitable",
        "Essential and Easy-to-fund",
        "Executive and Enforceable"
      ],
      "correct": "Evidence-based and equitable",
      "difficulty": "easy",
      "explanation": "CLEAR stands for Clear objectives, Linked to population health needs, Evidence-based and equitable, Achievable and acceptable, and Results-oriented and reviewable.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 315 Lecture 2: Health Policy",
          "page": "Section 1",
          "excerpt": "E - Evidence-based and equitable"
        }
      ]
    },
    {
      "id": 3,
      "type": "mcq",
      "question": "How do policy, strategy, and plan differ in maternal mortality reduction?",
      "options": [
        "Policy states the intention, strategy is the general approach, plan specifies activities and timelines",
        "Policy sets daily rosters, strategy buys ambulances, plan passes national laws",
        "Policy recruits midwives, strategy writes guidelines, plan evaluates outcomes",
        "Policy funds clinics, strategy trains nurses, plan defines national priorities"
      ],
      "correct": "Policy states the intention, strategy is the general approach, plan specifies activities and timelines",
      "difficulty": "medium",
      "explanation": "Policy expresses what government intends to achieve, strategy is the broad approach (e.g., increasing skilled birth attendance), and plan details specific activities, timelines, and resources.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 315 Lecture 2: Health Policy",
          "page": "Section 1",
          "excerpt": "Policy: What government intends to achieve; Strategy: The general approach; Plan: Specific activities, timelines, resources and responsibilities."
        }
      ]
    },
    {
      "id": 4,
      "type": "mcq",
      "question": "A government law regulating medicine quality and food safety standards falls under which type of health policy?",
      "options": [
        "Preventive policy",
        "Health financing policy",
        "Regulatory policy",
        "Disease-specific policy"
      ],
      "correct": "Regulatory policy",
      "difficulty": "easy",
      "explanation": "Regulatory policies govern the regulation of medicines, food, and healthcare standards.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 315 Lecture 2: Health Policy",
          "page": "Section 2",
          "excerpt": "Regulatory policies: Regulation of medicines, food and healthcare standards."
        }
      ]
    },
    {
      "id": 5,
      "type": "mcq",
      "question": "Which milestone marked Nigeria's first National Health Policy emphasising Primary Health Care and Health for All?",
      "options": [
        "1988",
        "2004",
        "2014",
        "2016"
      ],
      "correct": "1988",
      "difficulty": "medium",
      "explanation": "Nigeria's first National Health Policy was introduced in 1988 with a strong focus on Primary Health Care and Health for All, followed by revisions in 2004 and 2016.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 315 Lecture 2: Health Policy",
          "page": "Section 3",
          "excerpt": "1988: First National Health Policy, emphasising Primary Health Care and Health for All."
        }
      ]
    },
    {
      "id": 6,
      "type": "mcq",
      "question": "Which Nigerian legislation was enacted in 2022 to strengthen health insurance and financial protection?",
      "options": [
        "National Health Act",
        "National Health Insurance Authority Act",
        "Primary Health Care Development Act",
        "National Disease Surveillance Act"
      ],
      "correct": "National Health Insurance Authority Act",
      "difficulty": "medium",
      "explanation": "The National Health Insurance Authority (NHIA) Act of 2022 strengthened health insurance and financial protection in Nigeria.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 315 Lecture 2: Health Policy",
          "page": "Section 3",
          "excerpt": "2022: National Health Insurance Authority Act, strengthening health insurance and financial protection."
        }
      ]
    },
    {
      "id": 7,
      "type": "mcq",
      "question": "What does Universal Health Coverage (UHC) mean?",
      "options": [
        "Free private hospital rooms for all civil servants",
        "Access to needed quality health services without financial hardship",
        "Mandatory annual medical checkups for university students",
        "Building one tertiary hospital in every local government area"
      ],
      "correct": "Access to needed quality health services without financial hardship",
      "difficulty": "easy",
      "explanation": "UHC means all people can access the quality health services they need without suffering financial hardship.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 315 Lecture 2: Health Policy",
          "page": "Section 3",
          "excerpt": "Universal Health Coverage (UHC) means that people can access needed quality health services without suffering financial hardship."
        }
      ]
    },
    {
      "id": 8,
      "type": "mcq",
      "question": "In the P-A-F-A-I-M Health Policy Cycle, what happens immediately after 'Agenda setting'?",
      "options": [
        "Problem identification",
        "Policy formulation",
        "Policy adoption",
        "Implementation"
      ],
      "correct": "Policy formulation",
      "difficulty": "easy",
      "explanation": "The six stages of P-A-F-A-I-M are: Problem identification -> Agenda setting -> Policy formulation -> Policy adoption -> Implementation -> Monitoring and evaluation.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 315 Lecture 2: Health Policy",
          "page": "Section 4",
          "excerpt": "Problem -> Agenda -> Formulation -> Adoption -> Implementation -> Monitoring and Evaluation"
        }
      ]
    },
    {
      "id": 9,
      "type": "mcq",
      "question": "How does monitoring differ from evaluation in the health policy cycle?",
      "options": [
        "Monitoring tracks routine activities while evaluation assesses whether objectives were achieved",
        "Monitoring occurs only at the end while evaluation happens every morning",
        "Monitoring writes new policies while evaluation recruits hospital staff",
        "Monitoring measures donor funding while evaluation inspects drug warehouses"
      ],
      "correct": "Monitoring tracks routine activities while evaluation assesses whether objectives were achieved",
      "difficulty": "medium",
      "explanation": "Monitoring is the routine tracking of activities and progress (e.g., monthly antenatal attendance), while evaluation assesses how well a policy achieved its intended objectives.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 315 Lecture 2: Health Policy",
          "page": "Section 4",
          "excerpt": "Monitoring involves routine tracking of activities and progress, while evaluation assesses how well a policy has achieved its objectives."
        }
      ]
    },
    {
      "id": 10,
      "type": "mcq",
      "question": "Using the 'Five Ps' memory aid for Nigerian health agencies, which agency is responsible for 'Pathogen surveillance' and outbreak response?",
      "options": [
        "NPHCDA",
        "NHIA",
        "NCDC",
        "NAFDAC"
      ],
      "correct": "NCDC",
      "difficulty": "easy",
      "explanation": "The Five Ps: Policy (FMOHSW), Primary care (NPHCDA), Payment protection (NHIA), Pathogen surveillance (NCDC), and Product regulation (NAFDAC).",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 315 Lecture 2: Health Policy",
          "page": "Section 5",
          "excerpt": "Pathogen surveillance - NCDC (Disease surveillance, outbreak preparedness and response)"
        }
      ]
    },
    {
      "id": 11,
      "type": "mcq",
      "question": "Which Nigerian agency leads primary healthcare development and support for immunisation?",
      "options": [
        "NPHCDA",
        "NHIA",
        "NAFDAC",
        "NCDC"
      ],
      "correct": "NPHCDA",
      "difficulty": "easy",
      "explanation": "NPHCDA (National Primary Health Care Development Agency) is responsible for primary healthcare development and immunisation support.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 315 Lecture 2: Health Policy",
          "page": "Section 5",
          "excerpt": "NPHCDA: Primary healthcare development and support for immunisation."
        }
      ]
    },
    {
      "id": 12,
      "type": "mcq",
      "question": "What is the main difference between policy communication and policy advocacy?",
      "options": [
        "Communication shares policy information for understanding while advocacy persuades decision-makers to support it",
        "Communication funds health clinics while advocacy distributes vaccines to rural wards",
        "Communication drafts hospital bylaws while advocacy audits facility accounts",
        "Communication trains doctors while advocacy regulates imported medicines"
      ],
      "correct": "Communication shares policy information for understanding while advocacy persuades decision-makers to support it",
      "difficulty": "medium",
      "explanation": "Policy communication informs stakeholders so they understand and act appropriately, whereas policy advocacy encourages decision-makers to support a policy or provide resources.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 315 Lecture 2: Health Policy",
          "page": "Section 6",
          "excerpt": "Policy communication: Sharing information about a policy; Policy advocacy: Encouraging decision-makers and stakeholders to support a policy."
        }
      ]
    },
    {
      "id": 13,
      "type": "mcq",
      "question": "Which set correctly lists the 'Five Cs' of effective health policy communication?",
      "options": [
        "Clear, Concise, Correct, Culturally appropriate, Convincing",
        "Complete, Costed, Centralised, Clinical, Continuous",
        "Creative, Confidential, Compliant, Coordinated, Current",
        "Careful, Collaborative, Community-led, Consistent, Certified"
      ],
      "correct": "Clear, Concise, Correct, Culturally appropriate, Convincing",
      "difficulty": "medium",
      "explanation": "Effective health policy communication follows the Five Cs: Clear, Concise, Correct, Culturally appropriate, and Convincing.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 315 Lecture 2: Health Policy",
          "page": "Section 6",
          "excerpt": "Five Cs of Effective Communication: Clear - Concise - Correct - Culturally appropriate - Convincing"
        }
      ]
    },
    {
      "id": 14,
      "type": "mcq",
      "question": "A state announces free maternal healthcare, yet pregnant women still pay out-of-pocket for medicines due to stockouts and poor funding. What does this illustrate?",
      "options": [
        "Agenda setting failure",
        "Policy-implementation gap",
        "Stakeholder over-coordination",
        "Regulatory overreach"
      ],
      "correct": "Policy-implementation gap",
      "difficulty": "medium",
      "explanation": "The policy-implementation gap is the difference between what a policy promises on paper and what is actually delivered in practice.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 315 Lecture 2: Health Policy",
          "page": "Section 7",
          "excerpt": "This illustrates the policy-implementation gap: the difference between what a policy promises and what is actually delivered."
        }
      ]
    },
    {
      "id": 15,
      "type": "mcq",
      "question": "Which action best addresses the challenge of political interference and changing priorities in Nigerian health policy implementation?",
      "options": [
        "Sustained leadership and institutional commitment",
        "Replacing all community health workers annually",
        "Eliminating local government health departments",
        "Restricting policies to private hospitals only"
      ],
      "correct": "Sustained leadership and institutional commitment",
      "difficulty": "easy",
      "explanation": "Sustained leadership and strong institutional commitment help protect health programmes from abrupt political shifts.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 315 Lecture 2: Health Policy",
          "page": "Section 7",
          "excerpt": "Political interference and changing priorities -> Sustained leadership and institutional commitment"
        }
      ]
    }
  ]$json$::jsonb
);

INSERT INTO public.course_sections (course_code, section_title, questions)
VALUES (
  'PHS 315',
  'Lecture 3: Health Programme Planning and Introduction to Monitoring and Evaluation',
  $json$[
    {
      "id": 1,
      "type": "mcq",
      "question": "How does a health programme differ from a health project?",
      "options": [
        "A programme organises continuing action toward a broad objective while a project is time-limited",
        "A programme lasts under six months while a project runs permanently across states",
        "A programme is written by private clinics while a project is enacted by parliament",
        "A programme requires no budget while a project requires international donor approval"
      ],
      "correct": "A programme organises continuing action toward a broad objective while a project is time-limited",
      "difficulty": "easy",
      "explanation": "A policy gives direction, a programme organises continuing action towards a wider objective, and a project is a more specific, time-limited undertaking contributing to a programme.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 315 Lecture 3: Programme Planning & M&E",
          "page": "Section 3",
          "excerpt": "A programme organises continuing action towards a wider objective. A project is a defined piece of work that contributes to a programme."
        }
      ]
    },
    {
      "id": 2,
      "type": "mcq",
      "question": "Which planning principle specifically asks who is being missed and what barriers they face?",
      "options": [
        "Feasible",
        "Equity-focused",
        "Sustainable",
        "Accountable"
      ],
      "correct": "Equity-focused",
      "difficulty": "easy",
      "explanation": "Equity-focused planning considers who is being missed by current services and what barriers prevent them from accessing care.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 315 Lecture 3: Programme Planning & M&E",
          "page": "Section 4",
          "excerpt": "Equity-focused: considering who is being missed and what barriers they face."
        }
      ]
    },
    {
      "id": 3,
      "type": "mcq",
      "question": "In the eight steps of health programme planning, what is the primary purpose of Step 2 (assessing community needs)?",
      "options": [
        "To understand population priorities, service gaps and barriers to care",
        "To purchase cold-chain refrigerators before identifying target settlements",
        "To publish final impact statistics at the end of the programme",
        "To draft disciplinary rules for facility supervisors"
      ],
      "correct": "To understand population priorities, service gaps and barriers to care",
      "difficulty": "easy",
      "explanation": "A needs assessment helps planners understand who is affected, what services exist, and what barriers communities and health workers face.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 315 Lecture 3: Programme Planning & M&E",
          "page": "Section 5 (Step 2)",
          "excerpt": "A needs assessment helps planners understand the population's health priorities, service gaps and barriers to care."
        }
      ]
    },
    {
      "id": 4,
      "type": "mcq",
      "question": "Why is priority setting essential during health programme planning?",
      "options": [
        "Because resources are limited so not every problem can be addressed at once",
        "Because national policies prohibit addressing more than one disease per year",
        "Because community leaders prefer avoiding routine facility services",
        "Because budgets can only be prepared after all activities finish"
      ],
      "correct": "Because resources are limited so not every problem can be addressed at once",
      "difficulty": "easy",
      "explanation": "Because funding, staff, and time are limited, planners must transparently decide which problems to address first based on seriousness, vulnerability, feasibility, and equity.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 315 Lecture 3: Programme Planning & M&E",
          "page": "Section 5 (Step 3)",
          "excerpt": "Resources are limited, so not every problem can be addressed at once."
        }
      ]
    },
    {
      "id": 5,
      "type": "mcq",
      "question": "Which objective best satisfies all five SMART criteria?",
      "options": [
        "Improve childhood immunisation across the entire local government area soon",
        "Increase third-dose pentavalent vaccine coverage in the LGA to 80% by December 2027",
        "Make all primary health centres more welcoming for mothers and infants",
        "Reduce vaccine-preventable illnesses everywhere through better health education"
      ],
      "correct": "Increase third-dose pentavalent vaccine coverage in the LGA to 80% by December 2027",
      "difficulty": "medium",
      "explanation": "It is Specific (third-dose pentavalent), Measurable (80%), Achievable, Relevant (immunisation), and Time-bound (by December 2027).",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 315 Lecture 3: Programme Planning & M&E",
          "page": "Section 5 (Step 4)",
          "excerpt": "Example of SMART objective: Increase the proportion of eligible infants receiving the third dose of pentavalent vaccine in the selected LGA from the established baseline to 80% by December 2027."
        }
      ]
    },
    {
      "id": 6,
      "type": "mcq",
      "question": "Why does health education alone often fail to solve low immunisation uptake in rural wards?",
      "options": [
        "Because it cannot fix unavailable vaccines or inaccessible outreach services",
        "Because caregivers rarely understand radio or community messages",
        "Because immunisation schedules change every week",
        "Because health education replaces the need for cold-chain equipment"
      ],
      "correct": "Because it cannot fix unavailable vaccines or inaccessible outreach services",
      "difficulty": "medium",
      "explanation": "A programme needs complementary strategies: education alone cannot overcome supply shortages or physical access barriers.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 315 Lecture 3: Programme Planning & M&E",
          "page": "Section 5 (Step 5)",
          "excerpt": "Education alone, for example, may not solve a problem caused by unavailable vaccines or inaccessible services."
        }
      ]
    },
    {
      "id": 7,
      "type": "mcq",
      "question": "What is the main risk of developing a programme work plan without preparing a corresponding budget?",
      "options": [
        "Activities may not be implementable due to missing costs and funding sources",
        "Supervisors will have too many performance indicators to track",
        "Community leaders will refuse to attend planning meetings",
        "Routine health data will automatically become outdated"
      ],
      "correct": "Activities may not be implementable due to missing costs and funding sources",
      "difficulty": "easy",
      "explanation": "Budgeting connects the work plan to required resources; without identifying costs and funding sources, planned activities may stall.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 315 Lecture 3: Programme Planning & M&E",
          "page": "Section 5 (Step 6)",
          "excerpt": "A plan that lists activities without identifying their costs and funding sources may not be implementable."
        }
      ]
    },
    {
      "id": 8,
      "type": "mcq",
      "question": "In a results chain (Inputs -> Activities -> Outputs -> Outcomes -> Impact), where do 'health workers, vaccines, transport and funds' belong?",
      "options": [
        "Inputs",
        "Activities",
        "Outputs",
        "Outcomes"
      ],
      "correct": "Inputs",
      "difficulty": "easy",
      "explanation": "Inputs are the resources (staff, vaccines, transport, funds) used by the programme to carry out activities.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 315 Lecture 3: Programme Planning & M&E",
          "page": "Section 6",
          "excerpt": "Inputs: Resources used by the programme (Health workers, vaccines, transport and funds)."
        }
      ]
    },
    {
      "id": 9,
      "type": "mcq",
      "question": "In the results chain for an immunisation programme, what is 'reduced illness and deaths from vaccine-preventable diseases' an example of?",
      "options": [
        "Activity",
        "Output",
        "Outcome",
        "Impact"
      ],
      "correct": "Impact",
      "difficulty": "medium",
      "explanation": "Impact refers to the longer-term change in population health status, such as reduced morbidity and mortality.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 315 Lecture 3: Programme Planning & M&E",
          "page": "Section 6",
          "excerpt": "Impact: Longer-term change in health status (Reduced illness and deaths from vaccine-preventable diseases)."
        }
      ]
    },
    {
      "id": 10,
      "type": "mcq",
      "question": "Which question is primarily an EVALUATION question rather than a monitoring question?",
      "options": [
        "How many outreach sessions were conducted this quarter?",
        "How many facilities currently have functional vaccine refrigerators?",
        "Did the programme improve immunisation coverage among underserved communities?",
        "Were monthly tally sheets submitted on time by facility teams?"
      ],
      "correct": "Did the programme improve immunisation coverage among underserved communities?",
      "difficulty": "medium",
      "explanation": "Monitoring tracks routine delivery (inputs, activities, outputs), whereas evaluation asks whether the programme achieved its intended results and improved outcomes.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 315 Lecture 3: Programme Planning & M&E",
          "page": "Section 7",
          "excerpt": "Evaluation example question: Did the programme improve immunisation coverage among underserved communities?"
        }
      ]
    },
    {
      "id": 11,
      "type": "mcq",
      "question": "Which indicator is an OUTPUT indicator?",
      "options": [
        "Number of facilities with functional vaccine refrigerators",
        "Number of eligible children vaccinated during outreach sessions",
        "Proportion of infants completing the third pentavalent dose",
        "Incidence of measles in the target population"
      ],
      "correct": "Number of eligible children vaccinated during outreach sessions",
      "difficulty": "medium",
      "explanation": "Outputs are direct products or services delivered (e.g., number of children vaccinated during outreach); refrigerators are inputs, 3rd-dose coverage is an outcome, and disease incidence is impact.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 315 Lecture 3: Programme Planning & M&E",
          "page": "Section 8",
          "excerpt": "Output: Number of eligible children vaccinated during outreach sessions."
        }
      ]
    },
    {
      "id": 12,
      "type": "mcq",
      "question": "Which four qualities make programme data genuinely useful for management decisions?",
      "options": [
        "Complete, accurate, timely and relevant",
        "Brief, confidential, handwritten and annual",
        "Printed, laminated, archived and centralised",
        "Estimated, informal, verbal and optional"
      ],
      "correct": "Complete, accurate, timely and relevant",
      "difficulty": "easy",
      "explanation": "Programme data only support sound decisions when they are sufficiently complete, accurate, timely, and relevant to the decision being made.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 315 Lecture 3: Programme Planning & M&E",
          "page": "Section 9",
          "excerpt": "Data are only useful if they are sufficiently complete, accurate, timely and relevant to the decision being made."
        }
      ]
    },
    {
      "id": 13,
      "type": "mcq",
      "question": "In Nigeria's multi-tier monitoring structure, which level adapts national direction to local priorities and coordinates across LGAs?",
      "options": [
        "Federal level",
        "State level",
        "Local government level",
        "Facility level"
      ],
      "correct": "State level",
      "difficulty": "easy",
      "explanation": "The State level adapts national policy direction to state priorities, coordinates implementation across LGAs, supports supervision, and reviews programme information.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 315 Lecture 3: Programme Planning & M&E",
          "page": "Section 10",
          "excerpt": "State level: adapts national direction to state priorities, coordinates implementation across LGAs, supports supervision and reviews programme information."
        }
      ]
    },
    {
      "id": 14,
      "type": "mcq",
      "question": "If outreach sessions are repeatedly cancelled because transport is unavailable, what should the programme manager do?",
      "options": [
        "Fix the transport arrangement rather than just counting planned sessions",
        "Delete outreach sessions from the work plan permanently",
        "Wait until end-of-year evaluation before mentioning the transport issue",
        "Ask community leaders to submit facility tally sheets instead"
      ],
      "correct": "Fix the transport arrangement rather than just counting planned sessions",
      "difficulty": "medium",
      "explanation": "Adaptive implementation means responding to barriers as they arise so planned services actually reach the community.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 315 Lecture 3: Programme Planning & M&E",
          "page": "Section 5 (Step 8)",
          "excerpt": "If an outreach session is repeatedly cancelled because transport is unavailable, the programme needs to address the transport arrangement."
        }
      ]
    },
    {
      "id": 15,
      "type": "mcq",
      "question": "Why is it more practical to track a small number of useful indicators rather than a very long list?",
      "options": [
        "Because a long list often cannot be maintained or used consistently",
        "Because DHIS2 only accepts one indicator per local government area",
        "Because indicators are only needed during mid-term evaluation",
        "Because community registers cannot record more than two numbers"
      ],
      "correct": "Because a long list often cannot be maintained or used consistently",
      "difficulty": "easy",
      "explanation": "Indicators should be clear, relevant, and feasible to measure; a focused set is far more practical to sustain and act upon.",
      "sources": [
        {
          "type": "lecture_note",
          "title": "PHS 315 Lecture 3: Programme Planning & M&E",
          "page": "Section 8",
          "excerpt": "A small number of useful indicators is often more practical than a long list that cannot be maintained."
        }
      ]
    }
  ]$json$::jsonb
);
