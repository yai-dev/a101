import type { LessonLocale } from '../types'

export const en: LessonLocale = {
  title: 'Followup',
  subtitle: 'Continue after the agent finishes',
  keyInsight: 'All turns share one messages array — the agent remembers every prior turn',
  description: 'An outer loop lets you send a new task after the agent replies. All turns share the same message history, so the agent remembers everything.',
  problem: 'The agent just built a calculator. You want to add sqrt, then write tests, then ask what functions exist. In 1.3, each of those would require restarting the whole process — new run, empty history, no memory. Follow-up wraps the inner loop: when the agent finishes, prompt "follow-up?" and if you reply, inject into the same messages array and run again. Same context, new task.',
  sections: [
    {
      title: 'The outer loop',
      body: '1.3: inner loop exits → program ends. 1.4: inner loop exits → print reply → promptFollowUp() → if user types something, push to messages and re-enter inner loop. The messages array is never reset. Design: same pattern as chat UIs — each "send" is one outer iteration; full history is what makes the model feel like it remembers.',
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
        'Follow-ups append to the same messages array — no truncation, no summarization. Agent sees everything.',
        'q or empty Enter → promptFollowUp returns [] → outer loop breaks. Handles Ctrl+D and piped input.',
        'Steering from 1.3 remains — you can still redirect mid-task. Follow-up is for after the agent finishes.',
      ],
    },
    {
      callout: {
        type: 'info',
        text: 'This is the same pattern used in chat apps. Each "send" is one outer loop iteration. The full history is what makes the model feel like it remembers you.',
      },
    },
  ],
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
      body: 'promptFollowUp blocks until the user types a line. Edge cases: stdin closed (piped input, Ctrl+D) → return [] immediately, don\'t hang. Empty or "q" → return []. Otherwise wrap in [{ role: "user", content }]. Uses once("line") and once("close") with removeAllListeners to avoid double-resolve if both fire.',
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
      body: 'Without this, the model may treat follow-ups as unrelated or redundant. "After finishing, you may receive follow-up requests — treat them as continuations of the same session." One sentence shifts reasoning: it expects context to persist and will reference prior work.',
      code: {
        lang: 'typescript',
        snippet: `const SYSTEM = \`You are a coding agent at \${WORKDIR}. Use tools to complete tasks.
After finishing, you may receive follow-up requests — treat them as continuations of the same session.\``,
      },
    },
    {
      title: 'The outer conversation loop',
      body: 'Flow: inner loop exits → print last assistant message → promptFollowUp → if [] break; else push to messages, drain steering (catch anything typed during prompt), re-enter inner loop. The drain after prompt is important — user might type while we were waiting.',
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
      body: 'The history array is created once, passed into agentLoop, and mutated in place. Every turn — initial task, follow-ups, steering — appends. No summarization, no sliding window. Trade-off: context grows; for very long sessions you\'d add truncation. For typical use, full history is the right default.',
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
