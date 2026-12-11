// Helpers for the route map (src/components/RouteMap.astro): read the route and frame the map.
// The route in src/data/maps/<id>.json is a polyline "M x y L x y L …".

export type XY = [number, number];
export type Box = { x: number; y: number; w: number; h: number };

export const parseRoute = (d: string): XY[] =>
  [...d.matchAll(/(-?[\d.]+)[ ,](-?[\d.]+)/g)].map((m) => [+m[1], +m[2]]);

/** Smallest box around the points, with padding, at least `minSize` wide and high. */
export function boxAround(points: XY[], pad = 40, minSize = 0): Box {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  let [x0, x1, y0, y1] = [Math.min(...xs) - pad, Math.max(...xs) + pad, Math.min(...ys) - pad, Math.max(...ys) + pad];
  const grow = (a: number, b: number) => {
    const extra = Math.max(0, minSize - (b - a)) / 2;
    return [a - extra, b + extra];
  };
  [x0, x1] = grow(x0, x1);
  [y0, y1] = grow(y0, y1);
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

export const viewBox = (b: Box) => `${b.x.toFixed(1)} ${b.y.toFixed(1)} ${b.w.toFixed(1)} ${b.h.toFixed(1)}`;
