'use client'

// "Pricing that stays flat as you grow": monthly cost of Snippr against a typical commission-based
// booking app, at six shop sizes. Two lines with price tags on every point and a green yearly
// saving under each Snippr point. Numbers are an estimate and the assumptions are printed below
// the chart. Snippr prices come from lib/legal.ts.

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { notoSerif, geistMono } from '@/lib/fonts'
import { PLAN_PRICES_EUR } from '@/lib/legal'
import type { SiteLng } from '@/lib/site-lang'

// ── the model ──
// other apps: a subscription (one person ~€19.95, teams ~€14.95 per person) plus 20% commission on
// clients who come through their marketplace, assumed to be 10% of bookings at €25 each.
const STAGES = [
  { staff: 1, bookings: 100 },
  { staff: 1, bookings: 200 },
  { staff: 3, bookings: 400 },
  { staff: 5, bookings: 800 },
  { staff: 8, bookings: 1500 },
  { staff: 12, bookings: 3000 },
]
const otherCost = (s: (typeof STAGES)[number]) => (s.staff === 1 ? 19.95 : 14.95 * s.staff) + s.bookings * 0.1 * 25 * 0.2
const snipprCost = (s: (typeof STAGES)[number]) =>
  s.staff === 1 ? PLAN_PRICES_EUR.solo.monthly : s.staff <= 5 ? PLAN_PRICES_EUR.salon.monthly : PLAN_PRICES_EUR.pro.monthly

type Copy = {
  eyebrow: string; title: string; sub1: string; sub2: string; button: string
  legend: string; ours: string; others: string; perMonth: string; save: string; perYear: string
  people: (n: number) => string; bookings: (n: number) => string
  bottomT: string; bottom1: string; bottom2: string; note: string; scroll: string
}
const fmt = (lng: SiteLng, n: number, dec = 0) => n.toLocaleString(lng === 'ar' ? 'ar-u-nu-latn' : lng === 'en' ? 'en-GB' : lng, { minimumFractionDigits: dec, maximumFractionDigits: dec })

