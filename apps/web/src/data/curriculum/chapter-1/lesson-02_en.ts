import type { LessonLocale } from '../types'

export const en: LessonLocale = {
  title: 'Tools System',
  subtitle: 'More tools, same loop',
  keyInsight: 'The loop stays the same — you only grow the dispatch map',
  description: 'Add three file tools alongside bash — four tools total. The loop stays identical — only the tool definitions and a dispatch map change.',
  problem: 'With one tool, the loop could hard-code the handler. With four tools, you need a way to route each tool call to the right function without rewriting the loop. If you add a tool and also change the loop, you\'ve created a maintenance problem.',
  sections: [
    {
      title: 'The dispatch pattern',
      body: 'A plain Record<string, handler> maps tool names to functions. The loop reads HANDLERS[block.name] and calls whatever it finds. Adding a new tool means adding one entry to the map — nothing else changes.',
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
        'Added read_file, write_file, edit_file tool definitions.',
        'HANDLERS map routes tool name → function. The loop reads HANDLERS[block.name].',
        'safePath() checks that file paths stay inside the workspace directory.',
        'The loop body is identical to 1.1.',
      ],
    },
    {
      callout: {
        type: 'tip',
        text: 'Tool descriptions are what the model reads to decide which tool to use. Try changing a description and see if the model\'s behavior changes.',
      },
    },
  ],
  whatChanged: {
    from: '1.1 Core Loop',
    rows: [
      { component: 'Tools', before: '1 (bash only)', after: '4 (bash, read, write, edit)' },
      { component: 'Loop body', before: 'hard-coded handler', after: 'HANDLERS[name](input)' },
      { component: 'Safety', before: 'none', after: 'safePath() boundary check' },
    ],
  },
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
      body: 'Without constraints, the agent could read or overwrite any file on the system. A path resolver that rejects anything outside the working directory is the minimum security boundary every file-capable agent needs.',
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
      body: 'Reading, writing, and editing are the three fundamental ways an agent modifies the filesystem. Each wraps a Node.js fs operation with the workspace boundary check and returns a plain string — making tool results safe to pass back to the model.',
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
      title: 'The tool dispatch map',
      body: 'A plain object mapping tool names to handler functions is all you need to scale from one tool to many. The loop looks up the handler by name and calls it — no conditionals, no switch statements.',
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
      title: 'The loop with dispatch',
      body: 'Plugging the dispatch map into the loop is a one-line change. The loop no longer cares which tool was called — it just looks up the name, calls the handler, and collects the result.',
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
