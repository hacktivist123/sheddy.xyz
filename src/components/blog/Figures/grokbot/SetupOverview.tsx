import { FigureShell, Markers, Node, Seal, Wire, stateOf, type Layout, type Step } from "./FigureShell";
import { type Box, type Pt, wire } from "./geometry";

const steps: Step[] = [
	{ label: "Ask", text: "I ask for something. It goes to the one bot that owns that kind of work.", ms: 3200 },
	{ label: "Bot to bot", text: "If that bot needs a fact it does not have, it messages the bot that has it.", ms: 3400 },
	{ label: "Tools", text: "The bots work inside my real tools through connectors: email, calendar, docs, Notion, Slack, GitHub, design and hosting.", ms: 4000 },
	{ label: "Amp", text: "Heavy coding goes to Amp through Puck. Small edits stay with the bot.", ms: 3400 },
	{ label: "Home server", text: "The general teammate reaches my home server over Tailscale, where services stay on even when my laptop sleeps.", ms: 4000 },
	{ label: "Drafts", text: "Anything that leaves my accounts comes back to me as a draft first. I say yes before it goes out.", ms: 3600 },
];

type Id = "designer" | "skillbox" | "company" | "eng" | "writing" | "coding" | "qa" | "shopping";
const bots: { id: Id; title: string; sub: string }[] = [
	{ id: "designer", title: "Bot designer", sub: "builds new bots" },
	{ id: "skillbox", title: "Skillbox CoS", sub: "startup ops" },
	{ id: "company", title: "Company bot", sub: "one per company" },
	{ id: "eng", title: "Eng lead", sub: "splits eng work" },
	{ id: "writing", title: "Writing", sub: "docs + posts" },
	{ id: "coding", title: "Coding", sub: "code + triage" },
	{ id: "qa", title: "QA", sub: "daily product walk" },
	{ id: "shopping", title: "Shopping", sub: "deals + prices" },
];
const tools = ["Email", "Calendar", "Docs", "Notion", "Slack", "GitHub", "Design", "Hosting"];

type Geo = {
	vb: [number, number];
	me: Box;
	panel: Box;
	rules: Box;
	lead: Box;
	tiles: Record<Id, Box>;
	tools: Box;
	chips: Box[];
	amp: Box;
	server: Box;
	inbound: Pt[];
	route: Pt[];
	message: Pt[];
	toTools: Pt[];
	toAmp: Pt[];
	puck: Pt;
	toServer: Pt[];
	tailscale: Pt;
	drafts: Pt[];
	draftsLabel: Pt;
	seal: Pt;
};

function tilesAt(x0: number, x1: number, y0: number, w: number, h: number, gap: number) {
	const t = {} as Record<Id, Box>;
	bots.forEach((b, i) => {
		t[b.id] = { x: i % 2 ? x1 : x0, y: y0 + Math.floor(i / 2) * (h + gap), w, h };
	});
	return t;
}

function wideGeo(): Geo {
	const tiles = tilesAt(188, 340, 112, 144, 48, 10);
	const chips = tools.map((_, i) => ({ x: 574 + (i % 2) * 102, y: 80 + Math.floor(i / 2) * 28, w: 94, h: 22 }));
	return {
		vb: [800, 456],
		me: { x: 14, y: 194, w: 116, h: 68 },
		panel: { x: 170, y: 20, w: 330, h: 420 },
		rules: { x: 188, y: 52, w: 296, h: 44 },
		lead: { x: 188, y: 352, w: 296, h: 56 },
		tiles,
		tools: { x: 562, y: 20, w: 222, h: 180 },
		chips,
		amp: { x: 562, y: 212, w: 222, h: 84 },
		server: { x: 562, y: 316, w: 222, h: 124 },
		inbound: [[130, 228], [170, 228]],
		route: [[130, 228], [178, 228], [178, 248], [188, 248]],
		message: [[188, 258], [180, 258], [180, 380], [188, 380]],
		toTools: [[500, 110], [562, 110]],
		toAmp: [[484, 252], [562, 252]],
		puck: [523, 252],
		toServer: [[484, 380], [562, 380]],
		tailscale: [523, 380],
		drafts: [[170, 300], [72, 300], [72, 262]],
		draftsLabel: [80, 318],
		seal: [118, 182],
	};
}

