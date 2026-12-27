#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

const ALOC_BASE_URL = "https://dev.aloc.com.ng/api/v1";

const SUBJECT_MAP = {
  "english-language": "ENG",
  mathematics: "MTH",
  physics: "PHY",
  chemistry: "CHM",
  biology: "BIO",
  economics: "ECO",
  government: "GOV",
  commerce: "COM",
  accounting: "ACC",
  "literature-in-english": "LIT",
  geography: "GEO",
  "civic-education": "CIV",
  "christian-religious-studies": "CRS",
  history: "HIS",
};

const BODY_MAP = {
  jamb: "JAMB",
  waec: "WAEC",
  neco: "NECO",
  post_utme: "POST_UTME",
};

function loadEnvLocal() {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx <= 0) continue;
    const key = line.slice(0, eqIdx).trim();
    if (process.env[key]) continue;
    const val = line.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, "");
    process.env[key] = val;
  }
}

function parseArg(name, fallback) {
  const prefix = `--${name}=`;
  const hit = process.argv.find((a) => a.startsWith(prefix));
  return hit ? hit.slice(prefix.length).trim() : fallback;
}

function cleanText(raw) {
  if (raw == null) return "";
  return String(raw)
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/\u2014/g, "-")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function normalizeOptions(rawOpts, rawCorrect) {
  const letters = ["A", "B", "C", "D", "E"];
  if (!rawOpts || typeof rawOpts !== "object") return null;

  const opts = [];
  if (Array.isArray(rawOpts)) {
    for (const item of rawOpts.slice(0, 5)) {
      const cleaned = cleanText(item);
      if (cleaned) opts.push(cleaned);
    }
  } else {
    for (const letter of letters) {
      const val = rawOpts[letter] ?? rawOpts[letter.toLowerCase()];
      if (val != null && cleanText(val) !== "") {
        opts.push(cleanText(val));
      }
    }
  }

  if (opts.length < 2) return null;

  const corrLetter = String(rawCorrect || "").trim().toUpperCase();
  const corrIdx = letters.indexOf(corrLetter);
  if (corrIdx < 0 || corrIdx >= opts.length) return null;

  return { options: opts, correctIndex: corrIdx };
}

function normalizeRow(item, fallbackBody, fallbackSlug) {
  if (!item || typeof item !== "object" || !item.id) return null;
  const stem = cleanText(item.text || item.question);
  if (!stem) return null;

  const normalizedOpts = normalizeOptions(item.options, item.correctAnswer);
  if (!normalizedOpts) return null;

  const bodyRaw = String(item.examType || fallbackBody).toLowerCase();
  const examBody = BODY_MAP[bodyRaw] || BODY_MAP[fallbackBody] || null;
  if (!examBody) return null;

  const slugRaw = String(item.subject || fallbackSlug).toLowerCase();
  const subjectCode = SUBJECT_MAP[slugRaw] || SUBJECT_MAP[fallbackSlug] || slugRaw.slice(0, 3).toUpperCase();

  const yearNum = Number(item.year);
  const diffNum = Number(item.metadata?.difficultyScore);
  const imageUrl =
    typeof item.imageUrl === "string" && item.imageUrl.startsWith("http")
      ? item.imageUrl.trim()
      : null;

  return {
    external_source: "aloc",
    external_id: String(item.id),
    exam_body: examBody,
    subject_code: subjectCode,
    exam_year: Number.isFinite(yearNum) && yearNum > 1970 && yearNum < 2100 ? Math.round(yearNum) : null,
    paper_type: "objective",
    section_instruction: item.section ? cleanText(item.section) || null : null,
    image_url: imageUrl,
    stem,
    options: normalizedOpts.options,
    correct_index: normalizedOpts.correctIndex,
    explanation: item.explanation ? cleanText(item.explanation) || null : null,
    topic: item.metadata?.topic ? cleanText(item.metadata.topic) || null : null,
    subtopic: item.metadata?.subtopic ? cleanText(item.metadata.subtopic) || null : null,
    difficulty: Number.isFinite(diffNum) && diffNum >= 1 && diffNum <= 5 ? Math.round(diffNum) : null,
  };
}

