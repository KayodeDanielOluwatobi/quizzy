import { createHash } from "crypto";
import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { createClient } from "@supabase/supabase-js";
import { logAiHealth } from "@/lib/aiHealth";
import type {
  StudyMaterial,
  StudyOverviewContent,
  StudyReferenceLink,
  StudyWikimediaImage,
  StudyYouTubeVideo,
} from "@/types/quiz";

interface StudyOverviewRequestBody {
  courseCode?: string;
  courseTitle?: string;
  sectionTitle?: string;
  question?: string;
  correctAnswer?: string | string[];
  options?: string[];
  baseExplanation?: string;
}

// Per-user in-memory sliding window rate limiter (10 uncached overviews / 60s)
const overviewRateBuckets = new Map<string, number[]>();

function isOverviewRateLimited(userId: string): boolean {
  const now = Date.now();
  const windowMs = 60_000;
  const maxRequests = 10;
  const recent = (overviewRateBuckets.get(userId) || []).filter(
    (ts) => now - ts < windowMs
  );
  if (recent.length >= maxRequests) {
    overviewRateBuckets.set(userId, recent);
    return true;
  }
  recent.push(now);
  overviewRateBuckets.set(userId, recent);
  return false;
}

function stripEmDashes(text: string): string {
  return text
    .replace(/\u2014/g, ", ")
    .replace(/\s+\u2013\s+/g, ", ")
    .replace(/\s+,/g, ",");
}

function sanitizeDeep<T>(val: T): T {
  if (typeof val === "string") {
    return stripEmDashes(val) as unknown as T;
  }
  if (Array.isArray(val)) {
    return val.map((item) => sanitizeDeep(item)) as unknown as T;
  }
  if (val && typeof val === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val)) {
      out[k] = sanitizeDeep(v);
    }
    return out as T;
  }
  return val;
}

function buildCacheKey(
  courseCode: string,
  sectionTitle: string,
  question: string
): string {
  const norm = `${courseCode.trim().toLowerCase()}|${sectionTitle
    .trim()
    .toLowerCase()}|${question.trim().replace(/\s+/g, " ").toLowerCase()}`;
  return createHash("sha256").update(norm).digest("hex");
}

function sanitizeSafeUrl(raw?: string): string | null {
  if (!raw) return null;
  try {
    const u = new URL(raw.trim());
    if (u.protocol === "https:" || u.protocol === "http:") {
      return u.toString();
    }
  } catch {
    // Ignore malformed URLs
  }
  return null;
}

async function callGroqOverview(
  prompt: string,
  apiKey: string
): Promise<StudyOverviewContent | null> {
  try {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "openai/gpt-oss-20b",
        reasoning_effort: "low",
        temperature: 0.65,
        max_tokens: 1800,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              "You are the best, warmest university educator in the world. Return ONLY valid JSON matching the requested schema. Never use em dashes.",
          },
          { role: "user", content: prompt },
        ],
      }),
    });

    if (!res.ok) return null;
    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const raw = data?.choices?.[0]?.message?.content?.trim();
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Partial<StudyOverviewContent>;
    if (!parsed.title || !Array.isArray(parsed.sections)) return null;
    return normalizeOverview(parsed);
  } catch {
    return null;
  }
}

async function callGeminiOverview(
  prompt: string,
  apiKey: string
): Promise<StudyOverviewContent | null> {
  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: prompt,
      config: {
        temperature: 0.65,
        responseMimeType: "application/json",
      },
    });
    const raw = response.text?.trim();
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StudyOverviewContent>;
    if (!parsed.title || !Array.isArray(parsed.sections)) return null;
    return normalizeOverview(parsed);
  } catch {
    return null;
  }
}

