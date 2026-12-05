// Invite-a-barber programme. Every barber's invite code is their booking-page slug, so the
// link is simply snipprcalendar.com/?ref=<slug>. The code is kept in the browser until sign-up
// and saved on the new account as user_metadata.referred_by (app/api/register, complete-signup).
// Rewards (start once payments open): 1 free month per barber who signs up and confirms their
// email, and a lifetime 50% discount after REF_GOAL of them.
export const REF_KEY = 'snippr:ref'
export const REF_GOAL = 5
export const REF_DISCOUNT = 50

export const cleanRef = (v: unknown) =>
  String(v ?? '').toLowerCase().replace(/[^a-z0-9-]+/g, '').slice(0, 60)

/** Read ?ref= from the address bar and remember it (first invite wins). */
export function captureRef() {
  try {
    const r = cleanRef(new URLSearchParams(window.location.search).get('ref'))
    if (r && !localStorage.getItem(REF_KEY)) localStorage.setItem(REF_KEY, r)
  } catch { /* storage blocked */ }
}

export function storedRef() {
  try { return cleanRef(localStorage.getItem(REF_KEY)) } catch { return '' }
}
