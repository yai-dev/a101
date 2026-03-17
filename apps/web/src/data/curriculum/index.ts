export type { Difficulty, ContentSection, WhatChangedRow, LessonLocale, Lesson, Chapter } from './types'

import { chapter0 } from './chapter-0'
import { chapter1 } from './chapter-1'
import { chapter2 } from './chapter-2'
import { chapter3 } from './chapter-3'
import { chapter4 } from './chapter-4'
import { chapter5 } from './chapter-5'
import { chapter6 } from './chapter-6'
import { chapter7 } from './chapter-7'
import type { Lesson, Chapter } from './types'

export const chapters: Chapter[] = [chapter0, chapter1, chapter2, chapter3, chapter4, chapter5, chapter6, chapter7]

export const allLessons: Lesson[] = chapters.flatMap(c => c.lessons)

export const totalDurationMinutes = allLessons.reduce((acc, l) => {
  const m = parseInt(l.duration, 10)
  return acc + (Number.isNaN(m) ? 0 : m)
}, 0)

export function getLessonBySlug(slug: string): { lesson: Lesson; chapter: Chapter } | null {
  for (const chapter of chapters) {
    const lesson = chapter.lessons.find(l => l.slug === slug)
    if (lesson) return { lesson, chapter }
  }
  return null
}

export function getAdjacentLessons(slug: string): { prev: Lesson | null; next: Lesson | null } {
  const idx = allLessons.findIndex(l => l.slug === slug)
  return {
    prev: idx > 0 ? allLessons[idx - 1] : null,
    next: idx < allLessons.length - 1 ? allLessons[idx + 1] : null,
  }
}

export const difficultyColor: Record<string, string> = {
  beginner: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20',
  intermediate: 'text-amber-400 bg-amber-400/10 border-amber-400/20',
  advanced: 'text-rose-400 bg-rose-400/10 border-rose-400/20',
}
