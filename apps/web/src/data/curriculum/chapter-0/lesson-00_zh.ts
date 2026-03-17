import type { LessonLocale } from '../types'

export const zh: LessonLocale = {
  title: '环境搭建',
  subtitle: '一次配好，后续无忧',
  keyInsight: '五分钟搭环境，省掉后面所有「怎么跑不起来」的排查。',
  description: '克隆仓库、装依赖、填 API Key、跑通第一课——之后不用再碰配置。',
  problem: '本课程每一课都会跑一个真实的 TypeScript Agent，直接调用 Anthropic API。开始之前，你的机器上需要三样东西：Node.js 运行时、pnpm 包管理器、一个有效的 API Key。下面逐一搞定。',
  sections: [
    {
      title: '前置条件',
      list: [
        'Node.js 22+ —— Agent 脚本的运行环境',
        'pnpm 9+ —— monorepo 的包管理器',
        'Anthropic API Key —— 在 console.anthropic.com 申请',
        'Git —— 用来克隆仓库',
      ],
    },
    {
      title: '仓库结构',
      body: '这是一个 pnpm monorepo。apps/agent/ 下一课一个 TypeScript 文件，用 pnpm lesson 运行。apps/web/ 是课程网站（Next.js）。学习过程中你只需要关注 apps/agent/。',
    },
    {
      callout: {
        type: 'tip',
        text: '已经装好 Node.js 和 pnpm？直接跳到第 2 步。快速确认：node --version 和 pnpm --version。',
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
      body: '从 nodejs.org 下载 Node.js 22+（也可以用 nvm / fnm 管理多版本）。装好后全局安装 pnpm。',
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
      title: '克隆仓库、安装依赖',
      body: '根目录执行 pnpm install，workspace 机制会一次装完所有子包的依赖。',
      code: {
        lang: 'bash',
        snippet: `git clone https://github.com/yai-dev/a101.git
cd a101
pnpm install`,
      },
    },
    {
      title: '填入 API Key',
      body: '复制示例文件，粘贴你的 Anthropic Key。MODEL_ID 和 ANTHROPIC_BASE_URL 可选——想换模型或走代理时才需要设。',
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
      title: '验证：跑第一课',
      body: '能看到提示符并正常回复，说明环境没问题。',
      code: {
        lang: 'bash',
        snippet: `pnpm lesson 1`,
      },
    },
    {
      title: '共享工具包',
      body: '从第二章起，每课都导入 apps/agent/shared/ 下的三个预置模块。ToolDef 把 JSON schema 和 run() 处理函数绑在一个对象里，定义和实现始终成对出现。chat() 封装一次 LLM 调用，返回「工具调用」或「最终文本」两种结果之一。BASE_TOOLS 提供四个标准文件工具（bash / read_file / write_file / edit_file），是所有 Agent 的基础能力。',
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
