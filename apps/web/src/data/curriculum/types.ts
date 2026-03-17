export type Difficulty = 'beginner' | 'intermediate' | 'advanced'

export interface ContentSection {
  title?: string
  body?: string
  code?: { lang: string; snippet: string }
  list?: string[]
  callout?: { type: 'info' | 'tip' | 'warning'; text: string }
}

export interface WhatChangedRow {
  component: string
  before: string
  after: string
}

export interface LessonLocale {
  title: string
  subtitle: string
  keyInsight: string
  description: string
  problem: string
  sections: ContentSection[]
  whatChanged?: {
    from: string
    rows: WhatChangedRow[]
  }
  tryIt?: {
    command: string
    prompts: string[]
  }
  implementationSteps?: ContentSection[]
}

export interface Lesson {
  slug: string
  index: number
  chapter: string
  chapterIndex: number
  difficulty: Difficulty
  duration: string
  sourceFile?: string
  en: LessonLocale
  zh: LessonLocale
}

export interface Chapter {
  id: string
  number: number
  en: { title: string; subtitle: string; description: string }
  zh: { title: string; subtitle: string; description: string }
  lessons: Lesson[]
}
