/**
 * dotField.ts — halftone portrait particle engine (no dependencies).
 *
 * Every halftone dot is a particle with a "home" position.
 *  - Pointer / finger near the dots  → they get pushed away, then spring back.
 *  - Click / tap                     → all dots explode and drift around.
 *  - Click / tap again               → they fly back and rebuild the face.
 *  - Every `interval` ms             → dots morph into the next portrait.
 */

export type DotFieldOptions = {
  /** Image URLs (same-origin or CORS-enabled). Grayscale portraits on white work best. */
  images: string[];
  /** Grid spacing in CSS px. Default: auto from size (4–8 px). */
  spacing?: number;
  /** Dot colour, or a function read every frame (handy for dark mode). */
  color?: string | (() => string);
  /** Time between portraits in ms. 0 = no auto play. Default 6000. */
  interval?: number;
  /** Pointer influence radius in CSS px. Default 90. */
  radius?: number;
  /** Push strength. Default 1. */
  strength?: number;
  /** Start with the dots flying in from random positions. Default true. */
  intro?: boolean;
  /** Empty margin around the face, as a fraction of the canvas (room for scattered dots). Default 0. */
  pad?: number;
  onChange?: (state: { index: number; scattered: boolean }) => void;
};

export type DotField = {
  next(): void;
  prev(): void;
  goTo(index: number): void;
  scatter(x?: number, y?: number): void;
  gather(): void;
  toggle(x?: number, y?: number): void;
  destroy(): void;
};

type Face = { x: Float32Array; y: Float32Array; r: Float32Array; n: number };