async function fetchBatch(apiKey, bodySlug, subjectSlug, limit, cursor) {
  const qs = new URLSearchParams({
    examType: bodySlug,
    subject: subjectSlug,
    limit: String(limit),
  });
  if (cursor) qs.set("cursor", cursor);
  const res = await fetch(`${ALOC_BASE_URL}/questions?${qs.toString()}`, {
    headers: {
      "X-API-Key": apiKey,
      Accept: "application/json",
    },
  });

  if (res.status === 404) {
    return { rows: [], nextCursor: null, status: 404, message: "No matches" };
  }
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    return {
      rows: [],
      nextCursor: null,
      status: res.status,
      message: errText.slice(0, 200),
    };
  }

  const json = await res.json().catch(() => null);
  const rows = Array.isArray(json?.data) ? json.data : [];
  const nextCursor =
    json?.meta?.nextCursor ??
    json?.meta?.next_cursor ??
    json?.pagination?.nextCursor ??
    json?.nextCursor ??
    null;
  return {
    rows,
    nextCursor: typeof nextCursor === "string" && nextCursor.trim() ? nextCursor.trim() : null,
    status: 200,
    message: "ok",
  };
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function main() {
  loadEnvLocal();

  const alocKey = process.env.ALOC_API_KEY?.trim();
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!alocKey) {
    console.error("Missing ALOC_API_KEY in environment or .env.local.");
    process.exit(1);
  }
  if (!supabaseUrl || !serviceKey) {
    console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.");
    process.exit(1);
  }

  const bodiesArg = parseArg("bodies", "jamb,waec,neco");
  const subjectsArg = parseArg("subjects", Object.keys(SUBJECT_MAP).join(","));
  const limit = Math.max(1, Math.min(15, Number(parseArg("limit", "15")) || 15));
  const pages = Math.max(1, Math.min(10, Number(parseArg("pages", "1")) || 1));
  const delayMs = Math.max(0, Number(parseArg("delay", "2200")) || 2200);
  const mirrorSections = process.argv.includes("--mirror-sections");

  const bodies = bodiesArg
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter((s) => Boolean(BODY_MAP[s]));

  const subjects = subjectsArg
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter((s) => Boolean(SUBJECT_MAP[s]));

  if (bodies.length === 0 || subjects.length === 0) {
    console.error("No valid --bodies or --subjects provided.");
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  let totalFetched = 0;
  let totalUpserted = 0;
  let totalSkipped = 0;
  let totalErrors = 0;

  let reqCount = 0;
  for (const bodySlug of bodies) {
    for (const subjectSlug of subjects) {
      let comboUpserted = 0;
      let cursor = null;
      for (let page = 1; page <= pages; page++) {
        if (reqCount > 0 && delayMs > 0) await sleep(delayMs);
        reqCount += 1;
        let result = await fetchBatch(alocKey, bodySlug, subjectSlug, limit, cursor);
        if (result.status === 429) {
          console.log(`[WAIT] Rate limit hit on ${bodySlug}/${subjectSlug}; sleeping 62s...`);
          await sleep(62_000);
          result = await fetchBatch(alocKey, bodySlug, subjectSlug, limit, cursor);
        }
        if (result.status === 404) {
          break;
        }
        if (result.status !== 200) {
          totalErrors += 1;
          console.log(`[ERR] ${bodySlug}/${subjectSlug} p${page}: HTTP ${result.status} ${result.message}`);
          if (result.status === 401 || result.status === 402) {
            console.error("Stopping early due to auth/quota response.");
            console.log(`SUMMARY fetched=${totalFetched} upserted=${totalUpserted} skipped=${totalSkipped} errors=${totalErrors}`);
            return;
          }
          break;
        }

        if (result.rows.length === 0) break;
        totalFetched += result.rows.length;

        const batch = [];
        for (const item of result.rows) {
          const norm = normalizeRow(item, bodySlug, subjectSlug);
          if (norm) batch.push(norm);
          else totalSkipped += 1;
        }

        if (batch.length > 0) {
          const { error: upsertErr } = await supabase
            .from("exam_questions")
            .upsert(batch, { onConflict: "external_source,external_id" });
          if (upsertErr) {
            totalErrors += 1;
            console.log(`[DB_ERR] ${bodySlug}/${subjectSlug} p${page}: ${upsertErr.message}`);
          } else {
            totalUpserted += batch.length;
            comboUpserted += batch.length;
          }
        }

        if (!result.nextCursor || result.rows.length < limit) break;
        cursor = result.nextCursor;
      }

      if (comboUpserted > 0) {
        console.log(`[OK] ${BODY_MAP[bodySlug]} ${SUBJECT_MAP[subjectSlug]}: +${comboUpserted}`);
      } else {
        console.log(`[EMPTY] ${BODY_MAP[bodySlug]} ${SUBJECT_MAP[subjectSlug]}: 0`);
      }
    }
  }

  console.log(
    `SUMMARY fetched=${totalFetched} upserted=${totalUpserted} skipped=${totalSkipped} errors=${totalErrors}`
  );

  if (mirrorSections) {
    const bodyValues = bodies.map((b) => BODY_MAP[b]).filter(Boolean);
    for (const examBody of bodyValues) {
      const { data: eqRows, error: eqErr } = await supabase
        .from("exam_questions")
        .select("external_id, subject_code, stem, options, correct_index, explanation")
        .eq("exam_body", examBody)
        .limit(1000);
      if (eqErr) {
        console.log(`[MIRROR_ERR] ${examBody}: ${eqErr.message}`);
        continue;
      }
      const grouped = new Map();
      for (const row of eqRows || []) {
        const opts = Array.isArray(row.options) ? row.options.map((o) => String(o)) : [];
        const corrIdx = Number(row.correct_index);
        if (opts.length < 2 || !Number.isFinite(corrIdx) || corrIdx < 0 || corrIdx >= opts.length) {
          continue;
        }
        const sub = String(row.subject_code || "").toUpperCase();
        const list = grouped.get(sub) || [];
        list.push({
          id: row.external_id,
          type: "mcq",
          question: String(row.stem || ""),
          options: opts,
          correct: opts[corrIdx],
          ...(row.explanation ? { explanation: String(row.explanation) } : {}),
        });
        grouped.set(sub, list);
      }

      let mirroredCount = 0;
      for (const [sub, questions] of grouped.entries()) {
        if (questions.length === 0) continue;
        const courseCode = `${examBody} ${sub}`;
        const sectionTitle = `${examBody} Past Questions`;
        const { data: existing } = await supabase
          .from("course_sections")
          .select("id")
          .eq("course_code", courseCode)
          .eq("section_title", sectionTitle)
          .limit(1)
          .maybeSingle();

        if (existing?.id) {
          const { error: updErr } = await supabase
            .from("course_sections")
            .update({ questions })
            .eq("id", existing.id);
          if (updErr) {
            console.log(`[MIRROR_UPD_ERR] ${courseCode}: ${updErr.message}`);
          } else {
            mirroredCount += 1;
          }
        } else {
          const { error: insErr } = await supabase
            .from("course_sections")
            .insert({ course_code: courseCode, section_title: sectionTitle, questions });
          if (insErr) {
            console.log(`[MIRROR_INS_ERR] ${courseCode}: ${insErr.message}`);
          } else {
            mirroredCount += 1;
          }
        }
      }
      console.log(`[MIRROR_OK] ${examBody}: ${mirroredCount} course_sections updated`);
    }
  }
}

main().catch((err) => {
  console.error("Sync failed:", err instanceof Error ? err.message : String(err));
  process.exit(1);
});
