'use client'

// "The rules of booking, rewritten": serif heading + one big stat on the left (it changes every few
// seconds, dots below pick one), and a row of tall cards on the right that runs off the screen edge.
// Each card has a halftone paper-collage drawing (public/collage/*.webp, our own) and a short text.
// The dots, the auto-play and scrolling the cards all move together; the row loops forever.
import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useInView, useReducedMotion } from 'framer-motion'
import { notoSerif } from '@/lib/fonts'
import type { SiteLng as Lng } from '@/lib/site-lang'

type Copy = { title: string; stats: { n: string; t: string }[]; cards: { h: string; p: string }[] }

const IMG = ['clock', 'phone', 'comb', 'bell', 'scissors']

const COPY: Record<Lng, Copy> = {
  en: {
    title: 'The rules of booking, rewritten',
    stats: [
      { n: '24/7', t: 'Your booking page stays open, even after closing time' },
      { n: '0', t: 'Phone calls needed for a client to book' },
      { n: '2 min', t: 'To set up your own booking page' },
      { n: '15 days', t: 'Free on every plan, no card needed' },
      { n: '0%', t: 'Commission on your bookings, ever' },
    ],
    cards: [
      { h: 'Bookings around the clock', p: 'Clients book whenever it suits them, even while you’re cutting or asleep.' },
      { h: 'No more phone tag', p: 'No calls or DMs mid-cut. Clients pick an open time themselves.' },
      { h: 'Ready before your next client', p: 'Add your services, prices and hours, then share your link. That’s it.' },
      { h: 'Fewer empty chairs', p: 'Clients who leave their email get a confirmation and a reminder before they come.' },
      { h: 'Keep everything you earn', p: 'No commission and no setup fees. What clients pay you stays yours.' },
    ],
  },
  tr: {
    title: 'Randevunun kuralları, yeniden yazıldı',
    stats: [
      { n: '7/24', t: 'Randevu sayfan dükkân kapandıktan sonra da açık' },
      { n: '0', t: 'Müşterinin randevu almak için yapması gereken arama' },
      { n: '2 dk', t: 'Kendi randevu sayfanı kurmak için' },
      { n: '15 gün', t: 'Her planda ücretsiz, kart gerekmez' },
      { n: '%0', t: 'Randevularından komisyon, hiçbir zaman' },
    ],
    cards: [
      { h: 'Gece gündüz randevu', p: 'Müşteriler istedikleri saatte randevu alır, sen tıraş ederken ya da uyurken bile.' },
      { h: 'Telefon trafiği bitti', p: 'Tıraş ortasında arama ya da mesaj yok. Müşteri boş saati kendisi seçer.' },
      { h: 'Sıradaki müşteriden önce hazır', p: 'Hizmetlerini, fiyatlarını ve saatlerini ekle, linkini paylaş. Bu kadar.' },
      { h: 'Daha az boş koltuk', p: 'E-postasını bırakan müşteriye onay ve gelmeden önce hatırlatma gider.' },
      { h: 'Kazandığın sende kalır', p: 'Komisyon yok, kurulum ücreti yok. Müşterinin ödediği senindir.' },
    ],
  },
  nl: {
    title: 'De regels van boeken, herschreven',
    stats: [
      { n: '24/7', t: 'Je boekingspagina blijft open, ook na sluitingstijd' },
      { n: '0', t: 'Telefoontjes nodig voor een klant om te boeken' },
      { n: '2 min', t: 'Om je eigen boekingspagina op te zetten' },
      { n: '15 dagen', t: 'Gratis op elk abonnement, geen kaart nodig' },
      { n: '0%', t: 'Commissie op je afspraken, nooit' },
    ],
    cards: [
      { h: 'Dag en nacht afspraken', p: 'Klanten boeken wanneer het hun uitkomt, ook terwijl jij knipt of slaapt.' },
      { h: 'Geen gebel meer', p: 'Geen telefoontjes of DM’s tijdens het knippen. Klanten kiezen zelf een vrije tijd.' },
      { h: 'Klaar voor je volgende klant', p: 'Voeg je behandelingen, prijzen en tijden toe en deel je link. Klaar.' },
      { h: 'Minder lege stoelen', p: 'Klanten die hun e-mail achterlaten krijgen een bevestiging en een herinnering.' },
      { h: 'Houd alles wat je verdient', p: 'Geen commissie en geen opstartkosten. Wat klanten betalen is van jou.' },
    ],
  },
  de: {
    title: 'Die Regeln der Terminbuchung, neu geschrieben',
    stats: [
      { n: '24/7', t: 'Deine Buchungsseite bleibt offen, auch nach Feierabend' },
      { n: '0', t: 'Anrufe, die ein Kunde zum Buchen braucht' },
      { n: '2 Min.', t: 'Um deine eigene Buchungsseite einzurichten' },
      { n: '15 Tage', t: 'Kostenlos in jedem Tarif, keine Karte nötig' },
      { n: '0 %', t: 'Provision auf deine Termine, niemals' },
    ],
    cards: [
      { h: 'Termine rund um die Uhr', p: 'Kunden buchen, wann es ihnen passt, auch während du schneidest oder schläfst.' },
      { h: 'Schluss mit Telefon-Pingpong', p: 'Keine Anrufe oder DMs mitten im Schnitt. Kunden wählen selbst eine freie Zeit.' },
      { h: 'Fertig vor dem nächsten Kunden', p: 'Leistungen, Preise und Zeiten eintragen, Link teilen. Das war’s.' },
      { h: 'Weniger leere Stühle', p: 'Kunden mit E-Mail bekommen eine Bestätigung und eine Erinnerung vor dem Termin.' },
      { h: 'Behalte alles, was du verdienst', p: 'Keine Provision, keine Einrichtungsgebühr. Was Kunden zahlen, gehört dir.' },
    ],
  },
  ar: {
    title: 'قواعد الحجز، من جديد',
    stats: [
      { n: '24/7', t: 'صفحة حجزك مفتوحة حتى بعد إغلاق المحل' },
      { n: '0', t: 'مكالمات يحتاجها العميل ليحجز' },
      { n: '2 د', t: 'لإعداد صفحة الحجز الخاصة بك' },
      { n: '15 يومًا', t: 'مجانًا في كل الخطط، بدون بطاقة' },
      { n: '0%', t: 'عمولة على حجوزاتك، أبدًا' },
    ],
    cards: [
      { h: 'حجوزات على مدار الساعة', p: 'يحجز العملاء في الوقت الذي يناسبهم، حتى وأنت تقص أو نائم.' },
      { h: 'وداعًا للمكالمات', p: 'لا مكالمات ولا رسائل أثناء القص. العميل يختار الوقت المتاح بنفسه.' },
      { h: 'جاهز قبل عميلك التالي', p: 'أضف خدماتك وأسعارك وساعاتك، ثم شارك رابطك. هذا كل شيء.' },
      { h: 'كراسٍ فارغة أقل', p: 'العملاء الذين يتركون بريدهم يحصلون على تأكيد وتذكير قبل الموعد.' },
      { h: 'كل ما تكسبه لك', p: 'لا عمولة ولا رسوم إعداد. ما يدفعه العملاء لك وحدك.' },
    ],
  },
}

