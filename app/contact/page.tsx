'use client'

// Contact: ways to reach Snippr plus a message form (app/api/contact). Light iOS style,
// in Turkish, Dutch, English and Arabic, like the pricing, about and help pages.

import { useState } from 'react'
import Link from 'next/link'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, ChevronDown, UserRound, BookOpen, Check, Copy, HelpCircle, Mail, type LucideIcon } from 'lucide-react'
import { SUPPORT_EMAIL } from '@/lib/site'
import { useStored, useClientValue, writeStored } from '@/lib/use-stored'
import { TRIAL_DAYS } from '@/lib/legal'
import HalftoneFigures from '@/components/halftone-figures'

type Lng = 'tr' | 'nl' | 'en' | 'ar' | 'de'
type Topic = 'account' | 'bookings' | 'billing' | 'idea' | 'other'

const T = {
  tr: {
    back: 'Ana sayfa', h1a: 'Buradayız.', h1b: 'Nasıl yardımcı olabiliriz?',
    sub: 'Hesabın, randevuların ya da Snippr hakkında bir sorun mu var? Bize yaz, e-postana cevap verelim.',
    emailT: 'E-posta', emailD: 'Bize doğrudan e-posta gönder.', copy: 'Kopyala', copied: 'Kopyalandı', write: 'Yaz',
    helpT: 'Yardım merkezi', helpD: 'Adım adım rehberler ve ipuçları.', faqT: 'Sık sorulan sorular', faqD: 'Ödeme, planlar ve daha fazlası.', open: 'Aç',
    formT: 'Bize mesaj gönder', formD: 'Formu doldur, mesajın doğrudan destek ekibimize gelsin.',
    leftT: "Dükkânını en çok", leftT2: "ne yavaşlatıyor, anlat.", leftD: "Hiçbir şey ödemeden Snippr'ı seninle birlikte kurarız. Dükkânına uygun değilse bunu hemen söyleriz.",
    first: "Ad", last: "Soyad", shop: "Dükkân adı", size: "Dükkân büyüklüğü", sizes: ["Sadece ben","2–5 kişi","6 ve üzeri"],
    p1: "Devam ederek bilgilerinin ", p2: "Snippr Gizlilik Politikası", p3: "’na uygun işlenmesini kabul edersin.",
    name: 'Adın', email: 'E-posta adresin', topic: 'Konu', message: 'Mesajın', messagePh: 'Ne oldu, nasıl yardımcı olabiliriz?',
    topics: { account: 'Hesabım', bookings: 'Randevular', billing: 'Ödeme ve planlar', idea: 'Öneri', other: 'Diğer' } as Record<Topic, string>,
    send: 'Gönder', sending: 'Gönderiliyor…', sentT: 'Mesajın ulaştı!', sentD: 'En kısa sürede e-postana cevap vereceğiz.', another: 'Yeni mesaj yaz',
    err: { name: 'Lütfen adını yaz.', email: 'Geçerli bir e-posta adresi yaz.', message: 'Mesajın en az 10 karakter olmalı.', rate: 'Çok fazla mesaj gönderdin. Lütfen bir saat sonra tekrar dene.', server: 'Gönderilemedi. Lütfen tekrar dene ya da bize e-posta at.' },
    privacy: 'Bilgilerini sadece mesajına cevap vermek için kullanırız.', privacyLink: 'Gizlilik',
    ctaT: 'Berber misin?', ctaD: `${TRIAL_DAYS} gün ücretsiz dene, birkaç dakikada kendi randevu linkin hazır olsun.`, ctaB: `${TRIAL_DAYS} gün ücretsiz dene`,
  },
  nl: {
    back: 'Home', h1a: 'We zijn er voor je.', h1b: 'Waarmee kunnen we helpen?',
    sub: 'Vragen over je account, afspraken of Snippr? Stuur ons een bericht, we antwoorden per e-mail.',
    emailT: 'E-mail', emailD: 'Mail ons rechtstreeks.', copy: 'Kopiëren', copied: 'Gekopieerd', write: 'Mailen',
    helpT: 'Helpcentrum', helpD: 'Stap-voor-stap uitleg en tips.', faqT: 'Veelgestelde vragen', faqD: 'Betalingen, abonnementen en meer.', open: 'Openen',
    formT: 'Stuur ons een bericht', formD: 'Vul het formulier in en je bericht komt direct bij ons supportteam.',
    leftT: "Vertel ons wat je", leftT2: "zaak het meest vertraagt.", leftD: "We zetten Snippr samen met je op voordat je iets betaalt. Past het niet bij je zaak, dan zeggen we dat meteen.",
    first: "Voornaam", last: "Achternaam", shop: "Naam van je zaak", size: "Grootte van je zaak", sizes: ["Alleen ik","2–5 mensen","6 of meer"],
    p1: "Door verder te gaan ga je ermee akkoord dat je gegevens worden verwerkt volgens het ", p2: "privacybeleid van Snippr", p3: ".",
    name: 'Je naam', email: 'Je e-mailadres', topic: 'Onderwerp', message: 'Je bericht', messagePh: 'Wat is er gebeurd en hoe kunnen we helpen?',
    topics: { account: 'Mijn account', bookings: 'Afspraken', billing: 'Betaling & abonnementen', idea: 'Idee', other: 'Overig' } as Record<Topic, string>,
    send: 'Versturen', sending: 'Bezig met versturen…', sentT: 'Je bericht is verstuurd!', sentD: 'We antwoorden zo snel mogelijk per e-mail.', another: 'Nieuw bericht',
    err: { name: 'Vul je naam in.', email: 'Vul een geldig e-mailadres in.', message: 'Je bericht moet minstens 10 tekens hebben.', rate: 'Je hebt te veel berichten gestuurd. Probeer het over een uur opnieuw.', server: 'Versturen is niet gelukt. Probeer het opnieuw of mail ons.' },
    privacy: 'We gebruiken je gegevens alleen om je bericht te beantwoorden.', privacyLink: 'Privacy',
    ctaT: 'Ben je kapper?', ctaD: `Probeer Snippr ${TRIAL_DAYS} dagen gratis en heb binnen een paar minuten je eigen boekingslink.`, ctaB: `${TRIAL_DAYS} dagen gratis proberen`,
  },
  en: {
    back: 'Home', h1a: 'We’re here.', h1b: 'How can we help?',
    sub: 'Questions about your account, bookings or Snippr? Send us a message and we’ll reply by email.',
    emailT: 'Email', emailD: 'Email us directly.', copy: 'Copy', copied: 'Copied', write: 'Write',
    helpT: 'Help center', helpD: 'Step-by-step guides and tips.', faqT: 'FAQ', faqD: 'Payments, plans and more.', open: 'Open',
    formT: 'Send us a message', formD: 'Fill in the form and your message goes straight to our support team.',
    leftT: "Tell us what’s slowing", leftT2: "your shop down.", leftD: "We set Snippr up with you before you pay anything. If it isn't right for your shop, we'll tell you straight away.",
    first: "First name", last: "Last name", shop: "Shop name", size: "Shop size", sizes: ["Just me","2–5 people","6 or more"],
    p1: "By continuing, you accept that your data will be processed in line with ", p2: "Snippr’s Privacy Policy", p3: ".",
    name: 'Your name', email: 'Your email', topic: 'Topic', message: 'Your message', messagePh: 'What happened, and how can we help?',
    topics: { account: 'My account', bookings: 'Bookings', billing: 'Payments & plans', idea: 'Idea', other: 'Other' } as Record<Topic, string>,
    send: 'Send', sending: 'Sending…', sentT: 'Message sent!', sentD: 'We’ll reply by email as soon as we can.', another: 'Write another',
    err: { name: 'Please enter your name.', email: 'Please enter a valid email address.', message: 'Your message needs at least 10 characters.', rate: 'Too many messages. Please try again in an hour.', server: 'Could not send. Please try again or email us.' },
    privacy: 'We only use your details to answer your message.', privacyLink: 'Privacy',
    ctaT: 'Are you a barber?', ctaD: `Try Snippr free for ${TRIAL_DAYS} days and get your own booking link in a few minutes.`, ctaB: `Try ${TRIAL_DAYS} days free`,
  },
  ar: {
    back: 'الرئيسية', h1a: 'نحن هنا.', h1b: 'كيف يمكننا مساعدتك؟',
    sub: 'لديك سؤال عن حسابك أو مواعيدك أو عن Snippr؟ راسلنا وسنردّ عليك عبر البريد.',
    emailT: 'البريد الإلكتروني', emailD: 'راسلنا مباشرة عبر البريد.', copy: 'نسخ', copied: 'تم النسخ', write: 'اكتب',
    helpT: 'مركز المساعدة', helpD: 'أدلة خطوة بخطوة ونصائح.', faqT: 'الأسئلة الشائعة', faqD: 'الدفع والخطط والمزيد.', open: 'افتح',
    formT: 'أرسل لنا رسالة', formD: 'املأ النموذج وستصل رسالتك مباشرة إلى فريق الدعم.',
    leftT: "أخبرنا ما الذي", leftT2: "يبطئ محلك أكثر.", leftD: "نجهّز Snippr معك قبل أن تدفع أي شيء. وإن لم يكن مناسبًا لمحلك، نخبرك بذلك فورًا.",
    first: "الاسم الأول", last: "اسم العائلة", shop: "اسم المحل", size: "حجم المحل", sizes: ["أنا فقط","2–5 أشخاص","6 أو أكثر"],
    p1: "بالمتابعة، توافق على معالجة بياناتك وفق ", p2: "سياسة الخصوصية لدى Snippr", p3: ".",
    name: 'اسمك', email: 'بريدك الإلكتروني', topic: 'الموضوع', message: 'رسالتك', messagePh: 'ماذا حدث، وكيف يمكننا مساعدتك؟',
    topics: { account: 'حسابي', bookings: 'المواعيد', billing: 'الدفع والخطط', idea: 'اقتراح', other: 'أخرى' } as Record<Topic, string>,
    send: 'إرسال', sending: 'جارٍ الإرسال…', sentT: 'تم إرسال رسالتك!', sentD: 'سنردّ عليك عبر البريد الإلكتروني في أقرب وقت.', another: 'اكتب رسالة جديدة',
    err: { name: 'يرجى إدخال اسمك.', email: 'يرجى إدخال بريد إلكتروني صحيح.', message: 'يجب أن تحتوي رسالتك على 10 أحرف على الأقل.', rate: 'أرسلت رسائل كثيرة. يرجى المحاولة بعد ساعة.', server: 'تعذّر الإرسال. حاول مرة أخرى أو راسلنا عبر البريد.' },
    privacy: 'نستخدم بياناتك فقط للرد على رسالتك.', privacyLink: 'الخصوصية',
    ctaT: 'هل أنت حلاق؟', ctaD: `جرّب Snippr مجانًا لمدة ${TRIAL_DAYS} يومًا واحصل على رابط الحجز الخاص بك خلال دقائق.`, ctaB: `جرّب ${TRIAL_DAYS} يومًا مجانًا`,
  },
  de: {
    back: 'Startseite', h1a: 'Wir sind da.', h1b: 'Wie können wir helfen?',
    sub: 'Fragen zu deinem Konto, deinen Terminen oder zu Snippr? Schreib uns eine Nachricht, wir antworten per E-Mail.',
    emailT: 'E-Mail', emailD: 'Schreib uns direkt.', copy: 'Kopieren', copied: 'Kopiert', write: 'Schreiben',
    helpT: 'Hilfe-Center', helpD: 'Anleitungen Schritt für Schritt und Tipps.', faqT: 'FAQ', faqD: 'Zahlungen, Tarife und mehr.', open: 'Öffnen',
    formT: 'Schick uns eine Nachricht', formD: 'Füll das Formular aus, deine Nachricht geht direkt an unser Support-Team.',
    leftT: "Erzähl uns, was deinen", leftT2: "Laden am meisten bremst.", leftD: "Wir richten Snippr mit dir ein, bevor du etwas zahlst. Passt es nicht zu deinem Laden, sagen wir es dir sofort.",
    first: "Vorname", last: "Nachname", shop: "Name deines Ladens", size: "Größe deines Ladens", sizes: ["Nur ich","2–5 Personen","6 oder mehr"],
    p1: "Wenn du fortfährst, akzeptierst du, dass deine Daten gemäß der ", p2: "Datenschutzerklärung von Snippr", p3: " verarbeitet werden.",
    name: 'Dein Name', email: 'Deine E-Mail', topic: 'Thema', message: 'Deine Nachricht', messagePh: 'Was ist passiert, und wie können wir helfen?',
    topics: { account: 'Mein Konto', bookings: 'Termine', billing: 'Zahlungen und Tarife', idea: 'Idee', other: 'Sonstiges' } as Record<Topic, string>,
    send: 'Senden', sending: 'Wird gesendet…', sentT: 'Nachricht gesendet!', sentD: 'Wir antworten so schnell wie möglich per E-Mail.', another: 'Noch eine schreiben',
    err: { name: 'Bitte gib deinen Namen ein.', email: 'Bitte gib eine gültige E-Mail-Adresse ein.', message: 'Deine Nachricht braucht mindestens 10 Zeichen.', rate: 'Zu viele Nachrichten. Bitte versuch es in einer Stunde noch einmal.', server: 'Senden fehlgeschlagen. Versuch es noch einmal oder schreib uns eine E-Mail.' },
    privacy: 'Wir nutzen deine Daten nur, um deine Nachricht zu beantworten.', privacyLink: 'Datenschutz',
    ctaT: 'Bist du Barbier?', ctaD: `Teste Snippr ${TRIAL_DAYS} Tage kostenlos und hol dir in wenigen Minuten deinen eigenen Buchungslink.`, ctaB: `${TRIAL_DAYS} Tage kostenlos testen`,
  },
}

