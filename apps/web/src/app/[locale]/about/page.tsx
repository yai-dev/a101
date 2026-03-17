import type { Metadata } from 'next'
import Link from 'next/link'
import { Github, Target, Users, GitBranch, Code, BookOpen, ArrowRight } from 'lucide-react'
import { locales, getDictionary, type Locale } from '@/i18n'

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
  return { title: dict.about.title }
}

const audienceIcons = [Code, BookOpen, GitBranch]

export default async function AboutPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const dict = await getDictionary(locale as Locale)
  const a = dict.about

  return (
    <div className="pt-16 min-h-screen">
      <div className="bg-midnight-card border-b border-midnight-border">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <p className="font-mono text-teal-400 text-sm mb-3">{a.badge}</p>
          <h1 className="font-mono text-4xl font-bold text-white mb-4">{a.title}</h1>
          <p className="text-slate-400 text-lg leading-relaxed max-w-2xl">{a.subtitle}</p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-20">
        {/* Mission */}
        <section>
          <div className="flex items-center gap-3 mb-6">
            <div className="w-8 h-8 rounded-lg bg-teal-600/10 border border-teal-600/20 flex items-center justify-center">
              <Target size={16} className="text-teal-400" />
            </div>
            <h2 className="font-mono text-2xl font-bold text-white">{a.missionTitle}</h2>
          </div>
          <div className="bg-midnight-card border border-midnight-border rounded-xl p-6 space-y-4">
            {a.missionBody.map((para, i) => (
              <p key={i} className="text-slate-300 leading-relaxed">
                {para}
              </p>
            ))}
          </div>
        </section>

        {/* Audience */}
        <section>
          <div className="flex items-center gap-3 mb-6">
            <div className="w-8 h-8 rounded-lg bg-teal-600/10 border border-teal-600/20 flex items-center justify-center">
              <Users size={16} className="text-teal-400" />
            </div>
            <h2 className="font-mono text-2xl font-bold text-white">{a.audienceTitle}</h2>
          </div>
          <div className="grid sm:grid-cols-3 gap-4">
            {a.audienceItems.map((item, i) => {
              const Icon = audienceIcons[i]
              return (
                <div key={i} className="bg-midnight-card border border-midnight-border rounded-xl p-5">
                  <Icon size={18} className="text-teal-400 mb-3" />
                  <h3 className="text-white font-medium mb-2 text-sm">{item.title}</h3>
                  <p className="text-slate-500 text-xs leading-relaxed">{item.desc}</p>
                </div>
              )
            })}
          </div>
          <div className="mt-4 bg-midnight-card border border-midnight-border rounded-xl p-5">
            <p className="text-slate-400 text-sm leading-relaxed">
              <span className="text-white font-medium">{a.prereqPrefix}</span> {a.prereqText}
            </p>
          </div>
        </section>

        {/* Contributing */}
        <section>
          <div className="flex items-center gap-3 mb-6">
            <div className="w-8 h-8 rounded-lg bg-teal-600/10 border border-teal-600/20 flex items-center justify-center">
              <Github size={16} className="text-teal-400" />
            </div>
            <h2 className="font-mono text-2xl font-bold text-white">{a.contributingTitle}</h2>
          </div>
          <p className="text-slate-400 mb-8 leading-relaxed">{a.contributingDescription}</p>
          <div className="grid sm:grid-cols-3 gap-4 mb-8">
            {a.contributingSteps.map(({ step, title, desc }) => (
              <div key={step} className="bg-midnight-card border border-midnight-border rounded-xl p-5">
                <div className="font-mono text-3xl font-bold text-slate-800 mb-3">{step}</div>
                <h3 className="text-white font-medium mb-2 text-sm">{title}</h3>
                <p className="text-slate-500 text-xs leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-4">
            <a
              href="https://github.com/yai-dev/a101"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-white px-5 py-2.5 rounded-lg text-sm font-medium border border-slate-700 hover:border-slate-600 transition-colors duration-200 cursor-pointer"
            >
              <Github size={15} />
              GitHub
            </a>
            <a
              href="https://github.com/yai-dev/a101/issues/new"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-teal-400 hover:text-teal-300 border border-teal-800 hover:border-teal-600 hover:bg-teal-900/20 px-5 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 cursor-pointer"
            >
              Issue
              <ArrowRight size={14} />
            </a>
          </div>
        </section>

        {/* CTA */}
        <section className="bg-teal-900/20 border border-teal-800/40 rounded-xl p-8 text-center">
          <h3 className="font-mono text-white text-xl font-semibold mb-3">{a.ctaTitle}</h3>
          <p className="text-slate-400 text-sm mb-6 max-w-md mx-auto">{a.ctaDescription}</p>
          <Link
            href={`/${locale}/curriculum`}
            className="inline-flex items-center gap-2 bg-teal-600 hover:bg-teal-500 text-white px-6 py-3 rounded-lg font-medium transition-colors duration-200 cursor-pointer"
          >
            {a.ctaButton}
            <ArrowRight size={15} />
          </Link>
        </section>
      </div>
    </div>
  )
}
