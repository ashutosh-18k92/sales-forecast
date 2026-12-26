---
name: ai-pr-code-review
description: Triage and review AI-generated pull requests for scope alignment, modularity, dependency boundaries, configuration changes, and code duplication.
---

# AI Pull Request Code Review Skill

## Goal
Quickly determine whether an AI-generated PR is safe to merge, needs targeted cleanup, or requires close human inspection. Every defective PR degrades future PRs because coding agents copy existing repository patterns—enforce quality on every change.

## Review Workflow

### 1. Verify Task Scope & Completeness
Before inspecting individual lines, confirm the PR solves **only** the assigned task and nothing else:
- **No missing work ("lazy work"):** Verify the core task is fully implemented, all affected locations are updated, and required tests are included.
- **No excess work:** Flag unrealistic edge-case handling, unnecessary tests for scenarios irrelevant to the product, or complex workarounds where the agent pushed forward at any cost instead of stopping.

### 2. Screen for the 5 Red Flags

#### Red Flag 1: Too Many Modules Touched
- **Check:** Are all changes contained within the single target module?
- **Look for:**
  - Modifications to `shared` code (creates a global blast radius requiring wider testing).
  - "Boy Scout" fixes in unrelated modules that increase review and QA load.
  - Cross-module coupling where Module A was edited to accommodate Module B.
  - **Leftovers from a wrong path:** Formatting, refactoring, or test tweaks left behind after the agent reverted a failed approach.
- **Action:** Require a list of all modified modules. Request that shared-code changes, unrelated fixes, and refactors be split into a separate PR (or PR stack), and ask the agent to clean up any leftovers from failed attempts.

#### Red Flag 2: PR Size Mismatch
- **Check:** Does the number of changed files and lines match the complexity of the task?
- **Too small for a large task:** Check for an unclear specification, skipped tests, partial fixes, or incomplete execution.
- **Too large for a small task:** Check for unrelated Boy Scout cleanup or overly strict instructions (e.g., `"always"` / `"never"` rules) that forced the agent into literal, unfocused edits.
- **Action:** Flag the mismatch and ask the author to either complete the missing parts or split/trim out-of-scope changes.

#### Red Flag 3: Imports Across Module Boundaries
- **Check:** Do new imports violate module isolation or dependency direction?
- **Look for:**
  - One domain module importing directly from another domain module (increases coupling).
  - `shared` code importing from domain/feature modules (breaks dependency direction).
- **Action:** Question why the cross-boundary import was introduced. Reject invalid dependency directions and recommend a deterministic linter rule to block the import path permanently.

#### Red Flag 4: Configuration Changes & New Dependencies
- **Check:** Did the PR modify linter configs, test configs, `package.json`, or add a new library?
- **Verify:**
  - Is this a workaround because the agent couldn't pass a strict rule or test requirement?
  - Does an existing library or solution in the repo already solve this problem?
  - For any new library, verify: **maintenance status** (actively maintained, not deprecated), **license** compatibility, and **cost** (bundle size, performance impact, known security vulnerabilities).
- **Action:** Require a clear justification. Recommend splitting new libraries and migrations into a separate PR and protecting config/dependency files with `CODEOWNERS` approval.

#### Red Flag 5: Code Duplication vs. Refactoring
- **Check:** Did the agent copy existing code instead of reusing or refactoring it?
- **Distinguish:**
  - **Bad duplication:** Identical logic repeated across multiple places for the same purpose (creates bug-fix drift). Should be consolidated into `shared`.
  - **Good duplication:** Code that looks similar by chance but serves different modules and will evolve for different reasons. Keep separate to avoid unnecessary coupling.
- **Action:** Flag bad duplication and instruct the agent to search for and reuse existing implementations. Explicitly allow good duplication.

### 3. Output Format
Return a concise review structured as follows:
1. **Verdict:** `PASS` | `NEEDS CLEANUP` | `ESCALATE TO HUMAN` (always escalate critical areas such as payments, notifications, permissions, or new dependencies).
2. **Scope Check:** Confirm whether the PR strictly matches the task.
3. **Red Flags Found:** List only triggered red flags with file/module references and exact remediation steps.
4. **Shift-Left Recommendations:** Identify any repeated issue from this review that should be moved to a cheaper, automated layer (e.g., a linter rule, TypeScript/compiler setting, or test) rather than caught by agent or human review in the future.