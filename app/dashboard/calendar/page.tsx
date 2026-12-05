'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Ban, Check, CheckCircle2, MoreHorizontal, Pencil, CalendarDays, ChevronDown, ChevronLeft, ChevronRight, Clock, Columns3, Columns4, Plane, Plus, Square, Trash2, CalendarPlus, RotateCw, Hourglass,
  type LucideIcon,
} from 'lucide-react'
import { FIRST_VISIT_DISCOUNT } from '@/lib/features'
import { useCurrency } from '@/lib/currency'
import { useLang } from '@/lib/i18n'
import { supabase } from '@/lib/supabase'
import { useIsMobile } from '@/lib/use-mobile'
import { DEFAULT_HOURS, type Day as HDay, type Hours } from '@/lib/hours'
import { blockName, blockReason, isBlock } from '@/lib/blocks'
import { addOwnAppointment, saveErrorKind } from '@/lib/owner-appointments'
import { kindForStatus, notifyStatus } from '@/lib/notify-status'
import { SITE_LOCALE, toSiteLng } from '@/lib/site-lang'
import { useStored } from '@/lib/use-stored'
import { SALON_STYLE_KEY } from '@/lib/glass'

interface Appointment {
  id: string
  customer_name: string
  customer_phone: string | null
  customer_email?: string | null
  start_time: string
  end_time: string
  status: string
  services: { name: string; price: number } | null
  discount_percent?: number // first-visit discount applied by the database
}
interface Service { id: string; name: string; duration_min: number; price: number }

type View = 'day' | 'three' | 'week' | 'month'
type Sheet = null | 'appt' | 'block' | 'off'

const COPY = {
  en: {
    today: 'Today', views: { day: 'Day view', three: '3-day view', week: 'Week view', month: 'Month view' }, short: { day: 'Day', three: '3 days', week: 'Week', month: 'Month' },
    actions: 'Actions', addAppt: 'Add appointment', addBlock: 'Add blocked time', editHours: 'Edit working hours', addOff: 'Add time off',
    inWeeks: (n: number) => `In ${n} week${n > 1 ? 's' : ''}`, inMonths: (n: number) => `In ${n} months`, more: 'More', less: 'Less',
    dragHint: 'Drag to move · drag the bottom edge to change the length', add: 'Add', refresh: 'Refresh', addWait: 'Waitlist entry', addApptShort: 'Appointment', addBlockShort: 'Blocked time', addOffShort: 'Time off', cancel: 'Cancel', save: 'Save', saving: 'Saving…', delete: 'Delete',
    client: 'Client name', phone: 'Phone (optional)', service: 'Service', noService: 'No service', date: 'Date', time: 'Time', from: 'From', to: 'To', startDate: 'First day', endDate: 'Last day',
    reason: 'Reason (optional)', blockDefault: 'Closed', offDefault: 'Time off', reasonPh: 'e.g. Lunch break',
    blockHelp: 'Clients can’t book during this time.', offHelp: 'Your booking page is closed on these days.',
    noAppts: 'No appointments', more3: (n: number) => `+${n} more`, minutes: 'min',
    errName: 'Please enter the client’s name.', errTime: 'End time must be after the start time.', errPast: 'You can’t add something in the past.',
    errOverlap: 'There is already an appointment at this time.', errGeneric: 'Could not save. Please try again.', errDays: 'Pick a last day on or after the first day (max 60 days).',
    st: { pending: 'Pending', confirmed: 'Confirmed', completed: 'Completed', cancelled: 'Cancelled' } as Record<string, string>,
    closed: 'Closed', delBlock: 'Remove this blocked time?', aConfirm: 'Confirm', aComplete: 'Mark completed', aCancel: 'Cancel appointment', aCancelSure: 'Cancel this appointment? The client gets an email.', aCall: 'Call', aMail: 'Email', aClose: 'Close', aPrice: 'Price', aKeep: 'Keep it',
  },
  tr: {
    today: 'Bugün', views: { day: 'Günlük görünüm', three: '3 günlük görünüm', week: 'Haftalık görünüm', month: 'Aylık görünüm' }, short: { day: 'Gün', three: '3 gün', week: 'Hafta', month: 'Ay' },
    actions: 'İşlemler', addAppt: 'Randevu ekle', addBlock: 'Rezervasyona kapalı zaman ekle', editHours: 'Çalışma saatlerini düzenle', addOff: 'İzin ekle',
    inWeeks: (n: number) => `${n} hafta içinde`, inMonths: (n: number) => `${n} ay içinde`, more: 'Daha fazla', less: 'Daha az',
    dragHint: 'Taşımak için sürükle · süreyi değiştirmek için alt kenarı çek', add: 'Ekle', refresh: 'Yenile', addWait: 'Bekleme listesi', addApptShort: 'Randevu', addBlockShort: 'Rezervasyona kapalı zaman', addOffShort: 'İzin', cancel: 'Vazgeç', save: 'Kaydet', saving: 'Kaydediliyor…', delete: 'Sil',
    client: 'Müşteri adı', phone: 'Telefon (isteğe bağlı)', service: 'Hizmet', noService: 'Hizmet yok', date: 'Tarih', time: 'Saat', from: 'Başlangıç', to: 'Bitiş', startDate: 'İlk gün', endDate: 'Son gün',
    reason: 'Sebep (isteğe bağlı)', blockDefault: 'Kapalı', offDefault: 'İzin', reasonPh: 'örn. Öğle arası',
    blockHelp: 'Müşteriler bu saatlerde randevu alamaz.', offHelp: 'Bu günlerde randevu sayfan kapalı olur.',
    noAppts: 'Randevu yok', more3: (n: number) => `+${n} tane daha`, minutes: 'dk',
    errName: 'Lütfen müşterinin adını yaz.', errTime: 'Bitiş saati başlangıçtan sonra olmalı.', errPast: 'Geçmiş bir zamana ekleme yapılamaz.',
    errOverlap: 'Bu saatte zaten bir randevu var.', errGeneric: 'Kaydedilemedi. Lütfen tekrar dene.', errDays: 'Son gün, ilk günle aynı ya da sonra olmalı (en fazla 60 gün).',
    st: { pending: 'Beklemede', confirmed: 'Onaylandı', completed: 'Tamamlandı', cancelled: 'İptal' } as Record<string, string>,
    closed: 'Kapalı', delBlock: 'Bu kapalı zaman silinsin mi?', aConfirm: 'Onayla', aComplete: 'Tamamlandı', aCancel: 'Randevuyu iptal et', aCancelSure: 'Bu randevu iptal edilsin mi? Müşteriye e-posta gider.', aCall: 'Ara', aMail: 'E-posta', aClose: 'Kapat', aPrice: 'Fiyat', aKeep: 'Vazgeç',
  },
  nl: {
    today: 'Vandaag', views: { day: 'Dagweergave', three: '3-dagenweergave', week: 'Weekweergave', month: 'Maandweergave' }, short: { day: 'Dag', three: '3 dagen', week: 'Week', month: 'Maand' },
    actions: 'Acties', addAppt: 'Afspraak toevoegen', addBlock: 'Geblokkeerde tijd toevoegen', editHours: 'Openingstijden bewerken', addOff: 'Vrije tijd toevoegen',
    inWeeks: (n: number) => `Over ${n} ${n > 1 ? 'weken' : 'week'}`, inMonths: (n: number) => `Over ${n} maanden`, more: 'Meer', less: 'Minder',
    dragHint: 'Sleep om te verplaatsen · sleep de onderrand om de duur te wijzigen', add: 'Toevoegen', refresh: 'Vernieuwen', addWait: 'Wachtlijst', addApptShort: 'Afspraak', addBlockShort: 'Geblokkeerde tijd', addOffShort: 'Vrij', cancel: 'Annuleren', save: 'Opslaan', saving: 'Opslaan…', delete: 'Verwijderen',
    client: 'Naam klant', phone: 'Telefoon (optioneel)', service: 'Behandeling', noService: 'Geen behandeling', date: 'Datum', time: 'Tijd', from: 'Van', to: 'Tot', startDate: 'Eerste dag', endDate: 'Laatste dag',
    reason: 'Reden (optioneel)', blockDefault: 'Gesloten', offDefault: 'Vrij', reasonPh: 'bijv. Lunchpauze',
    blockHelp: 'Klanten kunnen in deze tijd niet boeken.', offHelp: 'Je boekingspagina is op deze dagen dicht.',
    noAppts: 'Geen afspraken', more3: (n: number) => `+${n} meer`, minutes: 'min',
    errName: 'Vul de naam van de klant in.', errTime: 'De eindtijd moet na de begintijd liggen.', errPast: 'Je kunt niets in het verleden toevoegen.',
    errOverlap: 'Er staat al een afspraak op deze tijd.', errGeneric: 'Opslaan is niet gelukt. Probeer het opnieuw.', errDays: 'Kies een laatste dag op of na de eerste dag (max. 60 dagen).',
    st: { pending: 'In afwachting', confirmed: 'Bevestigd', completed: 'Afgerond', cancelled: 'Geannuleerd' } as Record<string, string>,
    closed: 'Gesloten', delBlock: 'Deze geblokkeerde tijd verwijderen?', aConfirm: 'Bevestigen', aComplete: 'Afronden', aCancel: 'Afspraak annuleren', aCancelSure: 'Deze afspraak annuleren? De klant krijgt een e-mail.', aCall: 'Bellen', aMail: 'E-mail', aClose: 'Sluiten', aPrice: 'Prijs', aKeep: 'Toch niet',
  },
  de: {
    today: 'Heute', views: { day: 'Tagesansicht', three: '3-Tage-Ansicht', week: 'Wochenansicht', month: 'Monatsansicht' }, short: { day: 'Tag', three: '3 Tage', week: 'Woche', month: 'Monat' },
    actions: 'Aktionen', addAppt: 'Termin hinzufügen', addBlock: 'Gesperrte Zeit hinzufügen', editHours: 'Arbeitszeiten bearbeiten', addOff: 'Freie Zeit hinzufügen',
    inWeeks: (n: number) => `In ${n} ${n > 1 ? 'Wochen' : 'Woche'}`, inMonths: (n: number) => `In ${n} Monaten`, more: 'Mehr', less: 'Weniger',
    dragHint: 'Zum Verschieben ziehen · untere Kante ziehen, um die Dauer zu ändern', add: 'Hinzufügen', refresh: 'Aktualisieren', addWait: 'Warteliste', addApptShort: 'Termin', addBlockShort: 'Gesperrte Zeit', addOffShort: 'Frei', cancel: 'Abbrechen', save: 'Speichern', saving: 'Wird gespeichert…', delete: 'Löschen',
    client: 'Name des Kunden', phone: 'Telefon (optional)', service: 'Leistung', noService: 'Keine Leistung', date: 'Datum', time: 'Uhrzeit', from: 'Von', to: 'Bis', startDate: 'Erster Tag', endDate: 'Letzter Tag',
    reason: 'Grund (optional)', blockDefault: 'Geschlossen', offDefault: 'Frei', reasonPh: 'z. B. Mittagspause',
    blockHelp: 'Kunden können in dieser Zeit nicht buchen.', offHelp: 'Deine Buchungsseite ist an diesen Tagen geschlossen.',
    noAppts: 'Keine Termine', more3: (n: number) => `+${n} weitere`, minutes: 'Min.',
    errName: 'Bitte gib den Namen des Kunden ein.', errTime: 'Die Endzeit muss nach der Startzeit liegen.', errPast: 'Du kannst nichts in der Vergangenheit eintragen.',
    errOverlap: 'Zu dieser Zeit gibt es schon einen Termin.', errGeneric: 'Speichern fehlgeschlagen. Bitte versuch es noch einmal.', errDays: 'Wähle einen letzten Tag am oder nach dem ersten Tag (max. 60 Tage).',
    st: { pending: 'Ausstehend', confirmed: 'Bestätigt', completed: 'Abgeschlossen', cancelled: 'Storniert' } as Record<string, string>,
    closed: 'Geschlossen', delBlock: 'Diese gesperrte Zeit entfernen?', aConfirm: 'Bestätigen', aComplete: 'Als erledigt markieren', aCancel: 'Termin stornieren', aCancelSure: 'Diesen Termin stornieren? Der Kunde bekommt eine E-Mail.', aCall: 'Anrufen', aMail: 'E-Mail', aClose: 'Schließen', aPrice: 'Preis', aKeep: 'Behalten',
  },
  ar: {
    today: 'اليوم', views: { day: 'عرض اليوم', three: 'عرض 3 أيام', week: 'عرض الأسبوع', month: 'عرض الشهر' }, short: { day: 'يوم', three: '3 أيام', week: 'أسبوع', month: 'شهر' },
    actions: 'إجراءات', addAppt: 'إضافة موعد', addBlock: 'إضافة وقت مغلق', editHours: 'تعديل ساعات العمل', addOff: 'إضافة إجازة',
    inWeeks: (n: number) => `بعد ${n} أسبوع`, inMonths: (n: number) => `بعد ${n} أشهر`, more: 'المزيد', less: 'أقل',
    dragHint: 'اسحب للنقل · اسحب الحافة السفلية لتغيير المدة', add: 'إضافة', refresh: 'تحديث', addWait: 'قائمة الانتظار', addApptShort: 'موعد', addBlockShort: 'وقت مغلق', addOffShort: 'إجازة', cancel: 'إلغاء', save: 'حفظ', saving: 'جارٍ الحفظ…', delete: 'حذف',
    client: 'اسم العميل', phone: 'الهاتف (اختياري)', service: 'الخدمة', noService: 'بدون خدمة', date: 'التاريخ', time: 'الوقت', from: 'من', to: 'إلى', startDate: 'اليوم الأول', endDate: 'اليوم الأخير',
    reason: 'السبب (اختياري)', blockDefault: 'مغلق', offDefault: 'إجازة', reasonPh: 'مثلًا: استراحة الغداء',
    blockHelp: 'لا يمكن للعملاء الحجز في هذا الوقت.', offHelp: 'صفحة الحجز مغلقة في هذه الأيام.',
    noAppts: 'لا مواعيد', more3: (n: number) => `+${n} أخرى`, minutes: 'د',
    errName: 'يرجى إدخال اسم العميل.', errTime: 'يجب أن يكون وقت النهاية بعد وقت البداية.', errPast: 'لا يمكنك إضافة شيء في الماضي.',
    errOverlap: 'يوجد موعد بالفعل في هذا الوقت.', errGeneric: 'تعذر الحفظ. يرجى المحاولة مرة أخرى.', errDays: 'اختر يومًا أخيرًا في اليوم الأول أو بعده (60 يومًا كحد أقصى).',
    st: { pending: 'قيد الانتظار', confirmed: 'مؤكد', completed: 'مكتمل', cancelled: 'ملغى' } as Record<string, string>,
    closed: 'مغلق', delBlock: 'إزالة هذا الوقت المغلق؟', aConfirm: 'تأكيد', aComplete: 'تحديد كمكتمل', aCancel: 'إلغاء الموعد', aCancelSure: 'إلغاء هذا الموعد؟ سيصل العميل بريد إلكتروني.', aCall: 'اتصال', aMail: 'البريد', aClose: 'إغلاق', aPrice: 'السعر', aKeep: 'تراجع',
  },
}

