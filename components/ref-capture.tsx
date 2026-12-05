'use client'
// Remembers an invite code (?ref=slug) from any page, so it is still there at sign-up.
import { useEffect } from 'react'
import { captureRef } from '@/lib/referral'

export default function RefCapture() {
  useEffect(() => { captureRef() }, [])
  return null
}