const LANG_NAMES: Record<Lng, string> = { tr: 'Türkçe', nl: 'Nederlands', en: 'English', ar: 'العربية', de: 'Deutsch' }
const FONT = "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI Variable', 'Segoe UI', system-ui, sans-serif"
const ease = [0.22, 1, 0.36, 1] as const
// filled grey fields without borders, like the form card's look
const filled = 'w-full rounded-[3px] bg-[#f1f0ed] px-5 py-[18px] text-[16px] text-[#1d1d1f] placeholder:text-[#8a8780] outline-none transition focus:bg-[#ebe9e5] focus:ring-2 focus:ring-[#1d1d1f]/15'

function Card({ icon: Icon, grad, title, desc, children }: { icon: LucideIcon; grad: string; title: string; desc: string; children: React.ReactNode }) {
  return (
    <motion.div whileHover={{ y: -3 }} className="flex flex-col rounded-[24px] bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-shadow hover:shadow-[0_20px_40px_-26px_rgba(0,0,0,0.35)]">
      <span className="flex h-11 w-11 items-center justify-center rounded-[13px] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]" style={{ background: grad }}>
        <Icon size={21} strokeWidth={2.1} />
      </span>
      <h3 className="mt-5 text-[17px] font-semibold text-[#1d1d1f]">{title}</h3>
      <p className="mt-1 flex-1 text-[14.5px] text-[#6e6e73]">{desc}</p>
      <div className="mt-5 flex flex-wrap gap-2">{children}</div>
    </motion.div>
  )
}

