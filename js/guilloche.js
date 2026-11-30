// Gilosz: rozeta z nakładających się fal, jak na banknotach i stemplach mennicy.
// Rysowana w przeglądarce, żeby nie wozić w HTML kilkudziesięciu kilobajtów ścieżek.

/**
 * Ścieżka SVG rozety wyśrodkowanej w (cx, cy).
 * @param {{cx?:number, cy?:number, r:number, amp:number, petals:number, lines?:number, steps?:number, twist?:number}} o
 * @returns {string}
 */
export function rosette({ cx = 0, cy = 0, r, amp, petals, lines = 24, steps = 240, twist = 2 }) {
  const parts = [];
  for (let i = 0; i < lines; i++) {
    const phase = (i / lines) * Math.PI * 2;
    let d = '';
    for (let s = 0; s <= steps; s++) {
      const t = (s / steps) * Math.PI * 2;
      const radius = r + amp * Math.sin(petals * t + phase) + amp * 0.45 * Math.sin(twist * petals * t - phase);
      const x = cx + radius * Math.cos(t);
      const y = cy + radius * Math.sin(t);
      d += `${s === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    parts.push(`${d}Z`);
  }
  return parts.join('');
}

/** Wypełnia każde <svg data-guilloche> ścieżką według jego atrybutów data-*. */
export function drawGuilloche(root = document) {
  for (const svg of root.querySelectorAll('svg[data-guilloche]')) {
    const ds = svg.dataset;
    const [, , w, h] = svg.getAttribute('viewBox').split(/\s+/).map(Number);
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute(
      'd',
      rosette({
        cx: w / 2,
        cy: h / 2,
        r: Number(ds.r),
        amp: Number(ds.amp),
        petals: Number(ds.petals),
        lines: Number(ds.lines || 24),
        steps: Number(ds.steps || 240),
      })
    );
    svg.append(path);
  }
}
