'use client'
import { motion, AnimatePresence } from 'framer-motion'
import { useSteppedVisualization } from '@/hooks/useSteppedVisualization'
import { StepControls } from '@/components/visualizations/shared/StepControls'

const STEPS = {
  en: [
    { title: 'Parent Context', desc: 'Parent agent has accumulated messages from the conversation.' },
    { title: 'Spawn Sub-Agent', desc: "task tool creates a child with fresh messages[]. Only the task prompt is passed." },
    { title: 'Independent Work', desc: "Child has its own context. It doesn't see the parent's history." },
    { title: 'Child Completes', desc: 'Child finishes. Its full context is compressed into one summary.' },
    { title: 'Return Summary Only', desc: "Only the summary returns to the parent. Child's full context is discarded." },
    { title: 'Clean Parent Context', desc: 'Parent gets a precise result without context bloat. Fresh-context isolation.' },
  ],
  zh: [
    { title: '父上下文', desc: '父 Agent 已从对话中积累了消息。' },
    { title: '启动子 Agent', desc: 'task 工具创建一个拥有新鲜 messages[] 的子 Agent，只传入任务提示。' },
    { title: '独立工作', desc: '子 Agent 有自己的上下文，看不到父 Agent 的历史。' },
    { title: '子 Agent 完成', desc: '子 Agent 完成任务，其完整上下文被压缩为一条摘要。' },
    { title: '只返回摘要', desc: '只有摘要返回给父 Agent，子 Agent 的完整上下文被丢弃。' },
    { title: '干净的父上下文', desc: '父 Agent 得到精确结果，没有上下文膨胀。新鲜上下文隔离。' },
  ],
}

interface MsgPill {
  id: string
  type: string
  text: string
  color: string
}

const PARENT_BASE: MsgPill[] = [
  { id: 'p1', type: 'user', text: 'Build login + tests', color: '#3b82f6' },
  { id: 'p2', type: 'assistant', text: 'Planning...', color: '#71717a' },
  { id: 'p3', type: 'tool_result', text: 'project structure', color: '#10b981' },
]

const PARENT_TASK: MsgPill = { id: 'p4', type: 'task', text: 'Write unit tests for auth', color: '#8b5cf6' }
const PARENT_SUMMARY: MsgPill = { id: 'p5', type: 'summary', text: 'Tests written: 5 passed', color: '#14b8a6' }

const CHILD_MSGS_PER_STEP: MsgPill[][] = [
  [],
  [{ id: 'c1', type: 'task', text: 'Write unit tests for auth', color: '#8b5cf6' }],
  [
    { id: 'c1', type: 'task', text: 'Write unit tests for auth', color: '#8b5cf6' },
    { id: 'c2', type: 'tool_use', text: 'read_file: auth.ts', color: '#71717a' },
    { id: 'c3', type: 'tool_result', text: 'auth module contents', color: '#10b981' },
  ],
  [
    { id: 'c1', type: 'task', text: 'Write unit tests for auth', color: '#8b5cf6' },
    { id: 'c2', type: 'tool_use', text: 'read_file: auth.ts', color: '#71717a' },
    { id: 'c3', type: 'tool_result', text: 'auth module contents', color: '#10b981' },
    { id: 'c4', type: 'summary', text: 'Tests written: 5 passed', color: '#14b8a6' },
  ],
  [],
  [],
]

const SHOW_CHILD_PANEL = [false, true, true, true, true, false]
const CHILD_DISCARDED = [false, false, false, false, true, false]
const CHILD_FADED = [false, false, false, true, true, false]
const SHOW_SUMMARY_IN_PARENT = [false, false, false, false, true, true]

