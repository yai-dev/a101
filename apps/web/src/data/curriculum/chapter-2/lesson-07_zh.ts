import type { LessonLocale } from '../types'

export const zh: LessonLocale = {
  title: '技能系统',
  subtitle: '按需加载专业知识',
  keyInsight: '按需将知识作为 tool_result 注入，而非预先写入系统提示',
  description: '技能是存放在 skills/ 目录下的 Markdown 文件。系统提示只列出技能名称，仅当 Agent 调用 load_skill 时才注入完整内容。',
  problem: '你不能把所有专家指令都放在系统提示中——即使用不到，每次调用都要消耗 Token。但没有这些指令，Agent 在专项任务上表现糟糕。你需要一种随用随取、不用不付费的知识提供方式。',
  sections: [
    {
      title: '两层结构',
      list: [
        '第一层（始终开启）：registry.describe() 在系统提示中每个技能添加一行，总计约 100 个 Token。',
        '第二层（按需加载）：load_skill 在 Agent 需要时将完整的 SKILL.md 内容作为工具结果注入。',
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
  whatChanged: {
    from: '2.2 子 Agent 委托',
    rows: [
      { component: '工具数量', before: '6', after: '7 (+load_skill)' },
      { component: '知识传递', before: '全部写入系统提示', after: '两层：摘要 + 按需完整内容' },
      { component: 'Token 成本', before: '固定（始终包含所有指令）', after: '可变（只加载需要的内容）' },
    ],
  },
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
      body: 'Skills 以 Markdown 文件存储在磁盘上。注册表启动时只将名称和一行描述加载到内存——昂贵的完整内容留在磁盘上，等待被明确请求。',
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
      body: '每个 SKILL.md 顶部的 YAML 式 frontmatter 块包含名称和描述。扫描器读取每个子目录，用正则解析 frontmatter，只注册具备两个必填字段的条目。',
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
      body: 'describe() 生成注入系统提示词的紧凑注册表列表——每个 skill 约 100 token。load() 只在模型请求时将完整 skill 内容作为工具结果注入，将空闲 token 成本保持在接近零的水平。',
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
      body: '启动时扫描 skills 目录构建注册表。系统提示词包含紧凑列表。load_skill 工具处理函数调用 registry.load()——两层现在连通，Agent 可以按需拉取知识。',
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
