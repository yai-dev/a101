import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { allLessons } from './index'
import type { Locale } from '@/i18n'
import type { WhatChangedRow } from './types'

export interface LessonSource {
  slug: string
  chapter: string
  title: { en: string; zh: string }
  sourceFile: string
  source: string
  tools: string[]
  concepts: string[]
  whatChanged?: {
    en: { from: string; rows: WhatChangedRow[] }
    zh: { from: string; rows: WhatChangedRow[] }
  }
}

const REPO_ROOT = resolve(process.cwd(), '../../')

function extractToolNames(source: string): string[] {
  const matches = [...source.matchAll(/name:\s*['"]([a-z_]+)['"]/g)]
  const names = matches.map(m => m[1])
  return [...new Set(names)]
}

function extractConcepts(source: string): string[] {
  const concepts: string[] = []
  for (const m of source.matchAll(/\bclass\s+(\w+)/g)) {
    concepts.push(m[1])
  }
  const fnPattern = /function\s+(create\w+|spawn\w+|autoCompact|microCompact|handleJobSubprocess|promptFollowUp|createSteeringQueue|identityBlock|findAvailableTasks|acquireTask)\b/g
  for (const m of source.matchAll(fnPattern)) {
    if (!concepts.includes(m[1])) concepts.push(m[1])
  }
  return concepts
}

export const lessonSources: LessonSource[] = allLessons
  .filter(l => l.sourceFile)
  .map(l => {
    const filePath = resolve(REPO_ROOT, l.sourceFile!)
    let source: string
    try {
      source = readFileSync(filePath, 'utf-8')
    } catch {
      source = `// File not found: ${l.sourceFile}`
    }
    return {
      slug: l.slug,
      chapter: l.chapter,
      title: { en: l.en.title, zh: l.zh.title },
      sourceFile: l.sourceFile!,
      source,
      tools: extractToolNames(source),
      concepts: extractConcepts(source),
      whatChanged:
        l.en.whatChanged && l.zh.whatChanged
          ? { en: l.en.whatChanged, zh: l.zh.whatChanged }
          : undefined,
    }
  })

export function getLessonTitle(slug: string, locale: Locale): string {
  const src = lessonSources.find(s => s.slug === slug)
  if (!src) return slug
  return `${src.chapter} ${src.title[locale]}`
}