function MsgPillEl({ msg, faded = false }: { msg: MsgPill; faded?: boolean }) {
  return (
    <motion.div layout
      initial={{ opacity: 0, x: 6 }} animate={{ opacity: faded ? 0.3 : 1, x: 0 }} exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      style={{ backgroundColor: msg.color + '1a', borderColor: msg.color + '50' }}
      className="rounded border px-2 py-1.5">
      <div className="font-mono text-[10px] font-semibold" style={{ color: msg.color }}>{msg.type}</div>
      <div className="text-[10px] text-[#64748b]">{msg.text}</div>
    </motion.div>
  )
}

export default function Lesson06Viz({ locale = 'en' }: { locale?: string }) {
  const { currentStep, totalSteps, next, prev, reset, isPlaying, toggleAutoPlay } =
    useSteppedVisualization({ totalSteps: 6, autoPlayInterval: 2200 })

  const steps = STEPS[locale === 'zh' ? 'zh' : 'en']
  const showChild = SHOW_CHILD_PANEL[currentStep]
  const childDiscarded = CHILD_DISCARDED[currentStep]
  const childFaded = CHILD_FADED[currentStep]
  const showSummaryInParent = SHOW_SUMMARY_IN_PARENT[currentStep]
  const childMsgs = CHILD_MSGS_PER_STEP[currentStep]

  const parentMsgs: MsgPill[] = [
    ...PARENT_BASE,
    ...(currentStep >= 1 ? [PARENT_TASK] : []),
    ...(showSummaryInParent ? [PARENT_SUMMARY] : []),
  ]

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#1e293b] bg-[#0f172a] p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row">

          {/* Parent panel */}
          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex items-center gap-2">
              <div className="h-1.5 w-1.5 rounded-full bg-blue-500" />
              <p className="font-mono text-[11px] text-blue-400">Parent Context</p>
            </div>
            <div className="min-h-48 rounded-lg border-2 border-blue-500/30 bg-[#020617] p-2.5 space-y-1.5">
              <AnimatePresence mode="popLayout">
                {parentMsgs.map(msg => (
                  <MsgPillEl key={msg.id} msg={msg} />
                ))}
              </AnimatePresence>
              <div className="border-t border-[#1e293b] pt-1">
                <span className="font-mono text-[10px] text-[#334155]">
                  length: {parentMsgs.length}
                </span>
              </div>
            </div>
          </div>

          {/* Child panel */}
          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex items-center gap-2">
              <div className="h-1.5 w-1.5 rounded-full bg-purple-500" />
              <p className="font-mono text-[11px] text-purple-400">Child Context</p>
            </div>
            <AnimatePresence mode="wait">
              {showChild ? (
                <motion.div key="child-panel"
                  initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }} transition={{ duration: 0.35 }}
                  className="relative min-h-48 rounded-lg border-2 border-purple-500/30 bg-[#020617] p-2.5 space-y-1.5">
                  <AnimatePresence mode="popLayout">
                    {childMsgs.map(msg => (
                      <MsgPillEl key={msg.id} msg={msg} faded={childFaded} />
                    ))}
                  </AnimatePresence>
                  {childMsgs.length > 0 && (
                    <div className="border-t border-[#1e293b] pt-1">
                      <span className="font-mono text-[10px] text-[#334155]">
                        length: {childMsgs.length}
                      </span>
                    </div>
                  )}

                  {/* Discarded overlay */}
                  <AnimatePresence>
                    {childDiscarded && (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                        className="absolute inset-0 flex items-center justify-center rounded-lg bg-[#020617]/70">
                        <div className="rounded-lg border border-[#334155] bg-[#0f172a] px-4 py-2 text-center">
                          <div className="font-mono text-xs font-bold text-[#475569]">DISCARDED</div>
                          <div className="mt-0.5 font-mono text-[9px] text-[#334155]">context freed</div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              ) : (
                <motion.div key="child-empty"
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  className="flex min-h-48 items-center justify-center rounded-lg border-2 border-dashed border-[#1e293b] bg-[#020617]">
                  <span className="font-mono text-xs text-[#334155]">
                    {currentStep === 0 ? 'not spawned yet' : 'child gone'}
                  </span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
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