function tallGeo(): Geo {
	const tiles = tilesAt(28, 184, 184, 148, 48, 8);
	const chips = tools.map((_, i) => ({ x: 24 + (i % 4) * 80, y: 584 + Math.floor(i / 4) * 30, w: 72, h: 22 }));
	return {
		vb: [360, 820],
		me: { x: 110, y: 12, w: 140, h: 56 },
		panel: { x: 12, y: 96, w: 336, h: 392 },
		rules: { x: 28, y: 128, w: 304, h: 44 },
		lead: { x: 28, y: 416, w: 304, h: 56 },
		tiles,
		tools: { x: 12, y: 532, w: 336, h: 134 },
		chips,
		amp: { x: 188, y: 724, w: 160, h: 84 },
		server: { x: 12, y: 724, w: 160, h: 84 },
		inbound: [[180, 68], [180, 96]],
		route: [[180, 68], [180, 82], [20, 82], [20, 300], [28, 300]],
		message: [[28, 310], [22, 310], [22, 444], [28, 444]],
		toTools: [[180, 488], [180, 532]],
		toAmp: [[332, 296], [354, 296], [354, 704], [268, 704], [268, 724]],
		puck: [311, 704],
		toServer: [[28, 454], [4, 454], [4, 704], [92, 704], [92, 724]],
		tailscale: [50, 704],
		drafts: [[300, 96], [300, 40], [250, 40]],
		draftsLabel: [262, 30],
		seal: [96, 20],
	};
}

function Pill({ at, label, on }: { at: Pt; label: string; on: boolean }) {
	const w = label.length * 7.4 + 18;
	return (
		<g className="gbf-pill" data-on={on ? "true" : "false"}>
			<rect x={at[0] - w / 2} y={at[1] - 11} width={w} height={22} rx={11} />
			<text x={at[0]} y={at[1] + 4} textAnchor="middle">
				{label}
			</text>
		</g>
	);
}

