'use client'

// Dashboard → Invite a barber (lib/referral.ts): your invite link, how many barbers joined
// with it, and the rewards: 1 free month per barber, lifetime 50% off after REF_GOAL of them.
import { useEffect, useState, useSyncExternalStore } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { Check, Copy, Gift, Share2, Sparkles, UserPlus, Scissors, MailCheck } from 'lucide-react'
import { FaWhatsapp } from 'react-icons/fa6'
import { supabase } from '@/lib/supabase'
import { SITE_URL } from '@/lib/site-url'
import { useLang } from '@/lib/i18n'
import { REF_GOAL, REF_DISCOUNT } from '@/lib/referral'

const noop = () => () => {}
type Lng = 'en' | 'tr' | 'nl' | 'de' | 'ar'
const T: Record<Lng, {
  title: string; sub: string; heroKicker: string; heroBig: string; heroSmall: string
  progress: (n: number) => string; left: (n: number) => string; done: string
  linkTitle: string; copy: string; copied: string; whatsapp: string; share: string
  r1t: string; r1d: string; r2t: string; r2d: string; earned: (n: number) => string
  howTitle: string; steps: [string, string][]; pending: (n: number) => string; note: string
  message: (link: string) => string; loading: string; error: string
}> = {
  tr: {
    title: 'Arkadaşını davet et', sub: 'Tanıdığın berberlere Snippr’ı öner, ikiniz de kazanın.',
    heroKicker: 'Davet ödülü', heroBig: `Ömür boyu %${REF_DISCOUNT} indirim`, heroSmall: `${REF_GOAL} berber davet et, Snippr sana hep yarı fiyatına.`,
    progress: n => `${n} / ${REF_GOAL} berber katıldı`, left: n => `Ömür boyu indirime ${n} berber kaldı`, done: `Tebrikler! Ömür boyu %${REF_DISCOUNT} indirimi kazandın.`,
    linkTitle: 'Davet linkin', copy: 'Kopyala', copied: 'Kopyalandı', whatsapp: 'WhatsApp’ta gönder', share: 'Paylaş',
    r1t: 'Her berber için 1 ay hediye', r1d: 'Linkinle katılan her berber sana 1 ay ücretsiz kazandırır.',
    r2t: `${REF_GOAL} berberde ömür boyu %${REF_DISCOUNT}`, r2d: `${REF_GOAL}. berber katıldığında aboneliğin ömür boyu yarı fiyatına olur.`,
    earned: n => `${n} ay hediye kazandın`,
    howTitle: 'Nasıl çalışır?',
    steps: [['Linkini gönder', 'WhatsApp’tan, Instagram’dan ya da yüz yüze paylaş.'], ['Arkadaşın kaydolur', 'Linkine tıklayıp ücretsiz hesap açar.'], ['E-postasını onaylar', 'Onaylayınca burada sayılır, ödülün hesabına yazılır.']],
    pending: n => `${n} berber kaydoldu ama henüz e-postasını onaylamadı.`,
    note: 'Snippr şu an erken erişimde ve tamamen ücretsiz. Ödüllerin kaydedilir ve ödemeler açıldığında otomatik olarak uygulanır.',
    message: link => `Selam! Ben randevularımı Snippr ile alıyorum: müşteriler linkten kendileri randevu alıyor, telefonla uğraşmıyorum. Şu an ücretsiz, sen de dene: ${link}`,
    loading: 'Yükleniyor…', error: 'Davet bilgileri yüklenemedi. Sayfayı yenile.',
  },
  en: {
    title: 'Invite a barber', sub: 'Recommend Snippr to barbers you know, and you both win.',
    heroKicker: 'Invite reward', heroBig: `${REF_DISCOUNT}% off for life`, heroSmall: `Invite ${REF_GOAL} barbers and Snippr is half price for you, forever.`,
    progress: n => `${n} of ${REF_GOAL} barbers joined`, left: n => `${n} more to go for the lifetime discount`, done: `Congratulations! You’ve earned ${REF_DISCOUNT}% off for life.`,
    linkTitle: 'Your invite link', copy: 'Copy', copied: 'Copied', whatsapp: 'Send on WhatsApp', share: 'Share',
    r1t: '1 free month per barber', r1d: 'Every barber who joins with your link earns you a free month.',
    r2t: `${REF_DISCOUNT}% for life at ${REF_GOAL} barbers`, r2d: `When barber number ${REF_GOAL} joins, your plan is half price for life.`,
    earned: n => (n === 1 ? '1 free month earned' : `${n} free months earned`),
    howTitle: 'How it works',
    steps: [['Send your link', 'On WhatsApp, Instagram or face to face.'], ['Your friend signs up', 'They tap your link and open a free account.'], ['They confirm their email', 'Then they count here and your reward is saved.']],
    pending: n => (n === 1 ? '1 barber signed up but hasn’t confirmed their email yet.' : `${n} barbers signed up but haven’t confirmed their email yet.`),
    note: 'Snippr is in early access and completely free right now. Your rewards are saved and applied automatically once payments open.',
    message: link => `Hey! I take my bookings with Snippr: clients book themselves through a link, no more phone calls. It’s free right now, give it a try: ${link}`,
    loading: 'Loading…', error: 'Couldn’t load your invites. Refresh the page.',
  },
  nl: {
    title: 'Nodig een kapper uit', sub: 'Raad Snippr aan bij kappers die je kent, en jullie winnen allebei.',
    heroKicker: 'Uitnodigingsbeloning', heroBig: `Levenslang ${REF_DISCOUNT}% korting`, heroSmall: `Nodig ${REF_GOAL} kappers uit en Snippr is voor altijd half geld.`,
    progress: n => `${n} van ${REF_GOAL} kappers doen mee`, left: n => `Nog ${n} voor de levenslange korting`, done: `Gefeliciteerd! Je hebt levenslang ${REF_DISCOUNT}% korting verdiend.`,
    linkTitle: 'Jouw uitnodigingslink', copy: 'Kopiëren', copied: 'Gekopieerd', whatsapp: 'Via WhatsApp sturen', share: 'Delen',
    r1t: '1 gratis maand per kapper', r1d: 'Elke kapper die via jouw link meedoet, levert jou een gratis maand op.',
    r2t: `Levenslang ${REF_DISCOUNT}% bij ${REF_GOAL} kappers`, r2d: `Als kapper nummer ${REF_GOAL} meedoet, betaal je voor altijd de helft.`,
    earned: n => (n === 1 ? '1 gratis maand verdiend' : `${n} gratis maanden verdiend`),
    howTitle: 'Zo werkt het',
    steps: [['Stuur je link', 'Via WhatsApp, Instagram of gewoon persoonlijk.'], ['Je vriend meldt zich aan', 'Hij tikt op je link en maakt een gratis account.'], ['Hij bevestigt zijn e-mail', 'Dan telt hij hier mee en wordt je beloning bewaard.']],
    pending: n => (n === 1 ? '1 kapper heeft zich aangemeld maar zijn e-mail nog niet bevestigd.' : `${n} kappers hebben zich aangemeld maar hun e-mail nog niet bevestigd.`),
    note: 'Snippr is in vroege toegang en nu helemaal gratis. Je beloningen worden bewaard en automatisch toegepast zodra betalingen starten.',
    message: link => `Hoi! Ik regel mijn afspraken met Snippr: klanten boeken zelf via een link, geen gebel meer. Het is nu gratis, probeer het ook: ${link}`,
    loading: 'Laden…', error: 'Je uitnodigingen konden niet worden geladen. Ververs de pagina.',
  },
  de: {
    title: 'Lade einen Barbier ein', sub: 'Empfiehl Snippr Barbieren, die du kennst, und ihr gewinnt beide.',
    heroKicker: 'Einladungsprämie', heroBig: `${REF_DISCOUNT} % Rabatt für immer`, heroSmall: `Lade ${REF_GOAL} Barbiere ein und Snippr kostet dich für immer die Hälfte.`,
    progress: n => `${n} von ${REF_GOAL} Barbieren dabei`, left: n => `Noch ${n} bis zum lebenslangen Rabatt`, done: `Glückwunsch! Du hast ${REF_DISCOUNT} % Rabatt für immer verdient.`,
    linkTitle: 'Dein Einladungslink', copy: 'Kopieren', copied: 'Kopiert', whatsapp: 'Per WhatsApp senden', share: 'Teilen',
    r1t: '1 Gratismonat pro Barbier', r1d: 'Jeder Barbier, der über deinen Link mitmacht, bringt dir einen Gratismonat.',
    r2t: `${REF_DISCOUNT} % für immer ab ${REF_GOAL} Barbieren`, r2d: `Wenn Barbier Nummer ${REF_GOAL} mitmacht, zahlst du für immer die Hälfte.`,
    earned: n => (n === 1 ? '1 Gratismonat verdient' : `${n} Gratismonate verdient`),
    howTitle: 'So funktioniert’s',
    steps: [['Link senden', 'Per WhatsApp, Instagram oder persönlich.'], ['Dein Freund meldet sich an', 'Er tippt auf deinen Link und erstellt ein kostenloses Konto.'], ['Er bestätigt seine E-Mail', 'Dann zählt er hier und deine Prämie wird gespeichert.']],
    pending: n => (n === 1 ? '1 Barbier hat sich angemeldet, aber seine E-Mail noch nicht bestätigt.' : `${n} Barbiere haben sich angemeldet, aber ihre E-Mail noch nicht bestätigt.`),
    note: 'Snippr ist im frühen Zugang und gerade komplett kostenlos. Deine Prämien werden gespeichert und automatisch angewendet, sobald Zahlungen starten.',
    message: link => `Hey! Ich nehme meine Termine mit Snippr an: Kunden buchen selbst über einen Link, keine Anrufe mehr. Gerade ist es kostenlos, probier’s aus: ${link}`,
    loading: 'Laden…', error: 'Deine Einladungen konnten nicht geladen werden. Lade die Seite neu.',
  },
  ar: {
    title: 'ادعُ حلاقًا', sub: 'رشّح Snippr لحلاقين تعرفهم، وتربحان معًا.',
    heroKicker: 'مكافأة الدعوة', heroBig: `خصم ${REF_DISCOUNT}% مدى الحياة`, heroSmall: `ادعُ ${REF_GOAL} حلاقين ويصبح Snippr لك بنصف السعر إلى الأبد.`,
    progress: n => `انضم ${n} من ${REF_GOAL} حلاقين`, left: n => `باقٍ ${n} للخصم مدى الحياة`, done: `مبروك! ربحت خصم ${REF_DISCOUNT}% مدى الحياة.`,
    linkTitle: 'رابط دعوتك', copy: 'نسخ', copied: 'تم النسخ', whatsapp: 'أرسل عبر واتساب', share: 'مشاركة',
    r1t: 'شهر مجاني لكل حلاق', r1d: 'كل حلاق ينضم عبر رابطك يمنحك شهرًا مجانيًا.',
    r2t: `${REF_DISCOUNT}% مدى الحياة عند ${REF_GOAL} حلاقين`, r2d: `عندما ينضم الحلاق رقم ${REF_GOAL} تصبح خطتك بنصف السعر مدى الحياة.`,
    earned: n => `ربحت ${n} شهر مجاني`,
    howTitle: 'كيف يعمل؟',
    steps: [['أرسل رابطك', 'عبر واتساب أو إنستغرام أو وجهًا لوجه.'], ['يسجّل صديقك', 'يضغط على رابطك وينشئ حسابًا مجانيًا.'], ['يؤكد بريده الإلكتروني', 'عندها يُحسب هنا وتُحفظ مكافأتك.']],
    pending: n => `سجّل ${n} حلاق لكنه لم يؤكد بريده الإلكتروني بعد.`,
    note: 'Snippr في مرحلة الوصول المبكر ومجاني بالكامل الآن. تُحفظ مكافآتك وتُطبَّق تلقائيًا عند فتح الدفع.',
    message: link => `مرحبًا! أستقبل مواعيدي عبر Snippr: العملاء يحجزون بأنفسهم من رابط، بدون مكالمات. إنه مجاني الآن، جرّبه: ${link}`,
    loading: 'جارٍ التحميل…', error: 'تعذّر تحميل دعواتك. حدّث الصفحة.',
  },
}

