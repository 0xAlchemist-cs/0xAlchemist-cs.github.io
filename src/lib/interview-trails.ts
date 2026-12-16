export const interviewTrails = [
  {
    id: 'sales',
    zh: '商务与内容',
    en: 'Business & content',
    descZh: '从买家需求、内容选题到跟进证据。',
    descEn:
      'From buyer questions and content ideas to the evidence behind a follow-up.',
    slugs: [
      'mail2knowledge-email-evidence',
      'xhs-lifestyle-leadgen-introduction',
    ],
  },
  {
    id: 'engineering',
    zh: '工程与开源',
    en: 'Engineering & open source',
    descZh: '看我怎么复现问题、选对证据，以及验证改动。',
    descEn: 'How I reproduce a problem, choose evidence and verify a change.',
    slugs: [
      'orca-zcode-process-recognition',
      'codeformer-whole-image-improvements',
      'signal-vision-backtest-introduction',
      'lolping-ai-introduction',
      'openspeedy-introduction',
    ],
  },
  {
    id: 'learning',
    zh: '学习与个人工具',
    en: 'Learning & personal tools',
    descZh: '把自己反复遇到的问题，做成能持续用的工具。',
    descEn: 'Tools I make for recurring problems in my own life.',
    slugs: [
      'ielts-workspace-introduction',
      'douyin-vault-skill-introduction',
      'beecount-cross-device-bookkeeping',
    ],
  },
  {
    id: 'writing',
    zh: '表达与生活',
    en: 'Writing & personal reflections',
    descZh: '从长播客里留住一句话，也写技术以外的所思所感。',
    descEn:
      'What I keep from a long conversation, and what I think about away from a screen.',
    slugs: ['podcast-quote-pipeline-introduction', 'no-need-to-be-the-sun'],
  },
];

export function trailFor(slug: string) {
  return interviewTrails.find((trail) => trail.slugs.includes(slug));
}