function normalizeOverview(
  raw: Partial<StudyOverviewContent>
): StudyOverviewContent {
  const safeRefs: StudyReferenceLink[] = Array.isArray(raw.referenceLinks)
    ? raw.referenceLinks
        .map((r) => {
          const url = sanitizeSafeUrl(r?.url);
          if (!url || !r?.title) return null;
          return {
            title: String(r.title).slice(0, 140),
            url,
            source: String(r.source || "Reference").slice(0, 60),
            snippet: r.snippet ? String(r.snippet).slice(0, 220) : undefined,
          };
        })
        .filter((x): x is NonNullable<typeof x> => Boolean(x))
        .slice(0, 4)
    : [];

  const diagramSteps = Array.isArray(raw.diagram?.steps)
    ? raw.diagram.steps
        .filter((s) => s?.label && s?.detail)
        .slice(0, 6)
        .map((s) => ({
          label: String(s.label).slice(0, 80),
          detail: String(s.detail).slice(0, 180),
        }))
    : [];

  return sanitizeDeep({
    title: String(raw.title || "Topic Deep Dive").slice(0, 140),
    prerequisites: Array.isArray(raw.prerequisites)
      ? raw.prerequisites
          .filter((p) => p?.concept && p?.explanation)
          .slice(0, 4)
          .map((p) => ({
            concept: String(p.concept).slice(0, 100),
            explanation: String(p.explanation).slice(0, 500),
          }))
      : [],
    sections: Array.isArray(raw.sections)
      ? raw.sections
          .filter((s) => s?.heading && s?.body)
          .slice(0, 5)
          .map((s) => ({
            heading: String(s.heading).slice(0, 120),
            body: String(s.body).slice(0, 1400),
            bullets: Array.isArray(s.bullets)
              ? s.bullets.map((b) => String(b).slice(0, 300)).slice(0, 6)
              : undefined,
            callout: s.callout ? String(s.callout).slice(0, 320) : undefined,
          }))
      : [],
    analogy: String(
      raw.analogy ||
        "Think of this pathway like an assembly line where each enzyme acts as a specialized station keeping flow moving."
    ).slice(0, 600),
    memoryAnchor: String(
      raw.memoryAnchor || "Anchor the key rate-limiting rule before memorizing details."
    ).slice(0, 260),
    diagram:
      diagramSteps.length >= 2
        ? {
            title: String(raw.diagram?.title || "Step-by-step concept flow").slice(
              0,
              100
            ),
            steps: diagramSteps,
          }
        : undefined,
    referenceLinks: safeRefs,
    youtubeSearchQuery: raw.youtubeSearchQuery
      ? String(raw.youtubeSearchQuery).slice(0, 100)
      : undefined,
    wikimediaSearchTerm:
      typeof raw.wikimediaSearchTerm === "string"
        ? raw.wikimediaSearchTerm.trim().slice(0, 80)
        : undefined,
    imageSearchQueries: Array.isArray(raw.imageSearchQueries)
      ? raw.imageSearchQueries
          .map((q) => String(q || "").trim().slice(0, 80))
          .filter((q) => q.length >= 2)
          .slice(0, 3)
      : undefined,
    academicDomain:
      raw.academicDomain === "biomedical" ||
      raw.academicDomain === "engineering" ||
      raw.academicDomain === "math" ||
      raw.academicDomain === "general"
        ? raw.academicDomain
        : "general",
  });
}

async function fetchYouTubeWithApiKey(
  query: string,
  apiKey: string
): Promise<StudyYouTubeVideo[]> {
  try {
    const url = new URL("https://www.googleapis.com/youtube/v3/search");
    url.searchParams.set("part", "snippet");
    url.searchParams.set("type", "video");
    url.searchParams.set("videoDuration", "medium");
    url.searchParams.set("relevanceLanguage", "en");
    url.searchParams.set("safeSearch", "strict");
    url.searchParams.set("maxResults", "8");
    url.searchParams.set("q", query);
    url.searchParams.set("key", apiKey);

    const res = await fetch(url.toString());
    if (!res.ok) return [];
    const data = (await res.json()) as {
      items?: {
        id?: { videoId?: string };
        snippet?: {
          title?: string;
          channelTitle?: string;
          thumbnails?: { high?: { url?: string }; medium?: { url?: string } };
        };
      }[];
    };

    const out: StudyYouTubeVideo[] = [];
    for (const item of data.items || []) {
      const videoId = item.id?.videoId;
      const title = item.snippet?.title;
      if (!videoId || !title || /#shorts/i.test(title)) continue;
      out.push({
        videoId,
        title: stripEmDashes(title),
        channelTitle: stripEmDashes(item.snippet?.channelTitle || "YouTube"),
        thumbnailUrl:
          item.snippet?.thumbnails?.high?.url ||
          item.snippet?.thumbnails?.medium?.url ||
          `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        url: `https://www.youtube.com/watch?v=${videoId}`,
      });
      if (out.length >= 5) break;
    }
    return out;
  } catch {
    return [];
  }
}

async function fetchYouTubeFallbackSearch(
  query: string
): Promise<StudyYouTubeVideo[]> {
  try {
    const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(
      query
    )}`;
    const res = await fetch(searchUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        "Accept-Language": "en-US,en;q=0.9",
      },
    });
    if (!res.ok) return [];
    const html = await res.text();
    const match = html.match(/var ytInitialData = (\{.*?\});<\/script>/);
    if (!match) return [];

    const initialData = JSON.parse(match[1]) as unknown;
    const videos: StudyYouTubeVideo[] = [];
    const seen = new Set<string>();

    const walk = (node: unknown) => {
      if (!node || typeof node !== "object" || videos.length >= 5) return;
      const record = node as Record<string, unknown>;
      if (record.videoRenderer && typeof record.videoRenderer === "object") {
        const v = record.videoRenderer as {
          videoId?: string;
          title?: { runs?: { text?: string }[] };
          lengthText?: { simpleText?: string };
          ownerText?: { runs?: { text?: string }[] };
          navigationEndpoint?: {
            commandMetadata?: { webCommandMetadata?: { url?: string } };
          };
        };
        const vid = v.videoId;
        const title = v.title?.runs?.map((r) => r.text || "").join("") || "";
        const duration = v.lengthText?.simpleText || "";
        const channelTitle = v.ownerText?.runs?.[0]?.text || "YouTube";
        const navUrl =
          v.navigationEndpoint?.commandMetadata?.webCommandMetadata?.url || "";

        if (
          vid &&
          !seen.has(vid) &&
          title &&
          duration &&
          !navUrl.startsWith("/shorts/") &&
          !/#shorts/i.test(title)
        ) {
          seen.add(vid);
          videos.push({
            videoId: vid,
            title: stripEmDashes(title),
            channelTitle: stripEmDashes(channelTitle),
            duration,
            thumbnailUrl: `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
            url: `https://www.youtube.com/watch?v=${vid}`,
          });
        }
      }
      if (Array.isArray(node)) {
        for (const item of node) walk(item);
      } else {
        for (const value of Object.values(record)) walk(value);
      }
    };

    walk(initialData);
    return videos;
  } catch {
    return [];
  }
}

