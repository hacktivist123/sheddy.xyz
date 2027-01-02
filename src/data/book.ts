export const inks = {
  AI: "#3049a8",
  Go: "#20483c",
  "Cloud and Linux": "#aac4b6",
  "Web and tools": "#eab263",
  Life: "#e7dcc5",
};

export function subject(tag = ""): keyof typeof inks {
  switch (tag.toLowerCase()) {
    case "ai":
      return "AI";
    case "go":
      return "Go";
    case "homelab":
    case "kubernetes":
    case "gke":
    case "linux":
    case "networking":
    case "database":
    case "cilium":
    case "cloud":
    case "platformsh":
      return "Cloud and Linux";
    case "review":
    case "music":
    case "career":
    case "devrel":
      return "Life";
    default:
      return "Web and tools";
  }
}

const f = (x: number) => Math.round(x * 10) / 10;
const pt = (r: number, a: number) =>
  f(100 + r * Math.cos(a)) + " " + f(100 + r * Math.sin(a));
const times = (n: number, fn: (k: number) => string) =>
  Array.from({ length: n }, (_, k) => fn(k)).join("");
const dot = (x: number, y: number, r: number) =>
  "M" +
  (x - r) +
  " " +
  y +
  "a" +
  r +
  " " +
  r +
  " 0 1 0 " +
  2 * r +
  " 0a" +
  r +
  " " +
  r +
  " 0 1 0 " +
  -2 * r +
  " 0z";
const ART = {
  orbit: [
    times(12, (k) => {
      const a = (k * Math.PI) / 12,
        d = k * 15;
      return (
        "M" +
        pt(92, a) +
        "A92 38 " +
        d +
        " 1 0 " +
        pt(-92, a) +
        "A92 38 " +
        d +
        " 1 0 " +
        pt(92, a)
      );
    }),
    dot(100, 100, 20) + dot(152, 46, 9),
  ],
  turn: [
    times(10, (k) => {
      const r = 94 * Math.pow(0.82, k),
        a = k * 0.16 + Math.PI / 4;
      return (
        "M" +
        [0, 1, 2, 3].map((q) => pt(r, a + (q * Math.PI) / 2)).join("L") +
        "Z"
      );
    }),
    dot(100, 100, 9),
  ],
  branch: [
    times(
      5,
      (k) => "M18 100C80 100 80 " + (24 + k * 38) + " 170 " + (24 + k * 38),
    ),
    dot(18, 100, 12) + times(5, (k) => dot(176, 24 + k * 38, 9)),
  ],
  sun: [
    times(
      40,
      (k) =>
        "M" +
        pt(k % 2 ? 44 : 34, (k * Math.PI) / 20) +
        "L" +
        pt(k % 2 ? 78 : 94, (k * Math.PI) / 20),
    ),
    dot(100, 100, 22),
  ],
  waves: [
    times(
      13,
      (r) =>
        "M" +
        Array.from(
          { length: 33 },
          (_, x) =>
            f(8 + x * 5.75) +
            " " +
            f(28 + r * 12 + 13 * Math.sin(x / 5 + r / 3)),
        ).join("L"),
    ),
    dot(150, 40, 12),
  ],
  slant: [
    times(14, (k) => "M" + (44 + k * 11) + " 16L" + (12 + k * 11) + " 184"),
    dot(58, 142, 16),
  ],
  stack: [
    times(
      6,
      (k) => "M22 " + (44 + k * 23) + "a78 24 0 1 0 156 0a78 24 0 1 0 -156 0",
    ),
    dot(100, 44, 9),
  ],
  arcs: [
    times(
      9,
      (k) =>
        "M" +
        (100 - 10 * (k + 1)) +
        " 160a" +
        10 * (k + 1) +
        " " +
        10 * (k + 1) +
        " 0 0 1 " +
        20 * (k + 1) +
        " 0",
    ),
    dot(100, 160, 6) + dot(156, 52, 11),
  ],
  grid: [
    times(
      8,
      (k) => "M" + (16 + k * 24) + " 16V184M16 " + (16 + k * 24) + "H184",
    ),
    dot(64, 88, 11) + dot(136, 40, 11) + dot(112, 136, 11),
  ],
};
const BLUE = ["#2e49ad", "#fff2cf", "#ffc37a"],
  NAVY = ["#22336f", "#eef0fb", "#ffc37a"],
  CREAM = ["#f1e9d6", "#2e49ad", "#e2904a"],
  GREEN = ["#20453a", "#f3ecd6", "#e8c06a"],
  MOSS = ["#38614f", "#f6f0dc", "#f0cf86"],
  SAGE = ["#a9c4b6", "#1d3a30", "#20453a"],
  AMBER = ["#e3a951", "#3a2508", "#7a3416"];
const editions: Record<string, [string[], keyof typeof ART]> = {
  "how-i-use-grok-bot": [BLUE, "orbit"],
  "building-ai-agents-that-refuse-to-guess": [CREAM, "turn"],
  "how-i-self-host-gbrain-for-multiple-coding-agents": [NAVY, "branch"],
  "building-a-simple-mcp-sandbox-for-poke": [GREEN, "sun"],
  "best-practices-for-writing-agent-skills": [BLUE, "waves"],
  "moving-codex-app-history": [AMBER, "slant"],
  "how-i-run-openclaw-behind-traefik-and-tailscale-in-my-homelab": [
    SAGE,
    "arcs",
  ],
  "how-i-actually-work-with-ai-opencode-antigravity-codex": [NAVY, "grid"],
  "ingress-nginx-is-dying-and-kubernetes-is-better-for-it": [MOSS, "stack"],
  "introduction-to-ai-agents": [CREAM, "orbit"],
  "k8s-134-supply-env-files-with-init-containers": [SAGE, "grid"],
  "connecting-to-gke-clusters-locally": [BLUE, "branch"],
  "supercharging-go-test-suites": [GREEN, "waves"],
  "type-safe-database-operations-in-go": [AMBER, "stack"],
};
const topics = {
  AI: BLUE,
  Go: GREEN,
  "Cloud and Linux": SAGE,
  "Web and tools": AMBER,
  Life: CREAM,
};
const motifs = Object.keys(ART) as (keyof typeof ART)[];

export function edition(id: string, tag?: string) {
  const index = Array.from(id).reduce(
    (hash, c) => (hash * 31 + c.charCodeAt(0)) >>> 0,
    0,
  );
  const [[background, color, pop], motif] = editions[id] ?? [
    topics[subject(tag)],
    motifs[index % motifs.length],
  ];
  const [lines, dots] = ART[motif];
  return { background, color, pop, lines, dots };
}

export const notes: Record<string, string> = {
  "how-i-use-grok-bot": "One job per bot",
  "building-ai-agents-that-refuse-to-guess": "When to stop and ask",
  "how-i-self-host-gbrain-for-multiple-coding-agents": "One shared memory",
  "building-a-simple-mcp-sandbox-for-poke": "A safer place to test",
  "best-practices-for-writing-agent-skills": "Small skills that travel",
  "moving-codex-app-history": "Taking context with me",
  "how-i-run-openclaw-behind-traefik-and-tailscale-in-my-homelab":
    "Behind the proxy",
  "how-i-actually-work-with-ai-opencode-antigravity-codex": "My daily setup",
};
