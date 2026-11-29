'use client'

// Hidden preview (not linked, not indexed): three new designs for the four "how it works" cards,
// so the owner can pick one before it replaces the cards on the homepage.

import { createContext, useContext } from 'react'
import { Bell, Check, MapPin, Mail, QrCode, TrendingUp } from 'lucide-react'
import { COPY } from '@/components/feature-accordion'
import { useSiteLng } from '@/lib/use-site-lng'

type Card = { title: string; desc: string; steps: [string, string, string] }

// words inside the little product pictures, per language
const MINI = {
  en: { now: 'now', newB: 'New booking · Sat 14:30', who: 'Haircut · Ali', ok: 'Confirmed', date: 'Sat 6 Dec · 14:30', addr: 'Kerkstraat 12, Assen' },
  nl: { now: 'nu', newB: 'Nieuwe afspraak · za 14:30', who: 'Knippen · Ali', ok: 'Bevestigd', date: 'za 6 dec · 14:30', addr: 'Kerkstraat 12, Assen' },
  de: { now: 'jetzt', newB: 'Neuer Termin · Sa 14:30', who: 'Haarschnitt · Ali', ok: 'Bestätigt', date: 'Sa 6. Dez · 14:30', addr: 'Kerkstraat 12, Assen' },
  tr: { now: 'şimdi', newB: 'Yeni randevu · Cmt 14:30', who: 'Saç kesimi · Ali', ok: 'Onaylandı', date: 'Cmt 6 Ara · 14:30', addr: 'Kerkstraat 12, Assen' },
  ar: { now: 'الآن', newB: 'حجز جديد · السبت 14:30', who: 'قص شعر · علي', ok: 'تم التأكيد', date: 'السبت 6 ديسمبر · 14:30', addr: 'Kerkstraat 12, Assen' },
}
const MiniCtx = createContext(MINI.en)

// ── small product pictures, one per card ──
const Slots = ({ dark }: { dark?: boolean }) => (
  <div className="grid grid-cols-3 gap-1.5">
    {['10:00', '11:30', '13:00', '14:30', '15:00', '16:30'].map(t => (
      <span key={t} className="rounded-[10px] py-2 text-center text-[13px] font-semibold"
        style={t === '14:30' ? { background: dark ? '#f3e7d6' : '#1d1d1f', color: dark ? '#2b211d' : '#fff' } : { background: dark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.7)', color: dark ? 'rgba(255,255,255,0.75)' : '#3a3a3c' }}>{t}</span>
    ))}
  </div>
)
const Notice = () => { const M = useContext(MiniCtx); return (
  <div className="rounded-[16px] bg-white/85 p-3.5 shadow-[0_10px_30px_-14px_rgba(30,60,110,0.45)]">
    <div className="flex items-center gap-2 text-[11.5px] text-[#6e6e73]"><span className="flex h-5 w-5 items-center justify-center rounded-[6px] bg-[#1d1d1f] text-white"><Bell size={11} /></span>Snippr · {M.now}</div>
    <div className="mt-1.5 text-[14px] font-semibold text-[#1d1d1f]">{M.newB}</div>
    <div className="text-[12.5px] text-[#6e6e73]">{M.who}</div>
  </div>
) }
const Ticket = () => { const M = useContext(MiniCtx); return (
  <div className="rounded-[16px] bg-white/90 p-4 shadow-[0_10px_30px_-14px_rgba(140,40,70,0.4)]">
    <div className="flex items-center justify-between text-[12px] text-[#6e6e73]"><span className="flex items-center gap-1.5"><Mail size={13} /> {M.ok}</span><Check size={15} className="text-[#248a3d]" /></div>
    <div className="mt-2 text-[22px] font-bold tracking-[-0.02em] text-[#1d1d1f]">{M.date}</div>
    <div className="mt-1 flex items-center gap-1.5 text-[12.5px] text-[#6e6e73]"><MapPin size={13} /> {M.addr}</div>
  </div>
) }
const Growth = () => (
  <div className="flex items-end gap-3">
    <div className="flex h-[92px] flex-1 items-end gap-1.5">
      {[28, 38, 34, 52, 60, 74, 92].map((h, i) => <span key={i} className="flex-1 rounded-t-[6px]" style={{ height: `${h}%`, background: i === 6 ? '#2f5d3a' : 'rgba(47,93,58,0.35)' }} />)}
    </div>
    <span className="flex h-[64px] w-[64px] items-center justify-center rounded-[14px] bg-white/85 text-[#1d1d1f]"><QrCode size={34} /></span>
  </div>
)
const PICS = [(d?: boolean) => <Slots dark={d} />, () => <Notice />, () => <Ticket />, () => <Growth />]

// ── option 1: every card its own colour, picture at the bottom ──
const C1 = [
  { bg: '#2b211d', fg: '#f6efe6', sub: 'rgba(246,239,230,0.7)', dark: true },
  { bg: 'linear-gradient(160deg,#dfeaf8,#c4d8f2)', fg: '#16233a', sub: '#3d4b63' },
  { bg: 'linear-gradient(160deg,#f8e3e7,#f0cbd3)', fg: '#3a1621', sub: '#6b4652' },
  { bg: 'linear-gradient(160deg,#e3eedc,#cfe2c6)', fg: '#18301d', sub: '#45594a' },
]
function Option1({ cards }: { cards: Card[] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((c, i) => (
        <div key={i} className="flex min-h-[380px] flex-col rounded-[26px] p-6" style={{ background: C1[i].bg, color: C1[i].fg }}>
          <div className="text-[13px] font-semibold opacity-60">{i + 1} / 4</div>
          <div className="mt-2 text-[26px] font-semibold tracking-[-0.02em]">{c.title}</div>
          <p className="mt-2 text-[14.5px] leading-relaxed" style={{ color: C1[i].sub }}>{c.desc}</p>
          <div className="mt-auto pt-6">{PICS[i](C1[i].dark)}</div>
        </div>
      ))}
    </div>
  )
}

