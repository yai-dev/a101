import type { LessonLocale } from '../types'

export const zh: LessonLocale = {
  title: '环境搭建',
  subtitle: '在第一课开始前完成所有准备工作',
  keyInsight: '现在花五分钟搭建好环境，能帮你避免之后数小时的调试烦恼',
  description: '安装必要的工具，克隆仓库，配置 Anthropic API Key，并在开始第一课之前验证一切正常运行。',
  problem: '没有什么比在课程中途停下来调试缺失的依赖或错误配置的环境更令人沮丧了。本搭建指南会引导你完成所有必要步骤，让第一课在第一次运行时就能成功。',
  sections: [
    {
      title: '你需要准备什么',
      list: [
        'Node.js 22 或更高版本——所有 Agent 脚本的运行时',
        'pnpm 9 或更高版本——本 monorepo 使用的包管理工具',
        '一个 Anthropic API Key——在 console.anthropic.com 创建',
        'Git——用于克隆仓库',
      ],
    },
    {
      title: '工作区结构',
      body: '本仓库是一个 pnpm monorepo。apps/agent/ 包含你将用 pnpm lesson 运行的所有 TypeScript Agent 源文件。apps/web/ 是课程网站（Next.js）。课程学习期间你只需操作 apps/agent/。',
    },
    {
      callout: {
        type: 'tip',
        text: '如果你已经安装了 Node.js 和 pnpm，可以直接跳到第 2 步。运行 node --version 和 pnpm --version 检查版本。',
      },
    },
  ],
  tryIt: {
    command: 'pnpm lesson 1',
    prompts: [
      '列出当前目录下的文件',
      '当前安装的 Node.js 版本是什么？',
    ],
  },
  implementationSteps: [
    {
      title: '安装 Node.js 和 pnpm',
      body: '从 nodejs.org 安装 Node.js 22+，或使用 nvm、fnm 等版本管理工具。然后全局安装 pnpm。验证两者均可在终端中正常使用。',
      code: {
        lang: 'bash',
        snippet: `# 安装 pnpm（如果尚未安装）
npm install -g pnpm

# 验证版本
node --version   # 应输出 v22.x.x 或更高
pnpm --version   # 应输出 9.x.x 或更高`,
      },
    },
    {
      title: '克隆仓库并安装依赖',
      body: '克隆 a101 仓库并在根目录运行 pnpm install。pnpm workspaces 会一次性为 monorepo 中的所有包安装依赖。',
      code: {
        lang: 'bash',
        snippet: `git clone https://github.com/yai-dev/a101.git
cd a101
pnpm install`,
      },
    },
    {
      title: '配置 Anthropic API Key',
      body: '在 apps/agent/ 目录下创建 .env 文件并添加你的 Anthropic API Key。可选地设置 MODEL_ID 使用不同的模型，或设置 ANTHROPIC_BASE_URL 指向代理服务器。',
      code: {
        lang: 'bash',
        snippet: `# 创建 env 文件
cp apps/agent/.env.example apps/agent/.env

# 编辑文件并添加你的 Key
# ANTHROPIC_API_KEY=sk-ant-...

# 可选配置：
# MODEL_ID=claude-opus-4-5
# ANTHROPIC_BASE_URL=https://your-proxy.example.com`,
      },
    },
    {
      title: '运行第一课',
      body: '通过运行第一个 Agent 课程来测试你的环境配置。',
      code: {
        lang: 'bash',
        snippet: `pnpm lesson 1`,
      },
    },
    {
      title: '共享工具包',
      body: '第二章起的每一课都从 apps/agent/shared/ 导入。这三个模块已预先构建好，你无需编写。ToolDef 将 JSON schema 与 run() 处理函数绑定在一起，让定义和实现一起传递。chat() 封装单次 LLM 调用并返回类型化结果。BASE_TOOLS 是每个 Agent 所需的四个标准文件工具。',
      code: {
        lang: 'typescript',
        snippet: `// shared/types.ts — schema + handler in one object
export interface ToolDef {
  name: string
  description: string
  input_schema: { type: 'object'; properties: object; required?: string[] }
  run: (input: Record<string, unknown>) => Promise<string>  // stays local, never sent to the API
}

// two possible outcomes of a single LLM call
export type LLMAction =
  | { type: 'tool';  id: string; name: string; input: Record<string, unknown> }
  | { type: 'final'; text: string }

// shared/llm.ts — one function to call the model
export async function chat(messages: Message[], tools?: ToolDef[], system?: string): Promise<LLMAction>
// returns tool invocation OR final text — the caller decides what to do next

// shared/tools.ts — four tools every lesson uses
export const BASE_TOOLS: ToolDef[]  // bash | read_file | write_file | edit_file`,
      },
    },
  ],
}
