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
    { title: 'Tasks as JSON Files', desc: 'Each task is task_{id}.json in .tasks/. Contains id, subject, status, blockedBy, blocks.' },
    { title: 'task_list Reads Dir', desc: 'readdir(.tasks/) → parse each task_*.json. Sort by id. Return formatted list.' },
    { title: 'Find Available Tasks', desc: 'Task is available when blockedBy is empty (all deps satisfied).' },
    { title: 'task_update: Acquire', desc: 'Agent calls task_update(id, status: in_progress). TaskStore.read() → modify → write().' },
    { title: 'Execute Task', desc: 'Agent does work (bash, edit_file, etc). Task remains in_progress.' },
    { title: 'task_update: Complete', desc: 'task_update(id, status: completed). Triggers unblock(completedId).' },
    { title: 'unblock Downstream', desc: 'For each task where blockedBy includes completedId, remove it. Dependents become available.' },
  ],
  zh: [
    { title: '任务即 JSON 文件', desc: '每个任务为 .tasks/ 下的 task_{id}.json，含 id、subject、status、blockedBy、blocks。' },
    { title: 'task_list 读取目录', desc: 'readdir(.tasks/) → 解析每个 task_*.json，按 id 排序，返回格式化列表。' },
    { title: '查找可用任务', desc: '当 blockedBy 为空时任务可用（所有依赖已满足）。' },
    { title: 'task_update: 认领', desc: 'Agent 调用 task_update(id, status: in_progress)。TaskStore.read() → 修改 → write()。' },
    { title: '执行任务', desc: 'Agent 执行工作（bash、edit_file 等），任务保持 in_progress。' },
    { title: 'task_update: 完成', desc: 'task_update(id, status: completed)，触发 unblock(completedId)。' },
    { title: '解锁下游', desc: '对每个 blockedBy 包含 completedId 的任务，移除该依赖。下游任务变为可用。' },
  ],
}

const ACTIVE_NODES: string[][] = [
  ['json'],
  ['json', 'list'],
  ['list', 'find'],
  ['find', 'acquire'],
  ['acquire', 'execute'],
  ['execute', 'complete'],
  ['complete', 'unblock'],
]

const ACTIVE_EDGES: string[][] = [
  [],
  ['e1'],
  ['e2'],
  ['e3'],
  ['e4'],
  ['e5'],
  ['e6'],
]

