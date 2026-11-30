'use client'

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { createDotField, type DotField, type DotFieldOptions } from './dotField';

export type DotPortraitHandle = Pick<DotField, 'next' | 'prev' | 'goTo' | 'scatter' | 'gather' | 'toggle'>;

type Props = Omit<DotFieldOptions, 'onChange'> & {
  className?: string;
  style?: React.CSSProperties;
  /** Show the little portrait indicator dots under the canvas. Default true. */
  indicators?: boolean;
  onChange?: DotFieldOptions['onChange'];
  /** Let the canvas reach this far beyond the box on every side (fraction of the box), so scattered dots float freely. */
  bleed?: number;
  ariaLabel?: string;
};

/**
 * <DotPortrait images={[...]} />
 * Give it a height (via className/style); the canvas fills the box.
 */
export const DotPortrait = forwardRef<DotPortraitHandle, Props>(function DotPortrait(
  { images, spacing, color = 'currentColor', interval, radius, strength, intro, bleed = 0,
    className, style, indicators = true, onChange, ariaLabel = 'Etkileşimli portre' },
  ref,
) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const field = useRef<DotField | null>(null);
  const [state, setState] = useState({ index: 0, scattered: false });

  // keep latest colour without recreating the engine
  const colorRef = useRef(color);
  colorRef.current = color;

  useEffect(() => {
    if (!canvas.current) return;
    const resolveColor = () => {
      const c = colorRef.current;
      const v = typeof c === 'function' ? c() : c;
      return v === 'currentColor' && wrap.current ? getComputedStyle(wrap.current).color : v;
    };
    field.current = createDotField(canvas.current, {
      images, spacing, interval, radius, strength, intro,
      pad: bleed / (1 + 2 * bleed),
      color: resolveColor,
      onChange: s => { setState(s); onChange?.(s); },
    });
    return () => { field.current?.destroy(); field.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [images.join('|'), spacing, interval, radius, strength, bleed]);

  useImperativeHandle(ref, () => ({
    next: () => field.current?.next(),
    prev: () => field.current?.prev(),
    goTo: i => field.current?.goTo(i),
    scatter: (x, y) => field.current?.scatter(x, y),
    gather: () => field.current?.gather(),
    toggle: (x, y) => field.current?.toggle(x, y),
  }), []);

  // the face's lower part melts away; the band is measured inside the (bled) canvas
  const p = bleed / (1 + 2 * bleed), stop = (q: number) => `${((p + (1 - 2 * p) * q) * 100).toFixed(1)}%`
  const fade = `linear-gradient(to bottom, #000 ${stop(0.88)}, transparent ${stop(1)})`

  return (
    <div ref={wrap} className={className} style={{ position: 'relative', ...style }}>
      <canvas
        ref={canvas}
        role="img"
        aria-label={ariaLabel}
        style={{ position: 'absolute', left: `-${bleed * 100}%`, top: `-${bleed * 100}%`, width: `${100 + bleed * 200}%`, height: `${100 + bleed * 200}%`, display: 'block', maskImage: fade, WebkitMaskImage: fade }}
      />
      {indicators && images.length > 1 && (
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: -28, display: 'flex', justifyContent: 'center', gap: 8 }}>
          {images.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Portre ${i + 1}`}
              aria-current={i === state.index}
              onClick={() => field.current?.goTo(i)}
              style={{
                width: i === state.index ? 22 : 8, height: 8, borderRadius: 8, border: 0, padding: 0,
                background: 'currentColor', opacity: i === state.index ? 1 : 0.3,
                transition: 'all .3s', cursor: 'pointer',
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
});

export default DotPortrait;
