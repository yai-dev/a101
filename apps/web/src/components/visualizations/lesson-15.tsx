'use client'
import { motion, AnimatePresence } from 'framer-motion'
import { useSteppedVisualization } from '@/hooks/useSteppedVisualization'
import { StepControls } from '@/components/visualizations/shared/StepControls'

const STEPS = {
  en: [
    { title: 'Single Workspace Problem', desc: 'Two parallel tasks editing the same directory = conflicts. Agent 2 overwrites Agent 1\'s changes.' },
    { title: 'Create Worktree for Task 1', desc: "Sandbox.create('auth-refactor') runs: git worktree add .worktrees/auth-refactor main" },
    { title: 'Create Worktree for Task 2', desc: 'Each task gets its own isolated branch. They share git history but not working files.' },
    { title: 'Agents Work in Parallel', desc: 'Agent 1 edits auth/service.ts in wt/auth-refactor. Agent 2 edits ui/Login.tsx in wt/ui-login. Zero conflicts.' },
    { title: 'Task 1 Complete', desc: "Auth refactor done. Sandbox.remove('auth-refactor') cleans up the worktree." },
    { title: 'AuditLog Trail', desc: 'Every lifecycle event is appended to audit.jsonl. You can trace exactly what happened.' },
    { title: 'The Pattern', desc: 'Persistent tasks (2.4) + autonomous claiming (5.3) + isolated branches (5.4) = full parallel pipeline.' },
  ],
  zh: [
    { title: '共享工作区问题', desc: '两个并行任务编辑同一目录 = 冲突，Agent 2 覆盖 Agent 1 的更改。' },
    { title: '为任务 1 创建工作树', desc: "Sandbox.create('auth-refactor') 执行：git worktree add .worktrees/auth-refactor main" },
    { title: '为任务 2 创建工作树', desc: '每个任务有自己的隔离分支，共享 git 历史但工作文件独立。' },
    { title: 'Agent 并行工作', desc: 'Agent 1 在 wt/auth-refactor 中编辑 auth/service.ts，Agent 2 在 wt/ui-login 中编辑 ui/Login.tsx，零冲突。' },
    { title: '任务 1 完成', desc: "Auth 重构完成，Sandbox.remove('auth-refactor') 清理工作树。" },
    { title: 'AuditLog 记录', desc: '每个生命周期事件追加到 audit.jsonl，可以追溯发生了什么。' },
    { title: '完整模式', desc: '持久任务（2.4）+ 自主认领（5.3）+ 隔离分支（5.4）= 完整的并行流水线。' },
  ],
}

interface TreeNode {
  label: string
  indent: number
  highlight?: 'auth' | 'ui' | 'conflict' | 'pattern'
  annotation?: string
  pulse?: boolean
}

function getTree(step: number): TreeNode[] {
  const nodes: TreeNode[] = [
    { label: '/workspace', indent: 0 },
    { label: 'main/', indent: 1, annotation: '← original branch', highlight: step === 0 ? 'conflict' : undefined },
    { label: '.worktrees/', indent: 1 },
  ]

  if (step >= 1) {
    nodes.push({
      label: 'auth-refactor/',
      indent: 2,
      annotation: step === 1 ? '← just created' : step === 3 ? '← agent-1 working' : step === 4 ? undefined : undefined,
      highlight: step >= 1 && step <= 3 ? 'auth' : undefined,
      pulse: step === 3,
    })
  }
  if (step >= 2) {
    nodes.push({
      label: 'ui-login/',
      indent: 2,
      annotation: step === 2 ? '← just created' : step === 3 ? '← agent-2 working' : undefined,
      highlight: step >= 2 && step <= 4 ? 'ui' : undefined,
      pulse: step === 3,
    })
  }

  nodes.push({ label: '.tasks/', indent: 1 })
  nodes.push({ label: 'task_1.json', indent: 2 })
  nodes.push({ label: 'task_2.json', indent: 2 })
  nodes.push({ label: '.sandbox/', indent: 1 })
  nodes.push({ label: 'index.json', indent: 2 })
  nodes.push({ label: '.audit/', indent: 1 })
  nodes.push({ label: 'audit.jsonl', indent: 2, highlight: step >= 5 ? 'pattern' : undefined })

  return nodes
}

interface AuditEntry {
  id: string
  text: string
}

function getAuditEntries(step: number): AuditEntry[] {
  const entries: AuditEntry[] = []
  if (step >= 1) {
    entries.push({ id: 'e1', text: '{"event":"worktree_created","task":{"id":1},"worktree":"auth-refactor"}' })
  }
  if (step >= 2) {
    entries.push({ id: 'e2', text: '{"event":"worktree_created","task":{"id":2},"worktree":"ui-login"}' })
  }
  if (step >= 4) {
    entries.push({ id: 'e3', text: '{"event":"worktree_removed","worktree":"auth-refactor","status":"merged"}' })
  }
  return entries
}

