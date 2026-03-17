import type { LessonLocale } from '../types'

export const en: LessonLocale = {
  title: 'Environment Setup',
  subtitle: 'Get everything running before lesson one',
  keyInsight: 'Five minutes of setup now means zero interruptions later.',
  description: 'Clone the repo, install dependencies, drop in your API key, and confirm it all works — then you never think about setup again.',
  problem: 'Every lesson in this course runs a real TypeScript agent that calls the Anthropic API. Before you can do that, you need three things on your machine: a Node.js runtime, the pnpm package manager, and a valid API key. This page walks through each one.',
  sections: [
    {
      title: 'Prerequisites',
      list: [
        'Node.js 22+ — runtime for every agent script',
        'pnpm 9+ — the monorepo package manager',
        'Anthropic API key — get one at console.anthropic.com',
        'Git — to clone the repo',
      ],
    },
    {
      title: 'Repo layout',
      body: 'This is a pnpm monorepo. apps/agent/ holds the TypeScript agent scripts you run with pnpm lesson — one file per lesson. apps/web/ is the course site (Next.js). During the course you only touch apps/agent/.',
    },
    {
      callout: {
        type: 'tip',
        text: 'Already have Node.js and pnpm? Skip to step 2. Quick check: node --version and pnpm --version.',
      },
    },
  ],
  tryIt: {
    command: 'pnpm lesson 1',
    prompts: [
      'List the files in the current directory',
      'What version of Node.js is installed?',
    ],
  },
  implementationSteps: [
    {
      title: 'Install Node.js and pnpm',
      body: 'Grab Node.js 22+ from nodejs.org (or use nvm / fnm if you manage multiple versions). Then install pnpm globally. Both commands should work in any terminal after this.',
      code: {
        lang: 'bash',
        snippet: `# Install pnpm (if not already installed)
npm install -g pnpm

# Verify versions
node --version   # should print v22.x.x or higher
pnpm --version   # should print 9.x.x or higher`,
      },
    },
    {
      title: 'Clone and install',
      body: 'Clone the repo and run pnpm install at the root — workspaces take care of every sub-package in one shot.',
      code: {
        lang: 'bash',
        snippet: `git clone https://github.com/yai-dev/a101.git
cd a101
pnpm install`,
      },
    },
    {
      title: 'Add your API key',
      body: 'Copy the example env file and paste your Anthropic key. MODEL_ID and ANTHROPIC_BASE_URL are optional — useful if you want a different model or route through a proxy.',
      code: {
        lang: 'bash',
        snippet: `# Create the env file
cp apps/agent/.env.example apps/agent/.env

# Edit it and add your key
# ANTHROPIC_API_KEY=sk-ant-...

# Optional overrides:
# MODEL_ID=claude-opus-4-5
# ANTHROPIC_BASE_URL=https://your-proxy.example.com`,
      },
    },
    {
      title: 'Verify: run lesson 1',
      body: 'If this prints a prompt and responds to your input, you are good to go.',
      code: {
        lang: 'bash',
        snippet: `pnpm lesson 1`,
      },
    },
    {
      title: 'The shared toolkit',
      body: 'Starting in chapter 2, every lesson imports three modules from apps/agent/shared/ — they are pre-built, not something you write. ToolDef pairs a JSON schema with its run() handler so a tool\'s definition and implementation always travel together. chat() wraps a single LLM call and returns either a tool invocation or final text. BASE_TOOLS gives every agent the same four file-system tools (bash, read_file, write_file, edit_file).',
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
