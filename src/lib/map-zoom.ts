// Keeps --z (map units per screen pixel) up to date on a route map <svg>, so lines and
// labels stay the same size on screen whatever the map's size or zoom.
// The svg must use preserveAspectRatio "xMidYMid meet".
export function updateZoom(svg: SVGSVGElement) {
  const vb = svg.viewBox.baseVal;
  const w = svg.clientWidth || 1;
  const h = svg.clientHeight || 1;
  svg.style.setProperty('--z', String(Math.max(vb.width / w, vb.height / h)));
}

export function trackZoom(svg: SVGSVGElement) {
  updateZoom(svg);
  new ResizeObserver(() => updateZoom(svg)).observe(svg);
}
