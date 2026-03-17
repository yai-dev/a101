'use client'

import { useState, Suspense, lazy } from 'react'
import { Code2, Microscope } from 'lucide-react'

const deepDiveRegistry: Record<
  string,
  React.LazyExoticComponent<React.ComponentType<{ locale?: string }>>
> = {
  'lesson-01': lazy(() => import('@/components/deep-dive/lesson-01')),
  'lesson-02': lazy(() => import('@/components/deep-dive/lesson-02')),
  'lesson-03': lazy(() => import('@/components/deep-dive/lesson-03')),
  'lesson-04': lazy(() => import('@/components/deep-dive/lesson-04')),
  'lesson-05': lazy(() => import('@/components/deep-dive/lesson-05')),
  'lesson-06': lazy(() => import('@/components/deep-dive/lesson-06')),
  'lesson-07': lazy(() => import('@/components/deep-dive/lesson-07')),
  'lesson-08': lazy(() => import('@/components/deep-dive/lesson-08')),
  'lesson-09': lazy(() => import('@/components/deep-dive/lesson-09')),
  'lesson-11': lazy(() => import('@/components/deep-dive/lesson-11')),
  'lesson-12': lazy(() => import('@/components/deep-dive/lesson-12')),
  'lesson-13': lazy(() => import('@/components/deep-dive/lesson-13')),
  'lesson-14': lazy(() => import('@/components/deep-dive/lesson-14')),
  'lesson-15': lazy(() => import('@/components/deep-dive/lesson-15')),
  'lesson-16': lazy(() => import('@/components/deep-dive/lesson-16')),
}

export interface SourceToken {
  content: string
  color?: string
}

interface LessonTabsProps {
  sourceTokens: SourceToken[][] | null
  sourceBg: string | null
  sourceFg: string | null
  sourceFile: string | null
  slug: string
  locale: string
}

export function LessonTabs({
  sourceTokens,
  sourceBg,
  sourceFg,
  sourceFile,
  slug,
  locale,
}: LessonTabsProps) {
  const hasSource = !!sourceTokens
  const DeepDiveComponent = deepDiveRegistry[slug]
  const hasDeepDive = !!DeepDiveComponent

  const [activeTab, setActiveTab] = useState<'source' | 'deep-dive'>(
    hasSource ? 'source' : 'deep-dive',
  )

  if (!hasSource && !hasDeepDive) return null

  const tabs = [
    ...(hasSource
      ? [{ id: 'source' as const, label: locale === 'zh' ? '源代码' : 'Source Code', Icon: Code2 }]
      : []),
    ...(hasDeepDive
      ? [
          {
            id: 'deep-dive' as const,
            label: locale === 'zh' ? '深入探索' : 'Deep Dive',
            Icon: Microscope,
          },
        ]
      : []),
  ]

  return (
    <div>
      <div className="flex gap-1 border-b border-midnight-border mb-6">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-mono transition-colors relative ${
              activeTab === tab.id ? 'text-teal-300' : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            <tab.Icon size={14} />
            {tab.label}
            {activeTab === tab.id && (
              <span className="absolute bottom-0 left-0 right-0 h-px bg-teal-400" />
            )}
          </button>
        ))}
      </div>

      {activeTab === 'source' && hasSource && sourceTokens && (
        <div>
          {sourceFile && (
            <div className="text-xs text-slate-500 font-mono mb-3">{sourceFile}</div>
          )}
          <div className="rounded-lg overflow-hidden border border-midnight-border">
            <pre
              className="p-4 text-[13px] leading-6 font-mono overflow-x-auto"
              style={{ backgroundColor: sourceBg ?? undefined, color: sourceFg ?? undefined }}
            >
              {sourceTokens.map((line, li) => (
                <div key={li}>
                  {line.length === 0
                    ? '\n'
                    : line.map((token, ti) => (
                        <span key={ti} style={{ color: token.color }}>
                          {token.content}
                        </span>
                      ))}
                </div>
              ))}
            </pre>
          </div>
        </div>
      )}

      {activeTab === 'deep-dive' && hasDeepDive && (
        <Suspense
          fallback={
            <div className="min-h-[420px] animate-pulse rounded-xl bg-midnight-card border border-midnight-border" />
          }
        >
          <DeepDiveComponent locale={locale} />
        </Suspense>
      )}
    </div>
  )
}

export { deepDiveRegistry }
