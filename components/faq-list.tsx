'use client'

// Homepage FAQ: a big heading with a short intro on the left, a numbered accordion on the right
// (thin rules, mono numbers, a plus that turns into a red cross when open). One answer open at a time.
import { useState } from 'react'
import Link from 'next/link'
import { AnimatePresence, motion } from 'framer-motion'

export type FaqItem = { q: string; a: string }

const TEXT = {
  en: { title: ['Frequent', 'questions.'], intro: 'What barbers often ask before they start. Anything else? Ask us directly.', all: 'All questions' },
  tr: { title: ['Sık sorulan', 'sorular.'], intro: 'Berberlerin başlamadan önce en çok sorduğu şeyler. Başka bir sorunuz mu var? Bize direkt sorun.', all: 'Tüm sorular' },
  nl: { title: ['Veelgestelde', 'vragen.'], intro: 'Wat kappers vaak vragen voordat ze beginnen. Nog iets anders? Vraag het ons gewoon.', all: 'Alle vragen' },
  de: { title: ['Häufige', 'Fragen.'], intro: 'Was Friseure oft fragen, bevor sie starten. Noch etwas? Frag uns direkt.', all: 'Alle Fragen' },
  ar: { title: ['أسئلة', 'شائعة.'], intro: 'ما يسأله الحلاقون عادةً قبل أن يبدأوا. عندك سؤال آخر؟ اسألنا مباشرة.', all: 'كل الأسئلة' },
} as const

export default function FaqList({ items, lng }: { items: FaqItem[]; lng: keyof typeof TEXT }) {
  const t = TEXT[lng] ?? TEXT.en
  const [open, setOpen] = useState<number | null>(0)

  return (
    <div role="region" aria-label={t.title.join(' ')} className="px-6 py-28 md:px-12 lg:py-36">
      <div className="mx-auto grid max-w-[1640px] gap-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,11fr)] lg:gap-24 xl:px-[4vw]">
        {/* left: heading + intro */}
        <div>
          <h2 className="font-medium text-[#111]" style={{ fontSize: 'clamp(44px, 5.4vw, 80px)', lineHeight: 0.98, letterSpacing: '-0.055em' }}>
            {t.title[0]}<br />{t.title[1]}
          </h2>
          <p className="mt-9 max-w-[460px] text-[19px] leading-[1.75] text-[#5b5b5f] md:text-[22px]" style={{ letterSpacing: '0.005em' }}>
            {t.intro}
          </p>
          <Link href="/faq" className="group mt-8 inline-flex items-center gap-2 text-[15px] font-medium text-[#111]">
            <span className="border-b border-[#111]/25 pb-0.5 transition-colors group-hover:border-[#111]">{t.all}</span>
            <span aria-hidden className="transition-transform group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1">→</span>
          </Link>
        </div>

        {/* right: numbered accordion */}
        <div className="border-t border-[#111]/12">
          {items.map((item, i) => {
            const on = open === i
            const id = `faq-a-${i}`
            return (
              <div key={item.q} className="border-b border-[#111]/12">
                <button
                  type="button"
                  aria-expanded={on}
                  aria-controls={id}
                  onClick={() => setOpen(on ? null : i)}
                  className="group flex w-full items-center gap-5 py-7 text-start md:gap-10 md:py-9"
                >
                  <span className="w-7 shrink-0 font-mono text-[13px] tabular-nums text-[#8a8a8e]">{String(i + 1).padStart(2, '0')}</span>
                  <span className="flex-1 text-[19px] font-medium leading-snug tracking-[-0.015em] text-[#111] transition-opacity group-hover:opacity-70 md:text-[26px]">
                    {item.q}
                  </span>
                  {/* plus → red cross */}
                  <span aria-hidden className="relative h-5 w-5 shrink-0 transition-transform duration-300 ease-out" style={{ transform: on ? 'rotate(45deg)' : 'none' }}>
                    <span className="absolute left-0 top-1/2 h-[1.5px] w-full -translate-y-1/2 transition-colors duration-300" style={{ background: on ? '#e5484d' : '#111' }} />
                    <span className="absolute left-1/2 top-0 h-full w-[1.5px] -translate-x-1/2 transition-colors duration-300" style={{ background: on ? '#e5484d' : '#111' }} />
                  </span>
                </button>
                <AnimatePresence initial={false}>
                  {on && (
                    <motion.div
                      id={id}
                      key="a"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <p className="max-w-[820px] pb-10 ps-12 pe-10 text-[16px] leading-[1.95] text-[#5b5b5f] md:ps-[4.25rem] md:text-[18px]">
                        {item.a}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
