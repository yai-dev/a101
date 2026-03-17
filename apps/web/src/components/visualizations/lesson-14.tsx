'use client'
import { motion, AnimatePresence } from 'framer-motion'
import { useSteppedVisualization } from '@/hooks/useSteppedVisualization'
import { StepControls } from '@/components/visualizations/shared/StepControls'

const STEPS = {
  en: [
    { title: 'Self-Governing Agents', desc: 'No coordinator. Agents use an idle→poll→claim→work cycle to self-assign tasks.' },
    { title: 'Idle Timer', desc: 'Agent counts idle rounds. After timeout, it switches to poll mode.' },
    { title: 'Poll Task Board', desc: "Agent scans task files. Finds T1: owner='' and blockedBy=[]." },
    { title: 'Atomic Claim', desc: 'acquireTask(): rename task_1.json → task_1.json.claiming atomically. If rename fails, another agent claimed it first.' },
    { title: 'Working', desc: "Agent writes its name into owner field. Starts execution." },
    { title: 'Independent Polling', desc: "Agent-2 polls simultaneously. Claims T2 — no conflict, different file." },
    { title: 'Task Complete', desc: 'Agent completes T1. Status→completed, owner cleared. Agent returns to idle.' },
    { title: 'Self-Organization', desc: 'No lead agent needed. Polling + timeout = emergent coordination.' },
  ],
  zh: [
    { title: '自治 Agent', desc: '没有协调员。Agent 使用 idle→poll→claim→work 循环自我分配任务。' },
    { title: '空闲计时器', desc: 'Agent 统计空闲轮次，超时后切换到 poll 模式。' },
    { title: '轮询任务板', desc: "Agent 扫描任务文件，找到 T1：owner='' 且 blockedBy=[]。" },
    { title: '原子认领', desc: 'acquireTask()：将 task_1.json 原子重命名为 task_1.json.claiming。如果重命名失败，说明被其他 Agent 先认领了。' },
    { title: '工作中', desc: 'Agent 将自己的名字写入 owner 字段，开始执行。' },
    { title: '独立轮询', desc: 'Agent-2 同时轮询，认领 T2——无冲突，不同文件。' },
    { title: '任务完成', desc: 'Agent 完成 T1，状态→completed，owner 清空，Agent 返回空闲。' },
    { title: '自我组织', desc: '无需 Lead Agent，轮询 + 超时 = 涌现式协调。' },
  ],
}

const FSM_STATES = [
  { id: 'idle', label: 'idle', cx: 100, cy: 60, color: '#64748b', activeFill: '#1e293b' },
  { id: 'poll', label: 'poll', cx: 178, cy: 130, color: '#f59e0b', activeFill: '#292000' },
  { id: 'claim', label: 'claim', cx: 100, cy: 200, color: '#3b82f6', activeFill: '#001c3d' },
  { id: 'work', label: 'work', cx: 22, cy: 130, color: '#10b981', activeFill: '#00221a' },
]

const FSM_EDGES = [
  { from: 'idle', to: 'poll', label: 'timeout' },
  { from: 'poll', to: 'claim', label: 'found task' },
  { from: 'claim', to: 'work', label: 'renamed ok' },
  { from: 'work', to: 'idle', label: 'done' },
  { from: 'poll', to: 'idle', label: 'no tasks' },
]

type TaskStatus = 'unclaimed' | 'claiming' | 'active' | 'completed'

interface Task {
  id: string
  subject: string
  status: TaskStatus
  owner: string
  highlight: boolean
}

function getActiveFSMState(step: number): string | null {
  if (step === 1) return 'idle'
  if (step === 2) return 'poll'
  if (step === 3) return 'claim'
  if (step >= 4 && step <= 5) return 'work'
  if (step === 6) return 'idle'
  if (step === 7) return 'work'
  return null
}

function getTasks(step: number): Task[] {
  const base: Task[] = [
    { id: 'T1', subject: 'Fix auth bug', status: 'unclaimed', owner: '—', highlight: false },
    { id: 'T2', subject: 'Add rate limiter', status: 'unclaimed', owner: '—', highlight: false },
    { id: 'T3', subject: 'Write tests', status: 'unclaimed', owner: '—', highlight: false },
    { id: 'T4', subject: 'Update API docs', status: 'unclaimed', owner: '—', highlight: false },
  ]

  if (step >= 2) base[0].highlight = true
  if (step === 3) { base[0].status = 'claiming'; base[0].owner = '...' }
  if (step >= 4) { base[0].status = 'active'; base[0].owner = 'agent-1'; base[0].highlight = false }
  if (step >= 5) { base[1].status = 'active'; base[1].owner = 'agent-2' }
  if (step >= 6) { base[0].status = 'completed'; base[0].owner = '—' }
  if (step >= 7) { base[2].status = 'claiming'; base[2].owner = '...' }

  return base
}

const STATUS_COLORS: Record<TaskStatus, string> = {
  unclaimed: 'text-slate-500',
  claiming: 'text-amber-400',
  active: 'text-emerald-400',
  completed: 'text-slate-600 line-through',
}

