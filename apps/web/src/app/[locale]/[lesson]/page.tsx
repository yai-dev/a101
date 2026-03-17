import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense, lazy } from 'react'
import { notFound } from 'next/navigation'
import { codeToTokens, type BundledLanguage } from 'shiki'
import { ChevronLeft, ChevronRight, Clock, ArrowLeft, Info, Lightbulb, AlertTriangle, Terminal, Github } from 'lucide-react'
import {
  allLessons,
  chapters,
  getLessonBySlug,
  getAdjacentLessons,
  difficultyColor,
  type ContentSection,
  type Lesson,
  type LessonLocale,
} from '@/data/curriculum'
import { locales, getDictionary, type Locale } from '@/i18n'

export function generateStaticParams() {
  return locales.flatMap(locale =>
    allLessons.map(lesson => ({ locale, lesson: lesson.slug }))
  )
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; lesson: string }>
}): Promise<Metadata> {
  const { locale, lesson: slug } = await params
  const result = getLessonBySlug(slug)
  if (!result) return {}
  const lessonData = result.lesson[locale as Locale]
  return { title: lessonData.title, description: lessonData.description }
}

// ── Viz slot ──────────────────────────────────────────────────────────────────

const vizRegistry: Record<string, React.LazyExoticComponent<React.ComponentType<{ locale?: string }>>> = {
  'lesson-01': lazy(() => import('@/components/visualizations/lesson-01')),
  'lesson-02': lazy(() => import('@/components/visualizations/lesson-02')),
  'lesson-03': lazy(() => import('@/components/visualizations/lesson-03')),
  'lesson-04': lazy(() => import('@/components/visualizations/lesson-04')),
  'lesson-05': lazy(() => import('@/components/visualizations/lesson-05')),
  'lesson-06': lazy(() => import('@/components/visualizations/lesson-06')),
  'lesson-07': lazy(() => import('@/components/visualizations/lesson-07')),
  'lesson-08': lazy(() => import('@/components/visualizations/lesson-08')),
  'lesson-09': lazy(() => import('@/components/visualizations/lesson-09')),
  'lesson-10': lazy(() => import('@/components/visualizations/lesson-10')),
  'lesson-11': lazy(() => import('@/components/visualizations/lesson-11')),
  'lesson-12': lazy(() => import('@/components/visualizations/lesson-12')),
  'lesson-13': lazy(() => import('@/components/visualizations/lesson-13')),
  'lesson-14': lazy(() => import('@/components/visualizations/lesson-14')),
  'lesson-15': lazy(() => import('@/components/visualizations/lesson-15')),
  'lesson-16': lazy(() => import('@/components/visualizations/lesson-16')),
  'lesson-17': lazy(() => import('@/components/visualizations/lesson-17')),
  'lesson-18': lazy(() => import('@/components/visualizations/lesson-18')),
  'lesson-19': lazy(() => import('@/components/visualizations/lesson-19')),
}

function LessonVisualization({ slug, locale }: { slug: string; locale: string }) {
  const VizComponent = vizRegistry[slug]
  if (!VizComponent) return null
  const heading = locale === 'zh' ? '互动演示' : 'Interactive Demo'
  return (
    <div>
      <h2 className="font-mono text-xl font-semibold text-white mb-4">{heading}</h2>
      <Suspense fallback={
        <div className="min-h-[420px] animate-pulse rounded-xl bg-midnight-card border border-midnight-border" />
      }>
        <VizComponent locale={locale} />
      </Suspense>
    </div>
  )
}

// ── Content block renderer ────────────────────────────────────────────────────

