---
title: 'Personal UI System: Proving Another Project Can Reuse It'
description: 'How do you prove a design system written for AI still works in a separate project? I built a real page, moved it into a separate project, and verified it from a clean checkout.'
slug: 'personal-ui-system-reuse-verification'
references:
  - title: 'Personal UI System repository (MIT)'
    url: 'https://github.com/0xAlchemist-cs/personal-ui-system'
  - title: 'v0.3.0 release notes'
    url: 'https://github.com/0xAlchemist-cs/personal-ui-system/releases/tag/v0.3.0'
  - title: 'UI Brief 1.0 convention'
    url: 'https://github.com/0xAlchemist-cs/personal-ui-system/blob/main/briefs/README.md'
  - title: 'Token data convention'
    url: 'https://github.com/0xAlchemist-cs/personal-ui-system/blob/main/design-system/tokens/README.md'
  - title: 'Independent project reuse strategy'
    url: 'https://github.com/0xAlchemist-cs/personal-ui-system/blob/main/docs/guides/project-reuse.md'
  - title: 'P03-T3: independent consumption and a real build'
    url: 'https://github.com/0xAlchemist-cs/personal-ui-system/blob/main/docs/records/2026-10-24-p03-t3-independent-validation.md'
  - title: 'P04-A2: browser smoke test and the focus-clipping fix'
    url: 'https://github.com/0xAlchemist-cs/personal-ui-system/blob/main/docs/records/2026-10-24-p04-a2-browser-smoke.md'
  - title: 'P04-B1: distribution decision'
    url: 'https://github.com/0xAlchemist-cs/personal-ui-system/blob/main/docs/records/2026-10-24-p04-b1-distribution-decision.md'
  - title: 'Showcase page acceptance (Gate 02)'
    url: 'https://github.com/0xAlchemist-cs/personal-ui-system/blob/main/tests/manual/showcase-v1/review.md'
---

When I ask AI to write a front-end page, I don’t want it to guess my preferences from scratch every time. So I built **Personal UI System**: a personal front-end design system written for AI to read, keeping design principles, style presets, tokens, a format for describing requirements, and review prompts as files in a repository. Before an agent touches a page, it reads those files.

It was never a component library. The repository has no implementation of shared components; the component and page templates at the top level are specifications only. I wanted to answer a more basic question first: **does a design system written in files still hold once it leaves its own repository and lands in another project?** This post records how I verified that, and why I decided not to turn it into an installable package afterwards.

I built the project together with Codex, and most of the implementation, checks, and evidence files come from those collaboration records. Every number in this post can be checked against the repository.

## Two layers of tokens, three styles on one set of names

Tokens come in two layers. The primitive layer has 68 keys whose names state the physical value, such as `color.blue.600`. The semantic layer has 47 keys that describe purpose, such as `color.accent` or `size.control`. A style preset only overrides existing semantic keys, eight per preset.

```text
color.accent → {color.blue.600} → #2563eb
```

Three presets, `minimal-saas`, `developer-editorial`, and `enterprise-data`, are built on the same semantic names and differ only in values, so component code does not need to be written three times. References must run one way: semantic points to primitive, and a preset overrides semantic. An unknown key or a circular reference makes the resolver fail.

## Describe the request in a Brief, not a brand name

Requirements go into a UI Brief: YAML for people and AI, with a JSON Schema constraining the structure. It requires the page’s goal, tech stack, information structure, the behaviour of each interaction, five kinds of state (loading, empty, error, success, disabled), and acceptance criteria to be written down. Here is the search from the member-management example:

```yaml
- id: keyword-search
  behavior: Case-insensitive local substring match on name or email; applies together with the status filter; returns to the first page when the input changes.
```

The schema only covers structure and preset combinations. It cannot tell whether a component name maps to a real component or whether an interaction description makes sense. Those still need a person.

The repository’s README warns about this in particular: “kind of like Linear” is only an aid to communication. The actual decisions come from the layout, density, semantic tokens, and state rules in the Brief. Don’t guess at a whole design from a brand name.

## Build one real page first

Finishing the knowledge base does not mean it can be put to use. The first step was to build a real page: a member-management demo built with React, Vite, and Ant Design, with filtering, sorting, pagination, and editing, plus 17 stories.

