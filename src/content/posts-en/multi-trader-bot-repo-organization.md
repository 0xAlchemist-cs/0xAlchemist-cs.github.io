---
title: 'Twelve Traders, One Repo: Sort Out Ownership, Then Move Code'
description: 'A one-day cleanup that touched no trading logic: walking 146,010 files, classifying 4,137 tracked files one by one, archiving a second Git repo, and moving exactly one function.'
slug: 'multi-trader-bot-repo-organization'
references:
  - title: 'Git documentation: git-worktree'
    url: 'https://git-scm.com/docs/git-worktree'
  - title: 'Git documentation: git-bundle'
    url: 'https://git-scm.com/docs/git-bundle'
  - title: 'Git documentation: git-merge'
    url: 'https://git-scm.com/docs/git-merge'
  - title: 'Python documentation: ast'
    url: 'https://docs.python.org/3/library/ast.html'
---

I maintain a copy-trading bot project. A dozen traders each have their own signal parsing and strategy, while order execution, the database, risk controls and recovery are shared. By mid-October it looked like this: 118 modified tracked files and 82 deleted ones in the main directory, more than nineteen thousand untracked files, a second Git repository hiding inside the main source directory, and shared infrastructure mixed with trader entry points in the same five files.

On 14 October I spent a day cleaning it up. No trading logic changed that day, and nothing was deployed. Three other things happened instead: working out who owned every file, putting version control in order, and then moving exactly one function. This post records what was done, and what was deliberately left undone at each step.

## Step one: walk the tree and change nothing

The cleanup started with a full traversal under one rule: read only. Nothing was moved, deleted or rewritten. Not source, tests, tools, data or evidence.

The traversal started from a known commit and recorded 146,010 files in 8,917 directories, about 16 GiB. That number cannot be taken at face value: 49,656 of the files belonged to twelve worktree checkouts and 6,245 to Git metadata. The 90,099 files in the main project scope were a mix of caches, external reference repositories and temporary exports.

What mattered was the 4,137 files Git actually tracked. Each one became a row in a classification table with a category, an owner, the basis for the check and a suggested grouping. 315 Python files were read in full and parsed into syntax trees, recording hashes, imports and top-level definitions, with no parse failures.

<figure style="margin: 1.5rem 0">
  <a href="/images/trader-repo-organization/tracked-files.png">
    <img src="/images/trader-repo-organization/tracked-files.png" alt="Horizontal bar chart of the 4,137 tracked files: historical evidence 3,588 (87%), documents 202, tests 104, source 103, tools 102, other 38" width="1600" height="868" loading="lazy" />
  </a>
  <figcaption>The 4,137 tracked files by category. The numbers come from the classification table produced on the day of the cleanup.</figcaption>
</figure>

- Historical evidence, 3,588 files or 87%: snapshots and old candidate copies left behind by earlier verification runs.
- Source, 103 files: 22 shared infrastructure, 62 trader-specific, 9 in the shared strategy layer, 5 mixed files, 3 modules reused by other traders and 2 observer modules.
- 104 tests, 102 tools and 202 documents.

I also checked 1,053 candidate copies; 957 of them matched the current source by hash. They were not deleted: regression tools and the evidence chain still refer to those old paths.

Key configuration, databases and logs were not opened. Only their paths, sizes and timestamps were recorded. Two directories could not be read, and their permissions were left alone.

## A file name is not an owner

The first version of the classification table generated candidates by matching file names. A second pass checked import relationships and function contents one by one, and corrected seven attributions. Three of them were typical:

- A `guard.py` in one trader's directory looked like that trader's private code. It is actually a global entry gate that other traders call too.
- Another trader's `gem.py` reuses two modules from the first one, and those two modules contain both pure strategy core and runtime layer.
- The shared `shadow_watch.py` refers back to an engine in a trader module.

The documentation from that day therefore contains one sentence: do not decide that something is shared core based on a generic function name.

The five mixed files were broken down further. `worker.py`, `parser.py`, `database.py`, `config.py` and `discord_watcher.py` contain 285 top-level definitions and configuration assignments between them. Each was recorded with its line number, candidate owner and open questions. Then came the question of who uses them: 2,409 static references, the consumers of 80 configuration keys, and 183 database table references.

Reference counts decide how hard a migration is. `get_db()` has 551 static references. It cannot be moved as if it were an ordinary connection helper.

Reading closely also turned up five functions in `worker.py` that sit after a top-level return statement, in a tail of old code that can never run. That code stayed where it was and was not copied into a new module.

## A repository inside the repository

Running Git inside the main source directory used a different history: its trunk stopped at a different commit and showed 82 modified, 1 deleted and 290 untracked entries. From the outer repository it looked one way; from the inside, another.

The answer was to archive it, not delete it.

- `git bundle` packed the whole history, including old branches and stashes, and `bundle verify` passed.
- The entire `.git` directory was also copied into a ZIP, with the file set and content hashes checked.
- 1,373 metadata files had the same hashes before and after archiving.
- 4,436 files were hash-compared before and after. No content changed, and files that were already missing stayed missing.

