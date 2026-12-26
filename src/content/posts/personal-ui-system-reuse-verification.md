---
title: 'Personal UI System：怎么证明一套 AI 设计系统真的能被独立项目复用'
description: '把设计偏好整理成 AI 能读的知识库之后，我没有急着做成组件包：先做一个真实页面，再把它搬进独立项目，从全新检出安装、构建、验收，最后才决定要不要分发。记录做法、数据和没做到的部分。'
slug: 'personal-ui-system-reuse-verification'
publishedAt: '2026-12-26'
draft: false
example: false
featured: false
category: '项目实践'
tags: ['设计系统', '前端', 'Agent Skills', '数据校验']
relatedRepos: ['0xAlchemist-cs/personal-ui-system']
references:
  - title: 'Personal UI System 仓库（MIT）'
    url: 'https://github.com/0xAlchemist-cs/personal-ui-system'
  - title: 'v0.3.0 发布说明'
    url: 'https://github.com/0xAlchemist-cs/personal-ui-system/releases/tag/v0.3.0'
  - title: 'UI Brief 1.0 约定'
    url: 'https://github.com/0xAlchemist-cs/personal-ui-system/blob/main/briefs/README.md'
  - title: 'Token 数据约定'
    url: 'https://github.com/0xAlchemist-cs/personal-ui-system/blob/main/design-system/tokens/README.md'
  - title: '独立项目复用策略'
    url: 'https://github.com/0xAlchemist-cs/personal-ui-system/blob/main/docs/guides/project-reuse.md'
  - title: 'P03-T3：独立消费与真实构建验证'
    url: 'https://github.com/0xAlchemist-cs/personal-ui-system/blob/main/docs/records/2026-10-24-p03-t3-independent-validation.md'
  - title: 'P04-A2：浏览器冒烟与焦点裁切修复'
    url: 'https://github.com/0xAlchemist-cs/personal-ui-system/blob/main/docs/records/2026-10-24-p04-a2-browser-smoke.md'
  - title: 'P04-B1：分发必要性决策'
    url: 'https://github.com/0xAlchemist-cs/personal-ui-system/blob/main/docs/records/2026-10-24-p04-b1-distribution-decision.md'
  - title: '工作台正式页面验收（Gate 02）'
    url: 'https://github.com/0xAlchemist-cs/personal-ui-system/blob/main/tests/manual/showcase-v1/review.md'
---

让 AI 写前端页面时，我不希望它每次都重新猜我的偏好。所以我做了 **Personal UI System**：一套给 AI 读的个人前端设计系统，把设计原则、风格预设、Token、需求描述格式和评审提示词整理成仓库里的文件。Agent 接手一个页面时先读这些文件，再动手。

它一开始就不是一个组件库。仓库里没有公共组件的实现，顶层的组件和页面模板只是规格。我想先回答一个更基础的问题：**一套写在文件里的设计系统，离开它自己的仓库，到了另一个项目里还成立吗？** 这篇文章记录我怎样验证这件事，以及验证之后为什么决定暂不做成安装包。

项目由我和 Codex 协作完成，实现、检查和证据文件大多出自这些协作记录。文中的数字都可以在仓库里核对。

## 两层 Token，三套风格共用一套名字

Token 分两层。原始层有 68 个键，名字直接表达物理值，比如 `color.blue.600`；语义层有 47 个键，描述用途，比如 `color.accent`、`size.control`。风格预设只覆盖已有的语义键，每套 8 个。

```text
color.accent → {color.blue.600} → #2563eb
```

三套风格预设 `minimal-saas`、`developer-editorial`、`enterprise-data` 建立在同一套语义名字上，区别只在取值，所以组件代码不必为三套风格写成三份。引用必须单向：语义指向原始，预设覆盖语义。出现未知键或循环引用，解析器直接报错。

## 用 Brief 描述需求，不用品牌名

需求写在一份 UI Brief 里：YAML 面向人和 AI，JSON Schema 约束结构。它要求把页面的目标、技术栈、信息结构、每个交互的行为、五类状态（加载、空数据、错误、成功、禁用）和验收条件写清楚。比如成员管理示例里的搜索：

```yaml
- id: keyword-search
  behavior: 按姓名或邮箱进行不区分大小写的本地包含匹配；与状态筛选同时生效；输入变化后回到第一页。
```

Schema 只管结构和预设组合。它判断不了组件名能不能映射到真实组件、交互描述是否合理，这些仍然要人来看。

仓库的 README 专门提醒：“偏 Linear”只用于辅助沟通，实际决定来自 Brief 里的布局、密度、语义 Token 和状态规则，不要凭品牌名猜测整个设计。

## 先做一个真实页面

