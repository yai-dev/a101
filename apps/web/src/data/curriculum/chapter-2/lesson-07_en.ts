import type { LessonLocale } from '../types'

export const en: LessonLocale = {
  title: 'Skills System',
  subtitle: 'Load expert knowledge on demand',
  keyInsight: 'Inject knowledge as tool_result when needed, not upfront in the system prompt',
  description: 'Skills are Markdown files in a skills/ directory. The system prompt lists their names; the full content is injected only when the agent explicitly loads a skill.',
  problem: 'Hard-coding expert instructions in the system prompt does not scale. Each skill adds hundreds of tokens — paid on every call, even when the task never needs it. Yet without that knowledge, the agent flounders on specialized work. The fix: keep a lightweight registry in the prompt; inject full content only when the agent explicitly loads a skill.',
  sections: [
    {
      title: 'Two layers',
      list: [
        'Layer 1 (always on): registry.describe() adds one line per skill to the system prompt — ~100 tokens total, not per skill.',
        'Layer 2 (on demand): load_skill injects the full SKILL.md body as a tool result when the agent explicitly requests it.',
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
      body: 'Why file-based? Skills are Markdown — human-editable, versionable, no database. The registry scans at startup and keeps only names + descriptions in memory. Full bodies stay on disk; they are read only when load_skill is called. Token cost scales with actual usage, not skill count.',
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
      body: 'Each SKILL.md has a YAML-like frontmatter block (name, description). The scanner walks subdirectories, parses with a regex (no YAML dependency), and registers only entries with both fields. rest.join(\':\') handles values containing colons (e.g. URLs).',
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
      body: 'describe() produces a compact listing for the system prompt — one line per skill, ~100 tokens total. load() returns the full body as a tool result only when the model calls load_skill. Idle cost stays near zero; the model pays for knowledge only when it pulls it.',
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
      body: 'Startup: scan the skills directory, build the registry. System prompt: include registry.describe(). Tool handler: load_skill calls registry.load(). The two layers connect; the agent sees the menu in the prompt and pulls full content via tool calls. No upfront token burn.',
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
