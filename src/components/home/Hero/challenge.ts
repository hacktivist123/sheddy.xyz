import { arrow } from "@/components/shared/arrow";
import { gsap } from "gsap";
import { motionOK } from "@/lib/motion";
export function challenge(root: HTMLElement) {
  root.innerHTML = `<style>
    .kp{display:grid;gap:16px;color:var(--ink);font-size:16px;line-height:1.46;text-align:left;letter-spacing:-.017em;min-width:0;grid-template-columns:minmax(0,1fr);container-type:inline-size}
    .kp :is(button,input,textarea){font:inherit;letter-spacing:inherit}
    .kp button{color:inherit;cursor:pointer;background:transparent;padding:9px 13px;border:1px solid var(--line);border-radius:10px;min-height:44px;font-size:14px}
    .kp button:hover{border-color:currentColor}
    .kp button:active{opacity:.72}
    .kp button:is([aria-pressed=true],.solid){background:var(--ink);color:var(--paper);border-color:transparent}
    .kp button.solid{background:var(--action);color:var(--paper)}
    .kp .row{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
    .kp .spread{justify-content:space-between}
    .kp a{color:var(--action);text-decoration:underline;text-underline-offset:3px;font-size:14px}
    .kp .mono,.kp .screen,.kp .screen *{font:14px/1.55 ui-monospace,Menlo,monospace;letter-spacing:0}
    .kp .stamp{font:12px/1.4 ui-monospace,Menlo,monospace;text-transform:uppercase;letter-spacing:.06em;color:var(--muted)}
    .kp .screen{background:#1b201f;color:#f1f1e9;border-radius:15px;padding:18px;box-shadow:inset 0 0 0 1px #ffffff16;overflow-wrap:anywhere}
    .kp .screen :is(b,a){color:#bee5be}
    .kp .screen a{display:inline-block;margin-right:12px}
    .kp .screen textarea{background:transparent;display:block;resize:none;color:inherit;width:100%;border:0;border-top:1px solid #ffffff30;padding:12px 0 0;margin:12px 0 0;height:228px}
    .kp>textarea{max-width:100%;height:110px}
    .kp .screen form{display:flex;gap:9px;align-items:center;border-top:1px solid #ffffff28;margin-top:12px;padding-top:12px}
    .kp .screen input{min-width:0;flex:1;background:none;border:none;color:inherit;font-size:16px;padding:7px 0}
    .kp .screen input::placeholder{color:#a7b4ab}
    .kp .screen button{color:inherit;border:1px solid #ffffff4a;min-width:44px}
    .kp .log{height:198px;overflow:auto}
    .kp .log>div{white-space:pre-line;margin-bottom:15px}
    .kp .question{font-size:clamp(21px,5cqi,28px);line-height:1.18;letter-spacing:-.04em;text-wrap:pretty}
    .kp .options{display:grid;gap:7px}
    .kp .options button{display:flex;align-items:center;text-align:left;gap:14px;overflow-wrap:anywhere}
    .kp .options button[aria-pressed=true]{background:#e6eafa;color:#213a91;border-color:#a2b4e5}
    .kp .options button[data-result=miss]{background:#f9ede0;color:#8b441d;border-color:#f1c295}
    .kp .reply{font-size:15px;min-height:44px}
    .kp .reply:empty{display:none}
    .kp .foot{border-top:1px solid var(--line);padding-top:14px}
    @container(max-width:360px){.kp .row{gap:5px}.kp button{padding:8px 10px}.kp .screen{padding:13px}.kp .mono{font-size:13px}}
  </style><div class="kp"></div>`;
  const panel = root.querySelector<HTMLElement>(".kp")!;
  const get = <E extends Element = HTMLElement>(selector: string) =>
    panel.querySelector<E>(selector)!;
  const animate = (el: HTMLElement) => {
    if (motionOK())
      gsap.fromTo(
        el,
        { opacity: 0.45, y: 4 },
        {
          opacity: 1,
          y: 0,
          duration: 0.18,
          ease: "power2.out",
          overwrite: true,
        },
      );
  };
  const link = (text: string, url: string) => {
    const a = document.createElement("a");
    a.href = url;
    a.textContent = text;
    if (!url.includes("/blog/"))
      a.insertAdjacentHTML(
        "beforeend",
        url.includes("spotify.com")
          ? '<svg aria-hidden="true" width="18" height="18" style="margin-left:7px;vertical-align:middle;flex:none" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4l12 8-12 8z"/></svg>'
          : '<svg aria-hidden="true" width="18" height="18" style="margin-left:7px;vertical-align:middle;flex:none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h18M12 3C7 8 7 16 12 21C17 16 17 8 12 3M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0"/></svg>',
      );
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    return a;
  };
  const button = (text: string, action: () => void) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = text;
    btn.onclick = action;
    return btn;
  };
  async function copy(
    text: string,
    btn: HTMLElement,
    field: HTMLTextAreaElement,
  ) {
    try {
      await navigator.clipboard.writeText(text);
      btn.textContent = "Copied ✓";
    } catch {
      field.hidden = false;
      field.value = text;
      field.focus();
      field.select();
      btn.textContent = "Select and copy";
    }
  }

  const rounds = [
    {
      topic: "Git",
      slug: "fixup-commit-in-git",
      question:
        "You staged a typo fix. How do you mark it for commit abc1234 before an autosquash?",
      options: [
        "git commit --amend",
        "git commit --fixup=abc1234",
        "git add abc1234",
      ],
      answer: 1,
      why: "A fixup names its target. An autosquash rebase can fold the correction into that commit.",
    },
    {
      topic: "Go",
      slug: "modifying-slices-in-go",
      question:
        "You copy a slice with b := a, then set b[0] = 9. What does a[0] hold?",
      options: ["9", "Its previous value", "A copy of b"],
      answer: 0,
      why: "Both slice headers point to the same backing array. Changing one element is visible through both slices.",
    },
    {
      topic: "Go",
      slug: "building-pullbase-concurrency-with-go",
      question:
        "A background worker listens to a Go context. Which channel closes when you cancel it?",
      options: ["ctx.Err()", "ctx.Deadline()", "ctx.Done()"],
      answer: 2,
      why: "Canceling the context closes Done(). The worker can receive that signal and stop.",
    },
  ];
  panel.innerHTML = `<div class="row spread stamp"><span class="topic"></span><span class="count"></span></div>
    <div class="question" tabindex="-1"></div><div class="options"></div>
    <div class="reply" role="status"></div>
    <div class="row spread foot"><button type="button" class="share" aria-live="polite">Copy challenge</button><button type="button" class="solid">Next challenge ${arrow("right")}</button></div>
    <textarea readonly hidden aria-label="Challenge to copy"></textarea>`;
  const share = get(".share"),
    field = get<HTMLTextAreaElement>("textarea"),
    reply = get(".reply"),
    question = get(".question");
  let current = Math.floor(Date.now() / 86400000) % rounds.length;
  function render() {
    const round = rounds[current];
    get(".topic").textContent = round.topic;
    get(".count").textContent = current + 1 + " / " + rounds.length;
    question.textContent = round.question;
    reply.replaceChildren();
    field.hidden = true;
    share.textContent = "Copy challenge";
    share.onclick = () =>
      copy(
        [
          round.question,
          ...round.options.map((text, i) => "ABC"[i] + ". " + text),
          "sheddy.xyz",
        ].join("\n"),
        share,
        field,
      );
    const buttons = round.options.map((option, i) => {
      const btn = button("", () => {
        const correct = i === round.answer;
        buttons.forEach((choice) => {
          choice.setAttribute("aria-pressed", String(choice === btn));
          choice.removeAttribute("data-result");
        });
        btn.dataset.result = correct ? "hit" : "miss";
        if (correct) {
          reply.replaceChildren(
            "Correct. " + round.why + " ",
            link("Read my notes", "/blog/" + round.slug),
          );
        } else
          reply.textContent =
            "Try again. " +
            [
              "Think about which flag records a target commit.",
              "The assignment copies a slice header.",
              "Look for a channel you can receive from.",
            ][current];
        animate(reply);
      });
      const mark = document.createElement("span");
      mark.className = "stamp";
      mark.textContent = "ABC"[i];
      btn.append(mark, option);
      btn.className = "mono";
      btn.setAttribute("aria-pressed", "false");
      return btn;
    });
    get(".options").replaceChildren(...buttons);
  }
  get(".solid").onclick = () => {
    current = (current + 1) % rounds.length;
    render();
    question.focus();
    animate(question);
  };
  render();
}
