'use client'

import { useState, useMemo, useCallback, useEffect, Suspense } from 'react'
import Link from 'next/link'
import { useSearchParams, useRouter, usePathname } from 'next/navigation'
import {
  ArrowLeft,
  ChevronDown,
  GitCompareArrows,
  Plus,
  Minus,
  Equal,
  Wrench,
  Puzzle,
  ArrowRightLeft,
} from 'lucide-react'
import { createTwoFilesPatch } from 'diff'
import type { Dictionary, Locale } from '@/i18n'
import type { WhatChangedRow } from '@/data/curriculum/types'

/* ── types ─────────────────────────────────────── */

interface Source {
  slug: string
  chapter: string
  title: string
  sourceFile: string
  source: string
  tools: string[]
  concepts: string[]
  whatChanged?: { from: string; rows: WhatChangedRow[] }
}

interface Props {
  dict: Dictionary
  locale: Locale
  sources: Source[]
}

/* ── diff helpers ──────────────────────────────── */

type DiffLine = {
  type: 'add' | 'del' | 'ctx' | 'hunk'
  content: string
  oldNum?: number
  newNum?: number
}

function parseDiffLines(patch: string): DiffLine[] {
  const lines = patch.split('\n')
  const result: DiffLine[] = []
  let oldLine = 0
  let newLine = 0

  for (const line of lines) {
    if (line.startsWith('@@')) {
      const matchOld = line.match(/@@ -(\d+)/)
      const matchNew = line.match(/\+(\d+)/)
      oldLine = matchOld ? parseInt(matchOld[1], 10) - 1 : 0
      newLine = matchNew ? parseInt(matchNew[1], 10) - 1 : 0
      result.push({ type: 'hunk', content: line })
    } else if (line.startsWith('+')) {
      newLine++
      result.push({ type: 'add', content: line.slice(1), newNum: newLine })
    } else if (line.startsWith('-')) {
      oldLine++
      result.push({ type: 'del', content: line.slice(1), oldNum: oldLine })
    } else if (line.startsWith(' ')) {
      oldLine++
      newLine++
      result.push({ type: 'ctx', content: line.slice(1), oldNum: oldLine, newNum: newLine })
    }
  }
  return result
}

function diffSets(fromArr: string[], toArr: string[]) {
  const fromSet = new Set(fromArr)
  const toSet = new Set(toArr)
  return {
    added: toArr.filter(x => !fromSet.has(x)),
    kept: toArr.filter(x => fromSet.has(x)),
    removed: fromArr.filter(x => !toSet.has(x)),
  }
}

/* ── sub-components ────────────────────────────── */

function LessonSelector({
  label,
  value,
  onChange,
  sources,
}: {
  label: string
  value: string
  onChange: (slug: string) => void
  sources: Source[]
}) {
  return (
    <div className="flex-1 min-w-0">
      <label className="block text-slate-500 text-xs font-mono mb-1.5 uppercase tracking-wide">
        {label}
      </label>
      <div className="relative">
        <select
          value={value}
          onChange={e => onChange(e.target.value)}
          className="w-full appearance-none bg-midnight-card border border-midnight-border rounded-lg px-3 py-2.5 text-sm text-slate-200 font-mono cursor-pointer hover:border-slate-600 transition-colors duration-200 focus:outline-none focus:border-teal-700 pr-8"
        >
          {sources.map(s => (
            <option key={s.slug} value={s.slug}>
              {s.chapter} {s.title}
            </option>
          ))}
        </select>
        <ChevronDown
          size={14}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none"
        />
      </div>
    </div>
  )
}

function Badge({
  label,
  variant,
}: {
  label: string
  variant: 'added' | 'kept' | 'removed'
}) {
  const styles = {
    added: 'bg-emerald-900/40 text-emerald-300 border-emerald-800/50',
    kept: 'bg-slate-800/40 text-slate-400 border-slate-700/50',
    removed: 'bg-rose-900/40 text-rose-300 border-rose-800/50',
  }
  return (
    <span
      className={`inline-block px-2 py-0.5 rounded text-xs font-mono border ${styles[variant]}`}
    >
      {label}
    </span>
  )
}

