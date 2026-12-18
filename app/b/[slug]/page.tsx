'use client'

import YoutubeClickToLoad from '@/components/youtube-click-to-load'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { formatMoney, detectCurrency } from '@/lib/currency'
import { safeUrl, youtubeId, isHexColor } from '@/lib/page-links'
import { wallpaper } from '@/lib/page-themes'
import { DEFAULT_HOURS } from '@/lib/hours'
import { useClientValue } from '@/lib/use-stored'
import { FIRST_VISIT_DISCOUNT } from '@/lib/features'
import { CalendarDays, ChevronRight, Clock3, Mail, Phone, Scissors, UserRound, type LucideIcon } from 'lucide-react'
import { DEMO_BARBER, DEMO_ENABLED, DEMO_SERVICES, DEMO_SLUG, demoBusy } from '@/lib/demo-shop'

/* ─────────────────────────  types  ───────────────────────── */
interface Barber {
  id: string
  first_visit_discount?: number // % off a customer's first appointment (set by the database)
  name: string
  slug: string
  email?: string
  address?: string | null
  photo_url?: string | null
  // optional customisation (rendered only if present)
  bio?: string | null
  cover_url?: string | null
  accent?: string | null
  links?: { platform: string; url: string }[] | null
  blocks?: { id: string; type: 'link' | 'embed'; title: string; url: string; image?: string }[] | null
}

interface Service { id: string; name: string; duration_min: number; price: number }

/* ─────────────────────────  helpers  ───────────────────────── */
const toLocalKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

// slots every 30 min between startMin and endMin (defaults to the whole day)
const genSlots = (durationMin: number, startMin = 0, endMin = 24 * 60): string[] => {
  const out: string[] = []
  for (let t = startMin; t + durationMin <= endMin; t += 30) {
    out.push(`${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`)
  }
  return out
}

type DayHours = { open: boolean; start: string; end: string }
type WorkingHours = Record<string, DayHours>
const DAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] // JS getDay() order

// UUID v4; crypto.randomUUID only exists on https/localhost, so fall back for LAN testing
const newId = (): string => {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  const b = crypto.getRandomValues(new Uint8Array(16))
  b[6] = (b[6] & 0x0f) | 0x40
  b[8] = (b[8] & 0x3f) | 0x80
  const h = Array.from(b, x => x.toString(16).padStart(2, '0')).join('')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}
const toMin = (hhmm: string) => { const [h, m] = (hhmm || '0:0').split(':').map(Number); return h * 60 + m }