知识库写完不等于能落地。第一步是做一个真实的页面：一个 React、Vite 加 Ant Design 的成员管理示范页，带筛选、排序、分页和编辑，另有 17 个 Story。

验收时修掉了三个真实缺陷：手机上的空状态继承了宽表格的最小宽度，内容超出视口；Ant Design 派生出的链接、占位文字和焦点颜色对比度不够，链接从 4.104:1 修到 5.169:1，焦点从 1.700:1 修到 5.169:1；开启“减少动态效果”后，加载图标仍然无限循环。

最终留下的证据包括 78 项单元测试、17 项页面交互与布局检查、9 组纯键盘旅程、17 个 Story 乘三个视口的 51 项检查、38 个对比度样本，以及浏览器原生的 200% 缩放。

即便如此，`minimal-saas` 也只是从 `draft` 变成了 `validated`，而且范围写得很窄：只覆盖这个成员管理页、这一组固定配置和已测试的环境。另外两套风格仍然是 `draft`，没有任何预设被标记为 `approved`。

## 把它搬进一个独立项目

接下来是文章开头那个问题。我另建了一个独立仓库作为试点，要求是：不引用知识库所在磁盘的任何路径，能独立检出、安装、构建。

复制进去的只有 16 个文件：许可证、开发规范、所选风格的说明和数据、三份 Token、评审提示词、Token 解析器、Ant Design 适配器和两份测试。它们固定来自知识库的一个提交，不跟随最新版本漂移。其中 11 个字节不变，另外 5 个做了有记录的局部改写，主要是把指向未复制内容的链接收窄，以及把测试里的 JSON 导入路径改到快照内部。

一份 manifest 记录每个文件的来源路径、源哈希和目标哈希。一个只依赖 Node 标准库的校验器负责检查：文件哈希对不对，本地链接是否都能打开，有没有越界的导入，Token 引用图是否完整。校验器用 1 个有效快照和 7 个故意破坏的样本做过正负例，结果都符合预期。

真正的验证在下一步。我把试点仓库打包成 Git 归档，克隆到一个全新的目录，清空环境里继承的 `NODE_PATH`，从零开始安装：113 个包，63 项主题测试通过，类型检查、Lint 和构建的退出码都是 0。随后用浏览器打开构建产物，在 375、768、1440px 三个宽度下，逐项核对解析出的语义值是否真的出现在页面上：

| 语义来源                             | 页面上的实际值                       |
| ------------------------------------ | ------------------------------------ |
| `color.canvas` / `color.accent`      | 页面背景 `#f8fafc`，主按钮 `#2563eb` |
| `radius.control` / `radius.panel`    | 控件 8px，面板 12px                  |
| `size.control` / `size.controlTouch` | 桌面按钮 40px，手机 44px             |
| `space.page` / `space.pageMobile`    | 桌面页边距 32px，手机 16px           |

缩放测试用的是浏览器设置里真实的 200% 页面缩放，不是 CSS zoom：设备像素比从 1.25 变成 2.5，CSS 视口宽度从 1426 缩到 713，页面纵向重排，没有横向溢出。

<figure style="margin: 1.5rem 0">
  <a href="/images/personal-ui-system/consumer-pilot-desktop.png">
    <img src="/images/personal-ui-system/consumer-pilot-desktop.png" alt="独立试点项目的单页：左侧是带标签的表单、验证和重置按钮，右侧列出当前预设的主要颜色、控件圆角、控件高度和区块间距" width="1440" height="1000" loading="lazy" />
  </a>
  <figcaption>独立试点里唯一的页面。右侧显示的数值是浏览器实际渲染出来的结果，不是文档里的声明：主要颜色 #2563eb、控件圆角 8px、桌面控件高度 40px，触屏 44px。截图来自仓库的验收证据。</figcaption>
</figure>

试点页面故意做得很小：一个带标签的必填输入，验证和重置按钮，持续可见的成功反馈，以及一个禁用的“远程同步”按钮和它旁边的原因说明。这里没有成员管理业务，也没有请求和数据列表，加载和空列表状态不适用，所以没有伪造网络请求来补齐验收表。

这一步留下了几次真实的失败，也都原样保留：缩放检查第一次发现 `/favicon.ico` 404；路径扫描第一次发现了从环境继承来的全局 `NODE_PATH`；两字按钮“重置”被 Ant Design 插入了空格，测试里的名称假设错了；桌面输入框的实测高度是 39.9844px 而不是 40px，最后只给高度加了 0.05px 的容差，没有放宽其他断言。

## 把一次性检查变成可重复的

到此为止的检查都是一次性的：由临时脚本在真实浏览器里执行，没有进入 CI。下一个阶段把它们变成可以重复运行的东西。

