---
title: '蜜蜂记账 BeeCount：在小米、iPhone 和电脑上用同一本账'
description: '推荐开源记账应用 BeeCount，并结合一次 Linux 自托管记录，说明手机 App、电脑浏览器和 BeeCount Cloud 怎么连在一起。'
slug: 'beecount-cross-device-bookkeeping'
publishedAt: '2026-12-05'
draft: false
example: false
featured: true
category: '项目实践'
tags: ['记账', '自托管', '跨平台', '开源']
relatedRepos: ['TNT-Likely/BeeCount', 'TNT-Likely/BeeCount-Cloud']
references:
  - title: '蜜蜂记账官网与功能介绍'
    url: 'https://count.beejz.com/docs/intro/'
  - title: '移动端安装指南'
    url: 'https://count.beejz.com/docs/getting-started/installation/'
  - title: 'BeeCount Cloud 上游部署、移动端接入和许可说明'
    url: 'https://github.com/TNT-Likely/BeeCount-Cloud'
---

我想要的记账工具很简单：出门时用手边的手机记一笔，回到电脑前能接着整理。麻烦在于，我手边既有小米，也有 iPhone。它们不在同一个生态里，我又不想在两台设备上各维护一份账。

这次我试了 [蜜蜂记账 BeeCount](https://count.beejz.com/)。它是一个开源的个人记账 App，可以先单机使用；想把 Android、iOS 和电脑浏览器连到一起，再加一套自托管的 [BeeCount Cloud](https://github.com/TNT-Likely/BeeCount-Cloud)。最吸引我的不是多装一个客户端，而是**每个端都有各自顺手的用法，背后却可以是同一本账。**

## 哪个设备适合做什么

- **小米等 Android 手机：** 随手记收入和支出，用分类或标签留下用途。可以从 [项目 Releases](https://github.com/TNT-Likely/BeeCount/releases/latest) 找官方 APK，或按 [安装指南](https://count.beejz.com/docs/getting-started/installation/) 选择 Google Play。
- **iPhone / iPad：** 使用原生 App。App Store 的可用性取决于地区；若商店没有提供，可以从 [官方安装指南](https://count.beejz.com/docs/getting-started/installation/) 找 TestFlight 入口和当期要求。
- **电脑浏览器：** 打开自己部署的 BeeCount Cloud 网页，适合在大屏上核对和整理。它是服务端自带的 Web 界面，不需要再找一个独立的 Windows 或 macOS 安装包。

只用一台手机、不需要同步时，先试 App 的本地模式就够了。多账本、账户、分类与预算都可以先按自己的习惯用起来，再决定是否值得维护一个服务器。

## 三个入口，连向同一个服务

BeeCount Cloud 的容器把同步服务和 Web 界面放在一起，可以部署在已有的 Linux 服务器上。电脑访问这个服务的网页；两个手机 App 在云服务设置里选择 BeeCount Cloud，填写**同一个可达的服务地址**并使用同一个 BeeCount 账号。验证时在各端打开同一个测试账本。

```text
小米 App ──┐
iPhone App ├── BeeCount Cloud（你的 Linux 服务器）
电脑浏览器 ┘             └── 持久化账本数据
```

这里的「多端」是 **Android + iOS + Cloud 自带的 Web**，不是三个独立数据库，也不意味着把 WebDAV、iCloud 或其他同步方式的账本接进同一套 Web 界面。全家共记还涉及共享账本邀请与权限，是另一种用法。

## 我这次踩的坑：本机能打开，不等于手机能访问

这次我把 BeeCount Cloud 部署在自己的 Linux 服务器上，通过私网提供 HTTPS 访问，没有开放公网入口。电脑还用过一个 SSH 本地转发：浏览器访问 `127.0.0.1`，请求再被转到服务器。看起来像「本机的网页」，实际处理请求和保存账本的仍然是服务器。

**这个本地地址不能抄到 iPhone。** 每台设备的 `127.0.0.1` 都只指向自己；手机必须先接入同一个私网，再用手机实际能访问到的服务器 HTTPS 地址。随后还要在 App 里完成 BeeCount 登录，这是与私网连接分开的第二步。

我的服务端和电脑入口已经验证。排查时 iPhone 还没接入私网，因此没有把小米、iPhone、网页之间的双向同步写成实测结果。下面这套短验收适合部署后自己做：

1. 先备份两台手机上已有的账本。根据[上游说明](https://count.beejz.com/docs/cloud-sync/beecount-cloud/)，首次同步会把本地已有数据推送到服务端。
2. 用手机浏览器打开服务地址，确认能显示登录页；再到两台 App 里登录同一个账号并启用同步。
3. 在小米上的测试账本记一笔虚构支出，确认 iPhone 和电脑能看到。再从 iPhone 或网页修改备注，回到小米核对，确认两个方向都走通。

## 我会推荐给谁

如果你同时用 Android 和 iPhone，希望手机负责快速录入、电脑负责整理，又已有 Linux 服务器或愿意维护它，BeeCount 值得试。**先用本地账本确认自己喜欢它的录入体验，再为确实需要的多端同步部署 Cloud。**

自托管把服务、访问方式和备份交给你，也意味着这些事需要自己维护。应用开源免费；BeeCount Cloud 上游说明个人自托管免费，商业使用须另看[服务端许可](https://github.com/TNT-Likely/BeeCount-Cloud/blob/main/LICENSE)。服务器、域名或托管等费用取决于你选择的方案。

**想开始：** [官网](https://count.beejz.com/) · [iOS 与 Android 安装指南](https://count.beejz.com/docs/getting-started/installation/) · [BeeCount Cloud 自托管](https://github.com/TNT-Likely/BeeCount-Cloud)。
