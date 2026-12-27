export type ArenaGameMode = "oga" | "race" | "word_rush";

const PREFIX = "sability_arena_read_";

function readKey(roomId: string, mode: "all" | ArenaGameMode): string {
  return `${PREFIX}${roomId}_${mode}`;
}

export function recordLocalArenaRead(roomId: string, mode: ArenaGameMode): void {
  if (typeof window === "undefined" || !roomId) return;
  const stamp = String(Date.now() + 3000);
  try {
    localStorage.setItem(readKey(roomId, mode), stamp);
    localStorage.setItem(readKey(roomId, "all"), stamp);
  } catch {
    // ignore storage errors
  }
}

export function getLocalArenaReadAt(
  roomId: string,
  mode: "all" | ArenaGameMode
): number {
  if (typeof window === "undefined" || !roomId) return 0;
  try {
    const modeVal = Number(localStorage.getItem(readKey(roomId, mode)) || "0");
    const allVal =
      mode === "all"
        ? 0
        : Number(localStorage.getItem(readKey(roomId, "all")) || "0");
    const best = Math.max(
      Number.isFinite(modeVal) ? modeVal : 0,
      Number.isFinite(allVal) ? allVal : 0
    );
    return best;
  } catch {
    return 0;
  }
}
