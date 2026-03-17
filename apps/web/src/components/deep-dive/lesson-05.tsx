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
    { title: 'Agent Loop Start', desc: 'Agent receives user prompt. Todo list is empty or from previous turn.' },
    { title: 'Todo Tool Call', desc: 'Agent calls todo({ items }) with full list. Each item has id, text, status.' },
    { title: 'sync() Validates', desc: 'Validates: max 20 items, only one in_progress. Replaces items array.' },
    { title: 'Todo Lifecycle', desc: 'Status flow: pending → in_progress → completed. Format returns [ ], [>], [x] icons.' },
    { title: 'Drift Guard: usedAgenda', desc: 'If block.name === "todo", usedAgenda = true. staleTurns resets to 0.' },
    { title: 'Drift Guard: staleTurns', desc: 'staleTurns = usedAgenda ? 0 : staleTurns + 1. Tracks turns without todo.' },
    { title: 'Drift Guard: Inject Reminder', desc: 'If staleTurns >= 3, append <reminder>Update your todos.</reminder> to last result.' },
  ],
  zh: [
    { title: 'Agent 循环开始', desc: 'Agent 接收用户提示，待办列表为空或来自上一轮。' },
    { title: 'Todo 工具调用', desc: 'Agent 调用 todo({ items }) 传入完整列表，每项含 id、text、status。' },
    { title: 'sync() 校验', desc: '校验：最多 20 项，仅一项 in_progress。替换 items 数组。' },
    { title: 'Todo 生命周期', desc: '状态流转：pending → in_progress → completed。format 返回 [ ]、[>]、[x] 图标。' },
    { title: 'Drift Guard: usedAgenda', desc: '若 block.name === "todo"，usedAgenda = true，staleTurns 重置为 0。' },
    { title: 'Drift Guard: staleTurns', desc: 'staleTurns = usedAgenda ? 0 : staleTurns + 1，追踪未使用 todo 的轮数。' },
    { title: 'Drift Guard: 注入提醒', desc: '若 staleTurns >= 3，在最后结果后追加 <reminder>Update your todos.</reminder>。' },
  ],
}

const ACTIVE_NODES: string[][] = [
  ['loop'],
  ['loop', 'todo_call'],
  ['todo_call', 'sync'],
  ['sync', 'lifecycle'],
  ['lifecycle', 'used_agenda'],
  ['used_agenda', 'stale'],
  ['stale', 'inject'],
]

const ACTIVE_EDGES: string[][] = [
  [],
  ['loop->todo'],
  ['todo->sync'],
  ['sync->lifecycle'],
  ['lifecycle->used'],
  ['used->stale'],
  ['stale->inject'],
]

