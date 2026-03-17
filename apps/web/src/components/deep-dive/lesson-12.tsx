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
    { title: 'API Response with Multiple Tools', desc: 'LLM returns several tool_use blocks in one response.content.' },
    { title: 'Filter tool_use Blocks', desc: 'toolBlocks = response.content.filter(b => b.type === "tool_use").' },
    { title: 'Promise.allSettled Dispatch', desc: 'All tools run in parallel. No sequential for-await.' },
    { title: 'Concurrent Execution', desc: 'read_file, bash, write_file execute simultaneously.' },
    { title: 'Results Collected', desc: 'settled.map() — fulfilled → value, rejected → Error message.' },
    { title: 'Merge and Push', desc: 'All results as one user message. Partial failures don\'t abort others.' },
  ],
  zh: [
    { title: 'API 返回多个工具调用', desc: 'LLM 在一次 response.content 中返回多个 tool_use 块。' },
    { title: '过滤 tool_use 块', desc: 'toolBlocks = response.content.filter(b => b.type === "tool_use")。' },
    { title: 'Promise.allSettled 分发', desc: '所有工具并行执行，无顺序 for-await。' },
    { title: '并发执行', desc: 'read_file、bash、write_file 同时执行。' },
    { title: '结果收集', desc: 'settled.map() — fulfilled 取 value，rejected 取 Error 信息。' },
    { title: '合并并推送', desc: '所有结果作为一条 user 消息。部分失败不中断其他工具。' },
  ],
}

const ACTIVE_NODES: string[][] = [
  ['api'],
  ['filter'],
  ['dispatch'],
  ['tool1', 'tool2', 'tool3'],
  ['collect'],
  ['merge'],
]

const ACTIVE_EDGES: string[][] = [
  [],
  ['api->filter'],
  ['filter->dispatch'],
  ['dispatch->tool1', 'dispatch->tool2', 'dispatch->tool3'],
  ['tool1->collect', 'tool2->collect', 'tool3->collect'],
  ['collect->merge'],
]