const IMAGE_STOPWORDS = new Set([
  "a",
  "an",
  "the",
  "of",
  "in",
  "on",
  "to",
  "for",
  "and",
  "or",
  "with",
  "diagram",
  "chart",
  "illustration",
  "image",
  "picture",
  "structure",
  "labelled",
  "labeled",
  "schematic",
  "figure",
  "graph",
  "pathway",
  "mechanism",
  "general",
  "overview",
]);

const BLOCKED_IMAGE_REGEX =
  /(portrait|headshot|selfie|logo|flag|coat[_ ]of[_ ]arms|signature|stamp|book[_ ]cover|cover|statue|grave|building|university|campus|professor|scientist|nobel|medal|award|icon|button|wiki|commons-logo|map[_ ]of|location[_ ]map|ramachandran)/i;

function extractCoreTokens(text: string): string[] {
  const seen = new Set<string>();
  const tokens: string[] = [];
  for (const part of text.toLowerCase().split(/[^a-z0-9]+/)) {
    if (part.length < 3 || IMAGE_STOPWORDS.has(part) || seen.has(part)) continue;
    seen.add(part);
    tokens.push(part);
  }
  return tokens;
}

function cleanWikiSearchTerm(term: string): string {
  return term
    .replace(
      /\b(diagram|illustration|labelled|labeled|chart|schematic|picture|image|figure|overview)\b/gi,
      " "
    )
    .replace(/\s+/g, " ")
    .trim();
}

async function fetchWikipediaRelevantImages(
  cleanedTerm: string,
  coreTokens: string[],
  maxCount = 3
): Promise<StudyWikimediaImage[]> {
  try {
    const url = `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
      cleanedTerm
    )}&gsrlimit=8&prop=pageimages|info&piprop=thumbnail|name&pithumbsize=800&inprop=url&format=json&origin=*`;

    const res = await fetch(url, {
      headers: { "User-Agent": "SabilityEduApp/1.0 (student-learning)" },
      signal: AbortSignal.timeout(3500),
    });
    if (!res.ok) return [];

    const data = (await res.json()) as {
      query?: {
        pages?: Record<
          string,
          {
            index?: number;
            title?: string;
            fullurl?: string;
            pageimage?: string;
            thumbnail?: {
              source?: string;
              width?: number;
              height?: number;
            };
          }
        >;
      };
    };

    const pages = Object.values(data.query?.pages || {}).sort(
      (a, b) => (a.index ?? 999) - (b.index ?? 999)
    );

    const results: StudyWikimediaImage[] = [];
    const seen = new Set<string>();

    for (const page of pages) {
      if (results.length >= maxCount) break;
      const thumb = page.thumbnail;
      const title = page.title?.trim();
      if (!thumb?.source || !title) continue;
      if ((thumb.width ?? 0) < 260) continue;
      if (thumb.width && thumb.height) {
        const aspect = thumb.width / thumb.height;
        if (aspect < 0.35 || aspect > 3.2) continue;
      }
      if (page.pageimage && BLOCKED_IMAGE_REGEX.test(page.pageimage)) {
        continue;
      }

      const lowerTitle = title.toLowerCase();
      const lowerTerm = cleanedTerm.toLowerCase();
      const tokenMatch =
        coreTokens.length === 0 ||
        coreTokens.some((tok) => lowerTitle.includes(tok)) ||
        lowerTerm.includes(lowerTitle);
      if (!tokenMatch) continue;

      const dedupeKey = `${title.toLowerCase()}|${thumb.source.split("?")[0]}`;
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);

      results.push({
        title: stripEmDashes(title).slice(0, 120),
        imageUrl: thumb.source,
        pageUrl: page.fullurl || thumb.source,
        attribution: "Wikipedia / Wikimedia Commons",
      });
    }

    return results;
  } catch {
    return [];
  }
}

