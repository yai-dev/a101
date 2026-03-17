import type { LessonLocale } from '../types'

export const zh: LessonLocale = {
  title: '工具系统',
  subtitle: '工具变多，循环不变',
  keyInsight: '循环保持不变——你只需往注册表里加工具',
  description: '在 bash 基础上增加三个文件工具——共四个。循环代码完全不变——只是多了工具定义和一张工具注册表。',
  problem: '1.1 只给了 Agent 一个 bash——读写文件全靠 cat、sed。能跑，但啰嗦、慢、还丢结构。你希望有 read_file、write_file、edit_file。1.1 的循环本身不关心调用了哪个工具；缺的是一个工具注册中心，按名称查找并执行，且不碰循环。',
  sections: [
    {
      title: '工具注册中心',
      body: 'HANDLERS 就是一个工具注册表：Record<string, handler> 把工具名映射到异步函数。循环执行 HANDLERS[block.name](block.input)——不用 switch，不用 if/else。新增工具只需在注册表里加一行，循环完全不感知。未知工具名返回字符串错误，模型收到后可以自我纠正。',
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
        '三个新工具：read_file、write_file、edit_file——各自带 input_schema 供模型使用。',
        'HANDLERS 注册表：工具名 → 处理函数。循环不变——只负责按名查找并调用。',
        'safePath() 强制工作区边界——拦截 ../../../etc/passwd 这类路径逃逸。',
        '循环主体完全一致——改动全在循环外。',
      ],
    },
    {
      callout: {
        type: 'tip',
        text: '工具描述是模型用来决定调用哪个工具的依据。试着修改一个描述，看看模型的行为是否改变。',
      },
    },
  ],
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
      body: '文件工具需要沙箱。safePath 以 WORKDIR 为基准解析相对路径，若结果逃出则抛错。所有文件操作都经它——无旁路。这是最小边界；生产环境常再加白名单或 deny 规则。',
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
      body: 'read_file：按行或字节截断，避免上下文溢出；告诉模型还有更多内容。write_file：自动 mkdir 父目录，原子覆盖。edit_file：查找替换，若 oldText 不存在则失败——绝不部分写入。全部返回字符串；错误以 Error: ... 形式，模型可见。',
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
      title: '工具注册表',
      body: 'HANDLERS 是整个工具系统的扩展点。新增工具 = 一条 TOOLS 定义 + 一条 HANDLERS 注册。循环从不按工具名分支——O(1) 查找。TypeScript 对 input 做类型断言是务实取舍；加 schema 校验更严格，但会增加运行时开销。',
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
      title: '循环如何使用注册表',
      body: '把硬编码的 runBash 换成 handler = HANDLERS[block.name]。若不存在，返回 Unknown tool: ...——模型收到反馈，可换工具重试。循环保持通用；所有工具相关逻辑都在注册表里。',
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
