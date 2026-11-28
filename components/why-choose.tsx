'use client'

// "Why choose Snippr?": a dark comparison table on the homepage. Left column: what Snippr does
// (green check), right column: what other booking apps commonly do (orange cross). Big condensed
// headline, rows separated by thin lines, the panel warming toward the bottom.

import { oswald } from '@/lib/fonts'
import { TRIAL_DAYS } from '@/lib/legal'
import type { SiteLng } from '@/lib/site-lang'

type Copy = { title: string; ours: string; theirs: string; rows: [string, string][] }

const COPY: Record<SiteLng, Copy> = {
  en: {
    title: 'Why choose Snippr?', ours: 'Advantages', theirs: 'Other booking apps',
    rows: [
      ['No commission on any booking', 'A cut of every new client, often 20–35%'],
      ['One fixed price per month', 'Costs that rise with bookings or staff'],
      ['Your own page, your own clients', 'Your shop listed next to competitors'],
      ['Clients book in seconds, no app needed', 'Clients asked to download an app or sign up'],
      ['Booking page in Turkish and Arabic too', 'Rarely available in Turkish or Arabic'],
      ['Ready in a few minutes, on your phone', 'Long setup with endless settings'],
      [`Every plan free for ${TRIAL_DAYS} days, no card`, 'Card details up front or a sales call first'],
      ['Clients cancel and rebook themselves', 'You chase cancellations by phone'],
    ],
  },
  nl: {
    title: 'Waarom Snippr?', ours: 'Voordelen', theirs: 'Andere boekingsapps',
    rows: [
      ['Geen commissie op welke boeking dan ook', 'Een deel van elke nieuwe klant, vaak 20–35%'],
      ['Eén vaste prijs per maand', 'Kosten die meegroeien met boekingen of personeel'],
      ['Je eigen pagina, je eigen klanten', 'Je zaak tussen concurrenten in de lijst'],
      ['Klanten boeken in seconden, zonder app', 'Klanten moeten een app downloaden of zich aanmelden'],
      ['Boekingspagina ook in het Turks en Arabisch', 'Zelden in het Turks of Arabisch'],
      ['Binnen een paar minuten klaar, op je telefoon', 'Lange installatie met eindeloze instellingen'],
      [`Elk abonnement ${TRIAL_DAYS} dagen gratis, zonder kaart`, 'Eerst je kaartgegevens of een verkoopgesprek'],
      ['Klanten annuleren en boeken zelf opnieuw', 'Jij belt achter annuleringen aan'],
    ],
  },
  de: {
    title: 'Warum Snippr?', ours: 'Vorteile', theirs: 'Andere Buchungs-Apps',
    rows: [
      ['Keine Provision auf irgendeine Buchung', 'Ein Anteil an jedem Neukunden, oft 20–35 %'],
      ['Ein fester Preis pro Monat', 'Kosten, die mit Buchungen oder Personal steigen'],
      ['Deine eigene Seite, deine eigenen Kunden', 'Dein Laden neben der Konkurrenz gelistet'],
      ['Kunden buchen in Sekunden, ohne App', 'Kunden müssen eine App laden oder sich anmelden'],
      ['Buchungsseite auch auf Türkisch und Arabisch', 'Selten auf Türkisch oder Arabisch'],
      ['In wenigen Minuten fertig, am Handy', 'Lange Einrichtung mit endlosen Einstellungen'],
      [`Jeder Tarif ${TRIAL_DAYS} Tage kostenlos, ohne Karte`, 'Erst Kartendaten oder ein Verkaufsgespräch'],
      ['Kunden sagen selbst ab und buchen neu', 'Du rennst Absagen am Telefon hinterher'],
    ],
  },
  tr: {
    title: 'Neden Snippr?', ours: 'Avantajlar', theirs: 'Diğer randevu uygulamaları',
    rows: [
      ['Hiçbir randevudan komisyon yok', 'Her yeni müşteriden pay, çoğu zaman %20–35'],
      ['Ayda tek, sabit fiyat', 'Randevu ya da çalışan arttıkça artan ücret'],
      ['Kendi sayfan, kendi müşterilerin', 'Dükkânın rakiplerin yanında listeleniyor'],
      ['Müşteri saniyeler içinde randevu alır, uygulama yok', 'Müşteriden uygulama indirmesi ya da üye olması istenir'],
      ['Randevu sayfası Türkçe ve Arapça da', 'Türkçe ya da Arapça nadiren var'],
      ['Telefonundan birkaç dakikada hazır', 'Bitmeyen ayarlarla uzun kurulum'],
      [`Bütün planlar ${TRIAL_DAYS} gün ücretsiz, kart yok`, 'Önce kart bilgisi ya da satış görüşmesi'],
      ['Müşteri kendisi iptal eder, yeniden alır', 'İptallerin peşinde telefonla koşarsın'],
    ],
  },
  ar: {
    title: 'لماذا Snippr؟', ours: 'المزايا', theirs: 'تطبيقات الحجز الأخرى',
    rows: [
      ['بدون عمولة على أي حجز', 'نسبة من كل عميل جديد، غالبًا 20–35٪'],
      ['سعر ثابت واحد شهريًا', 'تكاليف ترتفع مع الحجوزات أو الموظفين'],
      ['صفحتك الخاصة وعملاؤك الخاصون', 'محلك معروض بجانب المنافسين'],
      ['يحجز العميل في ثوانٍ بدون تطبيق', 'يُطلب من العميل تنزيل تطبيق أو التسجيل'],
      ['صفحة الحجز بالتركية والعربية أيضًا', 'نادرًا ما تتوفر بالتركية أو العربية'],
      ['جاهز خلال دقائق من هاتفك', 'إعداد طويل بإعدادات لا تنتهي'],
      [`كل الخطط مجانية لمدة ${TRIAL_DAYS} يومًا بدون بطاقة`, 'بيانات البطاقة أولًا أو مكالمة مبيعات'],
      ['العميل يلغي ويعيد الحجز بنفسه', 'تلاحق الإلغاءات عبر الهاتف'],
    ],
  },
}

