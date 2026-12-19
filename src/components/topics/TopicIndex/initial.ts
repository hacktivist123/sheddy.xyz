const graphemes = new Intl.Segmenter("en", { granularity: "grapheme" });

export function topicInitial(name: string) {
  return graphemes.segment(name.trim()).containing(0)?.segment.toUpperCase() ?? "#";
}
