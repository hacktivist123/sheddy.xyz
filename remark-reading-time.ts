import { toString as mdastToString } from "mdast-util-to-string";
import readingTime from "reading-time";

export function remarkReadingTime() {
  return (_tree: unknown, file: import("vfile").VFile) => {
    const textOnPage = mdastToString(file);
    const stats = readingTime(textOnPage);
    const minutesRead = `${Math.max(1, Math.ceil(stats.minutes))} min read`;

    const data = file.data as {
      astro?: { frontmatter?: Record<string, unknown> };
    };
    const astro = (data.astro ??= {});
    astro.frontmatter ??= {};
    astro.frontmatter.minutesRead = minutesRead;
  };
}
