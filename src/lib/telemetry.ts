"use client";

export interface TelemetryEventPayload {
  id: string;
  event_name: string;
  anonymous_id: string;
  app_version: string;
  platform: "web" | "pwa" | "android" | "ios";
  theme: "light" | "dark";
  props: Record<string, unknown>;
  occurred_at: string;
}

const APP_VERSION = "1.0.0";
const DB_NAME = "sability_telemetry_v1";
const DB_VERSION = 1;
const STORE_EVENTS = "events";
const ANON_ID_KEY = "sability_telemetry_anon_id";
const OPT_OUT_KEY = "sability_telemetry_opt_out";
const LS_QUEUE_FALLBACK_KEY = "sability_telemetry_queue_v1";
const MAX_BATCH_SIZE = 25;
const MAX_QUEUE_SIZE = 200;
const FLUSH_DEBOUNCE_MS = 15_000;

const FORBIDDEN_PROP_KEYS = new Set([
  "email",
  "name",
  "full_name",
  "first_name",
  "last_name",
  "google_name",
  "preferred_name",
  "phone",
  "whatsapp",
  "password",
  "answer",
  "typed_answer",
  "selected_answer",
  "token",
  "access_token",
]);

let currentUserId: string | null = null;
let currentAccessToken: string | null = null;
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let flushing = false;
let listenersBound = false;

function getSafeStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function generateId(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `evt_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function isTelemetryOptedOut(): boolean {
  const storage = getSafeStorage();
  if (!storage) return false;
  return storage.getItem(OPT_OUT_KEY) === "1";
}

export function setTelemetryOptOut(optOut: boolean): void {
  const storage = getSafeStorage();
  if (!storage) return;
  try {
    if (optOut) {
      storage.setItem(OPT_OUT_KEY, "1");
      storage.removeItem(LS_QUEUE_FALLBACK_KEY);
      void clearIdbQueue();
    } else {
      storage.removeItem(OPT_OUT_KEY);
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function identifyTelemetryUser(
  userId: string | null,
  accessToken?: string | null
): void {
  currentUserId = userId;
  currentAccessToken = accessToken ?? null;
}

function getAnonymousId(): string {
  const storage = getSafeStorage();
  if (!storage) return "server";
  const existing = storage.getItem(ANON_ID_KEY);
  if (existing) return existing;
  const created = generateId();
  try {
    storage.setItem(ANON_ID_KEY, created);
  } catch {
    // Ignore storage errors
  }
  return created;
}

function detectPlatform(): TelemetryEventPayload["platform"] {
  if (typeof window === "undefined") return "web";
  const cap = (
    window as unknown as {
      Capacitor?: {
        isNativePlatform?: () => boolean;
        getPlatform?: () => string;
      };
    }
  ).Capacitor;
  if (cap?.isNativePlatform?.()) {
    const p = cap.getPlatform?.();
    if (p === "android") return "android";
    if (p === "ios") return "ios";
  }
  const isPwa =
    window.matchMedia?.("(display-mode: standalone)").matches ||
    window.matchMedia?.("(display-mode: fullscreen)").matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone ===
      true;
  return isPwa ? "pwa" : "web";
}

function detectTheme(): "light" | "dark" {
  if (typeof document === "undefined") return "light";
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

function sanitizeProps(
  raw?: Record<string, unknown>
): Record<string, unknown> {
  if (!raw || typeof raw !== "object") return {};
  const clean: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(raw)) {
    const normalizedKey = key.trim().toLowerCase();
    if (!normalizedKey || FORBIDDEN_PROP_KEYS.has(normalizedKey)) continue;
    if (
      typeof value === "string" ||
      typeof value === "number" ||
      typeof value === "boolean" ||
      value === null
    ) {
      clean[key] = typeof value === "string" ? value.slice(0, 180) : value;
    }
  }
  return clean;
}

function openTelemetryDb(): Promise<IDBDatabase | null> {
  if (typeof window === "undefined" || !("indexedDB" in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_EVENTS)) {
          db.createObjectStore(STORE_EVENTS, { keyPath: "id" });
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

function readLocalQueue(): TelemetryEventPayload[] {
  const storage = getSafeStorage();
  if (!storage) return [];
  try {
    const raw = storage.getItem(LS_QUEUE_FALLBACK_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as TelemetryEventPayload[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalQueue(items: TelemetryEventPayload[]): void {
  const storage = getSafeStorage();
  if (!storage) return;
  try {
    storage.setItem(
      LS_QUEUE_FALLBACK_KEY,
      JSON.stringify(items.slice(-MAX_QUEUE_SIZE))
    );
  } catch {
    // Ignore quota errors
  }
}

async function clearIdbQueue(): Promise<void> {
  const db = await openTelemetryDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_EVENTS, "readwrite");
      tx.objectStore(STORE_EVENTS).clear();
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

async function enqueueEvent(event: TelemetryEventPayload): Promise<void> {
  const db = await openTelemetryDb();
  if (!db) {
    const current = readLocalQueue();
    current.push(event);
    writeLocalQueue(current);
    return;
  }

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_EVENTS, "readwrite");
      const store = tx.objectStore(STORE_EVENTS);
      store.put(event);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        const current = readLocalQueue();
        current.push(event);
        writeLocalQueue(current);
        resolve();
      };
    } catch {
      db.close();
      const current = readLocalQueue();
      current.push(event);
      writeLocalQueue(current);
      resolve();
    }
  });
}

async function readQueuedEvents(limit: number): Promise<{
  items: TelemetryEventPayload[];
  source: "idb" | "ls";
}> {
  const db = await openTelemetryDb();
  if (!db) {
    return { items: readLocalQueue().slice(0, limit), source: "ls" };
  }

  const items = await new Promise<TelemetryEventPayload[]>((resolve) => {
    try {
      const tx = db.transaction(STORE_EVENTS, "readonly");
      const req = tx.objectStore(STORE_EVENTS).getAll(undefined, limit);
      req.onsuccess = () => {
        db.close();
        resolve(Array.isArray(req.result) ? req.result : []);
      };
      req.onerror = () => {
        db.close();
        resolve([]);
      };
    } catch {
      db.close();
      resolve([]);
    }
  });

  if (items.length > 0) return { items, source: "idb" };
  return { items: readLocalQueue().slice(0, limit), source: "ls" };
}

async function removeQueuedEvents(
  ids: string[],
  source: "idb" | "ls"
): Promise<void> {
  if (ids.length === 0) return;
  const idSet = new Set(ids);

  if (source === "ls") {
    const remaining = readLocalQueue().filter((item) => !idSet.has(item.id));
    writeLocalQueue(remaining);
    return;
  }

  const db = await openTelemetryDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_EVENTS, "readwrite");
      const store = tx.objectStore(STORE_EVENTS);
      for (const id of ids) {
        store.delete(id);
      }
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

function forwardToPostHog(event: TelemetryEventPayload): void {
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY?.trim();
  if (!key || typeof fetch === "undefined") return;
  const host =
    process.env.NEXT_PUBLIC_POSTHOG_HOST?.trim() || "https://us.i.posthog.com";
  void fetch(`${host.replace(/\/$/, "")}/capture/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      api_key: key,
      event: event.event_name,
      distinct_id: currentUserId || event.anonymous_id,
      properties: {
        ...event.props,
        app_version: event.app_version,
        platform: event.platform,
        theme: event.theme,
      },
      timestamp: event.occurred_at,
    }),
    keepalive: true,
  }).catch(() => undefined);
}

