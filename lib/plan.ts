// The plan a shop picked at sign-up and its free trial. Payments aren't live yet, so this is
// only stored on the account (Supabase user_metadata: plan, trial_started_at) and shown in
// the dashboard. Nothing is charged and nothing is locked when the trial ends.

import { PLAN_PRICES_EUR, TRIAL_DAYS } from './legal'

export type PlanId = keyof typeof PLAN_PRICES_EUR
export const PLAN_IDS = Object.keys(PLAN_PRICES_EUR) as PlanId[]
export const PLAN_NAMES: Record<PlanId, string> = { solo: 'Solo', salon: 'Salon', pro: 'Pro' }
export const isPlan = (v: unknown): v is PlanId => typeof v === 'string' && (PLAN_IDS as string[]).includes(v)

/** plan chosen on the pricing page before signing up (?plan=salon), pre-selected later */
export const PLAN_PREF_KEY = 'snippr:plan-pref'

/** Days left in the trial (0 when it's over). `now` is passed in so render stays pure. */
export function trialDaysLeft(startedAt: unknown, now: number) {
  const start = typeof startedAt === 'string' ? Date.parse(startedAt) : NaN
  if (Number.isNaN(start)) return TRIAL_DAYS
  const used = Math.floor((now - start) / 86400000)
  return Math.max(0, TRIAL_DAYS - used)
}

type L = 'en' | 'tr' | 'nl' | 'de' | 'ar'
// Early access: no payments yet, so the dashboard card says "free" instead of counting trial days.
// (left/over keep their shape so the dashboard code stays the same; trialDaysLeft is kept for when payments open.)
export const TRIAL_COPY: Record<L, { title: (plan: string) => string; left: (n: number) => string; over: string; sub: string; btn: string }> = {
  en: { title: p => `${p} plan · Early access`, left: () => "Free", over: "Snippr is completely free for now. Before payments open we email you first.", sub: "Snippr is completely free for now. Before payments open we email you first.", btn: "See plans" },
  tr: { title: p => `${p} planı · Erken erişim`, left: () => "Ücretsiz", over: "Snippr şimdilik tamamen ücretsiz. Ödemeler açılmadan önce sana e-postayla haber veririz.", sub: "Snippr şimdilik tamamen ücretsiz. Ödemeler açılmadan önce sana e-postayla haber veririz.", btn: "Planları gör" },
  de: { title: p => `${p}-Tarif · Früher Zugang`, left: () => "Kostenlos", over: "Snippr ist vorerst komplett kostenlos. Bevor Zahlungen starten, schreiben wir dir zuerst.", sub: "Snippr ist vorerst komplett kostenlos. Bevor Zahlungen starten, schreiben wir dir zuerst.", btn: "Tarife ansehen" },
  ar: { title: p => `خطة ${p} · وصول مبكر`, left: () => "مجاني", over: "Snippr مجاني بالكامل حاليًا. قبل فتح الدفع نراسلك أولًا.", sub: "Snippr مجاني بالكامل حاليًا. قبل فتح الدفع نراسلك أولًا.", btn: "شاهد الخطط" },
  nl: { title: p => `${p}-abonnement · Vroege toegang`, left: () => "Gratis", over: "Snippr is voorlopig helemaal gratis. Voordat betalingen starten mailen we je eerst.", sub: "Snippr is voorlopig helemaal gratis. Voordat betalingen starten mailen we je eerst.", btn: "Bekijk abonnementen" },
}
export const trialCopy = (lang: string) => TRIAL_COPY[(['tr', 'nl', 'de', 'ar'].includes(lang) ? lang : 'en') as L]
