import type { LessonLocale } from '../types'

export const en: LessonLocale = {
  title: 'Agent Core Loop',
  subtitle: 'One loop, one stop condition',
  keyInsight: 'The minimal agent is a while loop with one exit: stop_reason !== "tool_use"',
  description: 'Strip an agent down to its smallest possible form: a while loop that calls the LLM and executes tools until the model says it\'s done.',
  problem: 'What is an agent, really? A language model reasons in text — it can\'t read files, run tests, or see what happened. The agent is the loop that bridges that gap: call the model, run what it asks, feed the result back, repeat until done. Without it, you\'re the one copy-pasting results — you become the loop.',
  sections: [
    {
      title: 'The loop',
      body: 'The model owns the exit condition — not you. When stop_reason is anything other than tool_use (end_turn, max_tokens, etc.), the loop exits. Design trade-off: treating tool results as user messages keeps the API simple and lets the model see the full chain of cause and effect before each decision.',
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
        'Model owns the stop — stop_reason !== "tool_use" is the single exit condition.',
        'Tool results as user messages — the model must see outcomes before deciding next steps.',
        'Loop is tool-agnostic — it dispatches whatever the model requests; no hard-coded tool logic.',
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
      body: 'Architectural choice: one tool (bash) for the first version. It gives the agent full filesystem and process access while keeping the loop logic minimal. We add more tools later; the loop stays unchanged.',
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
      body: 'Errors as values, not exceptions — runBash returns Error: ... strings instead of throwing. The loop stays linear; the model sees failures and can retry or adjust. Common pitfall: letting exceptions bubble would break the loop and lose context.',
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
      body: 'Core architecture: call model → record response → if tool_use, execute and push results → repeat. The loop records the assistant message before checking stop_reason so the final reply is always in history. Multiple tool_use blocks per response are handled in one pass.',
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
      body: 'The REPL mutates a shared history array — each turn appends to it. The agent sees prior turns without re-prompting. Design: we print only text blocks from the last message; tool_use blocks are internal and not shown.',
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