// soft event colors keyed by status
const EV: Record<string, { bg: string; text: string; bar: string }> = {
  confirmed: { bg: '#e9f6ec', text: '#1c6b3f', bar: '#34a853' },
  pending:   { bg: '#fff4e0', text: '#9a6516', bar: '#f5a623' },
  cancelled: { bg: '#fde8e6', text: '#a8302a', bar: '#e5484d' },
  completed: { bg: '#eeeeec', text: '#5b5a57', bar: '#9b9a97' },
}
const evColor = (s: string) => EV[s] ?? EV.completed
const BLOCK_BG = 'repeating-linear-gradient(135deg, #f1f1ef 0 6px, #e8e8e5 6px 12px)'

// ── Studio style (Settings → Salon style → Studio): pastel cards coloured per service, black
// "today" header, black time line with a time pill, round pencil buttons under each day ──
const PASTELS = [
  { bg: '#ece8fd', line: '#ddd5fb', text: '#4b3f8f', btn: '#ddd6fc' }, // lilac
  { bg: '#dfeefc', line: '#cde3fa', text: '#2a5a8c', btn: '#d3e6fb' }, // sky
  { bg: '#fdf0d0', line: '#f9e3ad', text: '#8a6316', btn: '#fbe7b9' }, // butter
  { bg: '#dcf5e1', line: '#c6eccf', text: '#2b6b3c', btn: '#cdeed5' }, // mint
  { bg: '#fde3ea', line: '#fbd0dc', text: '#8f3550', btn: '#fbd6e0' }, // rose
]
const pastelFor = (key: string) => {
  let h = 0
  for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return PASTELS[h % PASTELS.length]
}
const STUDIO_FILTERS = ['all', 'confirmed', 'pending', 'completed', 'cancelled'] as const
type StudioFilter = typeof STUDIO_FILTERS[number]
const STUDIO_COPY: Record<string, { all: string; cal: string; thisWeek: string }> = {
  en: { all: 'All', cal: 'Calendar', thisWeek: 'This week' },
  tr: { all: 'Tümü', cal: 'Takvim', thisWeek: 'Bu hafta' },
  nl: { all: 'Alle', cal: 'Agenda', thisWeek: 'Deze week' },
  de: { all: 'Alle', cal: 'Kalender', thisWeek: 'Diese Woche' },
  ar: { all: 'الكل', cal: 'التقويم', thisWeek: 'هذا الأسبوع' },
}

const hhmm = (iso: string | Date) => {
  const d = new Date(iso)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

// time grid
const RANGE_START = 7
const RANGE_END = 22
const HOUR_H = 56
const HOURS = Array.from({ length: RANGE_END - RANGE_START }, (_, i) => RANGE_START + i)

const toKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const atDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
const plusDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
const mondayOf = (d: Date) => plusDays(d, -((d.getDay() + 6) % 7))
const DAY_KEYS: HDay[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']
const at = (dateKey: string, time: string) => new Date(`${dateKey}T${time}:00`)

/* close a popover when clicking outside it */
function useOutside(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) close() }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }
    document.addEventListener('mousedown', onDown); document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey) }
  }, [open, close])
  return ref
}

