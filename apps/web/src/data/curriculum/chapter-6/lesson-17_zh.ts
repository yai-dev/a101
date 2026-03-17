import type { LessonLocale } from '../types'

export const zh: LessonLocale = {
  title: 'Docker 沙箱',
  subtitle: '在隔离容器中执行 Agent 命令',
  keyInsight: '容器边界比文件系统边界更强——Agent 获得的是完整的 OS 隔离，而不仅仅是目录限制',
  description: '用 Docker 执行器替代裸 bash 工具。每条命令在一个全新容器中运行，具备网络隔离和资源限制。Agent 的代码与宿主系统完全分离。',
  problem: 'safePath() 将 Agent 限制在目录内，但 Agent（或有 bug 的代码）仍然可以耗尽 CPU、建立网络连接或留下残留进程。容器为每条命令提供完整的隔离边界，无需 Agent 代码本身的任何配合。',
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
        '用 docker run --rm 加资源限制包装 bash 命令。',
        '通过 bind mount 将工作区文件传入容器。',
        '将 stdout/stderr 流式传回 Agent 循环。',
        '在 Docker 不可用时优雅降级。',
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
