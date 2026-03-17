'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ChevronDown, ChevronRight, Clock, BookOpen, PlayCircle } from 'lucide-react'
import { chapters, allLessons, totalDurationMinutes, difficultyColor } from '@/data/curriculum'
import type { Dictionary, Locale } from '@/i18n'

interface Props {
  dict: Dictionary
  locale: Locale
}

export default function CurriculumClient({ dict, locale }: Props) {
  const cur = dict.curriculum
  const [openChapters, setOpenChapters] = useState<Set<string>>(new Set(['chapter-0']))

  const toggle = (id: string) => {
    setOpenChapters(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <div className="pt-16 min-h-screen">
      {/* Header */}
      <div className="bg-midnight-card border-b border-midnight-border">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <p className="font-mono text-teal-400 text-sm mb-3">{cur.badge}</p>
          <h1 className="font-mono text-4xl font-bold text-white mb-4">{cur.title}</h1>
          <p className="text-slate-400 text-lg leading-relaxed max-w-2xl">{cur.description}</p>
          <div className="flex flex-wrap gap-6 mt-8 pt-8 border-t border-midnight-border">
            {[
              { icon: BookOpen, label: `${chapters.length} ${cur.statsChapters}` },
              { icon: PlayCircle, label: `${allLessons.length} ${cur.statsLessons}` },
              { icon: Clock, label: locale === 'zh' ? `约 ${Math.round(totalDurationMinutes / 60)} 小时` : `~${Math.round(totalDurationMinutes / 60)} hours` },
            ].map(({ icon: Icon, label }) => (
              <div key={label} className="flex items-center gap-2 text-slate-400 text-sm">
                <Icon size={15} className="text-teal-500" />
                {label}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Chapters */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-4">
        {chapters.map(chapter => {
          const isOpen = openChapters.has(chapter.id)
          const chapterData = chapter[locale]
          const chapterLessons = chapter.lessons
          const totalDuration = chapterLessons.reduce((acc, l) => acc + (parseInt(l.duration) || 0), 0)

          return (
            <div
              key={chapter.id}
              id={chapter.id}
              className="bg-midnight-card border border-midnight-border rounded-xl overflow-hidden"
            >
              <button
                onClick={() => toggle(chapter.id)}
                className="w-full flex items-center gap-4 p-6 text-left hover:bg-slate-800/30 transition-colors duration-200 cursor-pointer"
              >
                <div className="w-10 h-10 rounded-lg bg-midnight border border-midnight-border flex items-center justify-center shrink-0">
                  <span className="font-mono text-sm font-bold text-slate-400">
                    {String(chapter.number).padStart(2, '0')}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <h2 className="font-mono text-white font-semibold text-lg leading-snug">
                    {chapterData.title}
                  </h2>
                  <p className="text-slate-500 text-sm mt-0.5">{chapterData.subtitle}</p>
                </div>
                <div className="hidden sm:flex items-center gap-3 text-slate-500 text-xs shrink-0">
                  <span className="flex items-center gap-1">
                    <BookOpen size={11} />
                    {chapterLessons.length} {cur.lessonsLabel}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock size={11} />~{totalDuration} min
                  </span>
                </div>
                {isOpen ? (
                  <ChevronDown size={18} className="text-slate-400 shrink-0" />
                ) : (
                  <ChevronRight size={18} className="text-slate-400 shrink-0" />
                )}
              </button>

              {isOpen && (
                <div className="border-t border-midnight-border">
                  <div className="px-6 py-4 bg-midnight/40">
                    <p className="text-slate-400 text-sm leading-relaxed">{chapterData.description}</p>
                  </div>
                  <div className="divide-y divide-midnight-border">
                    {chapterLessons.map((lesson, li) => {
                      const lessonData = lesson[locale]
                      const isComingSoon = lesson.duration === 'coming soon'
                      const inner = (
                        <>
                          <div className={`w-7 h-7 rounded-md bg-midnight border border-midnight-border flex items-center justify-center shrink-0 font-mono text-xs ${isComingSoon ? 'text-slate-600' : 'text-slate-500 group-hover:border-teal-800 group-hover:text-teal-400 transition-colors duration-200'}`}>
                            {li + 1}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className={`text-sm font-medium ${isComingSoon ? 'text-slate-600' : 'text-slate-300 group-hover:text-white transition-colors duration-200'}`}>
                              {lesson.chapter} {lessonData.title}
                            </p>
                            <p className="text-slate-600 text-xs mt-0.5 truncate">
                              {lessonData.description}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {isComingSoon ? (
                              <span className="text-xs px-2 py-0.5 rounded-full border font-mono text-slate-500 bg-slate-800/50 border-slate-700">
                                {locale === 'zh' ? '即将上线' : 'coming soon'}
                              </span>
                            ) : (
                              <>
                                <span
                                  className={`text-xs px-2 py-0.5 rounded-full border font-mono ${difficultyColor[lesson.difficulty]}`}
                                >
                                  {cur.difficulty[lesson.difficulty]}
                                </span>
                                <span className="text-slate-500 text-xs flex items-center gap-1">
                                  <Clock size={10} />
                                  {lesson.duration}
                                </span>
                              </>
                            )}
                          </div>
                        </>
                      )
                      return isComingSoon ? (
                        <div
                          key={lesson.slug}
                          className="flex items-center gap-4 px-6 py-4 opacity-60 cursor-default"
                        >
                          {inner}
                        </div>
                      ) : (
                        <Link
                          key={lesson.slug}
                          href={`/${locale}/${lesson.slug}`}
                          className="flex items-center gap-4 px-6 py-4 hover:bg-slate-800/20 transition-colors duration-200 cursor-pointer group"
                        >
                          {inner}
                        </Link>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* CTA */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div className="bg-teal-900/20 border border-teal-800/40 rounded-xl p-8 text-center">
          <h3 className="font-mono text-white text-xl font-semibold mb-3">{cur.readyTitle}</h3>
          <p className="text-slate-400 text-sm mb-6">{cur.readyDescription}</p>
          <Link
            href={`/${locale}/${chapters[0].lessons[0].slug}`}
            className="inline-flex items-center gap-2 bg-teal-600 hover:bg-teal-500 text-white px-6 py-3 rounded-lg font-medium transition-colors duration-200 cursor-pointer"
          >
            <PlayCircle size={16} />
            {cur.readyButton}
          </Link>
        </div>
      </div>
    </div>
  )
}
