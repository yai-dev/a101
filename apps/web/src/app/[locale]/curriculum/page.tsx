import { locales, getDictionary, type Locale } from '@/i18n'
import CurriculumClient from './client'

export function generateStaticParams() {
  return locales.map(locale => ({ locale }))
}

export default async function CurriculumPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const dict = await getDictionary(locale as Locale)
  return <CurriculumClient dict={dict} locale={locale as Locale} />
}
