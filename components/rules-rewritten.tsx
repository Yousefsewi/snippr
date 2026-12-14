'use client'

// "The rules of booking, rewritten": serif heading + one big stat on the left (it changes every few
// seconds, dots below pick one), and a row of tall cards on the right that runs off the screen edge.
// Each card has a soft blurred scene with an iOS-style glass widget (old halftone collage behind SHOW_COLLAGE_ART) and a short text.
// The dots, the auto-play and scrolling the cards all move together; the row loops forever.
import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useInView, useReducedMotion } from 'framer-motion'
import { notoSerif } from '@/lib/fonts'
import type { SiteLng as Lng } from '@/lib/site-lang'

type Copy = { title: string; stats: { n: string; t: string }[]; cards: { h: string; p: string }[] }
// short labels inside the iOS-style glass widgets on each card
type W = {
  newBooking: string; now: string; day: string; haircut: string; pick: string; book: string
  services: string; beard: string; kids: string; share: string
  reminder: string; remindText: string; confirmed: string; week: string; commission: string; fees: string; yours: string
}
const W_COPY: Record<Lng, W> = {
  en: { newBooking: 'New booking', now: 'now', day: 'Sat', haircut: 'Haircut', pick: 'Pick a time', book: 'Book', services: 'Services', beard: 'Beard trim', kids: 'Kids cut', share: 'Share link', reminder: 'Reminder', remindText: 'Your appointment is tomorrow at 14:00. See you at the shop.', confirmed: 'Confirmed', week: 'This week', commission: 'commission', fees: 'fees', yours: 'All yours' },
  tr: { newBooking: 'Yeni randevu', now: 'şimdi', day: 'Cmt', haircut: 'Saç kesimi', pick: 'Saat seç', book: 'Randevu al', services: 'Hizmetler', beard: 'Sakal', kids: 'Çocuk kesimi', share: 'Linki paylaş', reminder: 'Hatırlatma', remindText: 'Randevun yarın 14:00’te. Dükkânda görüşürüz.', confirmed: 'Onaylandı', week: 'Bu hafta', commission: 'komisyon', fees: 'ücret', yours: 'Hepsi senin' },
  nl: { newBooking: 'Nieuwe afspraak', now: 'nu', day: 'za', haircut: 'Knippen', pick: 'Kies een tijd', book: 'Boeken', services: 'Behandelingen', beard: 'Baard', kids: 'Kinderknip', share: 'Link delen', reminder: 'Herinnering', remindText: 'Je afspraak is morgen om 14:00. Tot in de zaak.', confirmed: 'Bevestigd', week: 'Deze week', commission: 'commissie', fees: 'kosten', yours: 'Helemaal van jou' },
  de: { newBooking: 'Neuer Termin', now: 'jetzt', day: 'Sa', haircut: 'Haarschnitt', pick: 'Zeit wählen', book: 'Buchen', services: 'Leistungen', beard: 'Bart', kids: 'Kinderschnitt', share: 'Link teilen', reminder: 'Erinnerung', remindText: 'Dein Termin ist morgen um 14:00. Bis gleich im Laden.', confirmed: 'Bestätigt', week: 'Diese Woche', commission: 'Provision', fees: 'Gebühren', yours: 'Alles deins' },
  ar: { newBooking: 'حجز جديد', now: 'الآن', day: 'سبت', haircut: 'قص شعر', pick: 'اختر وقتًا', book: 'احجز', services: 'الخدمات', beard: 'لحية', kids: 'قص أطفال', share: 'شارك الرابط', reminder: 'تذكير', remindText: 'موعدك غدًا الساعة 14:00. نراك في المحل.', confirmed: 'مؤكد', week: 'هذا الأسبوع', commission: 'عمولة', fees: 'رسوم', yours: 'كله لك' },
}

const IMG = ['clock', 'phone', 'comb', 'bell', 'scissors']
// Old halftone paper-collage drawings: kept, switched off (the user wanted iOS-style glass widgets instead).
const SHOW_COLLAGE_ART = false

// Soft, out-of-focus backdrops (pastel light + a heavily blurred portrait), one mood per card.
const SCENES = [
  { bg: 'radial-gradient(120% 90% at 20% 10%, #d9d3f7 0%, transparent 60%), radial-gradient(90% 80% at 90% 90%, #f5d3e3 0%, transparent 60%), linear-gradient(160deg, #9aa6dc 0%, #c7bfe9 55%, #efd6e4 100%)', photo: '/hero/erkek_2.jpg' },
  { bg: 'radial-gradient(110% 80% at 15% 0%, #cfe3ef 0%, transparent 60%), radial-gradient(80% 70% at 85% 95%, #ecc8b1 0%, transparent 65%), linear-gradient(170deg, #9cc3db 0%, #bcd5e2 50%, #e9cdbb 100%)', photo: '/hero/kadin_1.jpg' },
  { bg: 'radial-gradient(110% 80% at 80% 0%, #e6f1df 0%, transparent 60%), radial-gradient(90% 80% at 10% 100%, #f3e6cf 0%, transparent 60%), linear-gradient(160deg, #a9cdb8 0%, #cfe2cd 55%, #f0e4cc 100%)', photo: '/hero/erkek_1.jpg' },
  { bg: 'radial-gradient(110% 80% at 85% 10%, #fbe0cf 0%, transparent 60%), radial-gradient(90% 80% at 10% 95%, #f2c6cf 0%, transparent 60%), linear-gradient(165deg, #f0b9a6 0%, #f3cfc0 50%, #efc3cf 100%)', photo: '/hero/kadin_2.jpg' },
  { bg: 'radial-gradient(110% 80% at 20% 5%, #f4ead0 0%, transparent 60%), radial-gradient(90% 80% at 90% 95%, #cfdcc6 0%, transparent 60%), linear-gradient(165deg, #d6c49a 0%, #e5dcc0 50%, #c8d6bf 100%)', photo: '/hero/erkek_1.jpg' },
]

