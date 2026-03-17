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
    { title: 'Parent Receives Task', desc: 'Parent agent gets complex task. Decides to delegate a sub-task.' },
    { title: 'task Tool Call', desc: 'Parent calls task({ prompt, description }). This invokes spawnSubAgent().' },
    { title: 'Parent Pauses', desc: 'Parent agent loop blocks. Waits for spawnSubAgent() to return.' },
    { title: 'Child Spawns', desc: 'Child runs in same process with subMessages, subSystem. Fresh context.' },
    { title: 'Child Agent Loop', desc: 'Child executes full loop: API → tool_use → execute → append. Up to 30 iterations.' },
    { title: 'Child Returns Summary', desc: 'Child exits on end_turn. Extracts final text from last message. Full history discarded.' },
    { title: 'Parent Resumes', desc: 'Task tool returns summary string. Parent appends tool_result, continues loop.' },
  ],
  zh: [
    { title: '父 Agent 接收任务', desc: '父 Agent 收到复杂任务，决定委托子任务。' },
    { title: 'task 工具调用', desc: '父调用 task({ prompt, description })，触发 spawnSubAgent()。' },
    { title: '父 Agent 暂停', desc: '父 Agent 循环阻塞，等待 spawnSubAgent() 返回。' },
    { title: '子 Agent 启动', desc: '子 Agent 在同一进程内运行，使用 subMessages、subSystem，全新上下文。' },
    { title: '子 Agent 循环', desc: '子 Agent 执行完整循环：API → tool_use → 执行 → 追加，最多 30 轮。' },
    { title: '子 Agent 返回摘要', desc: '子 Agent 在 end_turn 时退出，提取最后消息的文本，完整历史丢弃。' },
    { title: '父 Agent 恢复', desc: 'task 工具返回摘要字符串，父 Agent 追加 tool_result，继续循环。' },
  ],
}

const ACTIVE_NODES: string[][] = [
  ['parent_task'],
  ['parent_task', 'task_call'],
  ['task_call', 'parent_pause'],
  ['parent_pause', 'child_spawn'],
  ['child_spawn', 'child_loop'],
  ['child_loop', 'child_return'],
  ['child_return', 'parent_resume'],
]

const ACTIVE_EDGES: string[][] = [
  [],
  ['p1'],
  ['p2'],
  ['p3'],
  ['c1'],
  ['c2'],
  ['p4', 'ret'],
]