function Drawing({ step, layout }: { step: number; layout: Layout }) {
	const g = layout === "wide" ? wideGeo() : tallGeo();
	const m = `gbf-ov-${layout}`;
	const s = step;
	const ov = s < 0;
	const st = (on: boolean) => stateOf(s, on);
	const botOn = (id: Id) => (s === 0 && id === "writing") || (s === 1 && id === "writing") || (s === 3 && id === "coding") || s === 2 || s === 5;
	const p = g.panel;

	return (
		<svg viewBox={`0 0 ${g.vb[0]} ${g.vb[1]}`}>
			<Markers id={m} />

			{/* the team boundary */}
			<g className="gbf-panel" data-dim={!ov && s === 4 ? "true" : "false"}>
				<rect x={p.x} y={p.y} width={p.w} height={p.h} rx={16} />
				<text className="gbf-mono" x={p.x + 18} y={p.y + 21}>
					My bots
				</text>
				<text className="gbf-mono" x={p.x + p.w - 18} y={p.y + 21} textAnchor="end">
					one bot, one job
				</text>
			</g>

			{/* wires, under the boxes */}
			<Wire d={wire(s === 0 ? g.route : g.inbound)} markerId={m} flow={s === 0} dim={!ov && s !== 0} />
			<Wire d={wire(g.message, 8)} markerId={m} dashed flow={s === 1} dim={!ov && s !== 1} />
			<Wire d={wire(g.toTools)} markerId={m} flow={s === 2} dim={!ov && s !== 2} />
			<Wire d={wire(g.toAmp)} markerId={m} flow={s === 3} dim={!ov && s !== 3} />
			<Wire d={wire(g.toServer)} markerId={m} flow={s === 4} dim={!ov && s !== 4} />
			<Wire d={wire(g.drafts)} markerId={m} dashed flow={s === 5} dim={!ov && s !== 5} />

			<Node {...g.me} title="Me" sub="ask · approve" state={st(s === 0 || s === 5)} />

			<Node {...g.rules} tone="soft" title="Shared rules" sub="drafts first · plain English" state={st(s === 5)} />
			{bots.map((b) => (
				<Node key={b.id} {...g.tiles[b.id]} title={b.title} sub={b.sub} state={st(botOn(b.id))} />
			))}
			<Node {...g.lead} title="General teammate" sub="has its own computer" state={st(s === 1 || s === 4)} />

			{/* tools */}
			<Node {...g.tools} head align="start" title="My tools" sub="through connectors" state={st(s === 2)}>
				{g.chips.map((c, i) => (
					<g key={tools[i]} className="gbf-chip" data-on={s === 2 ? "true" : "false"} style={{ transitionDelay: s === 2 ? `${150 + i * 90}ms` : "0ms" }}>
						<rect x={c.x} y={c.y} width={c.w} height={c.h} rx={11} />
						<text x={c.x + c.w / 2} y={c.y + 15.5} textAnchor="middle">
							{tools[i]}
						</text>
					</g>
				))}
			</Node>

			{/* amp */}
			<Node {...g.amp} head align="start" title="Amp" sub={layout === "wide" ? "heavy coding + checks" : "heavy coding"} state={st(s === 3)} />

			{/* home server */}
			<Node {...g.server} head align="start" title="Home server" sub="always on" state={st(s === 4)}>
				{layout === "wide" &&
					[0, 1, 2].map((i) => {
						const y = g.server.y + 60 + i * 18;
						return (
							<g key={i} className="gbf-rack">
								<rect x={g.server.x + 16} y={y} width={g.server.w - 32} height={12} rx={3} />
								<circle cx={g.server.x + 26} cy={y + 6} r={2.4} className="gbf-led" style={{ animationDelay: `${i * 0.4}s` }} />
								<line x1={g.server.x + 36} x2={g.server.x + 36 + 40 + i * 14} y1={y + 6} y2={y + 6} />
							</g>
						);
					})}
			</Node>

			<Pill at={g.puck} label="Puck" on={s === 3} />
			<Pill at={g.tailscale} label="Tailscale" on={s === 4} />

			<g className="gbf-fade" data-show={ov || s === 5 ? "true" : "false"}>
				<text className="gbf-mono" x={g.draftsLabel[0]} y={g.draftsLabel[1]} textAnchor={layout === "wide" ? "start" : "middle"}>
					drafts
				</text>
			</g>
			<Seal x={g.seal[0]} y={g.seal[1]} label="draft" show={s === 5} />
		</svg>
	);
}

export function SetupOverview() {
	return (
		<FigureShell
			hero
			num="01"
			kicker="the whole setup"
			title="How my Grok Bot setup fits together"
			summary="One request, one owner. The bots share rules, talk to each other, work in my tools, send heavy coding to Amp, and reach my home server over Tailscale."
			steps={steps}
			caption="My setup at a glance: a team of single-job bots plus a general teammate, connected to my tools, to Amp for heavy coding, and to a home server over Tailscale."
			description="Diagram of the whole setup. I send a request to a team of bots. The team has shared rules, eight single-job bots (bot designer, Skillbox chief of staff, company bot, engineering lead, writing, coding, QA, shopping) and a general teammate with its own computer. A request goes to the bot that owns it, and bots message each other. The bots connect to my tools: email, calendar, docs, Notion, Slack, GitHub, design and hosting. The coding bot sends heavy work to Amp through Puck. The general teammate reaches a home server over Tailscale. Outgoing messages come back to me as drafts."
			draw={(step, layout) => <Drawing step={step} layout={layout} />}
		/>
	);
}
