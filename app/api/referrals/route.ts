import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

// How many barbers signed up with my invite link (lib/referral.ts).
// Only accounts with a confirmed email and accepted Terms count, so throwaway sign-ups don't.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

export async function GET(req: NextRequest) {
  if (!supabaseServiceKey) return NextResponse.json({ error: 'server not configured' }, { status: 500 })
  const token = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '')
  if (!token) return NextResponse.json({ error: 'not signed in' }, { status: 401 })

  const supabase = createClient(supabaseUrl, supabaseServiceKey)
  const { data: { user } } = await supabase.auth.getUser(token)
  if (!user) return NextResponse.json({ error: 'session expired' }, { status: 401 })

  const { data: me } = await supabase.from('barbers').select('slug').eq('user_id', user.id).maybeSingle()
  if (!me?.slug) return NextResponse.json({ slug: null, joined: 0, pending: 0 })

  let joined = 0, pending = 0
  for (let page = 1; page <= 50; page++) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 1000 })
    if (error) { console.error('referrals:', error.message); return NextResponse.json({ error: 'could not load' }, { status: 500 }) }
    for (const u of data.users) {
      if (u.id === user.id || u.user_metadata?.referred_by !== me.slug) continue
      if (u.email_confirmed_at && u.user_metadata?.terms_accepted_at) joined++
      else pending++
    }
    if (data.users.length < 1000) break
  }
  return NextResponse.json({ slug: me.slug, joined, pending })
}
