export type Difficulty = 'beginner' | 'intermediate' | 'advanced'

export interface ContentSection {
  title?: string
  body?: string
  code?: { lang: string; snippet: string }
  list?: string[]
  callout?: { type: 'info' | 'tip' | 'warning'; text: string }
}

export interface WhatChangedRow {
  component: string
  before: string
  after: string
}

export interface LessonLocale {
  title: string
  subtitle: string
  keyInsight: string
  description: string
  problem: string
  sections: ContentSection[]
  whatChanged?: {
    from: string
    rows: WhatChangedRow[]
  }
  tryIt?: {
    command: string
    prompts: string[]
  }
}

export interface Lesson {
  slug: string
  index: number
  chapter: string
  chapterIndex: number
  difficulty: Difficulty
  duration: string
  en: LessonLocale
  zh: LessonLocale
}

export interface Chapter {
  id: string
  number: number
  en: { title: string; subtitle: string; description: string }
  zh: { title: string; subtitle: string; description: string }
  lessons: Lesson[]
}

export const chapters: Chapter[] = [
  {
    id: 'chapter-1',
    number: 1,
    en: {
      title: 'Agent Core Loop & Tools',
      subtitle: 'The foundation every agent is built on',
      description:
        'Understand the loop that drives all agent behavior. Start with the simplest possible form, add tools, then learn two ways to interact with a running agent: steering mid-task and continuing after completion.',
    },
    zh: {
      title: 'Agent 核心循环与工具',
      subtitle: '所有 Agent 的基础所在',
      description:
        '理解驱动所有 Agent 行为的循环。从最简单的形态出发，逐步增加工具，再学习与运行中的 Agent 交互的两种方式：运行时引导与任务完成后追加。',
    },
    lessons: [
      {
        slug: 'lesson-01',
        index: 1,
        chapter: '1.1',
        chapterIndex: 1,
        difficulty: 'beginner',
        duration: '20 min',
        en: {
          title: 'Agent Core Loop',
          subtitle: 'One loop, one stop condition',
          keyInsight: 'The minimal agent is a while loop with one exit: stop_reason !== "tool_use"',
          description: 'Strip an agent down to its smallest possible form: a while loop that calls the LLM and executes tools until the model says it\'s done.',
          problem: 'A language model can reason about code, but it can\'t touch the real world — it can\'t read files, run tests, or check errors. Without a loop, you have to copy-paste every tool result back by hand. You become the loop.',
          sections: [
            {
              title: 'The loop',
              body: 'The model controls when the loop ends, not you. When stop_reason is end_turn, the loop exits. Every tool result goes back as a user message so the model sees what happened before deciding the next step.',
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
            command: 'tsx apps/agent/ch1-core/1.1-core-loop.ts',
            prompts: [
              'List all TypeScript files in this directory',
              'Create a file called hello.ts that exports a greet() function',
              'What is the current git branch?',
              'Create a directory called output/ and write 3 files in it',
            ],
          },
        },
        zh: {
          title: 'Agent 核心循环',
          subtitle: '一个循环，一个停止条件',
          keyInsight: '最小化 Agent 就是一个 while 循环，唯一出口：stop_reason !== "tool_use"',
          description: '把 Agent 精简到最小形态：一个 while 循环，不断调用 LLM、执行工具，直到模型说完成为止。',
          problem: '语言模型能推理代码，但它碰不到真实世界——它无法读取文件、运行测试或检查错误。没有循环，你就得手动把每次工具结果粘贴回去。你自己成了循环。',
          sections: [
            {
              title: '这个循环',
              body: '循环何时结束由模型控制，而非你。当 stop_reason 为 end_turn 时，循环退出。每个工具结果作为 user 消息返回，让模型在决定下一步之前看到发生了什么。',
            },
            {
              code: {
                lang: 'typescript',
                snippet: `while (true) {
  const response = await client.messages.create({ model, system, messages, tools })
  messages.push({ role: 'assistant', content: response.content })
  if (response.stop_reason !== 'tool_use') return   // 完成
  // 执行每个 tool_use 块，收集结果
  messages.push({ role: 'user', content: results })
}`,
              },
            },
            {
              title: '三件值得注意的事',
              list: [
                '模型决定何时停止——stop_reason !== "tool_use" 是退出条件。',
                '工具结果作为 user 消息返回。模型需要看到发生了什么。',
                '循环不知道运行了什么工具。它只是分派模型要求的任何工具。',
              ],
            },
            {
              callout: {
                type: 'tip',
                text: '运行 1.1-core-loop.ts，让 Agent 列出文件或写一个小脚本。观察它在回复之前多次调用 bash——这就是循环在运作。',
              },
            },
          ],
          tryIt: {
            command: 'tsx apps/agent/ch1-core/1.1-core-loop.ts',
            prompts: [
              '列出这个目录下所有的 TypeScript 文件',
              '创建一个名为 hello.ts 的文件，导出一个 greet() 函数',
              '当前的 git 分支是什么？',
              '创建一个 output/ 目录并在其中写入 3 个文件',
            ],
          },
        },
      },
      {
        slug: 'lesson-02',
        index: 2,
        chapter: '1.2',
        chapterIndex: 1,
        difficulty: 'beginner',
        duration: '25 min',
        en: {
          title: 'Tools System',
          subtitle: 'More tools, same loop',
          keyInsight: 'The loop stays the same — you only grow the dispatch map',
          description: 'Add four file tools to the agent. The loop stays identical — only the tool definitions and a dispatch map change.',
          problem: 'With one tool, the loop could hard-code the handler. With four tools, you need a way to route each tool call to the right function without rewriting the loop. If you add a tool and also change the loop, you\'ve created a maintenance problem.',
          sections: [
            {
              title: 'The dispatch pattern',
              body: 'A plain Record<string, handler> maps tool names to functions. The loop reads HANDLERS[block.name] and calls whatever it finds. Adding a new tool means adding one entry to the map — nothing else changes.',
            },
            {
              code: {
                lang: 'typescript',
                snippet: `const HANDLERS: Record<string, (input: unknown) => Promise<string>> = {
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
            command: 'tsx apps/agent/ch1-core/1.2-tools.ts',
            prompts: [
              'Read the package.json and summarize the dependencies',
              'Create a utils.ts file with a clamp() function',
              'Edit hello.ts to add a farewell() function',
              'List all files modified in the last git commit',
            ],
          },
        },
        zh: {
          title: '工具系统',
          subtitle: '工具变多，循环不变',
          keyInsight: '循环保持不变——你只需扩展调度表',
          description: '给 Agent 增加四个文件工具。循环代码完全不变——只是多了工具定义和一张调度表。',
          problem: '只有一个工具时，循环可以直接调用处理函数。有四个工具时，你需要一种方式将工具调用路由到正确的函数，而不重写循环。如果你同时添加工具和修改循环，就制造了一个维护问题。',
          sections: [
            {
              title: '调度模式',
              body: '一个普通的 Record<string, handler> 将工具名映射到函数。循环读取 HANDLERS[block.name] 并调用找到的函数。添加新工具意味着在映射中添加一条记录——其他什么都不变。',
            },
            {
              code: {
                lang: 'typescript',
                snippet: `const HANDLERS: Record<string, (input: unknown) => Promise<string>> = {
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
            command: 'tsx apps/agent/ch1-core/1.2-tools.ts',
            prompts: [
              '读取 package.json 并总结依赖项',
              '创建一个包含 clamp() 函数的 utils.ts 文件',
              '编辑 hello.ts，添加一个 farewell() 函数',
              '列出最近一次 git 提交中修改的所有文件',
            ],
          },
        },
      },
      {
        slug: 'lesson-03',
        index: 3,
        chapter: '1.3',
        chapterIndex: 1,
        difficulty: 'beginner',
        duration: '25 min',
        en: {
          title: 'Steering',
          subtitle: 'Send new instructions while the agent is running',
          keyInsight: 'Input is queued while tools run, then injected before the next LLM call',
          description: 'A non-blocking stdin queue collects your input while the agent is busy with tools. The queued messages are injected before the next LLM call.',
          problem: 'Once the agent starts a task, the event loop is occupied waiting on tool calls. If you type something, it won\'t be seen until the current round finishes — which could be minutes into a long task. You need a way to send new instructions without interrupting the running tool.',
          sections: [
            {
              title: 'How the steering queue works',
              list: [
                'createSteeringQueue() opens a readline interface that runs alongside the agent.',
                'Every line you type goes into a queue: string[].',
                'Before each LLM call, drain() extracts the queue and injects the messages into the conversation.',
              ],
            },
            {
              code: {
                lang: 'typescript',
                snippet: `// Inner loop: continues while tools are running OR pending steering messages exist
while (hasToolCalls || pending.length > 0) {
  for (const msg of pending) messages.push(msg)  // inject steering
  pending = []
  const response = await client.messages.create(...)
  // ... execute tools, then:
  pending = steering.drain()  // collect anything typed during tool execution
}`,
              },
            },
            {
              callout: {
                type: 'tip',
                text: 'Steering does not interrupt a running tool. The message is injected before the next LLM call. The agent picks it up when it checks in after the current tool finishes.',
              },
            },
          ],
          whatChanged: {
            from: '1.2 Tools',
            rows: [
              { component: 'Input', before: 'single prompt at start', after: 'readline queue accepts input any time' },
              { component: 'Loop structure', before: 'single while loop', after: 'outer + inner loop with drain()' },
              { component: 'Agent control', before: 'none after launch', after: 'steer mid-task via stdin' },
            ],
          },
          tryIt: {
            command: 'tsx apps/agent/ch1-core/1.3-steering.ts',
            prompts: [
              'List all files in this directory recursively',
              '(While it runs, type): actually, only show TypeScript files',
              'Write a summary report of the project structure',
              '(While it runs, type): keep it under 10 lines',
            ],
          },
        },
        zh: {
          title: '运行时引导',
          subtitle: '在 Agent 执行途中发送新指令',
          keyInsight: '工具运行期间输入被排队，在下次 LLM 调用前注入',
          description: '一个非阻塞的 stdin 队列在 Agent 忙于工具时收集输入，并在下一次 LLM 调用前将消息注入对话。',
          problem: '一旦 Agent 开始任务，事件循环就忙于等待工具调用。如果你输入了什么，要等当前这轮结束后才能被看到——这可能是一个长任务的几分钟之后。你需要一种不中断运行中工具的方式来发送新指令。',
          sections: [
            {
              title: '引导队列的工作方式',
              list: [
                'createSteeringQueue() 打开一个与 Agent 并行运行的 readline 接口。',
                '你输入的每一行都进入 queue: string[]。',
                '在每次 LLM 调用前，drain() 提取队列并将消息注入对话。',
              ],
            },
            {
              code: {
                lang: 'typescript',
                snippet: `// 内层循环：工具运行期间 OR 有待注入的引导消息时继续
while (hasToolCalls || pending.length > 0) {
  for (const msg of pending) messages.push(msg)  // 注入引导消息
  pending = []
  const response = await client.messages.create(...)
  // ... 执行工具，然后：
  pending = steering.drain()  // 收集工具执行期间输入的内容
}`,
              },
            },
            {
              callout: {
                type: 'tip',
                text: '引导不会中断正在运行的工具。消息在下一次 LLM 调用前注入。Agent 在当前工具完成后检入时会读取到它。',
              },
            },
          ],
          whatChanged: {
            from: '1.2 工具系统',
            rows: [
              { component: '输入方式', before: '启动时单次提示', after: 'readline 队列随时接收输入' },
              { component: '循环结构', before: '单层 while 循环', after: '外层 + 内层循环，含 drain()' },
              { component: 'Agent 控制', before: '启动后无法干预', after: '通过 stdin 随时引导' },
            ],
          },
          tryIt: {
            command: 'tsx apps/agent/ch1-core/1.3-steering.ts',
            prompts: [
              '递归列出这个目录下的所有文件',
              '（运行中输入）：只显示 TypeScript 文件',
              '写一份项目结构的摘要报告',
              '（运行中输入）：控制在 10 行以内',
            ],
          },
        },
      },
      {
        slug: 'lesson-04',
        index: 4,
        chapter: '1.4',
        chapterIndex: 1,
        difficulty: 'beginner',
        duration: '20 min',
        en: {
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
            command: 'tsx apps/agent/ch1-core/1.4-followup.ts',
            prompts: [
              'Create a simple calculator in calc.ts',
              '(Follow-up): add a square root function to it',
              '(Follow-up): write tests for all the functions',
              '(Follow-up): what functions does the file now have?',
            ],
          },
        },
        zh: {
          title: '追加任务',
          subtitle: '完成后继续追加',
          keyInsight: '所有轮次共享一个 messages 数组——Agent 记得所有之前的轮次',
          description: '外层循环让你在 Agent 回复后继续追加任务。所有轮次共享同一消息历史，Agent 不会忘记之前的内容。',
          problem: '内层循环退出、Agent 回复后，程序结束，所有上下文消失。如果你想追问或分配相关任务，就不得不重新开始——而 Agent 对刚才发生的事毫无记忆。',
          sections: [
            {
              title: '外层循环',
              body: '在 1.3 中，内层循环退出后程序结束。在 1.4 中，Agent 回复后我们询问"追加？"，如果用户回应就重新启动。整个对话——每次工具调用、每个结果——都跨轮次保留在 messages 数组中。',
            },
            {
              code: {
                lang: 'typescript',
                snippet: `while (true) {          // 外层循环：每轮对话一次迭代
  // ... 内层循环（引导 + 工具）...
  // 打印最终回复
  const followUps = await promptFollowUp()  // 询问用户
  if (!followUps.length) break              // 'q' 或空回车 → 退出
  for (const msg of followUps) messages.push(msg)  // 注入并重启
}`,
              },
            },
            {
              title: '关键点',
              list: [
                '追加消息添加到同一个 messages 数组——Agent 能看到完整历史。',
                '输入 q 或直接按回车退出外层循环。',
                '1.3 中的引导队列在内层循环中仍然有效。',
              ],
            },
            {
              callout: {
                type: 'info',
                text: '这与聊天应用使用的模式相同。每次"发送"是一次外层循环迭代。完整的历史记录让模型感觉像是记得你。',
              },
            },
          ],
          whatChanged: {
            from: '1.3 运行时引导',
            rows: [
              { component: '会话长度', before: '单次任务，回复后退出', after: '通过 promptFollowUp() 多轮对话' },
              { component: '记忆', before: '各次运行之间无记忆', after: '所有轮次共享完整 messages[]' },
              { component: '退出', before: '完成后自动退出', after: '用户输入 q 或空回车' },
            ],
          },
          tryIt: {
            command: 'tsx apps/agent/ch1-core/1.4-followup.ts',
            prompts: [
              '在 calc.ts 中创建一个简单的计算器',
              '（追加）：给它添加一个平方根函数',
              '（追加）：为所有函数编写测试',
              '（追加）：这个文件现在有哪些函数？',
            ],
          },
        },
      },
    ],
  },
  {
    id: 'chapter-2',
    number: 2,
    en: {
      title: 'Orchestration',
      subtitle: 'Managing complex multi-step work',
      description:
        'Learn four patterns for keeping an agent on track: a self-updating todo list, sub-agent delegation, on-demand skill loading, and persistent file-based tasks.',
    },
    zh: {
      title: '编排',
      subtitle: '管理复杂的多步骤工作',
      description:
        '学习让 Agent 保持正轨的四种模式：自我更新的任务清单、子 Agent 委托、按需加载技能、以及持久化的文件任务系统。',
    },
    lessons: [
      {
        slug: 'lesson-05',
        index: 5,
        chapter: '2.1',
        chapterIndex: 2,
        difficulty: 'intermediate',
        duration: '25 min',
        en: {
          title: 'ToDo System',
          subtitle: 'Give the agent a checklist',
          keyInsight: 'An agent without a visible plan drifts — list the steps first, then execute',
          description: 'A todo tool lets the agent track its own plan as a structured list. A Drift Guard injects a reminder if the agent stops updating its todos.',
          problem: 'On a 10-step task, the agent completes steps 1–3 then starts improvising because the plan faded from context. Tool results fill the window; the system prompt fades into the background. Without a persistent, visible plan, long tasks derail.',
          sections: [
            {
              title: 'How the todo tool works',
              list: [
                'The agent calls todo with its full item list — the list is replaced entirely each call.',
                'Only one item can be in_progress at a time, preventing the agent from claiming multiple tasks.',
                'Format: { id, text, status: "pending" | "in_progress" | "completed" }.',
              ],
            },
            {
              title: 'Drift Guard',
              code: {
                lang: 'typescript',
                snippet: `staleTurns = usedAgenda ? 0 : staleTurns + 1
if (staleTurns >= 3) {
  results.unshift({ type: 'tool_result', tool_use_id: 'drift-guard',
    content: '<reminder>Update your todos.</reminder>' })
  staleTurns = 0
}`,
              },
            },
            {
              callout: {
                type: 'tip',
                text: 'The system prompt says "Use the todo tool at the start of every task." This is deliberate: telling the agent when to use a tool is as important as providing the tool.',
              },
            },
          ],
          whatChanged: {
            from: '1.2 Tools',
            rows: [
              { component: 'Tools', before: '4', after: '5 (+todo)' },
              { component: 'Planning', before: 'none', after: 'TodoManager with statuses' },
              { component: 'Drift Guard', before: 'none', after: '<reminder> after 3 idle rounds' },
              { component: 'Loop', before: 'simple dispatch', after: '+staleTurns counter' },
            ],
          },
          tryIt: {
            command: 'tsx apps/agent/ch2-orchestration/2.1-todo.ts',
            prompts: [
              'Refactor hello.ts: add type hints, JSDoc, and a main guard',
              'Create a TypeScript package with index.ts, utils.ts, and tests/',
              'Review all TypeScript files and fix any lint issues',
            ],
          },
        },
        zh: {
          title: '任务清单系统',
          subtitle: '给 Agent 一张可更新的清单',
          keyInsight: '没有可见计划的 Agent 会跑偏——先列步骤，再执行',
          description: 'todo 工具让 Agent 用结构化列表跟踪自己的计划。如果 Agent 连续三轮不更新清单，Drift Guard 会自动注入提醒。',
          problem: '在一个 10 步的任务中，Agent 完成步骤 1-3 后开始即兴发挥，因为计划已经从上下文中消退。工具结果填满了窗口，系统提示淡出背景。没有持久、可见的计划，长任务就会偏轨。',
          sections: [
            {
              title: 'todo 工具的工作方式',
              list: [
                'Agent 用完整的条目列表调用 todo——每次调用完全替换列表。',
                '同一时间只能有一个条目处于 in_progress 状态，防止 Agent 同时认领多个任务。',
                '格式：{ id, text, status: "pending" | "in_progress" | "completed" }。',
              ],
            },
            {
              title: 'Drift Guard（漂移守卫）',
              code: {
                lang: 'typescript',
                snippet: `staleTurns = usedAgenda ? 0 : staleTurns + 1
if (staleTurns >= 3) {
  results.unshift({ type: 'tool_result', tool_use_id: 'drift-guard',
    content: '<reminder>Update your todos.</reminder>' })
  staleTurns = 0
}`,
              },
            },
            {
              callout: {
                type: 'tip',
                text: '系统提示说"在每次任务开始时使用 todo 工具"。这是刻意为之的：告诉 Agent 何时使用工具，和提供工具本身同样重要。',
              },
            },
          ],
          whatChanged: {
            from: '1.2 工具系统',
            rows: [
              { component: '工具数量', before: '4', after: '5 (+todo)' },
              { component: '计划管理', before: '无', after: 'TodoManager，含状态字段' },
              { component: 'Drift Guard', before: '无', after: '3 轮空闲后注入 <reminder>' },
              { component: '循环', before: '简单调度', after: '+staleTurns 计数器' },
            ],
          },
          tryIt: {
            command: 'tsx apps/agent/ch2-orchestration/2.1-todo.ts',
            prompts: [
              '重构 hello.ts：添加类型注解、JSDoc 和 main 守卫',
              '创建一个包含 index.ts、utils.ts 和 tests/ 的 TypeScript 包',
              '检查所有 TypeScript 文件并修复 lint 问题',
            ],
          },
        },
      },
      {
        slug: 'lesson-06',
        index: 6,
        chapter: '2.2',
        chapterIndex: 2,
        difficulty: 'intermediate',
        duration: '30 min',
        en: {
          title: 'Sub-Agent Delegation',
          subtitle: 'Spawn a fresh agent for focused sub-tasks',
          keyInsight: 'Sub-agents use independent messages[], keeping the parent context clean',
          description: 'The parent agent gets a task tool that launches a child agent with its own empty context. Only the child\'s final text summary returns to the parent.',
          problem: 'A long multi-part task fills the context window fast. Once the window fills, the agent starts dropping earlier context — it forgets what it already did. You need a way to offload deep, focused work without polluting the parent\'s conversation history.',
          sections: [
            {
              title: 'What the child has and doesn\'t have',
              list: [
                'Has: full access to the same filesystem.',
                'Does NOT have: the parent\'s conversation history.',
                'Does NOT have: the task tool (prevents recursive spawning).',
                'Returns: only a final text summary — the child\'s full context is discarded.',
              ],
            },
            {
              code: {
                lang: 'typescript',
                snippet: `async function spawnSubAgent(prompt: string): Promise<string> {
  const subMessages = [{ role: 'user', content: prompt }]
  // runs its own agent loop with BASE_TOOLS (no task tool)
  // returns last text block from subMessages
}`,
              },
            },
            {
              callout: {
                type: 'warning',
                text: 'The child can write files that the parent then reads. This is how they share detailed information beyond the summary: write a result file in the sub-task, read it in the parent.',
              },
            },
          ],
          whatChanged: {
            from: '2.1 ToDo',
            rows: [
              { component: 'Tools', before: '5', after: '6 (+task)' },
              { component: 'Context scope', before: 'single shared context', after: 'parent + isolated child contexts' },
              { component: 'Result handoff', before: 'direct', after: 'text summary only' },
            ],
          },
          tryIt: {
            command: 'tsx apps/agent/ch2-orchestration/2.2-subagent.ts',
            prompts: [
              'Build a login module with tests — delegate the test writing to a sub-agent',
              'Research the codebase structure and write a summary to summary.md',
              'Create two separate modules, each built by a different sub-agent',
            ],
          },
        },
        zh: {
          title: '子 Agent 委托',
          subtitle: '为专项任务启动全新的子 Agent',
          keyInsight: '子 Agent 使用独立的 messages[]，保持父 Agent 上下文清洁',
          description: '父 Agent 获得一个 task 工具，可以启动拥有空白上下文的子 Agent。只有子 Agent 的最终文字摘要会返回给父 Agent。',
          problem: '长而多部分的任务会快速填满上下文窗口。一旦窗口填满，Agent 开始丢弃早期上下文——它忘记了自己已经做过什么。你需要一种不污染父 Agent 对话历史的深度工作卸载方式。',
          sections: [
            {
              title: '子 Agent 有什么、没有什么',
              list: [
                '有：对同一文件系统的完整访问权限。',
                '没有：父 Agent 的对话历史。',
                '没有：task 工具（防止递归启动）。',
                '返回：只有最终的文字摘要——子 Agent 的完整上下文被丢弃。',
              ],
            },
            {
              code: {
                lang: 'typescript',
                snippet: `async function spawnSubAgent(prompt: string): Promise<string> {
  const subMessages = [{ role: 'user', content: prompt }]
  // 用 BASE_TOOLS（无 task 工具）运行自己的 Agent 循环
  // 返回 subMessages 中最后的文本块
}`,
              },
            },
            {
              callout: {
                type: 'warning',
                text: '子 Agent 可以写文件，父 Agent 之后读取它。这是它们在摘要之外共享详细信息的方式：在子任务中写结果文件，在父 Agent 中读取它。',
              },
            },
          ],
          whatChanged: {
            from: '2.1 任务清单',
            rows: [
              { component: '工具数量', before: '5', after: '6 (+task)' },
              { component: '上下文范围', before: '单一共享上下文', after: '父 + 隔离的子上下文' },
              { component: '结果传递', before: '直接', after: '仅文字摘要' },
            ],
          },
          tryIt: {
            command: 'tsx apps/agent/ch2-orchestration/2.2-subagent.ts',
            prompts: [
              '构建一个带测试的登录模块——将测试编写委托给子 Agent',
              '研究代码库结构并将摘要写入 summary.md',
              '创建两个独立模块，各由不同的子 Agent 构建',
            ],
          },
        },
      },
      {
        slug: 'lesson-07',
        index: 7,
        chapter: '2.3',
        chapterIndex: 2,
        difficulty: 'intermediate',
        duration: '25 min',
        en: {
          title: 'Skills System',
          subtitle: 'Load expert knowledge on demand',
          keyInsight: 'Inject knowledge as tool_result when needed, not upfront in the system prompt',
          description: 'Skills are Markdown files in a skills/ directory. The system prompt lists their names; the full content is injected only when the agent explicitly loads a skill.',
          problem: 'You can\'t put all expert instructions in the system prompt — it costs tokens on every call, even when unused. But without the instructions, the agent performs poorly on specialized tasks. You need a way to make knowledge available without always paying for it.',
          sections: [
            {
              title: 'Two layers',
              list: [
                'Layer 1 (always on): registry.describe() adds one line per skill to the system prompt, roughly 100 tokens total.',
                'Layer 2 (on demand): load_skill injects the full SKILL.md body as a tool result when the agent needs it.',
              ],
            },
            {
              title: 'Skill file format',
              code: {
                lang: 'markdown',
                snippet: `---
name: pdf
description: Process PDF files using pdfminer
---
Steps:
1. Install pdfminer.six if not present
2. Extract text with: python3 -c "..."
...`,
              },
            },
            {
              callout: {
                type: 'tip',
                text: 'Write skills as numbered steps. The agent will follow them like a checklist. Place them at skills/<name>/SKILL.md.',
              },
            },
          ],
          whatChanged: {
            from: '2.2 Sub-Agent',
            rows: [
              { component: 'Tools', before: '6', after: '7 (+load_skill)' },
              { component: 'Knowledge delivery', before: 'all in system prompt', after: 'two-layer: summary + on-demand full content' },
              { component: 'Token cost', before: 'fixed (all instructions always)', after: 'variable (load only what\'s needed)' },
            ],
          },
          tryIt: {
            command: 'tsx apps/agent/ch2-orchestration/2.3-skills.ts',
            prompts: [
              'Process the README.md and create a one-page summary',
              'Help me commit the current changes following our git workflow',
              'Run the tests and analyze any failures',
            ],
          },
        },
        zh: {
          title: '技能系统',
          subtitle: '按需加载专业知识',
          keyInsight: '按需将知识作为 tool_result 注入，而非预先写入系统提示',
          description: '技能是存放在 skills/ 目录下的 Markdown 文件。系统提示只列出技能名称，仅当 Agent 调用 load_skill 时才注入完整内容。',
          problem: '你不能把所有专家指令都放在系统提示中——即使用不到，每次调用都要消耗 Token。但没有这些指令，Agent 在专项任务上表现糟糕。你需要一种随用随取、不用不付费的知识提供方式。',
          sections: [
            {
              title: '两层结构',
              list: [
                '第一层（始终开启）：registry.describe() 在系统提示中每个技能添加一行，总计约 100 个 Token。',
                '第二层（按需加载）：load_skill 在 Agent 需要时将完整的 SKILL.md 内容作为工具结果注入。',
              ],
            },
            {
              title: '技能文件格式',
              code: {
                lang: 'markdown',
                snippet: `---
name: pdf
description: 使用 pdfminer 处理 PDF 文件
---
步骤：
1. 如果尚未安装，安装 pdfminer.six
2. 用以下命令提取文本：python3 -c "..."
...`,
              },
            },
            {
              callout: {
                type: 'tip',
                text: '将技能写成编号步骤。Agent 会像清单一样遵循它们。将技能文件放在 skills/<name>/SKILL.md。',
              },
            },
          ],
          whatChanged: {
            from: '2.2 子 Agent 委托',
            rows: [
              { component: '工具数量', before: '6', after: '7 (+load_skill)' },
              { component: '知识传递', before: '全部写入系统提示', after: '两层：摘要 + 按需完整内容' },
              { component: 'Token 成本', before: '固定（始终包含所有指令）', after: '可变（只加载需要的内容）' },
            ],
          },
          tryIt: {
            command: 'tsx apps/agent/ch2-orchestration/2.3-skills.ts',
            prompts: [
              '处理 README.md 并创建一页摘要',
              '按照我们的 git 工作流提交当前更改',
              '运行测试并分析任何失败情况',
            ],
          },
        },
      },
      {
        slug: 'lesson-08',
        index: 8,
        chapter: '2.4',
        chapterIndex: 2,
        difficulty: 'intermediate',
        duration: '30 min',
        en: {
          title: 'JSON File-based Task System',
          subtitle: 'Tasks that survive restarts and track dependencies',
          keyInsight: 'A file-based task graph with ordering and dependencies — the coordination backbone for multi-agent work',
          description: 'Each task is a JSON file in .tasks/. Tasks persist across restarts and can block each other — completing a task automatically unblocks its dependents.',
          problem: 'The todo tool in 2.1 lives in RAM — restart the agent and the plan is gone. For long-running work or multiple agents collaborating, you need tasks that persist to disk, can be handed off, and track which tasks depend on which.',
          sections: [
            {
              title: 'Dependency fields',
              list: [
                'blockedBy: this task cannot start until all listed task IDs are completed.',
                'blocks: these task IDs depend on this task.',
                'When a task is marked completed, it removes itself from every dependent\'s blockedBy list automatically.',
              ],
            },
            {
              title: 'Auto-unblock on completion',
              code: {
                lang: 'typescript',
                snippet: `async update(id: string, status: string) {
  if (status === 'completed') await this.unblock(id)
  // unblock: walks all task files, removes id from their blockedBy arrays
}`,
              },
            },
            {
              callout: {
                type: 'info',
                text: 'This task system is the shared state that autonomous agents in 5.3 will use to self-assign work. A task file with owner: "" and empty blockedBy means "available for any agent to claim."',
              },
            },
          ],
          whatChanged: {
            from: '2.1 ToDo',
            rows: [
              { component: 'Persistence', before: 'in-memory only', after: 'JSON files in .tasks/' },
              { component: 'Dependencies', before: 'none', after: 'blockedBy / blocks fields' },
              { component: 'Auto-unblock', before: 'none', after: 'completing a task unblocks dependents' },
              { component: 'Multi-agent', before: 'single agent only', after: 'tasks can be shared between agents' },
            ],
          },
          tryIt: {
            command: 'tsx apps/agent/ch2-orchestration/2.4-tasks.ts',
            prompts: [
              'Create a 4-task pipeline: setup DB, create API, write tests, deploy',
              'Mark the setup task as complete and see which tasks unblock',
              'List all pending tasks and their dependencies',
            ],
          },
        },
        zh: {
          title: '基于 JSON 文件的任务系统',
          subtitle: '持久化任务，支持依赖关系',
          keyInsight: '带顺序和依赖的文件任务图——多 Agent 协作的协调骨干',
          description: '每个任务存为 .tasks/ 下的 JSON 文件，跨重启持久化，支持依赖阻塞——完成一个任务会自动解除下游任务的阻塞状态。',
          problem: '2.1 中的 todo 工具存在于 RAM 中——重启 Agent 计划就消失了。对于长时间运行的工作或多个 Agent 协作，你需要能持久化到磁盘、可以交接、并且能跟踪任务依赖关系的任务系统。',
          sections: [
            {
              title: '依赖字段',
              list: [
                'blockedBy：在所有列出的任务 ID 完成之前，此任务不能开始。',
                'blocks：这些任务 ID 依赖于此任务。',
                '当任务被标记为 completed 时，它会自动从每个依赖任务的 blockedBy 列表中删除自己。',
              ],
            },
            {
              title: '完成时自动解锁',
              code: {
                lang: 'typescript',
                snippet: `async update(id: string, status: string) {
  if (status === 'completed') await this.unblock(id)
  // unblock：遍历所有任务文件，从它们的 blockedBy 数组中删除 id
}`,
              },
            },
            {
              callout: {
                type: 'info',
                text: '这个任务系统是 5.3 中自主 Agent 用于自我分配工作的共享状态。owner: "" 且 blockedBy 为空的任务文件意味着"任何 Agent 都可以认领"。',
              },
            },
          ],
          whatChanged: {
            from: '2.1 任务清单',
            rows: [
              { component: '持久化', before: '仅内存', after: '.tasks/ 下的 JSON 文件' },
              { component: '依赖关系', before: '无', after: 'blockedBy / blocks 字段' },
              { component: '自动解锁', before: '无', after: '完成任务自动解除下游阻塞' },
              { component: '多 Agent', before: '仅单个 Agent', after: '任务可在 Agent 间共享' },
            ],
          },
          tryIt: {
            command: 'tsx apps/agent/ch2-orchestration/2.4-tasks.ts',
            prompts: [
              '创建一个 4 步流水线：初始化数据库、创建 API、编写测试、部署',
              '将初始化任务标记为完成，观察哪些任务被解锁',
              '列出所有待处理任务及其依赖关系',
            ],
          },
        },
      },
    ],
  },
  {
    id: 'chapter-3',
    number: 3,
    en: {
      title: 'Context',
      subtitle: 'Managing what the agent sees',
      description:
        'Learn how to keep agents running indefinitely with context compaction, and how to engineer context intentionally for better results.',
    },
    zh: {
      title: '上下文',
      subtitle: '管理 Agent 所看到的内容',
      description:
        '学习如何通过上下文压缩让 Agent 无限期运行，以及如何有意识地工程化上下文以获得更好的结果。',
    },
    lessons: [
      {
        slug: 'lesson-09',
        index: 9,
        chapter: '3.1',
        chapterIndex: 3,
        difficulty: 'intermediate',
        duration: '30 min',
        en: {
          title: 'Compaction',
          subtitle: 'Run long tasks without hitting context limits',
          keyInsight: 'Context will fill up — three-layer compression enables indefinite sessions',
          description: 'A three-layer pipeline silently trims old output, summarizes when context grows too large, and gives the agent a tool to compact on its own terms.',
          problem: 'Every tool call adds messages to the history. After hundreds of calls, the context window fills and the model either errors or starts ignoring early context. A single read_file on a 1000-line file costs ~4000 tokens. You cannot run long tasks without a compression strategy.',
          sections: [
            {
              title: 'Three layers',
              list: [
                'Layer 1 — microCompact: silently replaces old tool results with [compacted: ...] placeholders every turn. Never removes messages, never calls the LLM.',
                'Layer 2 — autoCompact: when estimated token count crosses a threshold, asks the LLM for a summary, replaces the whole history with two messages (summary + ack). Saves the full transcript to .transcripts/ first.',
                'Layer 3 — compact tool: the agent itself can trigger compaction when it senses the context is getting large.',
              ],
            },
            {
              title: 'Safe sequence for autoCompact',
              code: {
                lang: 'typescript',
                snippet: `// 1. Save full transcript to disk
await writeFile(join(transcriptsDir, \`transcript_\${ts}.jsonl\`), ...)
// 2. Ask LLM to summarize
const summary = await client.messages.create({ messages: [summarizePrompt] })
// 3. Replace history with two messages
messages.splice(0, messages.length,
  { role: 'user',      content: \`<context-summary>\${summary}</context-summary>\` },
  { role: 'assistant', content: 'Understood. Continuing from summary.' },
)`,
              },
            },
            {
              callout: {
                type: 'warning',
                text: 'Compaction trades detail for length. The summary captures what happened, but not every raw tool output. The full transcript is in .transcripts/ if you need it.',
              },
            },
          ],
          whatChanged: {
            from: '1.2 Tools (baseline)',
            rows: [
              { component: 'Tools', before: '4', after: '5 (+compact)' },
              { component: 'Context mgmt', before: 'none', after: 'three-layer compression' },
              { component: 'microCompact', before: 'none', after: 'old results → placeholders' },
              { component: 'autoCompact', before: 'none', after: 'token threshold trigger + transcript save' },
            ],
          },
          tryIt: {
            command: 'tsx apps/agent/ch3-context/3.1-compaction.ts',
            prompts: [
              'Read every TypeScript file in the src/ directory one by one',
              'Keep reading files until compression triggers automatically',
              'Use the compact tool to manually compress the conversation',
            ],
          },
        },
        zh: {
          title: '上下文压缩',
          subtitle: '执行长任务而不触及上下文上限',
          keyInsight: '上下文必然会填满——三层压缩使无限期会话成为可能',
          description: '三层管道：静默截断旧输出、超限时 LLM 摘要压缩、以及给 Agent 的手动触发工具。',
          problem: '每次工具调用都向历史记录添加消息。经过数百次调用后，上下文窗口填满，模型要么报错，要么开始忽略早期上下文。仅仅读取一个 1000 行的文件就会消耗约 4000 个 Token。没有压缩策略就无法运行长任务。',
          sections: [
            {
              title: '三层结构',
              list: [
                '第一层 — microCompact：每轮静默地将旧工具结果替换为 [compacted: ...] 占位符。从不删除消息，从不调用 LLM。',
                '第二层 — autoCompact：当估计的 Token 数超过阈值时，请求 LLM 进行摘要，用两条消息（摘要 + 确认）替换整个历史。事先将完整转录保存到 .transcripts/。',
                '第三层 — compact 工具：当 Agent 感觉上下文变大时，可以自己触发压缩。',
              ],
            },
            {
              title: 'autoCompact 的安全流程',
              code: {
                lang: 'typescript',
                snippet: `// 1. 将完整转录保存到磁盘
await writeFile(join(transcriptsDir, \`transcript_\${ts}.jsonl\`), ...)
// 2. 请求 LLM 进行摘要
const summary = await client.messages.create({ messages: [摘要提示] })
// 3. 用两条消息替换历史记录
messages.splice(0, messages.length,
  { role: 'user',      content: \`<context-summary>\${summary}</context-summary>\` },
  { role: 'assistant', content: 'Understood. Continuing from summary.' },
)`,
              },
            },
            {
              callout: {
                type: 'warning',
                text: '压缩以细节换取长度。摘要记录了发生了什么，但不包含每个原始工具输出。如果需要完整记录，它在 .transcripts/ 中。',
              },
            },
          ],
          whatChanged: {
            from: '1.2 工具系统（基准）',
            rows: [
              { component: '工具数量', before: '4', after: '5 (+compact)' },
              { component: '上下文管理', before: '无', after: '三层压缩' },
              { component: 'microCompact', before: '无', after: '旧结果 → 占位符' },
              { component: 'autoCompact', before: '无', after: 'Token 阈值触发 + 转录保存' },
            ],
          },
          tryIt: {
            command: 'tsx apps/agent/ch3-context/3.1-compaction.ts',
            prompts: [
              '逐个读取 src/ 目录下的每个 TypeScript 文件',
              '持续读取文件直到自动压缩触发',
              '使用 compact 工具手动压缩对话',
            ],
          },
        },
      },
      {
        slug: 'lesson-10',
        index: 10,
        chapter: '3.2',
        chapterIndex: 3,
        difficulty: 'intermediate',
        duration: '30 min',
        en: {
          title: 'Context Engineering',
          subtitle: 'What goes into the context window, and why it matters',
          keyInsight: 'The same LLM produces dramatically different results depending on what it sees',
          description: 'Coming soon — materials for this lesson are being prepared.',
          problem: 'Two agents with identical code and goals produce different results. The difference isn\'t the model — it\'s what each model sees. Context engineering is the practice of deliberately designing the information, order, and format of what appears in the context window.',
          sections: [
            {
              callout: {
                type: 'info',
                text: 'This lesson is coming soon. Content will cover recency bias, format selection, noise reduction, and dynamic injection — how to intentionally design what appears in the agent\'s context window.',
              },
            },
          ],
        },
        zh: {
          title: '上下文工程',
          subtitle: '什么进入上下文窗口，以及为什么重要',
          keyInsight: '同一个 LLM 根据它所看到的内容会产生截然不同的结果',
          description: '即将推出——本课的内容正在准备中。',
          problem: '两个代码和目标完全相同的 Agent 产出不同的结果。差异不在模型——在于每个模型所看到的内容。上下文工程是刻意设计出现在上下文窗口中的信息、顺序和格式的实践。',
          sections: [
            {
              callout: {
                type: 'info',
                text: '本课即将推出。内容将涵盖近期偏置、格式选择、噪音消除和动态注入——如何有意设计出现在 Agent 上下文窗口中的内容。',
              },
            },
          ],
        },
      },
    ],
  },
  {
    id: 'chapter-4',
    number: 4,
    en: {
      title: 'Concurrency',
      subtitle: 'Doing more than one thing at a time',
      description:
        'Run slow commands in the background so the agent can keep working. Completed results are automatically injected into the next LLM call.',
    },
    zh: {
      title: '并发',
      subtitle: '同时处理多件事情',
      description:
        '在后台运行慢命令，让 Agent 可以继续工作。已完成的结果会在下次 LLM 调用前自动注入。',
    },
    lessons: [
      {
        slug: 'lesson-11',
        index: 11,
        chapter: '4.1',
        chapterIndex: 4,
        difficulty: 'intermediate',
        duration: '30 min',
        en: {
          title: 'Background Task Execution',
          subtitle: 'Start a slow command and keep working',
          keyInsight: 'Run slow operations in the background — the agent keeps thinking ahead',
          description: 'background_run returns a job ID immediately. The command runs in a Worker thread. Completed results are injected into the conversation before the next LLM call.',
          problem: 'bash waits for a command to finish before the loop continues. A build or test run can take several minutes. During that time the agent is blocked, doing nothing. You need a way to fire a slow command and continue other work while it runs.',
          sections: [
            {
              title: 'How results come back',
              list: [
                'The Worker thread posts a message to the main thread when the command finishes.',
                'JobQueue stores the result in a pending array.',
                'flush() is called before each LLM invocation: completed jobs are injected as context.',
              ],
            },
            {
              title: 'Flush before LLM call',
              code: {
                lang: 'typescript',
                snippet: `const ready = jobs.flush()
if (ready.length) {
  const summary = ready.map(r => \`[job:\${r.jobId}] \${r.status}: \${r.result}\`).join('\\n')
  messages.push({ role: 'user',      content: \`<background-results>\\n\${summary}\\n</background-results>\` })
  messages.push({ role: 'assistant', content: 'Noted background results.' })
}`,
              },
            },
            {
              callout: {
                type: 'tip',
                text: 'The agent can start several background jobs in one turn, then work on other things. Results will appear as context whenever the jobs finish.',
              },
            },
          ],
          whatChanged: {
            from: '1.2 Tools (baseline)',
            rows: [
              { component: 'Tools', before: '4', after: '5 (+background_run)' },
              { component: 'Execution model', before: 'blocking (bash waits)', after: 'non-blocking Worker threads' },
              { component: 'Result delivery', before: 'immediate in-loop', after: 'flush() before next LLM call' },
            ],
          },
          tryIt: {
            command: 'tsx apps/agent/ch4-concurrency/4.1-background.ts',
            prompts: [
              'Run the test suite in the background while you analyze the source code',
              'Start a build and document the codebase while it compiles',
              'Launch three background jobs and report when all complete',
            ],
          },
        },
        zh: {
          title: '后台任务执行',
          subtitle: '启动慢命令，继续干别的',
          keyInsight: '在后台运行慢操作——Agent 继续向前思考',
          description: 'background_run 立即返回任务 ID，命令在 Worker 线程中执行。结果在下次 LLM 调用前自动注入对话。',
          problem: 'bash 在继续循环之前等待命令完成。一次构建或测试可能需要几分钟。在那段时间里 Agent 被阻塞，什么都做不了。你需要一种能触发慢命令并在它运行时继续其他工作的方式。',
          sections: [
            {
              title: '结果如何返回',
              list: [
                'Worker 线程在命令完成时向主线程发送消息。',
                'JobQueue 将结果存储在 pending 数组中。',
                'flush() 在每次 LLM 调用前被调用：已完成的任务作为上下文注入。',
              ],
            },
            {
              title: 'LLM 调用前 flush',
              code: {
                lang: 'typescript',
                snippet: `const ready = jobs.flush()
if (ready.length) {
  const summary = ready.map(r => \`[job:\${r.jobId}] \${r.status}: \${r.result}\`).join('\\n')
  messages.push({ role: 'user',      content: \`<background-results>\\n\${summary}\\n</background-results>\` })
  messages.push({ role: 'assistant', content: 'Noted background results.' })
}`,
              },
            },
            {
              callout: {
                type: 'tip',
                text: 'Agent 可以在一轮中启动多个后台任务，然后继续处理其他事情。结果会在任务完成时作为上下文出现。',
              },
            },
          ],
          whatChanged: {
            from: '1.2 工具系统（基准）',
            rows: [
              { component: '工具数量', before: '4', after: '5 (+background_run)' },
              { component: '执行模型', before: '阻塞（bash 等待）', after: '非阻塞 Worker 线程' },
              { component: '结果传递', before: '循环内即时', after: 'flush() 在下次 LLM 调用前' },
            ],
          },
          tryIt: {
            command: 'tsx apps/agent/ch4-concurrency/4.1-background.ts',
            prompts: [
              '在后台运行测试套件，同时分析源代码',
              '启动构建，在编译时为代码库编写文档',
              '启动三个后台任务并在全部完成时汇报',
            ],
          },
        },
      },
    ],
  },
  {
    id: 'chapter-5',
    number: 5,
    en: {
      title: 'Collaboration',
      subtitle: 'Agents working together',
      description:
        'Build multi-agent systems step by step: a file-based team, typed message protocols, self-directed task claiming, and isolated git worktrees per task.',
    },
    zh: {
      title: '协作',
      subtitle: 'Agent 协同工作',
      description:
        '逐步构建多 Agent 系统：基于文件的团队、类型化消息协议、自主任务认领，以及每个任务独立的 git 工作树。',
    },
    lessons: [
      {
        slug: 'lesson-12',
        index: 12,
        chapter: '5.1',
        chapterIndex: 5,
        difficulty: 'advanced',
        duration: '30 min',
        en: {
          title: 'Agent Team System',
          subtitle: 'Multiple agents, one shared filesystem',
          keyInsight: 'When one agent can\'t finish, delegate to persistent teammates via async mailboxes',
          description: 'Named agents run in Worker threads and communicate through JSONL inbox files. Each agent has its own conversation history; only the filesystem is shared.',
          problem: 'One agent can only do one thing at a time. For large projects with parallel workstreams, you need multiple agents working simultaneously. But agents can\'t share memory — how do they coordinate?',
          sections: [
            {
              title: 'Mailbox mechanics',
              list: [
                'Each agent\'s inbox is .team/inbox/{name}.jsonl — one JSON line per message.',
                'deliver(from, to, content) appends a line to the recipient\'s file.',
                'drain(name) reads all lines and then clears the file — each message is consumed exactly once.',
              ],
            },
            {
              title: 'Lead drains its inbox each turn',
              code: {
                lang: 'typescript',
                snippet: `const inbox = await mailbox.drain('lead')
if (inbox.length) {
  const inboxText = inbox.map(m => \`[\${m.from}]: \${m.content}\`).join('\\n')
  messages.push({ role: 'user', content: \`<inbox>\\n\${inboxText}\\n</inbox>\` })
}`,
              },
            },
            {
              callout: {
                type: 'info',
                text: 'Agents don\'t share memory. "Telling" an agent something means writing to its inbox file. If the file is missing or empty, the agent has no messages.',
              },
            },
          ],
          whatChanged: {
            from: '1.2 Tools (baseline)',
            rows: [
              { component: 'Agents', before: '1', after: 'lead + N teammates in Worker threads' },
              { component: 'Communication', before: 'none', after: 'file-based JSONL mailboxes' },
              { component: 'Coordination', before: 'none', after: 'lead assigns tasks via deliver()' },
            ],
          },
          tryIt: {
            command: 'tsx apps/agent/ch5-collaboration/5.1-team.ts',
            prompts: [
              'Build a login module — use the coder agent to implement, reviewer to check',
              'Assign a research task to one teammate and a writing task to another',
              'Have lead coordinate three teammates on separate modules',
            ],
          },
        },
        zh: {
          title: 'Agent 团队系统',
          subtitle: '多 Agent，共享文件系统',
          keyInsight: '当单个 Agent 无法完成时，通过异步邮箱委托给持久化队友',
          description: '命名 Agent 各自运行在 Worker 线程中，通过 JSONL 收件箱文件通信。每个 Agent 有自己的对话历史，共享的只有文件系统。',
          problem: '一个 Agent 一次只能做一件事。对于有并行工作流的大型项目，你需要多个 Agent 同时工作。但 Agent 不能共享内存——它们如何协调？',
          sections: [
            {
              title: '邮箱机制',
              list: [
                '每个 Agent 的收件箱是 .team/inbox/{name}.jsonl——每条消息一行 JSON。',
                'deliver(from, to, content) 向接收者的文件追加一行。',
                'drain(name) 读取所有行然后清空文件——每条消息只被消费一次。',
              ],
            },
            {
              title: 'Lead 每轮清空自己的收件箱',
              code: {
                lang: 'typescript',
                snippet: `const inbox = await mailbox.drain('lead')
if (inbox.length) {
  const inboxText = inbox.map(m => \`[\${m.from}]: \${m.content}\`).join('\\n')
  messages.push({ role: 'user', content: \`<inbox>\\n\${inboxText}\\n</inbox>\` })
}`,
              },
            },
            {
              callout: {
                type: 'info',
                text: 'Agent 之间不共享内存。"告诉"一个 Agent 某事意味着向其收件箱文件写入内容。如果文件缺失或为空，该 Agent 没有任何消息。',
              },
            },
          ],
          whatChanged: {
            from: '1.2 工具系统（基准）',
            rows: [
              { component: 'Agent 数量', before: '1', after: 'lead + N 队员（Worker 线程）' },
              { component: '通信', before: '无', after: '基于文件的 JSONL 邮箱' },
              { component: '协调', before: '无', after: 'lead 通过 deliver() 分配任务' },
            ],
          },
          tryIt: {
            command: 'tsx apps/agent/ch5-collaboration/5.1-team.ts',
            prompts: [
              '构建登录模块——用 coder agent 实现，reviewer 检查',
              '给一个队员分配研究任务，给另一个分配写作任务',
              '让 lead 协调三个队员各负责独立模块',
            ],
          },
        },
      },
      {
        slug: 'lesson-13',
        index: 13,
        chapter: '5.2',
        chapterIndex: 5,
        difficulty: 'advanced',
        duration: '25 min',
        en: {
          title: 'Team Protocol',
          subtitle: 'Typed messages with request/response pairing',
          keyInsight: 'One request-response pattern drives all team negotiation',
          description: 'Add message types and requestId to the mailbox so both sides know what kind of exchange they\'re in and which response matches which request.',
          problem: 'In 5.1, every message is just a string. The receiving agent has to guess whether it\'s a task, a status update, or a request for approval. Without typed messages and correlation IDs, multi-agent conversations become ambiguous and unreliable.',
          sections: [
            {
              title: 'Message types in this lesson',
              list: [
                'message / broadcast: plain communication.',
                'shutdown_request / shutdown_ack: graceful stop handshake (lead → teammate → lead).',
                'plan_submit / plan_response: teammate submits a plan before acting; lead approves or rejects.',
              ],
            },
            {
              title: 'The request/response pattern',
              code: {
                lang: 'typescript',
                snippet: `// Sender generates a requestId and stores a resolve callback:
const requestId = crypto.randomUUID().slice(0, 8)
pendingPlans.set(requestId, { plan, resolve })
await mailbox.deliver(name, 'lead', plan, 'plan_submit', requestId)

// Responder sends back the same requestId:
await mailbox.deliver('lead', msg.from, decision, 'plan_response', msg.requestId)`,
              },
            },
            {
              callout: {
                type: 'tip',
                text: 'Both the shutdown handshake and the plan approval flow use the same request/response pattern. Understanding one means understanding both.',
              },
            },
          ],
          whatChanged: {
            from: '5.1 Agent Teams',
            rows: [
              { component: 'Message format', before: 'plain string', after: 'typed + requestId field' },
              { component: 'Shutdown', before: 'none', after: 'shutdown_request / shutdown_ack handshake' },
              { component: 'Plan approval', before: 'none', after: 'plan_submit / plan_response flow' },
            ],
          },
          tryIt: {
            command: 'tsx apps/agent/ch5-collaboration/5.2-protocol.ts',
            prompts: [
              'Assign a task that requires plan approval before implementation',
              'Gracefully shut down all teammates after they finish',
              'Watch the requestId correlation in the debug output',
            ],
          },
        },
        zh: {
          title: '团队协议',
          subtitle: '有类型、有请求-响应配对的消息',
          keyInsight: '一个请求-响应模式驱动所有团队协商',
          description: '给消息加上类型和 requestId，让收发双方都清楚当前是什么类型的交互，以及哪条响应对应哪条请求。',
          problem: '在 5.1 中，每条消息只是一个字符串。接收方 Agent 必须猜测它是任务、状态更新还是审批请求。没有类型化消息和关联 ID，多 Agent 对话会变得模糊且不可靠。',
          sections: [
            {
              title: '本课的消息类型',
              list: [
                'message / broadcast：普通通信。',
                'shutdown_request / shutdown_ack：优雅停止握手（lead → 队员 → lead）。',
                'plan_submit / plan_response：队员在行动前提交计划，lead 审批或拒绝。',
              ],
            },
            {
              title: '请求-响应模式',
              code: {
                lang: 'typescript',
                snippet: `// 发送方生成 requestId 并存储 resolve 回调：
const requestId = crypto.randomUUID().slice(0, 8)
pendingPlans.set(requestId, { plan, resolve })
await mailbox.deliver(name, 'lead', plan, 'plan_submit', requestId)

// 响应方发回相同的 requestId：
await mailbox.deliver('lead', msg.from, decision, 'plan_response', msg.requestId)`,
              },
            },
            {
              callout: {
                type: 'tip',
                text: '关机握手和计划审批流程使用相同的请求-响应模式。理解其中一个就意味着理解了另一个。',
              },
            },
          ],
          whatChanged: {
            from: '5.1 Agent 团队',
            rows: [
              { component: '消息格式', before: '纯字符串', after: '类型化 + requestId 字段' },
              { component: '关机', before: '无', after: 'shutdown_request / shutdown_ack 握手' },
              { component: '计划审批', before: '无', after: 'plan_submit / plan_response 流程' },
            ],
          },
          tryIt: {
            command: 'tsx apps/agent/ch5-collaboration/5.2-protocol.ts',
            prompts: [
              '分配一个需要计划审批才能实施的任务',
              '让所有队员完成后优雅地关闭',
              '在调试输出中观察 requestId 关联',
            ],
          },
        },
      },
      {
        slug: 'lesson-14',
        index: 14,
        chapter: '5.3',
        chapterIndex: 5,
        difficulty: 'advanced',
        duration: '35 min',
        en: {
          title: 'Autonomous Agents',
          subtitle: 'Agents find and claim their own work',
          keyInsight: 'Teammates scan the board and claim tasks themselves — no need for the lead to assign each one',
          description: 'Teammates run in two phases: WORK (executing a claimed task) and IDLE (polling for available tasks). An atomic file rename prevents two agents from claiming the same task.',
          problem: 'In 5.1 and 5.2, the lead must assign every task. With many tasks and many agents, this becomes a bottleneck — the lead spends all its time dispatching instead of doing high-level coordination. You need agents that self-assign work from a shared board.',
          sections: [
            {
              title: 'Claiming without conflicts',
              list: [
                'findAvailableTasks(): finds tasks where owner === "" and blockedBy is empty.',
                'acquireTask(): renames task_N.json to task_N.json.claiming atomically — if rename fails, another agent already claimed it.',
                'After claiming: write the agent\'s name into owner, rename back to task_N.json.',
              ],
            },
            {
              title: 'Re-inject identity after compaction',
              code: {
                lang: 'typescript',
                snippet: `function identityBlock(name: string, role: string): Anthropic.MessageParam {
  return { role: 'user',
    content: \`<identity>I am \${name}. My role: \${role}.</identity>\` }
}
// Called after autoCompact replaces history`,
              },
            },
            {
              callout: {
                type: 'warning',
                text: 'Compaction can erase an agent\'s sense of identity. identityBlock() re-injects name and role immediately after summarization so the agent doesn\'t lose its context within the team.',
              },
            },
          ],
          whatChanged: {
            from: '5.2 Team Protocol',
            rows: [
              { component: 'Task assignment', before: 'lead assigns explicitly', after: 'agents self-assign via board polling' },
              { component: 'Conflict resolution', before: 'none', after: 'atomic file rename (claim lock)' },
              { component: 'Agent phases', before: 'single mode', after: 'WORK / IDLE cycle' },
              { component: 'Identity', before: 'none', after: 'identityBlock() after compaction' },
            ],
          },
          tryIt: {
            command: 'tsx apps/agent/ch5-collaboration/5.3-autonomous.ts',
            prompts: [
              'Create 5 tasks and let 3 agents self-assign and execute them',
              'Watch two agents try to claim the same task — one succeeds',
              'Add more tasks while agents are running and see them claimed automatically',
            ],
          },
        },
        zh: {
          title: '自主 Agent',
          subtitle: 'Agent 自己找任务、自己认领',
          keyInsight: '队员自己扫描任务板并认领任务——无需 lead 逐一分配',
          description: '队员 Agent 在 WORK（执行已认领任务）和 IDLE（轮询可用任务）两个阶段之间切换。原子重命名确保同一任务不会被两个 Agent 同时认领。',
          problem: '在 5.1 和 5.2 中，lead 必须分配每一个任务。任务和 Agent 数量多时，这会成为瓶颈——lead 把所有时间都花在调度上，而不是高层协调。你需要能从共享看板上自我分配工作的 Agent。',
          sections: [
            {
              title: '无冲突认领',
              list: [
                'findAvailableTasks()：找到 owner === "" 且 blockedBy 为空的任务。',
                'acquireTask()：原子地将 task_N.json 重命名为 task_N.json.claiming——如果重命名失败，说明另一个 Agent 已经认领了它。',
                '认领后：将 Agent 名字写入 owner，重命名回 task_N.json。',
              ],
            },
            {
              title: '压缩后重新注入身份',
              code: {
                lang: 'typescript',
                snippet: `function identityBlock(name: string, role: string): Anthropic.MessageParam {
  return { role: 'user',
    content: \`<identity>I am \${name}. My role: \${role}.</identity>\` }
}
// 在 autoCompact 替换历史记录后调用`,
              },
            },
            {
              callout: {
                type: 'warning',
                text: '压缩可能会抹去 Agent 的身份感。identityBlock() 在摘要化后立即重新注入名字和角色，防止 Agent 在团队中失去上下文。',
              },
            },
          ],
          whatChanged: {
            from: '5.2 团队协议',
            rows: [
              { component: '任务分配', before: 'lead 显式分配', after: 'Agent 通过看板轮询自我分配' },
              { component: '冲突解决', before: '无', after: '原子文件重命名（认领锁）' },
              { component: 'Agent 阶段', before: '单一模式', after: 'WORK / IDLE 循环' },
              { component: '身份', before: '无', after: '压缩后调用 identityBlock()' },
            ],
          },
          tryIt: {
            command: 'tsx apps/agent/ch5-collaboration/5.3-autonomous.ts',
            prompts: [
              '创建 5 个任务，让 3 个 Agent 自我分配并执行',
              '观察两个 Agent 尝试认领同一任务——只有一个成功',
              '在 Agent 运行时添加更多任务，观察它们被自动认领',
            ],
          },
        },
      },
      {
        slug: 'lesson-15',
        index: 15,
        chapter: '5.4',
        chapterIndex: 5,
        difficulty: 'advanced',
        duration: '30 min',
        en: {
          title: 'Worktree & Task Isolation',
          subtitle: 'One git branch per task',
          keyInsight: 'Each agent works in its own directory — tasks manage goals, worktrees manage directories, bound by ID',
          description: 'Each task gets its own git worktree — an isolated directory on a separate branch. Sandbox manages worktree lifecycle; AuditLog records every event so you can trace what happened.',
          problem: 'Multiple agents working in the same directory will overwrite each other\'s changes, corrupt shared state, or produce non-deterministic results. Without isolation, parallel agent work is unsafe.',
          sections: [
            {
              title: 'Sandbox operations',
              list: [
                'create(taskId): runs git worktree add, registers the entry in index.json, logs the event.',
                'remove(name): runs git worktree remove --force, cleans up the entry.',
                'Each entry stores taskId — so you can trace "which task did this work?"',
              ],
            },
            {
              title: 'AuditLog entry',
              code: {
                lang: 'typescript',
                snippet: `// Append-only JSONL: one line per lifecycle event
{ event: 'worktree_created', ts: '2025-...', task: { id, subject }, worktree: { name, branch } }
{ event: 'worktree_removed', ts: '2025-...', worktree: { name } }`,
              },
            },
            {
              callout: {
                type: 'info',
                text: 'This is the final building block. Persistent tasks (2.4) + autonomous claiming (5.3) + isolated branches (5.4) = a complete pipeline where agents work in parallel without stepping on each other.',
              },
            },
          ],
          whatChanged: {
            from: '5.3 Autonomous Agents',
            rows: [
              { component: 'Workspace', before: 'shared directory', after: 'git worktree per task' },
              { component: 'Conflict risk', before: 'high (shared files)', after: 'zero (separate branches)' },
              { component: 'Audit trail', before: 'none', after: 'append-only AuditLog JSONL' },
              { component: 'Cleanup', before: 'manual', after: 'Sandbox.remove() on completion' },
            ],
          },
          tryIt: {
            command: 'tsx apps/agent/ch5-collaboration/5.4-worktree.ts',
            prompts: [
              'Create two tasks and allocate a worktree for each',
              'Run both tasks in parallel and verify no file conflicts',
              'Check the audit log after both tasks complete',
            ],
          },
        },
        zh: {
          title: '工作树与任务隔离',
          subtitle: '每个任务一个独立分支',
          keyInsight: '每个 Agent 在自己的目录中工作——任务管理目标，工作树管理目录，通过 ID 绑定',
          description: '每个任务都有自己的 git 工作树——独立目录、独立分支。Sandbox 管理工作树生命周期，AuditLog 记录每一个事件，方便事后追溯。',
          problem: '多个 Agent 在同一目录中工作会互相覆盖更改、损坏共享状态或产生不确定的结果。没有隔离，并行 Agent 工作是不安全的。',
          sections: [
            {
              title: 'Sandbox 操作',
              list: [
                'create(taskId)：运行 git worktree add，在 index.json 中注册条目，记录事件。',
                'remove(name)：运行 git worktree remove --force，清理条目。',
                '每个条目存储 taskId——可以追溯"哪个任务做了这个工作"。',
              ],
            },
            {
              title: 'AuditLog 条目',
              code: {
                lang: 'typescript',
                snippet: `// 只追加的 JSONL：每个生命周期事件一行
{ event: 'worktree_created', ts: '2025-...', task: { id, subject }, worktree: { name, branch } }
{ event: 'worktree_removed', ts: '2025-...', worktree: { name } }`,
              },
            },
            {
              callout: {
                type: 'info',
                text: '这是最后一个构建块。持久化任务（2.4）+ 自主认领（5.3）+ 隔离分支（5.4）= 一个完整的流水线，让 Agent 可以并行工作而互不干扰。',
              },
            },
          ],
          whatChanged: {
            from: '5.3 自主 Agent',
            rows: [
              { component: '工作空间', before: '共享目录', after: '每个任务一个 git 工作树' },
              { component: '冲突风险', before: '高（共享文件）', after: '零（独立分支）' },
              { component: '审计记录', before: '无', after: '只追加的 AuditLog JSONL' },
              { component: '清理', before: '手动', after: '完成时调用 Sandbox.remove()' },
            ],
          },
          tryIt: {
            command: 'tsx apps/agent/ch5-collaboration/5.4-worktree.ts',
            prompts: [
              '创建两个任务并为每个分配工作树',
              '并行运行两个任务，验证没有文件冲突',
              '两个任务完成后检查审计日志',
            ],
          },
        },
      },
    ],
  },
]

export const allLessons: Lesson[] = chapters.flatMap(c => c.lessons)

export function getLessonBySlug(slug: string): { lesson: Lesson; chapter: Chapter } | null {
  for (const chapter of chapters) {
    const lesson = chapter.lessons.find(l => l.slug === slug)
    if (lesson) return { lesson, chapter }
  }
  return null
}

export function getAdjacentLessons(slug: string): { prev: Lesson | null; next: Lesson | null } {
  const idx = allLessons.findIndex(l => l.slug === slug)
  return {
    prev: idx > 0 ? allLessons[idx - 1] : null,
    next: idx < allLessons.length - 1 ? allLessons[idx + 1] : null,
  }
}

export const difficultyColor: Record<Difficulty, string> = {
  beginner: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20',
  intermediate: 'text-amber-400 bg-amber-400/10 border-amber-400/20',
  advanced: 'text-rose-400 bg-rose-400/10 border-rose-400/20',
}