const COPY: Record<Lng, Copy> = {
  en: {
    title: 'The rules of booking, rewritten',
    stats: [
      { n: '24/7', t: 'Your booking page stays open, even after closing time' },
      { n: '0', t: 'Phone calls needed for a client to book' },
      { n: '2 min', t: 'To set up your own booking page' },
      { n: '€0', t: 'Free during early access, no card needed' },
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
      { n: '€0', t: 'Erken erişimde ücretsiz, kart gerekmez' },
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
      { n: '€0', t: 'Gratis tijdens vroege toegang, geen kaart nodig' },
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
      { n: '0 €', t: 'Kostenlos im frühen Zugang, keine Karte nötig' },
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
      { n: '€0', t: 'مجانًا خلال الوصول المبكر، بدون بطاقة' },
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
            SHOW_COLLAGE_ART ? (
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
            ) : (
            <article key={i} aria-hidden={i < n || i >= 2 * n || undefined} className="flex w-[82vw] max-w-[545px] shrink-0 snap-start flex-col rounded-[30px] p-3 sm:w-[60vw] lg:w-[34vw]"
              style={{ background: '#fcf8f6', boxShadow: 'inset 0 0 0 1px rgba(36,20,15,0.04)' }}>
              {/* the dreamy scene with a frosted-glass widget floating in it */}
              <div className="relative isolate flex aspect-[1.12] items-center justify-center overflow-hidden rounded-[22px]">
                <div aria-hidden className="absolute inset-0 -z-10" style={{ background: SCENES[i % n].bg }} />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={SCENES[i % n].photo} alt="" aria-hidden loading="lazy" draggable={false}
                  className="pointer-events-none absolute left-1/2 top-[6%] -z-10 h-[120%] w-auto -translate-x-1/2 select-none"
                  style={{ filter: 'blur(18px) saturate(0.5) brightness(1.25)', opacity: 0.26, mixBlendMode: 'multiply' }} />
                <div aria-hidden className="absolute inset-0 -z-10" style={{ background: 'radial-gradient(70% 60% at 50% 45%, rgba(255,255,255,0.28), transparent 70%)' }} />
                <div className="w-[74%] max-w-[330px] transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  style={{ transform: i === pos ? 'translateY(0) scale(1)' : 'translateY(6px) scale(0.95)' }}>
                  <Widget kind={i % n} w={W_COPY[lng] ?? W_COPY.en} />
                </div>
              </div>
              <div className="px-5 pb-5 pt-6">
                <h3 className="text-[19px] font-medium tracking-[-0.01em] text-[#24140f]">{card.h}</h3>
                <p className="mt-2.5 max-w-[420px] text-[15.5px] leading-[1.6] text-[#5a4a44]">{card.p}</p>
              </div>
            </article>
            )
          ))}
        </div>
      </div>
    </div>
  )
}

// ── iOS-style frosted glass widgets ─────────────────────────────────────────────
// Translucent white glass over the blurred scene, white type, solid white pills for the key bits.
const glass: React.CSSProperties = {
  background: 'linear-gradient(155deg, rgba(255,255,255,0.34) 0%, rgba(255,255,255,0.14) 100%)',
  backdropFilter: 'blur(22px) saturate(1.5)', WebkitBackdropFilter: 'blur(22px) saturate(1.5)',
  boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.55), inset 0 0 0 1px rgba(255,255,255,0.28), 0 24px 50px -20px rgba(40,30,60,0.35)',
}
const pill = 'flex items-center justify-center rounded-full bg-white text-[#1d1d1f] shadow-[0_6px_16px_-8px_rgba(0,0,0,0.25)]'
const soft = 'rounded-full bg-white/25 ring-1 ring-inset ring-white/40'

function Shell({ title, right, children }: { title: string; right?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="relative rounded-[26px] p-4 text-white [text-shadow:0_1px_10px_rgba(40,30,60,0.18)] sm:p-5" style={glass}>
      <span aria-hidden className="absolute left-1/2 top-2 h-[3px] w-7 -translate-x-1/2 rounded-full bg-white/55" />
      <div className="mt-1 flex items-center justify-between">
        <span className="text-[14px] font-medium tracking-[-0.01em] [text-shadow:0_1px_8px_rgba(0,0,0,0.08)]">{title}</span>
        {right ?? <span className={`${soft} flex h-7 w-7 items-center justify-center text-[15px] font-light`}>+</span>}
      </div>
      {children}
    </div>
  )
}

