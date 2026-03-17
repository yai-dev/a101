import type { LessonLocale } from '../types'

export const zh: LessonLocale = {
  title: 'Docker 沙箱',
  subtitle: '在隔离容器中执行 Agent 命令',
  keyInsight: '容器提供内核级隔离——CPU 限制、网络策略、进程边界。Agent 无法逃逸；宿主不会被污染。',
  description: '用 Docker 执行器替代裸 bash 工具。每条命令在全新容器中运行：--rm、资源限制、可选网络隔离。Agent 的行为留在容器内；宿主保持不受影响。',
  problem: 'safePath() 将 Agent 限制在目录内，但无法限制 CPU、网络或进程生命周期。恶意或有 bug 的 Agent 仍可能耗尽资源或突破预期边界。容器将每条命令包裹在完整的 OS 级沙箱中——隔离由内核强制执行，而非路径检查。',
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
        '用 docker run --rm 加 CPU/内存限制包装每条命令。',
        '通过 bind mount 将工作区挂载进容器，让 Agent 访问其文件。',
        '将 stdout/stderr 流式传回 Agent 循环作为工具结果。',
        'Docker 不可用时优雅降级（如无 Docker 的开发环境）。',
      ],
    },
  ],
  implementationSteps: [
    {
      title: '即将上线',
      body: '实现细节将在课程就绪时发布。架构思路：runInContainer() 包装器替代 agent 工具的 execSync，通过 bind mount 提供工作区访问，支持可配置的资源限制。',
    },
  ],
}
