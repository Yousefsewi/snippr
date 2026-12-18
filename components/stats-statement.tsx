'use client'

// Quick-facts section in the style of an editorial "statement + figures" block:
// a thin vertical line runs through the middle of the section; on it sits a round guilloche
// rosette (many thin circles) that draws itself in and then turns slowly, with the snippr
// wordmark in a dark disc in the centre. Below it one serif sentence whose words light up
// one by one as you scroll (a key phrase ends darker than the rest), three big serif figures
// that count up when they come into view, and an outlined pill button.
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { motion, useInView, useReducedMotion, useScroll, useTransform, type MotionValue } from 'framer-motion'
import { notoSerif } from '@/lib/fonts'
import { L, type SiteLng } from '@/lib/site-lang'

type Stat = { name: string; value: string; href: string }

// [before, highlighted phrase, after]
const SENTENCE: Record<SiteLng, [string, string, string]> = {
  en: ['Snippr turns phone calls, DMs and missed messages into', 'one booking link', 'your clients use themselves, day and night.'],
  nl: ['Snippr maakt van telefoontjes, DM’s en gemiste berichten', 'één boekingslink', 'die je klanten zelf gebruiken, dag en nacht.'],
  de: ['Snippr macht aus Anrufen, DMs und verpassten Nachrichten', 'einen Buchungslink,', 'den deine Kunden selbst nutzen, Tag und Nacht.'],
  tr: ['Snippr; telefonları, DM’leri ve kaçan mesajları, müşterilerinin gece gündüz kendisinin kullandığı', 'tek bir randevu linkine', 'dönüştürür.'],
  ar: ['يحوّل Snippr المكالمات والرسائل والمواعيد الضائعة إلى', 'رابط حجز واحد', 'يستخدمه عملاؤك بأنفسهم، ليلًا ونهارًا.'],
}

const BUTTON: Record<SiteLng, string> = {
  en: 'See how it works', nl: 'Bekijk hoe het werkt', de: 'So funktioniert’s', tr: 'Nasıl çalıştığını gör', ar: 'شاهد كيف يعمل',
}

// ── rosette: N thin circles whose centres sit on a ring, so together they draw a guilloche ──
const N = 54
const r3 = (n: number) => Math.round(n * 1000) / 1000 // same digits on server and browser
const R = 47
// rosette + the line above it: hidden on the owner's request (2026-12-18), kept for later
const SHOW_ROSETTE = false