/* ─────────────────────────  words  ───────────────────────── */
const BT = {
  en: {
    taken: 'That time was just taken — pick another.', couldNot: 'Could not book. Please try again.',
    notAvailable: 'This page isn’t available', notAvailableSub: 'The link may be wrong or the barber moved.',
    openToday: (a: string, b: string) => `Open today ${a}–${b}`, closedToday: 'Closed today', firstOff: (n: number) => `🎁 ${n}% off your first visit`,
    requested: 'Booking requested!', at: 'at', willConfirm: (n: string) => `${n} will confirm shortly.`, another: 'Book another',
    details: 'Booking Details', service: 'Service', optional: 'Optional', date: 'Date', time: 'Time', choose: 'Choose', pickDate: 'Pick a date first', min: 'min',
    closedDay: 'Closed on this day — pick another date.', footnote: 'Times shown in your local time. You pay in the shop — nothing is charged online.',
    yourDetails: 'Your details', name: 'Name', required: 'Required', email: 'Email', forConfirm: 'For confirmation', phone: 'Phone',
    payment: 'Payment details', total: 'Total', booking: 'Booking…', book: 'Book', enterName: 'Enter your name to book', ageOk: 'I am 16 or older, or a parent or guardian booking for my child.', ageHint: 'Please confirm the age box to book', privacy: 'Privacy', powered: 'Powered by',
    wlFull: '⏳ Fully booked — join the waitlist', wlAsk: 'No time that suits you? Join the waitlist', wlFor: (d: string) => `Join the waitlist for ${d}.`,
    wlName: 'Your name', wlPhone: 'Phone', wlEmail: 'Email (optional)', wlPrefs: ['Any time', 'Morning', 'Afternoon', 'Evening'],
    wlJoin: 'Join the waitlist', wlJoining: 'Joining…', wlDone: '✓ You’re on the waitlist — the barber will contact you if a spot opens.',
    wlNeedName: 'Please enter your name.', wlNeedContact: 'Add a phone number or email so the barber can reach you.', wlFail: 'Could not join the waitlist. Please try again.',
  },
  tr: {
    taken: 'Bu saat az önce doldu — başka bir saat seç.', couldNot: 'Randevu alınamadı. Lütfen tekrar dene.',
    notAvailable: 'Bu sayfa bulunamadı', notAvailableSub: 'Link yanlış olabilir ya da berber sayfasını değiştirmiş olabilir.',
    openToday: (a: string, b: string) => `Bugün açık ${a}–${b}`, closedToday: 'Bugün kapalı', firstOff: (n: number) => `🎁 İlk ziyarette %${n} indirim`,
    requested: 'Randevu talebin alındı!', at: '·', willConfirm: (n: string) => `${n} kısa süre içinde onaylayacak.`, another: 'Başka randevu al',
    details: 'Randevu bilgileri', service: 'Hizmet', optional: 'İsteğe bağlı', date: 'Tarih', time: 'Saat', choose: 'Seç', pickDate: 'Önce tarih seç', min: 'dk',
    closedDay: 'Bu gün kapalı — başka bir gün seç.', footnote: 'Saatler senin saat dilimine göre. Ödeme dükkânda yapılır — online hiçbir ücret alınmaz.',
    yourDetails: 'Bilgilerin', name: 'Ad', required: 'Zorunlu', email: 'E-posta', forConfirm: 'Onay için', phone: 'Telefon',
    payment: 'Ödeme bilgileri', total: 'Toplam', booking: 'Randevu alınıyor…', book: 'Randevu al', enterName: 'Randevu almak için adını yaz', ageOk: '16 yaşından büyüğüm ya da çocuğum için randevu alan ebeveyn/vasiyim.', ageHint: 'Randevu için yaş kutusunu işaretle', privacy: 'Gizlilik', powered: 'Altyapı:',
    wlFull: '⏳ Bu gün dolu — bekleme listesine katıl', wlAsk: 'Uygun saat yok mu? Bekleme listesine katıl', wlFor: (d: string) => `${d} için bekleme listesine katıl.`,
    wlName: 'Adın', wlPhone: 'Telefon', wlEmail: 'E-posta (isteğe bağlı)', wlPrefs: ['Herhangi bir saat', 'Sabah', 'Öğleden sonra', 'Akşam'],
    wlJoin: 'Bekleme listesine katıl', wlJoining: 'Katılıyor…', wlDone: '✓ Bekleme listesindesin — yer açılırsa berber seninle iletişime geçecek.',
    wlNeedName: 'Lütfen adını yaz.', wlNeedContact: 'Berberin sana ulaşabilmesi için telefon ya da e-posta ekle.', wlFail: 'Bekleme listesine katılınamadı. Lütfen tekrar dene.',
  },
  nl: {
    taken: 'Die tijd is net bezet — kies een andere.', couldNot: 'Boeken is niet gelukt. Probeer het opnieuw.',
    notAvailable: 'Deze pagina is niet beschikbaar', notAvailableSub: 'De link klopt misschien niet, of de kapper heeft een nieuwe pagina.',
    openToday: (a: string, b: string) => `Vandaag open ${a}–${b}`, closedToday: 'Vandaag gesloten', firstOff: (n: number) => `🎁 ${n}% korting op je eerste bezoek`,
    requested: 'Afspraak aangevraagd!', at: 'om', willConfirm: (n: string) => `${n} bevestigt je afspraak zo snel mogelijk.`, another: 'Nog een afspraak maken',
    details: 'Afspraakgegevens', service: 'Dienst', optional: 'Optioneel', date: 'Datum', time: 'Tijd', choose: 'Kies', pickDate: 'Kies eerst een datum', min: 'min',
    closedDay: 'Op deze dag gesloten — kies een andere datum.', footnote: 'Tijden in jouw lokale tijd. Je betaalt in de zaak — online wordt niets afgeschreven.',
    yourDetails: 'Jouw gegevens', name: 'Naam', required: 'Verplicht', email: 'E-mail', forConfirm: 'Voor de bevestiging', phone: 'Telefoon',
    payment: 'Betaling', total: 'Totaal', booking: 'Bezig met boeken…', book: 'Boeken', enterName: 'Vul je naam in om te boeken', ageOk: 'Ik ben 16 jaar of ouder, of een ouder/voogd die voor mijn kind boekt.', ageHint: 'Vink het leeftijdsvakje aan om te boeken', privacy: 'Privacy', powered: 'Mogelijk gemaakt door',
    wlFull: '⏳ Volgeboekt — zet je op de wachtlijst', wlAsk: 'Geen geschikte tijd? Zet je op de wachtlijst', wlFor: (d: string) => `Zet je op de wachtlijst voor ${d}.`,
    wlName: 'Je naam', wlPhone: 'Telefoon', wlEmail: 'E-mail (optioneel)', wlPrefs: ['Maakt niet uit', 'Ochtend', 'Middag', 'Avond'],
    wlJoin: 'Op de wachtlijst zetten', wlJoining: 'Bezig…', wlDone: '✓ Je staat op de wachtlijst — de kapper neemt contact met je op als er plek vrijkomt.',
    wlNeedName: 'Vul je naam in.', wlNeedContact: 'Voeg een telefoonnummer of e-mailadres toe, zodat de kapper je kan bereiken.', wlFail: 'Aanmelden voor de wachtlijst is niet gelukt. Probeer het opnieuw.',
  },
  ar: {
    taken: 'تم حجز هذا الوقت للتو — اختر وقتًا آخر.', couldNot: 'تعذّر الحجز. يرجى المحاولة مرة أخرى.',
    notAvailable: 'هذه الصفحة غير متاحة', notAvailableSub: 'قد يكون الرابط غير صحيح، أو أن الحلاق غيّر صفحته.',
    openToday: (a: string, b: string) => `مفتوح اليوم \u2066${a}–${b}\u2069`, closedToday: 'مغلق اليوم', firstOff: (n: number) => `🎁 خصم ${n}% على زيارتك الأولى`,
    requested: 'تم إرسال طلب الحجز!', at: 'الساعة', willConfirm: (n: string) => `سيؤكد ${n} موعدك قريبًا.`, another: 'احجز موعدًا آخر',
    details: 'تفاصيل الحجز', service: 'الخدمة', optional: 'اختياري', date: 'التاريخ', time: 'الوقت', choose: 'اختر', pickDate: 'اختر التاريخ أولًا', min: 'دقيقة',
    closedDay: 'مغلق في هذا اليوم — اختر تاريخًا آخر.', footnote: 'الأوقات معروضة حسب توقيتك المحلي. الدفع في المحل — لا يُدفع أي شيء عبر الإنترنت.',
    yourDetails: 'بياناتك', name: 'الاسم', required: 'مطلوب', email: 'البريد الإلكتروني', forConfirm: 'لإرسال التأكيد', phone: 'الهاتف',
    payment: 'تفاصيل الدفع', total: 'المجموع', booking: 'جارٍ الحجز…', book: 'احجز', enterName: 'أدخل اسمك لإتمام الحجز', ageOk: 'عمري 16 عامًا أو أكثر، أو أنا ولي أمر أحجز لطفلي.', ageHint: 'يرجى تأكيد خانة العمر لإتمام الحجز', privacy: 'الخصوصية', powered: 'بدعم من',
    wlFull: '⏳ محجوز بالكامل — انضم إلى قائمة الانتظار', wlAsk: 'لا يوجد وقت مناسب؟ انضم إلى قائمة الانتظار', wlFor: (d: string) => `انضم إلى قائمة الانتظار ليوم ${d}.`,
    wlName: 'اسمك', wlPhone: 'الهاتف', wlEmail: 'البريد الإلكتروني (اختياري)', wlPrefs: ['أي وقت', 'صباحًا', 'بعد الظهر', 'مساءً'],
    wlJoin: 'انضم إلى قائمة الانتظار', wlJoining: 'جارٍ الانضمام…', wlDone: '✓ أنت الآن في قائمة الانتظار — سيتواصل معك الحلاق إذا توفّر موعد.',
    wlNeedName: 'يرجى إدخال اسمك.', wlNeedContact: 'أضف رقم هاتف أو بريدًا إلكترونيًا ليتمكن الحلاق من التواصل معك.', wlFail: 'تعذّر الانضمام إلى قائمة الانتظار. يرجى المحاولة مرة أخرى.',
  },
  de: {
    taken: 'Diese Zeit wurde gerade vergeben, wähle eine andere.', couldNot: 'Buchung fehlgeschlagen. Bitte versuch es noch einmal.',
    notAvailable: 'Diese Seite ist nicht verfügbar', notAvailableSub: 'Der Link ist vielleicht falsch oder der Barbier ist umgezogen.',
    openToday: (a: string, b: string) => `Heute geöffnet ${a}–${b}`, closedToday: 'Heute geschlossen', firstOff: (n: number) => `🎁 ${n} % Rabatt beim ersten Besuch`,
    requested: 'Buchung angefragt!', at: 'um', willConfirm: (n: string) => `${n} bestätigt gleich.`, another: 'Noch einen Termin buchen',
    details: 'Buchungsdetails', service: 'Leistung', optional: 'Optional', date: 'Datum', time: 'Uhrzeit', choose: 'Wählen', pickDate: 'Wähle zuerst ein Datum', min: 'Min.',
    closedDay: 'An diesem Tag geschlossen, wähle ein anderes Datum.', footnote: 'Zeiten in deiner Ortszeit. Du bezahlst im Laden, online wird nichts abgebucht.',
    yourDetails: 'Deine Angaben', name: 'Name', required: 'Pflichtfeld', email: 'E-Mail', forConfirm: 'Für die Bestätigung', phone: 'Telefon',
    payment: 'Zahlungsdetails', total: 'Gesamt', booking: 'Wird gebucht…', book: 'Buchen', enterName: 'Gib deinen Namen ein, um zu buchen', ageOk: 'Ich bin 16 oder älter, oder ich buche als Elternteil oder Erziehungsberechtigter für mein Kind.', ageHint: 'Bitte bestätige das Alterskästchen, um zu buchen', privacy: 'Datenschutz', powered: 'Bereitgestellt von',
    wlFull: '⏳ Ausgebucht — auf die Warteliste', wlAsk: 'Keine passende Zeit? Auf die Warteliste', wlFor: (d: string) => `Auf die Warteliste für ${d}.`,
    wlName: 'Dein Name', wlPhone: 'Telefon', wlEmail: 'E-Mail (optional)', wlPrefs: ['Jederzeit', 'Morgens', 'Nachmittags', 'Abends'],
    wlJoin: 'Auf die Warteliste', wlJoining: 'Wird eingetragen…', wlDone: '✓ Du stehst auf der Warteliste. Der Barbier meldet sich, wenn ein Platz frei wird.',
    wlNeedName: 'Bitte gib deinen Namen ein.', wlNeedContact: 'Füge eine Telefonnummer oder E-Mail hinzu, damit der Barbier dich erreicht.', wlFail: 'Eintragen fehlgeschlagen. Bitte versuch es noch einmal.',
  },
}
// names shown in the language switch, each in its own language
const LANG_NAMES: Record<BLang, string> = { tr: 'Türkçe', en: 'English', nl: 'Nederlands', ar: 'العربية', de: 'Deutsch' }
const LOCALES: Record<BLang, string> = { tr: 'tr-TR', en: 'en-GB', nl: 'nl-NL', ar: 'ar-u-nu-latn', de: 'de-DE' }
type BLang = keyof typeof BT
type BWords = (typeof BT)['en']

