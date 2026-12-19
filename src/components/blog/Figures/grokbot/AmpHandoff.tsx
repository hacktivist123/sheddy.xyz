import { FigureShell, Markers, Node, Seal, Wire, type Layout, type Step } from "./FigureShell";
import { type Box, type Pt, wire } from "./geometry";

const steps: Step[] = [
	{ label: "Small edit", text: "A small edit stays with the bot. It is quicker to do it than to explain it.", ms: 3000 },
	{ label: "Hand off", text: "Bigger work goes to Amp through Puck. The handoff names one model, an effort level, and a one-line reason.", ms: 4200 },
	{ label: "Amp checks", text: "Amp does the work and checks it end to end: it builds, runs the tests, and looks at the result in a browser.", ms: 3800 },
	{ label: "Review", text: "The result comes back through Puck. The bot reviews it and, if anything is open, sends notes for another round.", ms: 3600 },
	{ label: "Done", text: "The loop stops only when nothing is open.", ms: 3000 },
];

type Geo = {
	vb: [number, number];
	bot: Box;
	puck: Box;
	amp: Box;
	ticket: Box;
	fwd: [Pt[], Pt[]];
	back: [Pt[], Pt[]];
	seal: Pt;
};

const wide: Geo = {
	vb: [736, 300],
	bot: { x: 16, y: 118, w: 176, h: 128 },
	puck: { x: 290, y: 150, w: 140, h: 64 },
	amp: { x: 530, y: 82, w: 190, h: 200 },
	ticket: { x: 206, y: 14, w: 308, h: 108 },
	fwd: [
		[[192, 170], [290, 170]],
		[[430, 170], [530, 170]],
	],
	back: [
		[[530, 196], [430, 196]],
		[[290, 196], [192, 196]],
	],
	seal: [158, 262],
};

const tall: Geo = {
	vb: [360, 648],
	bot: { x: 12, y: 12, w: 336, h: 104 },
	puck: { x: 110, y: 186, w: 140, h: 56 },
	amp: { x: 12, y: 312, w: 336, h: 188 },
	ticket: { x: 12, y: 524, w: 336, h: 112 },
	fwd: [
		[[166, 116], [166, 186]],
		[[166, 242], [166, 312]],
	],
	back: [
		[[194, 312], [194, 242]],
		[[194, 186], [194, 116]],
	],
	seal: [310, 92],
};

const checks = ["build it", "run the tests", "check it in a browser"];

