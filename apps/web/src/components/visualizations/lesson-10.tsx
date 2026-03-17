'use client'
import { motion, AnimatePresence } from 'framer-motion'
import { useSteppedVisualization } from '@/hooks/useSteppedVisualization'
import { StepControls } from '@/components/visualizations/shared/StepControls'

// ── Step data ─────────────────────────────────────────────────────────────────

const STEPS = {
  en: [
    {
      title: 'What Is Context?',
      desc: 'Context is not just chat history — it\'s everything in the model\'s window at inference time.',
    },
    {
      title: 'Instructions',
      desc: 'System prompts and guidelines: what to do, what not to do, and how to do it.',
    },
    {
      title: 'Informational Context',
      desc: 'Knowledge, memory, and state: RAG, short/long-term memory, plans, scratchpads.',
    },
    {
      title: 'Environmental Context',
      desc: 'Tool definitions and results: what the agent can do and what happened after.',
    },
    {
      title: 'Three Categories Together',
      desc: 'Context Engineering means deliberately designing how all three fill the context window.',
    },
    {
      title: 'Context Engineering',
      desc: 'A software engineering philosophy: the right information, for the right agent, at the right time.',
    },
  ],
  zh: [
    {
      title: '什么是上下文？',
      desc: '上下文不只是聊天记录——它是推理发生那一刻，模型窗口中的全部信息集合。',
    },
    {
      title: '指导类上下文',
      desc: '系统提示与规范：告诉模型该做什么、不该做什么以及如何做。',
    },
    {
      title: '信息类上下文',
      desc: '知识、记忆与状态：RAG、短/长期记忆、计划、草稿。',
    },
    {
      title: '环境类上下文',
      desc: '工具定义与调用结果：告诉模型它能做什么，以及做了之后发生了什么。',
    },
    {
      title: '三类上下文共存',
      desc: '上下文工程就是有意识地设计这三类内容如何填充上下文窗口。',
    },
    {
      title: '上下文工程',
      desc: '一种软件工程哲学：在合适的时机，为模型提供适当的信息。',
    },
  ],
}

// ── Visual data ───────────────────────────────────────────────────────────────

interface CtxItem {
  id: string
  label: string
  labelZh: string
  sub: string
  subZh: string
  color: string
  category: 'instructions' | 'informational' | 'environmental'
}

const ITEMS: CtxItem[] = [
  { id: 'system',   label: 'System Prompt',    labelZh: '系统提示',    sub: 'Instructions',    subZh: '指导类',   color: '#3b82f6', category: 'instructions'  },
  { id: 'rag',      label: 'RAG',              labelZh: 'RAG',         sub: 'Informational',   subZh: '信息类',   color: '#8b5cf6', category: 'informational' },
  { id: 'memory',   label: 'Memory',           labelZh: '记忆',        sub: 'Short/Long-term', subZh: '短/长期',  color: '#8b5cf6', category: 'informational' },
  { id: 'state',    label: 'State/Scratchpad', labelZh: '状态/草稿',   sub: 'Informational',   subZh: '信息类',   color: '#a78bfa', category: 'informational' },
  { id: 'tools',    label: 'Tool Definitions', labelZh: '工具定义',    sub: 'Environmental',   subZh: '环境类',   color: '#f97316', category: 'environmental' },
  { id: 'results',  label: 'Tool Results',     labelZh: '工具结果',    sub: 'Environmental',   subZh: '环境类',   color: '#f97316', category: 'environmental' },
  { id: 'user',     label: 'User Prompt',      labelZh: '用户提示',    sub: 'Instructions',    subZh: '指导类',   color: '#3b82f6', category: 'instructions'  },
]

// Which items are visible at each step (0-indexed)
const VISIBLE_AT: Record<string, number> = {
  system: 1, user: 1,
  rag: 2, memory: 2, state: 2,
  tools: 3, results: 3,
}

const CAT_COLORS: Record<string, { border: string; bg: string; label: string; labelZh: string }> = {
  instructions:  { border: '#3b82f6', bg: '#1d3461', label: 'Instructions',         labelZh: '指导类'  },
  informational: { border: '#8b5cf6', bg: '#2d1c5c', label: 'Informational',        labelZh: '信息类'  },
  environmental: { border: '#f97316', bg: '#431407', label: 'Environmental',        labelZh: '环境类'  },
}

