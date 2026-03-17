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
    { title: 'Agent starts in IDLE state', desc: 'Autonomous agent begins. Polling loop: inbox + findAvailableTasks().' },
    { title: 'Checks for available work', desc: 'findAvailableTasks() scans .tasks/*.json for Pending, no owner, not blocked.' },
    { title: 'Transitions to WORK', desc: 'acquireTask() claims task via rename lock. Messages get new task context.' },
    { title: 'Executes task in WORK state', desc: 'Agent loop: drain inbox, LLM, tools. complete_task when done.' },
    { title: 'Task complete → check for more', desc: 'idle tool called. wentIdle = true. Break to IDLE phase.' },
    { title: 'No more work → IDLE', desc: 'POLL_INTERVAL sleep. Check inbox + findAvailableTasks. IDLE_TIMEOUT → exit.' },
    { title: 'New task arrives → back to WORK', desc: 'Inbox has message OR acquireTask succeeds. identityBlock(), resume.' },
  ],
  zh: [
    { title: '代理从 IDLE 状态开始', desc: '自主代理启动。轮询循环：inbox + findAvailableTasks()。' },
    { title: '检查可用工作', desc: 'findAvailableTasks() 扫描 .tasks/*.json 查找 Pending、无主、未阻塞。' },
    { title: '转换到 WORK', desc: 'acquireTask() 通过 rename 锁认领任务。消息获得新任务上下文。' },
    { title: '在 WORK 状态执行任务', desc: '代理循环：清空收件箱、LLM、工具。完成时 complete_task。' },
    { title: '任务完成 → 检查更多', desc: '调用 idle 工具。wentIdle = true。跳出到 IDLE 阶段。' },
    { title: '无更多工作 → IDLE', desc: 'POLL_INTERVAL 休眠。检查 inbox + findAvailableTasks。IDLE_TIMEOUT → 退出。' },
    { title: '新任务到达 → 回到 WORK', desc: '收件箱有消息或 acquireTask 成功。identityBlock()，恢复。' },
  ],
}

const ACTIVE_NODES: string[][] = [
  ['idle'],
  ['checkWork'],
  ['work', 'checkWork'],
  ['work', 'execute'],
  ['complete'],
  ['idle', 'poll', 'timeout'],
  ['resume', 'work'],
]

const ACTIVE_EDGES: string[][] = [
  [],
  ['idle->check'],
  ['check->work'],
  ['work->execute'],
  ['execute->idle'],
  ['idle->poll'],
  ['poll->work'],
]

