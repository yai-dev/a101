import type { LessonLocale } from '../types'

export const zh: LessonLocale = {
  title: '24 小时待命的智能体助手',
  subtitle: '构建类似 OpenClaw 的常驻智能助手',
  keyInsight: '常驻意味着心跳循环：轮询、决策、行动。Agent 通过你已有的渠道（即时通讯、队列）可达，无需你主动启动。',
  description:
    '构建类似 OpenClaw 的 24 小时助手：本地运行，从多通道（即时通讯、队列）轮询任务，自主执行。管理邮件、日历、文件和外部服务——何时行动由 Agent 决定，而非你。',
  problem:
    '传统 Agent 是一次性的：你启动、它完成一个任务、退出。你需要一个常驻助手——每隔 N 分钟轮询待办、处理 incoming 消息、主动行动。转变在于：从「被调用时运行」到「持续运行并自主决定何时行动」。',
  sections: [
    {
      callout: {
        type: 'info',
        text: '本课即将上线。',
      },
    },
    {
      title: '本课将涵盖的内容',
      list: [
        '心跳循环：按计划（如每 30 分钟）轮询待办任务。',
        '多通道收件箱：从 WhatsApp、Telegram、Slack 或本地队列接收任务。',
        '自主执行：Agent 自主决策和行动，无需等待用户逐条指令。',
        '持久化记忆：每日日志与长期知识，跨会话保持上下文。',
      ],
    },
  ],
  implementationSteps: [
    {
      title: '即将上线',
      body: '实现细节将在课程就绪时发布。架构思路：主循环 + setInterval 轮询，通道适配器（如 Telegram API）将任务推入队列，持久化存储用于跨会话的日志和知识。',
    },
  ],
}
