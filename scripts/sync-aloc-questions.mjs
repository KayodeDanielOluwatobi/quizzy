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

const NAMED_ENTITIES = {
  nbsp: " ",
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  minus: "-",
  times: "×",
  divide: "÷",
  deg: "°",
  plusmn: "±",
  le: "≤",
  ge: "≥",
  ne: "≠",
  pi: "π",
  theta: "θ",
  alpha: "α",
  beta: "β",
  gamma: "γ",
  delta: "δ",
  Delta: "Δ",
  radic: "√",
  sup2: "²",
  sup3: "³",
  frac12: "½",
  frac14: "¼",
  frac34: "¾",
  infin: "∞",
  approx: "≈",
  equiv: "≡",
  middot: "·",
  ndash: "-",
  mdash: "-",
};

function decodeEntities(str) {
  return str
    .replace(/&#x([0-9a-fA-F]+);/gi, (_, hex) => {
      try {
        return String.fromCodePoint(parseInt(hex, 16));
      } catch {
        return "";
      }
    })
    .replace(/&#([0-9]+);/g, (_, dec) => {
      try {
        return String.fromCodePoint(parseInt(dec, 10));
      } catch {
        return "";
      }
    })
    .replace(/&([a-zA-Z0-9]+);/g, (full, name) =>
      Object.prototype.hasOwnProperty.call(NAMED_ENTITIES, name)
        ? NAMED_ENTITIES[name]
        : full
    );
}

function mapMathSymbol(text) {
  return decodeEntities(text)
    .replace(/×/g, "\\times ")
    .replace(/÷/g, "\\div ")
    .replace(/−/g, "-")
    .replace(/±/g, "\\pm ")
    .replace(/≤/g, "\\le ")
    .replace(/≥/g, "\\ge ")
    .replace(/≠/g, "\\neq ")
    .replace(/°/g, "^{\\circ}")
    .replace(/π/g, "\\pi ")
    .replace(/θ/g, "\\theta ")
    .replace(/α/g, "\\alpha ")
    .replace(/β/g, "\\beta ")
    .replace(/γ/g, "\\gamma ")
    .replace(/Δ/g, "\\Delta ")
    .replace(/√/g, "\\sqrt ")
    .replace(/∫/g, "\\int ")
    .replace(/∞/g, "\\infty ")
    .replace(/≈/g, "\\approx ")
    .replace(/≡/g, "\\equiv ")
    .replace(/²/g, "^{2}")
    .replace(/³/g, "^{3}");
}

function parseMathmlChildren(xml) {
  const children = [];
  let i = 0;
  while (i < xml.length) {
    const nextLt = xml.indexOf("<", i);
    if (nextLt === -1) {
      const tail = xml.slice(i).trim();
      if (tail) children.push({ tag: "#text", content: tail });
      break;
    }
    if (nextLt > i) {
      const txt = xml.slice(i, nextLt).trim();
      if (txt) children.push({ tag: "#text", content: txt });
    }
    const nextGt = xml.indexOf(">", nextLt);
    if (nextGt === -1) break;
    const rawTag = xml.slice(nextLt + 1, nextGt).trim();
    if (rawTag.startsWith("!") || rawTag.startsWith("?")) {
      i = nextGt + 1;
      continue;
    }
    const selfClosing = rawTag.endsWith("/");
    const tagMatch = rawTag.match(/^([a-zA-Z0-9:_-]+)/);
    const tag = tagMatch ? tagMatch[1].toLowerCase().replace(/^.*:/, "") : "";
    const attrs = rawTag;
    if (selfClosing || !tag) {
      children.push({ tag, attrs, inner: "" });
      i = nextGt + 1;
      continue;
    }
    let depth = 1;
    let cursor = nextGt + 1;
    const tagRe = new RegExp(`<(/?)(?:[a-zA-Z0-9_-]+:)?${tag}(?=[\\s/>])[^>]*>`, "gi");
    tagRe.lastIndex = cursor;
    let m;
    let endStart = -1;
    let endAfter = xml.length;
    while ((m = tagRe.exec(xml)) !== null) {
      const isClose = m[1] === "/";
      const isSelf = m[0].endsWith("/>");
      if (isSelf) continue;
      if (isClose) {
        depth -= 1;
        if (depth === 0) {
          endStart = m.index;
          endAfter = tagRe.lastIndex;
          break;
        }
      } else {
        depth += 1;
      }
    }
    const inner = endStart >= 0 ? xml.slice(cursor, endStart) : xml.slice(cursor);
    children.push({ tag, attrs, inner });
    i = endAfter;
  }
  return children;
}

function nodeToLatex(node) {
  if (!node) return "";
  if (node.tag === "#text") {
    return mapMathSymbol(node.content);
  }
  const kids = parseMathmlChildren(node.inner || "");
  const rendered = kids.map(nodeToLatex);
  switch (node.tag) {
    case "mfrac":
      return `\\frac{${rendered[0] || ""}}{${rendered[1] || ""}}`;
    case "msup":
      return `{${rendered[0] || ""}}^{${rendered[1] || ""}}`;
    case "msub":
      return `{${rendered[0] || ""}}_{${rendered[1] || ""}}`;
    case "msubsup":
      return `{${rendered[0] || ""}}_{${rendered[1] || ""}}^{${rendered[2] || ""}}`;
    case "msqrt":
      return `\\sqrt{${rendered.join("")}}`;
    case "mroot":
      return `\\sqrt[${rendered[1] || ""}]{${rendered[0] || ""}}`;
    case "mfenced": {
      const openM = node.attrs?.match(/open="([^"]*)"/i);
      const closeM = node.attrs?.match(/close="([^"]*)"/i);
      const open = openM ? openM[1] : "(";
      const close = closeM ? closeM[1] : ")";
      return `\\left${open}${rendered.join("")}\\right${close}`;
    }
    case "mn":
    case "mo":
    case "mi":
    case "mtext":
      return mapMathSymbol(node.inner || "");
    case "mrow":
    case "mstyle":
    case "math":
    case "semantics":
    default:
      return rendered.join("");
  }
}