const COPY: Record<SiteLng, Copy> = {
  en: {
    eyebrow: 'One fixed price', title: 'Pricing that stays flat as you grow',
    sub1: 'You pay one price for your plan.', sub2: 'No commission on bookings, however busy your shop gets.', button: 'Pricing',
    legend: 'Monthly cost by shop size', ours: 'Snippr', others: 'Commission-based apps', perMonth: '/mo', save: 'Save', perYear: '/yr',
    people: n => (n === 1 ? '1 barber' : `${n} people`), bookings: n => `~${n.toLocaleString('en-GB')} bookings/mo`,
    bottomT: 'Keep more as you grow.', bottom1: 'Commission grows with every booking, so busy shops pay the most.', bottom2: 'With Snippr a booking never costs extra. You only change plan when your team grows.',
    note: 'Estimate. Other apps: a subscription (about €19.95 for one person, €14.95 per person in a team) plus 20% commission on clients from their marketplace, assumed to be 10% of bookings at €25. Card fees not included. Prices excl. VAT.',
    scroll: 'Swipe to see more →',
  },
  nl: {
    eyebrow: 'Eén vaste prijs', title: 'Een prijs die gelijk blijft terwijl je groeit',
    sub1: 'Je betaalt één prijs voor je abonnement.', sub2: 'Geen commissie op boekingen, hoe druk je zaak ook wordt.', button: 'Prijzen',
    legend: 'Kosten per maand naar grootte', ours: 'Snippr', others: 'Apps met commissie', perMonth: '/mnd', save: 'Bespaar', perYear: '/jr',
    people: n => (n === 1 ? '1 kapper' : `${n} mensen`), bookings: n => `~${n.toLocaleString('nl')} boekingen/mnd`,
    bottomT: 'Hou meer over terwijl je groeit.', bottom1: 'Commissie groeit met elke boeking, dus drukke zaken betalen het meest.', bottom2: 'Met Snippr kost een boeking nooit extra. Je wisselt alleen van abonnement als je team groeit.',
    note: 'Schatting. Andere apps: een abonnement (ongeveer €19,95 voor één persoon, €14,95 per persoon in een team) plus 20% commissie op klanten via hun marktplaats, aangenomen 10% van de boekingen à €25. Zonder kaartkosten. Prijzen excl. btw.',
    scroll: 'Veeg voor meer →',
  },
  de: {
    eyebrow: 'Ein fester Preis', title: 'Ein Preis, der gleich bleibt, während du wächst',
    sub1: 'Du zahlst einen Preis für deinen Tarif.', sub2: 'Keine Provision auf Buchungen, egal wie voll dein Laden wird.', button: 'Preise',
    legend: 'Kosten pro Monat nach Größe', ours: 'Snippr', others: 'Apps mit Provision', perMonth: '/Mon.', save: 'Spare', perYear: '/J.',
    people: n => (n === 1 ? '1 Barbier' : `${n} Personen`), bookings: n => `~${n.toLocaleString('de')} Buchungen/Mon.`,
    bottomT: 'Behalte mehr, während du wächst.', bottom1: 'Provision wächst mit jeder Buchung, volle Läden zahlen also am meisten.', bottom2: 'Mit Snippr kostet eine Buchung nie extra. Du wechselst den Tarif nur, wenn dein Team wächst.',
    note: 'Schätzung. Andere Apps: ein Abo (etwa 19,95 € für eine Person, 14,95 € pro Person im Team) plus 20 % Provision auf Kunden über ihren Marktplatz, angenommen 10 % der Buchungen zu 25 €. Ohne Kartengebühren. Preise zzgl. MwSt.',
    scroll: 'Wischen für mehr →',
  },
  tr: {
    eyebrow: 'Tek, sabit fiyat', title: 'Büyüdükçe değişmeyen fiyat',
    sub1: 'Planın için tek bir fiyat ödersin.', sub2: 'Dükkânın ne kadar yoğun olursa olsun randevulardan komisyon yok.', button: 'Fiyatlar',
    legend: 'Dükkân büyüklüğüne göre aylık maliyet', ours: 'Snippr', others: 'Komisyonlu uygulamalar', perMonth: '/ay', save: 'Tasarruf', perYear: '/yıl',
    people: n => (n === 1 ? '1 berber' : `${n} kişi`), bookings: n => `~${n.toLocaleString('tr')} randevu/ay`,
    bottomT: 'Büyüdükçe cebinde daha çok kalsın.', bottom1: 'Komisyon her randevuyla büyür, yani en yoğun dükkânlar en çok öder.', bottom2: 'Snippr’da hiçbir randevu ekstra ücret getirmez. Planı sadece ekibin büyüyünce değiştirirsin.',
    note: 'Tahmindir. Diğer uygulamalar: abonelik (tek kişi yaklaşık €19,95, ekipte kişi başı €14,95) artı pazar yerinden gelen müşterilerden %20 komisyon; bunların randevuların %10’u ve ortalama €25 olduğu varsayıldı. Kart ücretleri dahil değil. Fiyatlar KDV hariç.',
    scroll: 'Daha fazlası için kaydır →',
  },
  ar: {
    eyebrow: 'سعر ثابت واحد', title: 'سعر يبقى ثابتًا بينما تكبر',
    sub1: 'تدفع سعرًا واحدًا لخطتك.', sub2: 'بدون عمولة على الحجوزات مهما ازدحم محلك.', button: 'الأسعار',
    legend: 'التكلفة الشهرية حسب حجم المحل', ours: 'Snippr', others: 'تطبيقات بالعمولة', perMonth: '/شهر', save: 'وفّر', perYear: '/سنة',
    people: n => (n === 1 ? 'حلاق واحد' : `${n} أشخاص`), bookings: n => `~${n.toLocaleString('ar-u-nu-latn')} حجز/شهر`,
    bottomT: 'احتفظ بالمزيد بينما تكبر.', bottom1: 'العمولة تزيد مع كل حجز، لذلك تدفع المحلات المزدحمة أكثر.', bottom2: 'مع Snippr لا يكلّف أي حجز شيئًا إضافيًا. تغيّر خطتك فقط عندما يكبر فريقك.',
    note: 'تقدير. التطبيقات الأخرى: اشتراك (حوالي 19.95€ لشخص واحد و14.95€ لكل شخص في فريق) مع عمولة 20٪ على العملاء القادمين من سوقها، بافتراض أنهم 10٪ من الحجوزات بمتوسط 25€. بدون رسوم البطاقات. الأسعار بدون ضريبة.',
    scroll: '← اسحب لرؤية المزيد',
  },
}