function Rosette() {
  const reduce = useReducedMotion()
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, amount: 0.6 })
  return (
    <div ref={ref} className="relative mx-auto grid h-[200px] w-[200px] place-items-center sm:h-[216px] sm:w-[216px]">
      {/* soft glow behind it, so the disc lifts off the page */}
      <div aria-hidden className="absolute inset-[18%] rounded-full" style={{ background: 'radial-gradient(circle, rgba(29,29,31,0.06), transparent 70%)' }} />
      <svg viewBox="0 0 200 200" className={`absolute inset-0 h-full w-full ${reduce ? '' : 'rosette-spin'}`} aria-hidden>
        {Array.from({ length: N }, (_, i) => {
          const a = (i / N) * Math.PI * 2
          return (
            <motion.circle key={i} cx={r3(100 + Math.cos(a) * R)} cy={r3(100 + Math.sin(a) * R)} r={R}
              fill="none" stroke="rgba(29,29,31,0.13)" strokeWidth={0.4}
              initial={reduce ? false : { pathLength: 0, opacity: 0 }}
              animate={inView ? { pathLength: 1, opacity: 1 } : undefined}
              transition={{ duration: 1.6, delay: i * 0.018, ease: [0.22, 1, 0.36, 1] }} />
          )
        })}
      </svg>
      {/* centre: white rim + dark disc with the wordmark */}
      <motion.div className="relative grid h-[84px] w-[84px] place-items-center rounded-full bg-white"
        style={{ boxShadow: '0 10px 30px -8px rgba(29,29,31,0.22), 0 0 0 1px rgba(29,29,31,0.05)' }}
        initial={reduce ? false : { scale: 0.6, opacity: 0 }} animate={inView ? { scale: 1, opacity: 1 } : undefined}
        transition={{ type: 'spring', stiffness: 260, damping: 18, delay: 0.35 }}>
        <div className="rosette-breathe grid h-[62px] w-[62px] place-items-center rounded-full"
          style={{ background: 'radial-gradient(circle at 35% 30%, #3a3a3d, #1d1d1f 70%)' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-white.svg" alt="" draggable={false} className="w-[42px] select-none" />
        </div>
      </motion.div>
    </div>
  )
}

// ── one word of the sentence: goes from faint to its final tone as the scroll passes it ──
function Word({ children, progress, range, strong }: { children: string; progress: MotionValue<number>; range: [number, number]; strong: boolean }) {
  const color = useTransform(progress, range, strong ? ['rgba(29,29,31,0.16)', 'rgba(29,29,31,1)'] : ['rgba(29,29,31,0.16)', 'rgba(29,29,31,0.52)'])
  return <motion.span style={{ color }}>{children} </motion.span>
}

function Sentence({ lng }: { lng: SiteLng }) {
  const ref = useRef<HTMLParagraphElement>(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.85', 'end 0.45'] })
  const [a, b, c] = SENTENCE[lng] ?? SENTENCE.en
  const words = [
    ...a.split(' ').map(w => ({ w, strong: false })),
    ...b.split(' ').map(w => ({ w, strong: true })),
    ...c.split(' ').map(w => ({ w, strong: false })),
  ]
  return (
    <p ref={ref} className={`${notoSerif.className} mx-auto mt-12 max-w-[880px] text-center`}
      style={{ fontSize: 'clamp(28px, 3.3vw, 46px)', lineHeight: 1.18, letterSpacing: '-0.025em', fontWeight: 400 }}>
      {words.map(({ w, strong }, i) => reduce
        ? <span key={i} style={{ color: strong ? '#1d1d1f' : 'rgba(29,29,31,0.52)' }}>{w} </span>
        : <Word key={i} progress={scrollYProgress} strong={strong}
            range={[i / words.length, Math.min(1, (i + 1.5) / words.length)]}>{w}</Word>)}
    </p>
  )
}

// ── a figure that counts up from 0 the first time it is seen (keeps any text around the number) ──
function CountUp({ value }: { value: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, amount: 0.8 })
  const reduce = useReducedMotion()
  const m = value.match(/^(\D*)(\d+)(.*)$/)
  const target = m ? Number(m[2]) : 0
  const [n, setN] = useState(0)
  useEffect(() => {
    if (!inView || !target || reduce) return
    let raf = 0
    const t0 = performance.now(), dur = 1400
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / dur)
      setN(Math.round(target * (1 - Math.pow(1 - p, 4))))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [inView, target, reduce])
  if (!m) return <span ref={ref}>{value}</span>
  return (
    <span ref={ref} className="tabular-nums">
      {m[1]}{reduce ? target : n}<span>{m[3]}</span>
    </span>
  )
}

export default function StatsStatement({ lng, stats }: { lng: SiteLng; stats: Stat[] }) {
  return (
    <section className="relative overflow-hidden px-6 pb-6 pt-0" aria-label={L(lng, { en: 'Snippr in numbers', nl: 'Snippr in cijfers', de: 'Snippr in Zahlen', tr: 'Rakamlarla Snippr', ar: 'Snippr بالأرقام' })}>
      {/* the thin line through the middle: above the rosette, and under the button */}
      {SHOW_ROSETTE ? <>
        <div aria-hidden className="mx-auto h-[110px] w-px" style={{ background: 'linear-gradient(to bottom, transparent, rgba(29,29,31,0.16))' }} />
        <div className="-mt-3"><Rosette /></div>
      </> : <div aria-hidden className="h-16" />}

      <Sentence lng={lng} />

      <div className="mx-auto mt-16 grid max-w-[860px] grid-cols-1 sm:grid-cols-3">
        {stats.map((s, i) => (
          <motion.div key={s.name} className={`flex flex-col items-center px-6 py-6 text-center sm:py-2 ${i > 0 ? 'border-t border-[#1d1d1f]/10 sm:border-t-0 sm:border-s' : ''}`}
            initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.6 }}
            transition={{ duration: 0.7, delay: i * 0.12, ease: [0.22, 1, 0.36, 1] }}>
            <Link href={s.href} className="group flex flex-col items-center no-underline">
              <span className={`${notoSerif.className} text-[#1d1d1f]`} style={{ fontSize: 'clamp(52px, 5.4vw, 72px)', lineHeight: 1, letterSpacing: '-0.05em', fontWeight: 400 }}>
                <CountUp value={s.value} />
              </span>
              <span className="mt-3 text-[14px] text-[#1d1d1f]/55 transition-colors group-hover:text-[#1d1d1f]">{s.name}</span>
            </Link>
          </motion.div>
        ))}
      </div>

      <motion.div className="mt-14 flex justify-center"
        initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6, delay: 0.3 }}>
        <a href="#how"
          onClick={(e) => { const el = document.querySelector('#how'); if (el) { e.preventDefault(); el.scrollIntoView({ behavior: 'smooth' }) } }}
          className="group relative inline-flex items-center gap-2 overflow-hidden rounded-full border border-[#1d1d1f]/70 px-6 py-3 text-[15px] font-medium text-[#1d1d1f] transition-colors duration-300 hover:text-white">
          {/* dark fill that rises from the bottom on hover */}
          <span aria-hidden className="absolute inset-0 translate-y-full rounded-full bg-[#1d1d1f] transition-transform duration-300 ease-out group-hover:translate-y-0" />
          <span className="relative">{BUTTON[lng] ?? BUTTON.en}</span>
        </a>
      </motion.div>

      <div aria-hidden className="mx-auto mt-12 h-[90px] w-px" style={{ background: 'linear-gradient(to bottom, rgba(29,29,31,0.16), transparent)' }} />

      <style>{`
        .rosette-spin{animation:rosette-spin 90s linear infinite;transform-origin:50% 50%}
        @keyframes rosette-spin{to{transform:rotate(360deg)}}
        .rosette-breathe{animation:rosette-breathe 4.5s ease-in-out infinite}
        @keyframes rosette-breathe{0%,100%{transform:scale(1)}50%{transform:scale(0.95)}}
        @media (prefers-reduced-motion: reduce){.rosette-spin,.rosette-breathe{animation:none}}
      `}</style>
    </section>
  )
}
