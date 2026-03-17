import type { LessonLocale } from '../types'

export const en: LessonLocale = {
  title: 'Skills System',
  subtitle: 'Load expert knowledge on demand',
  keyInsight: 'Inject knowledge as tool_result when needed, not upfront in the system prompt',
  description: 'Skills are Markdown files in a skills/ directory. The system prompt lists their names; the full content is injected only when the agent explicitly loads a skill.',
  problem: 'You can\'t put all expert instructions in the system prompt — it costs tokens on every call, even when unused. But without the instructions, the agent performs poorly on specialized tasks. You need a way to make knowledge available without always paying for it.',
  sections: [
    {
      title: 'Two layers',
      list: [
        'Layer 1 (always on): registry.describe() adds one line per skill to the system prompt, roughly 100 tokens total.',
        'Layer 2 (on demand): load_skill injects the full SKILL.md body as a tool result when the agent needs it.',
      ],
    },
    {
      title: 'Skill file format',
      code: {
        lang: 'markdown',
        snippet: `---
name: pdf
description: Process PDF files using pdfminer
---
Steps:
1. Install pdfminer.six if not present
2. Extract text with: python3 -c "..."
...`,
      },
    },
    {
      callout: {
        type: 'tip',
        text: 'Write skills as numbered steps. The agent will follow them like a checklist. Place them at skills/<name>/SKILL.md.',
      },
    },
  ],
  whatChanged: {
    from: '2.2 Sub-Agent',
    rows: [
      { component: 'Tools', before: '6', after: '7 (+load_skill)' },
      { component: 'Knowledge delivery', before: 'all in system prompt', after: 'two-layer: summary + on-demand full content' },
      { component: 'Token cost', before: 'fixed (all instructions always)', after: 'variable (load only what\'s needed)' },
    ],
  },
  tryIt: {
    command: 'pnpm lesson 7',
    prompts: [
      'Process the README.md and create a one-page summary',
      'Help me commit the current changes following our git workflow',
      'Run the tests and analyze any failures',
    ],
  },
  implementationSteps: [
    {
      title: 'A two-layer knowledge store',
      body: 'Skills live in Markdown files on disk. The registry loads only the names and one-line descriptions into memory at startup — the expensive full content stays on disk until explicitly requested.',
      code: {
        lang: 'typescript',
        snippet: `interface SkillMeta { name: string; description: string; tags?: string }

class SkillRegistry {
  private skills = new Map<string, { meta: SkillMeta; body: string }>()

  async scan(skillsDir: string): Promise<void> {
    const entries = await readdir(skillsDir)
    for (const entry of entries) {
      const skillFile = join(skillsDir, entry, 'SKILL.md')
      try {
        const raw = await readFile(skillFile, 'utf-8')
        const match = raw.match(/^---\\n([\\s\\S]*?)\\n---\\n([\\s\\S]*)$/)
        if (!match) continue
        const [, frontmatter, body] = match
        const meta: Partial<SkillMeta> = {}
        for (const line of frontmatter.split('\\n')) {
          const [key, ...rest] = line.split(':')
          if (key && rest.length) meta[key.trim() as keyof SkillMeta] = rest.join(':').trim()
        }
        if (meta.name && meta.description) {
          this.skills.set(meta.name, { meta: meta as SkillMeta, body: body.trim() })
        }
      } catch { /* skip unreadable files */ }
    }
  }
  // ...
}`,
      },
    },
    {
      title: 'Parsing skill metadata',
      body: 'A YAML-like frontmatter block at the top of each SKILL.md holds the name and description. The scanner reads every subdirectory, parses the frontmatter with a regex, and registers only entries that have both required fields.',
      code: {
        lang: 'typescript',
        snippet: `const match = raw.match(/^---\\n([\\s\\S]*?)\\n---\\n([\\s\\S]*)$/)
if (!match) continue  // not a valid SKILL.md — skip silently
const [, frontmatter, body] = match  // split at the --- boundary
const meta: Partial<SkillMeta> = {}
for (const line of frontmatter.split('\\n')) {
  const [key, ...rest] = line.split(':')
  if (key && rest.length) meta[key.trim() as keyof SkillMeta] = rest.join(':').trim()
  // rest.join(':') handles values that contain colons (e.g. URLs)
}
if (meta.name && meta.description) {
  this.skills.set(meta.name, { meta: meta as SkillMeta, body: body.trim() })
  // key is skill name — name must be unique across the skills directory
}`,
      },
    },
    {
      title: 'Two-tier delivery',
      body: 'describe() generates the compact registry listing that goes into the system prompt — roughly 100 tokens per skill. load() injects the full skill body as a tool result only when the model asks for it, keeping idle token cost near zero.',
      code: {
        lang: 'typescript',
        snippet: `// Layer 1: only names + descriptions — goes in system prompt (~100 tokens per skill)
describe(): string {
  if (!this.skills.size) return '(no skills available)'
  return [...this.skills.entries()]
    .map(([name, { meta }]) => \`  - \${name}: \${meta.description}\`)
    .join('\\n')
}

// Layer 2: full body — injected on demand via tool result
load(name: string): string {
  const skill = this.skills.get(name)
  if (!skill) {
    return \`Error: Unknown skill '\${name}'. Available: \${[...this.skills.keys()].join(', ') || 'none'}\`
  }
  return \`<skill name="\${name}">\\n\${skill.body}\\n</skill>\`
}`,
      },
    },
    {
      title: 'Wiring the registry into the agent',
      body: 'Scanning the skills directory at startup builds the registry. The system prompt includes the compact listing. The load_skill tool handler calls registry.load() — the two layers are now connected and the agent can pull knowledge on demand.',
      code: {
        lang: 'typescript',
        snippet: `const registry = new SkillRegistry()
await registry.scan(join(AGENT_DIR, '..', 'skills'))

const SYSTEM = \`You are a lead coding agent at \${WORKDIR}.
Use the todo tool to track your progress at the start of each task.
Use the task tool to delegate focused sub-tasks to subagents.
Before starting tasks that require specialized knowledge, use load_skill to load relevant skills.
Use bash, read_file, write_file, edit_file for your own work.

Available skills:
\${registry.describe()}\`

// In HANDLERS:
load_skill: ({ name }) => Promise.resolve(registry.load(name as string)),`,
      },
    },
  ],
}
