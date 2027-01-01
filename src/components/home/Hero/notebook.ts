import { arrow } from "@/components/shared/arrow";
import { gsap } from "gsap";
import { motionOK } from "@/lib/motion";

// Short reads remain available without a network request.
const posts = [
  {
    slug: "on-building-goignore",
    title: "On Building Goignore",
    topic: "Open source",
    date: "8 August 2023",
    quote: "why not build something to solve this?",
    body: '<p>I took my first step into building a usable and functional Go program with <a href="https://github.com/hacktivist123/goignore">GoIgnore</a> after studying <a href="https://go.dev/">Golang</a> for over a month. The concept was straightforward yet useful: a tool that simplifies the process of creating .gitignore files for various programming languages. Building not only introduced me to the intricacies of Go but also allowed me to do a bit of open-source work.</p>\n<p>The repetitive task of crafting <a href="https://git-scm.com/docs/gitignore">.gitignore</a> files for different programming languages caught my attention. It struck me that automation could be the key and then I thought, why not build something to solve this?</p>\n<p>Of course, I’m aware that there might already be several existing solutions for this problem but I wanted to build my own.</p>\n<h3>Building the Foundation: Crafting GoIgnore’s Building Blocks</h3>\n<ul>\n<li>The initial step was structuring the project in an orderly manner. Cobra, the robust library, played a pivotal role in creating a structured command-line application. The core of GoIgnore began to take shape, with root commands like “new” and “list” emerging as distinct functionalities. I plan to make an even better structure in the future.</li>\n<li>To tailor .gitignore files according to different programming languages, I compiled an extensive list of supported languages and their associated file extensions.</li>\n<li>The usefulness of GoIgnore comes from its ability to detect the primary programming language of a project. Automated testing underscored the importance of graceful error handling. I dived deep into understanding the filesystem, loops, testing, using external libraries and error handling in Go</li>\n<li>For a better user experience, I introduced an auto-detection feature. Users could now skip specifying a language, allowing GoIgnore to seamlessly identify the project’s primary programming language.</li>\n<li>For users initiating new projects, I implemented an option to initialize a Git repository directly from GoIgnore. This thoughtful addition saved time and aligned with the tool’s mission of simplifying developers’ tasks.</li>\n</ul>\n<h3>A Personal Growth Chronicle</h3>\n<p>The process of creating GoIgnore went beyond just lines of code and building a project. It was an expedition that uncovered the intricacies of Go, the art of debugging, and the craft of ideation. Also, by open-sourcing GoIgnore, I welcomed collaboration from fellow developers. The influx of feedback and suggestions enriched the project’s capabilities and refined its user experience.</p>\n<p>As I reflect on this journey, I realised that Go’s elegance lies not only in its syntax but also in its ability to bring ideas to life in a graceful way. The Go ecosystem is vast, and it offers many concepts and ideologies awaiting exploration.</p>\n<p>In conclusion, Whether you’re an experienced developer or an eager beginner, the process of building an open-source project like GoIgnore is a pursuit worth embracing—an experience that shapes you into a better developer, showcases all you’ve learned and creates an even better understanding of how a programming language works in the wild.</p>',
  },
  {
    slug: "interface-implementation",
    title: "Interface Implementation in Go",
    topic: "Go",
    date: "17 February 2025",
    quote: "Interfaces are implemented implicitly in Go.",
    body: '<p><a href="https://gobyexample.com/interfaces">Interfaces</a> are implemented implicitly in Go. Think of interfaces in Go like a rule book that says:\n“If you can do these things, then you belong to this group.”</p>\n<p>Let’s visualize this with a simple example.</p>\n<h2>Step 1: Define an interface (The Rule book)</h2>\n<pre><code>package main\n\nimport "fmt"\n\n// ToyCar is the rule book (interface) that says a car must have Drive() and Honk()\ntype ToyCar interface {\n    Drive()\n    Honk()\n}\n\n</code></pre>\n<h2>Step 2: Create a Struct</h2>\n<p>Now, we create a struct (RemoteCar) that follows these rules.</p>\n<pre><code>// RemoteCar is a real toy car that can drive and honk\ntype RemoteCar struct{}\n\n// RemoteCar has a Drive() method (so it follows part of the rule book)\nfunc (r RemoteCar) Drive() {\n    fmt.Println("Vroom! The car is driving!")\n}\n\n// RemoteCar has a Honk() method (so it fully follows the rule book)\nfunc (r RemoteCar) Honk() {\n    fmt.Println("Beep beep! The car is honking!")\n}\n</code></pre>\n<p>Since <code>RemoteCar</code> has both <code>Drive()</code> and <code>Honk()</code>, it automatically belongs to the <code>ToyCar</code> group—without us saying anything!</p>\n<h2>Step 3: Let’s create a Function to Check if It Follows the Rule book</h2>\n<p>If we write a function that accepts only things that follow ToyCar, and it works with RemoteCar, that means RemoteCar follows the rules!</p>\n<pre><code>// PlayWithToy takes anything that follows the ToyCar rules\nfunc PlayWithToy(car ToyCar) {\n    car.Drive()\n    car.Honk()\n}\n</code></pre>\n<h2>Step 4: Let’s Test It</h2>\n<p>Now, let’s test it inside <code>main()</code>:</p>\n<pre><code>func main() {\n    myCar := RemoteCar{} // Create a toy car\n    PlayWithToy(myCar)   // Check if it follows the rules\n}\n</code></pre>\n<p>Expected Output:</p>\n<pre><code>Vroom! The car is driving!\nBeep beep! The car is honking!\n</code></pre>\n<h3>What Just Happened?</h3>\n<ul>\n<li>We <strong>never</strong> explicitly said <code>RemoteCar</code> implements <code>ToyCar</code>, but since it has all the required methods, Go automatically considers it part of <code>ToyCar</code>.</li>\n<li>If we removed <code>Honk()</code> from <code>RemoteCar</code>, the program wouldn’t compile, because <code>RemoteCar</code> wouldn’t fully match the <code>ToyCar</code> rule book.</li>\n</ul>\n<p>This is what we mean when we say “<strong>Interfaces are implemented implicitly in Go</strong>”—you don’t have to <strong>declare</strong> it; if a type <strong>matches</strong>, it is that interface.</p>',
  },
  {
    slug: "2023-in-review",
    title: "2023 - A Paradox",
    topic: "Personal",
    date: "31 December 2023",
    quote: "Looking forward to 2024, I want to move with audacity.",
    body: "<p>2023 - what a rollercoaster of a year! It’s like riding a bike through a storm; tough going, but oh, the stories you’ll have to tell. Let’s dive into this whirlwind of a year, shall we?</p>\n<p>The year kicked off with a bang and not the good kind. I found myself in a tussle with the Lagos state government, all thanks to a video I made. Talk about being in the spotlight for all the wrong reasons! I learned a hard lesson: sometimes, silence is golden. I honestly blame myself because if I had kept quiet, I would have not even been noticed.</p>\n<p>I’m glad it’s all over now.</p>\n<p>Despite the rocky start, I didn’t let it dampen my spirits. I applied for the UK Global Talent visa, and guess what? I got it! I moved to the UK and it’s been a blessing so far!</p>\n<p>Family-wise, I made sure to give my parents everything they might want, I renovated their house and set up businesses for them as a means of extra income.</p>\n<p>Financially, I made a good amount of money and doubled last year’s earnings, that’s 100% growth YoY!</p>\n<p><strong>“the kind money wey i touch this year dey baffle me”</strong>, I said this earlier in the year when I looked at some of the invoices I sent out to clients.</p>\n<p>Career-wise, 2023 was a game of snakes and ladders. I got laid off in February, but in April I got a new job at a great company with great people!</p>\n<p>Love and friendships? Couldn’t be better. Celebrated two years with the love of my life - she’s the melody to my life’s song. And my friends? We’re closer than ever, It’s like finding your tribe and knowing you belong.</p>\n<p>Looking forward to 2024, I want to move with audacity. This year taught me that the only thing holding me back is me. I want to level up in my career, spread happiness, and take care of my loved ones. I’m also planning to step back from social media and enjoy a quieter life. It’s time to focus on the real, tangible world around me</p>\n<p>2023, you’ve been a paradox, but as my Yoruba people say, “Kashamadupe”!</p>\n<p>Here’s to a new year and new beginnings!</p>",
  },
];
const key = "sheddy.sentence.read.v1";
let lastRead: { slug: string; ratio: number } | null = null;
try {
  lastRead = JSON.parse(localStorage.getItem(key) ?? "null");
} catch {}
export function notebook(root: HTMLElement) {
  root.innerHTML = `<style>
      .np{font:16px/1.5 Switzer,sans-serif;color:var(--ink);text-align:left;letter-spacing:-.02em}
      .np *{box-sizing:border-box}
      .np button,.np a{color:inherit;font:inherit;letter-spacing:inherit;touch-action:manipulation}
      .np button{background:none;border:0;cursor:pointer;padding:0;min-height:44px}
      .np button:focus-visible,.np a:focus-visible{outline:2px solid var(--ink);outline-offset:2px}
      .np article:focus-visible{outline:none}
      .np progress:has(+ article:focus-visible){outline:2px solid var(--ink);outline-offset:1px}
      .np .np-main{background:var(--action);color:white;padding:10px 17px;border-radius:30px}
      .np button:active{opacity:.7}
      .np button:not(.np-main):hover,.np a:hover{color:var(--action)}
      .np small{font:500 var(--meta-size)/1.6 var(--sans);color:var(--muted);letter-spacing:normal}
      .np .np-foot{display:flex;gap:10px;flex-wrap:wrap;justify-content:space-between;align-items:center;border-top:1px solid var(--line);padding-top:14px;margin-top:18px;font-size:15px}
      .np .np-sheet{position:relative;padding:25px 19px;background:#fffcf2;color:#25261f;border:1px solid #e8e1cf;border-radius:3px 12px 5px 3px;box-shadow:0 3px 0 -1px #efe9d5,0 6px 0 -2px #ded9c7}
      .np .np-sheet small{color:#676554}
      .np .np-sheet:before{content:'';position:absolute;top:-1px;right:25px;width:17px;height:30px;background:#3651ac;clip-path:polygon(0 0,100% 0,100% 100%,50% 76%,0 100%)}
      .np .np-note{background:linear-gradient(90deg,transparent 25px,#d8a6a4 25px 26px,transparent 26px),repeating-linear-gradient(#fffdf6 0 35px,#dce4f4 35px 36px);padding:16px 18px 20px 40px}
      .np .np-note blockquote{margin:22px 0 20px;color:#2a4997;font:clamp(25px,5vw,31px)/36px Caveat,cursive;letter-spacing:0}
      .np .np-title{font:italic clamp(32px,6vw,43px)/1.08 var(--serif);letter-spacing:-.018em;margin:16px 0}
      .np .np-sheet p{margin:0}
      .np .np-pick{display:flex;align-items:center;justify-content:space-between;width:100%;border-top:1px solid var(--line);padding:14px 0;gap:12px;text-align:left}
      .np .np-pick small{display:block;margin-bottom:4px}
      .np article{max-height:min(44dvh,380px);overflow:auto;overscroll-behavior:contain;padding-right:12px;scrollbar-width:thin;line-height:1.65;overflow-wrap:anywhere}
      .np article h2,.np article h3{font:600 20px/1.3 Switzer,sans-serif;margin:25px 0 12px}
      .np article p,.np article li{margin:0 0 16px}
      .np article ul{padding-left:22px}
      .np article pre{background:#20231f;color:#fafaf6;padding:14px;border-radius:8px;white-space:pre-wrap;word-break:break-word;font:var(--meta-size)/1.6 var(--mono)}
      .np article a,.np .np-foot a{text-decoration:underline;text-underline-offset:4px}
      .np progress{display:block;width:100%;height:4px;border:none;margin:12px 0 18px;accent-color:var(--blue)}
    </style><div class="np"></div>`;
  const panel = root.querySelector<HTMLElement>(".np")!;
  const meta = (p: (typeof posts)[number]) =>
    `<small>${p.topic} · ${p.date}</small>`;
  const button = (text: string, action: string | number, primary = false) =>
    `<button type="button" data-do="${action}" class="${primary ? "np-main" : ""}">${text}</button>`;
  let save: (() => void) | undefined;
  function show(html: string, focus?: string) {
    panel.innerHTML = html;
    if (focus)
      panel.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
    const sheet = panel.querySelector<HTMLElement>(".np-sheet")!;
    if (sheet && motionOK())
      gsap.from(sheet, {
        opacity: 0,
        y: 7,
        rotation: -1.2,
        duration: 0.22,
        ease: "power3.out",
      });
  }
  function browse(focus?: string) {
    save?.();
    save = undefined;

    const saved = posts.find((p) => p.slug === lastRead?.slug);
    const list = saved ? [saved, ...posts.filter((p) => p !== saved)] : posts;
    show(
      `<p>${saved ? "Your place in the notebook" : "Pick a story. I’ll save your place on this device."}</p>` +
        list
          .map(
            (
              p,
            ) => `<button type="button" class="np-pick" data-do="${posts.indexOf(p)}"><span>
            ${p === saved ? `<small>Resume · ${Math.round(lastRead!.ratio * 100)}% read</small>` : meta(p)}
            ${p.title}</span><span aria-hidden="true">${arrow("right")}</span></button>`,
          )
          .join(""),
      focus,
    );
  }
  function read(id: number) {
    const p = posts[id];
    const ratio =
      lastRead?.slug === p.slug && Number.isFinite(lastRead.ratio)
        ? lastRead.ratio
        : 0;
    show(
      `${meta(p)}<progress max="1" value="0" aria-label="Reading progress"></progress>
        <article tabindex="0" aria-label="${p.title}"><div class="np-title">${p.title}</div>${p.body}</article>
        <div class="np-foot">${button(arrow("left") + " Back", "back")}<a target="_blank" rel="noopener noreferrer" href="/blog/${p.slug}">Full page</a></div>`,
      "article",
    );
    const article = panel.querySelector("article")!;
    const progress = panel.querySelector("progress")!;
    const extent = () =>
      Math.max(0, article.scrollHeight - article.clientHeight);
    save = () => {
      if (!article.clientHeight) return;
      progress.value = extent() ? article.scrollTop / extent() : 1;
      lastRead = { slug: p.slug, ratio: progress.value };
      try {
        localStorage.setItem(key, JSON.stringify(lastRead));
      } catch {}
    };
    article.scrollTop = extent() * ratio;
    save();
    article.onscroll = save;
  }
  panel.onclick = (e) => {
    if (!(e.target instanceof Element)) return;
    const action = e.target.closest("button")?.dataset.do;
    if (action === "back") browse("button");
    else if (action !== undefined) read(Number(action));
  };

  if (posts.some((p) => p.slug === lastRead?.slug))
    read(posts.findIndex((p) => p.slug === lastRead?.slug));
  else browse();
  return () => {
    save?.();
    panel.onclick = null;
  };
}