After that the main source directory used only the outer repository. One line was added to the documentation: do not run `git init` in that directory again.

## One snapshot, twelve working directories

The outer repository was not in good shape either. The current branch was not `main`, `main` was 15 commits behind, an operations branch carried commits of its own, and one stash had never been applied.

The boundary of this step was written down first: this is local version-control hygiene and an ownership index. It is not a refactor of trading rules, not account isolation, and not a release acceptance.

What was done:

- **Back up first.** History was bundled and verified. The working tree was zipped, preserving 21,416 files.
- **Save a snapshot.** The code on disk at that moment was committed as an integration snapshot, and `main` was fast-forwarded to it. No history was rewritten, the stash was not applied, and the operations branch was not mixed into the mainline.
- **Verify.** SHA256 comparisons confirmed that 5,526 code, script, frontend and project description files were unchanged, as were 1,983 data files that had been untracked.
- **Split into working directories.** Each of the twelve traders got a branch of the same name and a separate working directory, all starting from the same `main` commit.

The working rules are short. Each trader edits the files they own in their own working directory. Merging back into `main` is fast-forward only. A change to a shared module names the affected traders in the commit message. A read-only status script lists each working directory's branch, whether it is clean, and how far ahead of or behind `main` it is.

Working directories do not copy ignored configuration, databases or logs. Those have to be prepared per task.

Looking at it now, there are nine working directories besides the main one: seven for traders, two for factor research and backtesting. Of the fourteen entries the status script knows about, five no longer have a working directory on disk.

## The first migration moves one function

Code only moved once ownership was clear. The first thing to leave `worker.py` was the entry-zone overlap check: whether two entry zones overlap. It had four references, simple rules and clear boundaries.

The new home is `core/entry_zones.py`. `worker.py` keeps the old import name, and the calling interface and the rules are unchanged: touching edges still count as overlapping, and so does incomplete input, which is skipped rather than guessed at.

Verification had several layers:

- Ten new tests were written. They failed first because `core` did not exist, and passed 10 out of 10 after the move. They cover disjoint, overlapping and contained zones, touching edges, single prices, numeric strings and invalid input.
- The old and new function bodies are identical as syntax trees. So is the rest of `worker.py`, once the old definition is removed and the new import added.
- The current entry handler was exercised: overlap with its own zones and with another trader's zones are still skipped, without cancelling or replacing existing orders.

One thing that is easy to miss is the release dependency. This trader's export tool has a fixed file list, and once the function moved, the list had to grow from 17 entries to 19. The name of the ZIP did not change, because consumers already depend on it. The file count to trust is the one in the list.

The documentation also states what this migration cannot prove. Two of the four references belong to this trader and sit in the tail of old code that never runs. The live rule chain is executed by a different runtime module. So this migration cannot be described as replacing this trader's zone rules.

## Every step says what it did not do

- **The classification is static.** Syntax trees and hashes say nothing about whether the business logic is right. External scripts, reflection and dynamic loading are not in the inventory.
- **A snapshot is not a release.** It preserves the code that was on disk at the time, including modifications that had not been audited.
- **Nothing was deployed.** Configuration, databases, order placement and stop-loss rules were not touched.
- **The tests were not all green.** Four existing tests were already failing that day because a function was missing, and the documentation says this does not allow anyone to declare the whole project accepted.

The main source directory was also renamed the same day. An earlier document said it had no path dependencies. The rename showed that was not accurate: the export tool, a research audit and seven directory links all had hard-coded paths. After the rename, old verification snapshots and historical lists kept the directory name of their time and were not edited retroactively.

## Two later rounds

The same rhythm was repeated twice after the cleanup.

In one round, one trader's management-message parser was pulled out of the shared `parser.py` into its own module. `parser.py` went from 907 lines to 814, and the new module is 111 lines. Verification used that trader's existing offline integration tests: 129 passed before and after. Then 651 composed management messages were run through both entry points, and all 1,302 output comparisons matched. The number of exported files went from 19 to 20, and the ZIP name stayed the same. This round also found one old test that disagreed with current behaviour. It was left as it is and reported separately in the acceptance notes, rather than claiming that the whole old suite passes.

The other round retired an old strategy. That one changes runtime behaviour, so the process was stricter than a migration. Test groups were verified in batches. The processes were stopped and files replaced only after a drain confirmation. The rollback procedure was written in its own runbook. During acceptance an error surfaced that only triggers on first connection. The run was paused, the stack was saved, a minimal fix was made, only the affected cases were re-run, and the observation period was started again from zero. The documentation says the first, failed observation must not be recorded as a pass. It also records that no natural new signal appeared during the observation window, which is written down as not observed.

## Summary

By the end of that day, the only change to code was one function in a new place. But by then, how many files the repository held, who owned each one, which copies and evidence were still referenced, and where the inner Git history had gone were all on record and could be checked.

The repository still has no remote. Its commits and backups live on the same machine.

One sentence repeats throughout the documentation: twelve traders share one set of order and risk code. Separate directories are not isolated accounts, orders or positions. That is the thing this cleanup did not do.
