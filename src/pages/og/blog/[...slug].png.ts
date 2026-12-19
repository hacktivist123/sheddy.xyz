import { getCollection } from "astro:content";
import type { APIRoute } from "astro";
import { fieldGuide } from "../../../lib/field-guide";

type Props = { title: string };

export async function getStaticPaths() {
	const posts = await getCollection("blog", ({ data }) => !data.draft);

	return posts.map((post) => ({
		params: { slug: post.id },
		props: { title: post.data.title satisfies string },
	}));
}

export const GET: APIRoute<Props> = async ({ props }) => {
	const png = await fieldGuide(props.title);

	return new Response(new Uint8Array(png), {
		headers: {
			"Content-Type": "image/png",
			"Cache-Control": "public, max-age=31536000, immutable",
		},
	});
};
