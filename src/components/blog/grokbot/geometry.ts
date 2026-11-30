export type Pt = [number, number];
export type Box = { x: number; y: number; w: number; h: number };

/** A polyline with rounded corners, for tidy orthogonal wires. */
export function wire(points: Pt[], radius = 10): string {
	if (points.length < 2) return "";
	let d = `M${points[0][0]},${points[0][1]}`;
	for (let i = 1; i < points.length - 1; i++) {
		const [px, py] = points[i - 1];
		const [cx, cy] = points[i];
		const [nx, ny] = points[i + 1];
		const inLen = Math.hypot(cx - px, cy - py);
		const outLen = Math.hypot(nx - cx, ny - cy);
		const r = Math.min(radius, inLen / 2, outLen / 2);
		const ax = cx - ((cx - px) / inLen) * r;
		const ay = cy - ((cy - py) / inLen) * r;
		const bx = cx + ((nx - cx) / outLen) * r;
		const by = cy + ((ny - cy) / outLen) * r;
		d += ` L${ax},${ay} Q${cx},${cy} ${bx},${by}`;
	}
	const last = points[points.length - 1];
	return `${d} L${last[0]},${last[1]}`;
}

export const mid = (b: Box): Pt => [b.x + b.w / 2, b.y + b.h / 2];
export const left = (b: Box): Pt => [b.x, b.y + b.h / 2];
export const right = (b: Box): Pt => [b.x + b.w, b.y + b.h / 2];
export const top = (b: Box): Pt => [b.x + b.w / 2, b.y];
export const bottom = (b: Box): Pt => [b.x + b.w / 2, b.y + b.h];