async function fetchCommonsRankedDiagrams(
  cleanedTerm: string,
  coreTokens: string[],
  contextTokens: string[],
  maxCount = 5
): Promise<StudyWikimediaImage[]> {
  try {
    const apiUrl = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(
      cleanedTerm
    )}&gsrlimit=20&prop=imageinfo&iiprop=url|mime|size|extmetadata&iiurlwidth=800&format=json&origin=*`;

    const res = await fetch(apiUrl, {
      headers: { "User-Agent": "SabilityEduApp/1.0 (student-learning)" },
      signal: AbortSignal.timeout(3500),
    });
    if (!res.ok) return [];

    const data = (await res.json()) as {
      query?: {
        pages?: Record<
          string,
          {
            index?: number;
            title?: string;
            imageinfo?: {
              url?: string;
              thumburl?: string;
              descriptionurl?: string;
              mime?: string;
              width?: number;
              height?: number;
              extmetadata?: {
                Artist?: { value?: string };
              };
            }[];
          }
        >;
      };
    };

    const pages = Object.values(data.query?.pages || {}).sort(
      (a, b) => (a.index ?? 999) - (b.index ?? 999)
    );

    const ranked: { score: number; image: StudyWikimediaImage }[] = [];

    for (const page of pages) {
      const info = page.imageinfo?.[0];
      if (!info) continue;
      if (
        info.mime !== "image/png" &&
        info.mime !== "image/jpeg" &&
        info.mime !== "image/svg+xml"
      ) {
        continue;
      }
      if ((info.width ?? 0) < 240 || (info.height ?? 0) < 140) continue;
      if (info.width && info.height) {
        const aspect = info.width / info.height;
        if (aspect < 0.35 || aspect > 3.2) continue;
      }

      const imageUrl = info.thumburl || info.url;
      if (!imageUrl) continue;

      const cleanTitle = (page.title || cleanedTerm)
        .replace(/^File:/i, "")
        .replace(/\.[^.]+$/, "")
        .replace(/_/g, " ");

      if (BLOCKED_IMAGE_REGEX.test(cleanTitle)) continue;

      const lowerTitle = cleanTitle.toLowerCase();
      let titleHits = 0;
      for (const tok of coreTokens) {
        if (lowerTitle.includes(tok)) titleHits++;
      }

      if (titleHits < 1) continue;
      if (coreTokens.length >= 2 && titleHits / coreTokens.length < 0.5) {
        continue;
      }

      let contextHits = 0;
      for (const tok of contextTokens) {
        if (lowerTitle.includes(tok)) contextHits++;
      }

      const formatBonus =
        info.mime === "image/svg+xml" ? 3 : info.mime === "image/png" ? 2 : 0;
      const score =
        titleHits * 10 +
        contextHits * 2 +
        formatBonus -
        (page.index ?? 10) * 0.4;

      const rawArtist = info.extmetadata?.Artist?.value
        ?.replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim();

      ranked.push({
        score,
        image: {
          title: stripEmDashes(cleanTitle).slice(0, 120),
          imageUrl,
          pageUrl: info.descriptionurl || imageUrl,
          attribution: rawArtist
            ? `Wikimedia Commons (${rawArtist.slice(0, 50)})`
            : "Wikimedia Commons",
        },
      });
    }

    ranked.sort((a, b) => b.score - a.score);
    const out: StudyWikimediaImage[] = [];
    const seen = new Set<string>();
    for (const item of ranked) {
      if (out.length >= maxCount) break;
      const key = item.image.imageUrl.split("?")[0];
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(item.image);
    }
    return out;
  } catch {
    return [];
  }
}

type AcademicDomain = "biomedical" | "engineering" | "math" | "general";

function formatImageSourceLabel(rawUrl: string): string {
  try {
    const host = new URL(rawUrl).hostname.replace(/^www\./, "").toLowerCase();
    if (host.includes("openstax.org")) return "OpenStax";
    if (host.includes("libretexts.org")) return "LibreTexts";
    if (host.includes("ncbi.nlm.nih.gov")) return "NCBI Bookshelf";
    if (host.includes("engineeringtoolbox.com")) return "Engineering ToolBox";
    if (host.includes("khanacademy.org")) return "Khan Academy";
    if (host.includes("wikimedia.org") || host.includes("wikipedia.org")) {
      return "Wikimedia Commons";
    }
    return host;
  } catch {
    return "Educational source";
  }
}

/*
// Disabled temporarily: NIH Open-i figures frequently failed to load or returned off-topic clinical photos.
async function fetchOpenIImages(
  query: string,
  coreTokens: string[],
  maxCount = 3
): Promise<StudyWikimediaImage[]> {
  try {
    const url = `https://openi.nlm.nih.gov/api/search?query=${encodeURIComponent(
      query
    )}&m=1&n=6&it=xg`;
    const res = await fetch(url, {
      headers: { "User-Agent": "SabilityEduApp/1.0 (student-learning)" },
      signal: AbortSignal.timeout(3500),
    });
    if (!res.ok) return [];

    const data = (await res.json()) as {
      list?: {
        title?: string;
        imgLarge?: string;
        imgThumb?: string;
        image?: { caption?: string };
        pmc_url?: string;
        articleUrl?: string;
      }[];
    };

    const out: StudyWikimediaImage[] = [];
    for (const item of data.list || []) {
      if (out.length >= maxCount) break;
      const rawImg = item.imgLarge || item.imgThumb;
      if (!rawImg) continue;
      const imageUrl = rawImg.startsWith("http")
        ? rawImg
        : `https://openi.nlm.nih.gov${rawImg.startsWith("/") ? "" : "/"}${rawImg}`;
      const titleText = stripEmDashes(
        String(item.title || item.image?.caption || query)
          .replace(/<[^>]+>/g, " ")
          .replace(/\s+/g, " ")
          .trim()
      );
      const captionText = String(item.image?.caption || "")
        .replace(/<[^>]+>/g, " ")
        .toLowerCase();
      const hay = `${titleText.toLowerCase()} ${captionText}`;
      if (BLOCKED_IMAGE_REGEX.test(hay)) continue;
      if (
        coreTokens.length > 0 &&
        !coreTokens.some((tok) => hay.includes(tok))
      ) {
        continue;
      }

      const rawPage = item.pmc_url || item.articleUrl || imageUrl;
      const pageUrl = rawPage.startsWith("http")
        ? rawPage
        : `https://openi.nlm.nih.gov${rawPage.startsWith("/") ? "" : "/"}${rawPage}`;

      out.push({
        title: titleText.slice(0, 120) || query,
        imageUrl,
        pageUrl,
        attribution: "NIH Open-i / PubMed Central",
      });
    }
    return out;
  } catch {
    return [];
  }
}
*/

