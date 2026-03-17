import type { LessonLocale } from '../types'

export const zh: LessonLocale = {
  title: '上下文工程',
  subtitle: '设计模型所看到的内容',
  keyInsight: '上下文工程不是一项特定技术——它是通过软件工程去控制模型可以看到什么、在什么时机看到的实践哲学。',
  description: '理解上下文到底是什么、什么内容属于上下文，以及如何有意设计 Agent 所看到的信息，从而产生更可靠、更符合目标的行为。',
  problem: '两个代码和目标完全相同的 Agent 产出不同结果。差异很少来自模型本身——而在于每个模型所看到的内容。无意识的上下文设计导致行为不一致。',
  sections: [
    {
      title: '上下文远不止聊天记录',
      body: '上下文绝不只是用户与 Agent 之间的对话历史。它是在推理发生那一刻，提供给 Agent 用于完成下一步推理的全部信息集合——也就是上下文窗口中的所有内容。',
    },
    {
      title: '上下文的三大类别',
      list: [
        '指导类上下文（Instructions / System Prompts）：核心功能是指导模型该做什么、不该做什么以及如何做，为模型行为定义一套框架。Prompt Engineering 主要优化的也是这一部分。',
        '信息类上下文（Informational Context）：提供模型解决问题所必要的知识/事实/数据。包括：RAG（外部知识库）、Memory（短期与长期记忆）、State / Scratchpad（推理过程中的中间状态与草稿，例如 Plan 或 Todo）。',
        '环境类上下文（Environmental Context）：告诉模型它能做什么以及做了之后的结果。包括：Tool Definition（工具定义）、Tool Calls & Results（工具调用与结果）。',
      ],
    },
    {
      title: '上下文工程的实践意义',
      body: '上下文工程是一种软件工程哲学与准则：设计、构建和维护一套动态信息管理系统，该系统在 Agent 执行任务的每一步，为其提供最佳的上下文组合，确保任务能够被可靠且高效地完成。',
    },
    {
      callout: {
        type: 'tip',
        text: '我们在这门课中构建的一切——系统提示、技能加载、上下文压缩、记忆注入、todo 状态——都是上下文工程的具体实践。每一个部分都在精确控制模型看到什么、在什么时候看到。',
      },
    },
  ],
}
