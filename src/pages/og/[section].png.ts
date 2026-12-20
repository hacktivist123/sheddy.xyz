import type { APIRoute } from "astro";
import { fieldGuide } from "@/lib/field-guide";

export function getStaticPaths() {
  return [
    { params: { section: "design-system" }, props: { title: "Design system" } },
    { params: { section: "writing" }, props: { title: "My writing" } },
    { params: { section: "topics" }, props: { title: "Topic index" } },
  ];
}

export const GET: APIRoute<{ title: string }> = async ({ props }) =>
  new Response(new Uint8Array(await fieldGuide(props.title)), {
    headers: { "Content-Type": "image/png" },
  });
