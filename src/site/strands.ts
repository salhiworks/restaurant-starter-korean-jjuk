// Reads a cut-out photograph of something pulled apart and finds the cheese in it.
//
// The picture has a half at each end and strands between them. The see-through holes that the
// strands enclose tell the strands apart: every long hole is a border between two strands. The
// result is a stack of strips (one per strand) that together cover the whole picture, so that
// drawing them unmoved gives back the photograph exactly.

export type Axis = 'x' | 'y';

export interface Strip {
  /** Edges of the strip in the picture, across the pull (0..1), one value per column. */
  top: Float32Array; bottom: Float32Array;
  /** Middle of the cheese in the strip, per column. */
  centre: Float32Array;
  /** 0 where the strip is grown together with its neighbour, 1 where it hangs free. */
  freeTop: Float32Array; freeBottom: Float32Array;
  /** Mean thickness of the strand in its free part (0..1 across). */
  thickness: number;
  /** How far the strand hangs down in the picture already (0..1 across). */
  sag: number;
  /** Where its free part begins and ends (0..1 along). */
  from: number; to: number;
}

export interface Strands { axis: Axis; a: number; b: number; columns: Float32Array; strips: Strip[] }

const COLUMNS = 150;
const smooth = (t: number) => { const c = Math.max(0, Math.min(1, t)); return c * c * (3 - 2 * c); };

