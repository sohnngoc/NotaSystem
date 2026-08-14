# 15 RELEASE AND RECOVERY — Git Checkpoints & Recovery Guide

**System**: NotaSys v2 — Notary Office Management System  
**Stable Tag**: `phase-2-complete`  
**Repository**: `https://github.com/sohnngoc/NotaSystem`

---

## 1. Git Checkpoint Policy

NotaSys enforces strict git tagging at the conclusion of every development phase to maintain verifiable rollback checkpoints.

### Existing Checkpoints:

- `phase-0-complete`: Schema & platform baseline approved.
- `phase-1-complete`: Core workflow engine & Dossier Workspace approved.
- `phase-2-complete`: **(Current Stable Checkpoint)** Business modules, search, and housekeeping approved.

### Future Checkpoint Conventions:

- `phase-3-complete`: Scheduled after Phase 3 Sensitive Business Logic completion.
- `phase-4-release`: Scheduled after Phase 4 Production Launch approval.

---

## 2. Release & Branching Workflow

When initiating new development tasks:

```bash
# 1. Fetch latest remote branches and tags
git fetch origin --tags

# 2. Inspect current stable tag
git show phase-2-complete --stat

# 3. Create a feature branch from the stable checkpoint tag
git checkout -b feature/p3-sensitive-logic phase-2-complete

# 4. Compare your working branch against Phase 2 baseline at any time
git diff phase-2-complete..HEAD
```

---

## 3. Disaster Recovery Protocol

If an unverified or buggy modification breaks the codebase during future tasks:

> [!CAUTION]
> **DO NOT FORCE RESET MAIN (`git reset --hard`) IF COMMITS WERE PUSHED.**
> Always use clean Git revert commits (`git revert`) or branch switching to preserve audit history.

To recover to the stable Phase 2 state locally:

```bash
# Checkout stable tag into a clean detached HEAD or new branch
git checkout phase-2-complete

# Verify baseline tests pass
npm run typecheck && npm run test && npm run build
```