const pillDark = 'inline-flex items-center gap-1.5 rounded-full bg-[#1d1d1f] px-4 py-2 text-[14px] font-semibold text-white transition hover:bg-black'
const pillLight = 'inline-flex items-center gap-1.5 rounded-full bg-[#f2f2f7] px-4 py-2 text-[14px] font-semibold text-[#1d1d1f] transition hover:bg-[#e8e8ed]'

export default function ContactPage() {
  const saved = useStored('snippr-lang')
  const navLang = useClientValue<Lng>(() => {
    const n = (navigator.language || '').toLowerCase()
    return n.startsWith('tr') ? 'tr' : n.startsWith('nl') ? 'nl' : n.startsWith('ar') ? 'ar' : n.startsWith('de') ? 'de' : 'en'
  }, 'en')
  const lng: Lng = saved === 'tr' || saved === 'nl' || saved === 'en' || saved === 'ar' || saved === 'de' ? saved : navLang
  const t = T[lng]
  const dir = lng === 'ar' ? 'rtl' : 'ltr'

  const [copied, setCopied] = useState(false)
  const [f, setF] = useState({ first: '', last: '', email: '', shop: '', size: '', topic: 'other' as Topic, message: '', website: '' })
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [sent, setSent] = useState(false)

  const copy = async () => { try { await navigator.clipboard.writeText(SUPPORT_EMAIL); setCopied(true); setTimeout(() => setCopied(false), 1800) } catch { /* blocked */ } }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setErr('')
    if (!f.first.trim()) return setErr(t.err.name)
    if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) return setErr(t.err.email)
    if (f.message.trim().length < 10) return setErr(t.err.message)
    setBusy(true)
    try {
      const res = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
        name: `${f.first.trim()} ${f.last.trim()}`.trim(), email: f.email, topic: f.topic, website: f.website, lang: lng,
        // shop name and size go at the top of the message, so they reach the support inbox
        message: [f.shop.trim() && `${t.shop}: ${f.shop.trim()}`, f.size && `${t.size}: ${f.size}`].filter(Boolean).concat(f.message.trim()).join('\n'),
      }) })
      const j = await res.json().catch(() => ({}))
      if (!res.ok) { setErr(t.err[(j.error as keyof typeof t.err) ?? 'server'] ?? t.err.server); return }
      setSent(true)
    } catch {
      setErr(t.err.server)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main dir={dir} lang={lng} className="min-h-screen bg-[#f5f5f7] text-[#1d1d1f]" style={{ fontFamily: FONT, colorScheme: 'light' }}>
      <div className="mx-auto max-w-[1080px] px-4 pt-6 pb-24 sm:px-6">
        {/* top bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-1 rounded-full px-2 py-1.5 text-[15px] font-medium text-[#0a84ff] hover:bg-white/70">
            <ArrowLeft size={18} className="rtl:-scale-x-100" /> {t.back}
          </Link>
          <div lang="mul" className="flex flex-wrap gap-1 rounded-full bg-[#e3e3e8] p-[3px]">
            {(['en', 'nl', 'de', 'tr', 'ar'] as Lng[]).map(l => (
              <button key={l} onClick={() => writeStored('snippr-lang', l)} className="relative rounded-full px-3 py-1 text-[13px] font-semibold" style={{ color: lng === l ? '#1c1c1e' : '#6e6e73' }}>
                {lng === l && <motion.span layoutId="contact-lang" className="absolute inset-0 rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.12)]" transition={{ type: 'spring', stiffness: 500, damping: 35 }} />}
                <span className="relative">{LANG_NAMES[l]}</span>
              </button>
            ))}
          </div>
        </div>

        {/* header */}
        <header className="mx-auto mt-12 max-w-[720px] text-center">
          <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease }}
            className="text-[clamp(38px,6.4vw,64px)] leading-[1.04] font-semibold tracking-[-0.035em]" style={{ textWrap: 'balance' }}>
            <span className="block bg-gradient-to-b from-[#8e95b0] to-[#a9aec4] bg-clip-text text-transparent">{t.h1a}</span>
            <span className="block">{t.h1b}</span>
          </motion.h1>
          <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.08, ease }}
            className="mx-auto mt-5 max-w-[560px] text-[17px] leading-relaxed text-[#3a3a3c]">{t.sub}</motion.p>
        </header>

        {/* ways to reach us */}
        <section className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Card icon={Mail} grad="linear-gradient(145deg,#9a8cff,#5e5ce6)" title={t.emailT} desc={t.emailD}>
            <a href={`mailto:${SUPPORT_EMAIL}`} className={pillDark}><Mail size={15} /> {t.write}</a>
            <button onClick={copy} className={pillLight}>{copied ? <Check size={15} /> : <Copy size={15} />} {copied ? t.copied : t.copy}</button>
            <p className="w-full truncate pt-1 text-[13px] text-[#8e8e93]" dir="ltr">{SUPPORT_EMAIL}</p>
          </Card>
          <Card icon={BookOpen} grad="linear-gradient(145deg,#ffc24d,#ff7a00)" title={t.helpT} desc={t.helpD}>
            <Link href="/help" className={pillLight}>{t.open} <ArrowRight size={15} className="rtl:-scale-x-100" /></Link>
          </Card>
          <Card icon={HelpCircle} grad="linear-gradient(145deg,#5ac8fa,#0a63e8)" title={t.faqT} desc={t.faqD}>
            <Link href="/faq" className={pillLight}>{t.open} <ArrowRight size={15} className="rtl:-scale-x-100" /></Link>
          </Card>
        </section>

        {/* message: a cream card with the pitch and a halftone picture, next to the form */}
        <section className="mt-3 grid gap-3 lg:grid-cols-2">
          <div className="relative flex min-h-[620px] flex-col items-center overflow-hidden rounded-[22px] bg-[#ecebe7] px-7 pt-10 text-center sm:px-10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.svg" alt="Snippr" className="h-6 w-auto opacity-90" />
            <h2 className="mt-8 text-[clamp(30px,3.6vw,46px)] leading-[1.06] font-semibold tracking-[-0.04em]">
              <span className="block text-[#1d1a18]">{t.leftT}</span>
              <span className="block text-[#4a4440]">{t.leftT2}</span>
            </h2>
            <p className="mt-4 max-w-[420px] text-[16.5px] leading-relaxed text-[#4b4b50]">{t.leftD}</p>
            <HalftoneFigures className="pointer-events-none absolute inset-x-0 bottom-0 h-[50%] w-full" />
          </div>

          <div className="rounded-[22px] border border-[#e3e1dc] bg-[#fbfbfa] p-6 sm:p-12">
            <AnimatePresence mode="wait" initial={false}>
              {sent ? (
                <motion.div key="sent" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="flex min-h-[400px] flex-col items-center justify-center text-center">
                  <motion.span initial={{ scale: 0.4 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 16 }}
                    className="flex h-20 w-20 items-center justify-center rounded-full text-white" style={{ background: 'radial-gradient(circle at 32% 28%, #7be38f, #1fa44a)', boxShadow: '0 16px 40px -12px rgba(31,164,74,0.6)' }}>
                    <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                      <motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.45, delay: 0.25 }} />
                    </svg>
                  </motion.span>
                  <h2 className="mt-6 text-[26px] font-semibold tracking-[-0.02em]">{t.sentT}</h2>
                  <p className="mt-2 max-w-[340px] text-[15.5px] text-[#6e6e73]">{t.sentD}</p>
                  <button onClick={() => { setSent(false); setF(x => ({ ...x, message: '' })) }} className={`${pillLight} mt-6`}>{t.another}</button>
                </motion.div>
              ) : (
                <motion.form key="form" onSubmit={submit} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} noValidate className="flex flex-col gap-3">
                  <div className="relative">
                    <input value={f.email} onChange={e => setF({ ...f, email: e.target.value })} type="email" maxLength={254} autoComplete="email" dir="ltr" placeholder={`${t.email} *`} aria-label={t.email} className={`${filled} pr-12`} />
                    <UserRound size={20} className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-[#3a3633]" aria-hidden />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input value={f.first} onChange={e => setF({ ...f, first: e.target.value })} maxLength={50} autoComplete="given-name" placeholder={`${t.first} *`} aria-label={t.first} className={filled} />
                    <input value={f.last} onChange={e => setF({ ...f, last: e.target.value })} maxLength={50} autoComplete="family-name" placeholder={t.last} aria-label={t.last} className={filled} />
                  </div>
                  <input value={f.shop} onChange={e => setF({ ...f, shop: e.target.value })} maxLength={100} autoComplete="organization" placeholder={t.shop} aria-label={t.shop} className={filled} />
                  <div className="relative">
                    <select value={f.size} onChange={e => setF({ ...f, size: e.target.value })} aria-label={t.size} className={`${filled} appearance-none pr-12 ${f.size ? '' : 'text-[#8a8780]'}`}>
                      <option value="">{t.size}</option>
                      {t.sizes.map(o => <option key={o} value={o}>{o}</option>)}
                    </select>
                    <ChevronDown size={18} className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-[#6e6a66]" aria-hidden />
                  </div>
                  <textarea value={f.message} onChange={e => setF({ ...f, message: e.target.value })} rows={5} maxLength={3000} placeholder={t.messagePh} aria-label={t.message} className={`${filled} resize-none`} />
                  {/* hidden from people; bots fill it in */}
                  <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" value={f.website} onChange={e => setF({ ...f, website: e.target.value })}
                    className="absolute h-0 w-0 opacity-0" style={{ left: -9999 }} name="website" />
                  {err && <p className="text-[14px] font-medium text-[#ff3b30]">{err}</p>}
                  <button type="submit" disabled={busy} className="mt-5 inline-flex h-[60px] w-full items-center justify-center gap-2 rounded-[3px] bg-[#1f1715] text-[17px] font-semibold text-white transition hover:bg-black disabled:opacity-50">
                    {busy ? t.sending : t.send} <ArrowRight size={17} className="rtl:-scale-x-100" />
                  </button>
                  <p className="text-[13px] leading-relaxed text-[#6e6a66]">{t.p1}<Link href="/privacy" className="underline underline-offset-2">{t.p2}</Link>{t.p3}</p>
                </motion.form>
              )}
            </AnimatePresence>
          </div>
        </section>

        {/* barber sign-up */}
        <section className="relative mt-3 flex flex-wrap items-center justify-between gap-5 overflow-hidden rounded-[28px] bg-[#1c1c1e] p-7 text-white sm:p-9">
          <div>
            <h3 className="text-[24px] font-semibold tracking-[-0.02em]">{t.ctaT}</h3>
            <p className="mt-1.5 text-[15.5px] text-white/70">{t.ctaD}</p>
          </div>
          <Link href="/register" className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-[15px] font-semibold text-[#1c1c1e] hover:bg-white/90">
            {t.ctaB} <ArrowRight size={16} className="rtl:-scale-x-100" />
          </Link>
        </section>
      </div>
    </main>
  )
}