export default function Lesson08DeepDive({ locale = 'en' }: { locale?: string }) {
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
  const em = (key: string) => (ae.includes(key) ? 'url(#l08-aa)' : 'url(#l08-a)')

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#1e293b] bg-[#0f172a] p-4 sm:p-5">
        <div className="mb-2 font-mono text-[11px] text-[#475569]">
          Task dependency unlock flow
        </div>
        <svg viewBox="0 0 540 530" className="w-full" style={{ maxHeight: 480 }}>
          <defs>
            <marker id="l08-a" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
              <polygon points="0 0,8 3,0 6" fill={PAL.edgeStroke} />
            </marker>
            <marker id="l08-aa" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
              <polygon points="0 0,8 3,0 6" fill={PAL.activeEdgeStroke} />
            </marker>
          </defs>

          {/* --- Edges (drawn first, behind nodes) --- */}

          {/* e1: json(68) → list(84) */}
          <motion.path d="M150,68 L150,84" fill="none" markerEnd={em('e1')}
            animate={{ stroke: es('e1'), strokeWidth: ew('e1') }} transition={{ duration: 0.4 }} />
          {/* e2: list(124) → find(140) */}
          <motion.path d="M150,124 L150,140" fill="none" markerEnd={em('e2')}
            animate={{ stroke: es('e2'), strokeWidth: ew('e2') }} transition={{ duration: 0.4 }} />
          {/* e3: find(180) → acquire(196) */}
          <motion.path d="M150,180 L150,196" fill="none" markerEnd={em('e3')}
            animate={{ stroke: es('e3'), strokeWidth: ew('e3') }} transition={{ duration: 0.4 }} />
          {/* e4: acquire(236) → execute(252) */}
          <motion.path d="M150,236 L150,252" fill="none" markerEnd={em('e4')}
            animate={{ stroke: es('e4'), strokeWidth: ew('e4') }} transition={{ duration: 0.4 }} />
          {/* e5: execute(292) → complete(308) */}
          <motion.path d="M150,292 L150,308" fill="none" markerEnd={em('e5')}
            animate={{ stroke: es('e5'), strokeWidth: ew('e5') }} transition={{ duration: 0.4 }} />
          {/* e6: complete(348) → unblock(364) */}
          <motion.path d="M150,348 L150,364" fill="none" markerEnd={em('e6')}
            animate={{ stroke: es('e6'), strokeWidth: ew('e6') }} transition={{ duration: 0.4 }} />

          {/* --- Main column nodes --- */}

          {/* json: rect(20,20,260,48) text@(150,44) sub@(150,58) */}
          <motion.rect x={20} y={20} width={260} height={48} rx={8} strokeWidth={1.5}
            animate={{ fill: nf('json'), stroke: ns('json') }} transition={{ duration: 0.4 }} />
          <motion.text x={150} y={44} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('json') }} transition={{ duration: 0.4 }}>
            .tasks/task_*.json
          </motion.text>
          <motion.text x={150} y={58} textAnchor="middle" fontSize={9} fontFamily="var(--font-mono)"
            animate={{ fill: nt('json') }} transition={{ duration: 0.4 }}>
            blockedBy, blocks
          </motion.text>

          {/* list: rect(20,84,260,40) text@(150,108) */}
          <motion.rect x={20} y={84} width={260} height={40} rx={8} strokeWidth={1.5}
            animate={{ fill: nf('list'), stroke: ns('list') }} transition={{ duration: 0.4 }} />
          <motion.text x={150} y={108} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('list') }} transition={{ duration: 0.4 }}>
            task_list() → readdir, parse, sort
          </motion.text>

          {/* find: rect(20,140,260,40) text@(150,164) */}
          <motion.rect x={20} y={140} width={260} height={40} rx={8} strokeWidth={1.5}
            animate={{ fill: nf('find'), stroke: ns('find') }} transition={{ duration: 0.4 }} />
          <motion.text x={150} y={164} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('find') }} transition={{ duration: 0.4 }}>
            available = blockedBy.length === 0
          </motion.text>

          {/* acquire: rect(20,196,260,40) text@(150,220) */}
          <motion.rect x={20} y={196} width={260} height={40} rx={8} strokeWidth={1.5}
            animate={{ fill: nf('acquire'), stroke: ns('acquire') }} transition={{ duration: 0.4 }} />
          <motion.text x={150} y={220} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('acquire') }} transition={{ duration: 0.4 }}>
            task_update(id, in_progress)
          </motion.text>

          {/* execute: rect(20,252,260,40) text@(150,276) */}
          <motion.rect x={20} y={252} width={260} height={40} rx={8} strokeWidth={1.5}
            animate={{ fill: nf('execute'), stroke: ns('execute') }} transition={{ duration: 0.4 }} />
          <motion.text x={150} y={276} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('execute') }} transition={{ duration: 0.4 }}>
            Agent: bash, edit_file, ...
          </motion.text>

          {/* complete: rect(20,308,260,40) text@(150,332) */}
          <motion.rect x={20} y={308} width={260} height={40} rx={8} strokeWidth={1.5}
            animate={{ fill: nf('complete'), stroke: ns('complete') }} transition={{ duration: 0.4 }} />
          <motion.text x={150} y={332} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('complete') }} transition={{ duration: 0.4 }}>
            task_update(id, completed)
          </motion.text>

          {/* unblock: rect(20,364,260,44) text@(150,390) */}
          <motion.rect x={20} y={364} width={260} height={44} rx={8} strokeWidth={1.5}
            animate={{ fill: nf('unblock'), stroke: ns('unblock') }} transition={{ duration: 0.4 }} />
          <motion.text x={150} y={390} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('unblock') }} transition={{ duration: 0.4 }}>
            blockedBy.filter(≠ completedId)
          </motion.text>

          {/* --- Right panel: static dependency graph --- */}
          <g transform="translate(310, 60)">
            <rect x={0} y={0} width={200} height={180} rx={8} fill="#1e293b" stroke="#334155" />
            <text x={100} y={20} textAnchor="middle" fontSize={10} fill={PAL.nodeText} fontFamily="var(--font-mono)">
              Dependency graph
            </text>
            <circle cx={50} cy={55} r={18} fill="#0f172a" stroke="#334155" />
            <text x={50} y={60} textAnchor="middle" fontSize={11} fill={PAL.nodeText} fontFamily="var(--font-mono)">1</text>
            <circle cx={100} cy={55} r={18} fill="#0f172a" stroke="#334155" />
            <text x={100} y={60} textAnchor="middle" fontSize={11} fill={PAL.nodeText} fontFamily="var(--font-mono)">2</text>
            <circle cx={150} cy={55} r={18} fill="#0f172a" stroke="#334155" />
            <text x={150} y={60} textAnchor="middle" fontSize={11} fill={PAL.nodeText} fontFamily="var(--font-mono)">3</text>
            <circle cx={100} cy={110} r={18} fill="#0f172a" stroke="#334155" />
            <text x={100} y={115} textAnchor="middle" fontSize={11} fill={PAL.nodeText} fontFamily="var(--font-mono)">4</text>
            <path d="M50,73 L85,97" stroke="#334155" fill="none" strokeWidth={1} />
            <path d="M100,73 L100,92" stroke="#334155" fill="none" strokeWidth={1} />
            <path d="M150,73 L115,97" stroke="#334155" fill="none" strokeWidth={1} />
            <text x={100} y={145} textAnchor="middle" fontSize={9} fill="#64748b" fontFamily="var(--font-mono)">
              4 blockedBy: [1,2,3]
            </text>
            <text x={100} y={160} textAnchor="middle" fontSize={9} fill="#64748b" fontFamily="var(--font-mono)">
              1 done → 4.blockedBy = [2,3]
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
