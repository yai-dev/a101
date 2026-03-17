import type { LessonLocale } from '../types'

export const en: LessonLocale = {
  title: 'Tools System',
  subtitle: 'More tools, same loop',
  keyInsight: 'The loop stays the same — you only add entries to the tool registry',
  description: 'Add three file tools alongside bash — four tools total. The loop stays identical — only the tool definitions and a tool registry change.',
  problem: 'Lesson 1.1 gave the agent only bash — it can read or edit files, but only by spawning cat or sed. That works, but it\'s noisy, slow, and loses structure. You want read_file, write_file, edit_file. The loop from 1.1 doesn\'t care which tool ran; the missing piece is a tool registry that routes by name without touching the loop.',
  sections: [
    {
      title: 'The tool registry',
      body: 'HANDLERS is a tool registry: Record<string, handler> maps tool names to async functions. The loop does HANDLERS[block.name](block.input) — no switch, no if/else. Adding a tool means adding one registry entry; the loop never changes. Unknown tool names return a string error so the model can self-correct.',
    },
    {
      code: {
        lang: 'typescript',
        snippet: `const HANDLERS: Record<string, (input: Record<string, unknown>) => Promise<string>> = {
  bash:       ({ command })                  => runBash(command),
  read_file:  ({ path, limit })              => runRead(path, limit),
  write_file: ({ path, content })            => runWrite(path, content),
  edit_file:  ({ path, old_text, new_text }) => runEdit(path, old_text, new_text),
}
// In the loop:
const result = await HANDLERS[block.name](block.input)`,
      },
    },
    {
      title: 'What changed vs 1.1',
      list: [
        'Three new tools: read_file, write_file, edit_file — each with input_schema for the model.',
        'HANDLERS registry: tool name → handler function. Loop unchanged — it just looks up and calls.',
        'safePath() enforces workspace boundary — blocks ../../../etc/passwd-style escapes.',
        'Loop body identical — the delta is entirely outside the loop.',
      ],
    },
    {
      callout: {
        type: 'tip',
        text: 'Tool descriptions are what the model reads to decide which tool to use. Try changing a description and see if the model\'s behavior changes.',
      },
    },
  ],
  tryIt: {
    command: 'pnpm lesson 2',
    prompts: [
      'Read the package.json and summarize the dependencies',
      'Create a utils.ts file with a clamp() function',
      'Edit hello.ts to add a farewell() function',
      'List all files modified in the last git commit',
    ],
  },
  implementationSteps: [
    {
      title: 'A workspace boundary',
      body: 'File tools need a sandbox. safePath resolves relative paths against WORKDIR and throws if the result escapes it. Every file operation goes through it — no bypass. This is the minimum boundary; production agents often add allowlists or deny patterns.',
      code: {
        lang: 'typescript',
        snippet: `function safePath(p: string): string {
  const abs = resolve(WORKDIR, p)  // resolve relative paths against the workspace root
  if (!abs.startsWith(WORKDIR)) throw new Error(\`Path escapes workspace: \${p}\`)  // block ../../../etc/passwd
  return abs  // safe to use
}`,
      },
    },
    {
      title: 'Three file operations',
      body: 'read_file: truncate by lines or bytes to avoid context overflow; tell the model when more exists. write_file: mkdir -p parent dirs, overwrite atomically. edit_file: search-and-replace, fail if oldText not found — never partial-write. All return strings; errors as Error: ... so the model sees them.',
      code: {
        lang: 'typescript',
        snippet: `async function runRead(path: string, limit?: number): Promise<string> {
  try {
    const lines = (await readFile(safePath(path), 'utf-8')).split('\\n')
    const truncated = limit && limit < lines.length
      ? [...lines.slice(0, limit), \`... (\${lines.length - limit} more lines)\`]  // tell the model there's more
      : lines
    return truncated.join('\\n').slice(0, 50_000)  // hard cap prevents single file flooding context
  } catch (e) {
    return \`Error: \${(e as Error).message}\`
  }
}

async function runWrite(path: string, content: string): Promise<string> {
  try {
    const abs = safePath(path)
    await mkdir(dirname(abs), { recursive: true })  // create parent dirs automatically
    await writeFile(abs, content)
    return \`Wrote \${content.length} bytes to \${path}\`
  } catch (e) {
    return \`Error: \${(e as Error).message}\`
  }
}

async function runEdit(path: string, oldText: string, newText: string): Promise<string> {
  try {
    const abs = safePath(path)
    const src = await readFile(abs, 'utf-8')
    if (!src.includes(oldText)) return \`Error: text not found in \${path}\`  // fail safely — never partial-write
    await writeFile(abs, src.replace(oldText, newText))  // replace first occurrence only
    return \`Edited \${path}\`
  } catch (e) {
    return \`Error: \${(e as Error).message}\`
  }
}`,
      },
    },
    {
      title: 'The tool registry',
      body: 'HANDLERS is the extension point — a tool registry. New tool = one new TOOLS definition + one new HANDLERS entry. The loop never branches on tool name — it stays O(1) lookup. TypeScript casts on input are a pragmatic trade-off; a schema validator would be stricter but adds runtime cost.',
      code: {
        lang: 'typescript',
        snippet: `// HANDLERS maps tool name → function — the loop never needs to know which tools exist
const HANDLERS: Record<string, (input: Record<string, unknown>) => Promise<string>> = {
  bash:       ({ command })                    => runBash(command as string),
  read_file:  ({ path, limit })                => runRead(path as string, limit as number | undefined),
  write_file: ({ path, content })              => runWrite(path as string, content as string),
  edit_file:  ({ path, old_text, new_text })   => runEdit(path as string, old_text as string, new_text as string),
  // adding a new tool = adding one line here — the loop stays unchanged
}`,
      },
    },
    {
      title: 'The loop using the registry',
      body: 'Replace the hard-coded runBash call with handler = HANDLERS[block.name]. If missing, return Unknown tool: ... — the model gets feedback and can retry with a different tool. The loop stays generic; all tool-specific logic lives in the registry.',
      code: {
        lang: 'typescript',
        snippet: `for (const block of response.content) {
  if (block.type === 'tool_use') {
    const handler = HANDLERS[block.name]  // look up by name — no if/else chain needed
    const output = handler
      ? await handler(block.input as Record<string, unknown>)
      : \`Unknown tool: \${block.name}\`  // graceful fallback — tell the model it chose a nonexistent tool
    results.push({ type: 'tool_result', tool_use_id: block.id, content: output })
  }
}`,
      },
    },
  ],
}
