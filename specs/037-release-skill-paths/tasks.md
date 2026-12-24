---
description: "Task list for unifying release skill script invocation paths"
---

# Tasks: 统一 release skill 脚本调用路径

**Input**: Design documents from `specs/037-release-skill-paths/`

**Prerequisites**: `plan.md` (required), `spec.md` (required), `research.md`, `quickstart.md`

**Organization**: Single MVP user story for documentation path alignment, followed by final verification.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., `US1`)
- Include exact file paths in descriptions

## Phase 1: Setup & Foundational

**Purpose**: 确认待修改文件与脚本路径就绪

- [X] T001 确认 `.dsh/skills/release/scripts/wait-ci-run.sh` 与 `.dsh/skills/release/scripts/wait-npm-version.sh` 存在，并核对 `.dsh/skills/release/SKILL.md` 与 `CHANGELOG.md` 现状

---

## Phase 2: User Story 1 - 统一 release skill 命令块中的脚本路径 (Priority: P1) 🎯 MVP

**Goal**: 将 `release` skill 的 `sh` 命令块脚本路径统一为仓库根目录相对路径 `.dsh/skills/release/scripts/`，并在 `CHANGELOG.md` 记录本次同步条目。

**Independent Test**: 按 `specs/037-release-skill-paths/quickstart.md` 在仓库根目录执行两个脚本的 `--help` 并检查引用一致性。

### Implementation for User Story 1

- [X] T002 [P] [US1] 将步骤 4 与步骤 5 的脚本调用路径更新为 `.dsh/skills/release/scripts/wait-ci-run.sh <run-id>` 与 `.dsh/skills/release/scripts/wait-npm-version.sh` in `.dsh/skills/release/SKILL.md`
- [X] T003 [P] [US1] 在 `## Unreleased` 下新增本次 `release` skill 脚本路径同步条目，同时保持 `changelogs/CHANGE.0.2.2.md` 原样不变 in `CHANGELOG.md`

**Checkpoint**: `release` skill 命令块与 `CHANGELOG.md` 均已更新，可独立验证。

---

## Phase 3: Polish & Cross-Cutting Concerns

**Purpose**: 宪章审查、端到端路径验证与全量门禁

- [X] T004 对照 `.specify/constitution.md` 原则 II、III、V、VII 审查 `.dsh/skills/release/SKILL.md`、`CHANGELOG.md` 与 `specs/037-release-skill-paths/` 及测试范围合规性
- [X] T005 按 `specs/037-release-skill-paths/quickstart.md` 验证仓库根目录直接执行 `.dsh/skills/release/scripts/wait-ci-run.sh --help` 与 `.dsh/skills/release/scripts/wait-npm-version.sh --help`，并运行 `pnpm format && pnpm run full-check`

---

## Dependencies & Execution Order

- **Phase 1**: 可直接执行，确认文件与脚手架状态。
- **Phase 2 (US1)**: `T002` 与 `T003` 修改不同文件，可并行执行；依赖 Phase 1 完成。
- **Phase 3 (Polish)**: `T004`、`T005` 依赖 `T002`、`T003` 完成。

## Implementation Strategy

### MVP Scope

仅包含 Phase 1 (`T001`)、Phase 2 (`T002`, `T003`) 与 Phase 3 (`T004`, `T005`)，全部完成后即可交付验收。
