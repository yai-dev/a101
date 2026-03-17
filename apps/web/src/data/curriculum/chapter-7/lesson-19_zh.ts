import type { LessonLocale } from '../types'

export const zh: LessonLocale = {
  title: '24 小时待命的智能体助手',
  subtitle: '构建类似 OpenClaw 的常驻智能助手',
  keyInsight: '与一次性脚本不同，常驻 Agent 持续运行——轮询待办任务、主动执行，并通过你已有的渠道随时可达。',
  description:
    '构建类似 OpenClaw 的 AI 智能体助手：24 小时待命的智能帮手，本地运行，监听多通道（如即时通讯）的任务，并自主执行。可管理邮件、日历、文件和外部服务，无需你逐步触发。',
  problem:
    '传统 Agent 按需运行——你启动它，它完成一个任务就退出。你需要一个常驻的助手：每隔 N 分钟检查待办、处理 incoming 消息、主动行动。就像拥有一个全天候工作的个人 AI 员工。',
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
      body: '本课尚未发布，敬请关注后续更新。',
    },
  ],
}
