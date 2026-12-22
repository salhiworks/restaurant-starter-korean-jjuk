// Draws the photographed pull and lets it be pulled.
//
// The two halves of the picture move apart without changing. Between them the photographed cheese
// is stretched: most in the middle of a strand and not at all where it leaves the bread, thinner
// as it gets longer, hanging lower when it is slack, and snapping (thin threads first) when it is
// pulled too far. WebGL draws it; if that is missing the photograph itself stays on the page.
import { findStrands, type Axis, type Strands, type Strip } from './strands';

export interface PullFrame { from: number; to: number; middle: number; extent: number; stretch: number }
export interface PullOptions {
  axis: Axis;
  /** Size of the hard flash shadow in CSS pixels. */
  shadow?: number;
  /** No movement: every change is shown at once. */
  still?: boolean;
  /** Told about every drawn frame: where the gap is, in CSS pixels of the stage. */
  onFrame?(frame: PullFrame): void;
}

const VERTEX = `#version 300 es
in vec2 place; in vec2 spot; uniform vec2 size; uniform vec2 shift; out vec2 uv;
void main() { uv = spot; vec2 p = (place + shift) / size * 2.0 - 1.0; gl_Position = vec4(p.x, -p.y, 0.0, 1.0); }`;
const FRAGMENT = `#version 300 es
precision mediump float; in vec2 uv; uniform sampler2D photo; uniform vec4 flat_; out vec4 colour;
void main() { vec4 c = texture(photo, uv); colour = flat_.a > 0.0 ? vec4(flat_.rgb, 1.0) * flat_.a * c.a : c; }`;

const bump = (t: number) => (t <= 0 || t >= 1 ? 0 : 1 - Math.cos(2 * Math.PI * t));
const share = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t - Math.sin(2 * Math.PI * t) / (2 * Math.PI));
// Slack is shared more evenly than a stretch: the whole strand sinks together.
const EVEN = 0.4;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

interface Motion { snapped: boolean; recoil: number; recoilSpeed: number; sway: number; swaySpeed: number; limit: number }

export class PullStage {
  private gl: WebGL2RenderingContext | null = null;
  private strands: Strands | null = null;
  private motion: Motion[] = [];
  private data = new Float32Array(0);
  private counts: { first: number; count: number }[] = [];
  private frame = 0;
  private last = 0;
  private uniforms: Record<string, WebGLUniformLocation | null> = {};
  /** Stretch now, its speed, and where it is heading: 0 is the photograph, 1 is twice its gap. */
  private now = 0; private speed = 0; private goal = 0;
  private stopped = false;
  private letGo = false;
  private lost = () => { this.stopped = true; this.canvas.parentElement?.removeAttribute('data-live'); };

  constructor(private canvas: HTMLCanvasElement, private image: HTMLImageElement, private options: PullOptions) {}

  /** False when the picture or the browser cannot do it; then nothing has changed on the page. */
  async start(): Promise<boolean> {
    const { image, canvas } = this;
    // Unpacking a large picture takes a while: away from the page's own thread where the browser can.
    let photo: ImageBitmap | HTMLImageElement = image;
    try { photo = await createImageBitmap(image, { premultiplyAlpha: 'premultiply' }); } catch { /* the picture itself will do */ }
    const done = this.stopped ? false : this.prepare(canvas, image, photo);
    if ('close' in photo) photo.close();
    return done;
  }

