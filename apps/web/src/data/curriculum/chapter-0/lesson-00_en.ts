import type { LessonLocale } from '../types'

export const en: LessonLocale = {
  title: 'Environment Setup',
  subtitle: 'Get everything running before lesson one',
  keyInsight: 'Five minutes of setup now saves you hours of debugging later',
  description: 'Install the required tools, clone the repository, configure your Anthropic API key, and verify everything works before starting the first lesson.',
  problem: 'Nothing is more frustrating than stopping mid-lesson to debug a missing dependency or a misconfigured environment. This setup guide walks you through everything you need so the first lesson runs on the first try.',
  sections: [
    {
      title: 'What you need',
      list: [
        'Node.js 22 or later — the runtime for all agent scripts',
        'pnpm 9 or later — the package manager used in this monorepo',
        'An Anthropic API key — create one at console.anthropic.com',
        'Git — to clone the repository',
      ],
    },
    {
      title: 'Workspace structure',
      body: 'The repository is a pnpm monorepo. apps/agent/ contains all the TypeScript agent source files you\'ll run with pnpm lesson. apps/web/ is the course website (Next.js). You only need to touch apps/agent/ during the course.',
    },
    {
      callout: {
        type: 'tip',
        text: 'If you already have Node.js and pnpm installed, you can skip straight to step 2. Run node --version and pnpm --version to check.',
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
      body: 'Install Node.js 22+ from nodejs.org or use a version manager like nvm or fnm. Then install pnpm globally. Verify both are available in your terminal.',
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
      title: 'Clone the repository and install dependencies',
      body: 'Clone the a101 repository and run pnpm install at the root. pnpm workspaces will install dependencies for all packages in the monorepo at once.',
      code: {
        lang: 'bash',
        snippet: `git clone https://github.com/yai-dev/a101.git
cd a101
pnpm install`,
      },
    },
    {
      title: 'Configure your Anthropic API key',
      body: 'Create a .env file in the apps/agent/ directory and add your Anthropic API key. Optionally set MODEL_ID to use a different model, or ANTHROPIC_BASE_URL to point to a proxy.',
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
      title: 'Run lesson 1.1',
      body: 'Test your setup by running the first agent lesson.',
      code: {
        lang: 'bash',
        snippet: `pnpm lesson 1`,
      },
    },
    {
      title: 'The shared toolkit',
      body: 'Every lesson from chapter 2 onward imports from apps/agent/shared/. These three modules are pre-built — you do not write them. ToolDef bundles a JSON schema with a run() handler so definitions and implementations travel together. chat() wraps a single LLM call and returns a typed result. BASE_TOOLS is the four standard file tools every agent needs.',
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