const pop = {
  initial: { opacity: 0, y: -6, scale: 0.97 }, animate: { opacity: 1, y: 0, scale: 1 }, exit: { opacity: 0, y: -4, scale: 0.98 },
  transition: { type: 'spring' as const, stiffness: 520, damping: 34 },
}
const popCls = 'absolute z-40 mt-2 rounded-[18px] border border-black/[0.06] bg-white/95 p-2 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.28)] backdrop-blur-xl'
const field = 'w-full rounded-xl border border-[#e9e9e7] bg-[#f7f7f5] px-3 py-2.5 text-[15px] text-[#37352f] outline-none focus:border-[#37352f]'

/* ── two-month date picker ── */
function MonthGrid({ month, selected, onPick, locale, weekdays }: { month: Date; selected: Date; onPick: (d: Date) => void; locale: string; weekdays: string[] }) {
  const first = new Date(month.getFullYear(), month.getMonth(), 1)
  const offset = (first.getDay() + 6) % 7
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const todayKey = toKey(new Date())
  return (
    <div className="w-[252px]">
      <p className="mb-3 text-center text-[15px] font-semibold capitalize text-[#37352f]">{first.toLocaleDateString(locale, { month: 'long', year: 'numeric' })}</p>
      <div className="grid grid-cols-7 text-center text-[12px] font-medium text-[#9b9a97]">
        {weekdays.map(w => <span key={w} className="py-1.5">{w}</span>)}
      </div>
      <div className="grid grid-cols-7 gap-y-1 text-center">
        {Array.from({ length: offset }, (_, i) => <span key={`e${i}`} />)}
        {Array.from({ length: days }, (_, i) => {
          const d = new Date(month.getFullYear(), month.getMonth(), i + 1)
          const k = toKey(d)
          const sel = k === toKey(selected)
          const today = k === todayKey
          return (
            <button key={k} onClick={() => onPick(d)}
              className="mx-auto flex h-9 w-9 items-center justify-center rounded-full text-[14px] font-medium transition hover:bg-[#f1f1ef]"
              style={sel ? { background: 'var(--accent)', color: '#fff' } : today ? { boxShadow: 'inset 0 0 0 1.5px var(--accent)', color: '#37352f' } : { color: '#37352f' }}>
              {i + 1}
            </button>
          )
        })}
      </div>
    </div>
  )
}

/* ── iOS-style sheet ── */
function SheetShell({ title, icon: Icon, onClose, children, footer }: { title: string; icon: LucideIcon; onClose: () => void; children: React.ReactNode; footer: React.ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="fixed inset-0 z-50 flex items-end justify-center bg-black/30 p-0 sm:items-center sm:p-4">
      <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 30, opacity: 0 }} transition={{ type: 'spring', stiffness: 420, damping: 34 }}
        onClick={e => e.stopPropagation()} className="w-full max-w-md rounded-t-[24px] bg-white p-6 shadow-2xl sm:rounded-[24px]">
        <div className="mb-5 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-[12px] text-white" style={{ background: 'var(--accent)' }}><Icon size={19} /></span>
          <h3 className="text-[19px] font-bold text-[#37352f]">{title}</h3>
        </div>
        <div className="space-y-4">{children}</div>
        <div className="mt-7 flex gap-3">{footer}</div>
      </motion.div>
    </motion.div>
  )
}

const Label = ({ children }: { children: React.ReactNode }) => <span className="mb-1.5 block text-[13.5px] font-semibold text-[#37352f]">{children}</span>