const INTERVAL = 5000 // time each card stays before moving on

// The cards are drawn three times in a row and we always sit in the middle copy. Moving on past the
// last card goes forward into the next copy (never rewinds), then we quietly jump back by one copy.
export default function RulesRewritten({ lng }: { lng: Lng }) {
  const c = COPY[lng] ?? COPY.en
  const n = c.stats.length
  const [pos, setPos] = useState(n) // index into the tripled row
  const active = ((pos % n) + n) % n
  const [paused, setPaused] = useState(false)
  const reduce = useReducedMotion()
  const track = useRef<HTMLDivElement>(null)
  const root = useRef<HTMLDivElement>(null)
  const inView = useInView(root, { amount: 0.4 }) // only auto-play while the section is on screen
  const skipScroll = useRef(false) // pos changed without needing the row to move
  const lockUntil = useRef(0) // ignore scroll events caused by our own smooth scrolling
  const first = useRef(true)

  // auto-play (stops while hovered, and for people who prefer less motion)
  useEffect(() => {
    if (paused || reduce || !inView) return
    const id = setTimeout(() => setPos(p => p + 1), INTERVAL)
    return () => clearTimeout(id)
  }, [pos, paused, reduce, inView])

  const leftOf = (i: number) => (track.current?.children[i] as HTMLElement | undefined)?.getBoundingClientRect().left ?? 0

  // jump (without animation) from copy 1 or 3 back into the middle copy; looks identical
  const recenter = (p: number) => {
    const el = track.current
    if (!el || (p >= n && p < 2 * n)) return
    const to = p < n ? p + n : p - n
    el.scrollLeft += leftOf(to) - leftOf(p)
    skipScroll.current = true
    setPos(to)
  }

  // move the card row to the current card
  useEffect(() => {
    const el = track.current
    if (!el) return
    if (skipScroll.current) { skipScroll.current = false; return }
    const card = el.children[pos] as HTMLElement | undefined
    if (!card) return
    // measured on screen, so it works whatever the padding/offset parent and in right-to-left too
    const rtl = getComputedStyle(el).direction === 'rtl'
    const er = el.getBoundingClientRect(), cr = card.getBoundingClientRect()
    const pad = parseFloat(getComputedStyle(el)[rtl ? 'paddingRight' : 'paddingLeft']) || 0
    const left = el.scrollLeft + (rtl ? (cr.right - er.right + pad) : (cr.left - er.left - pad))
    const instant = reduce || first.current
    first.current = false
    lockUntil.current = Date.now() + 1100
    el.scrollTo({ left, behavior: instant ? 'auto' : 'smooth' })
    const id = setTimeout(() => recenter(pos), instant ? 0 : 1100)
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pos, reduce])

  // dots: go the short way round to the chosen card
  const goTo = (i: number) => {
    let d = i - active
    if (d > n / 2) d -= n
    if (d < -n / 2) d += n
    setPos(p => p + d)
  }

  // the user scrolls or swipes the cards → follow with the stat + dots
  const onScroll = () => {
    const el = track.current
    if (!el || Date.now() < lockUntil.current) return
    const box = el.getBoundingClientRect()
    const rtl = getComputedStyle(el).direction === 'rtl'
    let best = 0, bestD = Infinity
    Array.from(el.children).forEach((ch, i) => {
      const r = (ch as HTMLElement).getBoundingClientRect()
      const d = Math.abs(rtl ? box.right - r.right : r.left - box.left)
      if (d < bestD) { bestD = d; best = i }
    })
    if (best >= n && best < 2 * n) {
      if (best !== pos) { skipScroll.current = true; setPos(best) }
    } else recenter(best)
  }
  const scrollTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const handleScroll = () => {
    if (scrollTimer.current) clearTimeout(scrollTimer.current)
    scrollTimer.current = setTimeout(onScroll, 120)
  }

  const s = c.stats[active]

  return (
    <div ref={root} role="region" aria-label={c.title} className="overflow-hidden py-24 lg:py-32"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="mx-auto grid max-w-[1640px] gap-12 lg:grid-cols-[minmax(0,4fr)_minmax(0,11fr)] lg:gap-16">
        {/* left: heading, big stat, dots */}
        <div className="flex flex-col px-6 md:px-12 lg:ps-[max(3rem,6vw)] lg:pe-0">
          <h2 className={`${notoSerif.className} max-w-[340px] text-[#24140f]`} style={{ fontSize: 'clamp(32px, 3.1vw, 44px)', lineHeight: 1.12, letterSpacing: '-0.02em', fontWeight: 400 }}>
            {c.title}
          </h2>

          <div className="mt-14 lg:mt-auto">
            <div className="relative min-h-[190px]" aria-live="polite">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={active + lng}
                  initial={reduce ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={reduce ? undefined : { opacity: 0, y: -10 }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}>
                  <div className={`${notoSerif.className} text-[#24140f]`} style={{ fontSize: 'clamp(64px, 6.2vw, 92px)', lineHeight: 1, letterSpacing: '-0.04em', fontWeight: 300 }}>
                    {s.n}
                  </div>
                  <p className="mt-7 max-w-[250px] text-[17px] leading-[1.5] text-[#5a4a44]">{s.t}</p>
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="mt-8 flex items-center gap-2" role="tablist" aria-label={c.title}>
              {c.stats.map((st, i) => (
                <button key={i} type="button" role="tab" aria-selected={i === active} aria-label={st.n}
                  onClick={() => goTo(i)}
                  className="group flex h-6 items-center">
                  <span className="block h-[5px] rounded-full transition-all duration-500"
                    style={{ width: i === active ? 20 : 5, background: i === active ? '#24140f' : 'rgba(36,20,15,0.28)' }} />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* right: cards running off the screen edge */}
        <div ref={track} onScroll={handleScroll}
          className="flex snap-x snap-mandatory scroll-px-6 md:scroll-px-12 lg:scroll-ps-0 gap-6 overflow-x-auto px-6 pb-2 md:px-12 lg:ps-0 lg:pe-[30vw] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {[...c.cards, ...c.cards, ...c.cards].map((card, i) => (
            <article key={i} aria-hidden={i < n || i >= 2 * n || undefined} className="flex aspect-[0.95] w-[82vw] max-w-[545px] shrink-0 snap-start flex-col rounded-[6px] p-8 sm:w-[60vw] lg:w-[34vw] lg:p-8"
              style={{ background: '#fcf8f6', boxShadow: 'inset 0 0 0 1px rgba(36,20,15,0.035)' }}>
              <div className="relative flex flex-1 items-center justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/collage/${IMG[i % n]}.webp`} alt="" loading="lazy" draggable={false}
                  className="h-auto w-[72%] max-w-[330px] select-none transition-transform duration-700"
                  style={{ transform: i === pos ? 'scale(1) rotate(0deg)' : 'scale(0.94) rotate(-2deg)' }} />
              </div>
              <h3 className="text-[19px] font-medium tracking-[-0.01em] text-[#24140f]">{card.h}</h3>
              <p className="mt-3 max-w-[420px] text-[15.5px] leading-[1.6] text-[#5a4a44]">{card.p}</p>
            </article>
          ))}
        </div>
      </div>
    </div>
  )
}
