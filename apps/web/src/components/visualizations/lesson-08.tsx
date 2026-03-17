'use client'
import { motion, AnimatePresence } from 'framer-motion'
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
  doneFill: '#052e16',
  doneStroke: '#10b981',
  doneText: '#6ee7b7',
}

const STEPS = {
  en: [
    { title: 'File-Based Tasks', desc: 'Each task is a JSON file in .tasks/. Tasks survive restarts and context compaction.' },
    { title: 'Start T1', desc: 'T1 has no blockedBy. It can start immediately.' },
    { title: 'T1 Complete', desc: 'Completing T1 removes it from T2 and T3\'s blockedBy list. Both are now available.' },
    { title: 'Parallel Work', desc: 'T2 and T3 have no dependency on each other. Both run simultaneously.' },
    { title: 'Partial Unblock', desc: 'T4 depends on BOTH T2 and T3. It waits for T3 to finish.' },
    { title: 'T4 Unblocked', desc: 'T3 completes. T4 is now fully unblocked and starts.' },
    { title: 'Pipeline Complete', desc: 'File-based state means any agent can resume this pipeline after a restart.' },
  ],
  zh: [
    { title: '基于文件的任务', desc: '每个任务是 .tasks/ 中的一个 JSON 文件，跨重启和上下文压缩持久化。' },
    { title: '启动 T1', desc: 'T1 没有 blockedBy，可以立即开始。' },
    { title: 'T1 完成', desc: '完成 T1 将其从 T2 和 T3 的 blockedBy 列表中移除，两者现在可用。' },
    { title: '并行工作', desc: 'T2 和 T3 互不依赖，两者同时运行。' },
    { title: '部分解锁', desc: 'T4 同时依赖 T2 和 T3，等待 T3 完成。' },
    { title: 'T4 解锁', desc: 'T3 完成，T4 现在完全解锁并开始。' },
    { title: '流水线完成', desc: '基于文件的状态意味着任何 Agent 都可以在重启后恢复这条流水线。' },
  ],
}

type TaskStatus = 'pending' | 'in_progress' | 'done'

interface Task {
  id: string
  label: string
  file: string
  cx: number
  cy: number
}

const TASKS: Task[] = [
  { id: 'T1', label: 'T1', file: 'task_1.json', cx: 80, cy: 100 },
  { id: 'T2', label: 'T2', file: 'task_2.json', cx: 240, cy: 50 },
  { id: 'T3', label: 'T3', file: 'task_3.json', cx: 240, cy: 150 },
  { id: 'T4', label: 'T4', file: 'task_4.json', cx: 400, cy: 100 },
  { id: 'T5', label: 'T5', file: 'task_5.json', cx: 560, cy: 100 },
]

const TASK_DESCS: Record<string, string> = {
  T1: 'Setup project',
  T2: 'Build auth',
  T3: 'Build API',
  T4: 'Integration',
  T5: 'Deploy',
}

const TASK_STATES: Record<string, TaskStatus>[] = [
  { T1: 'pending', T2: 'pending', T3: 'pending', T4: 'pending', T5: 'pending' },
  { T1: 'in_progress', T2: 'pending', T3: 'pending', T4: 'pending', T5: 'pending' },
  { T1: 'done', T2: 'pending', T3: 'pending', T4: 'pending', T5: 'pending' },
  { T1: 'done', T2: 'in_progress', T3: 'in_progress', T4: 'pending', T5: 'pending' },
  { T1: 'done', T2: 'done', T3: 'in_progress', T4: 'pending', T5: 'pending' },
  { T1: 'done', T2: 'done', T3: 'done', T4: 'in_progress', T5: 'pending' },
  { T1: 'done', T2: 'done', T3: 'done', T4: 'done', T5: 'done' },
]

const EDGES = [
  { from: 'T1', to: 'T2', d: 'M145,100 C165,100 155,50 175,50' },
  { from: 'T1', to: 'T3', d: 'M145,100 C165,100 155,150 175,150' },
  { from: 'T2', to: 'T4', d: 'M305,50 C325,50 315,100 335,100' },
  { from: 'T3', to: 'T4', d: 'M305,150 C325,150 315,100 335,100' },
  { from: 'T4', to: 'T5', d: 'M465,100 L495,100' },
]

const ACTIVE_EDGES: string[][] = [
  [],
  [],
  ['T1->T2', 'T1->T3'],
  ['T1->T2', 'T1->T3'],
  ['T1->T2', 'T1->T3', 'T2->T4'],
  ['T1->T2', 'T1->T3', 'T2->T4', 'T3->T4'],
  ['T1->T2', 'T1->T3', 'T2->T4', 'T3->T4', 'T4->T5'],
]

const NW = 130
const NH = 44

function nodeFill(status: TaskStatus) {
  if (status === 'done') return PAL.doneFill
  if (status === 'in_progress') return PAL.activeNodeFill
  return PAL.nodeFill
}
function nodeStroke(status: TaskStatus) {
  if (status === 'done') return PAL.doneStroke
  if (status === 'in_progress') return PAL.activeNodeStroke
  return PAL.nodeStroke
}
function nodeText(status: TaskStatus) {
  if (status === 'done') return PAL.doneText
  if (status === 'in_progress') return PAL.activeNodeText
  return PAL.nodeText
}
function statusLabel(status: TaskStatus) {
  if (status === 'done') return '✓'
  if (status === 'in_progress') return '▶'
  return '○'
}