function mathmlToLatex(xml) {
  const cleanXml = xml.replace(/<!--[\s\S]*?-->/g, "");
  const latex = nodeToLatex({ tag: "math", attrs: "", inner: cleanXml })
    .replace(/\{\}/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return latex ? `$${latex}$` : "";
}

function cleanText(raw) {
  if (raw == null) return "";
  let s = String(raw);

  // Strip HTML comments before parsing MathML/tags.
  s = s.replace(/<!--[\s\S]*?-->/g, "");

  // Convert MathML blocks into inline LaTeX ($...$).
  s = s.replace(/<math\b[^>]*>([\s\S]*?)<\/math>/gi, (_, inner) => mathmlToLatex(inner));

  // Normalize line breaks.
  s = s.replace(/<br\s*\/?>/gi, "\n").replace(/<\/p>/gi, "\n");

  // Convert HTML superscripts/subscripts into inline LaTeX before stripping tags.
  s = s.replace(
    /(\([^()]{1,40}\)|[A-Za-z0-9.]+)\s*<sup>\s*([^<]{1,20}?)\s*<\/sup>/gi,
    (_, base, supRaw) => {
      const sup = decodeEntities(supRaw).trim();
      if (/^\d+(?:\.\d+)?$/.test(base) && (sup === "o" || sup === "O" || sup === "°")) {
        return `$${base}^{\\circ}$`;
      }
      return `$${base}^{${sup}}$`;
    }
  );
  s = s.replace(
    /(\([^()]{1,40}\)|log|Log|[A-Za-z0-9.]+)\s*<sub>\s*([^<]{1,20}?)\s*<\/sub>/gi,
    (_, base, subRaw) => {
      const sub = decodeEntities(subRaw).trim();
      if (/^log$/i.test(base)) {
        return `$\\log_{${sub}}$`;
      }
      return `$${base}_{${sub}}$`;
    }
  );
  s = s.replace(/<sup>\s*([^<]{1,20}?)\s*<\/sup>/gi, (_, supRaw) => {
    const sup = decodeEntities(supRaw).trim();
    return sup === "o" || sup === "O" || sup === "°" ? "$^{\\circ}$" : `$^{${sup}}$`;
  });
  s = s.replace(/<sub>\s*([^<]{1,20}?)\s*<\/sub>/gi, (_, subRaw) => {
    const sub = decodeEntities(subRaw).trim();
    return `$_{${sub}}$`;
  });

  // Strip any remaining HTML tags and decode all HTML entities.
  s = s.replace(/<[^>]+>/g, " ");
  s = decodeEntities(s);

  // Convert Unicode degrees, superscript digits, and roots outside existing $...$ blocks.
  const segments = s.split(/(\$[^$]+\$)/g);
  s = segments
    .map((seg, i) => {
      if (i % 2 === 1) return seg;
      return seg
        .replace(/(\d+(?:\.\d+)?)\s*°/g, (_, n) => `$${n}^{\\circ}$`)
        .replace(/√\s*(\([^)]+\)|[A-Za-z0-9]+)/g, (_, inner) => `$\\sqrt{${inner}}$`)
        .replace(/([A-Za-z0-9)])²/g, (_, b) => `$${b}^{2}$`)
        .replace(/([A-Za-z0-9)])³/g, (_, b) => `$${b}^{3}$`)
        .replace(/(\b\d+)\s*\/\s*(\d+\b)(?!\d)/g, (full, a, b, off, str) => {
          const prev = str.slice(Math.max(0, off - 2), off);
          if (/\d/.test(prev) || a.length > 3 || b.length > 3) return full;
          return full;
        });
    })
    .join("");

  // Merge adjacent inline $a$$b$ blocks into a single $ab$ block.
  let prev = "";
  while (s !== prev) {
    prev = s;
    s = s.replace(/(?<!\\)\$([^$\n]{1,120})\$\$([^$\n]{1,120})\$/g, "$$$1$2$");
  }

  return s
    .replace(/\{\}/g, "")
    .replace(/\u2014/g, "-")
    .replace(/[ \t]+/g, " ")
    .replace(/\s+\n/g, "\n")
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

  const rawSection = item.section ? cleanText(item.section) || null : null;
  const sectionInstruction =
    rawSection && /^\$?(?:\\int|∫|\\sum|\\prod|\\sqrt|\\pi|\\theta|\\alpha|\\beta|\\times|\\div|\+|-)\s*\$?$/.test(rawSection.trim())
      ? null
      : rawSection;

  return {
    external_source: "aloc",
    external_id: String(item.id),
    exam_body: examBody,
    subject_code: subjectCode,
    exam_year: Number.isFinite(yearNum) && yearNum > 1970 && yearNum < 2100 ? Math.round(yearNum) : null,
    paper_type: "objective",
    section_instruction: sectionInstruction,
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
