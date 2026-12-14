// Keeps --z (map units per screen pixel) up to date on a route map <svg>, so lines and
// labels stay the same size on screen whatever the map's size or zoom.
// The svg must use preserveAspectRatio "xMidYMid meet".
export function updateZoom(svg: SVGSVGElement) {
  const vb = svg.viewBox.baseVal;
  const w = svg.clientWidth || 1;
  const h = svg.clientHeight || 1;
  const z = Math.max(vb.width / w, vb.height / h);
  svg.style.setProperty('--z', String(z));
  fitLabels(svg, z);
}

// Smallest size a street name may shrink to before it is hidden (share of the normal size)
const MIN_LABEL_SCALE = 0.8;
// How far (screen pixels) a name on the route is lifted beside the street
const LIFT = 11;

/*
  A street name written along a street is cut off at the street's ends when the street is
  shorter than the name, which happens on small screens. Shrink such names a little, or hide
  them when they still don't fit. Names on the walking route are lifted beside the street.
  See src/components/map/MapLabels.astro.
*/
function fitLabels(svg: SVGSVGElement, z: number) {
  const measure = svg.querySelector<SVGTextElement>('[data-measure]');
  if (!measure) return;
  svg.querySelectorAll<SVGTextElement>('[data-label]').forEach((text) => {
    const street = svg.getElementById(text.dataset.label!) as SVGPathElement | null;
    if (!street) return;
    measure.textContent = text.textContent!.trim();
    const room = street.getTotalLength() - 6 * z;
    // Normal size in px (MapLabels.astro): names lifted beside the route are a bit smaller
    const size = text.dataset.lift ? 9 : 10;
    const scale = Math.min(1, room / ((measure.getComputedTextLength() * size) / 10));
    text.classList.toggle('ml-hidden', scale < MIN_LABEL_SCALE);
    text.style.fontSize = `calc(${(size * scale).toFixed(2)}px * var(--z))`;
    if (text.dataset.lift) text.setAttribute('dy', String(-LIFT * z * Number(text.dataset.lift)));
  });
  measure.textContent = '';
}

export function trackZoom(svg: SVGSVGElement, beforeUpdate?: () => void) {
  const update = () => {
    beforeUpdate?.();
    updateZoom(svg);
  };
  update();
  new ResizeObserver(update).observe(svg);
  // Street names are measured in the page font; measure again once it has loaded
  document.fonts?.ready.then(update);
}