/** null when the picture has no strands to pull (then the site simply shows the picture). */
export function findStrands(image: CanvasImageSource, width: number, height: number, axis: Axis): Strands | null {
  const along = 1000;
  const across = Math.max(60, Math.round((axis === 'x' ? height / width : width / height) * along));
  const canvas = document.createElement('canvas');
  canvas.width = axis === 'x' ? along : across; canvas.height = axis === 'x' ? across : along;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return null;
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  let pixels: Uint8ClampedArray;
  try { pixels = context.getImageData(0, 0, canvas.width, canvas.height).data; } catch { return null; } // a picture from elsewhere
  const n = along * across;
  const open = new Uint8Array(n); // 1 = see-through; index = u * across + v
  for (let u = 0; u < along; u += 1) for (let v = 0; v < across; v += 1) {
    const i = axis === 'x' ? v * along + u : u * across + v;
    open[u * across + v] = pixels[i * 4 + 3] < 46 ? 1 : 0;
  }

  // Everything see-through that reaches the border is outside; what is left are holes.
  const seen = new Uint8Array(n); const stack = new Int32Array(n); let depth = 0;
  const spread = (start: number, visit: (p: number) => void) => {
    if (!open[start] || seen[start]) return;
    seen[start] = 1; stack[depth] = start; depth += 1;
    while (depth) {
      depth -= 1; const p = stack[depth]; visit(p);
      const v = p % across; let q = p - 1;
      if (v > 0 && open[q] && !seen[q]) { seen[q] = 1; stack[depth] = q; depth += 1; }
      q = p + 1; if (v < across - 1 && open[q] && !seen[q]) { seen[q] = 1; stack[depth] = q; depth += 1; }
      q = p - across; if (q >= 0 && open[q] && !seen[q]) { seen[q] = 1; stack[depth] = q; depth += 1; }
      q = p + across; if (q < n && open[q] && !seen[q]) { seen[q] = 1; stack[depth] = q; depth += 1; }
    }
  };
  for (let u = 0; u < along; u += 1) { spread(u * across, () => {}); spread(u * across + across - 1, () => {}); }
  for (let v = 0; v < across; v += 1) { spread(v, () => {}); spread((along - 1) * across + v, () => {}); }

  interface Hole { from: number; to: number; min: Int16Array; max: Int16Array; middle: number }
  let holes: Hole[] = [];
  for (let start = 0; start < n; start += 1) {
    if (!open[start] || seen[start]) continue;
    const min = new Int16Array(along).fill(32000); const max = new Int16Array(along).fill(-1);
    let from = along; let to = 0;
    spread(start, (p) => { const u = (p / across) | 0; const v = p % across; if (v < min[u]) min[u] = v; if (v > max[u]) max[u] = v; if (u < from) from = u; if (u > to) to = u; });
    if (to - from < along * 0.08) continue;
    const m = (from + to) >> 1;
    holes.push({ from, to, min, max, middle: max[m] >= 0 ? (min[m] + max[m]) / 2 : 0 });
  }
  if (!holes.length) return null;
  const longest = Math.max(...holes.map((h) => h.to - h.from));
  holes = holes.filter((h) => h.to - h.from > longest * 0.45).sort((p, q) => p.middle - q.middle).slice(0, 9);
  const a = Math.max(0.02, Math.min(...holes.map((h) => h.from)) / along - 0.012);
  const b = Math.min(0.98, Math.max(...holes.map((h) => h.to)) / along + 0.012);
  if (b - a < 0.12) return null;

  const columns = new Float32Array(COLUMNS + 2);
  columns[0] = 0; columns[COLUMNS + 1] = 1;
  for (let c = 0; c < COLUMNS; c += 1) columns[c + 1] = a + ((b - a) * c) / (COLUMNS - 1);
  const at = (c: number) => Math.max(0, Math.min(along - 1, Math.round(columns[c] * along)));

  // The border between two strands runs down the middle of the hole between them, and straight on past its ends.
  const ease = (values: Float32Array, reach: number) => {
    const copy = Float32Array.from(values);
    for (let c = 1; c <= COLUMNS; c += 1) { let sum = 0; let count = 0; for (let k = -reach; k <= reach; k += 1) { const q = Math.max(1, Math.min(COLUMNS, c + k)); sum += copy[q]; count += 1; } values[c] = sum / count; }
    values[0] = values[1]; values[COLUMNS + 1] = values[COLUMNS];
  };
  const borders = holes.map((h) => {
    const line = new Float32Array(COLUMNS + 2);
    for (let c = 0; c < COLUMNS + 2; c += 1) { const u = Math.max(h.from + 1, Math.min(h.to - 1, at(c))); line[c] = (h.min[u] + h.max[u] + 1) / 2 / across; }
    return line;
  });
  for (let c = 0; c < COLUMNS + 2; c += 1) for (let i = 1; i < borders.length; i += 1) if (borders[i][c] < borders[i - 1][c] + 0.004) borders[i][c] = borders[i - 1][c] + 0.004;

  const strips: Strip[] = [];
  for (let i = 0; i <= holes.length; i += 1) {
    const above = holes[i - 1]; const below = holes[i];
    const strip: Strip = {
      top: above ? borders[i - 1] : new Float32Array(COLUMNS + 2), bottom: below ? borders[i] : new Float32Array(COLUMNS + 2).fill(1),
      centre: new Float32Array(COLUMNS + 2), freeTop: new Float32Array(COLUMNS + 2), freeBottom: new Float32Array(COLUMNS + 2),
      thickness: 0, sag: 0, from: 0, to: 1,
    };
    const from = Math.max(above?.from ?? 0, below?.from ?? 0) / along; const to = Math.min(above?.to ?? along, below?.to ?? along) / along;
    strip.from = from; strip.to = to;
    const blend = (b - a) * 0.16;
    let sum = 0; let count = 0;
    for (let c = 0; c < COLUMNS + 2; c += 1) {
      const u = at(c);
      const free = (h: Hole | undefined) => (h ? smooth((columns[c] - h.from / along) / blend) * smooth((h.to / along - columns[c]) / blend) : smooth((columns[c] - a) / blend) * smooth((b - columns[c]) / blend));
      strip.freeTop[c] = free(above); strip.freeBottom[c] = free(below);
      let upper = above && above.max[u] >= 0 ? above.max[u] + 1 : above ? Math.round(borders[i - 1][c] * across) : -1;
      let lower = below && below.max[u] >= 0 ? below.min[u] : below ? Math.round(borders[i][c] * across) : -1;
      if (upper < 0) { upper = 0; while (upper < across - 1 && open[u * across + upper]) upper += 1; }
      if (lower < 0) { lower = across; while (lower > 1 && open[u * across + lower - 1]) lower -= 1; }
      strip.centre[c] = (upper + lower) / 2 / across;
      if (columns[c] > from && columns[c] < to) { sum += Math.max(0, lower - upper) / across; count += 1; }
    }
    ease(strip.centre, 3);
    strip.thickness = count ? sum / count : 0;
    const q = (t: number) => strip.centre[Math.round(1 + t * (COLUMNS - 1))];
    strip.sag = q(0.5) - (q(0.12) + q(0.88)) / 2;
    strips.push(strip);
  }
  return { axis, a, b, columns, strips };
}
