import type { LessonLocale } from '../types'

export const zh: LessonLocale = {
  title: 'Playwright + Chromium 浏览器自动化',
  subtitle: '在 Agent 循环中通过 Playwright 控制 Chromium',
  keyInsight: 'Playwright 让 Agent 拥有真实浏览器——可以导航、点击、填表、抓取 curl 无法触及的动态内容。',
  description:
    '添加基于 Playwright + Chromium 的浏览器工具。Agent 启动无头浏览器，导航到 URL，与 DOM 交互，返回截图或提取的内容。支持网页抓取、表单自动化和类 E2E 流程。',
  problem:
    'bash 和 curl 只能看到静态 HTML。现代 SPA 通过 JavaScript 渲染内容；API 可能需要 cookie 或会话状态。Agent 需要一种驱动真实浏览器的方式——点击按钮、等待元素、截屏——才能与动态 Web 应用协作。',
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
        '将 Playwright 浏览器封装为工具：navigate、click、fill、screenshot。',
        '将页面内容或截图传回 LLM 供推理。',
        '处理异步加载和元素可见性。',
        '资源清理：每次命令或会话后关闭浏览器上下文。',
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
