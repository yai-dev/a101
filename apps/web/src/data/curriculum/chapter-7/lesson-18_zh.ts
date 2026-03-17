import type { LessonLocale } from '../types'

export const zh: LessonLocale = {
  title: 'Playwright + Chromium 浏览器自动化',
  subtitle: '在 Agent 循环中通过 Playwright 控制 Chromium',
  keyInsight: '真实浏览器解锁动态内容：JavaScript 渲染的页面、表单交互、视觉反馈。Agent 基于截图或 DOM 快照推理，而非原始 HTML。',
  description:
    '添加 Playwright 驱动的浏览器工具。Agent 启动无头 Chromium，导航、点击、填表、截屏或提取 DOM 内容。支持 SPA 抓取、表单自动化和 curl 无法实现的类 E2E 流程。',
  problem:
    'bash 和 curl 只能看到静态 HTML。现代 SPA 通过 JavaScript 渲染；许多 API 需要 cookie 或会话状态。Agent 无法与动态 UI 交互——点击、填写、等待元素——除非有真实浏览器。Playwright 提供：无头 Chromium、完整 DOM 访问、截图。',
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
        '将 Playwright 封装为工具：navigate、click、fill、screenshot。',
        '将页面内容或截图返回 LLM 供推理。',
        '处理异步加载和元素可见性（waitForSelector 等）。',
        '资源清理：每次命令或会话后关闭浏览器上下文。',
      ],
    },
  ],
  implementationSteps: [
    {
      title: '即将上线',
      body: '实现细节将在课程就绪时发布。架构思路：browser 工具通过 Playwright 启动 Chromium，执行用户指定的操作（navigate、click、fill），返回 DOM 文本或截图字节供 LLM 推理。',
    },
  ],
}