function Drawing({ step, layout }: { step: number; layout: Layout }) {
	const g = layout === "wide" ? wide : tall;
	const m = `gbf-amp-${layout}`;
	const s = step;
	const ov = s < 0;
	const botOn = s === 0 || s === 3 || s === 4;
	const ampOn = s === 2;
	const puckOn = s === 1 || s === 3;
	const st = (on: boolean) => (ov ? "idle" : on ? "on" : "dim");
	const fwdFlow = s === 1;
	const backFlow = s === 3;
	const t = g.ticket;
	const showTicket = ov || s === 1 || s === 2;
	const checked = ov ? 3 : s === 2 ? 3 : s > 2 ? 3 : 0;

	return (
		<svg viewBox={`0 0 ${g.vb[0]} ${g.vb[1]}`}>
			<Markers id={m} />

			{g.fwd.map((p, i) => (
				<Wire key={`f${i}`} d={wire(p)} markerId={m} flow={fwdFlow} dim={!ov && !fwdFlow} />
			))}
			{g.back.map((p, i) => (
				<Wire key={`b${i}`} d={wire(p)} markerId={m} flow={backFlow} dim={!ov && !backFlow} dashed />
			))}

			{layout === "wide" && (
				<g className="gbf-fade" data-show={ov || fwdFlow || backFlow ? "true" : "false"}>
					<text className="gbf-mono" x={444} y={160}>hand off</text>
					<text className="gbf-mono" x={222} y={216}>result</text>
				</g>
			)}

			{/* the coding bot */}
			<Node {...g.bot} head align="start" title="Coding bot" sub="keeps small edits" state={st(botOn)}>
				<g className="gbf-fade" data-show={ov || s === 0 ? "true" : "false"}>
					{(() => {
						const cx = g.bot.x + g.bot.w - 40;
						const cy = g.bot.y + g.bot.h - 36;
						return (
							<g>
								<path className={`gbf-wire-base`} d={`M${cx - 14},${cy} a14,14 0 1,1 14,14`} markerEnd={`url(#${m}${s === 0 ? "-on" : ""})`} style={{ stroke: s === 0 ? "var(--gbf-accent)" : undefined }} />
								<text className="gbf-mono-sm" x={g.bot.x + 16} y={cy + 5}>
									edit · commit
								</text>
							</g>
						);
					})()}
				</g>
				<g className="gbf-fade" data-show={s === 3 ? "true" : "false"}>
					<text className="gbf-mono-sm" x={g.bot.x + 16} y={g.bot.y + g.bot.h - 30} style={{ fill: "var(--gbf-signal)" }}>
						✎ 2 notes for Amp
					</text>
				</g>
				<g className="gbf-fade" data-show={s === 4 ? "true" : "false"}>
					<text className="gbf-mono-sm" x={g.bot.x + 16} y={g.bot.y + g.bot.h - 30}>
						0 notes open
					</text>
				</g>
			</Node>

			<Node {...g.puck} tone="hub" title="Puck" sub="bot ⇄ Amp" state={st(puckOn)} />

			{/* Amp */}
			<Node {...g.amp} head align="start" title="Amp" sub="my coding harness" state={st(ampOn)}>
				{checks.map((c, i) => {
					const y = g.amp.y + 76 + i * 30;
					const x = g.amp.x + 16;
					const done = i < checked;
					return (
						<g key={c}>
							<rect x={x} y={y - 12} width={16} height={16} rx={4} className="gbf-check-box" />
							<path
								className="gbf-ink gbf-ink--accent"
								data-show={done ? "true" : "false"}
								pathLength={1}
								d={`M${x + 3.5},${y - 4} l3.5,3.6 l6,-7.2`}
								style={{ transitionDelay: `${s === 2 ? 300 + i * 650 : 0}ms` }}
							/>
							<text x={x + 26} y={y + 1} style={{ fontSize: 13.5 }}>
								{c}
							</text>
						</g>
					);
				})}
				<text className="gbf-mono-sm" x={g.amp.x + 16} y={g.amp.y + g.amp.h - 30} style={{ fontSize: 10.5 }}>
					uses my ChatGPT and
				</text>
				<text className="gbf-mono-sm" x={g.amp.x + 16} y={g.amp.y + g.amp.h - 15} style={{ fontSize: 10.5 }}>
					Claude plans
				</text>
			</Node>

			{/* the handoff ticket */}
			<g className="gbf-pop" data-show={showTicket ? "true" : "false"}>
				<rect x={t.x} y={t.y} width={t.w} height={t.h} rx={10} className="gbf-ticket" />
				<line x1={t.x + 12} x2={t.x + t.w - 12} y1={t.y + 30} y2={t.y + 30} className="gbf-ticket-rule" />
				<text className="gbf-mono" x={t.x + 14} y={t.y + 20} style={{ fill: "var(--gbf-signal)" }}>
					Handoff
				</text>
				<text className="gbf-mono" x={t.x + t.w - 14} y={t.y + 20} textAnchor="end">
					via puck
				</text>
				{[
					["model", "one model, by name"],
					["effort", "high"],
					["why", "touches sign-in, needs care"],
				].map(([k, v], i) => (
					<g key={k}>
						<text className="gbf-mono-sm" x={t.x + 14} y={t.y + 52 + i * 19}>
							{k}
						</text>
						<text x={t.x + 80} y={t.y + 52 + i * 19} style={{ fontSize: 13.5, fontWeight: 600 }}>
							{v}
						</text>
					</g>
				))}
			</g>

			<Seal x={g.seal[0]} y={g.seal[1]} label="done" show={s === 4} />
		</svg>
	);
}

export function AmpHandoff() {
	return (
		<FigureShell
			num="02"
			kicker="bot → puck → amp"
			title="Small edits stay, big work goes to Amp"
			summary="The bot keeps small edits. Bigger work goes to Amp through Puck, with a clear handoff, and comes back for review until nothing is open."
			steps={steps}
			caption="Puck connects a bot to Amp. Every handoff names a model, an effort level and a reason, and the bot reviews the result before it calls the work done."
			description="Diagram: a coding bot keeps small edits. For bigger work it sends a handoff through Puck to Amp. The handoff lists a model, an effort level and a reason. Amp builds, runs tests and checks the result in a browser. The result returns through Puck, the bot reviews it, and the loop repeats until nothing is open."
			draw={(step, layout) => <Drawing step={step} layout={layout} />}
		/>
	);
}
