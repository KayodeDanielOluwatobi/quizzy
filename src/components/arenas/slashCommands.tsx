"use client";

export type SlashGameMode = "speed" | "oga" | "word_rush";

export interface SlashCommandDef {
  cmd: string;
  aliases?: string[];
  usage?: string;
  desc: string;
  modes: SlashGameMode[];
  needsArg?: boolean;
}

export const SLASH_COMMANDS: readonly SlashCommandDef[] = [
  { cmd: "help", desc: "Show bot commands", modes: ["speed", "oga", "word_rush"] },
  { cmd: "start", desc: "Start a game", modes: ["speed", "oga", "word_rush"] },
  { cmd: "next", desc: "Next question", modes: ["speed"] },
  { cmd: "hint", desc: "Reveal letter (-10)", modes: ["word_rush"] },
  { cmd: "skip", desc: "Check/advance word", modes: ["word_rush"] },
  { cmd: "join", desc: "Join player queue", modes: ["oga"] },
  { cmd: "leave", desc: "Leave player queue", modes: ["oga"] },
  { cmd: "5050", desc: "Use 50:50 lifeline", modes: ["oga"] },
  { cmd: "poll", desc: "Ask room to vote", modes: ["oga"] },
  { cmd: "walk", desc: "Walk with safe pts", modes: ["oga"] },
  { cmd: "rank", aliases: ["me"], desc: "Your points & rank", modes: ["speed", "oga", "word_rush"] },
  { cmd: "board", aliases: ["top"], desc: "Top 5 leaderboard", modes: ["speed", "oga", "word_rush"] },
  { cmd: "stats", desc: "Fastest win & stats", modes: ["speed"] },
  { cmd: "rules", desc: "Scoring & rules", modes: ["speed", "oga", "word_rush"] },
  { cmd: "ask", usage: "/ask <question>", desc: "Ask the bot", modes: ["speed", "oga", "word_rush"], needsArg: true },
  { cmd: "explain", desc: "Explain last question", modes: ["speed", "oga", "word_rush"] },
  { cmd: "mute", desc: "Mute room alerts", modes: ["speed", "oga", "word_rush"] },
  { cmd: "unmute", desc: "Unmute room alerts", modes: ["speed", "oga", "word_rush"] },
  { cmd: "hype", desc: "Wake up the room", modes: ["speed", "oga", "word_rush"] },
  { cmd: "roast", usage: "/roast @user", desc: "Playful campus roast", modes: ["speed", "oga", "word_rush"] },
  { cmd: "challenge", usage: "/challenge @user", desc: "Call out a rival", modes: ["speed", "oga", "word_rush"] },
] as const;

export function filterSlashCommands(
  input: string,
  mode: SlashGameMode,
  opts?: { gameStarted?: boolean }
): SlashCommandDef[] {
  const trimmed = input.trimStart();
  if (!trimmed.startsWith("/") || /\s/.test(trimmed)) return [];
  const q = trimmed.slice(1).toLowerCase();
  return SLASH_COMMANDS.filter((item) => {
    if (!item.modes.includes(mode)) return false;
    if (mode === "speed" && item.cmd === "next" && opts?.gameStarted === false) {
      return false;
    }
    if (!q) return true;
    if (item.cmd.startsWith(q)) return true;
    return Boolean(item.aliases?.some((a) => a.startsWith(q)));
  });
}

export function parseSlashCommand(
  input: string
): { cmd: string; arg: string } | null {
  const trimmed = input.trim();
  if (!trimmed.startsWith("/")) return null;
  const body = trimmed.slice(1);
  if (!body) return null;
  const match = body.match(/^([A-Za-z0-9_]+)(?:\s+([\s\S]*))?$/);
  if (!match) return null;
  return { cmd: match[1].toLowerCase(), arg: (match[2] || "").trim() };
}

export function buildHelpText(
  mode: SlashGameMode,
  opts?: { gameStarted?: boolean }
): string {
  const list = SLASH_COMMANDS.filter((c) => {
    if (!c.modes.includes(mode)) return false;
    if (mode === "speed" && c.cmd === "next" && opts?.gameStarted === false) {
      return false;
    }
    return true;
  })
    .map((c) => `**/${c.cmd}**`)
    .join(", ");
  return `*Commands available here:* ${list}. Type **/** to browse, or **/rules** for scoring.`;
}