export default function Lesson10Viz({ locale = 'en' }: { locale?: string }) {
  const steps = STEPS[locale === 'zh' ? 'zh' : 'en']
  const isZh = locale === 'zh'

  const { currentStep, totalSteps, next, prev, reset, isPlaying, toggleAutoPlay } =
    useSteppedVisualization({ totalSteps: steps.length, autoPlayInterval: 2200 })

  // Determine which items are visible
  const visibleItems = ITEMS.filter(item => {
    const appearsAt = VISIBLE_AT[item.id]
    if (appearsAt === undefined) return false
    return currentStep >= appearsAt
  })

  // Highlight category at specific steps
  const highlightCat: string | null =
    currentStep === 1 ? 'instructions'
    : currentStep === 2 ? 'informational'
    : currentStep === 3 ? 'environmental'
    : null

  // Show category legend overlay at step 4+
  const showCatLegend = currentStep >= 4

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#1e293b] bg-[#0f172a] p-4 sm:p-5">

        {/* Header */}
        <div className="mb-4 flex items-center justify-between">
          <p className="font-mono text-[11px] text-[#475569]">
            {isZh ? '上下文窗口' : 'Context Window'}
          </p>
          <AnimatePresence mode="wait">
            {currentStep === 0 && (
              <motion.span key="q" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="font-mono text-[11px] text-[#334155]">
                {isZh ? '什么进入这里？' : 'What goes in here?'}
              </motion.span>
            )}
            {currentStep >= 5 && (
              <motion.span key="ce" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="rounded-full bg-teal-900/40 px-2.5 py-0.5 font-mono text-[10px] text-teal-300 border border-teal-800/50">
                {isZh ? '上下文工程' : 'Context Engineering'}
              </motion.span>
            )}
          </AnimatePresence>
        </div>

        <div className="flex gap-4">
          {/* Context window box */}
          <div className="flex-1 min-w-0 rounded-lg border border-[#334155] bg-[#020617] p-3 min-h-[260px] relative overflow-hidden">

            {/* Empty state */}
            <AnimatePresence>
              {currentStep === 0 && (
                <motion.div key="empty-state"
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  className="absolute inset-0 flex flex-col items-center justify-center gap-3">
                  <svg viewBox="0 0 120 80" className="w-32 opacity-30">
                    <rect x="10" y="10" width="100" height="60" rx="6" fill="none" stroke="#334155" strokeWidth="1.5" />
                    <text x="60" y="38" textAnchor="middle" fontSize="18" fontFamily="var(--font-mono)" fill="#334155">?</text>
                    <text x="60" y="56" textAnchor="middle" fontSize="9" fontFamily="var(--font-mono)" fill="#1e293b">···</text>
                  </svg>
                  <p className="font-mono text-[11px] text-[#334155] text-center">
                    {isZh ? '推理时窗口中的所有内容' : 'Everything in the window at inference time'}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Context items */}
            <div className="space-y-1.5">
              <AnimatePresence mode="popLayout">
                {visibleItems.map(item => {
                  const dimmed = highlightCat !== null && item.category !== highlightCat
                  const cat = CAT_COLORS[item.category]
                  return (
                    <motion.div key={item.id}
                      layout
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: dimmed ? 0.2 : 1, x: 0 }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.3 }}
                      style={{
                        backgroundColor: dimmed ? '#0a0f1a' : item.color + '15',
                        borderColor: dimmed ? '#1e293b' : item.color + '55',
                      }}
                      className="rounded border px-2.5 py-1.5 flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                      <span className="font-mono text-[11px] font-medium" style={{ color: dimmed ? '#334155' : item.color }}>
                        {isZh ? item.labelZh : item.label}
                      </span>
                      <span className="font-mono text-[10px] ml-auto" style={{ color: dimmed ? '#1e293b' : cat.border + '99' }}>
                        {isZh ? item.subZh : item.sub}
                      </span>
                    </motion.div>
                  )
                })}
              </AnimatePresence>
            </div>
          </div>

          {/* Right: category legend */}
          <div className="w-36 shrink-0 space-y-2">
            <p className="font-mono text-[11px] text-[#475569]">
              {isZh ? '三大类别' : '3 categories'}
            </p>
            {Object.entries(CAT_COLORS).map(([key, cat]) => {
              const isActive = highlightCat === key || showCatLegend
              const items = ITEMS.filter(i => i.category === key)
              return (
                <motion.div key={key}
                  animate={{
                    opacity: highlightCat !== null && highlightCat !== key && !showCatLegend ? 0.25 : 1,
                    borderColor: isActive ? cat.border + '60' : '#1e293b',
                    backgroundColor: isActive ? cat.bg + '60' : '#0a0f1a',
                  }}
                  transition={{ duration: 0.35 }}
                  className="rounded-lg border p-2">
                  <div className="font-mono text-[10px] font-bold mb-1" style={{ color: isActive ? cat.border : '#334155' }}>
                    {isZh ? cat.labelZh : cat.label}
                  </div>
                  <div className="space-y-0.5">
                    {items.map(item => (
                      <div key={item.id} className="font-mono text-[9px]"
                        style={{ color: isActive ? item.color + 'cc' : '#1e293b' }}>
                        · {isZh ? item.labelZh : item.label}
                      </div>
                    ))}
                  </div>
                </motion.div>
              )
            })}
          </div>
        </div>

        {/* Step 5: CE summary bar */}
        <AnimatePresence>
          {currentStep >= 5 && (
            <motion.div
              initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className="mt-4 rounded-lg border border-teal-800/40 bg-teal-900/15 px-4 py-3">
              <p className="font-mono text-[11px] text-teal-300 leading-relaxed">
                {isZh
                  ? '上下文工程 = 通过软件工程，在合适的时机为模型提供适当的信息'
                  : 'Context Engineering = controlling what the model sees, and when, through software engineering'}
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <StepControls
        currentStep={currentStep} totalSteps={totalSteps}
        onPrev={prev} onNext={next} onReset={reset}
        isPlaying={isPlaying} onToggleAutoPlay={toggleAutoPlay}
        stepTitle={steps[currentStep].title}
        stepDescription={steps[currentStep].desc}
      />
    </div>
  )
}
