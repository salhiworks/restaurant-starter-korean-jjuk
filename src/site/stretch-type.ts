// The stretching letters. A letter is a few lines in a box; the box can be any width and height and
// the line keeps its weight, so a word gets longer without getting fatter, the way cheese does.
type Point = [x: number, y: number, round?: 1];
type Glyph = { lines: Point[][]; narrow?: true };

const G: Record<string, Glyph> = {
  A: { lines: [[[0, 1], [0, 0, 1], [1, 0, 1], [1, 1]], [[0, 0.6], [1, 0.6]]] },
  B: { lines: [[[0, 0.5], [0, 0], [0.94, 0, 1], [0.94, 0.5, 1], [0, 0.5]], [[0, 0.5], [1, 0.5, 1], [1, 1, 1], [0, 1], [0, 0.4]]] },
  C: { lines: [[[1, 0.3], [1, 0, 1], [0, 0, 1], [0, 1, 1], [1, 1, 1], [1, 0.7]]] },
  D: { lines: [[[0, 0.5], [0, 0], [1, 0, 1], [1, 1, 1], [0, 1], [0, 0.4]]] },
  E: { lines: [[[1, 0], [0, 0], [0, 1], [1, 1]], [[0, 0.5], [0.86, 0.5]]] },
  F: { lines: [[[1, 0], [0, 0], [0, 1]], [[0, 0.5], [0.86, 0.5]]] },
  G: { lines: [[[1, 0.28], [1, 0, 1], [0, 0, 1], [0, 1, 1], [1, 1, 1], [1, 0.55], [0.55, 0.55]]] },
  H: { lines: [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, 0.5], [1, 0.5]]] },
  I: { lines: [[[0.5, 0], [0.5, 1]]], narrow: true },
  J: { lines: [[[1, 0], [1, 1, 1], [0, 1, 1], [0, 0.66]]] },
  K: { lines: [[[0, 0], [0, 1]], [[1.14, -0.12], [0, 0.6]], [[0.34, 0.38], [1.12, 1.12]]] },
  L: { lines: [[[0, 0], [0, 1], [1, 1]]] },
  M: { lines: [[[0, 1], [0, 0, 1], [1, 0, 1], [1, 1]], [[0.5, 0], [0.5, 0.8]]] },
  N: { lines: [[[0, 1], [0, 0], [1, 1], [1, 0]]] },
  O: { lines: [[[0.5, 0], [1, 0, 1], [1, 1, 1], [0, 1, 1], [0, 0, 1], [0.52, 0]]] },
  P: { lines: [[[0, 1], [0, 0], [1, 0, 1], [1, 0.6, 1], [0, 0.6]]] },
  Q: { lines: [[[0.5, 0], [1, 0, 1], [1, 1, 1], [0, 1, 1], [0, 0, 1], [0.52, 0]], [[0.6, 0.66], [1.1, 1.1]]] },
  R: { lines: [[[0, 1], [0, 0], [1, 0, 1], [1, 0.55, 1], [0, 0.55]], [[0.5, 0.55], [1.02, 1.1]]] },
  S: { lines: [[[1, 0.26], [1, 0, 1], [0, 0, 1], [0, 0.5, 1], [1, 0.5, 1], [1, 1, 1], [0, 1, 1], [0, 0.74]]] },
  T: { lines: [[[0, 0], [1, 0]], [[0.5, 0], [0.5, 1]]] },
  U: { lines: [[[0, 0], [0, 1, 1], [1, 1, 1], [1, 0]]] },
  V: { lines: [[[-0.03, -0.1], [0.5, 0.98], [1.03, -0.1]]] },
  W: { lines: [[[0, 0], [0, 1, 1], [1, 1, 1], [1, 0]], [[0.5, 0.2], [0.5, 1]]] },
  X: { lines: [[[-0.08, -0.1], [1.08, 1.1]], [[1.08, -0.1], [-0.08, 1.1]]] },
  Y: { lines: [[[0, 0], [0, 0.55, 1], [1, 0.55, 1], [1, 0]], [[0.5, 0.55], [0.5, 1]]] },
  Z: { lines: [[[0, 0], [1, 0], [0, 1], [1, 1]]] },
};

/** Can this word be set in the stretching letters? (Otherwise the page uses its display face.) */
export const canStretch = (word: string) => word.length > 0 && word.length <= 9 && [...word.toUpperCase()].every((l) => G[l]);

/** The word as one SVG path of lines, filling width x height with a line of the given weight. */
export function stretchWord(word: string, width: number, height: number, weight: number): string {
  const letters = [...word.toUpperCase()].map((l) => G[l]);
  const between = Math.max(4, weight * 0.3);
  const narrow = letters.filter((l) => l.narrow).length;
  const cell = (width - between * (letters.length - 1) - narrow * weight) / Math.max(1, letters.length - narrow);
  const f = (n: number) => n.toFixed(1);
  let x = 0; let path = '';
  for (const letter of letters) {
    const box = letter.narrow ? weight : cell;
    const at = (p: Point): [number, number] => [x + weight / 2 + p[0] * Math.max(0, box - weight), weight / 2 + p[1] * (height - weight)];
    for (const line of letter.lines) {
      line.forEach((point, i) => {
        const [px, py] = at(point);
        // Ends of straight lines run to the edge of the box, half a line's weight beyond the middle line.
        const next = line[i === 0 ? 1 : i - 1]; const end = i === 0 || i === line.length - 1;
        if (end) {
          const [nx, ny] = at(next); const d = Math.hypot(px - nx, py - ny) || 1;
          const upright = Math.abs(px - nx) < 0.5; const flat = Math.abs(py - ny) < 0.5;
          const reach = (upright && (point[1] === 0 || point[1] === 1)) || (flat && (point[0] === 0 || point[0] === 1)) ? weight / 2 : 0;
          path += `${i === 0 ? 'M' : 'L'}${f(px + ((px - nx) / d) * reach)} ${f(py + ((py - ny) / d) * reach)}`;
          return;
        }
        if (!point[2]) { path += `L${f(px)} ${f(py)}`; return; }
        const [ax, ay] = at(line[i - 1]); const [bx, by] = at(line[i + 1]);
        const la = Math.hypot(ax - px, ay - py) || 1; const lb = Math.hypot(bx - px, by - py) || 1;
        const r = Math.min(weight * 1.15, la * 0.5, lb * 0.5);
        path += `L${f(px + ((ax - px) / la) * r)} ${f(py + ((ay - py) / la) * r)}Q${f(px)} ${f(py)} ${f(px + ((bx - px) / lb) * r)} ${f(py + ((by - py) / lb) * r)}`;
      });
    }
    x += box + between;
  }
  return path;
}
