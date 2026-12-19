import { defineCue, renderToBuffer } from "@anaarsonist/ruido";
import { knock, tick } from "@anaarsonist/ruido/layers";

// Keep the roll in sync with the fan closing at 235 ms and settling at 695 ms.
function shuffleCue() {
  const beats = [
    0, 52, 96, 133, 165, 192, 215, 236, 259, 287, 323, 372, 441, 540,
  ];
  return defineCue({
    layers: beats.flatMap((ms, i) => {
      const offset = ms / 1000;
      const last = i === beats.length - 1;
      return [
        tick(2400 + i * 90, { offset, decay: 0.006, peak: 0.095 }),
        knock(540 + i * 36, {
          offset,
          decay: last ? 0.045 : 0.013,
          peak: last ? 0.25 : 0.15,
        }),
      ];
    }),
  });
}

// CC0 recordings, trimmed and mixed locally:
// Foxfire- https://freesound.org/people/Foxfire-/sounds/570754/ and 570755/
// Kodack https://freesound.org/people/Kodack/sounds/256475/ (first page)
async function loadRecording(
  context: AudioContext,
  name: string,
  url = `/home/sounds/${name}.wav`,
) {
  const response = await fetch(url);
  if (!response.ok)
    throw new Error(`Could not load ${name}: ${response.status}`);
  return context.decodeAudioData(await response.arrayBuffer());
}

export function enableSound() {
  let context: AudioContext | undefined;
  const buffers: Record<string, AudioBuffer> = {};
  const playing = new Map<string, AudioBufferSourceNode>();
  let toggleReady: Promise<void> | undefined;
  let enabled = false;
  const toggle = document.querySelector<HTMLButtonElement>("#sound")!;
  if (!window.AudioContext) {
    toggle.hidden = true;
    return;
  }
  const tip = toggle.querySelector("#sound-tip")!;
  let tipTimer: number | undefined;
  function showTip() {
    clearTimeout(tipTimer);
    toggle.setAttribute("data-tip", "");
  }
  function hideTip() {
    clearTimeout(tipTimer);
    toggle.removeAttribute("data-tip");
  }
  toggle.addEventListener("pointerenter", (event) => {
    if (event.pointerType === "mouse") showTip();
  });
  toggle.addEventListener("pointerleave", (event) => {
    if (event.pointerType === "mouse" && !toggle.matches(":focus-visible"))
      hideTip();
  });
  toggle.addEventListener("focus", () => {
    if (toggle.matches(":focus-visible")) showTip();
  });
  toggle.addEventListener("blur", hideTip);
  toggle.addEventListener("keydown", (event) => {
    if (event.key === "Escape") hideTip();
  });
  const play = (name: string) => {
    if (!enabled || !context || document.hidden || !buffers[name]) return;
    if (context.state === "suspended") void context.resume();
    const source = context.createBufferSource();
    source.buffer = buffers[name];
    source.connect(context.destination);
    playing.get(name)?.stop();
    playing.set(name, source);
    source.onended = () => {
      if (playing.get(name) === source) playing.delete(name);
    };
    source.start();
    return source;
  };
  const desk = document.querySelector("#desk-space");
  if (desk) {
    document.addEventListener("vertuo:start", () => play("vertuo"));
    document.addEventListener("vertuo:stop", () =>
      playing.get("vertuo")?.stop(),
    );
  }
  function silence() {
    for (const source of playing.values()) source.stop();
    playing.clear();
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) silence();
  });

  // Render once on opt-in so recordings and Ruido share the same playback clock.
  function prepare(audio: AudioContext) {
    async function cache(name: string, pending: Promise<AudioBuffer>) {
      try {
        buffers[name] = await pending;
      } catch (error) {
        console.warn("Sound unavailable", name, error);
      }
    }
    const render = (
      cue: Parameters<typeof renderToBuffer>[0],
      volume: number,
      stretch = 1,
    ) => renderToBuffer(cue, { sampleRate: audio.sampleRate, volume, stretch });
    toggleReady = cache("toggle", render("toggle", 0.55));
    void cache("tap", render("tap", 0.32, 0.75));
    void cache("select", render("select", 0.42));
    void cache("open", render("open", 0.36, 0.75));
    void cache("close", render("close", 0.36, 0.75));
    void cache(
      "stamp",
      render(
        defineCue({
          layers: [
            tick(1800, { peak: 0.18 }),
            knock(210, { decay: 0.065, peak: 0.44 }),
          ],
        }),
        0.6,
      ),
    );
    if (document.querySelector(".sw-shuffle"))
      void cache("shuffle", render(shuffleCue(), 0.52));
    if (desk)
      void cache("vertuo", loadRecording(audio, "vertuo", "/uses/vertuo.mp3"));
    for (const name of ["key", "book"]) {
      if (document.querySelector(`#stage .object.${name}`))
        void cache(name, loadRecording(audio, name));
    }
  }
  toggle.onclick = async (event) => {
    if (!context) {
      context = new AudioContext({ latencyHint: "interactive" });
      prepare(context);
    }
    enabled = !enabled;
    if (!enabled) silence();
    toggle.setAttribute("aria-pressed", String(enabled));
    tip.textContent = enabled ? "Sound on" : "Sound off";
    showTip();
    if (event.detail && event.pointerType !== "mouse") {
      tipTimer = window.setTimeout(hideTip, 1400);
    }
    if (enabled) {
      await Promise.all([context.resume(), toggleReady]);
      play("toggle");
    }
  };
  for (const name of ["key", "book"]) {
    const object = document.querySelector<HTMLButtonElement>(
      `#stage .object.${name}`,
    );
    if (!object) continue;
    // Mouse presses start immediately. Wait for a confirmed tap on touch
    // screens so scrolling across the headline stays silent.
    let playedOnPress = false;
    object.addEventListener("pointerdown", (event) => {
      playedOnPress = event.pointerType === "mouse" && event.button === 0;
      if (playedOnPress) play(name);
    });
    // Run before the dialog builds its contents on keyboard and touch.
    object.addEventListener(
      "click",
      (event) => {
        if (!playedOnPress || event.detail === 0) play(name);
        playedOnPress = false;
      },
      true,
    );
  }
  document.addEventListener(
    "click",
    (event) => {
      const button = event
        .composedPath()
        .find((el) => el instanceof HTMLButtonElement);
      if (!button || button === toggle || button.id === "post") return;
      if (
        button.matches(".object.key,.object.book,.sw-card,.sw-summary button")
      )
        return;
      if (button.closest("dialog")?.querySelector(".kp,.np")) return;
      if (button.matches(".sw-shuffle")) play("shuffle");
      else if (button.matches(".stamp")) play("stamp");
      else if (button.matches("#pick,[aria-pressed],[role=tab],[role=switch]"))
        play("select");
      else if (button.matches("#close,#cancel,#finish")) play("close");
      else if (button.matches("#write,[aria-haspopup=dialog]")) play("open");
      else play("tap");
    },
    true,
  );
  document.addEventListener("postmark", () => play("stamp"));
}
