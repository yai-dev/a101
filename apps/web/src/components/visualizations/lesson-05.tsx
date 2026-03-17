'use client'
import { motion, AnimatePresence } from 'framer-motion'
import { useSteppedVisualization } from '@/hooks/useSteppedVisualization'
import { StepControls } from '@/components/visualizations/shared/StepControls'

const STEPS = {
  en: [
    { title: 'The Plan', desc: 'Todo tool gives the model a visible plan. All tasks start as pending.' },
    { title: 'Round 1 – Idle', desc: 'Model does work but doesn\'t touch todos. Drift Guard counter increments.' },
    { title: 'Round 2 – Still Idle', desc: 'Two rounds without a todo update. Drift Guard pressure builds.' },
    { title: 'Drift Guard Fires!', desc: '<reminder>Update your todos.</reminder> injected before next LLM call.' },
    { title: 'Task Complete', desc: 'Model completes the task. Drift Guard resets to 0.' },
    { title: 'Self-Directed', desc: 'Model voluntarily picks the next task.' },
    { title: 'Progress', desc: 'Visible plan + Drift Guard pressure = reliable multi-step execution.' },
  ],
  zh: [
    { title: '计划', desc: 'todo 工具给模型一个可见的计划，所有任务从 pending 开始。' },
    { title: '第一轮——空转', desc: '模型在工作但没有更新 todo。Drift Guard 计数器递增。' },
    { title: '第二轮——继续空转', desc: '两轮没有更新 todo，压力累积。' },
    { title: 'Drift Guard 触发！', desc: '<reminder>Update your todos.</reminder> 在下次 LLM 调用前注入。' },
    { title: '任务完成', desc: '模型完成任务，Drift Guard 重置为 0。' },
    { title: '自主推进', desc: '模型主动领取下一个任务。' },
    { title: '进展', desc: '可见计划 + Drift Guard 压力 = 可靠的多步骤执行。' },
  ],
}

const TASKS = [
  { id: 't1', label: 'Write auth tests' },
  { id: 't2', label: 'Fix mobile layout' },
  { id: 't3', label: 'Add error handling' },
  { id: 't4', label: 'Update config loader' },
]

type TaskStatus = 'pending' | 'in_progress' | 'done'

const TASK_STATES: Record<string, TaskStatus>[] = [
  { t1: 'pending', t2: 'pending', t3: 'pending', t4: 'pending' },
  { t1: 'pending', t2: 'pending', t3: 'pending', t4: 'pending' },
  { t1: 'pending', t2: 'pending', t3: 'pending', t4: 'pending' },
  { t1: 'in_progress', t2: 'pending', t3: 'pending', t4: 'pending' },
  { t1: 'done', t2: 'pending', t3: 'pending', t4: 'pending' },
  { t1: 'done', t2: 'in_progress', t3: 'pending', t4: 'pending' },
  { t1: 'done', t2: 'done', t3: 'done', t4: 'in_progress' },
]

const NAG_VALUES = [0, 1, 2, 3, 0, 0, 0]
const NAG_FIRES = [false, false, false, true, false, false, false]

const COLS: { id: TaskStatus; label: string; color: string }[] = [
  { id: 'pending', label: 'Pending', color: '#475569' },
  { id: 'in_progress', label: 'In Progress', color: '#2dd4bf' },
  { id: 'done', label: 'Done', color: '#10b981' },
]

function TaskCard({ task, status }: { task: typeof TASKS[0]; status: TaskStatus }) {
  const borderColor = status === 'done' ? '#10b981' : status === 'in_progress' ? '#2dd4bf' : '#334155'
  const bgColor = status === 'done' ? '#052e16' : status === 'in_progress' ? '#134e4a' : '#0f172a'
  const textColor = status === 'done' ? '#6ee7b7' : status === 'in_progress' ? '#f1f5f9' : '#94a3b8'

  return (
    <motion.div layout layoutId={task.id}
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.85 }}
      transition={{ duration: 0.35, type: 'spring', bounce: 0.2 }}
      style={{ borderColor, backgroundColor: bgColor }}
      className="rounded-lg border px-2.5 py-2">
      <div className="font-mono text-[10px] font-medium" style={{ color: textColor }}>
        {task.label}
      </div>
      {status === 'in_progress' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          className="mt-0.5 flex items-center gap-1">
          <motion.div className="h-1.5 w-1.5 rounded-full bg-teal-400"
            animate={{ opacity: [1, 0.2, 1] }} transition={{ repeat: Infinity, duration: 0.8 }} />
          <span className="font-mono text-[9px] text-teal-300">working…</span>
        </motion.div>
      )}
    </motion.div>
  )
}

export default function Lesson05Viz({ locale = 'en' }: { locale?: string }) {
  const { currentStep, totalSteps, next, prev, reset, isPlaying, toggleAutoPlay } =
    useSteppedVisualization({ totalSteps: 7, autoPlayInterval: 2200 })

  const steps = STEPS[locale === 'zh' ? 'zh' : 'en']
  const taskState = TASK_STATES[currentStep]
  const nagValue = NAG_VALUES[currentStep]
  const nagFires = NAG_FIRES[currentStep]

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#1e293b] bg-[#0f172a] p-4 sm:p-5">

        {/* Nag gauge */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-1.5">
            <span className="font-mono text-[11px] text-[#475569]">Drift Guard</span>
            <span className="font-mono text-[11px]" style={{ color: nagFires ? '#ef4444' : '#475569' }}>
              {nagValue}/3
            </span>
          </div>
          <div className="flex gap-1.5">
            {[1, 2, 3].map(i => (
              <motion.div key={i} className="h-2 flex-1 rounded-full"
                animate={{
                  backgroundColor: i <= nagValue
                    ? (nagFires ? '#ef4444' : '#0d9488')
                    : '#1e293b',
                }}
                transition={{ duration: 0.3, delay: i * 0.06 }} />
            ))}
          </div>
        </div>

        {/* NAG FIRES banner */}
        <AnimatePresence>
          {nagFires && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.3 }}
              className="mb-3 rounded-lg border border-red-500/50 bg-red-500/15 px-3 py-2">
              <motion.div animate={{ opacity: [1, 0.5, 1] }} transition={{ repeat: Infinity, duration: 0.9 }}>
                <span className="font-mono text-xs font-bold text-red-400">SYSTEM: </span>
                <span className="font-mono text-xs text-red-300">
                  &lt;reminder&gt;Update your todos.&lt;/reminder&gt;
                </span>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Kanban columns */}
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          {COLS.map(col => (
            <div key={col.id}>
              <div className="mb-2 flex items-center gap-1.5">
                <div className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: col.color }} />
                <span className="font-mono text-[10px]" style={{ color: col.color }}>{col.label}</span>
                <span className="font-mono text-[10px] text-[#334155]">
                  ({TASKS.filter(t => taskState[t.id] === col.id).length})
                </span>
              </div>
              <div className="min-h-[140px] rounded-lg border border-[#1e293b] bg-[#020617] p-1.5 space-y-1.5">
                <AnimatePresence>
                  {TASKS.filter(t => taskState[t.id] === col.id).map(task => (
                    <TaskCard key={task.id} task={task} status={col.id} />
                  ))}
                </AnimatePresence>
              </div>
            </div>
          ))}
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
