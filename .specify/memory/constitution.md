<!--
SYNC IMPACT REPORT
==================
Version change: TEMPLATE → 1.0.0 (initial ratification)
Bump rationale: First concrete adoption of the constitution; all placeholders
replaced with project-specific principles and governance.

Principles defined (4 total, per user request):
  - I. Code Quality (NON-NEGOTIABLE)
  - II. Testing Standards (NON-NEGOTIABLE)
  - III. User Experience Consistency
  - IV. Performance Requirements

Added sections:
  - Quality Gates & Standards (formerly SECTION_2 placeholder)
  - Development Workflow & Review (formerly SECTION_3 placeholder)
  - Governance (concrete content)

Removed sections:
  - 5th principle slot (template offered five; user scoped to four)

Templates requiring updates:
  - .specify/templates/plan-template.md ✅ compatible
    (Constitution Check section already delegates to this file at plan time;
     no structural change required.)
  - .specify/templates/spec-template.md ✅ compatible
    (Success Criteria section already accommodates performance and UX
     measurable outcomes mandated here.)
  - .specify/templates/tasks-template.md ✅ compatible
    (Polish & Cross-Cutting phase already includes performance, security,
     and documentation tasks aligned with these principles.)
  - .specify/templates/checklist-template.md ✅ compatible
    (Generic structure; no principle-specific updates required.)
  - CLAUDE.md ⚠ pending
    (Currently minimal; should eventually reference this constitution as the
     source of runtime guidance — non-blocking for ratification.)

Deferred items / TODOs: None.
-->

# SocialMemory Constitution

## Core Principles

### I. Code Quality (NON-NEGOTIABLE)

All code merged to the main branch MUST satisfy the following non-negotiable
quality bar:

- Passes linting, formatting, and static-analysis tooling with zero new
  warnings on changed lines.
- Public APIs and exported symbols include type annotations and a one-line
  intent comment where the name alone does not convey behavior.
- No dead code, commented-out blocks, or speculative abstractions: every
  symbol committed MUST have at least one caller or test.
- Duplication is removed only after the third occurrence (rule of three);
  premature abstraction is treated as a defect.
- Every change requires review by at least one other contributor; reviewers
  MUST verify naming clarity, single responsibility, and absence of
  unjustified complexity.

**Rationale**: Consistent quality lowers defect rates, accelerates onboarding,
and prevents the slow accumulation of technical debt that erodes velocity.

### II. Testing Standards (NON-NEGOTIABLE)

Test-first development is mandatory. Implementation code MUST NOT be merged
without accompanying tests authored under the Red → Green → Refactor cycle:

- Contract or integration tests cover every new public surface (HTTP route,
  CLI command, library export, message handler).
- Unit tests cover pure logic and edge cases; end-to-end tests cover at least
  one user-visible journey per user story.
- Default coverage targets: ≥80% line and ≥70% branch on changed code.
  Exceptions MUST be justified in writing inside the pull request.
- Flaky tests MUST be fixed or quarantined with a tracked remediation task
  within one working day of detection — silent disabling is forbidden.
- Tests MUST run deterministically in CI; tests that depend on wall-clock,
  network, or shared state without isolation are rejected at review.

**Rationale**: Test-first discipline locks behavior to specification, makes
regressions cheap to detect, and enforces designs that are testable by
construction rather than as an afterthought.

### III. User Experience Consistency

All user-facing surfaces MUST follow a single documented design system and
behavioral contract:

- Shared components, typography scale, spacing tokens, color palette, and
  interaction patterns are reused; ad-hoc one-off styles are prohibited unless
  promoted into the design system through review.
- Every interactive surface MUST implement explicit empty, loading, error, and
  success states. "Default browser behavior" is not an acceptable error state.
- Keyboard navigation, visible focus indicators, and screen-reader semantics
  (roles, labels, live regions) are mandatory, not optional.
- User-facing copy follows the project voice guide; all strings are
  externalized for localization from day one.
