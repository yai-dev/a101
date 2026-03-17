const zh = {
  nav: {
    curriculum: '课程大纲',
    about: '关于项目',
    startLearning: '开始学习',
    github: 'GitHub',
    switchLocale: 'EN',
    switchLocaleLabel: '切换到英文',
  },
  hero: {
    badge: '开源课程 · 持续更新',
    headline: ['Agent', '工程', '101'] as [string, string, string],
    description:
      '系统化学习 AI Agent 的设计与实现。从核心循环和工具系统到多 Agent 协作，掌握构建智能系统的完整工程技能栈。',
    ctaStart: '开始学习',
    ctaGithub: '查看源码',
    stats: [
      { value: '5', label: '章节' },
      { value: '15', label: '课时' },
      { value: '~20h', label: '学习时长' },
    ],
  },
  features: {
    badge: '你将学到什么',
    title: 'Agent 工程的完整技能栈',
    subtitle: '从理论到生产环境，课程覆盖构建智能 Agent 系统所需的每一个关键层次。',
    items: [
      {
        title: '核心架构',
        description:
          '理解感知-思考-行动循环、工具系统，以及每个 Agent 赖以运行的基础构建模块。',
        highlights: ['Agent 核心循环', '工具系统', '编排模式'],
        color: 'text-violet-400',
        bg: 'bg-violet-400/8',
        border: 'border-violet-400/15',
      },
      {
        title: '工程模式',
        description: '掌握上下文管理、后台与并行任务执行，以及生产级可靠 Agent 的工程技术。',
        highlights: ['上下文压缩', '并发与并行工具', 'JSON 任务系统'],
        color: 'text-teal-400',
        bg: 'bg-teal-400/8',
        border: 'border-teal-400/15',
      },
      {
        title: '多 Agent 系统',
        description:
          '构建能够协作、通过协议通信并大规模自主运行的 Agent 团队。',
        highlights: ['Agent 团队设计', '团队协议', '工作树隔离'],
        color: 'text-orange-400',
        bg: 'bg-orange-400/8',
        border: 'border-orange-400/15',
      },
      {
        title: '扩展与隔离',
        description:
          '用 Docker 沙箱保障安全执行，用 Playwright 扩展浏览器自动化，构建 24 小时待命智能体。',
        highlights: ['Docker 沙箱', '浏览器自动化', '24 小时助手'],
        color: 'text-amber-400',
        bg: 'bg-amber-400/8',
        border: 'border-amber-400/15',
      },
    ],
  },
  coursePreview: {
    badge: '课程预览',
    title: '课程内容一览',
    viewAll: '查看完整大纲',
    moreLabel: '个章节等待探索',
    cta: '查看完整课程大纲',
    lessonsUnit: '课时',
    timeUnit: '',
    chapterPrefix: '第',
  },
  openSource: {
    badge: '开源项目',
    titleLine1: '完全开源，',
    titleLine2: '共同构建',
    description:
      'a101 是一个社区驱动的开源项目。所有课程内容和代码示例均在 GitHub 上公开。欢迎每一位开发者参与——无论是修正错误、添加示例，还是翻译内容。',
    ctaGithub: '在 GitHub 上查看',
    ctaContribute: '参与贡献',
    stats: [
      { value: 'MIT 许可证', label: '自由使用' },
      { value: 'PR 欢迎', label: '开放贡献' },
      { value: '社区驱动', label: '共同建设' },
    ],
    notePrefix: '提示：',
    noteText:
      '发现错误或有改进建议？欢迎提交 Issue 或 Pull Request。每一位贡献者都会被记录在仓库中。',
  },
  curriculum: {
    badge: '课程大纲',
    title: '课程大纲',
    description: '章节按学习路径排序，建议按顺序学习以获得最佳效果。',
    statsChapters: '章节',
    statsLessons: '课时',
    statsTime: '约 20 小时',
    lessonsLabel: '课时',
    difficulty: {
      beginner: '入门',
      intermediate: '进阶',
      advanced: '高级',
    },
    readyTitle: '准备好开始了吗？',
    readyDescription: '从第一章开始，按自己的节奏逐步完成每节课。',
    readyButton: '从第一课开始',
    expandLabel: '展开',
    collapseLabel: '收起',
    chapterPrefix: '第',
  },
  lesson: {
    backToOutline: '返回大纲',
    breadcrumbCurriculum: '课程大纲',
    prevLesson: '上一课',
    nextLesson: '下一课',
    courseComplete: '课程完成！返回大纲',
    callout: {
      info: '说明',
      tip: '提示',
      warning: '注意',
    },
    difficulty: {
      beginner: '入门',
      intermediate: '进阶',
      advanced: '高级',
    },
  },
  about: {
    badge: '关于',
    title: '关于 a101',
    subtitle:
      'a101（Agent Engineering 101）是一个开源的 AI Agent 工程课程，旨在帮助开发者系统性地理解并构建 Agent 系统。',
    missionTitle: '项目使命',
    missionBody: [
      'AI Agent 是当前最具生产力潜力的技术之一，但工程层面的知识零散、分布在各个框架文档和研究论文中，缺乏系统性的学习路径。',
      'a101 的目标是成为 Agent 工程的起点——将理论、工程实践和实战案例整合成一条清晰的学习路径，让任何有编程基础的开发者都能系统掌握构建生产级 Agent 的核心技能。',
      '课程完全开源，永远免费。我们相信，优质的技术教育不应该有门槛。',
    ],
    audienceTitle: '适合谁学',
    audienceItems: [
      {
        title: '后端开发者',
        desc: '有 Python 或 TypeScript 基础，想将 LLM API 能力升级为完整 Agent 系统。',
      },
      {
        title: 'AI 工程师',
        desc: '已在使用 ChatGPT/Claude API，希望构建更复杂的自动化工作流。',
      },
      {
        title: '研究者与学生',
        desc: '对 Agent 系统感兴趣，希望系统了解工程层面的实现路径。',
      },
    ],
    prereqPrefix: '前置要求：',
    prereqText:
      '能够阅读和编写 Python 代码（或 TypeScript），了解基本的 HTTP API 调用，以及对 LLM（ChatGPT、Claude 等）有基本认知。不需要机器学习背景。',
    contributingTitle: '参与贡献',
    contributingDescription:
      'a101 是社区驱动的项目。每一位贡献者的名字都会出现在课程仓库中。以下是参与方式：',
    contributingSteps: [
      { step: '01', title: 'Fork 仓库', desc: '将 yai-dev/a101 Fork 到你的账户' },
      {
        step: '02',
        title: '选择贡献方向',
        desc: '修复内容错误、新增示例代码、改善课程结构，或翻译',
      },
      { step: '03', title: '提交 Pull Request', desc: '描述你的更改，等待社区 Review 和 Merge' },
    ],
    ctaTitle: '开始学习 Agent 工程',
    ctaDescription: '从第一个章节开始，循序渐进地掌握构建 Agent 系统所需的一切知识。',
    ctaButton: '浏览课程大纲',
  },
  footer: {
    description: '开源的 Agent 工程课程，帮助开发者掌握构建智能系统的技能。',
    courseTitle: '课程',
    courseLinks: [
      { href: '/curriculum', label: '课程大纲' },
    ],
    projectTitle: '项目',
    projectLinks: [
      { href: '/about', label: '关于 a101', external: false },
      { href: 'https://github.com/yai-dev/a101', label: 'GitHub 仓库', external: true },
      { href: 'https://github.com/yai-dev/a101/issues', label: '问题反馈', external: true },
      { href: 'https://github.com/yai-dev/a101/blob/master/CONTRIBUTING.md', label: '参与贡献', external: true },
    ],
    credit: '由 yai-dev 用心构建 · MIT 许可证',
  },
}

export default zh