async function ContentBlock({ section }: { section: ContentSection }) {
  if (section.callout) {
    const styles = {
      info:    { Icon: Info,          border: 'border-sky-500/30',   bg: 'bg-sky-500/8',   color: 'text-sky-400'   },
      tip:     { Icon: Lightbulb,     border: 'border-teal-500/30',  bg: 'bg-teal-500/8',  color: 'text-teal-400'  },
      warning: { Icon: AlertTriangle, border: 'border-amber-500/30', bg: 'bg-amber-500/8', color: 'text-amber-400' },
    }
    const s = styles[section.callout.type]
    return (
      <div className={`${s.bg} border ${s.border} rounded-lg p-4 flex gap-3`}>
        <s.Icon size={16} className={`${s.color} mt-0.5 shrink-0`} />
        <p className="text-slate-300 text-sm leading-relaxed">{section.callout.text}</p>
      </div>
    )
  }
  if (section.code) {
    // codeToTokens runs at build time (static export) — no runtime JS, no HTML injection
    const { tokens, bg, fg } = await codeToTokens(section.code.snippet, {
      lang: section.code.lang as BundledLanguage,
      theme: 'github-dark-default',
    })
    return (
      <div className="rounded-lg overflow-hidden border border-midnight-border max-w-full">
        <div className="flex items-center px-4 py-2 bg-slate-900/60 border-b border-midnight-border">
          <span className="text-slate-500 text-xs font-mono">{section.code.lang}</span>
        </div>
        <pre
          className="p-4 text-[13px] leading-6 whitespace-pre-wrap break-words font-mono overflow-x-hidden"
          style={{ backgroundColor: bg, color: fg }}
        >
          {tokens.map((line, li) => (
            <div key={li}>
              {line.length === 0
                ? '\n'
                : line.map((token, ti) => (
                    <span key={ti} style={{ color: token.color }}>{token.content}</span>
                  ))}
            </div>
          ))}
        </pre>
      </div>
    )
  }
  if (section.list) {
    return (
      <ul className="space-y-2 pl-1">
        {section.list.map((item, i) => (
          <li key={i} className="flex items-start gap-2.5 text-slate-300 text-sm leading-relaxed">
            <span className="w-1.5 h-1.5 rounded-full bg-teal-500 mt-2 shrink-0" />
            {item}
          </li>
        ))}
      </ul>
    )
  }
  return null
}

// ── Sidebar nav ───────────────────────────────────────────────────────────────