const PURPLE = '#6f63f0', GREY = '#9a9aa3', LINE = '#e6e6ea'

// the chart, drawn at its real pixel width
function Chart({ lng, c }: { lng: SiteLng; c: Copy }) {
  const box = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(1100)
  useEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setW(Math.max(860, Math.round(e.contentRect.width))))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const H = 420, top = 34, bottom = 46
  const plotH = H - top - bottom
  const others = STAGES.map(otherCost), ours = STAGES.map(snipprCost)
  // log scale so both lines and all tags stay readable
  const lo = Math.log(8), hi = Math.log(2600)
  const y = (v: number) => top + plotH - ((Math.log(v) - lo) / (hi - lo)) * plotH
  const colW = w / (STAGES.length + 0.6)
  const x = (i: number) => colW * (i + 0.95)
  const eur = (v: number, dec = 0) => `€${fmt(lng, v, dec)}`
  const path = (vals: number[]) => {
    const pts = vals.map((v, i) => [x(i), y(v)] as const)
    const first = [0, y(vals[0]) + (y(vals[0]) - y(vals[1])) * 0.9] as const
    const last = [w, y(vals[vals.length - 1]) - (y(vals[vals.length - 2]) - y(vals[vals.length - 1])) * 0.55] as const
    return [first, ...pts, last].map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ')
  }

  return (
    <div ref={box} className="relative w-full" style={{ minWidth: 860 }}>
      <svg width={w} height={H} className="block" aria-hidden>
        {/* columns */}
        {STAGES.map((_, i) => <line key={i} x1={x(i)} x2={x(i)} y1={0} y2={H - bottom} stroke={LINE} />)}
        <line x1={0} x2={w} y1={H - bottom} y2={H - bottom} stroke={LINE} />
        {/* lines */}
        <path d={path(others)} fill="none" stroke={GREY} strokeWidth={1.4} />
        <path d={path(ours)} fill="none" stroke={PURPLE} strokeWidth={1.6} />
        {/* markers */}
        {others.map((v, i) => <rect key={`o${i}`} x={x(i) - 4.5} y={y(v) - 4.5} width={9} height={9} rx={2} fill="#fff" stroke={GREY} strokeWidth={1.3} />)}
        {ours.map((v, i) => <rect key={`s${i}`} x={x(i) - 4.5} y={y(v) - 4.5} width={9} height={9} rx={2} fill="#a49cf7" stroke={PURPLE} strokeWidth={1.3} />)}
      </svg>

      {/* price tags (HTML so text is crisp and translatable) */}
      {STAGES.map((s, i) => {
        const o = others[i], u = ours[i], saving = (o - u) * 12
        return (
          <div key={i}>
            <div className="absolute -translate-x-full rounded-[5px] border border-[#dedee3] bg-white px-2 py-[3px] text-[11.5px] whitespace-nowrap text-[#55555c] shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
              style={{ left: x(i) - 8, top: y(o) - 30 }}>~{eur(o)}{c.perMonth}</div>
            <div className="absolute -translate-x-full overflow-hidden rounded-[5px] border border-[#dedee3] bg-white text-[11.5px] whitespace-nowrap shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
              style={{ left: x(i) - 8, top: y(u) - 50 }}>
              <div className="px-2 py-[3px] text-[#2b2b30]">{eur(u, 2)}{c.perMonth}</div>
              <div className="bg-[#dff5c2] px-2 py-[3px] text-[#2f5a12]">{c.save}: ~{eur(Math.round(saving / 10) * 10)}{c.perYear}</div>
            </div>
            <div className="absolute -translate-x-1/2 text-center text-[11.5px] leading-[1.35] text-[#55555c]" style={{ left: x(i), top: H - bottom + 10, width: colW }}>
              <div>{c.people(s.staff)}</div>
              <div className="text-[#8a8a92]">{c.bookings(s.bookings)}</div>
            </div>
          </div>
        )
      })}

      {/* legend */}
      <div className="absolute top-4 left-4 rounded-[6px] border border-[#dedee3] bg-white px-3 py-2.5 text-[12px] text-[#2b2b30] shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
        <div className="mb-1.5 font-medium">{c.legend}</div>
        <div className="flex items-center gap-2"><span className="h-3 w-3 rounded-[2px] border border-[#6f63f0] bg-[#a49cf7]" />{c.ours}</div>
        <div className="mt-1 flex items-center gap-2"><span className="h-3 w-3 rounded-[2px] border border-[#9a9aa3] bg-white" />{c.others}</div>
      </div>
    </div>
  )
}