function TagList({
  title,
  icon,
  added,
  kept,
  removed,
  labels,
}: {
  title: string
  icon: React.ReactNode
  added: string[]
  kept: string[]
  removed: string[]
  labels: { new: string; kept: string; removed: string }
}) {
  const empty = added.length === 0 && kept.length === 0 && removed.length === 0
  return (
    <div>
      <h4 className="flex items-center gap-2 text-sm font-semibold text-slate-300 mb-3">
        {icon}
        {title}
      </h4>
      {empty ? (
        <p className="text-slate-600 text-xs font-mono italic">—</p>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {added.map(n => (
            <Badge key={`a-${n}`} label={`+ ${n}`} variant="added" />
          ))}
          {removed.map(n => (
            <Badge key={`r-${n}`} label={`- ${n}`} variant="removed" />
          ))}
          {kept.map(n => (
            <Badge key={`k-${n}`} label={n} variant="kept" />
          ))}
        </div>
      )}
      {(added.length > 0 || removed.length > 0 || kept.length > 0) && (
        <div className="flex gap-4 mt-2 text-[11px] font-mono text-slate-600">
          {added.length > 0 && (
            <span>
              <span className="text-emerald-500">{added.length}</span> {labels.new}
            </span>
          )}
          {removed.length > 0 && (
            <span>
              <span className="text-rose-500">{removed.length}</span> {labels.removed}
            </span>
          )}
          {kept.length > 0 && (
            <span>
              <span className="text-slate-500">{kept.length}</span> {labels.kept}
            </span>
          )}
        </div>
      )}
    </div>
  )
}