/* ─────────────────────────  page  ───────────────────────── */
export default function BookingPage() {
  const slug = useParams().slug as string
  const ccy = detectCurrency()

  const [barber, setBarber] = useState<Barber | null>(null)
  const [services, setServices] = useState<Service[]>([])
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)

  const [service, setService] = useState<Service | null>(null)
  const [date, setDate] = useState<Date | null>(null)
  const [time, setTime] = useState('')
  const [name, setName] = useState('')
  // age confirmation: 16+ or a parent booking for a child (GDPR digital-consent age in NL)
  const [ageOk, setAgeOk] = useState(false)
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  // Busy ranges (minutes from midnight) for one day; `day` guards against showing another day's data while loading.
  const [booked, setBooked] = useState<{ day: string; ranges: [number, number][] }>({ day: '', ranges: [] })
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)
  // % actually applied to the booking just made (decided by the database)
  const [appliedDiscount, setAppliedDiscount] = useState(0)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  // which iOS-style row is expanded: service → date → time open one after another
  // shown inside the dashboard's iPhone preview (?preview=1)
  const inPreview = useClientValue(() => new URLSearchParams(window.location.search).has('preview'), false)
  // the client's language: their own pick, else their phone's language
  const autoLang = useClientValue<BLang>(() => {
    try { const s = localStorage.getItem('snippr-lang'); if (s === 'tr' || s === 'en' || s === 'nl' || s === 'ar' || s === 'de') return s } catch { /* storage blocked */ }
    const nav = (navigator.language || '').toLowerCase()
    return nav.startsWith('tr') ? 'tr' : nav.startsWith('nl') ? 'nl' : nav.startsWith('ar') ? 'ar' : nav.startsWith('de') ? 'de' : 'en'
  }, 'en')
  const [langPick, setLangPick] = useState<BLang | null>(null)
  const lang: BLang = langPick ?? autoLang
  const t = BT[lang]
  const locale = LOCALES[lang]
  const dir = lang === 'ar' ? 'rtl' : 'ltr'
  const switchLang = (l: BLang) => { setLangPick(l); try { localStorage.setItem('snippr-lang', l) } catch { /* storage blocked */ } }
  const [waitlistOn, setWaitlistOn] = useState(false)
  const [openRow, setOpenRow] = useState<'service' | 'date' | 'time' | null>(null)

  /* load barber + services */
  useEffect(() => {
    (async () => {
      // the demo shop (/b/demo) comes from code, not from the database
      if (DEMO_ENABLED && slug === DEMO_SLUG) {
        setBarber(DEMO_BARBER); setServices(DEMO_SERVICES); setWaitlistOn(false); setLoading(false)
        return
      }
      // Only public profile columns are readable (email and push tokens are private)
      const { data: b } = await supabase.from('barbers')
        .select('id, name, slug, bio, address, photo_url, cover_url, accent, links, blocks, working_hours')
        .eq('slug', slug).single()
      if (!b) { setNotFound(true); setLoading(false); return }
      // Read separately so the page still works if first-visit-discount.sql hasn't been run yet
      const { data: d } = await supabase.from('barbers').select('first_visit_discount').eq('id', b.id).maybeSingle()
      setBarber({ ...b, first_visit_discount: d?.first_visit_discount ?? 0 })
      // waitlist is off until supabase/waitlist.sql has been run (the column is missing before that)
      const { data: w, error: wErr } = await supabase.from('barbers').select('waitlist_enabled').eq('id', b.id).maybeSingle()
      setWaitlistOn(!wErr && !!w?.waitlist_enabled)
      const { data: s } = await supabase.from('services').select('*').eq('barber_id', b.id).order('price')
      setServices(s || [])
      setLoading(false)
    })()
  }, [slug])

  const accent = isHexColor(barber?.accent) ? barber.accent : '#111827'
  // plain white page (the default): no background photo and the White theme or no theme picked
  const plain = !barber?.cover_url && (!isHexColor(barber?.accent) || barber.accent.toLowerCase() === '#ffffff')
  const firstVisit = FIRST_VISIT_DISCOUNT ? (barber?.first_visit_discount ?? 0) : 0
  const discounted = (price: number) => Math.round(price * (100 - firstVisit)) / 100

  /* next 14 days — every day open (24/7) */
  const days = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + i); return d
  })

  /* fetch booked slots whenever date changes */
  useEffect(() => {
    if (!barber || !date) return
    if (barber.id === DEMO_BARBER.id) { Promise.resolve().then(() => setBooked({ day: date.toDateString(), ranges: demoBusy(date) })); return }
    (async () => {
      const dayStart = new Date(date); dayStart.setHours(0, 0, 0, 0)
      const dayEnd = new Date(date); dayEnd.setHours(23, 59, 59, 999)
      // Customers can't read appointments directly; this RPC returns only busy times
      const { data } = await supabase.rpc('get_busy_slots', {
        p_barber_id: barber.id, p_from: dayStart.toISOString(), p_to: dayEnd.toISOString(),
      })
      setBooked({
        day: date.toDateString(),
        ranges: ((data || []) as { start_time: string; end_time: string }[]).map(a => {
          const s = new Date(a.start_time), e = new Date(a.end_time)
          const startM = s < dayStart ? 0 : s.getHours() * 60 + s.getMinutes()
          const endM = e > dayEnd ? 24 * 60 : e.getHours() * 60 + e.getMinutes()
          return [startM, Math.max(endM, startM + 1)] as [number, number]
        }),
      })
    })()
  }, [barber, date])

  const durationMin = service?.duration_min ?? 30
  const dayRanges = date && booked.day === date.toDateString() ? booked.ranges : []
  const isToday = !!date && date.toDateString() === new Date().toDateString()
  const nowMin = new Date().getHours() * 60 + new Date().getMinutes()
  // A slot is unavailable if it overlaps an existing appointment or has already passed today.
  const isTaken = (t: string) => {
    const s = toMin(t), e = s + durationMin
    if (isToday && s <= nowMin) return true
    return dayRanges.some(([bs, be]) => s < be && e > bs)
  }

  // Respect the barber's working hours for the selected day (falls back to all-day if not set)
  const wh: WorkingHours = (barber as { working_hours?: WorkingHours } | null)?.working_hours ?? DEFAULT_HOURS
  const dayHours = wh && date ? wh[DAY_KEYS[date.getDay()]] : undefined
  const isClosed = !!dayHours && dayHours.open === false
  const slots = isClosed
    ? []
    : genSlots(
        service?.duration_min ?? 30,
        dayHours?.open ? toMin(dayHours.start) : 0,
        dayHours?.open ? toMin(dayHours.end) : 24 * 60,
      )

  const share = async () => {
    const url = typeof window !== 'undefined' ? window.location.href : ''
    if (navigator.share) { try { await navigator.share({ title: barber?.name, url }) } catch { /* cancelled */ } }
    else { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000) }
  }

  const submit = async () => {
    if (!barber || !date || !time || !name || !ageOk) return // service is optional
    setSubmitting(true); setError('')
    const [h, m] = time.split(':').map(Number)
    const start = new Date(date); start.setHours(h, m, 0, 0)
    const end = new Date(start.getTime() + (service?.duration_min ?? 30) * 60000)

    const slotTaken = () => {
      setError(t.taken); setSubmitting(false); setTime('')
      const s = h * 60 + m
      setBooked(b => ({ ...b, ranges: [...b.ranges, [s, s + durationMin]] }))
    }

    // demo shop: show the confirmation, but save nothing and send nothing
    if (barber.id === DEMO_BARBER.id) { setDone(true); setSubmitting(false); return }

    // Any non-cancelled appointment that overlaps [start, end) blocks this booking
    const { data: existing } = await supabase.rpc('get_busy_slots', {
      p_barber_id: barber.id, p_from: start.toISOString(), p_to: end.toISOString(),
    })
    if (existing && existing.length) { slotTaken(); return }

    // The id is made here so the notify route can be told which booking this is
    // (visitors can't read appointments back after inserting them)
    const appointmentId = newId()
    const row = {
      id: appointmentId, barber_id: barber.id, service_id: service?.id ?? null, customer_name: name,
      customer_phone: phone || null, customer_email: email || null,
      start_time: start.toISOString(), end_time: end.toISOString(), status: 'pending',
    }
    // language + time zone make reminder emails right for this client (supabase/reminders.sql);
    // if those columns don't exist yet, book without them
    // age_confirmed_at = when the age box was ticked (supabase/age-confirm.sql).
    // If a column doesn't exist yet, retry with fewer extras so booking never breaks.
    const client = { client_lang: lang, client_tz: Intl.DateTimeFormat().resolvedOptions().timeZone.slice(0, 64) }
    const missingColumn = (e: { code?: string; message: string } | null) =>
      !!e && (e.code === 'PGRST204' || e.code === '42703' || /client_(lang|tz)|age_confirmed_at/.test(e.message))
    let { error: err } = await supabase.from('appointments').insert({ ...row, ...client, age_confirmed_at: new Date().toISOString() })
    if (missingColumn(err)) ({ error: err } = await supabase.from('appointments').insert({ ...row, ...client }))
    if (missingColumn(err)) ({ error: err } = await supabase.from('appointments').insert(row))
    // a language the database doesn't accept yet (supabase/languages.sql not run): store English,
    // the confirmation email still goes out in the language picked on the page
    if (err?.code === '23514' && /client_lang/.test(err.message)) ({ error: err } = await supabase.from('appointments').insert({ ...row, ...client, client_lang: 'en', age_confirmed_at: new Date().toISOString() }))
    // 23P01 = the database's no-overlap rule: someone booked this slot a moment ago
    if (err?.code === '23P01') { slotTaken(); return }
    if (err) { setError(t.couldNot); setSubmitting(false); return }
    setDone(true); setSubmitting(false)
    if (FIRST_VISIT_DISCOUNT) supabase.rpc('get_booking_discount', { p_id: appointmentId })
      .then(({ data }) => setAppliedDiscount(typeof data === 'number' ? data : 0))

    // Confirmation email to the customer + push to the barber. The server reads every
    // detail from the database itself; it only needs to know which booking this is.
    fetch('/api/notify-booking', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ appointmentId, lang, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone }),
    }).catch(() => { /* booking already succeeded — notifications are best-effort */ })
  }

  const reset = () => { setOpenRow(null); setDone(false); setAppliedDiscount(0); setService(null); setDate(null); setTime(''); setName(''); setPhone(''); setEmail(''); setError('') }

  /* ───────── loading / 404 ───────── */
  if (loading) return (
    <GlassBackdrop image={null} accent="#111827" plain>
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ ...GLASS_PANEL, width: 76, height: 76, borderRadius: 26, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ width: 26, height: 26, borderRadius: '50%', border: '3px solid rgba(var(--ink),0.25)', borderTopColor: 'var(--fg)', animation: 'spin .7s linear infinite' }} />
        </div>
      </div>
    </GlassBackdrop>
  )
  if (notFound || !barber) return (
    <GlassBackdrop image={null} accent="#111827" plain>
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
        <div style={{ ...GLASS_PANEL, borderRadius: 36, padding: '34px 30px', textAlign: 'center', color: 'var(--fg)', maxWidth: 360 }}>
          <p style={{ fontSize: 40, margin: 0 }}>✂️</p>
          <p style={{ fontSize: 19, fontWeight: 700, margin: '10px 0 6px' }}>{t.notAvailable}</p>
          <p style={{ color: 'rgba(var(--ink),0.7)', fontSize: 14, margin: 0 }}>{t.notAvailableSub}</p>
        </div>
      </div>
    </GlassBackdrop>
  )

  // The panel shows the profile photo; the page background is a separate image (cover_url).
  // Without a background image the backdrop is a soft mesh in the barber's theme colour.
  const bgImage = barber.photo_url
  // today's opening hours for the chip on the photo
  const todayHours = wh[DAY_KEYS[new Date().getDay()]]
  const backdrop = barber.cover_url || null
  const price = service?.price ?? 0
  const total = firstVisit > 0 ? discounted(price) : price

  return (
    <GlassBackdrop image={backdrop} accent={accent} plain={plain}>
      {/* in the dashboard's phone preview: no scrollbar on the right, like a real phone */}
      {inPreview && <style>{'html,body{scrollbar-width:none}html::-webkit-scrollbar,body::-webkit-scrollbar{display:none}'}</style>}
      {/* in the dashboard's phone preview (?preview=1) leave room for the status bar & notch */}
      <div dir={dir} lang={lang} style={{ width: '100%', maxWidth: 470, margin: '0 auto', padding: `${inPreview ? 62 : 22}px 14px 48px`, boxSizing: 'border-box', color: 'var(--fg)' }}>

        {/* ══ the one big glass panel ══ */}
        <div style={{ ...GLASS_PANEL, borderRadius: 46, padding: 14 }}>
          {/* grabber */}
          {!plain && <div style={{ width: 38, height: 5, borderRadius: 3, background: 'rgba(var(--ink),0.45)', margin: '2px auto 12px' }} />}

          {plain ? (
          <>
          {/* plain page: round profile photo, share button top right */}
          <div style={{ position: 'relative', display: 'flex', justifyContent: 'center', paddingTop: 10 }}>
            <button onClick={share} aria-label="Share"
              style={{ position: 'absolute', top: 0, right: 2, width: 38, height: 38, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', background: '#f4f4f5', border: '1px solid #ececec', color: '#1d1d1f' }}>
              {copied
                ? <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M20 6L9 17l-5-5" /></svg>
                : <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" /><polyline points="16 6 12 2 8 6" /><line x1="12" y1="2" x2="12" y2="15" /></svg>}
            </button>
            <div style={{ width: 116, height: 116, borderRadius: '50%', overflow: 'hidden', background: '#ececec', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#1d1d1f', fontSize: 44, fontWeight: 700, boxShadow: '0 0 0 4px #fff, 0 8px 24px rgba(0,0,0,0.10)' }}>
              {bgImage
                ? <img src={bgImage} alt={barber.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                : barber.name?.charAt(0).toUpperCase()}
            </div>
          </div>
          </>
          ) : (
          <>
          {/* photo with glass chips */}
          <div style={{ position: 'relative', width: '100%', aspectRatio: '1 / 0.82', borderRadius: 34, overflow: 'hidden', background: bgImage ? '#1a1a1a' : `linear-gradient(160deg, ${accent} 0%, #1a1a1a 100%)` }}>
            {bgImage
              ? <img src={bgImage} alt={barber.name} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
              : <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'rgba(var(--ink),0.92)', fontSize: 92, fontWeight: 800 }}>{barber.name?.charAt(0).toUpperCase()}</div>}
            <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(0,0,0,0.18) 0%, rgba(0,0,0,0) 35%, rgba(0,0,0,0) 60%, rgba(0,0,0,0.35) 100%)' }} />

            {/* Snippr logo + share */}
            <Link href="/" aria-label="Snippr" title="Snippr" style={{ position: 'absolute', top: 18, left: 18, display: 'block' }}>
              {/* just the wordmark: white on a photo (soft shadow so it stays readable), black otherwise */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={bgImage ? '/logo-white.svg' : '/logo.svg'} alt="Snippr" style={{ display: 'block', height: 26, width: 'auto', filter: bgImage ? 'drop-shadow(0 1px 6px rgba(0,0,0,0.45))' : 'none' }} />
            </Link>
            <button onClick={share} aria-label="Share"
              style={{ ...GLASS_CHIP, position: 'absolute', top: 14, right: 14, width: 40, height: 40, borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--chip-fg)' }}>
              {copied
                ? <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M20 6L9 17l-5-5" /></svg>
                : <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" /><polyline points="16 6 12 2 8 6" /><line x1="12" y1="2" x2="12" y2="15" /></svg>}
            </button>

            {/* chips over the photo */}
            <div style={{ position: 'absolute', left: 0, right: 0, bottom: 16, display: 'flex', justifyContent: 'center', gap: 8, flexWrap: 'wrap', padding: '0 12px' }}>
              <span style={{ ...GLASS_CHIP, display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 13px', borderRadius: 999, fontSize: 12.5, fontWeight: 600 }}>
                <span style={{ width: 7, height: 7, borderRadius: '50%', background: todayHours?.open ? '#4ade80' : '#a1a1aa', boxShadow: todayHours?.open ? '0 0 8px #4ade80' : 'none' }} />
                {todayHours?.open ? t.openToday(todayHours.start, todayHours.end) : t.closedToday}
              </span>
              {firstVisit > 0 && (
                <span style={{ ...GLASS_CHIP, display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 13px', borderRadius: 999, fontSize: 12.5, fontWeight: 600 }}>
                  {t.firstOff(firstVisit)}
                </span>
              )}
            </div>
          </div>
          </>
          )}

          <div style={{ padding: '18px 10px 6px' }}>
            {/* who */}
            <h1 style={{ fontSize: 25, fontWeight: 700, margin: 0, letterSpacing: '-0.02em', textAlign: 'center' }}>{barber.name}</h1>
            {barber.address && (
              <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(barber.address)}`} target="_blank" rel="noopener noreferrer"
                style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 5, color: 'rgba(var(--ink),0.82)', fontSize: 13.5, margin: '6px 0 0', textDecoration: 'none' }}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" /></svg>
                <span style={{ textDecoration: 'underline', textUnderlineOffset: 2 }}>{barber.address}</span>
              </a>
            )}
            {barber.links && barber.links.length > 0 && (
              <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 14 }}>
                {barber.links.filter(l => safeUrl(l.url)).map((l, i) => (
                  <a key={i} href={safeUrl(l.url) ?? '#'} target="_blank" rel="noopener noreferrer"
                    style={{ ...GLASS_CHIP, width: 40, height: 40, borderRadius: 13, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--chip-fg)' }}>
                    <SocialIcon platform={l.platform} size={19} />
                  </a>
                ))}
              </div>
            )}
            {plain && (
              <div style={{ display: 'flex', justifyContent: 'center', gap: 8, flexWrap: 'wrap', marginTop: 14 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 12px', borderRadius: 999, fontSize: 12.5, fontWeight: 600, background: '#f4f4f5', border: '1px solid #ececec', color: '#3a3a3c' }}>
                  <span style={{ width: 7, height: 7, borderRadius: '50%', background: todayHours?.open ? '#22c55e' : '#a1a1aa' }} />
                  {todayHours?.open ? t.openToday(todayHours.start, todayHours.end) : t.closedToday}
                </span>
                {firstVisit > 0 && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', padding: '6px 12px', borderRadius: 999, fontSize: 12.5, fontWeight: 600, background: '#f4f4f5', border: '1px solid #ececec', color: '#3a3a3c' }}>
                    {t.firstOff(firstVisit)}
                  </span>
                )}
              </div>
            )}
            {barber.bio && <p style={{ textAlign: 'center', color: 'rgba(var(--ink),0.82)', fontSize: 14, margin: '14px auto 0', maxWidth: 360, lineHeight: 1.5 }}>{barber.bio}</p>}

            {/* link buttons + videos */}
            {barber.blocks && barber.blocks.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 18 }}>
                {barber.blocks.map(b => {
                  if (b.type === 'embed') {
                    // Only YouTube videos are embedded; any other address is never put in an iframe
                    const ytId = youtubeId(b.url)
                    if (!ytId) return null
                    return (
                      <div key={b.id} style={{ borderRadius: 22, overflow: 'hidden', aspectRatio: '16/9', width: '100%', border: '1px solid rgba(var(--ink),0.25)' }}>
                        <YoutubeClickToLoad id={ytId} title={b.title} lang={lang} />
                      </div>
                    )
                  }
                  if (plain && b.image) return (
                    <a key={b.id} href={safeUrl(b.url) ?? '#'} target="_blank" rel="noopener noreferrer"
                      style={{ position: 'relative', display: 'block', aspectRatio: '16 / 9', borderRadius: 18, overflow: 'hidden', textDecoration: 'none', background: '#ececec', transition: 'transform .15s' }}
                      onMouseEnter={e => { e.currentTarget.style.transform = 'scale(1.01)' }}
                      onMouseLeave={e => { e.currentTarget.style.transform = 'scale(1)' }}>
                      <img src={b.image} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
                      <span style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(0,0,0,0) 45%, rgba(0,0,0,0.65) 100%)' }} />
                      <span style={{ position: 'absolute', left: 16, right: 16, bottom: 14, color: '#fff', fontSize: 15, fontWeight: 700, lineHeight: 1.3 }}>{b.title}</span>
                    </a>
                  )
                  return (
                    <a key={b.id} href={safeUrl(b.url) ?? '#'} target="_blank" rel="noopener noreferrer"
                      style={{ ...GLASS_ROW, display: 'flex', alignItems: 'center', minHeight: 52, padding: 7, borderRadius: 999, color: 'var(--fg)', textDecoration: 'none', transition: 'transform .15s' }}
                      onMouseEnter={e => { e.currentTarget.style.transform = 'scale(1.015)' }}
                      onMouseLeave={e => { e.currentTarget.style.transform = 'scale(1)' }}>
                      {b.image
                        ? <img src={b.image} alt="" style={{ width: 38, height: 38, borderRadius: 999, objectFit: 'cover', flexShrink: 0 }} />
                        : <span style={{ width: 38, height: 38, borderRadius: 999, background: 'rgba(var(--ink),0.18)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15, flexShrink: 0 }}>🔗</span>}
                      <span style={{ flex: 1, textAlign: 'center', fontSize: 14.5, fontWeight: 600, padding: '0 38px 0 0' }}>{b.title}</span>
                    </a>
                  )
                })}
              </div>
            )}

            {done ? (
              /* ══ booked ══ */
              <div style={{ textAlign: 'center', padding: '26px 4px 10px' }}>
                <div style={{ ...GLASS_CHIP, width: 62, height: 62, margin: '0 auto', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#4ade80" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5" /></svg>
                </div>
                <h2 style={{ fontSize: 21, fontWeight: 700, margin: '16px 0 6px' }}>{t.requested}</h2>
                <p style={{ color: 'rgba(var(--ink),0.82)', fontSize: 14, margin: 0 }}>
                  {service ? `${service.name} · ` : ''}{date?.toLocaleDateString(locale, { weekday: 'long', month: 'long', day: 'numeric' })} {t.at} {time}
                </p>
                {appliedDiscount > 0 && (
                  <p style={{ ...GLASS_CHIP, display: 'inline-block', marginTop: 14, padding: '9px 15px', borderRadius: 16, fontSize: 13.5, fontWeight: 600 }}>
                    🎁 {appliedDiscount}% first-visit discount applied{service && service.price > 0 ? ` — you pay ${formatMoney(Math.round(service.price * (100 - appliedDiscount)) / 100, ccy)} instead of ${formatMoney(service.price, ccy)}` : ''}
                  </p>
                )}
                <p style={{ color: 'rgba(var(--ink),0.65)', fontSize: 13, margin: '12px 0 0' }}>{t.willConfirm(barber.name)}</p>
                <button onClick={reset} style={{ ...GLASS_PILL_BTN, marginTop: 20 }}>{t.another}</button>
              </div>
            ) : (
              <>
                {/* ══ booking details — iPhone Settings-style grouped lists ══ */}
                <p style={SECTION_TITLE}>{t.details}</p>

                {/* group 1: service · date · time (tap a row to open it) */}
                <div style={IOS_GROUP}>
                  {services.length > 0 && (
                    <>
                      <IosRow icon={Scissors} label={t.service} value={service ? service.name : t.optional} open={openRow === 'service'}
                        onClick={() => setOpenRow(openRow === 'service' ? null : 'service')} />
                      {openRow === 'service' && (
                        <div style={IOS_PANEL}>
                          {services.map((s, k) => {
                            const sel = service?.id === s.id
                            return (
                              <button key={s.id} onClick={() => { setService(sel ? null : s); setTime(''); setOpenRow(sel ? 'service' : 'date') }}
                                style={{ ...IOS_OPTION, borderTop: k ? IOS_SEPARATOR : 'none' }}>
                                <span style={{ flex: 1, minWidth: 0 }}>
                                  <span style={{ display: 'block', fontSize: 15 }}>{s.name}</span>
                                  <span style={{ display: 'block', fontSize: 12.5, color: 'rgba(var(--ink),0.65)', marginTop: 1 }}>
                                    {s.duration_min} {t.min}{firstVisit > 0 && s.price > 0 ? ` · first visit ${formatMoney(discounted(s.price), ccy)}` : ''}
                                  </span>
                                </span>
                                <span style={{ fontSize: 15, color: 'rgba(var(--ink),0.85)' }}>{formatMoney(s.price, ccy)}</span>
                                <span style={{ width: 22, textAlign: 'right', color: '#0a84ff', fontSize: 17, fontWeight: 700 }}>{sel ? '✓' : ''}</span>
                              </button>
                            )
                          })}
                        </div>
                      )}
                      <div style={IOS_SEPARATOR_LINE} />
                    </>
                  )}

                  <IosRow icon={CalendarDays} label={t.date} open={openRow === 'date'}
                    value={date ? date.toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short' }) : t.choose}
                    onClick={() => setOpenRow(openRow === 'date' ? null : 'date')} />
                  {openRow === 'date' && (
                    <div style={{ ...IOS_PANEL, padding: '12px 12px 14px' }}>
                      <div className="glass-scroll" style={{ display: 'flex', gap: 8, overflowX: 'auto' }}>
                        {days.map(d => {
                          const sel = date && toLocalKey(d) === toLocalKey(date)
                          return (
                            <button key={d.toISOString()} onClick={() => { setDate(d); setTime(''); setOpenRow('time') }}
                              style={{ ...(sel ? GLASS_SELECTED : GLASS_ROW), flexShrink: 0, width: 54, padding: '8px 0', borderRadius: 16, cursor: 'pointer', textAlign: 'center', color: sel ? 'var(--sel-fg)' : 'var(--fg)', fontFamily: 'inherit' }}>
                              <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', opacity: 0.75 }}>{d.toLocaleDateString(locale, { weekday: 'short' })}</div>
                              <div style={{ fontSize: 17, fontWeight: 700, marginTop: 2 }}>{d.getDate()}</div>
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  )}

                  <div style={IOS_SEPARATOR_LINE} />
                  <IosRow icon={Clock3} label={t.time} open={openRow === 'time'} disabled={!date}
                    value={time || (date ? t.choose : t.pickDate)}
                    onClick={() => { if (date) setOpenRow(openRow === 'time' ? null : 'time') }} />
                  {openRow === 'time' && date && (
                    <div style={{ ...IOS_PANEL, padding: 12 }}>
                      {isClosed ? (
                        <p style={{ textAlign: 'center', color: 'rgba(var(--ink),0.8)', fontSize: 14, padding: '10px 0', margin: 0 }}>{t.closedDay}</p>
                      ) : (
                        <div className="glass-scroll" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, maxHeight: 200, overflowY: 'auto' }}>
                          {slots.map(t => {
                            const taken = isTaken(t)
                            const sel = time === t
                            return (
                              <button key={t} disabled={taken} onClick={() => { setTime(t); setOpenRow(null) }}
                                style={{ ...(sel ? GLASS_SELECTED : GLASS_ROW), padding: '9px 0', borderRadius: 12, color: sel ? 'var(--sel-fg)' : 'var(--fg)', fontSize: 13.5, fontWeight: 600, cursor: taken ? 'not-allowed' : 'pointer', opacity: taken ? 0.32 : 1, textDecoration: taken ? 'line-through' : 'none', fontFamily: 'inherit' }}>
                                {t}
                              </button>
                            )
                          })}
                        </div>
                      )}
                      {waitlistOn && (
                        <WaitlistJoin key={date.toDateString()} t={t} locale={locale} barberId={barber.id} date={date} serviceId={service?.id ?? null}
                          full={isClosed || (slots.length > 0 && slots.every(isTaken))} />
                      )}
                    </div>
                  )}
                </div>
                <p style={IOS_FOOTNOTE}>{t.footnote}</p>

                {/* group 2: your details, iOS form rows */}
                {date && time && (
                  <>
                    <p style={IOS_HEADER}>{t.yourDetails}</p>
                    <div style={IOS_GROUP}>
                      <IosField icon={UserRound} label={t.name} value={name} onChange={setName} placeholder={t.required} />
                      <div style={IOS_SEPARATOR_LINE} />
                      <IosField icon={Mail} label={t.email} value={email} onChange={setEmail} placeholder={t.forConfirm} type="email" />
                      <div style={IOS_SEPARATOR_LINE} />
                      <IosField icon={Phone} label={t.phone} value={phone} onChange={setPhone} placeholder={t.optional} type="tel" />
                    </div>
                    {firstVisit > 0 && (
                      <p style={IOS_FOOTNOTE}>🎁 First time here? Add your phone or email and {firstVisit}% is taken off automatically.</p>
                    )}

                    {/* age confirmation (required) */}
                    <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, margin: '14px 6px 0', cursor: 'pointer', fontSize: 13, lineHeight: 1.45, color: 'rgba(var(--ink),0.85)' }}>
                      <input type="checkbox" checked={ageOk} onChange={e => setAgeOk(e.target.checked)}
                        style={{ width: 18, height: 18, marginTop: 1, flexShrink: 0, accentColor: 'var(--fg)', cursor: 'pointer' }} />
                      <span>
                        {t.ageOk}{' '}
                        <a href="/privacy" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--fg)', textDecoration: 'underline' }}>{t.privacy}</a>
                      </span>
                    </label>

                    {/* group 3: payment details */}
                    {service && (
                      <>
                        <p style={IOS_HEADER}>{t.payment}</p>
                        <div style={IOS_GROUP}>
                          <div style={IOS_STATIC_ROW}><span>{service.name}</span><span style={{ color: 'rgba(var(--ink),0.8)' }}>{formatMoney(price, ccy)}</span></div>
                          {firstVisit > 0 && price > 0 && (
                            <>
                              <div style={IOS_SEPARATOR_LINE} />
                              <div style={{ ...IOS_STATIC_ROW, color: 'var(--pink)' }}><span>🎁 First visit −{firstVisit}%</span><span>−{formatMoney(price - total, ccy)}</span></div>
                            </>
                          )}
                          <div style={IOS_SEPARATOR_LINE} />
                          <div style={{ ...IOS_STATIC_ROW, fontWeight: 700 }}><span>{t.total}</span><span>{formatMoney(total, ccy)}</span></div>
                        </div>
                        {firstVisit > 0 && price > 0 && <p style={IOS_FOOTNOTE}>The discount applies if this is your first visit.</p>}
                      </>
                    )}
                  </>
                )}

                {error && <p style={{ color: 'var(--err)', fontSize: 13, margin: '14px 0 0', textAlign: 'center', fontWeight: 600 }}>{error}</p>}
              </>
            )}
          </div>
        </div>

        {/* ══ white "Book" pill under the panel ══ */}
        {!done && date && time && (
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: 16 }}>
            <button onClick={submit} disabled={submitting || !name || !ageOk}
              style={{ padding: '15px 34px', borderRadius: 999, background: 'var(--sel-bg)', border: 'none', color: 'var(--sel-fg)', fontSize: 15.5, fontWeight: 700, fontFamily: 'inherit',
                boxShadow: '0 12px 30px rgba(0,0,0,0.25)', cursor: submitting || !name || !ageOk ? 'not-allowed' : 'pointer', opacity: submitting || !name || !ageOk ? 0.6 : 1 }}>
              {submitting ? t.booking : service ? `${t.book} · ${formatMoney(total, ccy)}` : t.book}
            </button>
          </div>
        )}
        {!done && date && time && (!name || !ageOk) && (
          <p style={{ textAlign: 'center', fontSize: 12, color: 'rgba(var(--ink),0.75)', margin: '8px 0 0' }}>{!name ? t.enterName : t.ageHint}</p>
        )}

        {/* footer */}
        <p style={{ textAlign: 'center', marginTop: 22, color: 'rgba(var(--ink),0.7)', fontSize: 12.5 }}>
          {t.powered} <Link href="/" style={{ color: 'var(--fg)', fontWeight: 700, textDecoration: 'none' }}>Snippr</Link>
        </p>
        <div lang="mul" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 6, marginTop: 10 }}>
          {(['nl', 'de', 'en', 'tr', 'ar'] as BLang[]).map(l => (
            <button key={l} onClick={() => switchLang(l)} aria-pressed={lang === l}
              style={{ ...GLASS_CHIP, padding: '5px 12px', borderRadius: 999, fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', color: 'var(--chip-fg)', opacity: lang === l ? 1 : 0.55 }}>
              {LANG_NAMES[l]}
            </button>
          ))}
        </div>
      </div>
    </GlassBackdrop>
  )
}

/* ───────── visionOS-style liquid glass ───────── */

// Full-screen photo behind everything (the barber's photo, or a default), softly blurred and
// tinted with the barber's colour, so the glass panel has something to refract.
// plain = the simple white page (default); otherwise dark glass over the theme / background photo
const VARS_GLASS = {
  '--fg': '#ffffff', '--ink': '255,255,255', '--sel-bg': '#ffffff', '--sel-fg': '#111111', '--err': '#fecaca', '--pink': '#fbcfe8',
  '--chip-bg': 'rgba(255,255,255,0.18)', '--chip-fg': '#ffffff', '--chip-border': '1px solid rgba(255,255,255,0.32)', '--chip-shadow': 'inset 0 1px 0 rgba(255,255,255,0.35)',
  '--panel-bg': 'linear-gradient(160deg, rgba(255,255,255,0.24) 0%, rgba(255,255,255,0.06) 100%), rgba(24,22,30,0.24)',
  '--panel-border': '1px solid rgba(255,255,255,0.28)',
  '--row-bg': 'rgba(255,255,255,0.10)', '--row-border': '1px solid rgba(255,255,255,0.18)', '--row-shadow': 'inset 0 1px 0 rgba(255,255,255,0.14)', '--panel2-bg': 'rgba(0,0,0,0.14)',
  '--group-bg': 'rgba(255,255,255,0.13)', '--group-border': '1px solid rgba(255,255,255,0.20)', '--group-shadow': 'inset 0 1px 0 rgba(255,255,255,0.16)',
  '--panel-shadow': 'inset 0 1px 0 rgba(255,255,255,0.40), inset 0 -1px 0 rgba(255,255,255,0.06), 0 30px 80px rgba(0,0,0,0.35)',
} as React.CSSProperties
const VARS_PLAIN = {
  '--fg': '#1d1d1f', '--ink': '29,29,31', '--sel-bg': '#1d1d1f', '--sel-fg': '#ffffff', '--err': '#c62828', '--pink': '#be185d',
  '--chip-bg': '#1d1d1f', '--chip-fg': '#ffffff', '--chip-border': '1px solid #1d1d1f', '--chip-shadow': 'none',
  '--row-bg': '#ffffff', '--row-border': '1px solid #e4e4e7', '--row-shadow': 'none', '--panel2-bg': '#f4f4f5',
  '--group-bg': '#fafafa', '--group-border': '1px solid #ececec', '--group-shadow': 'none',
  '--panel-bg': '#ffffff', '--panel-border': '1px solid #ececec', '--panel-shadow': '0 1px 2px rgba(0,0,0,0.04), 0 20px 50px -30px rgba(0,0,0,0.18)',
} as React.CSSProperties

function GlassBackdrop({ image, accent, plain = false, children }: { image: string | null; accent: string; plain?: boolean; children: React.ReactNode }) {
  return (
    <div style={{ ...(plain ? VARS_PLAIN : VARS_GLASS), position: 'relative', minHeight: '100vh', fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif', overflow: 'hidden', background: plain ? '#f4f4f5' : '#1a1a1c' }}>
      <style>{`
        @keyframes spin{to{transform:rotate(360deg)}}
        .glass-input::placeholder{color:rgba(var(--ink),0.6)}
        .glass-input:focus{background:transparent!important;box-shadow:none!important}.glass-input:-webkit-autofill,.glass-input:-webkit-autofill:hover,.glass-input:-webkit-autofill:focus{-webkit-text-fill-color:var(--fg);caret-color:var(--fg);-webkit-box-shadow:0 0 0 1000px transparent inset;transition:background-color 9999s ease-out 0s}
        [dir=rtl] .ios-chev{display:inline-block;scale:-1 1}
        .glass-scroll{scrollbar-width:none}
        .glass-scroll::-webkit-scrollbar{display:none}
      `}</style>
      {!plain && <div aria-hidden style={{ position: 'fixed', inset: 0, zIndex: 0 }}>
        {image
          ? <img src={image} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', transform: 'scale(1.12)', filter: 'blur(14px) saturate(1.15)' }} />
          : <div style={{ position: 'absolute', inset: 0, background: wallpaper(accent), filter: 'blur(40px) saturate(1.2)', transform: 'scale(1.2)' }} />}
        <div style={{ position: 'absolute', inset: 0, background: image ? `radial-gradient(circle at 20% 10%, ${accent}55 0%, transparent 55%), linear-gradient(180deg, rgba(0,0,0,0.10) 0%, rgba(0,0,0,0.35) 100%)` : 'linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.18) 100%)' }} />
      </div>}
      <div style={{ position: 'relative', zIndex: 1 }}>{children}</div>
    </div>
  )
}

const GLASS_PANEL: React.CSSProperties = {
  background: 'var(--panel-bg)',
  backdropFilter: 'blur(40px) saturate(170%)',
  WebkitBackdropFilter: 'blur(40px) saturate(170%)',
  border: 'var(--panel-border)',
  boxShadow: 'var(--panel-shadow)',
}
const GLASS_CHIP: React.CSSProperties = {
  background: 'var(--chip-bg)',
  backdropFilter: 'blur(20px) saturate(170%)',
  WebkitBackdropFilter: 'blur(20px) saturate(170%)',
  border: 'var(--chip-border)',
  boxShadow: 'var(--chip-shadow)',
  color: 'var(--chip-fg)',
}
const GLASS_ROW: React.CSSProperties = {
  background: 'var(--row-bg)',
  border: 'var(--row-border)',
  boxShadow: 'var(--row-shadow)',
}
const GLASS_SELECTED: React.CSSProperties = {
  background: 'var(--sel-bg)',
  border: '1px solid var(--sel-bg)',
  boxShadow: '0 6px 18px rgba(0,0,0,0.18)',
}
const GLASS_PILL_BTN: React.CSSProperties = {
  ...GLASS_CHIP, padding: '11px 22px', borderRadius: 999, fontSize: 14, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit',
}
// ── iPhone Settings-style grouped list ──
const IOS_GROUP: React.CSSProperties = {
  background: 'var(--group-bg)', border: 'var(--group-border)', borderRadius: 22, overflow: 'hidden',
  boxShadow: 'var(--group-shadow)',
}
const IOS_SEPARATOR = '0.5px solid rgba(var(--ink),0.22)'
const IOS_SEPARATOR_LINE: React.CSSProperties = { height: 0, borderTop: IOS_SEPARATOR, marginLeft: 58 }
const IOS_PANEL: React.CSSProperties = { background: 'var(--panel2-bg)', borderTop: IOS_SEPARATOR }
const IOS_OPTION: React.CSSProperties = {
  width: '100%', display: 'flex', alignItems: 'center', gap: 10, padding: '11px 16px 11px 58px', background: 'transparent',
  border: 'none', color: 'var(--fg)', textAlign: 'left', cursor: 'pointer', fontFamily: 'inherit',
}
const IOS_STATIC_ROW: React.CSSProperties = { display: 'flex', justifyContent: 'space-between', gap: 12, padding: '13px 16px', fontSize: 15, color: 'var(--fg)' }
const IOS_HEADER: React.CSSProperties = { fontSize: 12.5, fontWeight: 500, color: 'rgba(var(--ink),0.65)', textTransform: 'uppercase', letterSpacing: '0.04em', margin: '22px 16px 7px' }
const IOS_FOOTNOTE: React.CSSProperties = { fontSize: 12.5, color: 'rgba(var(--ink),0.65)', margin: '7px 16px 0', lineHeight: 1.45 }

// a tappable row: coloured icon square, label, value and a chevron that turns when open
// plain icon tile for the rows: one colour, thin outline (no coloured gradients)
const ICON_TILE: React.CSSProperties = { width: 32, height: 32, borderRadius: 9, background: 'rgba(var(--ink),0.08)', border: '1px solid rgba(var(--ink),0.16)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, color: 'rgba(var(--ink),0.9)' }

function IosRow({ icon: Icon, label, value, open, disabled, onClick }: { icon: LucideIcon; label: string; value: string; open: boolean; disabled?: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} disabled={disabled}
      style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 12, padding: '11px 14px', background: open ? 'rgba(var(--ink),0.08)' : 'transparent', border: 'none', color: 'var(--fg)', cursor: disabled ? 'default' : 'pointer', fontFamily: 'inherit', textAlign: 'left', opacity: disabled ? 0.6 : 1 }}>
      <span style={ICON_TILE}><Icon size={17} strokeWidth={1.75} /></span>
      <span style={{ fontSize: 15.5 }}>{label}</span>
      <span style={{ marginLeft: 'auto', fontSize: 15, color: 'rgba(var(--ink),0.7)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '55%' }}>{value}</span>
      <span className="ios-chev" style={{ display: 'flex', color: 'rgba(var(--ink),0.45)', transform: open ? 'rotate(90deg)' : 'none', transition: 'transform .2s' }}><ChevronRight size={18} strokeWidth={2.4} /></span>
    </button>
  )
}

// an iOS form row: icon, label on the left, input on the right
function IosField({ icon: Icon, label, value, onChange, placeholder, type = 'text' }: { icon: LucideIcon; label: string; value: string; onChange: (v: string) => void; placeholder: string; type?: string }) {
  return (
    <label style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 14px', color: 'var(--fg)', cursor: 'text' }}>
      <span style={ICON_TILE}><Icon size={17} strokeWidth={1.75} /></span>
      <span style={{ fontSize: 15.5, width: 64, flexShrink: 0 }}>{label}</span>
      <input className="glass-input" type={type} spellCheck={false} autoCorrect="off" value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
        style={{ flex: 1, minWidth: 0, background: 'transparent', border: 'none', outline: 'none', color: 'var(--fg)', fontSize: 15.5, textAlign: 'right', padding: '6px 0', fontFamily: 'inherit' }} />
    </label>
  )
}

const SECTION_TITLE: React.CSSProperties = {
  fontSize: 15.5, fontWeight: 600, margin: '24px 4px 14px', paddingBottom: 12, borderBottom: '1px solid rgba(var(--ink),0.22)', color: 'var(--fg)',
}

/* Clean monochrome social icons (Linktree style) */
function SocialIcon({ platform, size = 26 }: { platform: string; size?: number }) {
  const p = { width: size, height: size, viewBox: '0 0 24 24', fill: 'currentColor' }
  switch (platform) {
    case 'instagram':
      return <svg {...p}><path d="M12 2.2c3.2 0 3.6 0 4.9.07 1.2.06 1.8.25 2.2.42.55.21.95.47 1.37.89.42.42.68.82.89 1.37.17.4.36 1 .42 2.2.06 1.3.07 1.7.07 4.9s0 3.6-.07 4.9c-.06 1.2-.25 1.8-.42 2.2-.21.55-.47.95-.89 1.37-.42.42-.82.68-1.37.89-.4.17-1 .36-2.2.42-1.3.06-1.7.07-4.9.07s-3.6 0-4.9-.07c-1.2-.06-1.8-.25-2.2-.42-.55-.21-.95-.47-1.37-.89-.42-.42-.68-.82-.89-1.37-.17-.4-.36-1-.42-2.2C2.2 15.6 2.2 15.2 2.2 12s0-3.6.07-4.9c.06-1.2.25-1.8.42-2.2.21-.55.47-.95.89-1.37.42-.42.82-.68 1.37-.89.4-.17 1-.36 2.2-.42C8.4 2.2 8.8 2.2 12 2.2zm0 1.8c-3.1 0-3.5 0-4.7.07-.9.04-1.4.2-1.7.32-.43.17-.74.37-1.06.69-.32.32-.52.63-.69 1.06-.12.3-.28.8-.32 1.7C3.46 8.5 3.45 8.9 3.45 12s0 3.5.07 4.7c.04.9.2 1.4.32 1.7.17.43.37.74.69 1.06.32.32.63.52 1.06.69.3.12.8.28 1.7.32 1.2.06 1.6.07 4.7.07s3.5 0 4.7-.07c.9-.04 1.4-.2 1.7-.32.43-.17.74-.37 1.06-.69.32-.32.52-.63.69-1.06.12-.3.28-.8.32-1.7.06-1.2.07-1.6.07-4.7s0-3.5-.07-4.7c-.04-.9-.2-1.4-.32-1.7a2.9 2.9 0 0 0-.69-1.06 2.9 2.9 0 0 0-1.06-.69c-.3-.12-.8-.28-1.7-.32C15.5 4 15.1 4 12 4zm0 3.06A4.94 4.94 0 1 1 12 17a4.94 4.94 0 0 1 0-9.88zm0 1.8a3.14 3.14 0 1 0 0 6.28 3.14 3.14 0 0 0 0-6.28zM17.1 6.9a1.15 1.15 0 1 1 0 2.3 1.15 1.15 0 0 1 0-2.3z"/></svg>
    case 'youtube':
      return <svg {...p}><path d="M23 7.5a3 3 0 0 0-2.1-2.1C19 4.9 12 4.9 12 4.9s-7 0-8.9.5A3 3 0 0 0 1 7.5 31 31 0 0 0 .5 12 31 31 0 0 0 1 16.5a3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.5 31 31 0 0 0-.5-4.5zM9.75 15.5v-7l6 3.5z"/></svg>
    case 'tiktok':
      return <svg {...p}><path d="M16.6 5.8a4.3 4.3 0 0 1-1-2.8h-3.1v12.4a2.5 2.5 0 1 1-2.5-2.5c.26 0 .5.04.74.11V9.85a5.6 5.6 0 0 0-.74-.05A5.6 5.6 0 1 0 15.6 15.4V9.1a7.3 7.3 0 0 0 4.3 1.38V7.4a4.3 4.3 0 0 1-3.3-1.6z"/></svg>
    case 'x':
      return <svg {...p}><path d="M18.2 2.3h3.3l-7.2 8.2 8.5 11.2h-6.7l-5.2-6.8-6 6.8H1.6l7.7-8.8L1.1 2.3h6.8l4.7 6.2zm-1.2 17.6h1.8L7.1 4.1H5.2z"/></svg>
    case 'facebook':
      return <svg {...p}><path d="M22 12a10 10 0 1 0-11.6 9.9v-7H7.9V12h2.5V9.8c0-2.5 1.5-3.9 3.8-3.9 1.1 0 2.2.2 2.2.2v2.5h-1.3c-1.2 0-1.6.8-1.6 1.6V12h2.8l-.45 2.9h-2.35v7A10 10 0 0 0 22 12z"/></svg>
    case 'whatsapp':
      return <svg {...p}><path d="M12 2a10 10 0 0 0-8.5 15.2L2 22l4.9-1.5A10 10 0 1 0 12 2zm0 1.8a8.2 8.2 0 0 1 6.9 12.6l-.2.3.6 2.2-2.3-.6-.3.2A8.2 8.2 0 1 1 12 3.8zm-3 3.5c-.2 0-.5.07-.7.36-.24.3-.9.9-.9 2.2s.92 2.55 1.05 2.73c.13.18 1.8 2.9 4.45 3.94 2.2.86 2.65.7 3.13.65.48-.04 1.55-.63 1.77-1.25.22-.62.22-1.15.15-1.26-.07-.1-.26-.18-.55-.32-.29-.15-1.7-.84-1.96-.94-.26-.1-.46-.15-.65.15-.18.29-.74.93-.9 1.12-.17.18-.33.2-.62.07-.29-.15-1.22-.45-2.32-1.43-.86-.77-1.44-1.7-1.6-2-.16-.29-.02-.45.13-.6.13-.13.29-.34.44-.5.14-.18.19-.3.29-.5.1-.2.05-.36-.02-.5-.07-.15-.65-1.58-.9-2.16-.23-.56-.47-.49-.65-.5z"/></svg>
    case 'website':
      return <svg {...p}><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm6.9 6h-2.95a15.7 15.7 0 0 0-1.38-3.56A8.03 8.03 0 0 1 18.9 8zM12 4.1c.83 1.2 1.48 2.53 1.9 3.9h-3.8c.42-1.37 1.07-2.7 1.9-3.9zM4.26 14a8.2 8.2 0 0 1 0-4h3.38a16.5 16.5 0 0 0 0 4zm.84 2h2.95c.34 1.27.8 2.46 1.38 3.56A8.03 8.03 0 0 1 5.1 16zm2.95-8H5.1a8.03 8.03 0 0 1 4.33-3.56A15.7 15.7 0 0 0 8.05 8zM12 19.9c-.83-1.2-1.48-2.53-1.9-3.9h3.8c-.42 1.37-1.07 2.7-1.9 3.9zm2.36-5.9H9.64a14.7 14.7 0 0 1 0-4h4.72a14.7 14.7 0 0 1 0 4zm.2 5.56c.59-1.1 1.05-2.29 1.39-3.56h2.95a8.03 8.03 0 0 1-4.33 3.56zM16.36 14a16.5 16.5 0 0 0 0-4h3.38a8.2 8.2 0 0 1 0 4z"/></svg>
    default:
      return <svg {...p}><path d="M10.6 13.4a3 3 0 0 0 4.5.3l2-2a3 3 0 0 0-4.2-4.2l-1.1 1.1m-.4 3.2a3 3 0 0 0-4.5-.3l-2 2a3 3 0 0 0 4.2 4.2l1.1-1.1" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>
  }
}

/* ── waitlist: shown under the times; opens a small form ── */
function WaitlistJoin({ t, locale, barberId, date, serviceId, full }: { t: BWords; locale: string; barberId: string; date: Date; serviceId: string | null; full: boolean }) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [pref, setPref] = useState<'any' | 'morning' | 'afternoon' | 'evening'>('any')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [done, setDone] = useState(false)
  const input: React.CSSProperties = { width: '100%', boxSizing: 'border-box', padding: '11px 13px', borderRadius: 12, border: '1px solid rgba(var(--ink),0.28)', background: 'rgba(var(--ink),0.14)', color: 'var(--fg)', fontSize: 15, outline: 'none', fontFamily: 'inherit' }
  const dayKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

  const join = async () => {
    setMsg('')
    if (!name.trim()) return setMsg(t.wlNeedName)
    if (!phone.trim() && !email.trim()) return setMsg(t.wlNeedContact)
    setBusy(true)
    const { error } = await supabase.rpc('join_waitlist', {
      p_barber_id: barberId, p_name: name.trim(), p_phone: phone.trim() || null, p_email: email.trim() || null,
      p_service_id: serviceId, p_date: dayKey, p_time_pref: pref,
    })
    setBusy(false)
    if (error) return setMsg(error.code === 'P0001' && locale === 'en-GB' ? error.message : t.wlFail)
    setDone(true)
  }

  if (done) return (
    <p style={{ margin: '12px 0 0', textAlign: 'center', fontSize: 14, color: 'var(--fg)', fontWeight: 600 }}>
      {t.wlDone}
    </p>
  )

  if (!open) return (
    <button onClick={() => setOpen(true)} style={{ display: 'block', margin: '12px auto 0', background: full ? 'var(--sel-bg)' : 'transparent', color: full ? 'var(--sel-fg)' : 'var(--fg)', border: full ? 'none' : '1px solid rgba(var(--ink),0.35)', borderRadius: 999, padding: '9px 16px', fontSize: 13.5, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>
      {full ? t.wlFull : t.wlAsk}
    </button>
  )

  return (
    <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
      <p style={{ margin: '0 0 2px', fontSize: 13.5, color: 'rgba(var(--ink),0.85)' }}>
        {t.wlFor(date.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' }))}
      </p>
      <input value={name} onChange={e => setName(e.target.value)} placeholder={t.wlName} maxLength={100} style={input} />
      <input value={phone} onChange={e => setPhone(e.target.value)} placeholder={t.wlPhone} inputMode="tel" maxLength={40} style={input} />
      <input value={email} onChange={e => setEmail(e.target.value)} placeholder={t.wlEmail} type="email" maxLength={254} style={input} />
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {(['any', 'morning', 'afternoon', 'evening'] as const).map((k, i) => [k, t.wlPrefs[i]] as const).map(([k, l]) => (
          <button key={k} onClick={() => setPref(k)} style={{ borderRadius: 999, padding: '7px 12px', fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', border: 'none', background: pref === k ? 'var(--sel-bg)' : 'rgba(var(--ink),0.16)', color: pref === k ? 'var(--sel-fg)' : 'var(--fg)' }}>{l}</button>
        ))}
      </div>
      {msg && <p style={{ margin: 0, fontSize: 13, color: '#ffd1d1' }}>{msg}</p>}
      <button onClick={join} disabled={busy} style={{ marginTop: 4, borderRadius: 999, padding: '11px 0', fontSize: 14.5, fontWeight: 700, border: 'none', cursor: 'pointer', background: 'var(--sel-bg)', color: 'var(--sel-fg)', opacity: busy ? 0.6 : 1, fontFamily: 'inherit' }}>
        {busy ? t.wlJoining : t.wlJoin}
      </button>
    </div>
  )
}
