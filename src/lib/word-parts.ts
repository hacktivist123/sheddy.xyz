// Prefer a line break between words in identifiers without changing copied text.
export function wordParts(text: string) {
  return text.split(/(?<=\p{Ll})(?=\p{Lu})/u);
}