export default function Lesson05DeepDive({ locale = 'en' }: { locale?: string }) {
  const { currentStep, totalSteps, next, prev, reset, isPlaying, toggleAutoPlay } =
    useSteppedVisualization({ totalSteps: 7, autoPlayInterval: 2200 })

  const steps = STEPS[locale === 'zh' ? 'zh' : 'en']
  const an = ACTIVE_NODES[currentStep]
  const ae = ACTIVE_EDGES[currentStep]

  const nf = (id: string) => (an.includes(id) ? PAL.activeNodeFill : PAL.nodeFill)
  const ns = (id: string) => (an.includes(id) ? PAL.activeNodeStroke : PAL.nodeStroke)
  const nt = (id: string) => (an.includes(id) ? PAL.activeNodeText : PAL.nodeText)
  const es = (key: string) => (ae.includes(key) ? PAL.activeEdgeStroke : PAL.edgeStroke)
  const ew = (key: string) => (ae.includes(key) ? 2.5 : 1.5)
  const em = (key: string) => ae.includes(key) ? 'url(#l05-aa)' : 'url(#l05-a)'

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#1e293b] bg-[#0f172a] p-4 sm:p-5">
        <div className="mb-2 font-mono text-[11px] text-[#475569]">
          TodoManager + Drift Guard flow
        </div>
        <svg viewBox="0 0 480 520" className="w-full" style={{ maxHeight: 450 }}>
          <defs>
            <marker id="l05-a" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
              <polygon points="0 0,8 3,0 6" fill={PAL.edgeStroke} />
            </marker>
            <marker id="l05-aa" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
              <polygon points="0 0,8 3,0 6" fill={PAL.activeEdgeStroke} />
            </marker>
          </defs>

          {/* ── Edges (behind nodes) ── */}

          <motion.path d="M240,52 L240,66" fill="none" markerEnd={em('loop->todo')}
            animate={{ stroke: es('loop->todo'), strokeWidth: ew('loop->todo') }}
            transition={{ duration: 0.4 }} />

          <motion.path d="M240,106 L240,120" fill="none" markerEnd={em('todo->sync')}
            animate={{ stroke: es('todo->sync'), strokeWidth: ew('todo->sync') }}
            transition={{ duration: 0.4 }} />

          <motion.path d="M240,160 L240,174" fill="none" markerEnd={em('sync->lifecycle')}
            animate={{ stroke: es('sync->lifecycle'), strokeWidth: ew('sync->lifecycle') }}
            transition={{ duration: 0.4 }} />

          <motion.path d="M240,214 L240,228" fill="none" markerEnd={em('lifecycle->used')}
            animate={{ stroke: es('lifecycle->used'), strokeWidth: ew('lifecycle->used') }}
            transition={{ duration: 0.4 }} />

          <motion.path d="M240,268 L240,282" fill="none" markerEnd={em('used->stale')}
            animate={{ stroke: es('used->stale'), strokeWidth: ew('used->stale') }}
            transition={{ duration: 0.4 }} />

          <motion.path d="M240,322 L240,336" fill="none" markerEnd={em('stale->inject')}
            animate={{ stroke: es('stale->inject'), strokeWidth: ew('stale->inject') }}
            transition={{ duration: 0.4 }} />

          {/* ── Nodes ── */}

          <motion.rect x={100} y={10} width={280} height={42} rx={8} strokeWidth={1.5}
            animate={{ fill: nf('loop'), stroke: ns('loop') }} transition={{ duration: 0.4 }} />
          <motion.text x={240} y={35} textAnchor="middle" fontSize={12} fontWeight={600} fontFamily="var(--font-mono)"
            animate={{ fill: nt('loop') }} transition={{ duration: 0.4 }}>Agent Loop (messages, tool_use)</motion.text>

          <motion.rect x={100} y={66} width={280} height={40} rx={8} strokeWidth={1.5}
            animate={{ fill: nf('todo_call'), stroke: ns('todo_call') }} transition={{ duration: 0.4 }} />
          <motion.text x={240} y={90} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('todo_call') }} transition={{ duration: 0.4 }}>{'todo({ items: [{ id, text, status }] })'}</motion.text>

          <motion.rect x={100} y={120} width={280} height={40} rx={8} strokeWidth={1.5}
            animate={{ fill: nf('sync'), stroke: ns('sync') }} transition={{ duration: 0.4 }} />
          <motion.text x={240} y={144} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('sync') }} transition={{ duration: 0.4 }}>agenda.sync() — validate, replace</motion.text>

          <motion.rect x={100} y={174} width={280} height={40} rx={8} strokeWidth={1.5}
            animate={{ fill: nf('lifecycle'), stroke: ns('lifecycle') }} transition={{ duration: 0.4 }} />
          <motion.text x={240} y={198} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('lifecycle') }} transition={{ duration: 0.4 }}>pending → in_progress → completed</motion.text>

          <motion.rect x={100} y={228} width={280} height={40} rx={8} strokeWidth={1.5}
            animate={{ fill: nf('used_agenda'), stroke: ns('used_agenda') }} transition={{ duration: 0.4 }} />
          <motion.text x={240} y={252} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('used_agenda') }} transition={{ duration: 0.4 }}>usedAgenda = block.name === &quot;todo&quot;</motion.text>

          <motion.rect x={100} y={282} width={280} height={40} rx={8} strokeWidth={1.5}
            animate={{ fill: nf('stale'), stroke: ns('stale') }} transition={{ duration: 0.4 }} />
          <motion.text x={240} y={306} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('stale') }} transition={{ duration: 0.4 }}>staleTurns = usedAgenda ? 0 : +1</motion.text>

          <motion.rect x={100} y={336} width={280} height={40} rx={8} strokeWidth={1.5}
            animate={{ fill: nf('inject'), stroke: ns('inject') }} transition={{ duration: 0.4 }} />
          <motion.text x={240} y={360} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('inject') }} transition={{ duration: 0.4 }}>staleTurns ≥ 3 → append &lt;reminder&gt;</motion.text>

          {/* ── Side panel: Todo status ── */}

          <g transform="translate(400, 90)">
            <rect x={0} y={0} width={78} height={70} rx={6} fill="#1e293b" stroke="#334155" />
            <text x={39} y={18} textAnchor="middle" fontSize={9} fill={PAL.nodeText} fontFamily="var(--font-mono)">
              Todo status
            </text>
            <text x={39} y={35} textAnchor="middle" fontSize={9} fill="#94a3b8" fontFamily="var(--font-mono)">
              [ ] pending
            </text>
            <text x={39} y={50} textAnchor="middle" fontSize={9} fill="#94a3b8" fontFamily="var(--font-mono)">
              [&gt;] in_progress
            </text>
            <text x={39} y={65} textAnchor="middle" fontSize={9} fill="#94a3b8" fontFamily="var(--font-mono)">
              [x] completed
            </text>
          </g>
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
