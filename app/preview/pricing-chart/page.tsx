'use client'

// Hidden preview (not linked, not indexed): the "pricing that stays flat" chart section,
// shown on the homepage's background so the owner can judge it before it goes live.

import PricingGrowth from '@/components/pricing-growth'
import { useSiteLng } from '@/lib/use-site-lng'

export default function PricingChartPreview() {
  const lng = useSiteLng()
  return (
    <main className="min-h-screen py-10" style={{ background: 'linear-gradient(160deg,#ece6de 0%,#e9e7ee 50%,#e2e8f1 100%)', colorScheme: 'light' }}>
      <meta name="robots" content="noindex, nofollow" />
      <PricingGrowth lng={lng} />
    </main>
  )
}