async function fetchSerperEducationalImages(
  query: string,
  domain: AcademicDomain,
  apiKey: string,
  maxCount = 4
): Promise<StudyWikimediaImage[]> {
  try {
    const siteFilter =
      domain === "biomedical"
        ? "(site:ncbi.nlm.nih.gov OR site:bio.libretexts.org OR site:openstax.org OR site:commons.wikimedia.org)"
        : domain === "engineering"
          ? "(site:eng.libretexts.org OR site:openstax.org OR site:engineeringtoolbox.com OR site:commons.wikimedia.org)"
          : domain === "math"
            ? "(site:math.libretexts.org OR site:openstax.org OR site:khanacademy.org OR site:commons.wikimedia.org)"
            : "(site:libretexts.org OR site:openstax.org OR site:khanacademy.org OR site:commons.wikimedia.org)";

    const res = await fetch("https://google.serper.dev/images", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-KEY": apiKey,
      },
      body: JSON.stringify({
        q: `${query} ${siteFilter}`,
        num: 8,
      }),
      signal: AbortSignal.timeout(3500),
    });
    if (!res.ok) return [];

    const data = (await res.json()) as {
      images?: {
        title?: string;
        imageUrl?: string;
        link?: string;
        imageWidth?: number;
        imageHeight?: number;
      }[];
    };

    const out: StudyWikimediaImage[] = [];
    for (const img of data.images || []) {
      if (out.length >= maxCount) break;
      const imageUrl = img.imageUrl?.trim();
      const pageUrl = img.link?.trim() || imageUrl;
      if (!imageUrl || !/^https?:\/\//i.test(imageUrl)) continue;
      if (img.imageWidth && img.imageWidth < 240) continue;
      if (img.imageHeight && img.imageHeight < 140) continue;
      const cleanTitle = stripEmDashes((img.title || query).trim()).slice(
        0,
        120
      );
      if (BLOCKED_IMAGE_REGEX.test(cleanTitle)) continue;

      out.push({
        title: cleanTitle || query,
        imageUrl,
        pageUrl: pageUrl && /^https?:\/\//i.test(pageUrl) ? pageUrl : imageUrl,
        attribution: formatImageSourceLabel(pageUrl || imageUrl),
      });
    }
    return out;
  } catch {
    return [];
  }
}

