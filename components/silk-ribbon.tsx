'use client'

import { useEffect, useRef } from 'react'
import * as THREE from 'three'

// A long satin/chrome ribbon floating across the screen, slowly waving and twisting.
// One strip of triangles bent every frame; lit by a soft studio environment so it looks metallic.
// Static (one frame) when the visitor prefers reduced motion. Used behind the homepage's final call to action.

export default function SilkRibbon({ className }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const host = ref.current
    if (!host) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const mobile = window.innerWidth < 700

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    host.appendChild(renderer.domElement)
    renderer.domElement.style.width = '100%'
    renderer.domElement.style.height = '100%'

    const scene = new THREE.Scene()
    // a "matcap": a drawn chrome ball (dark and bright bands) that the surface samples by its
    // facing direction. Looks like polished metal on every device, no lights needed.
    const mc = document.createElement('canvas')
    mc.width = mc.height = 256
    const g = mc.getContext('2d')!
    const lin = g.createLinearGradient(0, 0, 0, 256)
    ;[[0, '#f3f3f3'], [0.22, '#dadada'], [0.4, '#6e6e6e'], [0.5, '#2e2e2e'], [0.6, '#8f8f8f'], [0.72, '#ededed'], [0.86, '#bcbcbc'], [1, '#6a6a6a']]
      .forEach(([o, c]) => lin.addColorStop(o as number, c as string))
    g.fillStyle = lin; g.fillRect(0, 0, 256, 256)
    const hi = g.createRadialGradient(92, 70, 4, 92, 70, 120)
    hi.addColorStop(0, 'rgba(255,255,255,0.85)'); hi.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = hi; g.fillRect(0, 0, 256, 256)
    const env = new THREE.CanvasTexture(mc)

    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100)
    camera.position.set(0, 0, 11)

    // the strip: long in x, narrow in y; vertices are rewritten every frame
    const LEN = 28, WIDTH = 1.2
    const segX = mobile ? 220 : 420, segY = mobile ? 10 : 16
    const geo = new THREE.PlaneGeometry(LEN, WIDTH, segX, segY)
    const base = (geo.attributes.position.array as Float32Array).slice()
    const mat = new THREE.MeshMatcapMaterial({ matcap: env, side: THREE.DoubleSide })
    const mesh = new THREE.Mesh(geo, mat)
    mesh.rotation.z = -0.04
    scene.add(mesh)

    const pos = geo.attributes.position as THREE.BufferAttribute
    const bend = (t: number) => {
      for (let i = 0; i < pos.count; i++) {
        const x = base[i * 3], v = base[i * 3 + 1] // v: across the ribbon
        // the centre line waves up/down and in/out
        const cy = Math.sin(x * 0.3 + t * 0.55) * 0.45 + Math.sin(x * 0.12 - t * 0.3) * 0.3
        const cz = Math.cos(x * 0.25 + t * 0.4) * 0.9
        // the ribbon twists along its length, and swells a little in the middle of each wave
        const twist = Math.sin(x * 0.26 + t * 0.45) * 1.15 + x * 0.05
        const swell = 1 + 0.45 * Math.sin(x * 0.36 - t * 0.5)
        const y = cy + Math.cos(twist) * v * swell
        const z = cz + Math.sin(twist) * v * swell
        pos.setXYZ(i, x, y, z)
      }
      pos.needsUpdate = true
      geo.computeVertexNormals()
    }

    const resize = () => {
      const w = host.clientWidth || 1, h = host.clientHeight || 1
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      // keep the ribbon running edge to edge on narrow screens
      camera.position.z = w / h < 1 ? 17 : 12
      camera.updateProjectionMatrix()
    }
    resize()

    let raf = 0
    const start = performance.now()
    const frame = () => {
      bend((performance.now() - start) / 1000)
      renderer.render(scene, camera)
      if (!reduced) raf = requestAnimationFrame(frame)
    }
    frame()

    // pause when the section is off screen
    let visible = true
    const io = new IntersectionObserver(([e]) => {
      const now = e.isIntersecting
      if (now && !visible && !reduced) raf = requestAnimationFrame(frame)
      if (!now) cancelAnimationFrame(raf)
      visible = now
    })
    io.observe(host)
    const ro = new ResizeObserver(() => { resize(); if (reduced) renderer.render(scene, camera) })
    ro.observe(host)

    return () => {
      cancelAnimationFrame(raf)
      io.disconnect(); ro.disconnect()
      geo.dispose(); mat.dispose(); env.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [])

  return <div ref={ref} className={className} aria-hidden />
}