export default function Lesson12DeepDive({ locale = 'en' }: { locale?: string }) {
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
  const em = (k: string) => ae.includes(k) ? 'url(#dd12-aa)' : 'url(#dd12-a)'

  const showTimelines = currentStep >= 3

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#1e293b] bg-[#0f172a] p-4 sm:p-5">
        <p className="mb-3 font-mono text-[11px] text-[#475569]">
          4.2-parallel-tools.ts — Parallel tool dispatch execution trace
        </p>
        <svg viewBox="0 0 540 420" className="w-full" style={{ maxHeight: 380 }}>
          <defs>
            <marker id="dd12-a" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
              <polygon points="0 0,8 3,0 6" fill={PAL.edgeStroke} />
            </marker>
            <marker id="dd12-aa" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
              <polygon points="0 0,8 3,0 6" fill={PAL.activeEdgeStroke} />
            </marker>
          </defs>

          {/* === Edges (drawn first) === */}

          {/* Top vertical edges */}
          <motion.path d="M270,50 L270,66" fill="none" strokeWidth={ew('api->filter')}
            animate={{ stroke: es('api->filter') }} markerEnd={em('api->filter')} />
          <motion.path d="M270,102 L270,118" fill="none" strokeWidth={ew('filter->dispatch')}
            animate={{ stroke: es('filter->dispatch') }} markerEnd={em('filter->dispatch')} />

          {/* Fan-out from dispatch to 3 tools */}
          <motion.path d="M270,158 L160,190" fill="none" strokeWidth={ew('dispatch->tool1')}
            animate={{ stroke: es('dispatch->tool1') }} markerEnd={em('dispatch->tool1')} />
          <motion.path d="M270,158 L270,190" fill="none" strokeWidth={ew('dispatch->tool2')}
            animate={{ stroke: es('dispatch->tool2') }} markerEnd={em('dispatch->tool2')} />
          <motion.path d="M270,158 L380,190" fill="none" strokeWidth={ew('dispatch->tool3')}
            animate={{ stroke: es('dispatch->tool3') }} markerEnd={em('dispatch->tool3')} />

          {/* Fan-in from 3 tools to collect */}
          <motion.path d="M160,226 L270,270" fill="none" strokeWidth={ew('tool1->collect')}
            animate={{ stroke: es('tool1->collect') }} markerEnd={em('tool1->collect')} />
          <motion.path d="M270,226 L270,270" fill="none" strokeWidth={ew('tool2->collect')}
            animate={{ stroke: es('tool2->collect') }} markerEnd={em('tool2->collect')} />
          <motion.path d="M380,226 L270,270" fill="none" strokeWidth={ew('tool3->collect')}
            animate={{ stroke: es('tool3->collect') }} markerEnd={em('tool3->collect')} />

          {/* Bottom edge */}
          <motion.path d="M270,306 L270,322" fill="none" strokeWidth={ew('collect->merge')}
            animate={{ stroke: es('collect->merge') }} markerEnd={em('collect->merge')} />

          {/* === Nodes === */}

          {/* api: response.content */}
          <motion.rect x={130} y={10} width={280} height={40} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('api'), stroke: ns('api') }} transition={{ duration: 0.4 }} />
          <motion.text x={270} y={34} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('api') }}>response.content</motion.text>
          <text x={270} y={48} textAnchor="middle" fontSize={8} fontFamily="var(--font-mono)" fill={PAL.nodeText}>
            [tool_use, tool_use, ...]
          </text>

          {/* filter */}
          <motion.rect x={130} y={66} width={280} height={36} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('filter'), stroke: ns('filter') }} transition={{ duration: 0.4 }} />
          <motion.text x={270} y={88} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('filter') }}>toolBlocks = filter(tool_use)</motion.text>

          {/* dispatch: Promise.allSettled */}
          <motion.rect x={130} y={118} width={280} height={40} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('dispatch'), stroke: ns('dispatch') }} transition={{ duration: 0.4 }} />
          <motion.text x={270} y={142} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('dispatch') }}>Promise.allSettled(map(run))</motion.text>

          {/* tool1: read_file */}
          <motion.rect x={95} y={190} width={130} height={36} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('tool1'), stroke: ns('tool1') }} transition={{ duration: 0.4 }} />
          <motion.text x={160} y={212} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('tool1') }}>read_file</motion.text>

          {/* tool2: bash */}
          <motion.rect x={205} y={190} width={130} height={36} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('tool2'), stroke: ns('tool2') }} transition={{ duration: 0.4 }} />
          <motion.text x={270} y={212} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('tool2') }}>bash</motion.text>

          {/* tool3: write_file */}
          <motion.rect x={315} y={190} width={130} height={36} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('tool3'), stroke: ns('tool3') }} transition={{ duration: 0.4 }} />
          <motion.text x={380} y={212} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('tool3') }}>write_file</motion.text>

          {/* Concurrent timeline bars */}
          {showTimelines && (
            <g>
              <rect x={120} y={234} width={80} height={12} rx={2} fill="#0d9488" opacity={0.4} />
              <rect x={210} y={234} width={120} height={12} rx={2} fill="#0d9488" opacity={0.5} />
              <rect x={350} y={234} width={60} height={12} rx={2} fill="#0d9488" opacity={0.4} />
              <text x={55} y={243} fontSize={8} fontFamily="var(--font-mono)" fill={PAL.nodeText}>concurrent</text>
            </g>
          )}

          {/* collect */}
          <motion.rect x={130} y={270} width={280} height={36} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('collect'), stroke: ns('collect') }} transition={{ duration: 0.4 }} />
          <motion.text x={270} y={292} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('collect') }}>{'settled.map() → results[]'}</motion.text>

          {/* merge */}
          <motion.rect x={130} y={322} width={280} height={36} rx={6} strokeWidth={1.5}
            animate={{ fill: nf('merge'), stroke: ns('merge') }} transition={{ duration: 0.4 }} />
          <motion.text x={270} y={344} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('merge') }}>messages.push(user, results)</motion.text>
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
