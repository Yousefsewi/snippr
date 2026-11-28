'use client'

// The homepage's last call to action: a light grey band with a waving chrome ribbon behind a
// frosted-glass card (small icon, headline, black button, log-in link). A div, not a <section>,
// so the homepage's global section styles (globals.css) leave its colours alone.

import Link from 'next/link'
import dynamic from 'next/dynamic'
import { CalendarCheck } from 'lucide-react'
import { TRIAL_DAYS } from '@/lib/legal'
import type { SiteLng } from '@/lib/site-lang'

const SilkRibbon = dynamic(() => import('@/components/silk-ribbon'), { ssr: false })

const COPY: Record<SiteLng, { title: string; cta: string; have: string; login: string }> = {
  en: { title: 'Fill every chair, without picking up the phone', cta: `Try ${TRIAL_DAYS} days free`, have: 'Already have an account?', login: 'Log in' },
  nl: { title: 'Elke stoel vol, zonder de telefoon op te nemen', cta: `${TRIAL_DAYS} dagen gratis proberen`, have: 'Heb je al een account?', login: 'Inloggen' },
  de: { title: 'Jeder Stuhl besetzt, ohne ans Telefon zu gehen', cta: `${TRIAL_DAYS} Tage kostenlos testen`, have: 'Schon ein Konto?', login: 'Anmelden' },
  tr: { title: 'Telefonu açmadan her koltuğu doldur', cta: `${TRIAL_DAYS} gün ücretsiz dene`, have: 'Zaten hesabın var mı?', login: 'Giriş yap' },
  ar: { title: 'املأ كل كرسي دون أن ترد على الهاتف', cta: `جرّب ${TRIAL_DAYS} يومًا مجانًا`, have: 'لديك حساب بالفعل؟', login: 'تسجيل الدخول' },
}

export default function FinalCta({ lng }: { lng: SiteLng }) {
  const c = COPY[lng]
  return (
    <div role="region" aria-label={c.title} dir={lng === 'ar' ? 'rtl' : 'ltr'} className="relative w-full overflow-hidden" style={{ background: '#dcdcdc', minHeight: 'min(860px, 92vh)' }}>
      <SilkRibbon className="absolute inset-0" />
      <div className="relative z-10 flex min-h-[min(860px,92vh)] items-center justify-center px-5 py-24">
        <div className="w-full max-w-[360px] rounded-[22px] px-9 py-12 text-center"
          style={{ background: 'rgba(225,225,225,0.55)', backdropFilter: 'blur(22px) saturate(140%)', WebkitBackdropFilter: 'blur(22px) saturate(140%)', border: '1px solid rgba(255,255,255,0.6)', boxShadow: '0 30px 70px -30px rgba(0,0,0,0.35)' }}>
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-[14px] bg-[#ececec]" style={{ boxShadow: '0 1px 0 rgba(255,255,255,0.9) inset, 0 6px 16px -8px rgba(0,0,0,0.35)' }}>
            <CalendarCheck size={24} strokeWidth={2.2} className="text-[#111]" />
          </div>
          <div className="mt-8 text-[22px] leading-[1.3] tracking-[-0.01em] text-[#111]" style={{ fontWeight: 500, textWrap: 'balance' }}>{c.title}</div>
          <Link href="/register" className="pd-btn mt-9 flex h-12 w-full items-center justify-center rounded-full bg-black text-[13px] font-bold uppercase tracking-[0.06em] text-white transition hover:bg-[#222]">
            {c.cta}
          </Link>
          <div className="mt-4 text-[12.5px] text-[#555]">
            {c.have} <Link href="/login" className="text-[#111] underline underline-offset-2">{c.login}</Link>
          </div>
        </div>
      </div>
    </div>
  )
}