function SidebarNav({ lessons, currentSlug, locale }: {
  lessons: Lesson[]
  currentSlug: string
  locale: string
}) {
  return (
    <div className="space-y-5">
      {chapters.map(chapter => (
        <div key={chapter.id}>
          <p className="text-slate-600 text-xs uppercase tracking-wide mb-1.5">
            {chapter[locale as Locale].title}
          </p>
          <ul className="space-y-0.5">
            {chapter.lessons.map(l => (
              <li key={l.slug}>
                <Link
                  href={`/${locale}/${l.slug}`}
                  className={`block text-sm px-2.5 py-1.5 rounded-md transition-colors duration-150 cursor-pointer ${
                    l.slug === currentSlug
                      ? 'bg-teal-600/15 text-teal-300 border border-teal-700/30'
                      : 'text-slate-500 hover:text-slate-300 hover:bg-slate-800/40'
                  }`}
                >
                  <span className="text-slate-600 font-mono text-xs mr-1.5">{l.chapter}</span>
                  {l[locale as Locale].title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}

// ── What Changed table ────────────────────────────────────────────────────────

function WhatChangedTable({ data, locale }: { data: LessonLocale['whatChanged']; locale: string }) {
  if (!data) return null
  const headers = locale === 'zh'
    ? ['组件', '之前', '现在']
    : ['Component', 'Before', 'After']
  return (
    <div>
      <h2 className="font-mono text-xl font-semibold text-white mb-4">
        {locale === 'zh' ? `对比 ${data.from}` : `What Changed from ${data.from}`}
      </h2>
      <div className="rounded-lg border border-midnight-border overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-midnight-border bg-slate-900/40">
              {headers.map(h => (
                <th key={h} className="px-4 py-2.5 text-left text-xs font-mono text-slate-500 uppercase">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.rows.map((row, i) => (
              <tr key={i} className="border-b border-midnight-border/50 last:border-0">
                <td className="px-4 py-2.5 font-mono text-xs text-slate-400">{row.component}</td>
                <td className="px-4 py-2.5 text-slate-500 text-xs">{row.before}</td>
                <td className="px-4 py-2.5 text-teal-300 text-xs font-medium">{row.after}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ── Try It block ──────────────────────────────────────────────────────────────

function TryItBlock({ data, locale }: { data: LessonLocale['tryIt']; locale: string }) {
  if (!data) return null
  const heading = locale === 'zh' ? '动手试试' : 'Try It'
  return (
    <div>
      <h2 className="font-mono text-xl font-semibold text-white mb-4">{heading}</h2>
      {/* Command */}
      <div className="rounded-lg overflow-hidden border border-midnight-border mb-4">
        <div className="flex items-center gap-2 px-4 py-2 bg-slate-900/60 border-b border-midnight-border">
          <Terminal size={13} className="text-slate-500" />
          <span className="text-slate-500 text-xs font-mono">bash</span>
        </div>
        <pre className="p-4 bg-midnight-card overflow-x-auto">
          <code className="font-mono text-teal-300 text-[13px]">$ {data.command}</code>
        </pre>
      </div>
      {/* Prompts */}
      <ol className="space-y-2 pl-1">
        {data.prompts.map((prompt, i) => (
          <li key={i} className="flex items-start gap-3 text-slate-300 text-sm leading-relaxed">
            <span className="font-mono text-xs text-teal-600 mt-0.5 shrink-0 w-4">{i + 1}.</span>
            <span className="italic">&ldquo;{prompt}&rdquo;</span>
          </li>
        ))}
      </ol>
    </div>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default async function LessonPage({
  params,
}: {
  params: Promise<{ locale: string; lesson: string }>
}) {
  const { locale, lesson: slug } = await params
  const result = getLessonBySlug(slug)
  if (!result) notFound()

  const { lesson, chapter } = result
  const lessonData = lesson[locale as Locale]
  const chapterData = chapter[locale as Locale]
  const { prev, next } = getAdjacentLessons(slug)
  const dict = await getDictionary(locale as Locale)
  const l = dict.lesson

  const problemHeading = locale === 'zh' ? '问题' : 'Problem'
  const howItWorksHeading = locale === 'zh' ? '如何工作' : 'How It Works'

  return (
    <div className="pt-16 min-h-screen">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex gap-10">
          {/* Sidebar */}
          <aside className="hidden lg:block w-60 shrink-0">
            <div className="sticky top-24">
              <Link
                href={`/${locale}/curriculum`}
                className="inline-flex items-center gap-1.5 text-slate-500 hover:text-slate-300 text-sm mb-6 transition-colors duration-200 cursor-pointer"
              >
                <ArrowLeft size={14} />
                {l.backToOutline}
              </Link>
              <SidebarNav lessons={allLessons} currentSlug={slug} locale={locale} />
            </div>
          </aside>

          {/* Main */}
          <div className="flex-1 min-w-0">
            {/* Breadcrumb */}
            <div className="flex items-center gap-2 text-sm text-slate-500 mb-6">
              <Link href={`/${locale}/curriculum`} className="hover:text-slate-300 transition-colors cursor-pointer">
                {l.breadcrumbCurriculum}
              </Link>
              <ChevronRight size={13} />
              <span>{chapterData.title}</span>
              <ChevronRight size={13} />
              <span className="text-slate-300">{lessonData.title}</span>
            </div>

            {/* Lesson header */}
            <div className="mb-8 pb-8 border-b border-midnight-border">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`text-xs px-2 py-0.5 rounded-full border font-mono ${difficultyColor[lesson.difficulty]}`}>
                    {l.difficulty[lesson.difficulty]}
                  </span>
                  <span className="text-slate-600 font-mono text-xs">{lesson.chapter}</span>
                  <span className="flex items-center gap-1 text-slate-500 text-xs">
                    <Clock size={11} />
                    {lesson.duration}
                  </span>
                </div>
                {lesson.sourceFile && (
                  <a
                    href={`https://github.com/yai-dev/a101/blob/master/${lesson.sourceFile}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-200 transition-colors font-mono border border-midnight-border hover:border-slate-600 rounded-md px-2.5 py-1"
                  >
                    <Github size={12} />
                    {lesson.sourceFile.split('/').pop()}
                  </a>
                )}
              </div>
              <h1 className="font-mono text-3xl font-bold text-white mb-2">{lessonData.title}</h1>
              <p className="text-slate-400 text-base">{lessonData.subtitle}</p>
            </div>

            {/* Content */}
            <div className="space-y-8">
              {/* Key Insight */}
              {lessonData.keyInsight && (
                <blockquote className="border-l-2 border-teal-500 pl-4 py-1">
                  <p className="text-slate-400 text-[15px] italic leading-relaxed">{lessonData.keyInsight}</p>
                </blockquote>
              )}

              {/* Problem */}
              {lessonData.problem && (
                <div>
                  <h2 className="font-mono text-xl font-semibold text-white mb-4">{problemHeading}</h2>
                  <p className="text-slate-300 leading-relaxed text-[15px]">{lessonData.problem}</p>
                </div>
              )}

              {/* Viz slot — after problem, before how-it-works */}
              <LessonVisualization slug={slug} locale={locale} />

              {/* How It Works */}
              {lessonData.sections.length > 0 && (
                <div className="space-y-6">
                  <h2 className="font-mono text-xl font-semibold text-white">{howItWorksHeading}</h2>
                  {lessonData.sections.map((section, i) => (
                    <div key={i}>
                      {section.title && (
                        <h3 className="font-mono text-base font-semibold text-slate-200 mb-3">{section.title}</h3>
                      )}
                      {section.body && (
                        <p className="text-slate-300 leading-relaxed text-[15px] mb-3">{section.body}</p>
                      )}
                      <ContentBlock section={section} />
                    </div>
                  ))}
                </div>
              )}

              {/* What Changed */}
              <WhatChangedTable data={lessonData.whatChanged} locale={locale} />

              {/* Try It */}
              <TryItBlock data={lessonData.tryIt} locale={locale} />

              {/* Build It */}
              {lessonData.implementationSteps && lessonData.implementationSteps.length > 0 && (
                <div>
                  <h2 className="font-mono text-xl font-semibold text-white mb-6">
                    {locale === 'zh' ? '动手构建' : 'Build It'}
                  </h2>
                  <div className="space-y-0">
                    {lessonData.implementationSteps.map((step, i) => (
                      <div key={i} className="flex gap-4">
                        {/* Step number column */}
                        <div className="flex flex-col items-center">
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-teal-700/50 bg-teal-900/20 font-mono text-xs font-bold text-teal-400">
                            {i + 1}
                          </div>
                          {i < lessonData.implementationSteps!.length - 1 && (
                            <div className="mt-1 w-px flex-1 bg-gradient-to-b from-teal-800/40 to-transparent min-h-[2rem]" />
                          )}
                        </div>
                        {/* Step content */}
                        <div className={`pb-6 ${i < lessonData.implementationSteps!.length - 1 ? '' : ''}`}>
                          {step.title && (
                            <h3 className="font-mono text-sm font-semibold text-slate-200 mb-2 mt-1">{step.title}</h3>
                          )}
                          {step.body && (
                            <p className="text-slate-400 text-sm leading-relaxed mb-3">{step.body}</p>
                          )}
                          <ContentBlock section={step} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Prev / Next */}
            <div className="mt-16 pt-8 border-t border-midnight-border grid sm:grid-cols-2 gap-4">
              {prev ? (
                <Link
                  href={`/${locale}/${prev.slug}`}
                  className="flex items-start gap-3 p-4 bg-midnight-card border border-midnight-border rounded-xl hover:border-slate-600 transition-colors duration-200 cursor-pointer group"
                >
                  <ChevronLeft size={18} className="text-slate-500 group-hover:text-white mt-0.5 shrink-0 transition-colors" />
                  <div>
                    <p className="text-slate-500 text-xs mb-0.5">{l.prevLesson}</p>
                    <p className="text-slate-300 group-hover:text-white text-sm font-medium transition-colors">
                      {prev[locale as Locale].title}
                    </p>
                  </div>
                </Link>
              ) : (
                <div />
              )}
              {next ? (
                <Link
                  href={`/${locale}/${next.slug}`}
                  className="flex items-start justify-end gap-3 p-4 bg-midnight-card border border-midnight-border rounded-xl hover:border-slate-600 transition-colors duration-200 cursor-pointer group text-right"
                >
                  <div>
                    <p className="text-slate-500 text-xs mb-0.5">{l.nextLesson}</p>
                    <p className="text-slate-300 group-hover:text-white text-sm font-medium transition-colors">
                      {next[locale as Locale].title}
                    </p>
                  </div>
                  <ChevronRight size={18} className="text-slate-500 group-hover:text-white mt-0.5 shrink-0 transition-colors" />
                </Link>
              ) : (
                <Link
                  href={`/${locale}/curriculum`}
                  className="flex items-center justify-center gap-2 p-4 bg-teal-600/10 border border-teal-700/30 rounded-xl hover:bg-teal-600/20 transition-colors duration-200 cursor-pointer text-teal-400 col-start-2"
                >
                  {l.courseComplete}
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