function bindLifecycleListeners(): void {
  if (listenersBound || typeof window === "undefined") return;
  listenersBound = true;

  window.addEventListener("online", () => {
    void flushTelemetryQueue();
  });

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      void flushTelemetryQueue();
    }
  });
}

function scheduleFlush(): void {
  if (flushTimer) return;
  flushTimer = setTimeout(() => {
    flushTimer = null;
    void flushTelemetryQueue();
  }, FLUSH_DEBOUNCE_MS);
}

export async function flushTelemetryQueue(): Promise<void> {
  if (flushing || typeof window === "undefined") return;
  if (isTelemetryOptedOut()) return;
  if (typeof navigator !== "undefined" && navigator.onLine === false) return;

  flushing = true;
  try {
    const { items, source } = await readQueuedEvents(MAX_BATCH_SIZE);
    if (items.length === 0) return;

    const res = await fetch("/api/telemetry", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(currentAccessToken
          ? { Authorization: `Bearer ${currentAccessToken}` }
          : {}),
      },
      body: JSON.stringify({ events: items }),
      keepalive: true,
    });

    if (res.ok || (res.status >= 400 && res.status < 500)) {
      await removeQueuedEvents(
        items.map((item) => item.id),
        source
      );
    }
  } catch {
    // Keep events queued for the next online flush
  } finally {
    flushing = false;
  }
}

export function track(
  eventName: string,
  props?: Record<string, unknown>
): void {
  if (typeof window === "undefined") return;
  if (isTelemetryOptedOut()) return;

  const cleanName = eventName.trim().toLowerCase();
  if (!/^[a-z][a-z0-9_]{1,63}$/.test(cleanName)) return;

  bindLifecycleListeners();

  const event: TelemetryEventPayload = {
    id: generateId(),
    event_name: cleanName,
    anonymous_id: getAnonymousId(),
    app_version: APP_VERSION,
    platform: detectPlatform(),
    theme: detectTheme(),
    props: sanitizeProps(props),
    occurred_at: new Date().toISOString(),
  };

  void enqueueEvent(event);
  forwardToPostHog(event);
  scheduleFlush();
}
