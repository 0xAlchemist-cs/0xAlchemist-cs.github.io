---
title: 'Never Invent: The Rules Behind an Overseas Lead Finder'
description: 'An Agent Skill for finding overseas buyers with evidence attached: three run modes, graded evidence, labelled guesses, formula-driven stats. Tested on three leads only.'
slug: 'overseas-lead-finder-skill'
references:
  - title: 'OWASP Cheat Sheet: SSRF Prevention'
    url: 'https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html'
  - title: 'Python documentation: unicodedata'
    url: 'https://docs.python.org/3/library/unicodedata.html'
  - title: 'openpyxl documentation'
    url: 'https://openpyxl.readthedocs.io/en/stable/'
---

Handing overseas customer research to a model has one failure mode that matters more than finding nothing: a list that merely looks plausible. A company name one letter off, an email guessed from a common pattern, a phone number pasted into the WhatsApp column. Once that list is handed over, nobody can tell which cell was looked up and which was guessed.

I built the task into an Agent Skill called overseas-lead-finder. It takes a product name, an HS code, target countries and customer types, and produces an Excel list of customers with evidence attached. The point of it is not search technique. It is a handful of constraints written into the rules. This post covers where each constraint landed, and which ones are still only on paper.

To be clear about the current state: the whole pipeline has only ever run on three hand-written test leads. It has not run a real lead-finding job.

## Count the keys first

Six external APIs each have a job: trade bills of lading (ImportGenius), company profiles and decision makers (Apollo), email discovery and verification (Hunter), local businesses (Google Places), and two search APIs (Serper and Brave). Before anything runs, a script counts how many keys are configured. Five or more means API mode, one to four means HYBRID, and none means NO_API. On my machine, with no keys configured, the result was NO_API, 0 available out of 6.

The rules say that an unconfigured API must return `unavailable` and must not crash the run. A failed call is retried once, then a degraded event is recorded and the flow moves to another channel. The first half is in the code: an adapter without a key returns `{"status": "unavailable"}`, and the request function catches every exception, tries at most twice and then returns `error`. Recording the degraded event is left to the agent. No script is responsible for it.

The three modes differ in channels, not in standards. NO_API uses public channels only: government company registers, industry associations and trade-show exhibitor lists, maps, and the dealer pages on brand websites. No lead is marked verified. API mode uses paid APIs for bulk discovery. HYBRID discovers through APIs and cross-checks on public web pages.

## Three levels of evidence

- **E1, direct evidence**: government registers, customs bills of lading, storefront pages, the company's own site. It can support claims that a company exists, what it does and how to contact it.
- **E2, indirect evidence**: search snippets, aggregator caches, third-party directories. These are leads only, and they need E1 to confirm them.
- **E3, inference**: emails guessed from a format, matches based on a similar name. These must be labelled explicitly and never count as verified.

Every piece of evidence is a record: the claim, the source URL, when it was accessed, its level and how it was obtained.

There are three red lines:

1. Never invent companies, contacts, emails, WhatsApp numbers, sales or purchase records. A search snippet is a lead. Key facts must trace back to the original source.
2. An email guessed from a format must be labelled "format guess / unverified". An ordinary phone number must not be treated as WhatsApp unless the page itself says so.
3. API keys are read from environment variables only, and are never written into code, examples or tests.

Sales and purchase volumes may only be quoted verbatim from the source, with its URL. No conversion, no estimation. A field that cannot be verified stays empty, with "cannot be confirmed from public channels" in the notes, rather than a guessed value.

These three lines are the core of the Skill, and all three are written for the agent. No script checks them. They depend on the model following the rules.

## The pipeline

<figure style="margin: 1.5rem 0">
  <a href="/images/overseas-lead-finder/pipeline.png">
    <img src="/images/overseas-lead-finder/pipeline.png" alt="Flow chart with eight steps. detect_mode hands over the run mode, build_search_matrix the queries, the search step leads with sources, normalize_company the fingerprints, deduplicate_leads the de-duplicated list, score_leads the scores and grades, export_workbook the finished queries, and the last box is progress.json" width="1600" height="1188" loading="lazy" />
  </a>
  <figcaption>Eight steps. The labels on the arrows are what each step hands to the next.</figcaption>
</figure>

**Search matrix.** Product, country, customer type and channel template are crossed. This step is a script. Each of the six customer types has two or three search templates, and each country adds three general channel templates. One country with all six types gives 16 queries, and three countries give 48. When APIs are available, each country adds two more API queries. The script also sets a query budget: three times the target lead count or half the number of queries, whichever is larger.

**Search.** The agent runs this step. The rules define when to stop. After two pages in a row with no new company, a query ends. After five restricted responses in a row on one channel, it is recorded as blocked and the channel changes. When the target count is reached or the matrix is exhausted, the job ends.

