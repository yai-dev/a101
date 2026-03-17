import type { Metadata } from 'next'
import { locales, getDictionary, type Locale } from '@/i18n'
import { lessonSources } from '@/data/curriculum/lesson-sources'
import CompareClient from './client'

export function generateStaticParams() {
  return locales.map(locale => ({ locale }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const dict = await getDictionary(locale as Locale)
  return {
    title: dict.compare.title,
    description: dict.compare.description,
  }
}

export default async function ComparePage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const dict = await getDictionary(locale as Locale)
  const loc = locale as Locale

  const sources = lessonSources.map(s => ({
    slug: s.slug,
    chapter: s.chapter,
    title: s.title[loc],
    sourceFile: s.sourceFile,
    source: s.source,
    tools: s.tools,
    concepts: s.concepts,
    whatChanged: s.whatChanged
      ? { from: s.whatChanged[loc].from, rows: s.whatChanged[loc].rows }
      : undefined,
  }))

  return <CompareClient dict={dict} locale={loc} sources={sources} />
}