const Check = () => (
  <svg width="30" height="30" viewBox="0 0 30 30" fill="none" aria-hidden className="flex-none">
    <defs><linearGradient id="wc-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#8fd3e8" /><stop offset="1" stopColor="#7fd49a" /></linearGradient></defs>
    <circle cx="15" cy="15" r="13.25" stroke="url(#wc-g)" strokeWidth="1.5" />
    <path d="M10 15.3l3.2 3.2L20 11.8" stroke="url(#wc-g)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)
const Cross = () => (
  <svg width="30" height="30" viewBox="0 0 30 30" fill="none" aria-hidden className="flex-none">
    <circle cx="15" cy="15" r="13.25" stroke="#f0a35e" strokeWidth="1.5" />
    <path d="M11.2 11.2l7.6 7.6M18.8 11.2l-7.6 7.6" stroke="#f0a35e" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
)

export default function WhyChoose({ lng }: { lng: SiteLng }) {
  const c = COPY[lng]
  return (
    // a div, not a <section>: the homepage's global styles repaint direct child sections (globals.css)
    <div role="region" aria-label={c.title} dir={lng === 'ar' ? 'rtl' : 'ltr'} className="w-full bg-[#1f1917] px-4 py-20 text-white sm:px-6 sm:py-28">
      <div className="mx-auto max-w-[1180px]">
        <h2 className={`${oswald.className} text-center text-[clamp(48px,8vw,104px)] leading-[0.95] tracking-[-0.02em]`} style={{ fontWeight: 700, color: '#ffffff' }}>
          {c.title}
        </h2>

        <div className="mt-12 overflow-hidden rounded-[24px] border border-white/10 sm:mt-16" style={{ background: 'linear-gradient(to bottom, #262120 0%, #2b2523 45%, #4a403d 100%)' }}>
          {/* header */}
          <div className="grid grid-cols-2 border-b border-white/10">
            <div className="flex items-center justify-center gap-3 px-4 py-7 sm:py-9">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.svg" alt="Snippr" className="h-6 w-auto invert sm:h-7" />
              <span className={`${oswald.className} text-[17px] uppercase tracking-[0.02em] sm:text-[20px]`} style={{ fontWeight: 600 }}>{c.ours}</span>
            </div>
            <div className="flex items-center justify-center border-white/10 px-4 py-7 ltr:border-l rtl:border-r sm:py-9">
              <span className={`${oswald.className} text-center text-[17px] uppercase tracking-[0.02em] sm:text-[20px]`} style={{ fontWeight: 600 }}>{c.theirs}</span>
            </div>
          </div>

          {/* rows */}
          {c.rows.map(([ours, theirs], i) => (
            <div key={i} className={`grid grid-cols-2 ${i < c.rows.length - 1 ? 'border-b border-white/[0.07]' : ''}`}>
              <div className="flex items-center gap-3 px-4 py-5 sm:gap-4 sm:px-14 sm:py-6">
                <Check />
                <span className="text-[14.5px] leading-snug text-white/90 sm:text-[19px]">{ours}</span>
              </div>
              <div className="flex items-center gap-3 border-white/10 px-4 py-5 ltr:border-l rtl:border-r sm:gap-4 sm:px-14 sm:py-6">
                <Cross />
                <span className="text-[14.5px] leading-snug text-white/90 sm:text-[19px]">{theirs}</span>
              </div>
            </div>
          ))}
          <div className="h-10 sm:h-14" />
        </div>
      </div>
    </div>
  )
}