export default function PricingGrowth({ lng }: { lng: SiteLng }) {
  const c = COPY[lng]
  return (
    <div role="region" aria-label={c.title} dir={lng === 'ar' ? 'rtl' : 'ltr'} className="w-full px-4 py-20 sm:px-6" style={{ background: 'transparent' }}>
      <div className="mx-auto max-w-[1180px] overflow-hidden rounded-[2px] border border-[#e3e3e8] bg-white text-[#1d1d1f]" style={{ fontFamily: 'var(--font-geist-sans), "Segoe UI", system-ui, sans-serif' }}>
        {/* heading */}
        <div className="px-6 pt-14 pb-10 text-center">
          <div className={`${geistMono.className} text-[12px] tracking-[0.16em] text-[#6f63f0] uppercase`}>{c.eyebrow}</div>
          <div className={`${notoSerif.className} mt-4 text-[clamp(28px,3.6vw,40px)] leading-[1.15] tracking-[-0.01em]`} style={{ fontWeight: 400, textWrap: 'balance' }}>{c.title}</div>
          <div className="mt-4 text-[15.5px] leading-relaxed text-[#3a3a3f]">{c.sub1}<br />{c.sub2}</div>
          <Link href="/pricing" className={`${geistMono.className} pd-btn mt-6 inline-flex items-center gap-1.5 rounded-[7px] border border-[#cfcbfb] bg-white px-3.5 py-1.5 text-[12.5px] tracking-[0.1em] text-[#5b50e6] uppercase transition hover:bg-[#f4f3ff]`}>
            {c.button} <span aria-hidden>↗</span>
          </Link>
        </div>

        {/* chart: edge to edge, scrolls sideways on small screens */}
        <div className="border-t border-[#ececf0]" dir="ltr">
          <div className="overflow-x-auto"><Chart lng={lng} c={c} /></div>
          <div className="px-6 pt-1 text-[12px] text-[#8a8a92] sm:hidden" dir={lng === 'ar' ? 'rtl' : 'ltr'}>{c.scroll}</div>
        </div>

        {/* takeaway */}
        <div className="border-t border-[#ececf0] px-6 py-8 sm:px-10">
          <div className="text-[15px] font-semibold">{c.bottomT}</div>
          <div className="mt-2 text-[14px] leading-relaxed text-[#6e6e73]">{c.bottom1}<br />{c.bottom2}</div>
          <div className="mt-5 max-w-[860px] text-[11.5px] leading-relaxed text-[#9a9aa3]">{c.note}</div>
        </div>
      </div>
    </div>
  )
}
