import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { getTopics } from "@/data/topics";
import { getShelf } from "@/lib/bookmark-shelf";

export const GET: APIRoute = async ({ site }) => {
  const [posts, topics, folders] = await Promise.all([
    getCollection("blog", ({ data }) => !data.draft),
    getTopics(),
    getShelf(),
  ]);
  // Only list the preferred spelling of each topic, even when old links still resolve.
  const paths = [
    "/", "/work/", "/blog/", "/talks/", "/about/", "/uses/", "/bookmarks/", "/tags/", "/design-system/",
    ...posts.map(post => `/blog/${post.id}/`),
    ...topics.map(topic => `${topic.href}/`),
    ...folders.map(folder => `/bookmarks/${folder.slug}/`),
  ];
  const entries = paths.map(path => {
    const url = new URL(path, site).href.replaceAll("&", "&amp;");
    return `  <url><loc>${url}</loc></url>`;
  });
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.join("\n")}
</urlset>
`, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
};