export default function Lesson06DeepDive({ locale = 'en' }: { locale?: string }) {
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
  const em = (key: string) => (ae.includes(key) ? 'url(#l06-aa)' : 'url(#l06-a)')

  const childActive = currentStep >= 3 && currentStep <= 5

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#1e293b] bg-[#0f172a] p-4 sm:p-5">
        <div className="mb-2 font-mono text-[11px] text-[#475569]">
          Parent-Child Agent execution flow
        </div>
        <svg viewBox="0 0 560 490" className="w-full" style={{ maxHeight: 420 }}>
          <defs>
            <marker id="l06-a" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
              <polygon points="0 0,8 3,0 6" fill={PAL.edgeStroke} />
            </marker>
            <marker id="l06-aa" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
              <polygon points="0 0,8 3,0 6" fill={PAL.activeEdgeStroke} />
            </marker>
          </defs>

          {/* Column labels */}
          <text x={140} y={30} textAnchor="middle" fontSize={10} fill={PAL.nodeText} fontFamily="var(--font-mono)">
            Parent Agent
          </text>
          <text x={420} y={30} textAnchor="middle" fontSize={10} fill={PAL.nodeText} fontFamily="var(--font-mono)">
            Child Agent (isolated)
          </text>

          {/* --- Edges (drawn first, behind nodes) --- */}

          {/* p1: parent_task(84) → task_call(104) */}
          <motion.path d="M140,84 L140,104" fill="none" markerEnd={em('p1')}
            animate={{ stroke: es('p1'), strokeWidth: ew('p1') }} transition={{ duration: 0.4 }} />
          {/* p2: task_call(144) → parent_pause(164) */}
          <motion.path d="M140,144 L140,164" fill="none" markerEnd={em('p2')}
            animate={{ stroke: es('p2'), strokeWidth: ew('p2') }} transition={{ duration: 0.4 }} />
          {/* p3: parent_pause → child_spawn (cross-column, dashed) */}
          <motion.path d="M240,184 L320,184" fill="none" strokeDasharray="4 2" markerEnd={em('p3')}
            animate={{ stroke: es('p3'), strokeWidth: ew('p3') }} transition={{ duration: 0.4 }} />
          <text x={280} y={176} textAnchor="middle" fontSize={9} fill={PAL.nodeText} fontFamily="var(--font-mono)">
            spawn
          </text>
          {/* p4: parent_pause(204) → parent_resume(420) long vertical */}
          <motion.path d="M140,204 L140,420" fill="none" markerEnd={em('p4')}
            animate={{ stroke: es('p4'), strokeWidth: ew('p4') }} transition={{ duration: 0.4 }} />
          {/* c1: child_spawn(204) → child_loop(224) */}
          <motion.path d="M420,204 L420,224" fill="none" markerEnd={em('c1')}
            animate={{ stroke: es('c1'), strokeWidth: ew('c1') }} transition={{ duration: 0.4 }} />
          {/* c2: child_loop(276) → child_return(296) */}
          <motion.path d="M420,276 L420,296" fill="none" markerEnd={em('c2')}
            animate={{ stroke: es('c2'), strokeWidth: ew('c2') }} transition={{ duration: 0.4 }} />
          {/* ret: child_return → parent_resume (diagonal, dashed) */}
          <motion.path d="M320,316 L240,420" fill="none" strokeDasharray="4 2" markerEnd={em('ret')}
            animate={{ stroke: es('ret'), strokeWidth: ew('ret') }} transition={{ duration: 0.4 }} />
          <text x={270} y={375} textAnchor="middle" fontSize={9} fill={PAL.nodeText} fontFamily="var(--font-mono)">
            return
          </text>

          {/* --- Parent nodes --- */}

          {/* parent_task: rect(40,40,200,44) text@(140,66) */}
          <motion.rect x={40} y={40} width={200} height={44} rx={8} strokeWidth={1.5}
            animate={{ fill: nf('parent_task'), stroke: ns('parent_task') }} transition={{ duration: 0.4 }} />
          <motion.text x={140} y={66} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('parent_task') }} transition={{ duration: 0.4 }}>
            Receives complex task
          </motion.text>

          {/* task_call: rect(40,104,200,40) text@(140,128) */}
          <motion.rect x={40} y={104} width={200} height={40} rx={8} strokeWidth={1.5}
            animate={{ fill: nf('task_call'), stroke: ns('task_call') }} transition={{ duration: 0.4 }} />
          <motion.text x={140} y={128} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('task_call') }} transition={{ duration: 0.4 }}>
            task({'{ prompt }'})
          </motion.text>

          {/* parent_pause: rect(40,164,200,40) text@(140,188) */}
          <motion.rect x={40} y={164} width={200} height={40} rx={8} strokeWidth={1.5}
            animate={{ fill: nf('parent_pause'), stroke: ns('parent_pause') }} transition={{ duration: 0.4 }} />
          <motion.text x={140} y={188} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('parent_pause') }} transition={{ duration: 0.4 }}>
            await spawnSubAgent()
          </motion.text>

          {/* parent_resume: rect(40,420,200,44) text@(140,446) */}
          <motion.rect x={40} y={420} width={200} height={44} rx={8} strokeWidth={1.5}
            animate={{ fill: nf('parent_resume'), stroke: ns('parent_resume') }} transition={{ duration: 0.4 }} />
          <motion.text x={140} y={446} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('parent_resume') }} transition={{ duration: 0.4 }}>
            tool_result: summary
          </motion.text>

          {/* --- Child nodes --- */}

          {/* child_spawn: rect(320,164,200,40) text@(420,188) */}
          <motion.rect x={320} y={164} width={200} height={40} rx={8} strokeWidth={1.5}
            animate={{ fill: nf('child_spawn'), stroke: ns('child_spawn'), opacity: childActive ? 1 : 0.5 }}
            transition={{ duration: 0.4 }} />
          <motion.text x={420} y={188} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('child_spawn') }} transition={{ duration: 0.4 }}>
            subMessages, subSystem
          </motion.text>

          {/* child_loop: rect(320,224,200,52) text@(420,250) sub@(420,264) */}
          <motion.rect x={320} y={224} width={200} height={52} rx={8} strokeWidth={1.5}
            animate={{ fill: nf('child_loop'), stroke: ns('child_loop') }} transition={{ duration: 0.4 }} />
          <motion.text x={420} y={250} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('child_loop') }} transition={{ duration: 0.4 }}>
            for (i &lt; 30) API → tools
          </motion.text>
          <motion.text x={420} y={264} textAnchor="middle" fontSize={9} fontFamily="var(--font-mono)"
            animate={{ fill: nt('child_loop') }} transition={{ duration: 0.4 }}>
            execute → append
          </motion.text>

          {/* child_return: rect(320,296,200,40) text@(420,320) */}
          <motion.rect x={320} y={296} width={200} height={40} rx={8} strokeWidth={1.5}
            animate={{ fill: nf('child_return'), stroke: ns('child_return') }} transition={{ duration: 0.4 }} />
          <motion.text x={420} y={320} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('child_return') }} transition={{ duration: 0.4 }}>
            end_turn → summary
          </motion.text>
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
