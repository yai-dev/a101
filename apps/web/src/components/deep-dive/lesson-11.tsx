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
    { title: 'Main Agent Receives Task', desc: 'User asks for long-running work (e.g. run tests, build).' },
    { title: 'background_run Tool Called', desc: 'Agent calls background_run(command). Returns job ID immediately.' },
    { title: 'Spawn Subprocess', desc: 'JobQueue.enqueue() spawns tsx subprocess with __JOB_ID, __JOB_CMD, __JOB_OUT env.' },
    { title: 'Subprocess Runs Independently', desc: 'Child process executes command. Main agent does not wait.' },
    { title: 'Main Agent Continues', desc: 'Agent proceeds with other work. Can call job_status to poll.' },
    { title: 'jobs.flush() Before LLM Call', desc: 'Each loop: flush() injects completed results as <background-results>.' },
    { title: 'Subprocess Completes', desc: 'Child writes result to .bg-job-{id}.json, exits. Parent polls every 500ms.' },
    { title: 'Results Collected', desc: 'Ready results pushed to messages[]. Agent sees completed job output.' },
  ],
  zh: [
    { title: '主 Agent 接收任务', desc: '用户请求长时间运行的工作（如运行测试、构建）。' },
    { title: '调用 background_run 工具', desc: 'Agent 调用 background_run(command)，立即返回 job ID。' },
    { title: '生成子进程', desc: 'JobQueue.enqueue() 以 __JOB_ID、__JOB_CMD、__JOB_OUT 环境变量生成 tsx 子进程。' },
    { title: '子进程独立运行', desc: '子进程执行命令，主 Agent 不等待。' },
    { title: '主 Agent 继续工作', desc: 'Agent 继续其他工作，可调用 job_status 轮询。' },
    { title: 'LLM 调用前 jobs.flush()', desc: '每轮循环：flush() 将完成结果注入为 <background-results>。' },
    { title: '子进程完成', desc: '子进程将结果写入 .bg-job-{id}.json 后退出，父进程每 500ms 轮询。' },
    { title: '结果收集', desc: '就绪结果推入 messages[]，Agent 看到完成的 job 输出。' },
  ],
}

const ACTIVE_NODES: string[][] = [
  ['main'],
  ['bgRun'],
  ['spawn', 'subprocess'],
  ['subprocess', 'mainContinue'],
  ['mainContinue', 'flush'],
  ['flush'],
  ['complete'],
  ['collect'],
]

const ACTIVE_EDGES: string[][] = [
  [],
  ['main->bgRun'],
  ['bgRun->spawn', 'spawn->subprocess'],
  ['spawn->mainContinue', 'spawn->subprocess'],
  ['mainContinue->flush'],
  ['mainContinue->flush'],
  ['subprocess->complete'],
  ['complete->collect', 'flush->collect'],
]