export default function Lesson14Viz({ locale = 'en' }: { locale?: string }) {
  const steps = STEPS[locale === 'zh' ? 'zh' : 'en']
  const { currentStep, totalSteps, next, prev, reset, isPlaying, toggleAutoPlay } =
    useSteppedVisualization({ totalSteps: 8, autoPlayInterval: 2200 })

  const activeFSM = getActiveFSMState(currentStep)
  const tasks = getTasks(currentStep)

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#1e293b] bg-[#0f172a] p-4 sm:p-5">
        <div className="flex gap-4 items-start">
          {/* Left: FSM diagram */}
          <div className="shrink-0">
            <div className="text-[10px] text-slate-600 font-mono mb-1 text-center">agent-1 FSM</div>
            <svg viewBox="-10 10 220 220" width="130" height="130">
              {/* Edges */}
              {FSM_EDGES.map((edge) => {
                const from = FSM_STATES.find(s => s.id === edge.from)!
                const to = FSM_STATES.find(s => s.id === edge.to)!
                const mx = (from.cx + to.cx) / 2
                const my = (from.cy + to.cy) / 2
                const dx = to.cx - from.cx
                const dy = to.cy - from.cy
                const len = Math.sqrt(dx * dx + dy * dy)
                const startX = from.cx + (dx / len) * 16
                const startY = from.cy + (dy / len) * 16
                const endX = to.cx - (dx / len) * 16
                const endY = to.cy - (dy / len) * 16
                return (
                  <g key={`${edge.from}-${edge.to}`}>
                    <line x1={startX} y1={startY} x2={endX} y2={endY}
                      stroke="#334155" strokeWidth="1" markerEnd="url(#fsmArr)" />
                    <text x={mx} y={my - 3} textAnchor="middle" fill="#475569" fontSize="6.5" fontFamily="var(--font-mono)">
                      {edge.label}
                    </text>
                  </g>
                )
              })}

              {/* Nodes */}
              {FSM_STATES.map((s) => {
                const isActive = activeFSM === s.id
                return (
                  <g key={s.id}>
                    <motion.circle
                      cx={s.cx} cy={s.cy} r="16"
                      fill={isActive ? s.activeFill : '#0f172a'}
                      stroke={isActive ? s.color : '#334155'}
                      strokeWidth={isActive ? 2 : 1}
                      animate={isActive ? { strokeWidth: [1.5, 2.5, 1.5] } : {}}
                      transition={{ duration: 1, repeat: Infinity }}
                    />
                    <text x={s.cx} y={s.cy + 4} textAnchor="middle"
                      fill={isActive ? s.color : '#475569'}
                      fontSize="8.5" fontWeight="600" fontFamily="var(--font-mono)">
                      {s.label}
                    </text>
                  </g>
                )
              })}

              <defs>
                <marker id="fsmArr" markerWidth="5" markerHeight="5" refX="4" refY="2.5" orient="auto">
                  <path d="M0,0 L0,5 L5,2.5 z" fill="#334155" />
                </marker>
              </defs>
            </svg>

            {/* Agent-2 FSM indicator (steps 5+) */}
            <AnimatePresence>
              {currentStep >= 5 && (
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mt-1"
                >
                  <div className="text-[10px] text-slate-600 font-mono mb-0.5 text-center">agent-2 FSM</div>
                  <svg viewBox="-10 10 220 220" width="130" height="70">
                    {FSM_EDGES.map((edge) => {
                      const from = FSM_STATES.find(s => s.id === edge.from)!
                      const to = FSM_STATES.find(s => s.id === edge.to)!
                      const dx = to.cx - from.cx
                      const dy = to.cy - from.cy
                      const len = Math.sqrt(dx * dx + dy * dy)
                      return (
                        <line key={`a2-${edge.from}-${edge.to}`}
                          x1={from.cx + (dx / len) * 16} y1={from.cy + (dy / len) * 16}
                          x2={to.cx - (dx / len) * 16} y2={to.cy - (dy / len) * 16}
                          stroke="#1e293b" strokeWidth="0.8" />
                      )
                    })}
                    {FSM_STATES.map((s) => {
                      const isActive2 = currentStep >= 5 && s.id === 'work'
                      return (
                        <g key={s.id}>
                          <circle cx={s.cx} cy={s.cy} r="16"
                            fill="#0f172a" stroke={isActive2 ? s.color : '#1e293b'} strokeWidth={isActive2 ? 1.5 : 0.8} />
                          <text x={s.cx} y={s.cy + 4} textAnchor="middle"
                            fill={isActive2 ? s.color : '#334155'} fontSize="8" fontFamily="var(--font-mono)">
                            {s.label}
                          </text>
                        </g>
                      )
                    })}
                  </svg>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Right: Task board */}
          <div className="flex-1 min-w-0">
            <div className="text-[10px] text-slate-600 font-mono mb-2">task board</div>
            <div className="rounded border border-slate-800 overflow-hidden">
              {/* Header */}
              <div className="grid grid-cols-[40px_1fr_70px_60px] bg-slate-800/50 px-2 py-1.5 text-[10px] font-mono text-slate-500 gap-1">
                <span>ID</span>
                <span>Subject</span>
                <span>Status</span>
                <span>Owner</span>
              </div>
              {/* Rows */}
              <AnimatePresence>
                {tasks.map((task) => (
                  <motion.div
                    key={task.id}
                    layout
                    className={`grid grid-cols-[40px_1fr_70px_60px] px-2 py-1.5 text-xs font-mono gap-1 border-t border-slate-800/60 transition-colors ${task.highlight ? 'bg-amber-950/20' : ''}`}
                    animate={task.highlight ? { backgroundColor: ['#0f172a', '#1a1500', '#0f172a'] } : {}}
                    transition={{ duration: 1.2, repeat: Infinity }}
                  >
                    <span className="text-slate-500">{task.id}</span>
                    <span className="text-slate-300 truncate">{task.subject}</span>
                    <span className={STATUS_COLORS[task.status]}>
                      {task.status === 'claiming' ? (
                        <motion.span animate={{ opacity: [0.4, 1, 0.4] }} transition={{ duration: 0.8, repeat: Infinity }}>
                          claiming…
                        </motion.span>
                      ) : task.status}
                    </span>
                    <span className={task.owner === '—' ? 'text-slate-700' : 'text-teal-400'}>{task.owner}</span>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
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
