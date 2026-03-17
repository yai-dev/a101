import type { LessonLocale } from '../types'

export const en: LessonLocale = {
  title: 'Followup',
  subtitle: 'Continue after the agent finishes',
  keyInsight: 'All turns share one messages array — the agent remembers every prior turn',
  description: 'An outer loop lets you send a new task after the agent replies. All turns share the same message history, so the agent remembers everything.',
  problem: 'After the inner loop exits and the agent replies, the program ends and all context is lost. If you want to ask a follow-up question or assign a related task, you have to start over — and the agent has no memory of what just happened.',
  sections: [
    {
      title: 'The outer loop',
      body: 'In 1.3, the inner loop exits and the program ends. In 1.4, after the agent replies we ask "follow-up?" and restart if the user responds. The whole conversation — every tool call, every result — stays in the messages array across turns.',
    },
    {
      code: {
        lang: 'typescript',
        snippet: `while (true) {          // outer loop: one iteration per conversation turn
  // ... inner loop (steering + tools) ...
  // print final response
  const followUps = await promptFollowUp()  // ask the user
  if (!followUps.length) break              // 'q' or empty → exit
  for (const msg of followUps) messages.push(msg)  // inject and restart
}`,
      },
    },
    {
      title: 'Key points',
      list: [
        'Follow-up messages are added to the same messages array — the agent sees the full history.',
        'Typing q or pressing Enter with nothing exits the outer loop.',
        'The steering queue from 1.3 is still active inside the inner loop.',
      ],
    },
    {
      callout: {
        type: 'info',
        text: 'This is the same pattern used in chat apps. Each "send" is one outer loop iteration. The full history is what makes the model feel like it remembers you.',
      },
    },
  ],
  whatChanged: {
    from: '1.3 Steering',
    rows: [
      { component: 'Session length', before: 'single task, exits after reply', after: 'multi-turn with promptFollowUp()' },
      { component: 'Memory', before: 'none between runs', after: 'full messages[] shared across all turns' },
      { component: 'Exit', before: 'automatic on completion', after: 'user types q or empty Enter' },
    ],
  },
  tryIt: {
    command: 'pnpm lesson 4',
    prompts: [
      'Create a simple calculator in calc.ts',
      '(Follow-up): add a square root function to it',
      '(Follow-up): write tests for all the functions',
      '(Follow-up): what functions does the file now have?',
    ],
  },
  implementationSteps: [
    {
      title: 'The follow-up prompt',
      body: 'After the agent finishes, we ask the user if they want to continue. The function handles all the edge cases — closed stdin, empty input, the "q" quit signal — and returns either the follow-up message or an empty array to signal done.',
      code: {
        lang: 'typescript',
        snippet: `async function promptFollowUp(stdinClosed: boolean): Promise<Anthropic.MessageParam[]> {
  if (stdinClosed || process.stdin.destroyed || process.stdin.readableEnded) return []  // don't hang on a closed pipe
  process.stdout.write('\\n[done] follow-up? (q to quit) >> ')
  return new Promise(resolve => {
    const rl = createInterface({ input: process.stdin, output: process.stdout })
    const done = (text?: string) => {
      rl.removeAllListeners()  // prevent double-resolve if both 'line' and 'close' fire
      rl.close()
      resolve(text && text !== 'q' ? [{ role: 'user' as const, content: text }] : [])
    }
    rl.once('line', line => done(line.trim()))
    rl.once('close', () => done())  // handles Ctrl+D / piped input ending
  })
}`,
      },
    },
    {
      title: 'A system prompt that embraces continuity',
      body: 'The model should know it is in a multi-turn session, not a one-shot exchange. A single sentence in the system prompt changes how it reasons about continuations.',
      code: {
        lang: 'typescript',
        snippet: `const SYSTEM = \`You are a coding agent at \${WORKDIR}. Use tools to complete tasks.
After finishing, you may receive follow-up requests — treat them as continuations of the same session.\``,
      },
    },
    {
      title: 'The outer conversation loop',
      body: 'After the inner tool-execution loop exits, the outer loop asks whether to continue. If the user replies, the message is appended to the same history and the inner loop runs again — same context, new task.',
      code: {
        lang: 'typescript',
        snippet: `while (true) {
  // ... inner tool loop ...

  const last = messages.at(-1)!.content
  if (Array.isArray(last)) {
    for (const b of last) { if ('text' in b) process.stdout.write(b.text + '\\n') }
  }

  const followUps = await promptFollowUp(steering.isClosed())
  if (!followUps.length) break  // user typed 'q' or empty Enter — session ends here

  for (const msg of followUps) messages.push(msg)  // inject into the same shared history
  pending = steering.drain()  // don't miss any messages typed while we were prompting
}`,
      },
    },
    {
      title: 'Shared message history across turns',
      body: 'Passing the same array to every agentLoop call is what gives the agent memory. Each turn appends to it; nothing is ever reset. The agent can reference any prior exchange without being re-told.',
      code: {
        lang: 'typescript',
        snippet: `// All turns share the same messages array — the agent remembers the full conversation.
async function agentLoop(messages: Anthropic.MessageParam[]): Promise<void> {
  const steering = createSteeringQueue()
  await new Promise(r => setImmediate(r))  // yield to let readline register before first drain
  let pending = steering.drain()

  while (true) {
    // inner loop uses messages — never recreated
    // ...
  }

  steering.close()
}

const history: Anthropic.MessageParam[] = []
history.push({ role: 'user', content: firstLine })
await agentLoop(history)  // history grows with each turn — agent always has full memory`,
      },
    },
  ],
}
