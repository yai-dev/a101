'use client'
import { motion } from 'framer-motion'
import { useSteppedVisualization } from '@/hooks/useSteppedVisualization'
import { StepControls } from '@/components/visualizations/shared/StepControls'

const PAL = {
  nodeFill: '#0f172a',
  nodeStroke: '#334155',
  activeNodeFill: '#134e4a',
  activeNodeStroke: '#2dd4bf',
  edgeStroke: '#334155',
  activeEdgeStroke: '#0d9488',
  nodeText: '#94a3b8',
  activeNodeText: '#f1f5f9',
}

const STEPS = {
  en: [
    { title: 'Agent needs isolated workspace', desc: 'Task requires git operations. worktree_create(name, task_id) for isolation.' },
    { title: 'Creates git worktree', desc: 'git worktree add -b wt/{name} .worktrees/{name}. Index + AuditLog.' },
    { title: 'Runs tasks in the worktree', desc: 'worktree_run(name, command) — runBashIn() executes inside worktree path.' },
    { title: 'Commits changes', desc: 'Agent runs git add/commit inside worktree. Branch isolated from main.' },
    { title: 'Merges back to main', desc: 'Lead merges wt/{name} into main. worktree_drop or worktree_keep.' },
    { title: 'Cleans up worktree', desc: 'git worktree remove. Index updated. Task closed if close_task: true.' },
  ],
  zh: [
    { title: '代理需要隔离工作区', desc: '任务需要 git 操作。worktree_create(name, task_id) 实现隔离。' },
    { title: '创建 git worktree', desc: 'git worktree add -b wt/{name} .worktrees/{name}。Index + AuditLog。' },
    { title: '在 worktree 中运行任务', desc: 'worktree_run(name, command) — runBashIn() 在工作区路径内执行。' },
    { title: '提交更改', desc: '代理在 worktree 内执行 git add/commit。分支与 main 隔离。' },
    { title: '合并回 main', desc: 'Lead 将 wt/{name} 合并到 main。worktree_drop 或 worktree_keep。' },
    { title: '清理 worktree', desc: 'git worktree remove。更新 Index。close_task: true 时关闭任务。' },
  ],
}

const ACTIVE_NODES: string[][] = [
  ['need'],
  ['create'],
  ['run'],
  ['commit'],
  ['merge'],
  ['cleanup'],
]

const ACTIVE_EDGES: string[][] = [
  [],
  ['need->create'],
  ['create->run'],
  ['run->commit'],
  ['commit->merge'],
  ['merge->cleanup'],
]

export default function Lesson16DeepDive({ locale = 'en' }: { locale?: string }) {
  const { currentStep, totalSteps, next, prev, reset, isPlaying, toggleAutoPlay } =
    useSteppedVisualization({ totalSteps: 6, autoPlayInterval: 2200 })

  const steps = STEPS[locale === 'zh' ? 'zh' : 'en']
  const an = ACTIVE_NODES[currentStep]
  const ae = ACTIVE_EDGES[currentStep]

  const nf = (id: string) => (an.includes(id) ? PAL.activeNodeFill : PAL.nodeFill)
  const ns = (id: string) => (an.includes(id) ? PAL.activeNodeStroke : PAL.nodeStroke)
  const nt = (id: string) => (an.includes(id) ? PAL.activeNodeText : PAL.nodeText)
  const es = (key: string) => (ae.includes(key) ? PAL.activeEdgeStroke : PAL.edgeStroke)
  const ew = (key: string) => (ae.includes(key) ? 2.5 : 1.5)
  const em = (k: string) => ae.includes(k) ? 'url(#dd16-aa)' : 'url(#dd16-a)'

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#1e293b] bg-[#0f172a] p-4 sm:p-5">
        <p className="mb-3 font-mono text-[11px] text-[#475569]">
          5.4-worktree.ts — Worktree lifecycle execution trace
        </p>
        <svg viewBox="0 0 440 420" className="w-full" style={{ maxHeight: 420 }}>
          <defs>
            <marker id="dd16-a" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
              <polygon points="0 0,8 3,0 6" fill={PAL.edgeStroke} />
            </marker>
            <marker id="dd16-aa" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
              <polygon points="0 0,8 3,0 6" fill={PAL.activeEdgeStroke} />
            </marker>
          </defs>

          {/* ── Edges ── */}
          <motion.path d="M220,60 L220,78" fill="none" strokeWidth={ew('need->create')}
            animate={{ stroke: es('need->create') }} markerEnd={em('need->create')} />
          <motion.path d="M220,122 L220,140" fill="none" strokeWidth={ew('create->run')}
            animate={{ stroke: es('create->run') }} markerEnd={em('create->run')} />
          <motion.path d="M220,180 L220,198" fill="none" strokeWidth={ew('run->commit')}
            animate={{ stroke: es('run->commit') }} markerEnd={em('run->commit')} />
          <motion.path d="M220,234 L220,252" fill="none" strokeWidth={ew('commit->merge')}
            animate={{ stroke: es('commit->merge') }} markerEnd={em('commit->merge')} />
          <motion.path d="M220,292 L220,310" fill="none" strokeWidth={ew('merge->cleanup')}
            animate={{ stroke: es('merge->cleanup') }} markerEnd={em('merge->cleanup')} />

          {/* ── Nodes ── */}
          <motion.rect x={90} y={20} width={260} height={40} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('need'), stroke: ns('need') }} />
          <motion.text x={220} y={44} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('need') }}>Need isolated workspace</motion.text>

          <motion.rect x={90} y={78} width={260} height={44} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('create'), stroke: ns('create') }} />
          <motion.text x={220} y={100} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('create') }}>worktree_create()</motion.text>
          <text x={220} y={114} textAnchor="middle" fontSize={8} fontFamily="var(--font-mono)" fill={PAL.nodeText}>
            git worktree add -b wt/name
          </text>

          <motion.rect x={90} y={140} width={260} height={40} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('run'), stroke: ns('run') }} />
          <motion.text x={220} y={164} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('run') }}>worktree_run(name, cmd)</motion.text>

          <motion.rect x={90} y={198} width={260} height={36} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('commit'), stroke: ns('commit') }} />
          <motion.text x={220} y={220} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('commit') }}>git add / commit</motion.text>

          <motion.rect x={90} y={252} width={260} height={40} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('merge'), stroke: ns('merge') }} />
          <motion.text x={220} y={276} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('merge') }}>merge wt/name → main</motion.text>

          <motion.rect x={90} y={310} width={260} height={40} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('cleanup'), stroke: ns('cleanup') }} />
          <motion.text x={220} y={334} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('cleanup') }}>git worktree remove</motion.text>
          <text x={220} y={348} textAnchor="middle" fontSize={8} fontFamily="var(--font-mono)" fill={PAL.nodeText}>
            index update, task closed
          </text>

          <text x={370} y={200} fontSize={9} fontFamily="var(--font-mono)" fill={PAL.nodeText}>
            create → use → merge → cleanup
          </text>
        </svg>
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