  private prepare(canvas: HTMLCanvasElement, image: HTMLImageElement, photo: ImageBitmap | HTMLImageElement): boolean {
    this.strands = findStrands(photo, image.naturalWidth, image.naturalHeight, this.options.axis);
    if (!this.strands) return false;
    const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true });
    if (!gl) return false;
    const shader = (type: number, source: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, source); gl.compileShader(s); return s; };
    const program = gl.createProgram()!;
    gl.attachShader(program, shader(gl.VERTEX_SHADER, VERTEX)); gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAGMENT));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
    gl.useProgram(program);
    for (const name of ['size', 'shift', 'photo', 'flat_']) this.uniforms[name] = gl.getUniformLocation(program, name);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    const place = gl.getAttribLocation(program, 'place'); const spot = gl.getAttribLocation(program, 'spot');
    gl.enableVertexAttribArray(place); gl.vertexAttribPointer(place, 2, gl.FLOAT, false, 16, 0);
    gl.enableVertexAttribArray(spot); gl.vertexAttribPointer(spot, 2, gl.FLOAT, false, 16, 8);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, photo); } catch { return false; }
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.gl = gl;
    canvas.addEventListener('webglcontextlost', this.lost);
    const thickest = Math.max(...this.strands.strips.map((s) => s.thickness));
    this.motion = this.strands.strips.map((s, i) => ({ snapped: false, recoil: 0, recoilSpeed: 0, sway: 0, swaySpeed: 0, limit: s.thickness < thickest * 0.3 ? 0.62 + (i % 3) * 0.16 : 9 }));
    this.data = new Float32Array(this.strands.strips.length * this.strands.columns.length * 2 * 4);
    this.draw();
    return true;
  }

  /** Pull (or let go) towards a stretch; it springs there. */
  to(goal: number) { this.goal = Math.max(-0.3, Math.min(2.4, goal)); this.settle(); }
  /** A tug: speed, not place. It springs back by itself. */
  tug(speed: number) { this.speed += speed; this.wake(); }
  /** Follows a finger: no spring in between. */
  hold(value: number) { const v = Math.max(-0.3, Math.min(2.4, value)); this.speed = (v - this.now) * 12; this.now = v; this.goal = v; this.wake(); }
  get stretch() { return this.now; }
  get target() { return this.goal; }
  /** Every strand lets go. */
  snap() { this.letGo = true; for (const m of this.motion) m.snapped = true; this.settle(); }
  mend() { this.letGo = false; for (const m of this.motion) m.snapped = false; this.settle(); }
  /** A pointer brushing past the strands makes them swing. */
  brush(across: number, force: number) {
    if (!this.strands) return;
    this.strands.strips.forEach((s, i) => { const d = Math.abs(s.centre[s.centre.length >> 1] - across); if (d < 0.09) this.motion[i].swaySpeed += force * (1 - d / 0.09); });
    this.wake();
  }
  redraw() { if (this.gl && !this.frame) this.draw(); }
  stop() { this.stopped = true; cancelAnimationFrame(this.frame); this.frame = 0; this.canvas.removeEventListener('webglcontextlost', this.lost); }

  private settle() {
    if (!this.options.still) { this.wake(); return; }
    this.now = this.goal; this.speed = 0;
    for (const m of this.motion) { m.snapped = this.letGo || this.now > m.limit; m.recoil = m.snapped ? 1 : 0; m.recoilSpeed = 0; m.sway = 0; m.swaySpeed = 0; }
    if (this.gl && !this.stopped) this.draw();
  }
  private wake() { if (!this.frame && !this.stopped && this.gl) { this.last = performance.now(); this.frame = requestAnimationFrame(this.tick); } }

  private tick = (time: number) => {
    this.frame = 0;
    if (this.stopped) return;
    let left = Math.min(0.05, Math.max(0.001, (time - this.last) / 1000)); this.last = time;
    let busy = false;
    while (left > 0) {
      const dt = Math.min(0.008, left); left -= dt;
      this.speed += ((this.goal - this.now) * 120 - this.speed * 11) * dt; this.now += this.speed * dt;
      this.motion.forEach((m, i) => {
        if (this.now > m.limit) m.snapped = true;
        if (m.snapped && !this.letGo && this.now < 0.12 && this.goal < 0.12) m.snapped = false; // the ends touch again and melt together
        const aim = m.snapped ? 1 : 0;
        m.recoilSpeed += ((aim - m.recoil) * (m.snapped ? 170 : 60) - m.recoilSpeed * (m.snapped ? 13 : 15)) * dt; m.recoil += m.recoilSpeed * dt;
        m.swaySpeed += (-m.sway * (260 + i * 34) - m.swaySpeed * 5.5 - this.speed * 1.4 * (i % 2 ? 1 : -1)) * dt; m.sway += m.swaySpeed * dt;
        if (Math.abs(aim - m.recoil) > 0.002 || Math.abs(m.recoilSpeed) > 0.01 || Math.abs(m.sway) > 0.0015 || Math.abs(m.swaySpeed) > 0.02) busy = true;
      });
    }
    if (Math.abs(this.goal - this.now) > 0.0008 || Math.abs(this.speed) > 0.004) busy = true; else { this.now = this.goal; this.speed = 0; }
    this.draw();
    if (busy) this.frame = requestAnimationFrame(this.tick);
  };

  private draw() {
    const { gl, strands, canvas, image } = this;
    if (!gl || !strands) return;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const width = canvas.clientWidth; const height = canvas.clientHeight;
    if (!width || !height) return;
    if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) { canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio); }
    const sideways = strands.axis === 'x';
    // The picture lies where the page put it; the drawing only starts from there.
    const left = image.offsetLeft; const top = image.offsetTop; const w = image.offsetWidth; const h = image.offsetHeight;
    const long = sideways ? w : h; const broad = sideways ? h : w;
    const { a, b, columns, strips } = strands;
    const gap = (b - a) * long; const extra = this.now * gap;
    const count = columns.length; const last = count - 1; const split = count >> 1;
    const loose = this.now < 0;
    const move = (t: number) => (loose ? mix(Math.max(0, Math.min(1, t)), share(t), EVEN) : share(t));
    let o = 0; this.counts = [];
    strips.forEach((strip, index) => {
      const m = this.motion[index]; const recoil = Math.max(0, m.recoil);
      const place = (u: number) => u * long + extra * (move((u - a) / (b - a)) - 0.5);
      const blend = (b - a) * 0.13;
      const rootA = place(Math.max(a, strip.from) + blend); const rootB = place(Math.min(b, strip.to) - blend);
      const slack = this.now < 0 ? Math.sqrt(-this.now) * 0.42 * gap * 0.36 : 0;
      const taut = this.now > 0 ? -strip.sag * broad * (1 - Math.exp(-1.7 * this.now)) : 0;
      const lean = sideways ? slack * (0.75 + 0.25 * ((index * 37) % 5) / 4) : slack * 0.16 * (index % 2 ? 1 : -1);
      const swing = m.sway * broad * 0.16;
      const first = o / 4;
      let heldA = 0; let heldB = last;
      if (recoil > 0.001) for (let c = 0; c < count; c += 1) { const at = place(columns[c]); if (at < rootA) heldA = c; if (at <= rootB) heldB = Math.min(last, c + 1); }
      const limp = Math.min(1, recoil);
      for (let column = 0; column < count; column += 1) {
        // A snapped strand keeps only the cheese near its root: the free end is that part, tapering to a point.
        const near = column <= split; const held = near ? heldA : heldB; const end = near ? split : split + 1;
        const f = recoil > 0.001 && (near ? column > held : column < held) ? (column - held) / (end - held || 1) : 0;
        const c = f ? Math.round(held + (column - held) * mix(1, 0.4, limp)) : column;
        const u = columns[c]; const t = (u - a) / (b - a);
        const local = Math.max(0.16, 1 + this.now * (loose ? mix(t > 0 && t < 1 ? 1 : 0, bump(t), EVEN) : bump(t)));
        let thin = Math.min(1.55, Math.pow(local, -0.6));
        let along = place(u);
        const centre = strip.centre[c]; let droop = 0;
        if (f) {
          const root = place(columns[held]);
          along = root + (along - root) * (1 - 0.62 * Math.min(1.15, recoil));
          thin *= mix(1, Math.sqrt(Math.max(0, 1 - f * f * f)), limp);
          // The curve it had as a whole strand belongs to its full length, not to the short end that is left.
          const from = strip.centre[held];
          droop = limp * ((from - centre) * 0.6 * broad + (sideways ? broad * 0.05 : (index % 2 ? 1 : -1) * broad * 0.012) * f * f);
        }
        const place01 = (along - (a * long - extra / 2)) / (gap + extra);
        const body = place01 <= 0 || place01 >= 1 ? 0 : 4 * place01 * (1 - place01);
        const drop = (lean + taut + swing) * body + droop;
        const edge = (v: number, free: number, other: Strip | undefined, otherIndex: number) => {
          const own = (centre + (v - centre) * thin) * broad + drop;
          if (free >= 1 || !other) return other ? own : mix(v * broad + drop, own, free);
          const om = this.motion[otherIndex];
          const oLean = sideways ? slack * (0.75 + 0.25 * ((otherIndex * 37) % 5) / 4) : slack * 0.16 * (otherIndex % 2 ? 1 : -1);
          const oTaut = this.now > 0 ? -other.sag * broad * (1 - Math.exp(-1.7 * this.now)) : 0;
          const together = v * broad + ((lean + taut + swing + oLean + oTaut + om.sway * broad * 0.16) / 2) * body;
          return mix(together, own, free);
        };
        const y0 = edge(strip.top[c], strip.freeTop[c], strips[index - 1], index - 1);
        const y1 = edge(strip.bottom[c], strip.freeBottom[c], strips[index + 1], index + 1);
        const d = this.data;
        if (sideways) { d[o] = left + along; d[o + 1] = top + y0; d[o + 2] = u; d[o + 3] = strip.top[c]; d[o + 4] = left + along; d[o + 5] = top + y1; d[o + 6] = u; d[o + 7] = strip.bottom[c]; }
        else { d[o] = left + y0; d[o + 1] = top + along; d[o + 2] = strip.top[c]; d[o + 3] = u; d[o + 4] = left + y1; d[o + 5] = top + along; d[o + 6] = strip.bottom[c]; d[o + 7] = u; }
        o += 8;
      }
      if (recoil > 0.01) this.counts.push({ first, count: (split + 1) * 2 }, { first: first + (split + 1) * 2, count: (count - split - 1) * 2 });
      else this.counts.push({ first, count: count * 2 });
    });
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bufferData(gl.ARRAY_BUFFER, this.data, gl.DYNAMIC_DRAW);
    gl.uniform2f(this.uniforms.size, width, height);
    const shadow = this.options.shadow ?? 0;
    if (shadow) {
      gl.uniform2f(this.uniforms.shift, shadow, shadow * 1.3); gl.uniform4f(this.uniforms.flat_, 0.04, 0.16, 0.24, 0.3);
      for (const s of this.counts) gl.drawArrays(gl.TRIANGLE_STRIP, s.first, s.count);
    }
    gl.uniform2f(this.uniforms.shift, 0, 0); gl.uniform4f(this.uniforms.flat_, 0, 0, 0, 0);
    for (const s of this.counts) gl.drawArrays(gl.TRIANGLE_STRIP, s.first, s.count);
    const start = sideways ? left : top;
    this.options.onFrame?.({ from: start + a * long - extra / 2, to: start + b * long + extra / 2, middle: (sideways ? top : left) + broad / 2, extent: broad, stretch: this.now });
  }
}