async function fetchAcademicImages(
  rawQueries: string[],
  domain: AcademicDomain,
  contextTitle?: string
): Promise<StudyWikimediaImage[]> {
  const uniqueQueries: string[] = [];
  const seenQ = new Set<string>();
  for (const raw of rawQueries) {
    const cleaned = cleanWikiSearchTerm(raw);
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seenQ.has(key)) continue;
    seenQ.add(key);
    uniqueQueries.push(cleaned);
    if (uniqueQueries.length >= 2) break;
  }
  if (uniqueQueries.length === 0) return [];

  const contextTokens = extractCoreTokens(contextTitle || "");
  const primaryQuery = uniqueQueries[0];

  const wikiTasks = uniqueQueries.map((q) => {
    const tokens = extractCoreTokens(q);
    if (tokens.length === 0) return Promise.resolve([] as StudyWikimediaImage[]);
    return Promise.all([
      fetchWikipediaRelevantImages(q, tokens, 2),
      fetchCommonsRankedDiagrams(q, tokens, contextTokens, 3),
    ]).then(([leads, diagrams]) => [...leads, ...diagrams]);
  });

  /*
  const primaryTokens = extractCoreTokens(primaryQuery);
  const openITask =
    domain === "biomedical" && primaryTokens.length > 0
      ? fetchOpenIImages(primaryQuery, primaryTokens, 3)
      : Promise.resolve([] as StudyWikimediaImage[]);
  */

  const wikiGroups = await Promise.all(wikiTasks);

  const combined: StudyWikimediaImage[] = [];
  const seenKeys = new Set<string>();

  const pushUnique = (items: StudyWikimediaImage[]) => {
    for (const img of items) {
      if (combined.length >= 5) break;
      const urlBase = img.imageUrl.split("?")[0].toLowerCase();
      const filename = urlBase.split("/").pop() || urlBase;
      if (seenKeys.has(urlBase) || seenKeys.has(filename)) continue;
      seenKeys.add(urlBase);
      seenKeys.add(filename);
      combined.push(img);
    }
  };

  for (const group of wikiGroups) {
    pushUnique(group);
  }
  // if (openIResults.length > 0) {
  //   pushUnique(openIResults);
  // }

  const serperKey = process.env.SERPER_API_KEY?.trim();
  if (combined.length < 4 && serperKey) {
    const serperResults = await fetchSerperEducationalImages(
      primaryQuery,
      domain,
      serperKey,
      5 - combined.length
    );
    pushUnique(serperResults);
  }

  return combined;
}

async function fetchWikipediaLinks(
  term: string
): Promise<StudyReferenceLink[]> {
  try {
    const url = `https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(
      term
    )}&limit=2&namespace=0&format=json`;
    const res = await fetch(url, {
      headers: { "User-Agent": "SabilityEduApp/1.0" },
    });
    if (!res.ok) return [];
    const data = (await res.json()) as [
      string,
      string[],
      string[],
      string[],
    ];
    const titles = data[1] || [];
    const urls = data[3] || [];
    const links: StudyReferenceLink[] = [];
    for (let i = 0; i < titles.length; i++) {
      const safeUrl = sanitizeSafeUrl(urls[i]);
      if (titles[i] && safeUrl) {
        links.push({
          title: stripEmDashes(titles[i]),
          url: safeUrl,
          source: "Wikipedia",
          snippet: `Reference article on ${stripEmDashes(titles[i])}.`,
        });
      }
    }
    return links;
  } catch {
    return [];
  }
}

function buildLocalFallbackOverview(
  body: StudyOverviewRequestBody
): StudyOverviewContent {
  const base = stripEmDashes((body.baseExplanation || "").trim());
  const correctText = Array.isArray(body.correctAnswer)
    ? body.correctAnswer.join(", ")
    : String(body.correctAnswer || "");

  return {
    title: stripEmDashes(body.sectionTitle || "Core Concept Breakdown"),
    prerequisites: [
      {
        concept: "Core foundation",
        explanation:
          "Start by identifying the main structure, pathway, or rule the question tests before comparing distractors.",
      },
    ],
    sections: [
      {
        heading: "Key explanation",
        body:
          base ||
          `The correct answer focuses on ${correctText || "the highlighted option"}. Review the mechanism carefully and contrast it with each alternative.`,
        bullets: correctText ? [`Target answer: ${correctText}`] : undefined,
      },
    ],
    analogy:
      "Think of each concept as a checklist item: verify what starts the process, what regulates it, and what comes out at the end.",
    memoryAnchor:
      base.split(/(?<=[.!?])\s+/)[0] ||
      "Focus on the distinguishing mechanism rather than guessing.",
    referenceLinks: [],
  };
}