质量工具用完整的 Draft 2020-12 引擎校验每一份 Brief，解析 YAML，复用 Token 解析器，并用 Markdown 语法树检查本地链接。遇到真实的坏输入，它会以非零退出码失败。GitHub Actions 上分两个任务运行：39 项质量测试、78 项应用测试、类型检查和 Lint、应用与 Storybook 构建。

浏览器检查接入了 Playwright，在三个视口下跑 11 项旅程。第二轮运行抓到了一个真实的界面缺陷：在 768px 宽度下，键盘焦点移到表格最右侧的“编辑”按钮时，按钮只露出 60px 中的 8px，焦点圈被表格的滚动区域裁掉了。修复只改了获焦时的滚动行为，并复用已有的 8px 间距变量留出滚动余量。要求按钮完整可见的断言没有放宽。

<figure style="margin: 1.5rem 0">
  <div style="display: flex; flex-wrap: wrap; gap: 12px; justify-content: center;">
    <a href="/images/personal-ui-system/focus-clipped-768.png" style="display: block; flex: 1 1 260px; max-width: 384px;">
      <img src="/images/personal-ui-system/focus-clipped-768.png" alt="768px 宽度下，表格最右侧的编辑按钮获得焦点后只露出左侧一小段蓝色焦点圈，其余部分被滚动区域裁掉" width="768" height="1024" loading="lazy" />
    </a>
    <a href="/images/personal-ui-system/focus-fixed-768.png" style="display: block; flex: 1 1 260px; max-width: 384px;">
      <img src="/images/personal-ui-system/focus-fixed-768.png" alt="修复后表格自动滚动，带完整蓝色焦点圈的编辑按钮显示在操作列中" width="768" height="1024" loading="lazy" />
    </a>
  </div>
  <figcaption>浏览器检查第二轮抓到的真实缺陷（左）和修复后的结果（右）。左图是失败当场保留的截图。</figcaption>
</figure>

这里没有做像素比较基线。人工验收用的是 Windows 上的 Chrome，CI 用的是 Ubuntu 上的 Chromium，两边的字体和字形渲染不同，又没有经过人工核准的 Linux 参考图。与其建一个不可信的基线，不如用行为、焦点和几何边界的断言覆盖当前的风险。

## 只有一个使用者时，不急着发包

按最初的计划，接下来要决定分发方式。三种选项摆在一起比较：继续用固定提交的快照，做成 shadcn Registry，或者发布 npm 包。

结论是继续用快照。理由很具体：当时只有这一个独立项目在用，没有第二个，也没有指定的包名或发布目标。快照已经完成过独立检出、安装、构建和页面验收；Registry 和 npm 包各自都需要额外的维护，比如公共接口、依赖兼容范围、升级和回退的验证，而这些成本目前没有真实需求来摊薄。原计划允许把“不分发”作为完成结论，这一项就记为不需要。

项目文档把停止位置写得很直白：原计划内当前没有必须继续实现的任务。出现第二个明确的使用者或明确的发布目标时，再重新评估。

快照方式的手动成本也如实记着：每次接入都要人选技术栈和预设、挑选最小文件集、处理链接裁剪、记录哈希、接入主题和页面样式、生成自己的锁文件，再做独立检查和真实页面验收。升级和回退的流程只写了文档，没有实际演练过一次。

## 它后来走到了哪里

这篇文字的重点是那次验证，但项目没有停在验证上。v0.1.0 在 12 月初发布时已经带上了 UI Studio：一个本机的工作台，可以浏览 125 项组件和动效，其中 49 项能加入排版，还有三个可编辑的整页样板，能导出提示词、项目 JSON、预览图和 ZIP。

之后的两个版本走得更远。v0.2.0 收录了四件可以离线运行的作品，并提供按任务检索设计判断的入口。v0.3.0 的主题是“什么时候值得换一种表达”：先理解读者要完成什么，再判断该保持固定版、换一种呈现，还是交给读者一个可控的动作。

没变的几件事同样重要：没有发布公共组件包，闭合快照仍是唯一的复用方式，只有 `minimal-saas` 在有限范围内验证过。质量工作流沿用了当初的检查项，后来又加上了 UI Studio 的验收。

## 回头看

验证过程里没有统计节省了多少工时。文档里只有一句：这些收益没有被测量。

我能确定的，是顺序本身：固定来源，保证引用闭合，从全新检出独立构建，在真实页面上看到 Token 生效，把一次性检查变成可重复的，最后才讨论分发。每一步都有前一步的证据作前提。所以“不发包”不是一个保守的妥协，而是当时的证据支持的结论。
