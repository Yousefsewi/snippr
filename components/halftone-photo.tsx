'use client'

import { useEffect, useRef } from 'react'

// Draws a photo as a grid of dots (bigger where the photo is darker), in warm grey with a few
// coloured dots mixed in, fading out toward the top so the picture rises out of the card.
// Used on the contact page with the barber-chairs photo. Redraws when the box resizes.

const ACCENTS = ['#b4a9ec', '#9fd6b0', '#a7c9ef', '#e9a9c8', '#e8875a']

export default function HalftonePhoto({ src, className, step = 9 }: { src: string; className?: string; step?: number }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const img = new Image()
    img.src = src
    let cancelled = false

    const draw = () => {
      if (cancelled || !img.complete || !img.naturalWidth) return
      const w = canvas.clientWidth, h = canvas.clientHeight
      if (!w || !h) return
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr)
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)

      // sample the photo, covering the box (like object-fit: cover), anchored to the bottom
      const cols = Math.ceil(w / step), rows = Math.ceil(h / step)
      const off = document.createElement('canvas')
      off.width = cols; off.height = rows
      const o = off.getContext('2d', { willReadFrequently: true })
      if (!o) return
      const s = Math.max(cols / img.naturalWidth, rows / img.naturalHeight) * 1.45 // zoom in on the chairs
      const dw = img.naturalWidth * s, dh = img.naturalHeight * s
      o.drawImage(img, (cols - dw) / 2, rows - dh * 0.97, dw, dh)
      const data = o.getImageData(0, 0, cols, rows).data

      let seed = 7
      const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
      for (let y = 0; y < rows; y++) {
        // fade in from ~35% height down to the bottom
        const fade = Math.min(1, Math.max(0, (y / rows - 0.3) / 0.35))
        for (let x = 0; x < cols; x++) {
          const i = (y * cols + x) * 4
          const lum = (data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11) / 255
          // only the darkest parts get dots (the black leather chairs), so shapes stand out
          const dark = Math.min(1, Math.max(0, (0.4 - lum) / 0.3))
          const r = (step / 2) * Math.pow(dark, 1.1) * 0.95 * fade
          if (r < 0.6 || rand() > 0.35 + fade) continue
          const accent = rand() < 0.07
          ctx.fillStyle = accent ? ACCENTS[Math.floor(rand() * ACCENTS.length)] : `rgba(150,142,132,${0.55 + dark * 0.45})`
          ctx.beginPath()
          ctx.arc(x * step + step / 2, y * step + step / 2, r, 0, Math.PI * 2)
          ctx.fill()
        }
      }
    }

    img.onload = draw
    const ro = new ResizeObserver(draw)
    ro.observe(canvas)
    return () => { cancelled = true; ro.disconnect() }
  }, [src, step])

  return <canvas ref={ref} className={className} aria-hidden />
}
