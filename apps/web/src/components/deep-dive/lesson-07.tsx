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
    { title: 'Startup: registry.scan()', desc: 'On init, SkillRegistry.scan(skillsDir) discovers skills from filesystem.' },
    { title: 'Discover Skill Dirs', desc: 'readdir(skillsDir) lists entries. Each entry is a skill folder (e.g. refactor/, test/).' },
    { title: 'Read SKILL.md', desc: 'For each entry: readFile(join(entry, "SKILL.md")). Raw markdown with frontmatter.' },
    { title: 'Parse Frontmatter + Body', desc: 'Regex: ---\\n...---\\n... Splits into meta (name, description) and body.' },
    { title: 'Static: registry.describe()', desc: 'Returns skill names + descriptions. Injected into system prompt at startup.' },
    { title: 'Dynamic: load_skill Tool', desc: 'Agent calls load_skill({ name }) when it needs specialized knowledge.' },
    { title: 'Inject Full Body', desc: 'registry.load(name) returns <skill name="X">\\n{body}\\n</skill>. Appended to context.' },
  ],
  zh: [
    { title: '启动: registry.scan()', desc: '初始化时 SkillRegistry.scan(skillsDir) 从文件系统发现技能。' },
    { title: '发现技能目录', desc: 'readdir(skillsDir) 列出条目，每项为技能文件夹（如 refactor/、test/）。' },
    { title: '读取 SKILL.md', desc: '对每项：readFile(join(entry, "SKILL.md"))，原始 markdown 含 frontmatter。' },
    { title: '解析 Frontmatter + Body', desc: '正则：---\\n...---\\n... 拆分为 meta（name、description）和 body。' },
    { title: '静态层: registry.describe()', desc: '返回技能名 + 描述，启动时注入 system prompt。' },
    { title: '动态层: load_skill 工具', desc: 'Agent 需要专业知识时调用 load_skill({ name })。' },
    { title: '注入完整内容', desc: 'registry.load(name) 返回 <skill name="X">\\n{body}\\n</skill>，追加到上下文。' },
  ],
}

