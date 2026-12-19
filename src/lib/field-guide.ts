import { readFileSync } from "node:fs";
import { create, type Font } from "fontkitten";
import sharp from "sharp";

const cover = readFileSync("src/assets/field-guide.png");
function loadFont(name: string) {
  const font = create(readFileSync(`public/home/fonts/${name}.woff2`));
  if (font.isCollection) throw new Error(`Expected a single font: ${name}`);
  return font;
}

const sans = loadFont("geist-latin-wght-normal");
const italic = loadFont("instrument-serif-latin-400-italic");
const column = 550;
const height = 350;

// Measure and draw the same glyphs so the build host's installed fonts don't matter.
function line(text: string, font: Font, size: number, baseline?: number) {
  const scale = size / font.unitsPerEm;
  const tracking = font === sans ? -0.055 : -0.025;
  let width = 0;
  let paths = "";
  for (const glyph of font.glyphsForString(text)) {
    if (baseline !== undefined && glyph.path.commands.length) {
      paths += `<path transform="translate(${132 + width} ${baseline}) scale(${scale} ${-scale})" d="${glyph.path.toSVG()}"/>`;
    }
    width +=
      glyph.advanceWidth * scale +
      size * (glyph.codePoints.includes(32) ? 0.015 : tracking);
  }
  return { width: width - size * tracking, paths };
}

function layout(title: string) {
  // Decorative emoji at the end of older titles aren't in the two Latin typefaces.
  const words = title
    .replace(/[\p{Extended_Pictographic}\uFE0F]/gu, "")
    .trim()
    .split(/\s+/);
  for (let size = 114; size >= 16; size -= 2) {
    const rows: string[] = [];
    let row = "";
    for (const word of words) {
      const candidate = row ? row + " " + word : word;
      if (
        row &&
        line(candidate, rows.length ? italic : sans, size).width > column
      ) {
        rows.push(row);
        row = word;
      } else {
        row = candidate;
      }
    }
    rows.push(row);
    if (rows.length * size > height) continue;
    if (
      rows.every(
        (text, i) => line(text, i ? italic : sans, size).width <= column,
      )
    ) {
      // Balance the italic lines so a short final word doesn't sit on its own.
      const width = (text: string) => line(text, italic, size).width;
      for (let i = rows.length - 1; i >= 2; i--) {
        const previous = rows[i - 1].split(" ");
        while (previous.length > 1) {
          const next = previous.pop() + " " + rows[i];
          if (width(next) >= width(rows[i - 1])) break;
          rows[i - 1] = previous.join(" ");
          rows[i] = next;
        }
      }
      return { rows, size };
    }
  }
  throw new Error(`Article title does not fit on the cover: ${title}`);
}

export async function fieldGuide(title: string) {
  const { rows, size } = layout(title);
  const top = 327 - (rows.length * size) / 2;
  const text = rows
    .map((text, i) => {
      const { paths } = line(
        text,
        i ? italic : sans,
        size,
        top + (i + 0.82) * size,
      );
      return i
        ? paths
        : `<g stroke="#182d68" stroke-width="12" stroke-linejoin="round">${paths}</g>`;
    })
    .join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" fill="#182d68">${text}</svg>`;
  return sharp(cover)
    .composite([{ input: Buffer.from(svg) }])
    .png()
    .toBuffer();
}