function WhatChangedTable({
  rows,
  labels,
}: {
  rows: WhatChangedRow[]
  labels: { component: string; before: string; after: string }
}) {
  return (
    <div className="overflow-x-auto rounded-lg border border-midnight-border">
      <table className="w-full text-xs font-mono">
        <thead>
          <tr className="bg-slate-900/60 text-slate-500">
            <th className="text-left px-3 py-2 font-medium">{labels.component}</th>
            <th className="text-left px-3 py-2 font-medium">{labels.before}</th>
            <th className="text-left px-3 py-2 font-medium">{labels.after}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr
              key={i}
              className="border-t border-midnight-border hover:bg-slate-800/30 transition-colors"
            >
              <td className="px-3 py-2 text-slate-300 font-semibold">{r.component}</td>
              <td className="px-3 py-2 text-slate-500">{r.before || '—'}</td>
              <td className="px-3 py-2 text-teal-400">{r.after}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function FeaturePanel({
  from,
  to,
  dict,
}: {
  from: Source
  to: Source
  dict: Dictionary
}) {
  const c = dict.compare

  const toolsDiff = useMemo(() => diffSets(from.tools, to.tools), [from.tools, to.tools])
  const conceptsDiff = useMemo(
    () => diffSets(from.concepts, to.concepts),
    [from.concepts, to.concepts],
  )

  return (
    <div className="space-y-6">
      {/* whatChanged */}
      <div>
        <h4 className="flex items-center gap-2 text-sm font-semibold text-slate-300 mb-3">
          <ArrowRightLeft size={14} className="text-amber-400" />
          {c.whatChangedTitle}
        </h4>
        {to.whatChanged ? (
          <WhatChangedTable
            rows={to.whatChanged.rows}
            labels={{
              component: c.whatChangedComponent,
              before: c.whatChangedBefore,
              after: c.whatChangedAfter,
            }}
          />
        ) : (
          <p className="text-slate-600 text-xs font-mono italic">{c.whatChangedNone}</p>
        )}
      </div>

      {/* tools */}
      <TagList
        title={c.toolsTitle}
        icon={<Wrench size={14} className="text-sky-400" />}
        added={toolsDiff.added}
        kept={toolsDiff.kept}
        removed={toolsDiff.removed}
        labels={{ new: c.toolsNew, kept: c.toolsKept, removed: c.toolsRemoved }}
      />

      {/* concepts */}
      <TagList
        title={c.conceptsTitle}
        icon={<Puzzle size={14} className="text-violet-400" />}
        added={conceptsDiff.added}
        kept={conceptsDiff.kept}
        removed={conceptsDiff.removed}
        labels={{ new: c.conceptsNew, kept: c.conceptsKept, removed: c.conceptsRemoved }}
      />
    </div>
  )
}

function DiffView({
  fromSource,
  toSource,
  dict,
}: {
  fromSource: Source
  toSource: Source
  dict: Dictionary
}) {
  const c = dict.compare

  const { lines, stats } = useMemo(() => {
    const patch = createTwoFilesPatch(
      fromSource.sourceFile,
      toSource.sourceFile,
      fromSource.source,
      toSource.source,
      undefined,
      undefined,
      { context: 3 },
    )
    const diffLines = parseDiffLines(patch)
    const added = diffLines.filter(l => l.type === 'add').length
    const removed = diffLines.filter(l => l.type === 'del').length
    return { lines: diffLines, stats: { added, removed } }
  }, [fromSource, toSource])

  return (
    <div>
      <div className="flex items-center gap-4 mb-4 px-1">
        <span className="flex items-center gap-1.5 text-sm font-mono">
          <Plus size={14} className="text-emerald-400" />
          <span className="text-emerald-400">{stats.added}</span>
          <span className="text-slate-500">{c.linesAdded}</span>
        </span>
        <span className="flex items-center gap-1.5 text-sm font-mono">
          <Minus size={14} className="text-rose-400" />
          <span className="text-rose-400">{stats.removed}</span>
          <span className="text-slate-500">{c.linesRemoved}</span>
        </span>
        <span className="flex items-center gap-1.5 text-sm font-mono">
          <Equal size={14} className="text-slate-500" />
          <span className="text-slate-400">{lines.filter(l => l.type === 'ctx').length}</span>
          <span className="text-slate-500">{c.linesUnchanged}</span>
        </span>
      </div>

      <div className="rounded-xl border border-midnight-border overflow-hidden">
        <div className="flex items-center gap-3 px-4 py-2.5 bg-slate-900/60 border-b border-midnight-border">
          <span className="text-slate-500 text-xs font-mono">{fromSource.sourceFile}</span>
          <span className="text-slate-600">&rarr;</span>
          <span className="text-slate-400 text-xs font-mono">{toSource.sourceFile}</span>
        </div>
        <div className="overflow-x-auto">
          <pre className="text-[13px] leading-6 font-mono">
            {lines.map((line, i) => {
              if (line.type === 'hunk') {
                return (
                  <div
                    key={i}
                    className="bg-sky-900/15 text-sky-400/70 px-4 py-0.5 text-xs select-none border-y border-sky-900/20"
                  >
                    {line.content}
                  </div>
                )
              }
              const bg =
                line.type === 'add'
                  ? 'bg-emerald-900/15'
                  : line.type === 'del'
                    ? 'bg-rose-900/15'
                    : ''
              const textColor =
                line.type === 'add'
                  ? 'text-emerald-300'
                  : line.type === 'del'
                    ? 'text-rose-300'
                    : 'text-slate-400'
              const prefix = line.type === 'add' ? '+' : line.type === 'del' ? '-' : ' '
              const numColor = line.type === 'ctx' ? 'text-slate-600' : 'text-slate-500'
              return (
                <div
                  key={i}
                  className={`flex ${bg} hover:brightness-125 transition-[filter] duration-100`}
                >
                  <span
                    className={`w-12 shrink-0 text-right pr-2 select-none ${numColor} text-xs leading-6`}
                  >
                    {line.oldNum ?? ''}
                  </span>
                  <span
                    className={`w-12 shrink-0 text-right pr-3 select-none ${numColor} text-xs leading-6 border-r border-midnight-border`}
                  >
                    {line.newNum ?? ''}
                  </span>
                  <span className={`pl-2 pr-4 whitespace-pre ${textColor}`}>
                    <span className="select-none opacity-60 mr-1">{prefix}</span>
                    {line.content}
                  </span>
                </div>
              )
            })}
          </pre>
        </div>
      </div>
    </div>
  )
}

/* ── main layout ──────────────────────────────── */

function CompareInner({ dict, locale, sources }: Props) {
  const c = dict.compare
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()

  const initialFrom = searchParams.get('from') ?? (sources.length > 1 ? sources[0].slug : '')
  const initialTo = searchParams.get('to') ?? (sources.length > 1 ? sources[1].slug : '')

  const [fromSlug, setFromSlug] = useState(initialFrom)
  const [toSlug, setToSlug] = useState(initialTo)

  const fromSource = sources.find(s => s.slug === fromSlug) ?? sources[0]
  const toSource = sources.find(s => s.slug === toSlug) ?? sources[1]

  const updateParams = useCallback(
    (from: string, to: string) => {
      const params = new URLSearchParams()
      params.set('from', from)
      params.set('to', to)
      router.replace(`${pathname}?${params.toString()}`, { scroll: false })
    },
    [router, pathname],
  )

  useEffect(() => {
    updateParams(fromSlug, toSlug)
  }, [fromSlug, toSlug, updateParams])

  const handleSwap = () => {
    setFromSlug(toSlug)
    setToSlug(fromSlug)
  }

  const isSame = fromSlug === toSlug

  return (
    <div className="pt-16 min-h-screen">
      {/* Header */}
      <div className="bg-midnight-card border-b border-midnight-border">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <Link
            href={`/${locale}/curriculum`}
            className="inline-flex items-center gap-1.5 text-slate-500 hover:text-slate-300 text-sm mb-4 transition-colors duration-200 cursor-pointer"
          >
            <ArrowLeft size={14} />
            {dict.lesson.backToOutline}
          </Link>
          <div className="flex items-center gap-3 mb-3">
            <GitCompareArrows size={22} className="text-teal-400" />
            <h1 className="font-mono text-3xl font-bold text-white">{c.title}</h1>
          </div>
          <p className="text-slate-400 text-base leading-relaxed max-w-2xl">{c.description}</p>
        </div>
      </div>

      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Selectors */}
        <div className="flex items-end gap-3 mb-8">
          <LessonSelector
            label={c.selectFrom}
            value={fromSlug}
            onChange={setFromSlug}
            sources={sources}
          />
          <button
            onClick={handleSwap}
            className="shrink-0 mb-0.5 p-2 rounded-lg border border-midnight-border text-slate-400 hover:text-teal-400 hover:border-teal-800 transition-colors duration-200 cursor-pointer"
            title={c.swap}
          >
            <GitCompareArrows size={16} />
          </button>
          <LessonSelector
            label={c.selectTo}
            value={toSlug}
            onChange={setToSlug}
            sources={sources}
          />
        </div>

        {isSame ? (
          <div className="text-center py-20">
            <p className="text-slate-500 font-mono text-sm">{c.sameLesson}</p>
          </div>
        ) : (
          <div className="flex gap-6 items-start">
            {/* Left: feature panel */}
            <aside className="w-[340px] shrink-0 sticky top-24 space-y-4">
              <div className="rounded-xl border border-midnight-border bg-midnight-card/60 p-5">
                <FeaturePanel from={fromSource} to={toSource} dict={dict} />
              </div>
            </aside>

            {/* Right: code diff */}
            <div className="flex-1 min-w-0">
              <DiffView fromSource={fromSource} toSource={toSource} dict={dict} />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default function CompareClient(props: Props) {
  return (
    <Suspense
      fallback={
        <div className="pt-16 min-h-screen flex items-center justify-center">
          <div className="animate-pulse text-slate-500 font-mono text-sm">Loading...</div>
        </div>
      }
    >
      <CompareInner {...props} />
    </Suspense>
  )
}
