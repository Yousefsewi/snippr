'use client'

import { useEffect, useRef } from 'react'

// Four standing people drawn as a grid of dots (warm grey, with a few mint, lilac and sky dots and
// one orange one), rising from the bottom of the box and cut off by it. The figures are simple
// shapes drawn in code, then turned into dots with a little noise so edges look grainy.
// Used on the contact page's left card.

const ACCENTS = ['#9ad8c4', '#b9b0ec', '#a9d0ef', '#8fcf9e']

type Fig = { x: number; scale: number; pose: 'barber' | 'jacket' | 'slim' | 'side' }
const FIGS: Fig[] = [
  { x: 0.13, scale: 1.0, pose: 'barber' },
  { x: 0.4, scale: 1.04, pose: 'jacket' },
  { x: 0.67, scale: 1.02, pose: 'slim' },
  { x: 0.95, scale: 1.0, pose: 'side' },
]

// draws one person in solid black; height ≈ 1.25 × box height so legs run off the bottom
function drawFigure(c: CanvasRenderingContext2D, f: Fig, W: number, H: number) {
  const h = H * 1.15 * f.scale, cx = f.x * W, top = H * 0.06
  const u = h / 10 // body unit
  const rr = (x: number, y: number, w: number, hh: number, r: number) => { c.beginPath(); c.roundRect(x, y, w, hh, r); c.fill() }
  c.fillStyle = '#000'
  // head and neck
  c.beginPath(); c.ellipse(cx, top + u * 0.62, u * 0.44, u * 0.58, 0, 0, Math.PI * 2); c.fill()
  rr(cx - u * 0.22, top + u * 1.1, u * 0.44, u * 0.5, u * 0.1)
  const shoulderY = top + u * 1.5
  const sw = f.pose === 'jacket' ? u * 0.92 : f.pose === 'slim' ? u * 0.72 : u * 0.82
  // torso
  c.beginPath()
  c.moveTo(cx - sw, shoulderY + u * 0.25)
  c.quadraticCurveTo(cx - sw, shoulderY, cx - sw * 0.6, shoulderY)
  c.lineTo(cx + sw * 0.6, shoulderY)
  c.quadraticCurveTo(cx + sw, shoulderY, cx + sw, shoulderY + u * 0.25)
  c.lineTo(cx + sw * 0.85, shoulderY + u * 3.6)
  c.lineTo(cx - sw * 0.85, shoulderY + u * 3.6)
  c.closePath(); c.fill()
  // arms
  const armW = u * 0.32
  if (f.pose === 'barber') {
    rr(cx - sw - armW * 0.4, shoulderY + u * 0.1, armW, u * 3.2, armW / 2)            // left arm down
    rr(cx + sw - armW * 0.6, shoulderY + u * 0.1, armW, u * 1.7, armW / 2)            // right upper arm
    c.save(); c.translate(cx + sw - armW * 0.1, shoulderY + u * 1.6); c.rotate(-1.1)    // forearm forward
    rr(-armW / 2, 0, armW, u * 1.5, armW / 2)
    rr(-armW * 0.45, u * 1.4, armW * 0.9, u * 0.7, armW * 0.2)                         // clippers
    c.restore()
  } else if (f.pose === 'side') {
    rr(cx - sw * 0.2, shoulderY + u * 0.2, armW, u * 3, armW / 2)
  } else {
    rr(cx - sw - armW * 0.3, shoulderY + u * 0.1, armW, u * 3.3, armW / 2)
    rr(cx + sw - armW * 0.7, shoulderY + u * 0.1, armW, u * 3.3, armW / 2)
    if (f.pose === 'jacket') rr(cx + sw - armW * 0.2, shoulderY + u * 2.9, u * 0.9, u * 0.75, u * 0.15) // a bag in hand
  }
  // legs
  const hipY = shoulderY + u * 3.4, legW = f.pose === 'slim' ? u * 0.42 : u * 0.5
  rr(cx - legW - u * 0.05, hipY, legW, u * 5, legW * 0.3)
  rr(cx + u * 0.05, hipY, legW, u * 5, legW * 0.3)
}

export default function HalftoneFigures({ className, step = 6 }: { className?: string; step?: number }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const draw = () => {
      const w = canvas.clientWidth, h = canvas.clientHeight
      if (!w || !h) return
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr)
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)

      // silhouettes on a small offscreen canvas, one pixel per dot cell
      const cols = Math.ceil(w / step), rows = Math.ceil(h / step)
      const off = document.createElement('canvas')
      off.width = cols; off.height = rows
      const o = off.getContext('2d', { willReadFrequently: true })
      if (!o) return
      FIGS.forEach(f => drawFigure(o, f, cols, rows))
      const data = o.getImageData(0, 0, cols, rows).data
      const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < cols && y < rows && data[(y * cols + x) * 4 + 3] > 120

      let seed = 11
      const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
      let orangeDone = false
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const isIn = inside(x, y)
        // grainy edges: a few dots just outside the shape, some holes inside
        const nearEdge = !isIn && (inside(x - 1, y) || inside(x + 1, y) || inside(x, y - 1) || inside(x, y + 1))
        if (!isIn && !(nearEdge && rand() < 0.35)) continue
        if (isIn && rand() < 0.12) continue
        const r = step * (rand() < 0.5 ? 0.36 : 0.28) * (nearEdge ? 0.8 : 1)
        let color = `rgba(176,168,156,${0.75 + rand() * 0.25})`
        const roll = rand()
        if (roll < 0.09) color = ACCENTS[Math.floor(rand() * ACCENTS.length)]
        else if (!orangeDone && isIn && x > cols * 0.38 && y > rows * 0.7 && roll > 0.995) { color = '#e8743b'; orangeDone = true }
        ctx.fillStyle = color
        ctx.beginPath(); ctx.arc(x * step + step / 2, y * step + step / 2, r, 0, Math.PI * 2); ctx.fill()
      }
    }
    const ro = new ResizeObserver(draw)
    ro.observe(canvas)
    draw()
    return () => ro.disconnect()
  }, [step])

  return <canvas ref={ref} className={className} aria-hidden />
}
