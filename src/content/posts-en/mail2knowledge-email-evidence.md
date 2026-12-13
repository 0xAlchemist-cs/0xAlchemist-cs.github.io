---
title: 'From Foxmail to a Knowledge Base That Cites Its Evidence'
description: 'How Mail2Knowledge keeps original messages, extracts knowledge in layers, and uses citations to distinguish plans, actions, and confirmations.'
slug: 'mail2knowledge-email-evidence'
---

An email says, “We plan to ship on Friday.” Months later you ask an AI system, “Did this order ship on Friday?” If it reads a plan as a completed action, a polished answer only makes the mistake easier to believe.

That is the problem I wanted **Mail2Knowledge** to address. It starts with mail exported from Foxmail, organizes scattered correspondence into searchable, reusable knowledge, and points back to the original messages when you ask about a specific fact. **A summary can compress the information. It shouldn’t erase the evidence.**

## Keep the original separate from the cleanup

The input is a set of `.eml` files the user exports. The importer scans the export folder, parses the message format, detects text encoding, converts HTML to Markdown, and tries to strip repeated quotations, signatures, and disclaimers. A byte-identical export can be skipped. Extraction runs through a local queue so a failed job can be retried without working through the whole mailbox again.

Cleaned text goes into separate fields. It doesn’t overwrite the original body stored in the database or change the Foxmail mail directory. **Clean text is good for finding a message; the original preserves the context for checking it.** A quoted old price need not keep taking up search results, but you may still need to see exactly how it was quoted when there is a dispute.

Attachments are handled by type. The system can extract text from common documents and record executables and macro-enabled documents without running them. An instruction inside an email or attachment is still input, not an instruction for the system to follow.

## Four layers answer four different questions

| Layer                | What it organizes                                    | What it helps answer                 |
| -------------------- | ---------------------------------------------------- | ------------------------------------ |
| L1 · Message         | Facts, decisions, and next steps in one email        | What does this message say?          |
| L2 · Thread          | Changes to conditions and conclusions across replies | What did we eventually decide?       |
| L3 · Across messages | Recurring practices and disagreements                | How have similar cases been handled? |
| L4 · Playbook        | Reusable knowledge grouped by topic                  | What should I check next time?       |

Extracted items can carry source messages, evidence quotes, an information type, and a confidence field. Confidence is a system estimate, not independent verification. If the source messages disagree, keep that disagreement available for review.

The extraction layers and question answering serve different jobs. A playbook might tell me to check for updated paperwork after a schedule change. It cannot show that a particular shipment left. For that, I need the messages about the shipment itself.

## What a careful answer looks like with three fictional emails

I wrote these examples for the article. They are not real correspondence or a screenshot of model output.

| Date  | Example excerpt                                             | What it supports      |
| ----- | ----------------------------------------------------------- | --------------------- |
| Dec 1 | Order M2K-DEMO-01 is scheduled to ship on Dec 4.            | A plan, not dispatch. |
| Dec 4 | We handed the order to the carrier today. Receipt attached. | Recorded handoff.     |
| Dec 7 | The recipient confirmed delivery.                           | Confirmed receipt.    |

Now ask: **“As of December 4, had it shipped, and had the recipient received it?”**

A checkable answer would be: **The December 4 email records handoff to the carrier. No delivery confirmation had been found as of that date. The December 7 confirmation came after the cutoff.** A message received later should not retroactively turn an earlier unknown into a confirmed status.

Mail2Knowledge combines SQLite FTS5 full-text search with vector similarity and fuses the rankings. The first helps when you have an exact order number; the second helps when a question describes the same event in different words. Answers use retrieved passages and return citations. In practice, a distinct reference number and a full cutoff date are a better starting point than “what happened with that order?” **Even with a citation, check what it establishes: a plan, an action, or someone’s confirmation.**

## Local models and external providers have different data boundaries

The console is designed for use on the local machine. Extraction and embeddings can run through a local Ollama endpoint, or a compatible external API can be configured. With local inference the model requests stay on the machine. With an external provider the text or passages used for a task can be sent to the configured endpoint. A web console running on localhost doesn’t make every model request local.

Before using work messages, I’d try a few synthetic emails. Check that identifiers aren’t confused, that dates are read correctly, and that missing evidence produces an honest “not confirmed.” Exports, attachments, databases, and extracted knowledge deserve the same care as the source mail.

This complements [my Douyin-to-Obsidian project](/en/blog/douyin-vault-skill-introduction/). Video notes need a way back into **review**; an email knowledge base needs a way back into **verification**. The useful result isn’t a summary of every message. It’s being able to return later and see why a claim can be confirmed, and where the evidence still stops.
