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

export function coverStyle(tag?: string) {
  const group = subject(tag);
  return {
    background: inks[group],
    color: group === "AI" || group === "Go" ? "#fff2cd" : "#1c342e",
  };
}
