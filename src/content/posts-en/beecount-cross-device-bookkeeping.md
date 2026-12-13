---
title: 'BeeCount: One Ledger on Android, iPhone, and the Web'
description: 'A recommendation for BeeCount and notes from a Linux self-hosting setup: how the mobile apps and a desktop browser connect to the same ledger.'
slug: 'beecount-cross-device-bookkeeping'
references:
  - title: 'Official BeeCount introduction'
    url: 'https://count.beejz.com/en/docs/intro/'
  - title: 'Mobile installation guide'
    url: 'https://count.beejz.com/en/docs/getting-started/installation/'
  - title: 'BeeCount Cloud deployment, mobile setup, and licensing'
    url: 'https://github.com/TNT-Likely/BeeCount-Cloud'
---

I want bookkeeping to be simple: record an expense on whichever phone I have with me, then sort things out at my desk. I use both a Xiaomi phone and an iPhone, though, and I don’t want to keep a separate ledger in each ecosystem.

That’s why I tried [BeeCount](https://count.beejz.com/), an open-source personal bookkeeping app that works locally on a single phone. To bring Android, iOS, and a desktop browser together, you can add your own [BeeCount Cloud](https://github.com/TNT-Likely/BeeCount-Cloud) server. The appeal isn’t having three clients. **It’s being able to use each device where it works best, with the same ledger behind all of them.**

## Where each device fits

- **Xiaomi or another Android phone:** Record income and expenses on the go, with categories or tags for context. Get an official APK from [GitHub Releases](https://github.com/TNT-Likely/BeeCount/releases/latest), or follow the [installation guide](https://count.beejz.com/en/docs/getting-started/installation/) for Google Play.
- **iPhone or iPad:** Use the native app. App Store availability varies by region; the [installation guide](https://count.beejz.com/en/docs/getting-started/installation/) lists TestFlight and current requirements if the store isn’t an option.
- **Desktop browser:** Open your BeeCount Cloud instance to review and organize entries on a larger screen. The web UI comes with the server; there’s no separate Windows or macOS installer to find.

If you only need one phone, start in local mode. You can try the ledger, account, category, and budgeting features before deciding whether running a server is worthwhile.

## Three clients, one service

The BeeCount Cloud container bundles the sync service and the web UI. The browser opens that web UI. In the mobile apps, select BeeCount Cloud as the cloud service, enter **the same reachable server address**, and sign in to the same BeeCount account. Open the same test ledger on each device to check the setup.

```text
Android app ────┐
iPhone app ─────┼── BeeCount Cloud (your Linux server)
Desktop browser ┘             └── persistent ledger data
```

Here, cross-device means **Android, iOS, and the Web UI bundled with BeeCount Cloud**. It doesn’t mean the web UI can be attached to a ledger using iCloud, WebDAV, or another sync backend. Sharing a ledger with other people is a separate setup with invitations and permissions.

## The trap I hit: a local URL is local to that device

I deployed BeeCount Cloud on a Linux server and used private HTTPS access, without exposing a public endpoint. On the PC I also tried a local SSH port forward: the browser connected to `127.0.0.1`, but the request and the ledger still lived on the server side.

**Don’t paste that loopback address into the iPhone app.** `127.0.0.1` means the device you’re on. The phone has to join the private network and use the server’s HTTPS address that it can actually reach. Logging in to BeeCount is a separate step from connecting the phone to that network.

I verified the server and the PC access path. The iPhone hadn’t joined the private network during troubleshooting, so I don’t count three-way sync as a tested result. I’d use this short check after deployment:

1. Back up any existing mobile ledgers first. The [upstream instructions](https://count.beejz.com/en/docs/cloud-sync/beecount-cloud/) note that the first sync can push existing local data to the server.
2. Open the server address in a mobile browser to check that the login screen loads. Then sign in on both apps and enable sync.
3. Enter a fictional expense on Android and look for it on the iPhone and the web. Edit its note on the iPhone or in the browser, then check that the change reaches Android too.

## Who I’d recommend it to

BeeCount is worth trying if you use Android and iPhone, want mobile entry and desktop review, and already have a Linux server or are happy to maintain one. **Start with a local ledger to see whether you like entering transactions. Add Cloud when you actually need cross-device sync.**

Self-hosting puts the service, access, and backups in your hands. It also means you maintain them. The app is free and open source; upstream describes personal self-hosting of BeeCount Cloud as free, with different terms for commercial use. Check the [server license](https://github.com/TNT-Likely/BeeCount-Cloud/blob/main/LICENSE) for details. Server, domain, and hosting costs depend on how you run it.

**Get started:** [BeeCount website](https://count.beejz.com/en/) · [iOS and Android installation](https://count.beejz.com/en/docs/getting-started/installation/) · [Self-host BeeCount Cloud](https://github.com/TNT-Likely/BeeCount-Cloud).
