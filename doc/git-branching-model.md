---
title: git branching model
version: v0.2.0
---

<!-- markdownlint-disable MD025 -->

# Git branching model

<!-- markdownlint-enable MD025 -->

This document describes where landing changes are committed and how they reach `default`. It follows the [prototype's branching model](https://github.com/geneograph-team/geneograph-prototype/blob/default/doc/git-branching-model.md). Agent Git permissions are defined in [AGENTS.md](../AGENTS.md#2-agent-workflows-and-permissions).

There are two routes:

- **Local commits** (the founder and local workspace agents) go directly to `default`, unless the founder explicitly names another branch. Local agents commit but never push; the founder reviews and pushes.
- **Cloud agents** (connected GitHub PR agents, such as ChatGPT) never commit to `default`. They push a `feature/` or `fix/` branch and open a pull request, which the founder merges.

## Change history style

The project follows linear history in order to:

- Simplify code review and component separation.
- Preserve a clear chronological sequence.
- Reduce the number of merge conflicts.
- Make changes easier to understand.

## Branch types

### Long-lived branches

- `default`:
  - Main branch for active development.
  - Holds the stable, release-ready state of the project.
  - Receives local commits directly, pushed only by the founder.
  - Receives cloud agent changes only through pull requests.
  - Protected as described in [Repository settings](#repository-settings).
- `stage`:
  - Optional preview branch. A push deploys local-test output (simulated forms, `noindex`) to the stage preview at `preview.geneograph.com`.
  - The founder points it at the commit to review, typically `default` plus unpushed or proposed changes, and pushes it; agents never push it.
  - Never merged into `default`: changes reach `default` through local commits or pull requests as usual. The founder may reset it to any commit.

### Working branches

Working branches are for cloud agents, and for local work only when the founder explicitly asks for one.

- `feature`:
  - Each new feature is developed in a separate branch, which helps isolate changes.
- `fix`:
  - Used for focused fixes, including documentation corrections.

### Format

Working branch names use the following naming format:

```text
feature/<short-descriptive-name>
fix/<short-descriptive-name>
```

For example: `feature/whats-new-page`

## Branch management rules

### 1. Creation

- Branch from `default`; changes are merged back after the work is complete.
- Keep branches short-lived: strive to minimize branch lifetime by merging changes into `default` often and regularly.
- Limit the scope of a branch to one logically complete change: do not mix refactoring with new functionality or problem fixes.

### 2. Naming

- Use lowercase letters.
- Separate words with hyphens.
- Keep branch names within 30 characters.
- Do not use special characters.

### 3. Change synchronization

- Review divergence from `default` before PR completion.
- Resolve conflicts safely; do not force-push or rewrite shared history without explicit permission.

### 4. Cleanup

- Delete merged branches.
- Archive experimental branches if any remain.
- Delete stale branches regularly.

## Local commit procedure

1. Commit each verified logical change on `default`, unless the founder named another branch.
2. Follow [Git commit style](git-commit-style.md): one commit per logical change.
3. The founder reviews the local commits and pushes them. A push to `default` validates and deploys the production landing to Cloudflare. To review changes first, the founder can push them to `stage`.

## Pull request procedure

Cloud agent changes follow this workflow:

1. Create a branch from `default`.
2. Complete and verify a **logical change**, then commit its code, tests,
   translations and documentation **together in one commit**.
   Never make a separate commit merely because a different file was edited.
   See [Git commit style](git-commit-style.md) for independent changes and
   follow-up corrections.
3. Create a merge or pull request.
4. Review changes, **commit grouping**, and available checks; record any
   unperformed checks or browser QA. The landing has no pull-request CI
   workflow, so state which local checks were run.
5. Safely reconcile with the latest `default` when needed.
6. Obtain explicit maintainer authorization to merge.
7. The authorized maintainer chooses a repository-supported merge method consistent with the linear-history preference. Agents must not merge without explicit authorization.

## Repository settings

These two routes need the following protection for `default` on GitHub. Agents do not change repository settings; the founder applies them.

- **Allow direct pushes by the founder.** Either do not require pull requests, or require them and add the founder to the bypass list. Otherwise the founder cannot push local commits.
- **Restrict who can push to `default`** to the founder, so cloud agents (and the GitHub Apps they use) can push only working branches.
- **Require linear history**, and use squash or rebase merges for pull requests.
- **Block force pushes and deletion** of `default`.
- **Stage preview:** the `cloudflare-preview` environment must allow deployments from the `stage` branch. Restrict who can push to `stage` to the founder; force pushes to `stage` may stay allowed so it can be reset.
- No pull-request validation workflow exists yet, so no status check can be required. Adding one is a CI change and requires separate founder approval.
