import { supabase } from "@/lib/supabase";
import type { CourseSection } from "@/types/quiz";

const DB_NAME = "quizzy_offline_v1";
const DB_VERSION = 1;
const STORE_SECTIONS = "course_sections";
const STORE_META = "meta";
const LS_SECTIONS_FALLBACK_KEY = "quizzy_offline_sections_fallback_v1";
const LS_SYNC_QUEUE_KEY = "quizzy_offline_sync_queue_v1";
const MAX_QUEUE_ITEMS = 200;

export type OfflineSyncItem =
  | {
      id: string;
      kind: "question_attempt";
      payload: Record<string, unknown>;
      createdAt: number;
    }
  | {
      id: string;
      kind: "quiz_session";
      payload: Record<string, unknown>;
      createdAt: number;
    };

function openOfflineDb(): Promise<IDBDatabase | null> {
  if (typeof window === "undefined" || !("indexedDB" in window)) {
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_SECTIONS)) {
          const secStore = db.createObjectStore(STORE_SECTIONS, {
            keyPath: "id",
          });
          secStore.createIndex("course_code", "course_code", { unique: false });
        }
        if (!db.objectStoreNames.contains(STORE_META)) {
          db.createObjectStore(STORE_META, { keyPath: "key" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function readLocalFallbackSections(): CourseSection[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(LS_SECTIONS_FALLBACK_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CourseSection[];
    return Array.isArray(parsed)
      ? [...parsed].sort((a, b) => a.id - b.id)
      : [];
  } catch {
    return [];
  }
}

function writeLocalFallbackSections(sections: CourseSection[]): void {
  if (typeof window === "undefined") return;
  try {
    const existing = readLocalFallbackSections();
    const map = new Map<number, CourseSection>();
    existing.forEach((sec) => map.set(sec.id, sec));
    sections.forEach((sec) => map.set(sec.id, sec));
    const merged = Array.from(map.values()).sort((a, b) => a.id - b.id);
    localStorage.setItem(LS_SECTIONS_FALLBACK_KEY, JSON.stringify(merged));
  } catch {
    // Ignore storage quota errors in restricted WebViews
  }
}

export async function saveCourseSectionsToCache(
  sections: CourseSection[]
): Promise<void> {
  if (typeof window === "undefined" || sections.length === 0) return;

  const db = await openOfflineDb();
  if (!db) {
    writeLocalFallbackSections(sections);
    return;
  }

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction([STORE_SECTIONS, STORE_META], "readwrite");
      const secStore = tx.objectStore(STORE_SECTIONS);
      const metaStore = tx.objectStore(STORE_META);

      for (const sec of sections) {
        if (sec && typeof sec.id === "number") {
          secStore.put(sec);
        }
      }
      metaStore.put({
        key: "sections_updated_at",
        value: new Date().toISOString(),
      });

      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        writeLocalFallbackSections(sections);
        resolve();
      };
      tx.onabort = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      writeLocalFallbackSections(sections);
      resolve();
    }
  });
}

export async function getCachedCourseSections(): Promise<CourseSection[]> {
  if (typeof window === "undefined") return [];

  const db = await openOfflineDb();
  if (!db) {
    return readLocalFallbackSections();
  }

  return new Promise<CourseSection[]>((resolve) => {
    try {
      const tx = db.transaction(STORE_SECTIONS, "readonly");
      const store = tx.objectStore(STORE_SECTIONS);
      const req = store.getAll();

      req.onsuccess = () => {
        db.close();
        const rows = Array.isArray(req.result)
          ? (req.result as CourseSection[])
          : [];
        if (rows.length === 0) {
          resolve(readLocalFallbackSections());
          return;
        }
        resolve([...rows].sort((a, b) => a.id - b.id));
      };
      req.onerror = () => {
        db.close();
        resolve(readLocalFallbackSections());
      };
    } catch {
      db.close();
      resolve(readLocalFallbackSections());
    }
  });
}

export async function getCachedSectionsForCourse(
  courseCode: string,
  sectionFilter?: string | null
): Promise<CourseSection[]> {
  const all = await getCachedCourseSections();
  return all.filter((sec) => {
    if (sec.course_code !== courseCode) return false;
    if (sectionFilter && sec.section_title !== sectionFilter) return false;
    return true;
  });
}

function readSyncQueue(): OfflineSyncItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(LS_SYNC_QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as OfflineSyncItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeSyncQueue(items: OfflineSyncItem[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(LS_SYNC_QUEUE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

export function enqueueOfflineWrite(
  item:
    | { kind: "question_attempt"; payload: Record<string, unknown> }
    | { kind: "quiz_session"; payload: Record<string, unknown> }
): void {
  if (typeof window === "undefined") return;
  const current = readSyncQueue();
  const nextItem: OfflineSyncItem = {
    ...item,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: Date.now(),
  };
  const updated = [...current, nextItem].slice(-MAX_QUEUE_ITEMS);
  writeSyncQueue(updated);
}

let flushInFlightPromise: Promise<number> | null = null;

export async function flushOfflineSyncQueue(
  supabaseClient: typeof supabase
): Promise<number> {
  if (typeof window === "undefined") return 0;
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return 0;
  }

  if (flushInFlightPromise) {
    return flushInFlightPromise;
  }

  flushInFlightPromise = (async () => {
    const queue = readSyncQueue();
    if (queue.length === 0) return 0;

    const remaining: OfflineSyncItem[] = [];
    let syncedCount = 0;

    for (let i = 0; i < queue.length; i++) {
      const item = queue[i];
      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        remaining.push(...queue.slice(i));
        break;
      }

      try {
        if (item.kind === "question_attempt") {
          if (!("p_selected_answer" in item.payload)) {
            // Drop legacy pre-hardening attempt payloads that lack selectedAnswer
            continue;
          }
          const { error } = await supabaseClient.rpc(
            "record_verified_attempt",
            item.payload
          );
          if (error) {
            remaining.push(item);
          } else {
            syncedCount += 1;
          }
        } else {
          const { error } = await supabaseClient
            .from("quiz_sessions")
            .insert(item.payload);
          if (error) {
            remaining.push(item);
          } else {
            syncedCount += 1;
          }
        }
      } catch {
        remaining.push(item);
      }
    }

    writeSyncQueue(remaining);
    return syncedCount;
  })();

  try {
    return await flushInFlightPromise;
  } finally {
    flushInFlightPromise = null;
  }
}
