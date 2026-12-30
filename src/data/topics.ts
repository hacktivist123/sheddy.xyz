import { getCollection } from "astro:content";
import { existsSync } from "node:fs";
import { talks } from "./reels";
import { projects } from "./work";

export type Item = {
  title: string;
  url: string;
  image?: string;
  cover?: { id: string; tag?: string };
};
export const formats = ["Articles", "Talks", "Projects"] as const;
export type Topic = {
  name: string;
  href: string;
  aliases: string[];
  note: string;
  Articles: Item[];
  Talks: Item[];
  Projects: Item[];
};
const notes: Record<string, string> = {
  AI: "Memory and decisions",
  Cilium: "Network policy and ingress",
  Git: "Commits and repositories",
  Go: "Interfaces and concurrency",
  Homelab: "My setup at home",
  Kubernetes: "Pods, traffic and clusters",
  Linux: "Services and shells",
  React: "Hooks and components",
};
const spelling: Record<string, string> = {
  ai: "AI",
  devops: "DevOps",
  cloud: "Cloud",
  networking: "Networking",
  javascript: "JavaScript",
  github: "GitHub",
  gitlab: "GitLab",
  platformsh: "Platform.sh",
  nodejs: "Node.js",
  nextjs: "Next.js",
  opensource: "Open source",
  automation: "Automation",
  kubernetes: "Kubernetes",
};
export const count = (t: Topic) => formats.reduce((n, f) => n + t[f].length, 0);
export async function getTopics() {
  const posts = (await getCollection("blog", (p) => !p.data.draft)).sort(
    (a, b) => +b.data.date - +a.data.date,
  );
  const map = new Map<string, Topic>();
  function topic(tag: string) {
    const key = tag.trim().toLowerCase();
    if (!map.has(key)) {
      const name = spelling[key] ?? tag;
      map.set(key, {
        name,
        href: "/tags/" + encodeURIComponent(tag),
        aliases: [],
        note: notes[name] ?? "",
        Articles: [],
        Talks: [],
        Projects: [],
      });
    }
    const t = map.get(key)!;
    if (!t.aliases.includes(tag)) t.aliases.push(tag);
    if (tag === t.name) t.href = "/tags/" + encodeURIComponent(tag);
    return t;
  }
  posts.forEach(({ id, data, body }) => {
    const tags = new Set(data.tags.map(topic));
    if (/kubernetes|^k8s-|^connecting-to-gke/.test(id))
      tags.add(topic("Kubernetes"));
    if (/agents|agent-skills|how-i-actually/.test(id)) tags.add(topic("AI"));
    if (
      /in-go|with-go|deploying-go|interface-impl|supercharging-go|goignore/.test(
        id,
      )
    )
      tags.add(topic("Go"));
    if (/homelab|gbrain/.test(id)) tags.add(topic("Homelab"));
    if (/linux/.test(id)) tags.add(topic("Linux"));
    if (/react/.test(id)) tags.add(topic("React"));
    if (/fixup|github-desktop/.test(id)) tags.add(topic("Git"));
    if (!tags.size) tags.add(topic("Notes"));
    const thumb = "/topics/" + id + ".webp";
    const candidates = [
      ...(data.images ?? []),
      ...Array.from(
        (body ?? "").matchAll(/!\[[^\]]*\]\((\/[^)]+)\)/g),
        (m) => m[1],
      ),
    ];
    const image = existsSync("public" + thumb)
      ? thumb
      : candidates.find(
          (src) => src.startsWith("/") && existsSync("public" + src),
        );
    for (const t of tags)
      t.Articles.push({ title: data.title, url: "/blog/" + id, image, cover: {id, tag: data.tags[0]} });
  });
  const project = (i: number) => ({
    title: projects[i][0],
    url: projects[i][3],
  });
  const repo = (title: string, slug: string) => ({
    title,
    url: "https://github.com/hacktivist123/" + slug,
  });
  const video = (i: number) => ({
    title: talks[i].title,
    url: "https://youtu.be/" + talks[i].id,
    image: "/home/reels/" + talks[i].file + ".jpg",
  });
  const lab = repo("Cilium Playground", "cilium-playground");
  for (const name of ["Cilium", "Kubernetes", "Networking"])
    topic(name).Talks.push(video(0), video(1));
  topic("Kubernetes").Projects.push(project(4), lab);
  topic("Cilium").Projects.push(lab);
  topic("AI").Projects.push(
    project(0),
    repo("Agent Session Resume", "agent-session-resume"),
  );
  topic("Go").Projects.push(
    repo("Auth Kit", "auth-kit"),
    project(3),
    project(2),
  );
  topic("DevOps").Projects.push(project(5), project(2));
  topic("Cloud").Talks.push(video(2));
  topic("Developer Experience").Talks.push(video(3));
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name, "en"));
}