export default function CalendarPage() {
  const router = useRouter()
  const { format } = useCurrency()
  const { lang } = useLang()
  const lng = toSiteLng(lang)
  const t = COPY[lng]
  const locale = SITE_LOCALE[lng]
  const weekdays = Array.from({ length: 7 }, (_, i) => plusDays(mondayOf(new Date(2026, 0, 5)), i).toLocaleDateString(locale, { weekday: 'short' }))

  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [services, setServices] = useState<Service[]>([])
  const [hours, setHours] = useState<Hours>(DEFAULT_HOURS)
  const [barberId, setBarberId] = useState<string | null>(null)
  const [barberName, setBarberName] = useState('')
  const now = new Date()
  // Studio style: its own calendar look + status filter chips
  const studio = useStored(SALON_STYLE_KEY) === 'studio'
  const sc = STUDIO_COPY[lng] ?? STUDIO_COPY.en
  const [studioFilter, setStudioFilter] = useState<StudioFilter>('all')
  const shown = (a: Appointment) => !studio || studioFilter === 'all' || isBlock(a) || a.status === studioFilter

  const reload = async (bid: string) => {
    const { data } = await supabase.from('appointments').select('*, services(name, price)').eq('barber_id', bid)
    setAppointments((data as Appointment[]) || [])
  }

  // Load this barber's real appointments, services and hours
  useEffect(() => {
    let active = true
    ;(async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const { data: barber } = await supabase.from('barbers').select('id, working_hours, name').eq('user_id', user.id).single()
      if (!barber || !active) return
      setBarberId(barber.id)
      setBarberName(barber.name ?? '')
      if (barber.working_hours) setHours(barber.working_hours as Hours)
      const [{ data }, { data: svc }] = await Promise.all([
        supabase.from('appointments').select('*, services(name, price)').eq('barber_id', barber.id),
        supabase.from('services').select('id, name, duration_min, price').eq('barber_id', barber.id).order('name'),
      ])
      if (!active) return
      if (data) setAppointments(data as Appointment[])
      if (svc) setServices(svc as Service[])
    })()
    return () => { active = false }
  }, [])

  // Live: a booking from the public link appears on the calendar instantly
  useEffect(() => {
    if (!barberId) return
    const channel = supabase
      .channel(`cal-appts-${barberId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'appointments', filter: `barber_id=eq.${barberId}` }, () => { reload(barberId) })
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [barberId])

  // phones start on the day view; a choice the barber makes sticks
  const isMobile = useIsMobile()
  const [viewPick, setView] = useState<View | null>(null)
  const view: View = viewPick ?? (isMobile ? 'day' : 'week')
  const [anchor, setAnchor] = useState(atDay(now))
  const [selectedDay, setSelectedDay] = useState<Date | null>(atDay(now))
  const [menuOpen, setMenuOpen] = useState(false)
  const [addOpen, setAddOpen] = useState(false)
  const [spinning, setSpinning] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [pickerMonth, setPickerMonth] = useState(new Date(now.getFullYear(), now.getMonth(), 1))
  const [moreJumps, setMoreJumps] = useState(false)
  const menuRef = useOutside(menuOpen, () => setMenuOpen(false))
  const pickerRef = useOutside(pickerOpen, () => setPickerOpen(false))
  const addRef = useOutside(addOpen, () => setAddOpen(false))
  const refresh = async () => {
    if (!barberId) return
    setSpinning(true)
    await reload(barberId)
    setTimeout(() => setSpinning(false), 400)
  }

  // sheets (add appointment / blocked time / time off)
  const [sheet, setSheet] = useState<Sheet>(null)
  const [fName, setFName] = useState('')
  const [fPhone, setFPhone] = useState('')
  const [fService, setFService] = useState('')
  const [fDate, setFDate] = useState(toKey(now))
  const [fDate2, setFDate2] = useState(toKey(now))
  const [fStart, setFStart] = useState('10:00')
  const [fEnd, setFEnd] = useState('11:00')
  const [fReason, setFReason] = useState('')
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState('')

  const openSheet = (s: Exclude<Sheet, null>, day?: Date) => {
    const d = toKey(day ?? selectedDay ?? anchor)
    setFName(''); setFPhone(''); setFReason(''); setErr('')
    setFService(services[0]?.id ?? '')
    setFDate(d); setFDate2(d)
    const next = new Date(); next.setMinutes(0, 0, 0); next.setHours(Math.min(Math.max(next.getHours() + 1, 9), 20))
    setFStart(hhmm(next)); setFEnd(hhmm(new Date(next.getTime() + 60 * 60000)))
    setMenuOpen(false); setAddOpen(false); setSheet(s)
  }

  const y = anchor.getFullYear()
  const m = anchor.getMonth()

  // appointments indexed by day
  const apptsByDay: Record<string, Appointment[]> = {}
  appointments.forEach(a => { (apptsByDay[toKey(new Date(a.start_time))] ??= []).push(a) })
  Object.values(apptsByDay).forEach(list => list.sort((a, b) => a.start_time.localeCompare(b.start_time)))

  const todayKey = toKey(now)
  const selectedKey = selectedDay ? toKey(selectedDay) : null
  const selectedAppts = selectedKey ? (apptsByDay[selectedKey] ?? []) : []

  // navigation (unit depends on the active view)
  const step = view === 'day' ? 1 : view === 'three' ? 3 : 7
  const navigate = (dir: number) => {
    if (view === 'month') setAnchor(new Date(y, m + dir, 1))
    else setAnchor(plusDays(anchor, step * dir))
  }
  const jumpTo = (d: Date) => {
    const day = atDay(d)
    setAnchor(day); setSelectedDay(day); setPickerOpen(false)
    setPickerMonth(new Date(day.getFullYear(), day.getMonth(), 1))
  }

  // columns for the time grid
  const columns = view === 'day' ? [anchor]
    : view === 'three' ? [0, 1, 2].map(i => plusDays(anchor, i))
    : Array.from({ length: 7 }, (_, i) => plusDays(mondayOf(anchor), i))

  // month grid (6 rows, Monday first)
  const gridStart = mondayOf(new Date(y, m, 1))
  const monthCells = Array.from({ length: 42 }, (_, i) => { const date = plusDays(gridStart, i); return { date, inMonth: date.getMonth() === m } })

  const fmtShort = (d: Date) => d.toLocaleDateString(locale, { day: 'numeric', month: 'short' })
  const title = view === 'month'
    ? new Date(y, m, 1).toLocaleDateString(locale, { month: 'long', year: 'numeric' })
    : view === 'day'
      ? anchor.toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short' })
      : `${fmtShort(columns[0])} – ${fmtShort(columns[columns.length - 1])}`

  const selectDay = (date: Date, inMonth: boolean) => {
    // no room for the side panel on a phone: open that day instead
    if (isMobile) { setAnchor(atDay(date)); setSelectedDay(atDay(date)); setView('day'); return }
    if (!inMonth) setAnchor(new Date(date.getFullYear(), date.getMonth(), 1))
    setSelectedDay(toKey(date) === selectedKey ? null : date)
  }

  // positioned block for the time grid
  const blockStyle = (a: Appointment) => {
    const s = new Date(a.start_time), e = new Date(a.end_time)
    const startH = s.getHours() + s.getMinutes() / 60
    const endH = e.getHours() + e.getMinutes() / 60
    const top = Math.max((startH - RANGE_START) * HOUR_H, 0)
    const height = Math.max((Math.min(endH, RANGE_END) - Math.max(startH, RANGE_START)) * HOUR_H - 3, 22)
    return { top, height }
  }

  /* ── saving ── */
  const insertRow = (start: Date, end: Date, name: string, phone: string | null, serviceId: string | null) =>
    addOwnAppointment({ barberId: barberId!, start, end, name, phone, serviceId })
  const explain = (e: { code?: string; message?: string }) => ({ overlap: t.errOverlap, past: t.errPast, generic: t.errGeneric })[saveErrorKind(e)]

  async function save() {
    if (!barberId) return
    setErr('')
    if (sheet === 'appt') {
      if (!fName.trim()) return setErr(t.errName)
      const svc = services.find(s => s.id === fService)
      const start = at(fDate, fStart)
      const end = new Date(start.getTime() + (svc?.duration_min ?? 30) * 60000)
      if (start.getTime() < Date.now() - 5 * 60000) return setErr(t.errPast)
      setSaving(true)
      const e = await insertRow(start, end, fName.trim().slice(0, 100), fPhone.trim() || null, svc?.id ?? null)
      setSaving(false)
      if (e) return setErr(explain(e))
    }
    if (sheet === 'block') {
      const start = at(fDate, fStart), end = at(fDate, fEnd)
      if (end <= start) return setErr(t.errTime)
      if (start.getTime() < Date.now() - 5 * 60000) return setErr(t.errPast)
      setSaving(true)
      // the database allows at most 12 hours per row
      let e = null
      for (let s = start; s < end && !e; s = new Date(s.getTime() + 12 * 3600000)) {
        e = await insertRow(s, new Date(Math.min(end.getTime(), s.getTime() + 12 * 3600000)), blockName(fReason || t.blockDefault), null, null)
      }
      setSaving(false)
      if (e) return setErr(explain(e))
    }
    if (sheet === 'off') {
      const first = at(fDate, '00:00'), last = at(fDate2, '00:00')
      const days = Math.round((last.getTime() - first.getTime()) / 86400000)
      if (days < 0 || days > 60) return setErr(t.errDays)
      setSaving(true)
      let e = null
      for (let i = 0; i <= days && !e; i++) {
        const d = plusDays(first, i)
        const h = hours[DAY_KEYS[d.getDay()]]
        if (!h?.open) continue
        let s = at(toKey(d), h.start)
        const end = at(toKey(d), h.end)
        if (s.getTime() < Date.now()) s = new Date(Math.ceil(Date.now() / 300000) * 300000) // today: from now on
        while (s < end && !e) {
          const stop = new Date(Math.min(end.getTime(), s.getTime() + 12 * 3600000))
          e = await insertRow(s, stop, blockName(fReason || t.offDefault), null, null)
          s = stop
        }
      }
      setSaving(false)
      if (e) return setErr(explain(e))
    }
    setSheet(null)
    reload(barberId)
  }

  async function removeBlock(a: Appointment) {
    if (!barberId || !window.confirm(t.delBlock)) return
    await supabase.from('appointments').delete().eq('id', a.id)
    reload(barberId)
  }

  /* ── drag to move / drag the bottom edge to resize (mouse and pen; 15-minute steps) ── */
  type Drag = { id: string; mode: 'move' | 'resize'; x0: number; y0: number; s0: number; e0: number; day0: string }
  const [drag, setDrag] = useState<Drag | null>(null)
  const [ghost, setGhost] = useState<{ day: string; start: number; end: number } | null>(null)
  const ghostRef = useRef<{ day: string; start: number; end: number } | null>(null)
  // tapping an appointment opens its details (a finished drag must not count as a tap)
  const [openAppt, setOpenAppt] = useState<Appointment | null>(null)
  const [confirmCancel, setConfirmCancel] = useState(false)
  const dragMoved = useRef(false)
  // short message at the top instead of a browser alert
  const [notice, setNotice] = useState('')
  useEffect(() => {
    if (!notice) return
    const id = setTimeout(() => setNotice(''), 3500)
    return () => clearTimeout(id)
  }, [notice])

  async function changeStatus(a: Appointment, status: string) {
    setAppointments(list => list.map(x => (x.id === a.id ? { ...x, status } : x)))
    setOpenAppt(o => (o && o.id === a.id ? { ...o, status } : o))
    setConfirmCancel(false)
    const { error } = await supabase.from('appointments').update({ status }).eq('id', a.id)
    if (error) { setNotice(t.errGeneric); if (barberId) reload(barberId); return }
    const kind = kindForStatus(status)
    if (kind) notifyStatus(a.id, kind)
  }

  const startDrag = (e: React.PointerEvent, a: Appointment, mode: Drag['mode']) => {
    if (e.button !== 0 || e.pointerType === 'touch') return
    if ((e.target as HTMLElement).closest('button')) return
    if (a.status === 'cancelled' || a.status === 'completed') return
    e.preventDefault(); e.stopPropagation()
    const s0 = new Date(a.start_time).getTime(), e0 = new Date(a.end_time).getTime()
    ghostRef.current = null; setGhost(null)
    setDrag({ id: a.id, mode, x0: e.clientX, y0: e.clientY, s0, e0, day0: toKey(new Date(s0)) })
  }

  useEffect(() => {
    if (!drag) return
    const STEP = 15 * 60000
    const onMove = (e: PointerEvent) => {
      if (!ghostRef.current && Math.abs(e.clientY - drag.y0) < 4 && Math.abs(e.clientX - drag.x0) < 4) return
      const dMin = Math.round(((e.clientY - drag.y0) / HOUR_H) * 60 / 15) * 15
      const col = document.elementsFromPoint(e.clientX, e.clientY).find(el => (el as HTMLElement).dataset?.day) as HTMLElement | undefined
      const day = drag.mode === 'move' ? (col?.dataset.day ?? ghostRef.current?.day ?? drag.day0) : drag.day0
      const dayStart = at(day, '00:00').getTime()
      const dayShift = dayStart - at(drag.day0, '00:00').getTime()
      let start = drag.s0, end = drag.e0
      if (drag.mode === 'move') { start = drag.s0 + dayShift + dMin * 60000; end = start + (drag.e0 - drag.s0) }
      else end = Math.max(drag.s0 + STEP, drag.e0 + dMin * 60000)
      // keep it inside the visible hours of that day
      const min = dayStart + RANGE_START * 3600000, max = dayStart + RANGE_END * 3600000
      if (drag.mode === 'move') {
        if (start < min) { end += min - start; start = min }
        if (end > max) { start -= end - max; end = max }
      } else end = Math.min(end, max)
      const g = { day, start, end }
      ghostRef.current = g; setGhost(g)
    }
    const onUp = async () => {
      const g = ghostRef.current, d = drag
      dragMoved.current = !!g
      setTimeout(() => { dragMoved.current = false }, 0)
      setDrag(null); setGhost(null); ghostRef.current = null
      if (!g || !barberId || (g.start === d.s0 && g.end === d.e0)) return
      if (g.start < Date.now() - 5 * 60000) { setNotice(t.errPast); return }
      const start = new Date(g.start).toISOString(), end = new Date(g.end).toISOString()
      setAppointments(list => list.map(x => (x.id === d.id ? { ...x, start_time: start, end_time: end } : x)))
      const { error } = await supabase.from('appointments').update({ start_time: start, end_time: end }).eq('id', d.id)
      if (error) { setNotice(explain(error)); reload(barberId); return }
      // tell the client their booking moved (only real bookings, only when the time changed)
      const moved = appointments.find(x => x.id === d.id)
      if (moved && !isBlock(moved) && g.start !== d.s0) notifyStatus(d.id, 'rescheduled', new Date(d.s0).toISOString())
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp, { once: true })
    return () => { window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drag])

  /* ── time grid column ── */
  const renderTimeColumn = (date: Date) => {
    const dayAppts = (apptsByDay[toKey(date)] ?? []).filter(a => (a.status !== 'cancelled' || !isBlock(a)) && shown(a))
    const h = hours[DAY_KEYS[date.getDay()]]
    return (
      <div key={toKey(date)} data-day={toKey(date)} className={`relative min-w-0 flex-1 border-l ${studio ? 'border-[#efefef]' : 'border-[#ededec]'}`}
        style={!h?.open ? { background: 'repeating-linear-gradient(135deg, transparent 0 8px, rgba(0,0,0,0.025) 8px 16px)' } : undefined}>
        {HOURS.map(hr => <div key={hr} className={`border-b ${studio ? 'border-[#f2f2f2]' : 'border-[#f1f1ef]'}`} style={{ height: HOUR_H }} />)}
        {studio && toKey(date) === todayKey && now.getHours() >= RANGE_START && now.getHours() < RANGE_END && (
          // studio: a thin black line across today with the time in a black pill on its left edge
          <div className="pointer-events-none absolute right-0 left-0 z-30 flex items-center" style={{ top: (now.getHours() + now.getMinutes() / 60 - RANGE_START) * HOUR_H }}>
            <span className="absolute -left-[22px] -translate-y-px rounded-full bg-[#111] px-[7px] py-[2px] text-[10px] font-semibold leading-none text-white tabular-nums">{now.getHours()}:{String(now.getMinutes()).padStart(2, '0')}</span>
            <span className="h-[1.5px] flex-1 bg-[#111]" />
          </div>
        )}
        {!studio && toKey(date) === todayKey && now.getHours() >= RANGE_START && now.getHours() < RANGE_END && (
          <div className="pointer-events-none absolute right-0 left-0 z-10 flex items-center" style={{ top: (now.getHours() + now.getMinutes() / 60 - RANGE_START) * HOUR_H }}>
            <span className="-ml-1 h-2 w-2 rounded-full bg-[#e5484d]" /><span className="h-px flex-1 bg-[#e5484d]" />
          </div>
        )}
        {ghost && drag && ghost.day === toKey(date) && (() => {
          const a = appointments.find(x => x.id === drag.id)
          if (!a) return null
          const g = { ...a, start_time: new Date(ghost.start).toISOString(), end_time: new Date(ghost.end).toISOString() }
          const { top, height } = blockStyle(g)
          return (
            <div className="pointer-events-none absolute right-1 left-1 z-20 overflow-hidden rounded-lg border-2 border-dashed border-[#37352f]/50 bg-white/85 px-2 py-1 text-[11px] text-[#37352f] shadow-lg" style={{ top, height }}>
              {height < 40 ? (
                <p className="truncate"><span className="font-semibold">{isBlock(a) ? (blockReason(a) || t.closed) : a.customer_name}</span> {hhmm(g.start_time)}</p>
              ) : (
                <>
                  <p className="truncate font-semibold">{isBlock(a) ? (blockReason(a) || t.closed) : a.customer_name}</p>
                  <p className="truncate">{hhmm(g.start_time)} – {hhmm(g.end_time)}</p>
                </>
              )}
            </div>
          )
        })()}
        {dayAppts.map(a => {
          const { top, height } = blockStyle(a)
          if (isBlock(a)) {
            return (
              <div key={a.id} onPointerDown={e => startDrag(e, a, 'move')} title={t.dragHint}
                className="group absolute right-1 left-1 cursor-grab select-none overflow-hidden rounded-lg px-2 py-1 text-[11px] text-[#5b5a57]"
                style={{ top, height, background: BLOCK_BG, opacity: drag?.id === a.id && ghost ? 0.35 : 1 }}>
                {height < 40 ? (
                  <p className="flex items-center gap-1 truncate"><Ban size={11} className="flex-shrink-0" /><span className="truncate font-semibold">{blockReason(a) || t.closed}</span> <span className="opacity-80">{hhmm(a.start_time)}</span></p>
                ) : (
                  <>
                    <p className="flex items-center gap-1 truncate font-semibold"><Ban size={11} /> {blockReason(a) || t.closed}</p>
                    <p className="truncate opacity-80">{hhmm(a.start_time)} – {hhmm(a.end_time)}</p>
                  </>
                )}
                <button onClick={() => removeBlock(a)} aria-label={t.delete}
                  className="absolute top-1 right-1 hidden rounded-md bg-white/90 p-1 text-[#a8302a] shadow-sm group-hover:block"><Trash2 size={12} /></button>
                <span onPointerDown={e => startDrag(e, a, 'resize')} className="absolute inset-x-0 bottom-0 h-2 cursor-ns-resize" />
              </div>
            )
          }
          if (studio) {
            const p = pastelFor(a.services?.name ?? a.customer_name)
            const off = a.status === 'cancelled'
            return (
              <div key={a.id} onPointerDown={e => startDrag(e, a, 'move')} title={t.dragHint}
                onClick={() => { if (!dragMoved.current) { setConfirmCancel(false); setOpenAppt(a) } }}
                role="button" tabIndex={0} onKeyDown={e => { if (e.key === 'Enter') setOpenAppt(a) }}
                className="group absolute right-[3px] left-[3px] flex cursor-grab select-none flex-col overflow-hidden rounded-[6px] px-2 py-[5px]"
                style={{ top, height, background: off ? '#f3f3f3' : p.bg, color: off ? '#9a9a9a' : p.text, boxShadow: `inset 0 0 0 1px ${off ? '#ebebeb' : p.line}`, opacity: drag?.id === a.id && ghost ? 0.35 : 1 }}>
                <div className="flex items-start justify-between gap-1">
                  <p className={`truncate text-[11px] font-medium leading-[1.3] text-[#2b2b2b] ${off ? 'line-through opacity-60' : ''}`}>{a.services?.name || a.customer_name}</p>
                  <MoreHorizontal size={12} className="mt-[1px] flex-shrink-0 opacity-60" />
                </div>
                {height >= 36 && <p className="truncate text-[10px] leading-[1.35] opacity-80">{a.services?.name ? `${a.customer_name} · ` : ''}{hhmm(a.start_time)} - {hhmm(a.end_time)}</p>}
                {height >= 74 && (a.status === 'confirmed' || a.status === 'completed') && (
                  <div className="mt-auto flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 rounded-full bg-white px-[6px] py-[2px] text-[9.5px] font-medium text-[#3a3a3a] shadow-[0_1px_1px_rgba(0,0,0,0.04)]">
                      <CheckCircle2 size={10} className="text-[#3a3a3a]" /> {t.st[a.status]}
                    </span>
                    <MoreHorizontal size={12} className="opacity-50" />
                  </div>
                )}
                <span onPointerDown={e => startDrag(e, a, 'resize')} className="absolute inset-x-0 bottom-0 h-2 cursor-ns-resize" />
              </div>
            )
          }
          const c = evColor(a.status)
          return (
            <div key={a.id} onPointerDown={e => startDrag(e, a, 'move')} title={t.dragHint}
              onClick={() => { if (!dragMoved.current) { setConfirmCancel(false); setOpenAppt(a) } }}
              role="button" tabIndex={0} onKeyDown={e => { if (e.key === 'Enter') setOpenAppt(a) }}
              className="group absolute right-1 left-1 cursor-grab select-none overflow-hidden rounded-lg px-2 py-1 text-[11px]"
              style={{ top, height, background: c.bg, color: c.text, borderLeft: `3px solid ${c.bar}`, opacity: drag?.id === a.id && ghost ? 0.35 : 1 }}>
              {height < 40 ? (
                <p className="truncate"><span className="font-semibold">{a.customer_name}</span> <span className="opacity-80">{hhmm(a.start_time)}</span></p>
              ) : (
                <>
                  <p className="truncate font-semibold">{a.customer_name}</p>
                  <p className="truncate opacity-80">{hhmm(a.start_time)} – {hhmm(a.end_time)}</p>
                  {a.services?.name && height >= 58 && <p className="truncate opacity-70">{a.services.name}</p>}
                </>
              )}
              <span onPointerDown={e => startDrag(e, a, 'resize')} className="absolute inset-x-0 bottom-0 flex h-2 cursor-ns-resize justify-center">
                <span className="mt-0.5 hidden h-1 w-6 rounded-full bg-current opacity-30 group-hover:block" />
              </span>
            </div>
          )
        })}
      </div>
    )
  }

  const navBtn = 'flex h-9 w-9 items-center justify-center text-[#787774] transition hover:bg-[#f1f1ef]'
  const VIEW_ICONS: Record<View, LucideIcon> = { day: Square, three: Columns3, week: Columns4, month: CalendarDays }
  const ViewIcon = VIEW_ICONS[view]
  const jumps = moreJumps ? [6, 8, 12, 26] : [1, 2, 3, 4, 5]

  return (
    <div className="flex flex-col bg-white" style={{ height: 'calc(100dvh - var(--tabbar-h) - var(--main-gap, 0px))', fontFamily: studio ? 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif' : '-apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif' }}>

      {/* ── STUDIO HEADER: breadcrumb, big date range, status chips ── */}
      {studio && (
        <div className="px-6 pt-4">
          <div className="flex items-center gap-1.5 rounded-[10px] border border-[#efefef] px-3 py-2 text-[12px]">
            <span className="truncate text-[#8a8f8d]">{barberName || 'Snippr'}</span>
            <ChevronRight size={13} className="text-[#b5b5b5]" />
            <Clock size={13} className="text-[#111]" />
            <span className="font-medium text-[#111]">{sc.cal}</span>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
            <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-[#111]">
              {view === 'month' ? title
                : view === 'day' ? anchor.toLocaleDateString(locale, { day: '2-digit', month: 'long', year: 'numeric' })
                : columns[0].getMonth() === columns[columns.length - 1].getMonth()
                  ? `${String(columns[0].getDate()).padStart(2, '0')}-${String(columns[columns.length - 1].getDate()).padStart(2, '0')} ${columns[columns.length - 1].toLocaleDateString(locale, { month: 'long', year: 'numeric' })}`
                  : `${columns[0].toLocaleDateString(locale, { day: '2-digit', month: 'short' })} – ${columns[columns.length - 1].toLocaleDateString(locale, { day: '2-digit', month: 'short', year: 'numeric' })}`}
            </h2>
            <div className="flex flex-wrap items-center gap-1.5">
              {STUDIO_FILTERS.map(f => {
                const on = studioFilter === f
                return (
                  <button key={f} onClick={() => setStudioFilter(f)}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-[5px] text-[11.5px] font-medium transition ${on ? 'bg-[#111] text-white' : 'bg-[#f3f3f3] text-[#555] hover:bg-[#ebebeb]'}`}>
                    {on && <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-white text-[#111]"><Check size={9} strokeWidth={3.2} /></span>}
                    {f === 'all' ? sc.all : t.st[f]}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {/* ── TOOLBAR ── */}
      {/* studio: the same controls, but small and quiet like the chips above */}
      {studio && <style>{`.studio-tb button{font-size:12.5px!important}.studio-tb .rounded-full{padding-top:5px!important;padding-bottom:5px!important}.studio-tb .h-9{height:30px!important}.studio-tb .w-9{width:30px!important}.studio-tb .min-w-\[150px\]{min-width:120px!important}`}</style>}
      <div className={`flex flex-wrap items-center justify-between gap-3 px-6 ${studio ? 'studio-tb py-2.5' : 'border-b border-[#ededec] py-3'}`}>
        <div className="flex items-center gap-2.5">
          <button onClick={() => jumpTo(now)} className="rounded-full border border-[#e9e9e7] px-4 py-2 text-[14px] font-semibold text-[#37352f] transition hover:bg-[#f7f7f5]">{t.today}</button>

          {/* ‹ date › with the date picker */}
          <div ref={pickerRef} className="relative">
            <div className="flex items-center overflow-hidden rounded-full border border-[#e9e9e7]">
              <button onClick={() => navigate(-1)} className={navBtn} aria-label="Previous"><ChevronLeft size={17} /></button>
              <button onClick={() => { setPickerMonth(new Date(anchor.getFullYear(), anchor.getMonth(), 1)); setPickerOpen(o => !o) }}
                className="min-w-[150px] border-x border-[#e9e9e7] px-4 py-2 text-[14px] font-semibold capitalize text-[#37352f] transition hover:bg-[#f7f7f5]">
                {title}
              </button>
              <button onClick={() => navigate(1)} className={navBtn} aria-label="Next"><ChevronRight size={17} /></button>
            </div>
            <AnimatePresence>
              {pickerOpen && (
                <motion.div {...pop} className={`${popCls} left-0 p-5`} style={{ transformOrigin: 'top left' }}>
                  <div className="relative flex gap-8">
                    <button onClick={() => setPickerMonth(new Date(pickerMonth.getFullYear(), pickerMonth.getMonth() - 1, 1))} className="absolute top-0 left-0 rounded-full p-1 text-[#787774] hover:bg-[#f1f1ef]" aria-label="Previous month"><ChevronLeft size={18} /></button>
                    <button onClick={() => setPickerMonth(new Date(pickerMonth.getFullYear(), pickerMonth.getMonth() + 1, 1))} className="absolute top-0 right-0 rounded-full p-1 text-[#787774] hover:bg-[#f1f1ef]" aria-label="Next month"><ChevronRight size={18} /></button>
                    <MonthGrid month={pickerMonth} selected={anchor} onPick={jumpTo} locale={locale} weekdays={weekdays} />
                    <div className="hidden md:block">
                      <MonthGrid month={new Date(pickerMonth.getFullYear(), pickerMonth.getMonth() + 1, 1)} selected={anchor} onPick={jumpTo} locale={locale} weekdays={weekdays} />
                    </div>
                  </div>
                  <div className="mt-4 flex max-w-[540px] flex-wrap gap-2 border-t border-[#f1f1ef] pt-4">
                    {jumps.map(w => (
                      <button key={w} onClick={() => jumpTo(plusDays(atDay(now), w * 7))}
                        className="rounded-full border border-[#e9e9e7] px-3.5 py-1.5 text-[13px] font-medium text-[#37352f] transition hover:bg-[#f7f7f5]">
                        {w === 26 ? t.inMonths(6) : t.inWeeks(w)}
                      </button>
                    ))}
                    <button onClick={() => setMoreJumps(v => !v)} className="flex items-center gap-1 rounded-full border border-[#e9e9e7] px-3.5 py-1.5 text-[13px] font-medium text-[#37352f] transition hover:bg-[#f7f7f5]">
                      {moreJumps ? t.less : t.more} <ChevronDown size={14} style={{ transform: moreJumps ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }} />
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {/* view + actions menu */}
          <div ref={menuRef} className="relative">
            <button onClick={() => setMenuOpen(o => !o)} className="flex items-center gap-2 rounded-full border border-[#e9e9e7] px-4 py-2 text-[14px] font-semibold text-[#37352f] transition hover:bg-[#f7f7f5]">
              <ViewIcon size={16} /> {t.short[view]} <ChevronDown size={15} style={{ transform: menuOpen ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }} />
            </button>
            <AnimatePresence>
              {menuOpen && (
                <motion.div {...pop} className={`${popCls} right-0 w-[300px]`} style={{ transformOrigin: 'top right' }}>
                  {(['day', 'three', 'week', 'month'] as View[]).map(v => {
                    const Icon = VIEW_ICONS[v]
                    return (
                      <button key={v} onClick={() => { setView(v); setMenuOpen(false) }}
                        className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[15px] font-medium text-[#37352f] transition hover:bg-[#f4f4f2]">
                        <Icon size={18} className="text-[#787774]" />
                        <span className="flex-1">{t.views[v]}</span>
                        {v === view && <span className="h-2 w-2 rounded-full" style={{ background: 'var(--accent)' }} />}
                      </button>
                    )
                  })}
                  <div className="mx-3 my-2 h-px bg-[#ededec]" />
                  <p className="px-3 pt-1 pb-1 text-[13px] font-bold text-[#37352f]">{t.actions}</p>
                  {([
                    [t.addAppt, CalendarPlus, () => openSheet('appt')],
                    [t.addBlock, Ban, () => openSheet('block')],
                    [t.addOff, Plane, () => openSheet('off')],
                    [t.editHours, Clock, () => router.push('/dashboard/profile/edit')],
                  ] as [string, LucideIcon, () => void][]).map(([label, Icon, fn]) => (
                    <button key={label} onClick={fn} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[15px] text-[#37352f] transition hover:bg-[#f4f4f2]">
                      <Icon size={17} className="text-[#787774]" /> {label}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <button onClick={refresh} aria-label={t.refresh} title={t.refresh}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#e9e9e7] text-[#37352f] transition hover:bg-[#f7f7f5]">
            <motion.span animate={{ rotate: spinning ? 360 : 0 }} transition={{ duration: spinning ? 0.6 : 0, ease: 'easeInOut' }} className="flex"><RotateCw size={16} /></motion.span>
          </button>
          <div ref={addRef} className="relative">
            <button onClick={() => setAddOpen(o => !o)} className="flex items-center gap-1.5 rounded-full px-4 py-2 text-[14px] font-semibold text-white transition hover:brightness-95" style={{ background: 'var(--accent)' }}>
              <Plus size={16} strokeWidth={2.6} /> {t.add} <ChevronDown size={15} style={{ transform: addOpen ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }} />
            </button>
            <AnimatePresence>
              {addOpen && (
                <motion.div {...pop} className={`${popCls} right-0 w-[290px]`} style={{ transformOrigin: 'top right' }}>
                  {([
                    [t.addApptShort, CalendarPlus, () => openSheet('appt')],
                    [t.addBlockShort, Ban, () => openSheet('block')],
                    [t.addOffShort, Plane, () => openSheet('off')],
                    [t.addWait, Hourglass, () => router.push('/dashboard/waitlist')],
                  ] as [string, LucideIcon, () => void][]).map(([label, Icon, fn]) => (
                    <button key={label} onClick={fn} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[15px] text-[#37352f] transition hover:bg-[#f4f4f2]">
                      <Icon size={17} className="text-[#787774]" /> {label}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* ── BODY ── */}
      <div className="flex flex-1 overflow-hidden">
        <div className="flex flex-1 flex-col overflow-hidden">

          {/* ═══ MONTH ═══ */}
          {view === 'month' && (
            <>
              <div className="grid grid-cols-7 border-b border-[#ededec]">
                {weekdays.map(d => <div key={d} className="px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-[#9b9a97]">{d}</div>)}
              </div>
              <div className="grid flex-1 grid-cols-7 grid-rows-6 border-l border-[#ededec]">
                {monthCells.map(({ date, inMonth }, idx) => {
                  const key = toKey(date)
                  const dayAppts = apptsByDay[key] ?? []
                  const isToday = key === todayKey
                  const isSelected = key === selectedKey
                  return (
                    <button key={idx} onClick={() => selectDay(date, inMonth)}
                      className={`group relative flex flex-col gap-1 overflow-hidden border-r border-b border-[#ededec] p-1.5 text-left transition ${isSelected ? 'bg-[#f7f7f5]' : 'hover:bg-[#fafafa]'} ${!inMonth ? 'bg-[#fcfcfb]' : ''}`}>
                      <span className={`flex h-[22px] min-w-[22px] items-center justify-center self-start rounded-full px-1 text-[12.5px] font-semibold ${isToday ? 'text-white' : !inMonth ? 'text-[#c4c3c0]' : 'text-[#37352f]'}`}
                        style={isToday ? { background: 'var(--accent)' } : undefined}>
                        {date.getDate()}
                      </span>
                      <div className="flex flex-col gap-0.5 overflow-hidden">
                        {dayAppts.slice(0, 3).map(a => {
                          const blk = isBlock(a)
                          const c = evColor(a.status)
                          return (
                            <div key={a.id} className="flex items-center gap-1 truncate rounded-[5px] py-[3px] pr-1 pl-1.5 text-[11px] font-medium"
                              style={blk ? { background: BLOCK_BG, color: '#5b5a57' } : { background: c.bg, color: c.text, borderLeft: `2.5px solid ${c.bar}` }}>
                              <span className="opacity-70">{hhmm(a.start_time)}</span>
                              <span className="truncate">{blk ? (blockReason(a) || t.closed) : a.customer_name}</span>
                            </div>
                          )
                        })}
                        {dayAppts.length > 3 && <span className="pl-1.5 text-[11px] font-medium text-[#9b9a97]">{t.more3(dayAppts.length - 3)}</span>}
                      </div>
                    </button>
                  )
                })}
              </div>
            </>
          )}

          {/* ═══ DAY / 3 DAYS / WEEK ═══ */}
          {view !== 'month' && (
            <>
              <div className={`flex border-b ${studio ? 'border-[#efefef] border-t' : 'border-[#ededec]'}`}>
                <div className="w-16 flex-shrink-0" />
                {columns.map(d => {
                  const isToday = toKey(d) === todayKey
                  if (studio) return (
                    <button key={toKey(d)} onClick={() => { setAnchor(d); setView('day') }}
                      className={`min-w-0 flex-1 border-l border-[#efefef] py-[7px] text-center text-[11.5px] font-medium transition ${isToday ? 'bg-[#111] text-white' : 'text-[#555] hover:bg-[#fafafa]'}`}>
                      {d.getDate()} - {d.toLocaleDateString(locale, { weekday: 'short' })}
                    </button>
                  )
                  return (
                    <button key={toKey(d)} onClick={() => { setAnchor(d); setView('day') }} className="flex min-w-0 flex-1 flex-col items-center gap-0.5 border-l border-[#ededec] py-2 transition hover:bg-[#fafafa]">
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-[#9b9a97]">{d.toLocaleDateString(locale, { weekday: 'short' })}</span>
                      <span className={`flex h-8 w-8 items-center justify-center rounded-full text-[15px] font-semibold ${isToday ? 'text-white' : 'text-[#37352f]'}`}
                        style={isToday ? { background: 'var(--accent)' } : undefined}>
                        {d.getDate()}
                      </span>
                    </button>
                  )
                })}
              </div>
              <div className="flex flex-1 overflow-y-auto pt-2">
                <div className="w-16 flex-shrink-0">
                  {HOURS.map(h => (
                    <div key={h} className="relative" style={{ height: HOUR_H }}>
                      <span className="absolute -top-2 right-2 text-[11px] text-[#9b9a97] tabular-nums">{String(h).padStart(2, '0')}:00</span>
                    </div>
                  ))}
                </div>
                {columns.map(renderTimeColumn)}
              </div>
              {studio && (
                // round pencil button under each day: add an appointment on that day (colour of its first booking)
                <div className="flex border-t border-[#f2f2f2] py-2">
                  <div className="w-16 flex-shrink-0" />
                  {columns.map(d => {
                    const first = (apptsByDay[toKey(d)] ?? []).find(a => !isBlock(a))
                    const p = first ? pastelFor(first.services?.name ?? first.customer_name) : null
                    return (
                      <div key={toKey(d)} className="flex min-w-0 flex-1 justify-center">
                        <button onClick={() => openSheet('appt', d)} aria-label={t.addAppt} title={t.addAppt}
                          className="flex h-7 w-7 items-center justify-center rounded-full text-[#3a3a3a] transition hover:scale-105"
                          style={{ background: p?.btn ?? '#f1f1f1' }}>
                          <Pencil size={12} strokeWidth={2} />
                        </button>
                      </div>
                    )
                  })}
                </div>
              )}
            </>
          )}
        </div>

        {/* DETAIL PANEL (month view) */}
        <AnimatePresence>
          {view === 'month' && selectedDay && (
            <motion.aside initial={{ width: 0, opacity: 0 }} animate={{ width: 300, opacity: 1 }} exit={{ width: 0, opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }} className="flex flex-col overflow-hidden border-l border-[#ededec] bg-[#fbfbfa]">
              <div className="flex w-[300px] flex-1 flex-col p-5">
                <div className="mb-5 flex items-start justify-between">
                  <div>
                    <h3 className="text-[22px] leading-none font-bold text-[#37352f]">{selectedDay.toLocaleDateString(locale, { day: 'numeric', month: 'short' })}</h3>
                    <p className="mt-1.5 text-[14px] capitalize text-[#9b9a97]">{selectedDay.toLocaleDateString(locale, { weekday: 'long' })}</p>
                  </div>
                  <button onClick={() => setSelectedDay(null)} className="flex h-7 w-7 items-center justify-center rounded-lg text-[#9b9a97] transition hover:bg-[#f1f1ef]">✕</button>
                </div>

                {selectedAppts.length === 0 ? (
                  <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
                    <CalendarDays size={44} strokeWidth={1.4} className="text-[#e3e2e0]" />
                    <p className="text-[14px] text-[#9b9a97]">{t.noAppts}</p>
                  </div>
                ) : (
                  <div className="flex-1 space-y-2.5 overflow-y-auto">
                    {selectedAppts.map((a, i) => {
                      if (isBlock(a)) {
                        return (
                          <div key={a.id} className="flex items-center justify-between rounded-2xl p-3.5 text-[#5b5a57]" style={{ background: BLOCK_BG }}>
                            <div>
                              <p className="flex items-center gap-1.5 text-[14px] font-semibold"><Ban size={14} /> {blockReason(a) || t.closed}</p>
                              <p className="mt-0.5 text-[12.5px]">{hhmm(a.start_time)} – {hhmm(a.end_time)}</p>
                            </div>
                            <button onClick={() => removeBlock(a)} className="rounded-lg bg-white/80 p-2 text-[#a8302a] hover:bg-white" aria-label={t.delete}><Trash2 size={15} /></button>
                          </div>
                        )
                      }
                      const c = evColor(a.status)
                      return (
                        <motion.div key={a.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                          className="rounded-2xl border border-[#e9e9e7] bg-white p-3.5" style={{ borderLeft: `3px solid ${c.bar}` }}>
                          <div className="flex items-center justify-between gap-2">
                            <h4 className="truncate text-[15px] font-semibold text-[#37352f]">{a.customer_name}</h4>
                            <span className="rounded-full px-2 py-0.5 text-[10.5px] font-semibold" style={{ background: c.bg, color: c.text }}>{t.st[a.status] ?? a.status}</span>
                          </div>
                          {a.services?.name && <p className="mt-0.5 text-[12.5px] text-[#787774]">{a.services.name}</p>}
                          <div className="mt-2.5 flex flex-col gap-1 text-[13px] text-[#9b9a97]">
                            <span>🕑 {hhmm(a.start_time)} – {hhmm(a.end_time)}</span>
                            {a.customer_phone && <span>📱 {a.customer_phone}</span>}
                            {a.services && <span>💰 {format(Math.round(a.services.price * (100 - (FIRST_VISIT_DISCOUNT ? (a.discount_percent ?? 0) : 0))) / 100)}{FIRST_VISIT_DISCOUNT && a.discount_percent ? ` (🎁 −${a.discount_percent}%)` : ''}</span>}
                          </div>
                        </motion.div>
                      )
                    })}
                  </div>
                )}

                <button onClick={() => openSheet('appt', selectedDay)} className="mt-4 w-full rounded-xl py-2.5 text-[14px] font-semibold text-white transition" style={{ background: 'var(--accent)' }}>
                  + {t.addAppt}
                </button>
              </div>
            </motion.aside>
          )}
        </AnimatePresence>
      </div>

      {/* ── SHEETS ── */}
      <AnimatePresence>
        {sheet && (
          <SheetShell
            title={sheet === 'appt' ? t.addAppt : sheet === 'block' ? t.addBlock : t.addOff}
            icon={sheet === 'appt' ? CalendarPlus : sheet === 'block' ? Ban : Plane}
            onClose={() => setSheet(null)}
            footer={<>
              <button onClick={() => setSheet(null)} className="flex-1 rounded-full border border-[#e9e9e7] bg-white px-4 py-2.5 font-semibold text-[#37352f] transition hover:bg-[#f7f7f5]">{t.cancel}</button>
              <button onClick={save} disabled={saving} className="flex-1 rounded-full px-4 py-2.5 font-semibold text-white transition disabled:opacity-50" style={{ background: 'var(--accent)' }}>{saving ? t.saving : t.save}</button>
            </>}
          >
            {sheet === 'appt' && (
              <>
                <label className="block"><Label>{t.client}</Label><input autoFocus value={fName} onChange={e => setFName(e.target.value)} maxLength={100} className={field} /></label>
                <label className="block"><Label>{t.phone}</Label><input value={fPhone} onChange={e => setFPhone(e.target.value)} inputMode="tel" maxLength={40} className={field} /></label>
                <label className="block"><Label>{t.service}</Label>
                  <select value={fService} onChange={e => setFService(e.target.value)} className={field}>
                    {services.map(s => <option key={s.id} value={s.id}>{s.name} · {s.duration_min} {t.minutes} · {format(s.price)}</option>)}
                    <option value="">{t.noService} (30 {t.minutes})</option>
                  </select>
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block"><Label>{t.date}</Label><input type="date" value={fDate} onChange={e => setFDate(e.target.value)} className={field} /></label>
                  <label className="block"><Label>{t.time}</Label><input type="time" value={fStart} onChange={e => setFStart(e.target.value)} className={field} /></label>
                </div>
              </>
            )}
            {sheet === 'block' && (
              <>
                <p className="-mt-2 text-[14px] text-[#787774]">{t.blockHelp}</p>
                <label className="block"><Label>{t.date}</Label><input type="date" value={fDate} onChange={e => setFDate(e.target.value)} className={field} /></label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block"><Label>{t.from}</Label><input type="time" value={fStart} onChange={e => setFStart(e.target.value)} className={field} /></label>
                  <label className="block"><Label>{t.to}</Label><input type="time" value={fEnd} onChange={e => setFEnd(e.target.value)} className={field} /></label>
                </div>
                <label className="block"><Label>{t.reason}</Label><input value={fReason} onChange={e => setFReason(e.target.value)} placeholder={t.reasonPh} maxLength={60} className={field} /></label>
              </>
            )}
            {sheet === 'off' && (
              <>
                <p className="-mt-2 text-[14px] text-[#787774]">{t.offHelp}</p>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block"><Label>{t.startDate}</Label><input type="date" value={fDate} onChange={e => { setFDate(e.target.value); if (e.target.value > fDate2) setFDate2(e.target.value) }} className={field} /></label>
                  <label className="block"><Label>{t.endDate}</Label><input type="date" value={fDate2} min={fDate} onChange={e => setFDate2(e.target.value)} className={field} /></label>
                </div>
                <label className="block"><Label>{t.reason}</Label><input value={fReason} onChange={e => setFReason(e.target.value)} placeholder={t.offDefault} maxLength={60} className={field} /></label>
              </>
            )}
            {err && <p className="text-[14px] font-medium text-[#e5484d]">{err}</p>}
          </SheetShell>
        )}
      </AnimatePresence>
      {/* appointment details: opens when an appointment in the calendar is tapped */}
      <AnimatePresence>
        {openAppt && (() => {
          const a = openAppt
          const c = evColor(a.status)
          const start = new Date(a.start_time)
          const phone = a.customer_phone?.trim() || ''
          const digits = phone.replace(/[^\d+]/g, '')
          const wa = digits.startsWith('+') ? digits.slice(1) : digits.startsWith('00') ? digits.slice(2) : digits.startsWith('0') ? '31' + digits.slice(1) : digits
          const open = a.status === 'pending' || a.status === 'confirmed'
          const price = a.services ? Math.round(a.services.price * (100 - (FIRST_VISIT_DISCOUNT ? (a.discount_percent ?? 0) : 0))) / 100 : null
          const btn = 'flex h-11 flex-1 items-center justify-center gap-2 rounded-[10px] text-[14px] font-semibold transition'
          return (
            <motion.div key="appt" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpenAppt(null)}
              className="fixed inset-0 z-50 flex items-end justify-center bg-black/30 sm:items-center sm:p-4">
              <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 30, opacity: 0 }} transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                onClick={e => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={a.customer_name}
                className="w-full max-w-md rounded-t-[22px] bg-white p-6 shadow-2xl sm:rounded-[22px]">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-[20px] font-bold text-[#37352f]">{a.customer_name}</p>
                    <span className="mt-1.5 inline-block rounded-full px-2.5 py-0.5 text-[12px] font-semibold" style={{ background: c.bg, color: c.text }}>{t.st[a.status] ?? a.status}</span>
                  </div>
                  <button onClick={() => setOpenAppt(null)} aria-label={t.aClose} className="rounded-full p-1.5 text-[#787774] hover:bg-[#f1f1ef]">✕</button>
                </div>

                <dl className="mt-5 divide-y divide-[#f1f1ef] rounded-[14px] border border-[#ededec] text-[14px]">
                  <div className="flex justify-between gap-3 px-4 py-2.5"><dt className="text-[#9b9a97]">{t.date}</dt><dd className="m-0 font-medium text-[#37352f]">{start.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' })}</dd></div>
                  <div className="flex justify-between gap-3 px-4 py-2.5"><dt className="text-[#9b9a97]">{t.time}</dt><dd className="m-0 font-medium text-[#37352f]">{hhmm(a.start_time)} – {hhmm(a.end_time)}</dd></div>
                  {a.services?.name && <div className="flex justify-between gap-3 px-4 py-2.5"><dt className="text-[#9b9a97]">{t.service}</dt><dd className="m-0 font-medium text-[#37352f]">{a.services.name}</dd></div>}
                  {price !== null && <div className="flex justify-between gap-3 px-4 py-2.5"><dt className="text-[#9b9a97]">{t.aPrice}</dt><dd className="m-0 font-medium text-[#37352f]">{format(price)}</dd></div>}
                  {phone && <div className="flex justify-between gap-3 px-4 py-2.5"><dt className="text-[#9b9a97]">{t.phone.replace(/\s*\(.*\)/, '')}</dt><dd className="m-0 font-medium text-[#37352f]">{phone}</dd></div>}
                  {a.customer_email && <div className="flex justify-between gap-3 px-4 py-2.5"><dt className="text-[#9b9a97]">{t.aMail}</dt><dd className="m-0 truncate font-medium text-[#37352f]">{a.customer_email}</dd></div>}
                </dl>

                {(phone || a.customer_email) && (
                  <div className="mt-3 flex gap-2">
                    {phone && <a href={`tel:${digits}`} className={`${btn} border border-[#e3e2e0] text-[#37352f] hover:bg-[#f7f7f5]`}>{t.aCall}</a>}
                    {phone && wa && <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer" className={`${btn} border border-[#e3e2e0] text-[#37352f] hover:bg-[#f7f7f5]`}>WhatsApp</a>}
                    {a.customer_email && <a href={`mailto:${a.customer_email}`} className={`${btn} border border-[#e3e2e0] text-[#37352f] hover:bg-[#f7f7f5]`}>{t.aMail}</a>}
                  </div>
                )}

                {open && !confirmCancel && (
                  <div className="mt-3 flex gap-2">
                    {a.status === 'pending' && <button onClick={() => changeStatus(a, 'confirmed')} className={`${btn} bg-[#1d1d1f] text-white hover:bg-black`}>{t.aConfirm}</button>}
                    {a.status === 'confirmed' && <button onClick={() => changeStatus(a, 'completed')} className={`${btn} bg-[#1d1d1f] text-white hover:bg-black`}>{t.aComplete}</button>}
                    <button onClick={() => setConfirmCancel(true)} className={`${btn} border border-[#f5d0ca] text-[#a8302a] hover:bg-[#fdf3f1]`}>{t.aCancel}</button>
                  </div>
                )}
                {open && confirmCancel && (
                  <div className="mt-3 rounded-[12px] bg-[#fdf3f1] p-3.5">
                    <p className="text-[13.5px] text-[#5d1715]">{t.aCancelSure}</p>
                    <div className="mt-3 flex gap-2">
                      <button onClick={() => changeStatus(a, 'cancelled')} className={`${btn} bg-[#c62828] text-white hover:bg-[#a91f1f]`}>{t.aCancel}</button>
                      <button onClick={() => setConfirmCancel(false)} className={`${btn} border border-[#e3e2e0] bg-white text-[#37352f]`}>{t.aKeep}</button>
                    </div>
                  </div>
                )}
              </motion.div>
            </motion.div>
          )
        })()}
      </AnimatePresence>

      {/* short message (e.g. "can't move into the past") */}
      <AnimatePresence>
        {notice && (
          <motion.div key="notice" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
            role="status" className="fixed top-4 left-1/2 z-[60] -translate-x-1/2 rounded-[12px] bg-[#1d1d1f] px-4 py-2.5 text-[14px] font-medium text-white shadow-lg">
            {notice}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

