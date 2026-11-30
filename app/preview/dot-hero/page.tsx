import HomePage from '@/components/home-page'

// Hidden preview (not linked, not indexed, blocked in robots): the homepage with the dotted
// portraits instead of the cube on the right of the hero, so the owner can judge it first.
export const metadata = { title: 'Preview · Snippr', robots: { index: false, follow: false } }

export default function DotHeroPreview() {
  return <HomePage heroArt="dots" />
}
