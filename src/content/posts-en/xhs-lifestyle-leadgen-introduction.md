---
slug: xhs-lifestyle-leadgen-introduction
title: What Should I Post Next? A Skill for Xiaohongshu
description: A Xiaohongshu planning Skill that connects real source material,
  content tiers, publishing decisions, and review of reader response.
references:
  - title: Project introduction and usage
    url: https://github.com/0xAlchemist-cs/xhs-lifestyle-leadgen/blob/20e9a63b13ae5e569a2473a8b8d0ff7471db9b66/README.md
  - title: Skill workflow
    url: https://github.com/0xAlchemist-cs/xhs-lifestyle-leadgen/blob/20e9a63b13ae5e569a2473a8b8d0ff7471db9b66/SKILL.md
  - title: Content tiers and publication rules
    url: https://github.com/0xAlchemist-cs/xhs-lifestyle-leadgen/blob/20e9a63b13ae5e569a2473a8b8d0ff7471db9b66/references/decision-rules.md
  - title: Research workflow
    url: https://github.com/0xAlchemist-cs/xhs-lifestyle-leadgen/blob/20e9a63b13ae5e569a2473a8b8d0ff7471db9b66/references/research-workflow.md
  - title: Recording and reviewing results
    url: https://github.com/0xAlchemist-cs/xhs-lifestyle-leadgen/blob/20e9a63b13ae5e569a2473a8b8d0ff7471db9b66/references/data-review.md
---

Getting AI to draft a Xiaohongshu post is easy. The harder part comes next: is this the right time for it? Is it too similar to the last few? Do I have firsthand material, and what can I offer when someone asks for details?

I put those decisions into [xhs-lifestyle-leadgen](https://github.com/0xAlchemist-cs/xhs-lifestyle-leadgen), an Agent Skill that connects account positioning, research, content tiers, editorial decisions, and review. It is for personal accounts that want to keep their own voice while reaching readers with specific needs.

Travel is the main example in the repository. The project provides a method and references; execution depends on the Agent, the available browser tools, and the user’s real material.

## Start with what you can honestly write

If you didn’t experience it, write as someone comparing sources. If the cost, setting, or experience isn’t supplied, leave a slot to fill. Researching a route lets you explain your comparison; it does not let you write “the last time I took this route.” AI’s ability to supply details needs limits here.

Start with an interview about the account’s interests, real experiences, material that can be shared, and things to keep private.

```text
Position and source boundaries → research → content pool
→ recommend the next post → draft after approval
→ record response → adjust the pool
```

That matters more than ten promising headlines. The Agent needs to learn what this person can write, rather than forcing the same copy on everyone.

## Give different kinds of posts different jobs

| Pool              | Reader question                         | Travel example                    |
| ----------------- | --------------------------------------- | --------------------------------- |
| A: everyday life  | What’s been going on in your life?      | A real weekend, work, or hobbies  |
| B · L1: interest  | Why are you curious about it?           | Somewhere you want to go          |
| B · L2: research  | What did you find and compare?          | Routes, transport, or preparation |
| B · L3: decisions | What matters for this budget or choice? | Trade-offs between travel options |

These are format examples, not a substitute for source material. The Skill looks back over ten posts and spaces out high-intent entries so that prices and inquiries don’t crowd everything else. The suggested mix and intervals are starting points to adjust from feedback. A quiet life post can still do its job; a decision post must give readers something they can act on.

## Look at what came before the next draft

When asked for the next post, the Agent looks at the recent mix, repeated topics, profile density, available data, and which readers need help now. It returns one recommendation with reasons, a topic, a title direction, and the audience it expects. It writes after the user approves.

If the last two posts both compared travel plans and there is nothing new to share, pick a real everyday subject. If comments keep raising a specific budget question, it might deserve its own answer. Let the recent history change your next choice instead of restarting every chat from a list of potentially viral topics.

## Research the question; then see if the answer helped

The research notes compare real posts and comments. Likes, saves, and questions tell you different things. Instead of imitating a popular post, look for a repeated concrete question you can actually answer.

When you lack in-app data, say where the evidence comes from. The Skill relies on authorized account access and browser capabilities; the repository is not a standalone data collection service. After publishing, log views, saves, comments, follows, and inquiries across a group of posts. Which ideas were useful? What questions became more specific? What should come next?

The repository includes platform and numeric heuristics. Here they are inputs for choices and observations, not proof that an account will grow. Readers should get useful answers and a real service when relevant, with commercial relationships explained clearly.

## Respond to the actual question

Answer only what you can answer, without bulk DMs, repeated comments, or invented experience. Offer a decision criterion, mention a missing detail, or say you haven’t tried it. An answer needn’t turn into an inquiry. If someone does need extra help, first check whether you can deliver it; otherwise, stay with the information you can provide.

## Try it with context

Put the repository in the Agent’s Skills directory and start with something like:

> I want to record my life and share travel research. First ask about my real experiences, usable material, and publishing boundaries. Then build a content pool. When you recommend the next post, explain why it fits now and wait before drafting.

The current `SKILL.md` points to a separate content-pool file that isn’t present in the checked version. Use `references/decision-rules.md` for the tiers and decisions.

What I want to keep is the reasoning behind each choice: why write it now, what supports it, whose question it answers, and what happened afterward. Once the next draft can build on those answers, the Agent can help without taking over the voice or the direction.