// ── option 2: white cards, a coloured picture panel on top, steps below ──
const C2 = ['#efe3d3', '#dbe7f6', '#f6dde3', '#dceadb']
function Option2({ cards }: { cards: Card[] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((c, i) => (
        <div key={i} className="overflow-hidden rounded-[26px] border border-black/[0.06] bg-white">
          <div className="flex h-[170px] items-center px-5" style={{ background: C2[i] }}><div className="w-full">{PICS[i]()}</div></div>
          <div className="p-6">
            <div className="text-[22px] font-semibold tracking-[-0.02em] text-[#1d1d1f]">{c.title}</div>
            <p className="mt-1.5 text-[14px] leading-relaxed text-[#6e6e73]">{c.desc}</p>
            <ul className="mt-4 flex flex-col gap-2">
              {c.steps.map(s => <li key={s} className="flex items-start gap-2 text-[13.5px] text-[#3a3a3c]"><Check size={15} className="mt-0.5 flex-none text-[#248a3d]" />{s}</li>)}
            </ul>
          </div>
        </div>
      ))}
    </div>
  )
}

// ── option 3: bento, the booking card big and dark, the others smaller and coloured ──
function Option3({ cards }: { cards: Card[] }) {
  return (
    <div className="grid gap-4 lg:grid-cols-3 lg:grid-rows-2">
      <div className="flex flex-col rounded-[28px] bg-[#1d1d1f] p-8 text-white lg:row-span-2">
        <div className="text-[34px] font-semibold tracking-[-0.03em]">{cards[0].title}</div>
        <p className="mt-3 max-w-[340px] text-[16px] leading-relaxed text-white/70">{cards[0].desc}</p>
        <div className="mt-auto pt-10"><Slots dark /></div>
        <div className="mt-5 flex flex-col gap-2">{cards[0].steps.map(s => <div key={s} className="flex items-center gap-2 text-[14px] text-white/80"><Check size={15} className="text-[#7fd49a]" />{s}</div>)}</div>
      </div>
      {cards.slice(1).map((c, j) => {
        const i = j + 1
        return (
          <div key={i} className={`flex flex-col rounded-[28px] p-7 ${i === 3 ? 'lg:col-span-2' : ''}`} style={{ background: ['', '#dbe7f6', '#f6dde3', '#dceadb'][i] }}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-[24px] font-semibold tracking-[-0.02em] text-[#1d1d1f]">{c.title}</div>
                <p className="mt-1.5 max-w-[300px] text-[14.5px] leading-relaxed text-[#4b4b50]">{c.desc}</p>
              </div>
              {i === 3 && <TrendingUp className="text-[#2f5d3a]" />}
            </div>
            <div className="mt-6">{PICS[i]()}</div>
          </div>
        )
      })}
    </div>
  )
}

export default function CardsPreview() {
  const lng = useSiteLng()
  const cards = COPY[lng].cards as Card[]
  const block = (n: number, name: string, el: React.ReactNode) => (
    <section className="mt-14">
      <div className="mb-5 flex items-baseline gap-3"><span className="rounded-full bg-[#1d1d1f] px-3 py-1 text-[13px] font-bold text-white">{n}</span><span className="text-[20px] font-semibold text-[#1d1d1f]">{name}</span></div>
      {el}
    </section>
  )
  return (
    <MiniCtx.Provider value={MINI[lng]}>
    <main className="min-h-screen bg-[#f3eee7] px-4 py-12 sm:px-8" style={{ colorScheme: 'light' }}>
      <meta name="robots" content="noindex, nofollow" />
      <div className="mx-auto max-w-[1240px]">
        <h1 className="text-[32px] font-semibold tracking-[-0.02em] text-[#1d1d1f]">Kart tasarımı seçenekleri</h1>
        <p className="mt-2 max-w-[640px] text-[16px] text-[#6e6e73]">Ana sayfadaki dört kart için üç seçenek. Beğendiğinin numarasını yaz, onu ana sayfaya koyarım. (Bu sayfa gizli, Google’da çıkmaz.)</p>
        {block(1, 'Her kart kendi renginde, altta küçük ekran', <Option1 cards={cards} />)}
        {block(2, 'Beyaz kart, üstte renkli resim, altta adımlar', <Option2 cards={cards} />)}
        {block(3, 'Bento: randevu büyük ve koyu, diğerleri renkli', <Option3 cards={cards} />)}
      </div>
    </main>
    </MiniCtx.Provider>
  )
}
