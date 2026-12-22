// The pull: a photographed corn dog, its melted cheese, and a word that stretches with it.
// The page always shows the photograph; once it has loaded, PullStage takes over from it in place.
// Scrolling, dragging a half, and the button all pull. With reduced motion nothing moves by itself
// and the button shows the stretched state at once.
import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type Ref } from 'react';
import type { ImageValue } from '@profitstudio/restaurant-engine';
import { picture } from '../lib/images';
import type { PullFrame, PullStage } from './pull-stage';
import { canStretch, stretchWord } from './stretch-type';
import { calm } from './ui';

export interface PullHandle { pull(): void }
interface Props {
  image: ImageValue; axis: 'x' | 'y'; word: string;
  /** Where the gap is in the picture before it has been looked at (0..1 along the pull). */
  gap?: [number, number];
  /** Pull with the page's scrolling and with a pointer (the home page). */
  live?: boolean;
  /** A stretch to go to and stay at (tracking). */
  stretch?: number; snapped?: boolean;
  eager?: boolean; sizes: string; handle?: Ref<PullHandle>;
}

export function Pull({ image, axis, word, gap = axis === 'x' ? [0.42, 0.762] : [0.252, 0.578], live = false, stretch = 0, snapped = false, eager = false, sizes, handle }: Props) {
  const box = useRef<HTMLDivElement>(null); const img = useRef<HTMLImageElement>(null); const canvas = useRef<HTMLCanvasElement>(null);
  const path = useRef<SVGPathElement>(null); const text = useRef<SVGTextElement>(null); const stage = useRef<PullStage | null>(null);
  const rest = useRef(stretch); const timer = useRef(0); const held = useRef(0);
  const [ready, setReady] = useState(false);
  const pic = picture(image)!;
  const letters = canStretch(word);

  /** Sets the word around the gap: longer when the cheese is, and a little less tall, as cheese would be. */
  const setWord = (frame: PullFrame) => {
    const el = box.current; if (!el) return;
    const W = el.clientWidth; const H = el.clientHeight; const styles = getComputedStyle(el);
    if (W < 40 || H < 40) return;
    const weight = parseFloat(styles.getPropertyValue('--weight')) || 48;
    const room = frame.to - frame.from; const calmRoom = Math.max(1, room / (1 + frame.stretch));
    let x: number; let y: number; let w: number; let h: number;
    if (axis === 'x') {
      const over = room * 0.09; w = Math.min(room + over * 2, Math.max(room, W - 12)); x = frame.from - over + (room + over * 2 - w) / 2;
      h = H * 0.94 * Math.pow(calmRoom / room, 0.22); y = Math.max(H * 0.02, Math.min(H - h - 4, frame.middle - h / 2));
    } else {
      const full = Math.max(60, Math.min(W - 24, H * 0.95)); w = full * Math.pow(calmRoom / room, 0.1); x = frame.middle - w / 2;
      y = frame.from + 10; h = room + weight * 1.5;
    }
    if (path.current) { path.current.setAttribute('d', stretchWord(word, w, h, weight)); path.current.setAttribute('stroke-width', String(weight)); path.current.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`); }
    path.current?.ownerSVGElement?.querySelector('clipPath rect')?.setAttribute('height', h.toFixed(1));
    path.current?.ownerSVGElement?.querySelector('clipPath rect')?.setAttribute('width', (w + 2).toFixed(1));
    if (text.current) { text.current.setAttribute('textLength', w.toFixed(0)); text.current.setAttribute('font-size', (h * 1.02).toFixed(0)); text.current.setAttribute('x', x.toFixed(0)); text.current.setAttribute('y', (y + h * 0.88).toFixed(0)); }
  };
  const still = () => {
    const el = img.current; if (!el || stage.current) return;
    const long = axis === 'x' ? el.offsetWidth : el.offsetHeight; const broad = axis === 'x' ? el.offsetHeight : el.offsetWidth;
    if (!long) return;
    const start = axis === 'x' ? el.offsetLeft : el.offsetTop; const side = axis === 'x' ? el.offsetTop : el.offsetLeft;
    setWord({ from: start + gap[0] * long, to: start + gap[1] * long, middle: side + broad / 2, extent: broad, stretch: 0 });
  };
  useLayoutEffect(still);

  // The photograph is on screen first. The drawing starts when it has loaded and the page is quiet.
  useEffect(() => {
    const el = img.current!; const surface = canvas.current!; const frame = box.current!;
    let alive = true; let own: PullStage | null = null;
    setReady(false); frame.removeAttribute('data-live'); frame.removeAttribute('data-still');
    const begin = async () => {
      if (!alive || own || !el.naturalWidth) return;
      const { PullStage } = await import('./pull-stage');
      if (!alive || own) return;
      const next = new PullStage(surface, el, { axis, shadow: Math.max(5, Math.min(13, el.offsetWidth / (axis === 'x' ? 130 : 30))), still: calm(), onFrame: setWord });
      own = next; const works = await next.start();
      if (!alive) return;
      if (!works) { own = null; frame.setAttribute('data-still', ''); still(); return; } // the photograph stays; Home puts the button away
      stage.current = next; next.redraw(); frame.removeAttribute('data-still'); frame.setAttribute('data-live', ''); setReady(true);
      if (rest.current) next.to(rest.current);
      else if (!calm() && window.scrollY < 40) next.tug(3.4); // hello: one small pull, then it settles
    };
    const later = () => { const idle = window.requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 60)); idle(() => void begin(), { timeout: 700 }); };
    const missing = () => frame.setAttribute('data-still', '');
    el.addEventListener('load', later); el.addEventListener('error', missing);
    if (el.complete && el.naturalWidth) later(); else if (el.complete && el.currentSrc) missing(); // a picture that comes after all still starts it
    const resize = new ResizeObserver(() => { if (stage.current) stage.current.redraw(); else still(); });
    resize.observe(frame);
    return () => { alive = false; resize.disconnect(); el.removeEventListener('load', later); el.removeEventListener('error', missing); own?.stop(); stage.current = null; window.clearTimeout(timer.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [image.path, axis, word]);

  useEffect(() => { rest.current = stretch; stage.current?.to(stretch); if (ready) { if (snapped) stage.current?.snap(); else stage.current?.mend(); } }, [stretch, snapped, ready]);

  // Scrolling away pulls: nothing is pinned, the page moves as it always does.
  useEffect(() => {
    if (!live || !ready || calm()) return;
    const on = () => { const h = box.current?.clientHeight ?? 1; if (window.scrollY > h * 1.3) return; rest.current = Math.max(0, Math.min(1, window.scrollY / h)) * (axis === 'x' ? 1.15 : 0.85); if (!held.current) stage.current?.to(rest.current); };
    on(); window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, [live, ready, axis]);

  useImperativeHandle(handle, () => ({
    pull() {
      const s = stage.current; if (!s) return;
      const again = s.target > rest.current + 0.3;
      window.clearTimeout(timer.current);
      s.to(again ? Math.min(2.2, s.target + 0.5) : rest.current + 0.8);
      timer.current = window.setTimeout(() => s.to(rest.current), calm() ? 2400 : 950);
    },
  }), []);

  const gapSize = () => { const el = img.current!; return (axis === 'x' ? el.offsetWidth : el.offsetHeight) * (gap[1] - gap[0]); };
  const drag = useRef<{ start: number; from: number; side: number } | null>(null);
  const last = useRef<{ x: number; y: number } | null>(null);
  return (
    <div ref={box} className={`pull pull--${axis}`} data-pulls={live && ready ? '' : undefined}
      onPointerDown={live && axis === 'x' ? (e) => {
        if (!stage.current || e.button !== 0) return;
        const r = e.currentTarget.getBoundingClientRect(); const i = img.current!;
        const middle = r.left + i.offsetLeft + i.offsetWidth * ((gap[0] + gap[1]) / 2);
        e.currentTarget.setPointerCapture(e.pointerId); held.current = 1; window.clearTimeout(timer.current);
        drag.current = { start: e.clientX, from: stage.current.stretch, side: e.clientX < middle ? -1 : 1 };
      } : undefined}
      onPointerMove={live ? (e) => {
        const s = stage.current; if (!s) return;
        if (drag.current) { s.hold(drag.current.from + ((e.clientX - drag.current.start) * drag.current.side * 2) / gapSize()); return; }
        if (e.pointerType !== 'mouse' || calm()) return;
        const r = e.currentTarget.getBoundingClientRect(); const i = img.current!; const x = e.clientX - r.left; const y = e.clientY - r.top;
        if (last.current && x > i.offsetLeft + i.offsetWidth * gap[0] && x < i.offsetLeft + i.offsetWidth * gap[1] && axis === 'x') s.brush((y - i.offsetTop) / i.offsetHeight, Math.max(-1.6, Math.min(1.6, (y - last.current.y) * 0.09)));
        last.current = { x, y };
      } : undefined}
      onPointerUp={live ? () => { if (drag.current) { drag.current = null; held.current = 0; stage.current?.to(rest.current); } } : undefined}
      onPointerCancel={live ? () => { if (drag.current) { drag.current = null; held.current = 0; stage.current?.to(rest.current); } } : undefined}>
      <svg className="pull-word" aria-hidden="true">
        {letters
          ? <><clipPath id={`word-${axis}`}><rect x="-1" y="0" width="4000" height="4000" /></clipPath><path ref={path} fill="none" stroke="currentColor" strokeLinejoin="miter" clipPath={`url(#word-${axis})`} /></>
          : <text ref={text} lengthAdjust="spacingAndGlyphs">{word}</text>}
      </svg>
      <picture>
        {pic.avifSrcSet && <source type="image/avif" srcSet={pic.avifSrcSet} sizes={sizes} />}
        <img ref={img} src={pic.src} srcSet={pic.srcSet} sizes={sizes} alt={image.alt} width={image.w} height={image.h} draggable={false}
          {...(eager ? { fetchPriority: 'high' as const } : { loading: 'lazy' as const })} decoding="async" crossOrigin="anonymous" />
      </picture>
      <canvas ref={canvas} aria-hidden="true" />
    </div>
  );
}
