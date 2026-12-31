import { readdirSync } from "node:fs";
import { featuredRaindropCollections } from "../config/bookmarks";
import published from "../data/bookmarks.json";
import {
  getConfiguredCollections,
  getCollectionBookmarks,
  hasRaindropToken,
  type BookmarkItem,
} from "./raindrop";

type Link = Pick<BookmarkItem, "title" | "link" | "created" | "cover">;
const snapshot: Record<string, Link[]> = published;
const icons = new Set(readdirSync("public/bookmarks/icons"));
const videos = new Set(readdirSync("public/bookmarks/videos"));

function imageFor(url: URL, domain: string, cover?: string) {
  const video = ["youtube.com", "m.youtube.com"].includes(domain)
    ? url.searchParams.get("v")
    : domain === "youtu.be"
      ? url.pathname.slice(1)
      : null;
  if (video && videos.has(video + ".webp"))
    return "/bookmarks/videos/" + video + ".webp";
  if (icons.has(domain + ".png")) return "/bookmarks/icons/" + domain + ".png";
  if (cover && URL.canParse(cover) && new URL(cover).protocol === "https:")
    return cover;
}

// Apply the same corrections to the saved snapshot and live Raindrop entries.
// Keep unavailable bookmarks in the original collection for future recovery.
const destinations = new Map<string, string | null>([
  ["https://seaa.resonatehq.io/", "https://github.com/resonatehq/seaa"],
  ["https://sillymoney.com/p/how-to-not-invest-life-changing-money", "https://archive.sillymoney.com/p/how-to-not-invest-life-changing-money"],
  ["https://engineering.videoblocks.com/web-architecture-101-a3224e126947", "https://medium.com/storyblocks-engineering/web-architecture-101-a3224e126947"],
  ["https://blog.sessionstack.com/how-javascript-works-the-mechanics-of-web-push-notifications-290176c5c55d", "https://medium.com/@zlatkov/how-javascript-works-the-mechanics-of-web-push-notifications-290176c5c55d"],
  ["https://codeburst.io/how-operating-systems-work-10-concepts-you-should-know-as-a-developer-8d63bb38331f", "https://medium.com/cracking-the-data-science-interview/how-operating-systems-work-10-concepts-you-should-know-as-a-developer-8d63bb38331f"],
  ["https://www.sitepoint.com/productive-software-engineer", "https://www.sitepoint.com/productive-software-engineer/"],
  ["https://rebirthofthem1.medium.com/chalino-sanchez-death-note-49731fa12612", null],
  ["https://pioneer.app/ideas", null],
  ["https://raindrop.io/ping", null],
  ["https://infraopsacademy.com/", null],
  ["https://www.youtube.com/watch?v=6GhyAZtA8lA", null],
]);

function folder(slug: string, title: string, items: Link[]) {
  const links = items
    .flatMap(({ title, link: original, created, cover }) => {
      const link = destinations.has(original) ? destinations.get(original) : original;
      if (!link || !URL.canParse(link)) return [];
      const url = new URL(link);
      if (!["https:", "http:"].includes(url.protocol)) return [];
      const tracked = url.searchParams.has("ck_subscriber_id");
      if (tracked) url.searchParams.delete("ck_subscriber_id");
      const domain = url.hostname.replace(/^www\./, "");
      return [
        {
          title,
          link: tracked ? url.href : link,
          domain,
          image: imageFor(url, domain, cover),
          created: created?.slice(0, 10) ?? "",
        },
      ];
    })
    .sort((a, b) => b.created.localeCompare(a.created));
  return { slug, title, links };
}

export async function getShelf() {
  // The snapshot contains only titles, URLs and dates from the public /bookmarks pages.
  if (!hasRaindropToken()) {
    return featuredRaindropCollections.map(({ slug, title }) =>
      folder(slug, title ?? slug, snapshot[slug] ?? []),
    );
  }
  const collections = await getConfiguredCollections(
    featuredRaindropCollections,
  );
  return Promise.all(
    collections.map(async ({ id, slug, title }) =>
      folder(slug, title, await getCollectionBookmarks(id)),
    ),
  );
}

export type Shelf = Awaited<ReturnType<typeof getShelf>>;