export default function Lesson08Viz({ locale = 'en' }: { locale?: string }) {
  const steps = STEPS[locale === 'zh' ? 'zh' : 'en']
  const { currentStep, totalSteps, next, prev, reset, isPlaying, toggleAutoPlay } =
    useSteppedVisualization({ totalSteps: 7, autoPlayInterval: 2200 })

  const taskState = TASK_STATES[currentStep]
  const activeEdges = ACTIVE_EDGES[currentStep]

  const isEdgeActive = (key: string) => activeEdges.includes(key)

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#1e293b] bg-[#0f172a] p-4 sm:p-5">
        <p className="mb-3 font-mono text-[11px] text-[#475569]">.tasks/ — dependency graph</p>

        <svg viewBox="0 0 640 200" className="w-full" style={{ maxHeight: 200 }}>
          <defs>
            <marker id="l08-a" markerWidth="7" markerHeight="5" refX="6" refY="2.5" orient="auto">
              <polygon points="0 0,7 2.5,0 5" fill={PAL.edgeStroke} />
            </marker>
            <marker id="l08-aa" markerWidth="7" markerHeight="5" refX="6" refY="2.5" orient="auto">
              <polygon points="0 0,7 2.5,0 5" fill={PAL.activeEdgeStroke} />
            </marker>
          </defs>

          {/* Edges */}
          {EDGES.map(edge => {
            const key = `${edge.from}->${edge.to}`
            const active = isEdgeActive(key)
            return (
              <motion.path key={key} d={edge.d} fill="none"
                animate={{
                  stroke: active ? PAL.activeEdgeStroke : PAL.edgeStroke,
                  strokeWidth: active ? 2 : 1.5,
                }}
                transition={{ duration: 0.4 }}
                markerEnd={active ? 'url(#l08-aa)' : 'url(#l08-a)'} />
            )
          })}

          {/* Nodes */}
          {TASKS.map(task => {
            const status = taskState[task.id]
            const x = task.cx - NW / 2
            const y = task.cy - NH / 2
            return (
              <g key={task.id}>
                <motion.rect x={x} y={y} width={NW} height={NH} rx={8} strokeWidth={1.5}
                  animate={{ fill: nodeFill(status), stroke: nodeStroke(status) }}
                  transition={{ duration: 0.4 }} />

                <motion.text x={task.cx} y={task.cy - 4} textAnchor="middle"
                  fontSize={13} fontWeight={700} fontFamily="var(--font-mono)"
                  animate={{ fill: nodeText(status) }} transition={{ duration: 0.4 }}>
                  {task.label}
                </motion.text>

                <motion.text x={task.cx} y={task.cy + 11} textAnchor="middle"
                  fontSize={9} fontFamily="var(--font-mono)"
                  animate={{ fill: nodeText(status) + 'bb' }} transition={{ duration: 0.4 }}>
                  {TASK_DESCS[task.id]}
                </motion.text>

                {/* status badge */}
                <AnimatePresence>
                  {status !== 'pending' && (
                    <motion.text key={`${task.id}-${status}`}
                      x={task.cx + NW / 2 - 10} y={task.cy - NH / 2 + 12}
                      textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
                      initial={{ opacity: 0, scale: 0.5 }}
                      animate={{ opacity: 1, scale: 1, fill: nodeText(status) }}
                      exit={{ opacity: 0 }}
                      style={{ transformOrigin: `${task.cx + NW / 2 - 10}px ${task.cy - NH / 2 + 12}px` }}>
                      {statusLabel(status)}
                    </motion.text>
                  )}
                </AnimatePresence>

                {/* file name below node */}
                <text x={task.cx} y={task.cy + NH / 2 + 14} textAnchor="middle"
                  fontSize={8} fontFamily="var(--font-mono)" fill="#334155">
                  {task.file}
                </text>

                {/* pulsing dot for in_progress */}
                {status === 'in_progress' && (
                  <motion.circle cx={task.cx - NW / 2 + 10} cy={task.cy - NH / 2 + 10} r={3}
                    fill={PAL.activeNodeStroke}
                    animate={{ opacity: [1, 0.2, 1] }} transition={{ repeat: Infinity, duration: 0.8 }} />
                )}
              </g>
            )
          })}
        </svg>

        {/* Status legend */}
        <div className="mt-3 flex flex-wrap gap-3 border-t border-[#1e293b] pt-3">
          {([
            { status: 'pending' as TaskStatus, label: 'Pending' },
            { status: 'in_progress' as TaskStatus, label: 'In Progress' },
            { status: 'done' as TaskStatus, label: 'Done' },
          ]).map(item => (
            <div key={item.status} className="flex items-center gap-1.5">
              <div className="h-3 w-3 rounded-sm border" style={{
                backgroundColor: nodeFill(item.status),
                borderColor: nodeStroke(item.status),
              }} />
              <span className="font-mono text-[10px]" style={{ color: nodeText(item.status) }}>
                {item.label}
              </span>
            </div>
          ))}
          <div className="ml-auto font-mono text-[10px] text-[#334155]">
            {Object.values(taskState).filter(s => s === 'done').length}/{TASKS.length} done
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