export function buildRulesText(mode: SlashGameMode): string {
  if (mode === "oga") {
    return "*Oga Pass Oga rules:* **20 questions**, one seat at a time. Checkpoints at Q5, Q10, Q15 & Q20. Lifelines: **/5050**, **/poll**, and **/walk** to keep safe points!";
  }
  if (mode === "word_rush") {
    return "*Word Rush rules:* **15 rounds**, **30s each**. First correct guess wins **+20 pts** (streaks multiply bragging rights!). Need a nudge? **/hint** costs **10 pts**.";
  }
  return "*Speed Race rules:* Everyone plays at once! First correct answer wins **+10 pts** and **+10 XP**. Type **/start** or **/next** to fire the next round.";
}

export function buildRankText(
  scores: Array<{ user_id: string; handle: string; points: number; wins: number }>,
  userId: string,
  myHandle: string
): string {
  const idx = scores.findIndex((s) => s.user_id === userId);
  if (idx === -1) {
    return `${myHandle}, you're not on the board yet! Win a round to claim your first **points**.`;
  }
  const me = scores[idx];
  return `${myHandle}, you're **#${idx + 1}** with **${me.points} pts** and **${me.wins} win${me.wins === 1 ? "" : "s"}**. *Keep climbing!*`;
}

export function buildBoardText(
  scores: Array<{ handle: string; points: number; wins: number }>
): string {
  if (scores.length === 0) {
    return "*Board is empty right now.* Hit **/start** and take **#1**!";
  }
  const rows = scores
    .slice(0, 5)
    .map((s, i) => `**#${i + 1}** ${s.handle} (${s.points} pts)`)
    .join(" · ");
  return `*Top 5 in this room:* ${rows}`;
}

export function buildHypeText(handle: string, roomName: string): string {
  const lines = [
    `*Attention ${roomName}!* ${handle} says it's **game time**. Who's bold enough to take the crown?`,
    `*Wake up, scholars!* ${handle} just rang the bell in **${roomName}**. Hit **/start** and show what you know!`,
    `*No dulling today!* ${handle} is ready to cook in **${roomName}**. Step into the ring!`,
  ];
  return lines[Math.floor(Math.random() * lines.length)];
}

export function buildRoastText(handle: string, target: string): string {
  const who = target || handle;
  const lines = [
    `${who}, even *Google Maps* can't help you find the right option when the timer hits **5s**!`,
    `Careful ${who}, rumor says you still calculate **2 + 2** twice in exam hall *just to be sure*.`,
    `${who} came to **${handle === who ? "play" : "battle"}**, saw the question, and suddenly remembered *network is bad*!`,
  ];
  return lines[Math.floor(Math.random() * lines.length)];
}

export function buildChallengeText(handle: string, target: string): string {
  const who = target || "the whole room";
  return `**${handle}** just threw down the gauntlet to **${who}**! *No excuses.* Type **/start** and settle it on the board!`;
}

export function SlashCommandBar({
  commands,
  onPick,
}: {
  commands: SlashCommandDef[];
  onPick: (cmd: SlashCommandDef) => void;
}) {
  if (commands.length === 0) return null;
  return (
    <div
      role="listbox"
      aria-label="Bot commands"
      className="no-scrollbar mb-1.5 flex items-center gap-1.5 overflow-x-auto px-0.5 py-0.5"
    >
      {commands.map((item) => (
        <button
          key={item.cmd}
          type="button"
          role="option"
          aria-selected="false"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => onPick(item)}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-hairline bg-surface-raised px-3 py-1.5 text-xs font-bold text-ink shadow-xs transition-colors hover:border-accent hover:bg-accent-tint active:scale-95"
        >
          <span className="arena-accent-ink font-extrabold">/{item.cmd}</span>
          <span className="text-[10.5px] font-semibold text-muted-ink">
            {item.desc}
          </span>
        </button>
      ))}
    </div>
  );
}
