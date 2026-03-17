import { notFound } from 'next/navigation'
import { locales, getDictionary, type Locale } from '@/i18n'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'

export function generateStaticParams() {
  return locales.map(locale => ({ locale }))
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  if (!locales.includes(locale as Locale)) notFound()

  const dict = await getDictionary(locale as Locale)

  return (
    <>
      <Navbar dict={dict.nav} locale={locale as Locale} />
      <main className="flex-1">{children}</main>
      <Footer dict={dict.footer} />
    </>
  )
}