Acceptance fixed three real defects. On phones, the empty state inherited the minimum width of the wide table and overflowed the viewport. The link, placeholder, and focus colours derived from Ant Design did not have enough contrast: links went from 4.104:1 to 5.169:1, and focus from 1.700:1 to 5.169:1. With “reduce motion” turned on, the loading icon still looped forever.

The evidence left behind includes 78 unit tests, 17 checks of page interaction and layout, 9 keyboard-only journeys, 51 checks across 17 stories at three viewports, 38 contrast samples, and the browser’s native 200% zoom.

Even so, `minimal-saas` only moved from `draft` to `validated`, and its scope is stated narrowly: this member-management page, this fixed set of configuration, and the environments that were tested. The other two styles remain `draft`, and no preset is marked `approved`.

## Move it into a separate project

Next comes the question from the beginning of this post. I set up a separate repository as a pilot, with one requirement: it must not reference any path on the disk where the knowledge base lives, and it must be able to be checked out, installed, and built on its own.

Only 16 files were copied in: the licence, the development rules, the documentation and data of the chosen style, three token files, the review prompt, the token resolver, the Ant Design adapter, and two tests. They are pinned to one commit of the knowledge base and do not drift with the latest version. 11 of them are byte-identical. The other 5 were edited locally, with the changes recorded, mostly narrowing links that pointed to content which was not copied, and changing the JSON import paths in the tests to point inside the snapshot.

A manifest records the source path, source hash, and target hash of every file. A validator that depends only on the Node standard library checks that the file hashes match, that every local link opens, that no import reaches outside, and that the token reference graph is complete. The validator was exercised with 1 valid snapshot and 7 deliberately broken samples, and the results matched expectations in every case.

The real verification comes in the next step. I packed the pilot repository as a Git archive, cloned it into a fresh directory, cleared the `NODE_PATH` inherited from the environment, and installed from scratch: 113 packages, 63 theme tests passing, and exit code 0 for the type check, lint, and build. I then opened the build output in a browser at 375, 768, and 1440px and checked, item by item, that the resolved semantic values really appear on the page:

| Semantic source                      | Actual value on the page                            |
| ------------------------------------ | --------------------------------------------------- |
| `color.canvas` / `color.accent`      | Page background `#f8fafc`, primary button `#2563eb` |
| `radius.control` / `radius.panel`    | 8px controls, 12px panels                           |
| `size.control` / `size.controlTouch` | 40px buttons on desktop, 44px on touch              |
| `space.page` / `space.pageMobile`    | 32px page padding on desktop, 16px on mobile        |

The zoom test used the browser’s real 200% page zoom, not CSS zoom: the device pixel ratio went from 1.25 to 2.5, the CSS viewport width shrank from 1426 to 713, and the page reflowed vertically with no horizontal overflow.

<figure style="margin: 1.5rem 0">
  <a href="/images/personal-ui-system/consumer-pilot-desktop.png">
    <img src="/images/personal-ui-system/consumer-pilot-desktop.png" alt="The single page of the independent pilot project: on the left, a labelled form with Validate and Reset buttons; on the right, the primary colour, control radius, control height, and block spacing of the current preset" width="1440" height="1000" loading="lazy" />
  </a>
  <figcaption>The only page in the independent pilot. The values on the right are what the browser actually rendered, not what the documentation declares: primary colour #2563eb, 8px control radius, 40px control height on desktop, 44px on touch. The screenshot comes from the acceptance evidence in the repository.</figcaption>
</figure>

The pilot page is deliberately small: one labelled required input, Validate and Reset buttons, a success message that stays visible, and a disabled “Remote sync” button with the reason spelled out next to it. There is no member-management business logic here, and no requests or data lists, so the loading and empty-list states do not apply. I did not fake network requests to fill in the acceptance table.

This step left behind several real failures, all kept as they were. The first zoom check found a 404 on `/favicon.ico`. The first path scan found a global `NODE_PATH` inherited from the environment. The two-character button “重置” (Reset) was given an extra space by Ant Design, so a name assumption in the tests was wrong. The measured height of the desktop input was 39.9844px, not 40px. In the end only the height got a 0.05px tolerance. No other assertion was loosened.

## Turn one-off checks into repeatable ones

Up to this point the checks were one-offs, run in a real browser by throwaway scripts, and none of them were in CI. The next phase turned them into something that can run again and again.

