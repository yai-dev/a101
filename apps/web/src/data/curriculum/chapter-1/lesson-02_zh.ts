import type { LessonLocale } from '../types'

export const zh: LessonLocale = {
  title: '工具系统',
  subtitle: '工具变多，循环不变',
  keyInsight: '循环保持不变——你只需扩展调度表',
  description: '在 bash 基础上增加三个文件工具——共四个。循环代码完全不变——只是多了工具定义和一张调度表。',
  problem: '只有一个工具时，循环可以直接调用处理函数。有四个工具时，你需要一种方式将工具调用路由到正确的函数，而不重写循环。如果你同时添加工具和修改循环，就制造了一个维护问题。',
  sections: [
    {
      title: '调度模式',
      body: '一个普通的 Record<string, handler> 将工具名映射到函数。循环读取 HANDLERS[block.name] 并调用找到的函数。添加新工具意味着在映射中添加一条记录——其他什么都不变。',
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
// 在循环中：
const result = await HANDLERS[block.name](block.input)`,
      },
    },
    {
      title: '相比 1.1 的变化',
      list: [
        '新增了 read_file、write_file、edit_file 工具定义。',
        'HANDLERS 映射工具名 → 函数。循环读取 HANDLERS[block.name]。',
        'safePath() 确保文件路径不会超出工作目录范围。',
        '循环主体与 1.1 完全相同。',
      ],
    },
    {
      callout: {
        type: 'tip',
        text: '工具描述是模型用来决定调用哪个工具的依据。试着修改一个描述，看看模型的行为是否改变。',
      },
    },
  ],
  whatChanged: {
    from: '1.1 核心循环',
    rows: [
      { component: '工具数量', before: '1 个（仅 bash）', after: '4 个（bash, read, write, edit）' },
      { component: '循环主体', before: '硬编码处理函数', after: 'HANDLERS[name](input)' },
      { component: '安全检查', before: '无', after: 'safePath() 边界检查' },
    ],
  },
  tryIt: {
    command: 'pnpm lesson 2',
    prompts: [
      '读取 package.json 并总结依赖项',
      '创建一个包含 clamp() 函数的 utils.ts 文件',
      '编辑 hello.ts，添加一个 farewell() 函数',
      '列出最近一次 git 提交中修改的所有文件',
    ],
  },
  implementationSteps: [
    {
      title: '工作区边界',
      body: '没有限制，Agent 可以读写系统上的任何文件。一个拒绝工作目录之外路径的解析器是所有文件操作 Agent 的最小安全边界。',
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
      title: '三种文件操作',
      body: '读取、写入和编辑是 Agent 修改文件系统的三种基本方式。每种操作都包裹一个 Node.js fs 操作，通过工作区边界检查，并返回纯字符串——工具结果可以安全地传回给模型。',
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
      title: '工具分发映射表',
      body: '用工具名映射到处理函数的普通对象就能让工具从一个扩展到多个。循环按名称查找处理函数并调用——没有条件语句，没有 switch。',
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
      title: '使用分发表的循环',
      body: '把分发表接入循环只需改一行。循环不再关心调用了哪个工具——它查找名称，调用处理函数，收集结果。',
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