export default function InvitePage() {
  const { lang } = useLang()
  const t = T[(['tr', 'nl', 'de', 'ar'].includes(lang) ? lang : 'en') as Lng]
  const reduce = useReducedMotion()
  const [data, setData] = useState<{ slug: string | null; joined: number; pending: number } | null>(null)
  const [failed, setFailed] = useState(false)
  const [copied, setCopied] = useState(false)
  const canShare = useSyncExternalStore(noop, () => !!navigator.share, () => false)

  useEffect(() => {
    let alive = true
    ;(async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) return
      try {
        const res = await fetch('/api/referrals', { headers: { Authorization: `Bearer ${session.access_token}` } })
        if (!res.ok) throw new Error()
        const j = await res.json()
        if (alive) setData(j)
      } catch { if (alive) setFailed(true) }
    })()
    return () => { alive = false }
  }, [])

  const link = data?.slug ? `${SITE_URL.replace(/^https?:\/\//, '')}/?ref=${data.slug}` : ''
  const fullLink = data?.slug ? `${SITE_URL}/?ref=${data.slug}` : ''
  const joined = data?.joined ?? 0
  const shown = Math.min(joined, REF_GOAL)
  const done = joined >= REF_GOAL

  const copy = async () => {
    try { await navigator.clipboard.writeText(fullLink); setCopied(true); setTimeout(() => setCopied(false), 1800) } catch { /* blocked */ }
  }
  const share = () => { navigator.share?.({ title: 'Snippr', text: t.message(fullLink) }).catch(() => {}) }

  return (
    <div className="mx-auto w-full max-w-[860px] pb-16 text-[#1d1d1f]">
      <h1 className="text-[30px] font-bold tracking-[-0.02em]">{t.title}</h1>
      <p className="mt-1 text-[15px] text-[#787774]">{t.sub}</p>

      {/* hero: the big reward + progress towards it */}
      <motion.section
        initial={reduce ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="relative mt-8 overflow-hidden rounded-[22px] p-7 text-white sm:p-9"
        style={{ background: 'radial-gradient(120% 140% at 100% 0%, #3a3a3d 0%, #1d1d1f 55%, #111 100%)' }}>
        <div aria-hidden className="pointer-events-none absolute -end-16 -top-16 h-64 w-64 rounded-full opacity-[0.07]" style={{ border: '40px solid #fff' }} />
        <div aria-hidden className="pointer-events-none absolute -bottom-24 end-24 h-48 w-48 rounded-full opacity-[0.05]" style={{ border: '28px solid #fff' }} />
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[12.5px] font-semibold text-white/85">
          <Gift size={13} strokeWidth={2} /> {t.heroKicker}
        </span>
        <p className="mt-4 text-[34px] leading-[1.05] font-bold tracking-[-0.03em] sm:text-[44px]">{t.heroBig}</p>
        <p className="mt-2 max-w-[460px] text-[15px] text-white/65">{t.heroSmall}</p>

        {/* five seats: one fills for every barber who joined */}
        <div className="mt-8 flex items-center gap-2.5" role="img" aria-label={t.progress(shown)}>
          {Array.from({ length: REF_GOAL }, (_, i) => {
            const on = i < shown
            return (
              <motion.span key={i}
                initial={reduce ? false : { scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 320, damping: 20, delay: 0.25 + i * 0.07 }}
                className={`flex h-11 w-11 items-center justify-center rounded-full sm:h-12 sm:w-12 ${on ? 'bg-white text-[#1d1d1f]' : 'border border-dashed border-white/30 text-white/35'}`}>
                {on ? <Check size={18} strokeWidth={2.5} /> : <Scissors size={16} strokeWidth={1.75} />}
              </motion.span>
            )
          })}
          {done && <Sparkles size={22} className="ms-1 text-white" />}
        </div>
        <p className="mt-3 text-[14px] font-semibold">{data ? t.progress(shown) : t.loading}</p>
        {data && <p className="mt-0.5 text-[13.5px] text-white/60">{done ? t.done : t.left(REF_GOAL - shown)}</p>}
      </motion.section>

      {/* the link */}
      <section className="mt-5 rounded-[18px] border border-[#ececea] bg-white p-5 sm:p-6">
        <p className="text-[14px] font-semibold">{t.linkTitle}</p>
        {failed ? <p className="mt-2 text-[14px] text-[#d70015]">{t.error}</p> : (
          <>
            <div className="mt-3 flex items-center gap-2 rounded-[12px] border border-[#ececea] bg-[#f7f7f5] p-1.5 ps-4">
              <span dir="ltr" className="min-w-0 flex-1 truncate text-[15px] font-medium">{link || '…'}</span>
              <button type="button" onClick={copy} disabled={!fullLink}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-[9px] bg-[#1d1d1f] px-3.5 py-2 text-[13.5px] font-semibold text-white transition hover:bg-black disabled:opacity-40">
                {copied ? <Check size={15} strokeWidth={2.5} /> : <Copy size={15} />} {copied ? t.copied : t.copy}
              </button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <a href={fullLink ? `https://wa.me/?text=${encodeURIComponent(t.message(fullLink))}` : undefined} target="_blank" rel="noopener noreferrer"
                className={`inline-flex items-center gap-2 rounded-full bg-[#25D366] px-4 py-2.5 text-[14px] font-semibold text-white no-underline transition hover:brightness-95 ${fullLink ? '' : 'pointer-events-none opacity-40'}`}>
                <FaWhatsapp size={16} /> {t.whatsapp}
              </a>
              {canShare && (
                <button type="button" onClick={share} disabled={!fullLink}
                  className="inline-flex items-center gap-2 rounded-full border border-[#d9d9d7] px-4 py-2.5 text-[14px] font-semibold transition hover:bg-[#f7f7f5] disabled:opacity-40">
                  <Share2 size={15} /> {t.share}
                </button>
              )}
            </div>
          </>
        )}
      </section>

      {/* the two rewards */}
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <section className="rounded-[18px] border border-[#ececea] bg-white p-5 sm:p-6">
          <span className="flex h-10 w-10 items-center justify-center rounded-[11px] bg-[#f2f2f0]"><Gift size={19} strokeWidth={1.75} /></span>
          <p className="mt-4 text-[16px] font-semibold">{t.r1t}</p>
          <p className="mt-1 text-[14px] leading-relaxed text-[#6e6e73]">{t.r1d}</p>
          {joined > 0 && <p className="mt-3 inline-flex rounded-full bg-[#e8f5ec] px-3 py-1 text-[12.5px] font-semibold text-[#1e7b3a]">{t.earned(joined)}</p>}
        </section>
        <section className={`rounded-[18px] border p-5 sm:p-6 ${done ? 'border-[#1d1d1f] bg-[#1d1d1f] text-white' : 'border-[#ececea] bg-white'}`}>
          <span className={`flex h-10 w-10 items-center justify-center rounded-[11px] ${done ? 'bg-white/15' : 'bg-[#f2f2f0]'}`}><Sparkles size={19} strokeWidth={1.75} /></span>
          <p className="mt-4 text-[16px] font-semibold">{t.r2t}</p>
          <p className={`mt-1 text-[14px] leading-relaxed ${done ? 'text-white/70' : 'text-[#6e6e73]'}`}>{t.r2d}</p>
        </section>
      </div>

      {/* how it works */}
      <section className="mt-5 rounded-[18px] border border-[#ececea] bg-white p-5 sm:p-6">
        <p className="text-[16px] font-semibold">{t.howTitle}</p>
        <ol className="mt-4 grid gap-4 sm:grid-cols-3">
          {t.steps.map(([h, d], i) => {
            const Icon = [Share2, UserPlus, MailCheck][i]
            return (
              <li key={h} className="flex gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1d1d1f] text-white"><Icon size={15} strokeWidth={2} /></span>
                <span>
                  <span className="block text-[14.5px] font-semibold">{h}</span>
                  <span className="mt-0.5 block text-[13.5px] leading-relaxed text-[#6e6e73]">{d}</span>
                </span>
              </li>
            )
          })}
        </ol>
        {!!data?.pending && <p className="mt-5 rounded-[10px] bg-[#fff8e6] px-3.5 py-2.5 text-[13.5px] text-[#8a5a00]">{t.pending(data.pending)}</p>}
      </section>

      <p className="mt-5 px-1 text-[13px] leading-relaxed text-[#8e8e93]">{t.note}</p>
    </div>
  )
}