const HIGHLIGHT_COLORS: Record<string, { text: string; bg: string }> = {
  auth: { text: 'text-violet-400', bg: 'bg-violet-900/20' },
  ui: { text: 'text-sky-400', bg: 'bg-sky-900/20' },
  conflict: { text: 'text-red-400', bg: 'bg-red-900/15' },
  pattern: { text: 'text-teal-400', bg: 'bg-teal-900/15' },
}

const PATTERN_PILLS = [
  { label: 'Persistent Tasks (2.4)', color: 'border-amber-700/50 text-amber-400 bg-amber-900/20' },
  { label: 'Autonomous Claiming (5.3)', color: 'border-emerald-700/50 text-emerald-400 bg-emerald-900/20' },
  { label: 'Isolated Branches (5.4)', color: 'border-violet-700/50 text-violet-400 bg-violet-900/20' },
]

export default function Lesson15Viz({ locale = 'en' }: { locale?: string }) {
  const steps = STEPS[locale === 'zh' ? 'zh' : 'en']
  const { currentStep, totalSteps, next, prev, reset, isPlaying, toggleAutoPlay } =
    useSteppedVisualization({ totalSteps: 7, autoPlayInterval: 2200 })

  const tree = getTree(currentStep)
  const auditEntries = getAuditEntries(currentStep)
  const showPattern = currentStep === 6

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#1e293b] bg-[#0f172a] p-4 sm:p-5">
        {/* Conflict banner */}
        <AnimatePresence>
          {currentStep === 0 && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mb-3 overflow-hidden"
            >
              <div className="rounded border border-red-800/50 bg-red-950/30 px-3 py-2 text-xs font-mono text-red-400">
                ⚠ CONFLICT: agent-2 overwrote auth/service.ts — agent-1&apos;s changes lost
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex gap-4">
          {/* Left: Directory tree */}
          <div className="w-[200px] shrink-0">
            <div className="text-[10px] text-slate-600 font-mono mb-2">directory tree</div>
            <div className="space-y-0.5 font-mono text-xs">
              <AnimatePresence mode="popLayout">
                {tree.map((node, i) => {
                  const hc = node.highlight ? HIGHLIGHT_COLORS[node.highlight] : null
                  return (
                    <motion.div
                      key={`${node.label}-${i}`}
                      layout
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.25, delay: i * 0.02 }}
                      className={`flex items-center gap-1 rounded px-1 py-0.5 transition-colors ${hc ? hc.bg : ''}`}
                      style={{ paddingLeft: `${4 + node.indent * 12}px` }}
                    >
                      {node.indent > 0 && (
                        <span className="text-slate-700 select-none">{'└ '}</span>
                      )}
                      <motion.span
                        className={hc ? hc.text : 'text-slate-500'}
                        animate={node.pulse ? { opacity: [0.7, 1, 0.7] } : {}}
                        transition={{ duration: 1, repeat: Infinity }}
                      >
                        {node.label}
                      </motion.span>
                      {node.annotation && (
                        <span className="text-[9px] text-slate-600 truncate">{node.annotation}</span>
                      )}
                    </motion.div>
                  )
                })}
              </AnimatePresence>
            </div>
          </div>

          {/* Right: AuditLog */}
          <div className="flex-1 min-w-0">
            <div className="text-[10px] text-slate-600 font-mono mb-2">audit.jsonl</div>
            <div className="rounded border border-slate-800 bg-slate-900/50 p-2 min-h-[100px] space-y-1.5 overflow-x-auto">
              <AnimatePresence mode="popLayout">
                {auditEntries.length === 0 ? (
                  <motion.div key="empty" className="text-[10px] text-slate-700 font-mono italic">
                    (no entries yet)
                  </motion.div>
                ) : (
                  auditEntries.map((entry) => (
                    <motion.div
                      key={entry.id}
                      layout
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.3 }}
                      className="text-[10px] font-mono text-emerald-400/80 break-all leading-relaxed"
                    >
                      {entry.text}
                    </motion.div>
                  ))
                )}
              </AnimatePresence>
            </div>

            {/* Pattern pills */}
            <AnimatePresence>
              {showPattern && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mt-3 space-y-1.5"
                >
                  <div className="text-[10px] text-slate-600 font-mono">full parallel pipeline =</div>
                  <div className="flex flex-wrap gap-1.5">
                    {PATTERN_PILLS.map((p) => (
                      <div key={p.label} className={`rounded border px-2 py-0.5 text-[10px] font-mono ${p.color}`}>
                        {p.label}
                      </div>
                    ))}
                    <div className="rounded border border-teal-700/50 bg-teal-900/20 px-2 py-0.5 text-[10px] font-mono text-teal-300">
                      + worktrees (this lesson)
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      <StepControls
        currentStep={currentStep}
        totalSteps={totalSteps}
        onPrev={prev}
        onNext={next}
        onReset={reset}
        isPlaying={isPlaying}
        onToggleAutoPlay={toggleAutoPlay}
        stepTitle={steps[currentStep].title}
        stepDescription={steps[currentStep].desc}
      />
    </div>
  )
}