function Widget({ kind, w }: { kind: number; w: W }) {
  // 0 · a booking that came in at night
  if (kind === 0) return (
    <Shell title={w.newBooking} right={<span className="text-[11.5px] text-white/80">{w.now}</span>}>
      <div className="my-4 text-center text-[52px] font-extralight leading-none tracking-[-0.04em] tabular-nums [text-shadow:0_2px_20px_rgba(60,50,120,0.15)]">02:14</div>
      <div className="flex items-center gap-1.5">
        <span className={`${pill} h-12 w-12 shrink-0 flex-col text-[15px] font-medium leading-none`}>{w.day}</span>
        <span className={`${pill} h-12 flex-1 px-3 text-[13px] font-medium`}>{w.haircut} · €22</span>
        <span className={`${pill} h-12 w-12 shrink-0`}><Check /></span>
      </div>
    </Shell>
  )
  // 1 · the client picks a free time themselves
  if (kind === 1) {
    const times = ['10:00', '10:30', '11:00', '13:30', '14:00', '15:30']
    return (
      <Shell title={w.pick}>
        <div className="my-4 grid grid-cols-3 gap-1.5">
          {times.map(t => (
            <span key={t} className={`flex h-9 items-center justify-center rounded-full text-[12.5px] font-medium tabular-nums ${t === '13:30' ? 'bg-white text-[#1d1d1f] shadow-[0_6px_16px_-8px_rgba(0,0,0,0.25)]' : 'bg-white/20 ring-1 ring-inset ring-white/35'}`}>{t}</span>
          ))}
        </div>
        <span className={`${pill} h-11 w-full text-[13.5px] font-semibold`}>{w.book}</span>
      </Shell>
    )
  }
  // 2 · services and prices, then share the link
  if (kind === 2) {
    const rows: [string, string][] = [[w.haircut, '€22'], [w.beard, '€12'], [w.kids, '€16']]
    return (
      <Shell title={w.services}>
        <div className="my-3 divide-y divide-white/25">
          {rows.map(([a, b]) => (
            <div key={a} className="flex items-center justify-between py-2 text-[13px]">
              <span>{a}</span><span className="tabular-nums text-white/90">{b}</span>
            </div>
          ))}
        </div>
        <div className="flex items-center gap-1.5">
          <span className={`${pill} h-11 flex-1 text-[13px] font-semibold`}>{w.share}</span>
          <span className={`${pill} h-11 w-11 shrink-0`}><QR /></span>
        </div>
      </Shell>
    )
  }
  // 3 · reminder notification
  if (kind === 3) return (
    <Shell title={w.reminder} right={<span className="text-[11.5px] text-white/80">{w.now}</span>}>
      <div className="my-4 flex items-start gap-3">
        <span className={`${pill} h-10 w-10 shrink-0`}><Bell /></span>
        <p className="text-[13px] leading-[1.45] text-white">{w.remindText}</p>
      </div>
      <div className="flex items-center gap-1.5">
        <span className={`${pill} h-12 w-12 shrink-0 flex-col leading-none`}><b className="text-[16px] font-medium">1</b><small className="mt-0.5 text-[9px] text-black/45">{w.day}</small></span>
        <span className={`${pill} h-12 flex-1 text-[13px] font-semibold`}>{w.confirmed}</span>
        <span className={`${pill} h-12 w-12 shrink-0 flex-col leading-none`}><b className="text-[15px] font-medium">14</b><small className="mt-0.5 text-[9px] text-black/45">:00</small></span>
      </div>
    </Shell>
  )
  // 4 · earnings, no commission
  return (
    <Shell title={w.week}>
      <div className="my-4 text-center text-[46px] font-extralight leading-none tracking-[-0.04em] tabular-nums">€1.240</div>
      <div className="flex items-center gap-1.5">
        <span className={`${pill} h-12 w-12 shrink-0 flex-col leading-none`}><b className="text-[15px] font-medium">0%</b><small className="mt-0.5 text-[8.5px] text-black/45">{w.commission}</small></span>
        <span className={`${pill} h-12 flex-1 px-2 text-[13px] font-semibold`}>{w.yours}</span>
        <span className={`${pill} h-12 w-12 shrink-0 flex-col leading-none`}><b className="text-[15px] font-medium">€0</b><small className="mt-0.5 text-[8.5px] text-black/45">{w.fees}</small></span>
      </div>
    </Shell>
  )
}

const Check = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
)
const Bell = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8" /><path d="M10.3 20a1.94 1.94 0 0 0 3.4 0" /></svg>
)
const QR = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden><rect x="3.5" y="3.5" width="6" height="6" rx="1.2" /><rect x="14.5" y="3.5" width="6" height="6" rx="1.2" /><rect x="3.5" y="14.5" width="6" height="6" rx="1.2" /><path d="M14.5 14.5h2.5v2.5M20.5 14.5v.01M14.5 20.5h.01M17.5 20.5h3v-3" /></svg>
)
