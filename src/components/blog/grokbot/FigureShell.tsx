import * as React from "react";
import "./grokbot-figures.css";
import { useStepper } from "./useStepper";

export type Step = {
	/** Two or three words for the step rail. */
	label: string;
	/** One plain sentence shown under the drawing. */
	text: string;
	ms?: number;
};

export type Layout = "wide" | "tall";

type Props = {
	num: string;
	kicker: string;
	title: string;
	summary: string;
	steps: Step[];
	caption: string;
	/** Read by screen readers instead of the drawing. */
	description: string;
	draw: (step: number, layout: Layout) => React.ReactNode;
	hero?: boolean;
};

export function FigureShell({
	num,
	kicker,
	title,
	summary,
	steps,
	caption,
	description,
	draw,
	hero,
}: Props) {
	const durations = React.useMemo(() => steps.map((s) => s.ms ?? 3200), [steps]);
	const { rootRef, step, playing, wantsPlay, goTo, toggle } = useStepper(durations);
	const id = React.useId();
	const current = step >= 0 ? steps[step] : null;

	return (
		<figure
			ref={rootRef as React.RefObject<HTMLElement>}
			className={`gbf not-prose${hero ? " gbf--hero" : ""}`}
			data-step={step}
			data-playing={playing ? "true" : "false"}
			aria-labelledby={`${id}-cap`}
		>
			<div className="gbf-card">
				<header className="gbf-head">
					<span className="gbf-num">Fig. {num}</span>
					<span className="gbf-title">{title}</span>
					<span className="gbf-kicker">{kicker}</span>
				</header>

				<div className="gbf-stage" role="img" aria-label={description}>
					<div className="gbf-draw gbf-draw--wide" aria-hidden="true">
						{draw(step, "wide")}
					</div>
					<div className="gbf-draw gbf-draw--tall" aria-hidden="true">
						{draw(step, "tall")}
					</div>
				</div>

				<div className="gbf-readout">
					<p className="gbf-count" aria-hidden="true">
						{current ? `${String(step + 1).padStart(2, "0")} / ${String(steps.length).padStart(2, "0")}` : "Overview"}
					</p>
					<p className="gbf-text" key={step}>
						{current ? current.text : summary}
					</p>
				</div>

				<div className="gbf-controls">
					<ol className="gbf-rail">
						{steps.map((s, i) => (
							<li key={s.label}>
								<button
									type="button"
									className="gbf-seg"
									data-state={i < step ? "done" : i === step ? "now" : "next"}
									aria-current={i === step ? "step" : undefined}
									onClick={() => goTo(i)}
									style={{ "--seg-ms": `${durations[i]}ms` } as React.CSSProperties}
								>
									<span className="gbf-seg-bar" aria-hidden="true">
										<span />
									</span>
									<span className="gbf-seg-label">
										<span className="gbf-seg-n">{i + 1}</span> {s.label}
									</span>
								</button>
							</li>
						))}
					</ol>
					<button
						type="button"
						className="gbf-play"
						onClick={toggle}
						aria-label={wantsPlay ? "Pause the animation" : "Play the animation"}
					>
						{wantsPlay ? (
							<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="4" y="3" width="2.6" height="10" rx="1" /><rect x="9.4" y="3" width="2.6" height="10" rx="1" /></svg>
						) : (
							<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3.2v9.6a.6.6 0 0 0 .9.5l7.6-4.8a.6.6 0 0 0 0-1L5.9 2.7a.6.6 0 0 0-.9.5Z" /></svg>
						)}
					</button>
				</div>

				<ol className="gbf-sr">
					{steps.map((s) => (
						<li key={s.label}>{s.text}</li>
					))}
				</ol>
			</div>
			<figcaption id={`${id}-cap`} className="gbf-cap">
				<span className="gbf-cap-num">Fig. {num}</span> {caption}
			</figcaption>
		</figure>
	);
}

/* ---------- drawing primitives ---------- */

export type NodeState = "idle" | "on" | "dim";

export function stateOf(step: number, on: boolean): NodeState {
	if (step < 0) return "idle";
	return on ? "on" : "dim";
}

type NodeProps = {
	x: number;
	y: number;
	w: number;
	h: number;
	title: string;
	sub?: string;
	state?: NodeState;
	tone?: "plain" | "hub" | "soft";
	align?: "center" | "start";
	/** Put the title near the top instead of the middle, for tall boxes. */
	head?: boolean;
	children?: React.ReactNode;
};

export function Node({ x, y, w, h, title, sub, state = "idle", tone = "plain", align = "center", head, children }: NodeProps) {
	const tx = align === "center" ? x + w / 2 : x + 16;
	const anchor = align === "center" ? "middle" : "start";
	const ty = head ? y + 28 : sub ? y + h / 2 - 3 : y + h / 2 + 5;
	return (
		<g className={`gbf-node gbf-node--${tone}`} data-state={state}>
			<rect className="gbf-node-box" x={x} y={y} width={w} height={h} rx={10} />
			<rect className="gbf-node-ring" x={x - 4} y={y - 4} width={w + 8} height={h + 8} rx={13} />
			<text className="gbf-node-title" x={tx} y={ty} textAnchor={anchor}>
				{title}
			</text>
			{sub && (
				<text className="gbf-node-sub" x={tx} y={ty + 17} textAnchor={anchor}>
					{sub}
				</text>
			)}
			{children}
		</g>
	);
}

type WireProps = {
	d: string;
	flow?: boolean;
	reverse?: boolean;
	dashed?: boolean;
	dim?: boolean;
	arrow?: boolean;
	markerId: string;
};

export function Wire({ d, flow, reverse, dashed, dim, arrow = true, markerId }: WireProps) {
	return (
		<g className="gbf-wire" data-flow={flow ? "true" : "false"} data-dim={dim ? "true" : "false"}>
			<path
				className={`gbf-wire-base${dashed ? " is-dashed" : ""}`}
				d={d}
				markerEnd={arrow ? `url(#${markerId}${flow ? "-on" : ""})` : undefined}
			/>
			{flow && (
				<path
					className={`gbf-wire-comet${reverse ? " is-reverse" : ""}`}
					d={d}
					pathLength={1}
				/>
			)}
		</g>
	);
}

export function Markers({ id }: { id: string }) {
	return (
		<defs>
			<marker id={id} viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
				<path className="gbf-arrow" d="M1.5 1.5 8.5 5l-7 3.5" />
			</marker>
			<marker id={`${id}-on`} viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
				<path className="gbf-arrow is-on" d="M1.5 1.5 8.5 5l-7 3.5" />
			</marker>
		</defs>
	);
}

/** A round seal, stamped when a loop closes. */
export function Seal({ x, y, label, show }: { x: number; y: number; label: string; show: boolean }) {
	return (
		<g className="gbf-seal" data-show={show ? "true" : "false"} transform={`translate(${x} ${y})`}>
			<g className="gbf-seal-inner">
				<circle r="27" />
				<circle r="22" className="gbf-seal-in" />
				<text y="4.5" textAnchor="middle">{label}</text>
			</g>
		</g>
	);
}