- Behavior MUST be predictable across supported screen sizes, input modalities
  (touch, mouse, keyboard), and locales.

**Rationale**: Consistency reduces cognitive load, accelerates delivery via
reuse, and bakes accessibility into the product from the start rather than
forcing costly retrofits.

### IV. Performance Requirements

Every feature MUST declare measurable performance budgets at design time and
verify them before release:

- Default service targets: p95 server response < 200 ms, p99 < 500 ms.
- Default client targets: first feedback rendered < 100 ms, primary
  interaction complete < 1 s on the project's reference hardware/network
  profile.
- Bundle, image, or payload growth exceeding 5 % relative to the prior
  baseline MUST be justified in the plan's Complexity Tracking section.
- Performance regressions detected by automated benchmarks block merge until
  resolved or formally accepted with a tracked remediation task.
- Optimization decisions MUST be driven by profiling data, not intuition;
  micro-optimizations without measured impact are rejected.

**Rationale**: Performance is a feature. Budgets discovered after launch are
budgets already missed; explicit, measurable targets align engineering effort
with user-perceived quality.

## Quality Gates & Standards

The following gates MUST pass before any change is eligible for merge:

- **Static analysis gate**: linter, formatter, and type checker all green on
  changed files; no suppression directives added without an inline rationale.
- **Test gate**: full automated test suite passes locally and in CI; new
  behavior is covered per Principle II.
- **Performance gate**: benchmark suite executed for changes touching hot
  paths or user-perceived latency; results compared against baseline per
  Principle IV.
- **Accessibility gate**: automated a11y checks (axe or equivalent) run on
  any UI change; manual keyboard and screen-reader pass for new flows.
- **Security gate**: dependency vulnerability scan passes; no new secrets,
  credentials, or PII committed to source control.

Tooling configuration (linters, formatters, test runners, benchmark harness)
is checked into the repository and is itself subject to review.

## Development Workflow & Review

- Every change is delivered through a pull request linked to a specification
  produced via the Spec Kit workflow (`/speckit-specify` → `/speckit-plan` →
  `/speckit-tasks` → `/speckit-implement`).
- Pull requests MUST reference the relevant spec, plan, or task identifiers
  and explicitly call out any deviation from these principles in a
  "Complexity Tracking" section.
- At least one human reviewer MUST approve before merge; the reviewer is
  accountable for verifying constitutional compliance, not only correctness.
- CI MUST be the single source of truth for gate status. Bypassing CI checks
  (e.g., admin merge, hook skipping) is forbidden except for documented
  emergency rollbacks, which require a follow-up remediation PR within 24
  hours.
- Commits SHOULD be small, focused, and reviewable independently; squash
  before merge unless preserving history adds material value.

## Governance

This constitution supersedes all other development practices, conventions,
and informal agreements within the project. In any conflict between this
document and other guidance, this document wins until formally amended.

**Amendment procedure**:

1. Open a pull request modifying `.specify/memory/constitution.md` with a
   rationale, the proposed text, and a Sync Impact Report enumerating affected
   templates and documents.
2. The PR MUST be reviewed and approved by at least one project maintainer.
3. On merge, the version is bumped per the policy below and the
   `LAST_AMENDED_DATE` updated.

**Versioning policy** (semantic):

- **MAJOR**: Backward-incompatible governance changes, principle removals, or
  redefinitions that invalidate prior compliance.
- **MINOR**: A new principle or section is added, or existing guidance is
  materially expanded.
- **PATCH**: Clarifications, wording, typo fixes, or non-semantic refinements.

**Compliance review**: All pull requests, plans, and design reviews MUST
verify compliance with this constitution. Unjustified complexity is treated
as a defect. Runtime, agent-facing development guidance lives in `CLAUDE.md`
(or `AGENTS.md` for non-Claude assistants); those documents MUST defer to
this constitution where they overlap.

**Version**: 1.0.0 | **Ratified**: 2026-05-06 | **Last Amended**: 2026-05-06
