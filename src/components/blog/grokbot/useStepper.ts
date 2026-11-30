import * as React from "react";

/**
 * Drives a figure's steps. Step -1 is the overview: the whole diagram,
 * nothing dimmed. That is also what the server renders, so the figure
 * reads fine before JavaScript loads and when motion is reduced.
 */
export function useStepper(durations: number[]) {
	const rootRef = React.useRef<HTMLElement | null>(null);
	const [step, setStep] = React.useState(-1);
	const [playing, setPlaying] = React.useState(true);
	const [inView, setInView] = React.useState(false);
	const [reduced, setReduced] = React.useState(false);
	const count = durations.length;

	React.useEffect(() => {
		const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
		const apply = () => {
			setReduced(mq.matches);
			if (mq.matches) setPlaying(false);
		};
		apply();
		mq.addEventListener("change", apply);
		return () => mq.removeEventListener("change", apply);
	}, []);

	React.useEffect(() => {
		const el = rootRef.current;
		if (!el || !("IntersectionObserver" in window)) return;
		const io = new IntersectionObserver(
			([entry]) => setInView(entry.isIntersecting),
			{ threshold: 0.4 },
		);
		io.observe(el);
		return () => io.disconnect();
	}, []);

	React.useEffect(() => {
		const onVis = () => {
			if (document.hidden) setInView(false);
		};
		document.addEventListener("visibilitychange", onVis);
		return () => document.removeEventListener("visibilitychange", onVis);
	}, []);

	React.useEffect(() => {
		if (!playing || !inView) return;
		const wait = step === -1 ? 700 : durations[step];
		const t = window.setTimeout(() => {
			setStep((s) => (s + 1) % count);
		}, wait);
		return () => window.clearTimeout(t);
	}, [playing, inView, step, count, durations]);

	const goTo = React.useCallback((i: number) => {
		setStep(i);
		setPlaying(false);
	}, []);

	return {
		rootRef,
		step,
		playing: playing && inView,
		wantsPlay: playing,
		reduced,
		goTo,
		toggle: () => setPlaying((p) => !p),
	};
}
