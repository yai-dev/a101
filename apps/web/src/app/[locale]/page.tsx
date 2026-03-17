import type { Metadata } from 'next'
import { locales, getDictionary, type Locale } from '@/i18n'
import { chapters, allLessons, totalDurationMinutes } from '@/data/curriculum'

export function generateStaticParams() {
  return locales.map(locale => ({ locale }))
}
import Hero from '@/components/sections/Hero'
import Features from '@/components/sections/Features'
import CoursePreview from '@/components/sections/CoursePreview'
import OpenSource from '@/components/sections/OpenSource'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const dict = await getDictionary(locale as Locale)
  return {
    title: 'a101 · Agent Engineering 101',
    description: dict.hero.description,
  }
}

export default async function LocaleLandingPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const dict = await getDictionary(locale as Locale)
  const statsHours = Math.round(totalDurationMinutes / 60)
  const heroStats = [
    { value: String(chapters.length), label: dict.hero.stats[0].label },
    { value: String(allLessons.length), label: dict.hero.stats[1].label },
    { value: `~${statsHours}h`, label: dict.hero.stats[2].label },
  ]

  return (
    <>
      <Hero dict={dict.hero} locale={locale as Locale} stats={heroStats} />
      <Features dict={dict.features} />
      <CoursePreview dict={dict.coursePreview} locale={locale as Locale} />
      <OpenSource dict={dict.openSource} />
    </>
  )
}
