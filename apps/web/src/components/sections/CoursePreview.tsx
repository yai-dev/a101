import Link from 'next/link'
import { ArrowRight, Clock, BookOpen } from 'lucide-react'
import { chapters } from '@/data/curriculum'
import type { Dictionary, Locale } from '@/i18n'

interface CoursePreviewProps {
  dict: Dictionary['coursePreview']
  locale: Locale
}

export default function CoursePreview({ dict, locale }: CoursePreviewProps) {
  const previewChapters = chapters.slice(0, 3)
  const remaining = chapters.length - previewChapters.length

  return (
    <section className="py-24">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
          <div>
            <p className="font-mono text-teal-400 text-sm mb-3">{dict.badge}</p>
            <h2 className="text-3xl sm:text-4xl font-bold text-white font-mono">{dict.title}</h2>
          </div>
          <Link
            href={`/${locale}/curriculum`}
            className="inline-flex items-center gap-1.5 text-teal-400 hover:text-teal-300 text-sm font-medium transition-colors duration-200 cursor-pointer shrink-0"
          >
            {dict.viewAll}
            <ArrowRight size={15} />
          </Link>
        </div>

        {/* Chapter cards */}
        <div className="space-y-4 mb-10">
          {previewChapters.map((chapter, index) => {
            const chapterData = chapter[locale]
            return (
              <div
                key={chapter.id}
                className="bg-midnight-card border border-midnight-border rounded-xl p-6 hover:border-slate-700 transition-colors duration-200"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-4 min-w-0">
                    {/* Chapter number */}
                    <div className="w-9 h-9 rounded-lg bg-midnight border border-midnight-border flex items-center justify-center shrink-0">
                      <span className="font-mono text-sm font-bold text-slate-500">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                    </div>

                    {/* Chapter info */}
                    <div className="min-w-0">
                      <h3 className="text-white font-mono font-semibold mb-1">
                        {chapterData.title}
                      </h3>
                      <p className="text-slate-400 text-sm">{chapterData.subtitle}</p>
                    </div>
                  </div>

                  {/* Meta */}
                  <div className="flex flex-col items-end gap-2 shrink-0 text-xs text-slate-500">
                    <div className="flex items-center gap-1">
                      <BookOpen size={12} />
                      <span>
                        {chapter.lessons.length} {dict.lessonsUnit}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Clock size={12} />
                      <span>
                        {chapter.lessons.reduce((acc, l) => acc + parseInt(l.duration), 0)} min
                      </span>
                    </div>
                  </div>
                </div>

                {/* Lesson previews */}
                <div className="mt-4 pt-4 border-t border-midnight-border flex flex-wrap gap-2">
                  {chapter.lessons.map(lesson => (
                    <Link
                      key={lesson.slug}
                      href={`/${locale}/${lesson.slug}`}
                      className="text-xs text-slate-500 hover:text-teal-400 bg-midnight px-3 py-1.5 rounded-md border border-midnight-border hover:border-teal-800 transition-all duration-200 cursor-pointer"
                    >
                      {lesson[locale].title}
                    </Link>
                  ))}
                </div>
              </div>
            )
          })}
        </div>

        {/* More chapters hint */}
        <div className="text-center">
          <p className="text-slate-500 text-sm mb-4">
            {remaining} {dict.moreLabel}
          </p>
          <Link
            href={`/${locale}/curriculum`}
            className="inline-flex items-center gap-2 bg-teal-600 hover:bg-teal-500 text-white px-6 py-2.5 rounded-lg font-medium text-sm transition-colors duration-200 cursor-pointer"
          >
            {dict.cta}
            <ArrowRight size={15} />
          </Link>
        </div>
      </div>
    </section>
  )
}
