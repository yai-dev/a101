import type { LessonLocale } from '../types'

export const zh: LessonLocale = {
  title: '技能系统',
  subtitle: '按需加载专业知识',
  keyInsight: '按需将知识作为 tool_result 注入，而非预先写入系统提示',
  description: '技能是存放在 skills/ 目录下的 Markdown 文件。系统提示只列出技能名称，仅当 Agent 调用 load_skill 时才注入完整内容。',
  problem: '把专家指令硬编码进系统提示无法扩展。每个技能增加数百 token——每次调用都付费，哪怕任务根本用不到。但没有这些知识，Agent 在专项任务上表现糟糕。解法：在提示里保留轻量注册表；仅当 Agent 显式加载技能时，才注入完整内容。',
  sections: [
    {
      title: '两层结构',
      list: [
        '第一层（始终开启）：registry.describe() 在系统提示中每个技能加一行——总计约 100 token，不是每个技能 100。',
        '第二层（按需加载）：load_skill 在 Agent 显式请求时，将完整 SKILL.md 内容作为工具结果注入。',
      ],
    },
    {
      title: '技能文件格式',
      code: {
        lang: 'markdown',
        snippet: `---
name: pdf
description: 使用 pdfminer 处理 PDF 文件
---
步骤：
1. 如果尚未安装，安装 pdfminer.six
2. 用以下命令提取文本：python3 -c "..."
...`,
      },
    },
    {
      callout: {
        type: 'tip',
        text: '将技能写成编号步骤。Agent 会像清单一样遵循它们。将技能文件放在 skills/<name>/SKILL.md。',
      },
    },
  ],
  tryIt: {
    command: 'pnpm lesson 7',
    prompts: [
      '处理 README.md 并创建一页摘要',
      '按照我们的 git 工作流提交当前更改',
      '运行测试并分析任何失败情况',
    ],
  },
  implementationSteps: [
    {
      title: '双层知识存储',
      body: '为何用文件？技能是 Markdown——可人工编辑、可版本管理，无需数据库。注册表启动时扫描，内存里只保留名称和一行描述。完整内容留在磁盘，仅在 load_skill 被调用时读取。Token 成本随实际使用增长，而非技能数量。',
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
      title: '解析 skill 元数据',
      body: '每个 SKILL.md 顶部有 YAML 式 frontmatter（name、description）。扫描器遍历子目录，用正则解析（无 YAML 依赖），只注册两个字段都有的条目。rest.join(\':\') 处理值中含冒号的情况（如 URL）。',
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
      title: '两层按需交付',
      body: 'describe() 生成注入系统提示的紧凑列表——每个技能一行，总计约 100 token。load() 仅在模型调用 load_skill 时返回完整内容作为工具结果。空闲成本接近零；模型只在拉取知识时付费。',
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
      title: '将注册表接入 Agent',
      body: '启动：扫描 skills 目录，构建注册表。系统提示：包含 registry.describe()。工具处理：load_skill 调用 registry.load()。两层连通后，Agent 在提示里看到菜单，通过工具调用拉取完整内容。无预先 token 消耗。',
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