**Normalisation.** Legal suffixes, case and punctuation are stripped to produce a fingerprint. In the test data, "ACME Stone Imports GmbH & Co. KG" and "Acme Stone Imports GmbH" produce the same fingerprint. One country written as DE and the other as de also counts as one company.

**De-duplication.** Fingerprint plus country is the key, and an identical domain merges as well. Three test leads became two, and the evidence of the merged lead was folded into the surviving record.

**Scoring.** Five dimensions, 100 points in total.

<div style="overflow-x: auto">
  <table style="display: table; width: 100%; min-width: 440px; overflow-wrap: normal">
    <thead>
      <tr>
        <th>Dimension</th>
        <th>Points</th>
        <th>Full marks require</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>Company authenticity</td>
        <td>0–25</td>
        <td>E1 evidence</td>
      </tr>
      <tr>
        <td>Purchase relevance</td>
        <td>0–25</td>
        <td>the target product in customs records</td>
      </tr>
      <tr>
        <td>Decision-maker access</td>
        <td>0–20</td>
        <td>name, title and contact details</td>
      </tr>
      <tr>
        <td>Channel quality</td>
        <td>0–15</td>
        <td>a verified email</td>
      </tr>
      <tr>
        <td>Activity</td>
        <td>0–15</td>
        <td>records within 12 months</td>
      </tr>
    </tbody>
  </table>
</div>

80 and above is an A, 60 to 79 a B, 40 to 59 a C, and anything lower a D. Evidence that a company has been deregistered drops it straight to D.

On the test leads, one company scored 86, an A, and the other 73, a B. Both had full marks for authenticity. The difference was purchase relevance and email status. The A's email was a format guess and earned 8 points for that. The B's email was verified and earned 15, but its business is only loosely related to the product.

**Export.** The workbook always has six sheets: leads, contacts, purchase records, evidence sources, search log, and notes and statistics. The first five freeze the header row and enable filtering. The statistics sheet holds 12 formulas. The lead count, the number of A grades and the number of verified emails are all computed. Whoever reads the sheet can click a cell and see how the number was produced.

**Resuming.** Finished queries go into `progress.json`. When the matrix is generated again with the resume flag, those queries are skipped.

## Keys and network egress

Every adapter shares one base class, and this part is enforced by code:

- HTTPS only, and the host must be on a fixed list of six API hosts.
- The resolved address must not be private, loopback, link-local, reserved or multicast.
- Redirects are not followed.
- The timeout is 20 seconds, with one retry.
- A key in any output shows only its last four characters.

There is also a self-check script at the project root. It verifies that 23 required files exist, that the SKILL.md header fields are present, that every script compiles, that no long string looks like a key, and that the base class reads keys from environment variables. I ran it before writing this post, and it passed.

## Gaps between the rules and the code

While writing this post I compared the rule documents against the scripts line by line. A few things do not match:

- **Inferred evidence does score.** The scoring rules say E3 counts towards no dimension. In the script, a company with only E3 evidence gets 4 points for authenticity, and evidence with no level is treated as E3.
- **The resolved address is not pinned.** The docstring at the top of the base class says validation and the request use the same resolution result. In fact the address returned by the validation function is never passed to the request, so a gap remains between the two lookups. The OWASP SSRF cheat sheet warns about exactly this: checking the DNS answer separately does not prevent rebinding, and the HTTP client must connect only to the validated address.
- **Normalisation is English-only.** The noise words removed are trading, group, holding and the like. I tried two made-up names that differ by one word, one with Trading and one with the German Handels. The fingerprints differ, so they would not be merged.
- **The channel table needs a human.** In the per-country list of public channels, I spot-checked a German register name and a US trade show that I could not trace to any source. Rules can constrain the lead-finding process. They cannot constrain the rule documents themselves.

## What it has not shown

- **It has not run a real job.** The output directory holds three test leads and their intermediate results, with contacts named "TEST Person" and evidence addresses that are mostly example.com. Real captchas, login walls and rate limits have not been encountered even once.
- **The core red lines are voluntary.** Evidence grading, the WhatsApp label and the stop conditions are written for the agent, and nothing in the code enforces them.
- **The results are unknown.** Whether it can find customers has no answer yet.

## Summary

What actually works in this Skill is that "which cell was looked up and which was guessed" became a question every row has to answer. Evidence levels, email verification status and formula-driven statistics all exist so that the person reading the sheet can judge for themselves.

It also shows something else. However strict the rules are, they remain requirements. Whether the rules and the code agree, and whether the rule documents themselves are reliable, still has to be checked by a person, line by line.