export function createDotField(canvas: HTMLCanvasElement, opts: DotFieldOptions): DotField {
  const ctx = canvas.getContext('2d')!;
  const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const interval = opts.interval ?? 6000;
  const R = opts.radius ?? 90;
  const strength = opts.strength ?? 1;

  let imgs: HTMLImageElement[] = [];
  let faces: Face[] = [];
  let index = 0;
  let scattered = false;
  let W = 0, H = 0, dpr = 1;

  // particle state
  let N = 0;
  let px = new Float32Array(0), py = new Float32Array(0);
  let vx = new Float32Array(0), vy = new Float32Array(0);
  let pr = new Float32Array(0), seed = new Float32Array(0);
  let tx = new Float32Array(0), ty = new Float32Array(0), tr = new Float32Array(0);

  const pointer = { x: -1e4, y: -1e4, active: false };
  let raf = 0, running = true, visible = true, destroyed = false;
  let lastSwitch = performance.now();

  const emit = () => opts.onChange?.({ index, scattered });

  // ---------- image → dot targets ----------
  function buildFace(img: HTMLImageElement): Face {
    const ar = img.naturalWidth / img.naturalHeight;
    const pad = opts.pad ?? 0, iw = W * (1 - 2 * pad), ih = H * (1 - 2 * pad);
    let dw = iw, dh = iw / ar;
    if (dh > ih) { dh = ih; dw = ih * ar; }
    const ox = (W - dw) / 2, oy = H * pad + ih - dh; // bottom-aligned inside the padded box
    const sp = opts.spacing ?? Math.max(4, Math.min(8, dw / 95));
    const cols = Math.max(1, Math.floor(dw / sp)), rows = Math.max(1, Math.floor(dh / sp));
    const off = document.createElement('canvas');
    off.width = cols; off.height = rows;
    const o = off.getContext('2d', { willReadFrequently: true })!;
    o.imageSmoothingQuality = 'high';
    o.fillStyle = '#fff'; o.fillRect(0, 0, cols, rows);
    o.drawImage(img, 0, 0, cols, rows);
    const d = o.getImageData(0, 0, cols, rows).data;
    const xs: number[] = [], ys: number[] = [], rs: number[] = [];
    const sx = dw / cols, sy = dh / rows, maxR = Math.min(sx, sy) * 0.5 * 1.32;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const k = (j * cols + i) * 4;
      const lum = (d[k] * 0.299 + d[k + 1] * 0.587 + d[k + 2] * 0.114) / 255;
      let dark = Math.min(1, Math.max(0, (1 - lum - 0.06) / 0.9));
      dark = Math.pow(dark, 1.5);
      if (dark < 0.035) continue;
      // feather the photo's borders: dots thin out and shrink toward every edge, so no straight line shows
      const feather = Math.max(3, Math.min(cols, rows) * 0.11);
      const e = Math.min(i, cols - 1 - i, j, rows - 1 - j) / feather;
      if (e < 1) { if (Math.random() > e * e * 1.15) continue; dark *= 0.5 + e * 0.5; }
      xs.push(ox + (i + 0.5) * sx); ys.push(oy + (j + 0.5) * sy);
      rs.push(Math.max(0.5, maxR * Math.sqrt(dark)));
    }
    return { x: Float32Array.from(xs), y: Float32Array.from(ys), r: Float32Array.from(rs), n: xs.length };
  }

  function alloc(n: number) {
    const grow = (a: Float32Array, fill: (i: number) => number) => {
      const b = new Float32Array(n);
      b.set(a.subarray(0, Math.min(a.length, n)));
      for (let i = a.length; i < n; i++) b[i] = fill(i);
      return b;
    };
    px = grow(px, () => Math.random() * W); py = grow(py, () => Math.random() * H);
    vx = grow(vx, () => 0); vy = grow(vy, () => 0); pr = grow(pr, () => 0);
    seed = grow(seed, () => Math.random() * 1000);
    tx = new Float32Array(n); ty = new Float32Array(n); tr = new Float32Array(n);
    N = n;
  }

  /** Assign particles to the current face's dots (shuffled → swirly morphs). */
  function assign() {
    const f = faces[index];
    if (!f) return;
    const order = new Uint32Array(N);
    for (let i = 0; i < N; i++) order[i] = i;
    for (let i = N - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; const t = order[i]; order[i] = order[j]; order[j] = t; }
    for (let k = 0; k < N; k++) {
      const p = order[k];
      if (k < f.n) { tx[p] = f.x[k]; ty[p] = f.y[k]; tr[p] = f.r[k]; }
      else { const q = (Math.random() * f.n) | 0; tx[p] = f.x[q]; ty[p] = f.y[q]; tr[p] = 0; }
    }
    if (reduced) for (let i = 0; i < N; i++) { px[i] = tx[i]; py[i] = ty[i]; pr[i] = tr[i]; vx[i] = vy[i] = 0; }
  }

  function layout() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    W = rect.width; H = rect.height;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    if (!imgs.length) return;
    faces = imgs.map(buildFace);
    alloc(Math.max(...faces.map(f => f.n)));
    assign();
  }

  // ---------- interaction ----------
  function local(e: PointerEvent) {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  const onMove = (e: PointerEvent) => { const p = local(e); pointer.x = p.x; pointer.y = p.y; pointer.active = true; };
  const onLeave = () => { pointer.active = false; pointer.x = pointer.y = -1e4; };
  let downAt = { x: 0, y: 0, t: 0 };
  const onDown = (e: PointerEvent) => { const p = local(e); downAt = { ...p, t: performance.now() }; onMove(e); };
  const onUp = (e: PointerEvent) => {
    const p = local(e);
    const moved = Math.hypot(p.x - downAt.x, p.y - downAt.y);
    if (moved < 12 && performance.now() - downAt.t < 450) api.toggle(p.x, p.y); // a tap, not a drag
    if (e.pointerType !== 'mouse') onLeave();
  };
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointerleave', onLeave);
  canvas.addEventListener('pointercancel', onLeave);
  canvas.style.touchAction = 'pan-y';
  canvas.style.cursor = 'pointer';

  // ---------- loop ----------
  function frame(now: number) {
    raf = 0;
    if (!running || destroyed) return;
    step(now);
    draw();
    raf = requestAnimationFrame(frame);
  }

  function step(now: number) {
    if (interval > 0 && !reduced && !scattered && !pointer.active && faces.length > 1 && now - lastSwitch > interval) {
      api.next();
    }
    const R2 = R * R, t = now * 0.001;
    const push = 2.4 * strength;
    for (let i = 0; i < N; i++) {
      let ax = 0, ay = 0;
      if (!scattered) {
        // spring home (+ tiny breathing wobble so the face feels alive)
        const wob = reduced ? 0 : 0.5;
        const hx = tx[i] + Math.sin(t * 1.3 + seed[i]) * wob;
        const hy = ty[i] + Math.cos(t * 1.1 + seed[i] * 1.7) * wob;
        ax += (hx - px[i]) * 0.045;
        ay += (hy - py[i]) * 0.045;
      } else {
        // free drift with soft walls
        ax += Math.sin(t * 0.7 + seed[i]) * 0.03;
        ay += Math.cos(t * 0.6 + seed[i] * 1.3) * 0.03;
        // gentle pull back toward home so the cloud stays airy, not stuck on the walls
        ax += (tx[i] - px[i]) * 0.0006;
        ay += (ty[i] - py[i]) * 0.0006;
      }
      if (pointer.active) {
        const dx = px[i] - pointer.x, dy = py[i] - pointer.y, d2 = dx * dx + dy * dy;
        if (d2 < R2 && d2 > 0.01) {
          const d = Math.sqrt(d2), f = (1 - d / R);
          ax += (dx / d) * f * f * push;
          ay += (dy / d) * f * f * push;
        }
      }
      const damp = scattered ? 0.94 : 0.84;
      vx[i] = (vx[i] + ax) * damp;
      vy[i] = (vy[i] + ay) * damp;
      px[i] += vx[i]; py[i] += vy[i];
      if (scattered) { // no hard walls: dots that drift off the canvas are gently pulled back
        if (px[i] < -20) vx[i] += 0.08; else if (px[i] > W + 20) vx[i] -= 0.08;
        if (py[i] < -20) vy[i] += 0.08; else if (py[i] > H + 20) vy[i] -= 0.08;
      }
      pr[i] += (tr[i] - pr[i]) * 0.12;
    }
  }

  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const c = typeof opts.color === 'function' ? opts.color() : (opts.color ?? '#0b0b0b');
    ctx.fillStyle = c;
    // dots fade out near the canvas border (4 opacity bands), so nothing is cut off by a straight edge
    const edge = Math.max(24, Math.min(W, H) * 0.12);
    for (let band = 0; band < 4; band++) {
      const lo = band / 4, hi = (band + 1) / 4;
      ctx.globalAlpha = band === 3 ? 1 : (band + 0.5) / 4;
      ctx.beginPath();
      for (let i = 0; i < N; i++) {
        const r = pr[i];
        if (r < 0.2) continue;
        const d = Math.min(px[i], W - px[i], py[i], H - py[i]) / edge;
        const a = d >= 1 ? 1 : d <= 0 ? 0 : d;
        if (band === 3 ? a < lo : (a < lo || a >= hi)) continue;
        ctx.moveTo(px[i] + r, py[i]);
        ctx.arc(px[i], py[i], r, 0, 6.2832);
      }
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function wake() {
    running = visible && !document.hidden && !destroyed;
    if (running && !raf) raf = requestAnimationFrame(frame);
  }

  const ro = new ResizeObserver(() => layout());
  ro.observe(canvas);
  const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; wake(); });
  io.observe(canvas);
  const onVis = () => wake();
  document.addEventListener('visibilitychange', onVis);

  // ---------- load ----------
  Promise.all(opts.images.map(src => new Promise<HTMLImageElement>((res, rej) => {
    const im = new Image();
    im.crossOrigin = 'anonymous';
    im.onload = () => res(im); im.onerror = rej; im.src = src;
  }))).then(loaded => {
    if (destroyed) return;
    imgs = loaded;
    layout();
    if (opts.intro === false || reduced) for (let i = 0; i < N; i++) { px[i] = tx[i]; py[i] = ty[i]; }
    lastSwitch = performance.now();
    emit();
    wake();
  }).catch(err => console.error('[dotField] image load failed', err));

  // ---------- public API ----------
  const api: DotField = {
    goTo(i) {
      if (!faces.length) return;
      index = ((i % faces.length) + faces.length) % faces.length;
      scattered = false;
      lastSwitch = performance.now();
      assign();
      // little kick so the morph swirls instead of sliding
      if (!reduced) for (let k = 0; k < N; k++) { vx[k] += (Math.random() - 0.5) * 6; vy[k] += (Math.random() - 0.5) * 6; }
      emit();
    },
    next() { api.goTo(index + 1); },
    prev() { api.goTo(index - 1); },
    scatter(x = W / 2, y = H / 2) {
      scattered = true;
      for (let i = 0; i < N; i++) {
        const dx = px[i] - x, dy = py[i] - y, d = Math.hypot(dx, dy) || 1;
        const s = (reduced ? 1 : 2) + Math.random() * (reduced ? 2 : 9) * (0.4 + Math.min(1, d / 300));
        vx[i] += (dx / d) * s + (Math.random() - 0.5) * 3;
        vy[i] += (dy / d) * s + (Math.random() - 0.5) * 3;
      }
      emit();
    },
    gather() { scattered = false; lastSwitch = performance.now(); emit(); },
    toggle(x, y) { if (scattered) api.gather(); else api.scatter(x, y); },
    destroy() {
      destroyed = true;
      cancelAnimationFrame(raf);
      ro.disconnect(); io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('pointercancel', onLeave);
    },
  };
  return api;
}