const ACTIVE_NODES: string[][] = [
  ['scan'],
  ['scan', 'discover'],
  ['discover', 'read'],
  ['read', 'parse'],
  ['parse', 'describe'],
  ['describe', 'load_tool'],
  ['load_tool', 'inject'],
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

export default function Lesson07DeepDive({ locale = 'en' }: { locale?: string }) {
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
  const em = (key: string) => (ae.includes(key) ? 'url(#l07-aa)' : 'url(#l07-a)')

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#1e293b] bg-[#0f172a] p-4 sm:p-5">
        <div className="mb-2 font-mono text-[11px] text-[#475569]">
          Skills: two-layer loading (static + dynamic)
        </div>
        <svg viewBox="0 0 540 400" className="w-full" style={{ maxHeight: 380 }}>
          <defs>
            <marker id="l07-a" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
              <polygon points="0 0,8 3,0 6" fill={PAL.edgeStroke} />
            </marker>
            <marker id="l07-aa" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
              <polygon points="0 0,8 3,0 6" fill={PAL.activeEdgeStroke} />
            </marker>
          </defs>

          {/* --- Edges (drawn first, behind nodes) --- */}

          {/* e1: scan(70) → discover(86) */}
          <motion.path d="M140,70 L140,86" fill="none" markerEnd={em('e1')}
            animate={{ stroke: es('e1'), strokeWidth: ew('e1') }} transition={{ duration: 0.4 }} />
          {/* e2: discover(126) → read(142) */}
          <motion.path d="M140,126 L140,142" fill="none" markerEnd={em('e2')}
            animate={{ stroke: es('e2'), strokeWidth: ew('e2') }} transition={{ duration: 0.4 }} />
          {/* e3: read(182) → parse(198) */}
          <motion.path d="M140,182 L140,198" fill="none" markerEnd={em('e3')}
            animate={{ stroke: es('e3'), strokeWidth: ew('e3') }} transition={{ duration: 0.4 }} />
          {/* e4: parse(238) → describe(254) */}
          <motion.path d="M140,238 L140,254" fill="none" markerEnd={em('e4')}
            animate={{ stroke: es('e4'), strokeWidth: ew('e4') }} transition={{ duration: 0.4 }} />
          {/* e5: describe → load_tool (cross-column, dashed) */}
          <motion.path d="M250,274 L300,160" fill="none" strokeDasharray="4 2" markerEnd={em('e5')}
            animate={{ stroke: es('e5'), strokeWidth: ew('e5') }} transition={{ duration: 0.4 }} />
          <text x={268} y={210} textAnchor="middle" fontSize={8} fill={PAL.nodeText} fontFamily="var(--font-mono)">
            static
          </text>
          {/* e6: load_tool(180) → inject(200) */}
          <motion.path d="M400,180 L400,200" fill="none" markerEnd={em('e6')}
            animate={{ stroke: es('e6'), strokeWidth: ew('e6') }} transition={{ duration: 0.4 }} />

          {/* --- Left column nodes --- */}

          {/* scan: rect(30,30,220,40) text@(140,54) */}
          <motion.rect x={30} y={30} width={220} height={40} rx={8} strokeWidth={1.5}
            animate={{ fill: nf('scan'), stroke: ns('scan') }} transition={{ duration: 0.4 }} />
          <motion.text x={140} y={54} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('scan') }} transition={{ duration: 0.4 }}>
            registry.scan(skillsDir)
          </motion.text>

          {/* discover: rect(30,86,220,40) text@(140,110) */}
          <motion.rect x={30} y={86} width={220} height={40} rx={8} strokeWidth={1.5}
            animate={{ fill: nf('discover'), stroke: ns('discover') }} transition={{ duration: 0.4 }} />
          <motion.text x={140} y={110} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('discover') }} transition={{ duration: 0.4 }}>
            readdir(skillsDir)
          </motion.text>

          {/* read: rect(30,142,220,40) text@(140,166) */}
          <motion.rect x={30} y={142} width={220} height={40} rx={8} strokeWidth={1.5}
            animate={{ fill: nf('read'), stroke: ns('read') }} transition={{ duration: 0.4 }} />
          <motion.text x={140} y={166} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('read') }} transition={{ duration: 0.4 }}>
            readFile(entry/SKILL.md)
          </motion.text>

          {/* parse: rect(30,198,220,40) text@(140,222) */}
          <motion.rect x={30} y={198} width={220} height={40} rx={8} strokeWidth={1.5}
            animate={{ fill: nf('parse'), stroke: ns('parse') }} transition={{ duration: 0.4 }} />
          <motion.text x={140} y={222} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('parse') }} transition={{ duration: 0.4 }}>
            parse frontmatter → meta, body
          </motion.text>

          {/* describe: rect(30,254,220,40) text@(140,278) */}
          <motion.rect x={30} y={254} width={220} height={40} rx={8} strokeWidth={1.5}
            animate={{ fill: nf('describe'), stroke: ns('describe') }} transition={{ duration: 0.4 }} />
          <motion.text x={140} y={278} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('describe') }} transition={{ duration: 0.4 }}>
            skills.set(name, {'{ meta, body }'})
          </motion.text>

          {/* --- Right column --- */}

          {/* Static system prompt box: rect(300,30,200,75) */}
          <rect x={300} y={30} width={200} height={75} rx={8} fill="#1e293b" stroke="#334155" />
          <text x={400} y={50} textAnchor="middle" fontSize={10} fill={PAL.nodeText} fontFamily="var(--font-mono)">
            System prompt (startup)
          </text>
          <text x={400} y={68} textAnchor="middle" fontSize={9} fill={PAL.nodeText} fontFamily="var(--font-mono)">
            Available skills:
          </text>
          <text x={400} y={84} textAnchor="middle" fontSize={9} fill="#64748b" fontFamily="var(--font-mono)">
            registry.describe()
          </text>

          {/* load_tool: rect(300,140,200,40) text@(400,164) */}
          <motion.rect x={300} y={140} width={200} height={40} rx={8} strokeWidth={1.5}
            animate={{ fill: nf('load_tool'), stroke: ns('load_tool') }} transition={{ duration: 0.4 }} />
          <motion.text x={400} y={164} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('load_tool') }} transition={{ duration: 0.4 }}>
            load_skill({'{ name }'})
          </motion.text>

          {/* inject: rect(300,200,200,48) text@(400,224) sub@(400,238) */}
          <motion.rect x={300} y={200} width={200} height={48} rx={8} strokeWidth={1.5}
            animate={{ fill: nf('inject'), stroke: ns('inject') }} transition={{ duration: 0.4 }} />
          <motion.text x={400} y={224} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)"
            animate={{ fill: nt('inject') }} transition={{ duration: 0.4 }}>
            registry.load(name)
          </motion.text>
          <motion.text x={400} y={238} textAnchor="middle" fontSize={9} fontFamily="var(--font-mono)"
            animate={{ fill: nt('inject') }} transition={{ duration: 0.4 }}>
            → &lt;skill&gt;{'{ body }'}&lt;/skill&gt;
          </motion.text>

          {/* Dynamic label */}
          <text x={400} y={262} textAnchor="middle" fontSize={9} fill={PAL.nodeText} fontFamily="var(--font-mono)">
            dynamic (on demand)
          </text>

          {/* File tree hint: rect(320,300,180,70) */}
          <rect x={320} y={300} width={180} height={70} rx={6} fill="#1e293b" stroke="#334155" />
          <text x={410} y={318} textAnchor="middle" fontSize={9} fill={PAL.nodeText} fontFamily="var(--font-mono)">
            skills/
          </text>
          <text x={410} y={335} textAnchor="middle" fontSize={9} fill="#94a3b8" fontFamily="var(--font-mono)">
            refactor/SKILL.md
          </text>
          <text x={410} y={350} textAnchor="middle" fontSize={9} fill="#94a3b8" fontFamily="var(--font-mono)">
            test/SKILL.md
          </text>
          <text x={410} y={365} textAnchor="middle" fontSize={9} fill="#94a3b8" fontFamily="var(--font-mono)">
            ...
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
