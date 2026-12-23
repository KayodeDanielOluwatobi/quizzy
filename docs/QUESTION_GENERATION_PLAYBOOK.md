# Question Generation Playbook ("Stacked Mastery")

This is Sability's permanent workflow for extracting and seeding high-signal, exam-ready course packs from lecture slides, handouts, textbooks, and past questions.

## 1. Full Source Inspection First
- Read **every** lecture slide deck, handout PDF, and past question paper before writing any question.
- Note exact terminology, numerical values, exceptions, diagrams, and lecturer-emphasized exam traps directly from the source files.
- Never invent syllabus topics outside the course scope unless clearly flagged from an attached past question paper.

## 2. Break the Course into Progressive, Stacked Modules
- Organize the course into ordered modules that build from **foundational definitions** up to **mechanisms, regulation, and clinical/applied synthesis**.
- Each module maps to one row in `public.course_sections` (`course_code`, `section_title`, `questions`).
- Tutor mode preserves the stacked module and question order so students learn the course logically from first principles. Timed Exam mode shuffles question order for realistic exam simulation (and MCQ option positions are randomized at render time).

## 3. Stack Questions Inside Each Module (`easy -> medium -> hard`)
- **`easy` (Foundations):** Core definitions, locations/compartments, classifications, normal ranges, and memorable hooks.
- **`medium` (Mechanics & Logic):** Step-by-step pathways, enzymes, cofactors, energetic costs, comparisons, and reaction intermediates.
- **`hard` (Integration & Exam Traps):** Regulation cascades, inherited/acquired disorders, quantitative accounting, clinical correlations, and classic past-question traps.

## 4. Strict Question Quality Rules
- **MCQ only** unless MTF (multiple true/false) is explicitly requested by the course owner.
- **4 plausible, balanced-length options** per MCQ. Avoid giveaway lengths and lazy fillers like "All of the above" or "None of the above".
- **`correct`** must match one entry in `options` character-for-character.
- **Teaching-grade `explanation`** on every question explaining the *why* behind the correct answer (and clearing up the main distractor when helpful).
- **Exact `sources` citation** array on every question:
  ```json
  {
    "type": "lecture_note" | "past_question" | "textbook",
    "title": "Exact slide deck or paper title",
    "page": "Slide / Section / Question ref",
    "excerpt": "Short faithful quote or summary from the source"
  }
  ```
- **No em dashes** (`\u2014`) in questions, options, explanations, or excerpts. Use commas, semicolons, colons, or periods.
- **Chemical & math formatting:** Keep chemical formulas crisp (`NH3`, `NH4+`, `Mg2+`, `NAD+`, `alpha-KG` or standard Unicode/LaTeX where rendered via `ChemText`).

## 5. Seed JSON Schema (`public.course_sections.questions`)
```json
{
  "id": 1,
  "type": "mcq",
  "question": "Clear, unambiguous question stem?",
  "options": ["Option A", "Option B", "Option C", "Option D"],
  "correct": "Option B",
  "difficulty": "easy",
  "explanation": "Concise teaching explanation.",
  "sources": [
    {
      "type": "lecture_note",
      "title": "Course Lecture Title",
      "page": "Slide X",
      "excerpt": "Supporting line from lecture."
    }
  ]
}
```

### German (Fill-in-the-Gap) Question Format
When a course benefits from active recall ("German" style fill-in-the-gap questions), use `type: "german"` with `______` in the stem and concise 1-to-3-word or formula answers:
```json
{
  "id": 2,
  "type": "german",
  "question": "A newborn weighing more than 4 kg at birth is described as having ______.",
  "correct": "Macrosomia",
  "acceptedAnswers": ["macrosomic", "fetal macrosomia"],
  "hint": "One medical term",
  "difficulty": "easy",
  "explanation": "Concise teaching explanation.",
  "sources": [
    {
      "type": "lecture_note",
      "title": "Course Lecture Title",
      "page": "Page X",
      "excerpt": "Supporting line from lecture."
    }
  ]
}
```
Scoring strips diacritics, ignores case and leading articles (`a`/`an`/`the`), ignores spaces inside formulas, allows gentle typo tolerance on non-numeric text, and never fuzzy-matches numbers or formulas.

## 6. Database & App Wiring Checklist
1. Save the reproducible SQL seed file in `supabase/seeds/<course_code_lower>.sql`.
2. Delete any stale rows for that `course_code` before inserting fresh `public.course_sections` rows.
3. Add the course's Google Drive or reference link row to `public.study_materials`.
4. Seed live in Supabase and verify module row counts + total `jsonb_array_length(questions)`.
5. Register the course in `COURSE_METADATA` inside `src/lib/brand.ts` (`title`, `format`, `deptBadge`, and `eligibility` rules for `studyTracks`, `schoolContains`, `departments`, and `levels`).
6. Run `npx.cmd tsc --noEmit` and `npm.cmd run lint`, then commit and push to `origin main`.
