---
slug: design-a-static-blog
title: Build a Knowledge Garden Starting With One Markdown File
description: A layout example showing how content models, static generation, and
  a release workflow can connect notes in a small blog.
references:
  - title: Astro content collections
    url: https://docs.astro.build/en/guides/content-collections/
---

> **Example:** This article is for local review of layout, contents, and code styling. It does not describe the author’s experience and is excluded from production.

Once a problem is solved, it is easy to forget how you worked through it. A record lets you start somewhere other than zero the next time it comes up.

This example connects posts, projects, and topics so notes can be found again.

## Save the content first

Markdown lets you keep headings, paragraphs, lists, and code in plain text without deciding how the page will look. A static site generator deals with rendering.

A post can carry a little metadata:

```yaml
title: 'A real engineering note'
description: 'Say what the post solves and what the reader can learn.'
slug: 'a-real-technical-note'
publishedAt: '2026-10-18'
category: '工程实践'
tags: ['TypeScript']
draft: true
```

`draft: true` means the article isn’t ready to publish. Writing can take its time; publication needs a clear boundary.

## Connect the notes

### Categories and tags have different jobs

A category offers a broad starting point, such as Engineering or Life & Reflections. A tag signals a more specific connection, such as Astro, TypeScript, or reading.

There is no need to define every subject on day one. Write first and let the topics grow out of what is already there.

### Link posts and projects in both directions

An article can explain why a project works a certain way; the repository preserves code people can check. Link them through the content model instead of copying project code into the blog.

## Make the release repeatable

```ts
type Note = {
  title: string;
  draft: boolean;
};

const readyToPublish = (note: Note) => !note.draft;
```

Code should be readable and easy to copy. Content checks, builds, and link checks catch problems you can identify before release.

| Stage              | What to check                                 |
| ------------------ | --------------------------------------------- |
| Content validation | Required fields, dates, and stable URLs       |
| Build              | Repeatable static generation                  |
| Output audit       | Metadata, internal links, and draft isolation |

## Leave a trail for your future self

A note need not cover everything. A clear problem, the attempts you made, the result, and sources someone can check are often more useful than the appearance of completeness.

Start with one small question and connect what you learn as you go.