export default function Lesson15DeepDive({ locale = 'en' }: { locale?: string }) {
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
  const em = (k: string) => ae.includes(k) ? 'url(#dd15-aa)' : 'url(#dd15-a)'

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#1e293b] bg-[#0f172a] p-4 sm:p-5">
        <p className="mb-3 font-mono text-[11px] text-[#475569]">
          5.3-autonomous.ts — WORK/IDLE state machine execution trace
        </p>
        <svg viewBox="0 0 480 420" className="w-full" style={{ maxHeight: 420 }}>
          <defs>
            <marker id="dd15-a" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
              <polygon points="0 0,8 3,0 6" fill={PAL.edgeStroke} />
            </marker>
            <marker id="dd15-aa" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
              <polygon points="0 0,8 3,0 6" fill={PAL.activeEdgeStroke} />
            </marker>
          </defs>

          {/* ── Edges ── */}
          <motion.path d="M210,100 L220,58" fill="none" strokeWidth={ew('idle->check')}
            animate={{ stroke: es('idle->check') }} markerEnd={em('idle->check')} />
          <motion.path d="M310,76 L360,178" fill="none" strokeWidth={ew('check->work')}
            animate={{ stroke: es('check->work') }} markerEnd={em('check->work')} />
          <text x={340} y={130} fontSize={8} fontFamily="var(--font-mono)" fill={PAL.nodeText}>acquireTask</text>
          <motion.path d="M360,262 L360,290" fill="none" strokeWidth={ew('work->execute')}
            animate={{ stroke: es('work->execute') }} markerEnd={em('work->execute')} />
          <motion.path d="M360,326 L360,342" fill="none" strokeWidth={1.5}
            animate={{ stroke: an.includes('complete') ? PAL.activeEdgeStroke : PAL.edgeStroke }}
            markerEnd={an.includes('complete') ? 'url(#dd15-aa)' : 'url(#dd15-a)'} />
          <motion.path d="M280,358 L175,135" fill="none" strokeWidth={ew('execute->idle')}
            strokeDasharray="6 4" animate={{ stroke: es('execute->idle') }} markerEnd={em('execute->idle')} />
          <text x={210} y={240} fontSize={8} fontFamily="var(--font-mono)" fill={PAL.nodeText}>wentIdle</text>
          <motion.path d="M70,100 L70,180" fill="none" strokeWidth={ew('idle->poll')}
            animate={{ stroke: es('idle->poll') }} markerEnd={em('idle->poll')} />
          <motion.path d="M105,224 L200,396" fill="none" strokeWidth={ew('poll->work')}
            strokeDasharray="4 2" animate={{ stroke: es('poll->work') }} markerEnd={em('poll->work')} />
          <motion.path d="M400,396 L400,262" fill="none" strokeWidth={1.5} strokeDasharray="4 2"
            animate={{ stroke: an.includes('resume') ? PAL.activeEdgeStroke : PAL.edgeStroke }}
            markerEnd={an.includes('resume') ? 'url(#dd15-aa)' : 'url(#dd15-a)'} />

          {/* ── Nodes ── */}
          <motion.ellipse cx={140} cy={100} rx={70} ry={38} strokeWidth={2}
            animate={{ fill: nf('idle'), stroke: ns('idle') }} />
          <motion.text x={140} y={100} textAnchor="middle" fontSize={12} fontWeight={600} fontFamily="var(--font-mono)"
            animate={{ fill: nt('idle') }}>IDLE</motion.text>
          <text x={140} y={118} textAnchor="middle" fontSize={8} fontFamily="var(--font-mono)" fill={PAL.nodeText}>
            poll inbox + tasks
          </text>

          <motion.ellipse cx={360} cy={220} rx={80} ry={42} strokeWidth={2}
            animate={{ fill: nf('work'), stroke: ns('work') }} />
          <motion.text x={360} y={220} textAnchor="middle" fontSize={12} fontWeight={600} fontFamily="var(--font-mono)"
            animate={{ fill: nt('work') }}>WORK</motion.text>
          <text x={360} y={238} textAnchor="middle" fontSize={8} fontFamily="var(--font-mono)" fill={PAL.nodeText}>
            agent loop + tools
          </text>

          <motion.rect x={220} y={40} width={180} height={36} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('checkWork'), stroke: ns('checkWork') }} />
          <motion.text x={310} y={62} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('checkWork') }}>findAvailableTasks()</motion.text>

          <motion.rect x={280} y={290} width={160} height={36} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('execute'), stroke: ns('execute') }} />
          <motion.text x={360} y={312} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('execute') }}>drain → LLM → tools</motion.text>

          <motion.rect x={280} y={342} width={160} height={32} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('complete'), stroke: ns('complete') }} />
          <motion.text x={360} y={362} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('complete') }}>complete_task / idle</motion.text>

          <motion.rect x={40} y={180} width={130} height={44} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('poll'), stroke: ns('poll') }} />
          <motion.text x={105} y={202} textAnchor="middle" fontSize={9} fontFamily="var(--font-mono)"
            animate={{ fill: nt('poll') }}>POLL_INTERVAL</motion.text>
          <text x={105} y={216} textAnchor="middle" fontSize={8} fontFamily="var(--font-mono)" fill={PAL.nodeText}>
            5s sleep
          </text>

          <motion.rect x={40} y={240} width={130} height={28} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('timeout'), stroke: ns('timeout') }} />
          <motion.text x={105} y={258} textAnchor="middle" fontSize={9} fontFamily="var(--font-mono)"
            animate={{ fill: nt('timeout') }}>IDLE_TIMEOUT exit</motion.text>

          <motion.rect x={200} y={380} width={200} height={32} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('resume'), stroke: ns('resume') }} />
          <motion.text x={300} y={400} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('resume') }}>inbox / acquireTask → WORK</motion.text>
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
