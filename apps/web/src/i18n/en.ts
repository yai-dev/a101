const en = {
  nav: {
    curriculum: 'Curriculum',
    about: 'About',
    compare: 'Compare',
    startLearning: 'Start Learning',
    github: 'GitHub',
    switchLocale: 'ZH',
    switchLocaleLabel: 'Switch to Chinese',
  },
  hero: {
    badge: 'Open Source · Continuously Updated',
    headline: ['Agent', 'Engineering', '101'] as [string, string, string],
    description:
      'Systematically learn the design and implementation of AI Agents. From core loops and tool systems to multi-agent collaboration, master the complete engineering skill stack.',
    ctaStart: 'Start Learning',
    ctaGithub: 'View on GitHub',
    stats: [
      { value: '5', label: 'Chapters' },
      { value: '15', label: 'Lessons' },
      { value: '~20h', label: 'Learning Time' },
    ],
  },
  features: {
    badge: "WHAT YOU'LL LEARN",
    title: 'The Complete Stack for Agent Engineering',
    subtitle:
      'From theory to production, this course covers every critical layer of building intelligent agent systems.',
    items: [
      {
        title: 'Core Architecture',
        description:
          'Understand the perceive-think-act loop, tool systems, and the foundational building blocks every agent relies on.',
        highlights: ['Agent Core Loop', 'Tools System', 'Orchestration Patterns'],
        color: 'text-violet-400',
        bg: 'bg-violet-400/8',
        border: 'border-violet-400/15',
      },
      {
        title: 'Engineering Patterns',
        description:
          'Master context management, background and parallel task execution, and production-grade engineering techniques for reliable agents.',
        highlights: ['Context Compaction', 'Concurrency & Parallel Tools', 'JSON Task Systems'],
        color: 'text-teal-400',
        bg: 'bg-teal-400/8',
        border: 'border-teal-400/15',
      },
      {
        title: 'Multi-Agent Systems',
        description:
          'Build teams of agents that collaborate, communicate through protocols, and operate autonomously at scale.',
        highlights: ['Agent Team Design', 'Team Protocols', 'Worktree Isolation'],
        color: 'text-orange-400',
        bg: 'bg-orange-400/8',
        border: 'border-orange-400/15',
      },
      {
        title: 'Extensions & Isolation',
        description:
          'Secure execution with Docker sandboxes, extend agents with Playwright for browser automation, and build 24/7 AI assistants.',
        highlights: ['Docker Sandbox', 'Browser Automation', '24/7 Assistant'],
        color: 'text-amber-400',
        bg: 'bg-amber-400/8',
        border: 'border-amber-400/15',
      },
    ],
  },
  coursePreview: {
    badge: 'CURRICULUM PREVIEW',
    title: 'Course Overview',
    viewAll: 'View Full Curriculum',
    moreLabel: 'more chapters to explore',
    cta: 'View Full Course Outline',
    lessonsUnit: 'lessons',
    timeUnit: '',
    chapterPrefix: 'Chapter',
  },
  openSource: {
    badge: 'OPEN SOURCE',
    titleLine1: 'Fully Open Source,',
    titleLine2: 'Built Together',
    description:
      'a101 is a community-driven open-source project. All course content and code examples are publicly available on GitHub. We welcome every developer to contribute—whether fixing typos, adding examples, or translating content.',
    ctaGithub: 'View on GitHub',
    ctaContribute: 'Contribute',
    stats: [
      { value: 'MIT License', label: 'Free to Use' },
      { value: 'PRs Welcome', label: 'Open Contributions' },
      { value: 'Community', label: 'Driven' },
    ],
    notePrefix: 'Tip:',
    noteText:
      'Found a mistake or have a suggestion? Submit an Issue or Pull Request. Every contributor is recognized in the repo.',
  },
  curriculum: {
    badge: 'CURRICULUM',
    title: 'Course Outline',
    description:
      'Chapters are ordered by learning progression. We recommend following the sequence for the best experience.',
    statsChapters: 'chapters',
    statsLessons: 'lessons',
    statsTime: '~20 hours',
    lessonsLabel: 'lessons',
    difficulty: {
      beginner: 'Beginner',
      intermediate: 'Intermediate',
      advanced: 'Advanced',
    },
    readyTitle: "Ready to Start?",
    readyDescription: 'Begin with Chapter 1 and progress through each lesson at your own pace.',
    readyButton: 'Start from Lesson 1',
    expandLabel: 'Expand',
    collapseLabel: 'Collapse',
    chapterPrefix: 'Chapter',
  },
  lesson: {
    backToOutline: 'Back to Outline',
    breadcrumbCurriculum: 'Curriculum',
    prevLesson: 'Previous Lesson',
    nextLesson: 'Next Lesson',
    courseComplete: "Course Complete! Back to Outline",
    callout: {
      info: 'Info',
      tip: 'Tip',
      warning: 'Warning',
    },
    difficulty: {
      beginner: 'Beginner',
      intermediate: 'Intermediate',
      advanced: 'Advanced',
    },
  },
  compare: {
    title: 'Lesson Compare',
    description: 'Compare source code and features between any two lessons to see what changed.',
    selectFrom: 'From',
    selectTo: 'To',
    swap: 'Swap',
    linesAdded: 'added',
    linesRemoved: 'removed',
    linesUnchanged: 'unchanged',
    sameLesson: 'Select two different lessons to compare.',
    tabCode: 'Code Diff',
    tabFeatures: 'Feature Summary',
    toolsTitle: 'Tools',
    toolsNew: 'New',
    toolsKept: 'Kept',
    toolsRemoved: 'Removed',
    conceptsTitle: 'Concepts & Modules',
    conceptsNew: 'New',
    conceptsKept: 'Kept',
    conceptsRemoved: 'Removed',
    whatChangedTitle: 'What Changed',
    whatChangedComponent: 'Component',
    whatChangedBefore: 'Before',
    whatChangedAfter: 'After',
    whatChangedNone: 'No change summary available for this lesson.',
    noChanges: 'No differences detected.',
  },
  about: {
    badge: 'ABOUT',
    title: 'About a101',
    subtitle:
      'a101 (Agent Engineering 101) is an open-source AI Agent engineering course, designed to help developers systematically understand and build Agent systems.',
    missionTitle: 'Our Mission',
    missionBody: [
      'AI Agents are among the most productivity-transforming technologies today, yet the engineering knowledge is scattered across framework docs and research papers, with no clear learning path.',
      'a101 aims to be the definitive starting point for Agent engineering—combining theory, engineering practice, and real-world case studies into a clear curriculum that any developer can follow to master production-grade Agent skills.',
      'The course is fully open-source and always free. We believe high-quality technical education should have no barriers.',
    ],
    audienceTitle: 'Who Is This For',
    audienceItems: [
      {
        title: 'Backend Developers',
        desc: 'Have Python or TypeScript experience and want to upgrade from simple LLM API calls to full Agent systems.',
      },
      {
        title: 'AI Engineers',
        desc: 'Already using ChatGPT/Claude APIs and want to build more complex automated workflows.',
      },
      {
        title: 'Researchers & Students',
        desc: 'Interested in Agent systems and looking for a systematic engineering-level learning path.',
      },
    ],
    prereqPrefix: 'Prerequisites:',
    prereqText:
      'Ability to read and write Python or TypeScript code, familiarity with HTTP APIs, and basic knowledge of LLMs (ChatGPT, Claude, etc.). No machine learning background required.',
    contributingTitle: 'Contributing',
    contributingDescription:
      'a101 is community-driven. Every contributor is credited in the repository. Here is how to get started:',
    contributingSteps: [
      { step: '01', title: 'Fork the Repo', desc: 'Fork yai-dev/a101 to your account' },
      {
        step: '02',
        title: 'Pick a Contribution',
        desc: 'Fix content errors, add code examples, improve structure, or translate',
      },
      { step: '03', title: 'Submit a PR', desc: 'Describe your changes and wait for community review' },
    ],
    ctaTitle: 'Start Learning Agent Engineering',
    ctaDescription:
      'Begin with the first chapter and progressively master everything needed to build Agent systems.',
    ctaButton: 'Browse Course Outline',
  },
  footer: {
    description: 'Open-source Agent engineering course to help developers master intelligent systems.',
    courseTitle: 'Course',
    courseLinks: [
      { href: '/curriculum', label: 'Course Outline' },
    ],
    projectTitle: 'Project',
    projectLinks: [
      { href: '/about', label: 'About a101', external: false },
      { href: 'https://github.com/yai-dev/a101', label: 'GitHub Repository', external: true },
      { href: 'https://github.com/yai-dev/a101/issues', label: 'Report Issue', external: true },
      { href: 'https://github.com/yai-dev/a101/blob/master/CONTRIBUTING.md', label: 'Contributing', external: true },
    ],
    credit: 'Made with love by yai-dev · MIT License',
  },
}

export default en
