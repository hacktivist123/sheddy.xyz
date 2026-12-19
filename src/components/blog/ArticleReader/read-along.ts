import { gsap } from "gsap";
import { motionOK } from "@/lib/motion";

// Keep the article DOM intact, including links, selection and inline code.
const token = /[\p{L}\p{N}]+(?:[’'][\p{L}\p{N}]+)*/gu;
const normalize = (word: string) => word.toLowerCase().replaceAll("’", "'");
const layers = ["read-past", "read-ahead", "read-sentence", "read-spoken"];

// A sentence can cross several text nodes (links, emphasis, inline code).
// Segment the paragraph as a whole, but paint only the original text nodes.
type Hit = {
  node: Text;
  offset: number;
  word: string;
  base: number;
  sentence: number;
  part: number;
};
function indexSentences(text: Hit[]) {
  const segmenter = new Intl.Segmenter("en", { granularity: "sentence" });
  const sentences = [];
  let i = 0;
  while (i < text.length) {
    const block = (node: Text) =>
      node.parentElement!.closest(
        "p,li,h1,h2,h3,h4,h5,h6,td,th,blockquote,div",
      );
    const parent = block(text[i].node);
    let content = "",
      end = i,
      previous;
    while (end < text.length && block(text[end].node) === parent) {
      const hit = text[end++];
      if (hit.node !== previous) {
        hit.base = content.length;
        content += hit.node.data;
        previous = hit.node;
      } else hit.base = text[end - 2].base;
    }
    for (const { index, segment } of segmenter.segment(content)) {
      const limit = index + segment.length;
      const parts: Range[] = [];
      while (i < end && text[i].base + text[i].offset < limit) {
        const hit = text[i++];
        const last = parts.at(-1);
        if (!last || last.startContainer !== hit.node) {
          const range = new Range();
          range.setStart(hit.node, Math.max(0, index - hit.base));
          range.setEnd(hit.node, Math.min(hit.node.length, limit - hit.base));
          parts.push(range);
        }
        hit.sentence = sentences.length;
        hit.part = parts.length - 1;
      }
      if (parts.length) sentences.push(parts);
    }
  }
  return sentences;
}

function locate(words: string[], roots: Iterable<Element>) {
  const text: Hit[] = [];
  for (const root of roots) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode as Text;
      if (
        node.parentElement!.closest(
          "pre,script,style,svg,button,figcaption,aside,nav,select,dialog,form,output,figure,[hidden],[aria-hidden=true],.source-card,.citation",
        )
      )
        continue;
      for (const m of node.data.matchAll(token))
        text.push({
          node,
          base: 0,
          sentence: 0,
          part: 0,
          offset: m.index,
          word: normalize(m[0]),
        });
    }
  }
  const sentences = indexSentences(text);
  let cursor = 0;
  const positions = words.map((word, i) => {
    if (text[cursor]?.word !== word) {
      // A demo, a URL or a revised phrase can differ from the spoken copy.
      // Resume only when a nearby pair of words agrees.
      let j = cursor;
      while (
        j < text.length &&
        j < cursor + 100 &&
        (text[j].word !== word || text[j + 1]?.word !== words[i + 1])
      )
        j++;
      if (j >= text.length || j >= cursor + 100) return null;
      cursor = j;
    }
    return text[cursor++];
  });
  return { positions, sentences };
}