The quality tool validates every Brief with a full Draft 2020-12 engine, parses the YAML, reuses the token resolver, and checks local links with a Markdown syntax tree. Given real bad input, it fails with a non-zero exit code. GitHub Actions runs it in two jobs: 39 quality tests, 78 application tests, the type check and lint, and the application and Storybook builds.

The browser checks were wired into Playwright, running 11 journeys at three viewports. The second run caught a real UI defect. At 768px, when keyboard focus moved to the Edit button at the far right of the table, only 8px of its 60px was visible: the focus ring was clipped by the scroll container of the table. The fix changed only the scroll behaviour on focus, reusing the existing 8px spacing variable to leave scroll margin. The assertion that the button must be fully visible was not relaxed.

<figure style="margin: 1.5rem 0">
  <div style="display: flex; flex-wrap: wrap; gap: 12px; justify-content: center;">
    <a href="/images/personal-ui-system/focus-clipped-768.png" style="display: block; flex: 1 1 260px; max-width: 384px;">
      <img src="/images/personal-ui-system/focus-clipped-768.png" alt="At 768px, the Edit button at the far right of the table has focus, but only a short section of its blue focus ring is visible on the left; the rest is clipped by the scroll container" width="768" height="1024" loading="lazy" />
    </a>
    <a href="/images/personal-ui-system/focus-fixed-768.png" style="display: block; flex: 1 1 260px; max-width: 384px;">
      <img src="/images/personal-ui-system/focus-fixed-768.png" alt="After the fix, the table scrolls automatically and the Edit button with a complete blue focus ring is visible in the actions column" width="768" height="1024" loading="lazy" />
    </a>
  </div>
  <figcaption>The real defect caught by the second round of browser checks (left), and the result after the fix (right). The left image is the screenshot kept from the moment the test failed.</figcaption>
</figure>

No pixel-comparison baseline was added. Manual acceptance used Chrome on Windows, while CI uses Chromium on Ubuntu. Fonts and glyph rendering differ between the two, and there was no human-approved Linux reference image. Rather than build a baseline nobody could trust, assertions on behaviour, focus, and geometric boundaries cover the current risks.

## With one user, no rush to publish a package

By the original plan, the next step was to decide how to distribute. Three options were on the table: keep using a snapshot pinned to a commit, turn it into a shadcn Registry, or publish an npm package.

The conclusion was to keep the snapshot. The reasons are specific. At the time this was the only independent project using it. There was no second one, and no package name or publish target had been chosen. The snapshot had already been through an independent checkout, install, build, and page acceptance. A Registry and an npm package would each need extra maintenance, such as a public interface, dependency compatibility ranges, and upgrade and rollback verification, and there was no real demand to spread those costs over. The original plan allowed “do not distribute” as a valid way to complete this item, so it was recorded as not needed.

The project documents state where it stopped quite plainly: there is currently nothing left in the original plan that must be implemented. When a second clear user or a clear publish target appears, it is time to re-evaluate.

The manual cost of the snapshot approach is recorded as well. Each adoption needs someone to choose the stack and preset, pick the minimal file set, trim links, record hashes, wire up the theme and page styles, generate a lock file, and then run an independent check and a real-page acceptance. The upgrade and rollback procedure is documented only; it has never been rehearsed once.

## Where the project went afterwards

This post focuses on that verification, but the project did not stop there. By v0.1.0, released in early December, it already included UI Studio: a local workbench for browsing 125 components and motion pieces, 49 of which can be added to a layout, plus three editable full-page templates that export prompts, project JSON, preview images, and ZIP files.

The two later versions went further. v0.2.0 added four works that run offline and an entry point for retrieving design decisions by task. v0.3.0 is about “when it is worth changing the representation”: first understand what the reader needs to get done, then decide whether to keep the fixed version, switch to another presentation, or hand the reader a controllable action.

A few things have not changed, and they matter just as much. No public component package has been published. The closed snapshot is still the only way to reuse the system, and only `minimal-saas` has been validated, within a limited scope. The quality workflow kept the checks from back then and later added UI Studio acceptance as well.

## Looking back

Nobody counted the hours saved during the verification. The documents contain only one sentence on this: these benefits were not measured.

What I can be sure of is the order itself: pin the source, keep references closed, build independently from a fresh checkout, see the tokens take effect on a real page, turn one-off checks into repeatable ones, and only then discuss distribution. Each step has the previous step’s evidence as its premise. So “no package” is not a timid compromise. It is the conclusion the evidence supported at the time.
