import type { Metadata } from 'next'
import { locales, getDictionary, type Locale } from '@/i18n'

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

  return (
    <>
      <Hero dict={dict.hero} locale={locale as Locale} />
      <Features dict={dict.features} />
      <CoursePreview dict={dict.coursePreview} locale={locale as Locale} />
      <OpenSource dict={dict.openSource} />
    </>
  )
}
