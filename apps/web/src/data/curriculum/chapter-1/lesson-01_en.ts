import type { LessonLocale } from '../types'

export const en: LessonLocale = {
  title: 'Agent Core Loop',
  subtitle: 'One loop, one stop condition',
  keyInsight: 'The minimal agent is a while loop with one exit: stop_reason !== "tool_use"',
  description: 'Strip an agent down to its smallest possible form: a while loop that calls the LLM and executes tools until the model says it\'s done.',
  problem: 'A language model can reason about code, but it can\'t touch the real world — it can\'t read files, run tests, or check errors. Without a loop, you have to copy-paste every tool result back by hand. You become the loop.',
  sections: [
    {
      title: 'The loop',
      body: 'The model controls when the loop ends, not you. When stop_reason is anything other than tool_use — whether end_turn, max_tokens, or something else — the loop exits. Every tool result goes back as a user message so the model sees what happened before deciding the next step.',
    },
    {
      code: {
        lang: 'typescript',
        snippet: `while (true) {
  const response = await client.messages.create({ model, system, messages, tools })
  messages.push({ role: 'assistant', content: response.content })
  if (response.stop_reason !== 'tool_use') return   // done
  // execute each tool_use block, collect results
  messages.push({ role: 'user', content: results })
}`,
      },
    },
    {
      title: 'Three things to notice',
      list: [
        'The model decides when to stop — stop_reason !== "tool_use" is the exit condition.',
        'Tool results go back as user messages. The model needs to see what happened.',
        'The loop doesn\'t know what tool ran. It just dispatches whatever the model asked for.',
      ],
    },
    {
      callout: {
        type: 'tip',
        text: 'Run 1.1-core-loop.ts and ask the agent to list files or write a short script. Watch it call bash several times before replying — that\'s the loop at work.',
      },
    },
  ],
  tryIt: {
    command: 'pnpm lesson 1',
    prompts: [
      'List all TypeScript files in this directory',
      'Create a file called hello.ts that exports a greet() function',
      'What is the current git branch?',
      'Create a directory called output/ and write 3 files in it',
    ],
  },
  implementationSteps: [
    {
      title: 'The client and its one tool',
      body: 'The agent needs exactly one input/output channel to the real world. A single bash tool keeps the first version as simple as possible — one tool to rule them all until we understand the loop.',
      code: {
        lang: 'typescript',
        snippet: `const client = new Anthropic({ ...(process.env.ANTHROPIC_BASE_URL ? { baseURL: process.env.ANTHROPIC_BASE_URL } : {}) })
// ANTHROPIC_BASE_URL lets you point at a proxy without changing code
const MODEL = process.env.MODEL_ID ?? 'claude-opus-4-5'  // swap models via env — no code change needed
const SYSTEM = \`You are a coding agent at \${process.cwd()}. Use bash to complete tasks. Act, don't explain.\`
// "Act, don't explain" cuts chatty preamble — the agent should produce output, not commentary

const TOOLS: Anthropic.Tool[] = [{
  name: 'bash',
  description: 'Run a shell command.',  // the model reads this to decide when to use the tool
  input_schema: { type: 'object', properties: { command: { type: 'string' } }, required: ['command'] },
}]`,
      },
    },
    {
      title: 'A safe command runner',
      body: 'The LLM cannot run shell commands directly, so we need a bridge. runBash turns any shell command into a Promise<string> — errors included — so the loop never has to worry about exceptions.',
      code: {
        lang: 'typescript',
        snippet: `async function runBash(command: string): Promise<string> {
  try {
    const { stdout, stderr } = await execa(command, { shell: true, timeout: 120_000 })  // 2-min cap for slow builds
    return ((stdout + stderr).trim() || '(no output)').slice(0, 50_000)  // cap at 50k — prevents context overflow
  } catch (e) {
    return \`Error: \${(e as Error).message}\`  // errors are values, not exceptions — the loop continues
  }
}`,
      },
    },
    {
      title: 'The agent loop',
      body: 'The loop is the core idea: call the model, do what it asks, repeat. The only exit condition is when the model stops requesting tools. Everything else — what tool was called, what it returned — is handled inside the loop.',
      code: {
        lang: 'typescript',
        snippet: `async function agentLoop(messages: Anthropic.MessageParam[]): Promise<void> {
  while (true) {
    const response = await client.messages.create({ model: MODEL, system: SYSTEM, messages, tools: TOOLS, max_tokens: 8000 })
    messages.push({ role: 'assistant', content: response.content })  // always record before checking stop_reason

    if (response.stop_reason !== 'tool_use') return  // model is done — no more tools requested

    const results: Anthropic.ToolResultBlockParam[] = []
    for (const block of response.content) {
      if (block.type === 'tool_use') {  // one response can contain multiple tool_use blocks
        const output = await runBash((block.input as { command: string }).command)
        results.push({ type: 'tool_result', tool_use_id: block.id, content: output })
      }
    }
    messages.push({ role: 'user', content: results })  // all results in a single user message
  }
}`,
      },
    },
    {
      title: 'The REPL shell',
      body: 'A read-eval-print loop wraps the agent so you can send tasks from stdin. The history array persists across turns so the agent can reference what happened in previous interactions.',
      code: {
        lang: 'typescript',
        snippet: `const history: Anthropic.MessageParam[] = []
for await (const chunk of process.stdin) {
  const query = (chunk as Buffer).toString().trim()
  if (!query || query === 'q') break  // 'q' or empty Enter exits
  history.push({ role: 'user', content: query })
  await agentLoop(history)  // history accumulates — the agent remembers previous turns
  const last = history.at(-1)!.content
  if (Array.isArray(last)) {
    for (const b of last) { if ('text' in b) process.stdout.write(b.text + '\\n') }  // skip tool_use blocks
  }
}`,
      },
    },
  ],
}
