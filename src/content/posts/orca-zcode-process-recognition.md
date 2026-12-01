---
title: 'ZCode 明明在跑，Orca 为什么认不出来？一次开源调试复盘'
description: '从 Windows 终端复用报错出发，记录我如何定位 Orca 的 ZCode 进程识别问题、区分启动器与插件宿主，并把修复提交到上游。'
slug: 'orca-zcode-process-recognition'
publishedAt: '2026-12-01'
draft: false
example: false
featured: false
category: '项目实践'
tags: ['开源', 'Windows', '调试', 'AI']
relatedRepos: ['stablyai/orca']
references:
  - title: '原始问题报告：Windows 上的首次派发与终端复用（Issue #39016）'
    url: 'https://github.com/stablyai/orca/issues/39016'
  - title: 'ZCode 进程识别修复与验证记录（PR #39078）'
    url: 'https://github.com/stablyai/orca/pull/39078'
  - title: '最终合并提交 8d7ed48'
    url: 'https://github.com/stablyai/orca/commit/8d7ed488e166e20fa5ba462eebd2de75ae1f1c46'
  - title: '独立修复：接受 ZCode 的内联输入区（PR #43238）'
    url: 'https://github.com/stablyai/orca/pull/43238'
---

ZCode 就在我眼前运行，终端里的输入区也已经出现了。可当我让 Orca 把任务发给这个终端时，它却告诉我：这里没有运行可识别的 Agent。

我当时在 Windows 上用 [Orca](https://github.com/stablyai/orca) 调度编程代理，装的是第三方 npm 客户端 `zcode-app-cli`。其实还有另一个症状：如果交给 Orca 新开一个 ZCode 终端，界面也能启动，但第一条任务一直没有送进去，最终等到超时。[原始问题报告](https://github.com/stablyai/orca/issues/39016)里，我分别记录了这两种失败。

乍一看都是「任务发不进去」。但把两条路径分开后，问题就具体了：**一个环节在判断这个终端里跑的是谁，另一个环节在等待它准备好接任务。**

## 先问卡在哪一步

- **新开终端：** 界面启动了，任务却没送达，最后在 `agent_readiness` 超时。这里要查的是，Orca 怎样判断输入区已就绪。
- **复用终端：** 任务还没发出就被拒绝，报 `agent_unconfigured`。这里要查的是，Orca 怎样确认运行中的进程是 ZCode。

第二条尤其奇怪：终端可用，连 Orca 的终端信息也显示了 ZCode 身份，但复用前的检查仍然拒绝了它。界面上的身份标签与实际运行进程的识别结果，是两条不同的证据。

所以我先把「派发任务」整个拿掉，单独检查进程识别：同样是 ZCode，换一种 npm 安装方式，给识别器的命令行变了什么？旧版识别规则能认出官方 `@zcode/cli` 的入口，却没有认出 `zcode-app-cli` 的实际运行入口。这样，终端复用失败就有了一个不依赖模型回复、不必等超时也能验证的原因。

## 进程名相同，角色却不同

Windows 上，这些 Node 程序的进程名都可能是 `node.exe`。Orca 需要看命令行里的脚本路径和参数，才能知道它正在运行什么。把当时的进程关系简化一下，大概是这样：

```text
bin/zcode.js  ← 启动器
└─ vendor/zcode.cjs  ← 交互终端
   └─ zcode.cjs __zcode-plugin-host
```

第三行很容易误判：插件宿主也能用 ZCode 的入口脚本启动，但它负责给插件提供后台服务，并不是等着接收 Orca 任务的交互终端。只看脚本名，真实终端和后台助手就会被算成同一种进程。

这也是为什么「把更多路径加进识别表」只能解决一半。既得补上漏掉的交互进程，也得排除那些看起来像 ZCode、实际承担其他职责的进程。

## 为什么最后只认运行时，不认启动器

我最初的提案想同时识别启动器和运行时，再把插件宿主排除出去。上游收敛后，[合并版](https://github.com/stablyai/orca/commit/8d7ed488e166e20fa5ba462eebd2de75ae1f1c46)只把 `zcode-app-cli` 的 `vendor/` 入口纳入现有识别规则。理由比「启动器只负责启动」更具体：启动器与运行时在同一个进程组里，如果两者都被算作 ZCode，Orca 就无法可靠地判断状态钩子归属于哪个进程。漏认一个入口可以补，但多认一个会改变后续判断。

补丁也保留了插件宿主的排除规则：对通过 Node 入口识别为 ZCode 的进程，如果脚本后紧跟 `__zcode-plugin-host`，就排除它。这条规则适用于两种 npm 发行方式，而不是只针对我遇到的那一个包。

最终改动沿用了 Orca 原有的识别表和命令行解析器。新增的两条判断各有职责：**依据包路径认出运行时，再依据参数识别它是不是在充当插件宿主。**

## 验证到哪里，结论就写到哪里

[合并版 PR 的验证记录](https://github.com/stablyai/orca/pull/39078#testing)列了 18 个探针用例：包括带空格和引号的 Windows 路径、不同安装布局、两种发行方式的插件宿主，以及从进程树中选择前台进程。基线有 9 个用例失败，补丁版本 18 个全部通过。验证是在 macOS 上使用 Windows 命令行样本做的，覆盖的是识别逻辑；没有用真实 Windows 安装重跑完整的任务派发流程。

首次派发的就绪超时也没有被算进这个补丁。[另一条上游 PR](https://github.com/stablyai/orca/pull/43238)单独处理了这一发行版的内联输入区识别。理解这两个环节的差别，才能看懂为什么一台机器上会同时出现两种报错，以及为什么一次小改动不该承诺全链路恢复。

我提交的 [PR #39078](https://github.com/stablyai/orca/pull/39078) 在 **2026 年 11 月 27 日**合入上游 `main`。最终提交保留了我提出的插件宿主排除逻辑，由我和维护者 `nwparker` 共同署名。这个过程里，AI 协助了排查和文档整理；文章里的现象、代码与验证范围可以沿着 Issue 和 PR 分别核对。

这次最值得记下的做法，是碰到「任务发不出去」时，不要先把超时时间调长。先看是**认不出进程**，还是**认出来了却一直等不到就绪**。前者可以拿一条命令行单独验证；后者才需要回到真实的终端交互。把失败拆到能独立验证的程度，修复范围往往也就清楚了。