export default function Lesson11DeepDive({ locale = 'en' }: { locale?: string }) {
  const { currentStep, totalSteps, next, prev, reset, isPlaying, toggleAutoPlay } =
    useSteppedVisualization({ totalSteps: 8, autoPlayInterval: 2200 })

  const steps = STEPS[locale === 'zh' ? 'zh' : 'en']
  const an = ACTIVE_NODES[currentStep]
  const ae = ACTIVE_EDGES[currentStep]

  const nf = (id: string) => (an.includes(id) ? PAL.activeNodeFill : PAL.nodeFill)
  const ns = (id: string) => (an.includes(id) ? PAL.activeNodeStroke : PAL.nodeStroke)
  const nt = (id: string) => (an.includes(id) ? PAL.activeNodeText : PAL.nodeText)
  const es = (key: string) => (ae.includes(key) ? PAL.activeEdgeStroke : PAL.edgeStroke)
  const ew = (key: string) => (ae.includes(key) ? 2.5 : 1.5)
  const em = (k: string) => ae.includes(k) ? 'url(#dd11-aa)' : 'url(#dd11-a)'

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#1e293b] bg-[#0f172a] p-4 sm:p-5">
        <p className="mb-3 font-mono text-[11px] text-[#475569]">
          4.1-background.ts — Background subprocess execution trace
        </p>
        <svg viewBox="0 0 560 470" className="w-full" style={{ maxHeight: 440 }}>
          <defs>
            <marker id="dd11-a" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
              <polygon points="0 0,8 3,0 6" fill={PAL.edgeStroke} />
            </marker>
            <marker id="dd11-aa" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
              <polygon points="0 0,8 3,0 6" fill={PAL.activeEdgeStroke} />
            </marker>
          </defs>

          {/* === Edges (drawn first) === */}

          {/* Main column vertical edges */}
          <motion.path d="M140,64 L140,80" fill="none" strokeWidth={ew('main->bgRun')}
            animate={{ stroke: es('main->bgRun') }} markerEnd={em('main->bgRun')} />
          <motion.path d="M140,120 L140,136" fill="none" strokeWidth={ew('bgRun->spawn')}
            animate={{ stroke: es('bgRun->spawn') }} markerEnd={em('bgRun->spawn')} />
          <motion.path d="M140,176 L140,192" fill="none" strokeWidth={ew('spawn->mainContinue')}
            animate={{ stroke: es('spawn->mainContinue') }} markerEnd={em('spawn->mainContinue')} />
          <motion.path d="M140,228 L140,244" fill="none" strokeWidth={ew('mainContinue->flush')}
            animate={{ stroke: es('mainContinue->flush') }} markerEnd={em('mainContinue->flush')} />
          <motion.path d="M140,284 L140,340" fill="none" strokeWidth={ew('flush->collect')}
            animate={{ stroke: es('flush->collect') }} markerEnd={em('flush->collect')} />

          {/* Subprocess column edge */}
          <motion.path d="M420,96 L420,112" fill="none" strokeWidth={ew('subprocess->complete')}
            animate={{ stroke: es('subprocess->complete') }} markerEnd={em('subprocess->complete')} />

          {/* Cross-column connectors (dashed) */}
          <motion.path d="M250,156 L320,78" fill="none" strokeWidth={ew('spawn->subprocess')} strokeDasharray="4 2"
            animate={{ stroke: es('spawn->subprocess') }} markerEnd={em('spawn->subprocess')} />
          <text x={280} y={110} fontSize={8} fontFamily="var(--font-mono)" fill={PAL.nodeText} textAnchor="middle">spawn</text>

          <motion.path d="M320,152 L250,340" fill="none" strokeWidth={ew('complete->collect')} strokeDasharray="4 2"
            animate={{ stroke: es('complete->collect') }} markerEnd={em('complete->collect')} />
          <text x={280} y={250} fontSize={8} fontFamily="var(--font-mono)" fill={PAL.nodeText} textAnchor="middle">poll</text>

          {/* === Nodes === */}

          {/* Main Agent boundary */}
          <rect x={20} y={0} width={240} height={450} rx={8} fill="none" stroke="#334155" strokeWidth={1} strokeDasharray="6 4" />
          <text x={35} y={16} fontSize={9} fontFamily="var(--font-mono)" fill={PAL.nodeText}>Main Agent</text>

          {/* main: Receives task */}
          <motion.rect x={30} y={28} width={220} height={36} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('main'), stroke: ns('main') }} transition={{ duration: 0.4 }} />
          <motion.text x={140} y={50} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('main') }}>Receives task</motion.text>

          {/* bgRun */}
          <motion.rect x={30} y={80} width={220} height={40} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('bgRun'), stroke: ns('bgRun') }} transition={{ duration: 0.4 }} />
          <motion.text x={140} y={104} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('bgRun') }}>background_run(cmd)</motion.text>
          <text x={140} y={118} textAnchor="middle" fontSize={8} fontFamily="var(--font-mono)" fill={PAL.nodeText}>
            → returns job ID
          </text>

          {/* spawn */}
          <motion.rect x={30} y={136} width={220} height={40} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('spawn'), stroke: ns('spawn') }} transition={{ duration: 0.4 }} />
          <motion.text x={140} y={160} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('spawn') }}>JobQueue.enqueue()</motion.text>

          {/* mainContinue */}
          <motion.rect x={30} y={192} width={220} height={36} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('mainContinue'), stroke: ns('mainContinue') }} transition={{ duration: 0.4 }} />
          <motion.text x={140} y={214} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('mainContinue') }}>Main agent continues</motion.text>

          {/* flush */}
          <motion.rect x={30} y={244} width={220} height={40} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('flush'), stroke: ns('flush') }} transition={{ duration: 0.4 }} />
          <motion.text x={140} y={268} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('flush') }}>jobs.flush()</motion.text>
          <text x={140} y={282} textAnchor="middle" fontSize={8} fontFamily="var(--font-mono)" fill={PAL.nodeText}>
            before each LLM call
          </text>

          {/* collect */}
          <motion.rect x={30} y={340} width={220} height={44} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('collect'), stroke: ns('collect') }} transition={{ duration: 0.4 }} />
          <motion.text x={140} y={366} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('collect') }}>{'Results → messages[]'}</motion.text>

          {/* Subprocess boundary */}
          <rect x={300} y={0} width={240} height={230} rx={8} fill="none" stroke="#334155" strokeWidth={1} strokeDasharray="6 4" />
          <text x={315} y={16} fontSize={9} fontFamily="var(--font-mono)" fill={PAL.nodeText}>Subprocess</text>

          {/* subprocess: Runs independently */}
          <motion.rect x={320} y={60} width={200} height={36} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('subprocess'), stroke: ns('subprocess') }} transition={{ duration: 0.4 }} />
          <motion.text x={420} y={82} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('subprocess') }}>Runs independently</motion.text>

          {/* complete */}
          <motion.rect x={320} y={112} width={200} height={40} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('complete'), stroke: ns('complete') }} transition={{ duration: 0.4 }} />
          <motion.text x={420} y={136} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('complete') }}>{'Writes .bg-job-{id}.json'}</motion.text>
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