export function readAlong(audio: HTMLAudioElement | null, sentences: string[]) {
  if (!Intl.Segmenter) return;
  let indexed: ReturnType<typeof locate> | undefined,
    starts: number[] | undefined,
    loading: Promise<void> | null = null,
    frame: number,
    last = -1;
  let current = -1;
  const follow = document.querySelector<HTMLElement>("#follow-voice")!;
  let scrollTween: gsap.core.Tween | undefined;
  function detach() {
    scrollTween?.kill();
    if (last >= 0) follow.hidden = false;
  }
  window.addEventListener(
    "wheel",
    (event) => {
      if (event.deltaY && !event.ctrlKey) detach();
    },
    { passive: true },
  );
  window.addEventListener(
    "touchmove",
    (event) => {
      if (!(event.target instanceof Element && event.target.closest("input")))
        detach();
    },
    { passive: true },
  );
  window.addEventListener("pointerdown", (event) => {
    if (event.clientX >= document.documentElement.clientWidth) detach();
  });
  window.addEventListener("keydown", (event) => {
    if (
      event.defaultPrevented ||
      !(event.target instanceof Element) ||
      event.target.closest("input,select,textarea,[contenteditable]") ||
      (event.key === " " && event.target.closest("button"))
    )
      return;
    if (
      [
        "ArrowUp",
        "ArrowDown",
        "PageUp",
        "PageDown",
        "Home",
        "End",
        " ",
      ].includes(event.key)
    )
      detach();
  });
  document
    .querySelector<HTMLElement>(".reader")
    ?.addEventListener("click", (event) => {
      if (
        event.target instanceof Element &&
        event.target.closest('a[href^="#"]')
      )
        detach();
    });
  document
    .querySelector<HTMLSelectElement>(".chapters")
    ?.addEventListener("change", detach);
  follow.onclick = () => {
    follow.hidden = true;
    moveToWord(true);
  };
  const canPaint = CSS.highlights && window.Highlight;
  const [past, ahead, sentence, spoken] = layers.map((_, priority) => {
    if (!canPaint) return null;
    const layer = new Highlight();
    layer.priority = priority;
    return layer;
  });
  function paint(i: number) {
    if (last === i) return;
    last = i;
    if (follow.hidden && !scrollTween?.isActive()) moveToWord(false);
    if (!past || !ahead || !sentence || !spoken) return;
    const hit = indexed?.positions[i];
    if (!indexed || !hit?.node.isConnected) {
      for (const key of layers) CSS.highlights.delete(key);
      current = -1;
      return;
    }
    const groups = indexed.sentences;
    const parts = groups[hit.sentence];
    if (current !== hit.sentence) {
      if (current === -1) {
        [past, ahead, sentence, spoken].forEach((layer, j) => {
          layer.clear();
          CSS.highlights.set(layers[j], layer);
        });
        for (const group of groups) for (const part of group) ahead.add(part);
      }
      // Only move the sentences crossed since the previous word or seek.
      const from = Math.max(0, current);
      for (
        let j = Math.min(from, hit.sentence);
        j < Math.max(from, hit.sentence);
        j++
      ) {
        for (const part of groups[j]) {
          if (j < hit.sentence) {
            ahead.delete(part);
            past.add(part);
          } else {
            past.delete(part);
            ahead.add(part);
          }
        }
      }
      current = hit.sentence;
      sentence.clear();
      for (const part of parts) sentence.add(part);
    }
    spoken.clear();
    for (let j = 0; j < hit.part; j++) spoken.add(parts[j]);
    const prefix = parts[hit.part].cloneRange();
    const end = hit.offset + hit.word.length;
    const punctuation = hit.node.data
      .slice(end)
      .match(/^[^\p{L}\p{N}\s]*/u)![0];
    prefix.setEnd(
      hit.node,
      Math.min(end + punctuation.length, prefix.endOffset),
    );
    spoken.add(prefix);
  }
  function moveToWord(force: boolean) {
    const hit = indexed?.positions[last];
    if (!hit?.node.isConnected) return;
    const word = new Range();
    word.setStart(hit.node, hit.offset);
    word.setEnd(hit.node, hit.offset + hit.word.length);
    const rect = word.getBoundingClientRect();
    const bottom = force ? innerHeight - 32 : innerHeight * 0.76;
    if (!rect.height || (rect.top >= 76 && rect.bottom <= bottom)) return;
    const y =
      window.scrollY +
      rect.top -
      Math.max(80, innerHeight * (force ? 0.32 : 0.4));
    scrollTween?.kill();
    // The page uses CSS smooth scrolling for links. GSAP owns this movement.
    const position = { y: window.scrollY };
    scrollTween = gsap.to(position, {
      y,
      onUpdate: () => window.scrollTo({ top: position.y, behavior: "instant" }),
      ease: "power2.inOut",
      duration: motionOK() ? 0.48 : 0,
    });
  }
  function returnToWord() {
    scrollTween?.kill();
    moveToWord(true);
  }
  let paused = false;
  function clearPause() {
    paused = false;
    if (canPaint) CSS.highlights.delete("read-paused");
  }
  function stop() {
    clearPause();
    cancelAnimationFrame(frame);
    follow.hidden = true;
    paint(-1);
  }
  function markPause(i: number) {
    stop();
    paused = true;
    if (!canPaint) return;
    // A short gap in the transcript belongs to the last matched word.
    while (i >= 0 && !indexed?.positions[i]) i--;
    const hit = indexed?.positions[i];
    if (indexed && hit?.node.isConnected) {
      CSS.highlights.set(
        "read-paused",
        new Highlight(...indexed.sentences[hit.sentence]),
      );
    }
  }
  window.addEventListener("pagehide", stop);
  if (!audio) {
    let offsets: number[] = [],
      active: SpeechSynthesisUtterance | null;
    return {
      stop,
      returnToWord,
      pause(index: number) {
        const start = offsets[index];
        markPause(last >= start ? last : start);
      },
      seek(index: number) {
        if (paused) markPause(offsets[index]);
      },
      track(utterance: SpeechSynthesisUtterance, index: number) {
        active = utterance;
        clearPause();
        if (!indexed) {
          const words: string[] = [];
          offsets = sentences.map((sentence) => {
            const offset = words.length;
            for (const m of sentence.matchAll(token))
              words.push(normalize(m[0]));
            return offset;
          });
          indexed = locate(
            words,
            document.querySelectorAll<HTMLElement>(".prose"),
          );
        }
        const matches = [...utterance.text.matchAll(token)];
        utterance.onboundary = (event) => {
          if (utterance !== active || paused || event.name !== "word") return;
          const n = matches.findIndex(
            (m) => m.index + m[0].length > event.charIndex,
          );
          if (n >= 0) paint(offsets[index] + n);
        };
      },
    };
  }
  const recording = audio;
  function wordAtPlayhead() {
    if (!starts) return -1;
    const ms = recording.currentTime * 1000;
    let low = 0,
      high = starts.length;
    while (low < high) {
      const mid = (low + high) >>> 1;
      if (starts[mid] <= ms) low = mid + 1;
      else high = mid;
    }
    return low - 1;
  }
  function sync() {
    if (recording.ended || !starts) return;
    if (!recording.paused) paint(wordAtPlayhead());
    else if (paused) markPause(wordAtPlayhead());
  }
  function tick() {
    sync();
    if (!recording.paused) frame = requestAnimationFrame(tick);
  }
  audio.addEventListener("play", () => {
    clearPause();
    // No transcript request or text indexing until the first play.
    loading ??= fetch(audio.src.replace(/\.mp3$/, ".json"))
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data) return;
        indexed = locate(
          data.words,
          document.querySelectorAll<HTMLElement>(".reader h1,.reader .prose"),
        );
        starts = data.starts;
      })
      .catch(() => {
        loading = null;
      });
    loading.then(() => {
      cancelAnimationFrame(frame);
      if (starts) tick();
    });
  });
  audio.addEventListener("pause", () => {
    if (!recording.ended && !audio.error && recording.paused)
      markPause(wordAtPlayhead());
  });
  audio.addEventListener("seeked", sync);
  audio.addEventListener("ended", stop);
  audio.addEventListener("error", stop);
  return { returnToWord, stop };
}