export async function POST(req: Request) {
  const reqStartedAt = Date.now();
  try {
    const authHeader = req.headers.get("authorization") || "";
    const token = authHeader.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : "";

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

    if (!supabaseUrl || !supabaseAnonKey) {
      return NextResponse.json(
        { error: "Server configuration missing." },
        { status: 500 }
      );
    }

    if (!token) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const authClient = createClient(supabaseUrl, supabaseAnonKey);
    const { data: userData, error: userError } =
      await authClient.auth.getUser(token);
    if (userError || !userData?.user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const body = (await req.json().catch(() => ({}))) as StudyOverviewRequestBody;
    const courseCode = String(body.courseCode || "COURSE").trim().slice(0, 40);
    const sectionTitle = String(body.sectionTitle || "General")
      .trim()
      .slice(0, 140);
    const questionText = String(body.question || "").trim();

    if (!questionText) {
      return NextResponse.json(
        { error: "Missing question context." },
        { status: 400 }
      );
    }

    const scopedClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    });

    // Fetch rich source materials for this course/section
    const { data: materialRows } = await scopedClient
      .from("study_materials")
      .select("id, course_code, section_title, title, url, material_type, description")
      .eq("course_code", courseCode)
      .order("created_at", { ascending: true });

    const materials = ((materialRows as StudyMaterial[] | null) || []).filter(
      (m) => !m.section_title || m.section_title === sectionTitle
    );

    const cacheKey = buildCacheKey(courseCode, sectionTitle, questionText);

    // 1. Global shared cache lookup (zero AI/YouTube cost on any cache hit)
    const { data: cachedRow } = await scopedClient
      .from("study_overviews")
      .select("overview_json, youtube_videos, model_used")
      .eq("cache_key", cacheKey)
      .maybeSingle();

    if (cachedRow?.overview_json) {
      return NextResponse.json({
        cached: true,
        materials,
        overview: cachedRow.overview_json as StudyOverviewContent,
        youtubeVideos: (cachedRow.youtube_videos as StudyYouTubeVideo[]) || [],
        modelUsed: cachedRow.model_used || "cached",
      });
    }

    if (isOverviewRateLimited(userData.user.id)) {
      return NextResponse.json(
        { error: "Too many study overview requests. Please wait a minute." },
        { status: 429 }
      );
    }

    const { data: validCourseRows } = await scopedClient
      .from("course_sections")
      .select("id")
      .eq("course_code", courseCode)
      .limit(1);

    if (!validCourseRows || validCourseRows.length === 0) {
      return NextResponse.json(
        { error: "Unknown course code." },
        { status: 400 }
      );
    }

    // 2. Generate comprehensive "Best Teacher Ever" AI overview once
    const answerText = Array.isArray(body.correctAnswer)
      ? body.correctAnswer.join(", ")
      : String(body.correctAnswer || "");

    const prompt = `Imagine you are the best, most caring university teacher ever known.
Teach this topic so deeply, clearly, and lovingly that any student absorbs it fast, understands the "why" to the core, and remembers it forever.
Before teaching the core concept, ALWAYS explain what the student needs to know first (prerequisites / foundational building blocks) so nothing feels confusing or skipped.

Course: ${courseCode} (${String(body.courseTitle || courseCode).slice(0, 120)})
Topic / Module: ${sectionTitle}
Question: "${questionText.slice(0, 900)}"
Correct Answer: "${answerText.slice(0, 400)}"
Existing Reference Explanation: "${String(body.baseExplanation || "").slice(0, 1200)}"

Formatting & accuracy rules:
1. NEVER use em dashes anywhere (no "\u2014"). Use commas, periods, or colons instead.
2. You may use **bold** emphasis inside body and bullets for key enzymes, rules, or terms, write chemical formulas cleanly (e.g. C6H12O6, ATP, NAD+, Mg2+, CO2), and use standard LaTeX ($...$ for inline math, $$...$$ for display equations, properly JSON-escaped like \\frac{a}{b}, \\int, \\sqrt{x}) whenever explaining mathematical, physics, or engineering formulas.
3. Make "prerequisites" 2 to 3 warm, crystal-clear foundational concepts needed before understanding this question.
4. Make "sections" 2 to 4 structured teaching blocks ("heading", "body", optional "bullets", optional "callout" warning about exam traps).
5. Provide "diagram": a short step-by-step concept flow ("title" + 3 to 5 "steps" with "label" and "detail").
6. Provide "youtubeSearchQuery": 5 to 8 focused keywords to find the best university lecture video for this exact topic.
7. Set "academicDomain" to one of: "biomedical", "engineering", "math", or "general" based on the course subject.
8. Provide "wikimediaSearchTerm": the exact 1 to 3 word Wikipedia article title for the core scientific concept (e.g. "Amino acid", "Glycolysis", "Bending moment", "Sine wave", "Supply and demand"). Do NOT add generic words like "diagram", "chart", or "backbone".
9. Provide "imageSearchQueries": an array of 2 to 3 distinct, specific visual diagram queries covering complementary angles of the topic (works for engineering, math, physics, arts, commerce, and medical subjects alike).
10. In "referenceLinks", include 1 to 2 reputable educational URLs (such as https://en.wikipedia.org/wiki/... or https://www.ncbi.nlm.nih.gov/books/... or https://openstax.org/... or https://libretexts.org/...) if confident they exist; otherwise leave empty.

Return ONLY valid JSON:
{
  "title": "string",
  "prerequisites": [
    { "concept": "string", "explanation": "string" }
  ],
  "sections": [
    {
      "heading": "string",
      "body": "string",
      "bullets": ["string"],
      "callout": "string"
    }
  ],
  "analogy": "string",
  "memoryAnchor": "string",
  "diagram": {
    "title": "string",
    "steps": [
      { "label": "string", "detail": "string" }
    ]
  },
  "referenceLinks": [
    { "title": "string", "url": "https://...", "source": "string", "snippet": "string" }
  ],
  "youtubeSearchQuery": "string",
  "wikimediaSearchTerm": "string",
  "imageSearchQueries": ["string", "string"],
  "academicDomain": "biomedical" | "engineering" | "math" | "general"
}`;

    const groqKey = process.env.GROQ_API_KEY?.trim();
    const geminiKey = process.env.GEMINI_API_KEY?.trim();

    let overview: StudyOverviewContent | null = null;
    let modelUsed = "fallback";

    if (groqKey) {
      overview = await callGroqOverview(prompt, groqKey);
      if (overview) modelUsed = "groq:gpt-oss-20b";
    }
    if (!overview && geminiKey) {
      overview = await callGeminiOverview(prompt, geminiKey);
      if (overview) modelUsed = "gemini:3.5-flash-lite";
    }

    const ytQuery =
      overview?.youtubeSearchQuery ||
      `${courseCode} ${sectionTitle} lecture explained`;
    const wmTerm =
      overview && typeof overview.wikimediaSearchTerm === "string"
        ? overview.wikimediaSearchTerm
        : sectionTitle;
    const domain: AcademicDomain = overview?.academicDomain || "general";
    const imageQueries = Array.from(
      new Set(
        [
          ...(overview?.imageSearchQueries || []),
          ...(wmTerm ? [wmTerm] : []),
        ].filter((q) => q && q.trim().length >= 2)
      )
    ).slice(0, 3);
    const ytKey = process.env.YOUTUBE_API_KEY?.trim();

    const [ytVideos, wmImages, wikiLinks] = await Promise.all([
      ytKey
        ? fetchYouTubeWithApiKey(ytQuery, ytKey).then((v) =>
            v.length > 0 ? v : fetchYouTubeFallbackSearch(ytQuery)
          )
        : fetchYouTubeFallbackSearch(ytQuery),
      imageQueries.length > 0
        ? fetchAcademicImages(imageQueries, domain, overview?.title || sectionTitle)
        : Promise.resolve([]),
      wmTerm ? fetchWikipediaLinks(wmTerm) : Promise.resolve([]),
    ]);

    if (!overview) {
      logAiHealth({
        endpoint: "/api/study/overview",
        provider: "fallback",
        status: "fallback",
        latencyMs: Date.now() - reqStartedAt,
        fallbackUsed: true,
      });
      const fallbackOverview = buildLocalFallbackOverview(body);
      fallbackOverview.wikimediaImages = wmImages;
      fallbackOverview.wikimediaImage = wmImages[0] ?? null;
      fallbackOverview.referenceLinks = wikiLinks;
      return NextResponse.json({
        cached: false,
        materials,
        overview: fallbackOverview,
        youtubeVideos: ytVideos,
        modelUsed: "fallback",
      });
    }

    overview.wikimediaImages = wmImages;
    overview.wikimediaImage = wmImages[0] ?? null;
    if (wikiLinks.length > 0) {
      const existingUrls = new Set(
        overview.referenceLinks.map((r) => r.url.toLowerCase())
      );
      for (const link of wikiLinks) {
        if (!existingUrls.has(link.url.toLowerCase())) {
          overview.referenceLinks.push(link);
        }
      }
      overview.referenceLinks = overview.referenceLinks.slice(0, 4);
    }

    // 3. Persist to global cache so every subsequent user worldwide skips AI/YouTube calls
    await scopedClient.from("study_overviews").upsert(
      {
        cache_key: cacheKey,
        course_code: courseCode,
        section_title: sectionTitle,
        question_text: questionText.slice(0, 1200),
        overview_json: overview,
        youtube_videos: ytVideos,
        model_used: modelUsed,
      },
      { onConflict: "cache_key", ignoreDuplicates: true }
    );

    logAiHealth({
      endpoint: "/api/study/overview",
      provider: modelUsed.startsWith("groq")
        ? "groq"
        : modelUsed.startsWith("gemini")
          ? "gemini"
          : "fallback",
      status: "ok",
      latencyMs: Date.now() - reqStartedAt,
      fallbackUsed: false,
    });

    return NextResponse.json({
      cached: false,
      materials,
      overview,
      youtubeVideos: ytVideos,
      modelUsed,
    });
  } catch (err) {
    console.error("Sability /api/study/overview error:", err);
    logAiHealth({
      endpoint: "/api/study/overview",
      provider: "none",
      status: "error",
      latencyMs: Date.now() - reqStartedAt,
      fallbackUsed: false,
      errorCode: err instanceof Error ? err.name : "overview_error",
    });
    return NextResponse.json(
      { error: "Unable to load topic study overview." },
      { status: 500 }
    );
  }
}
