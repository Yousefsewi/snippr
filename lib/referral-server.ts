import type { SupabaseClient } from '@supabase/supabase-js'
import { cleanRef } from './referral'

/** The invite code if it belongs to a real barber (and isn't the new barber's own name), else null. */
export async function validRef(supabase: SupabaseClient, ref: unknown, ownSlug?: string) {
  const r = cleanRef(ref)
  if (!r || r === cleanRef(ownSlug)) return null
  const { data } = await supabase.from('barbers').select('slug').eq('slug', r).maybeSingle()
  return data?.slug ?? null
}
