export type Locale = 'zh-CN' | 'en';

export const localeOf = (path: string): Locale =>
  /^\/en(?:\/|$)/.test(path) ? 'en' : 'zh-CN';

export function localizedPath(path: string, locale: Locale) {
  const source = path.replace(/^\/en(?=\/|$)/, '') || '/';
  if (source === '/404.html') return locale === 'en' ? '/en/404/' : source;
  if (source === '/404/') return locale === 'en' ? '/en/404/' : '/404.html';
  return locale === 'en' ? `/en${source}` : source;
}

export const copyFor =
  (locale: Locale) => (chinese: string, english: string) =>
    locale === 'en' ? english : chinese;

const topicNames: Record<string, string> = {
  工程实践: 'Engineering',
  项目实践: 'Project Notes',
  生活与思考: 'Life & Reflections',
  知识管理: 'Knowledge Management',
  随笔: 'Essays',
  开源: 'Open Source',
  内容运营: 'Content Strategy',
  内容工具: 'Content Tools',
  自我成长: 'Personal Growth',
  自动化: 'Automation',
  图像修复: 'Image Restoration',
  文档贡献: 'Documentation',
  调试: 'Debugging',
  桌面应用: 'Desktop Apps',
  英语学习: 'English Learning',
  主动回忆: 'Active Recall',
  量化交易: 'Quantitative Trading',
  回测: 'Backtesting',
  多模态: 'Multimodal AI',
  游戏: 'Gaming',
  旅行: 'Travel',
  记账: 'Bookkeeping',
  自托管: 'Self-Hosting',
  跨平台: 'Cross-Platform',
  反思: 'Reflection',
  计算机视觉: 'Computer Vision',
  本地优先: 'Local-First',
  读书: 'Reading',
  '多模态 AI': 'Multimodal AI',
  事件驱动: 'Event-Driven Systems',
  工具与方法: 'Tools & Methods',
  数据校验: 'Data Validation',
  设计系统: 'Design Systems',
  前端: 'Frontend',
  数据采集: 'Data Collection',
  搜索测试: 'Search Fixture',
  中文检索: 'Chinese Search',
  重构: 'Refactoring',
  获客: 'Lead Generation',
};

export const topicLabel = (name: string, locale: Locale) =>
  locale === 'en' ? (topicNames[name] ?? name) : name;
