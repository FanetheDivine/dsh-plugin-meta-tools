---
description: "Task list for syncing dsh-plugin-template v0.0.4 to v0.0.5 updates"
---

# Tasks: 同步模板 0.0.4 到 0.0.5 更新

**Input**: Design documents from `specs/038-sync-template-v005/`

**Prerequisites**: `plan.md` (required), `spec.md` (required), `research.md`, `quickstart.md`

**Organization**: 按 Setup、Foundational、三个用户故事（US1 工作流与轮询脚本加固、US2 直接调用与实机 CLI 简化、US3 定制保留与变更日志）与 Polish 分阶段组织。

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., `US1`, `US2`, `US3`)
- Include exact file paths in descriptions

## Phase 1: Setup

**Purpose**: 确认待同步目标文件与插件定制现状

- [X] T001 核对 `.specify/scripts/`、`.dsh/skills/release/scripts/` 与 `.dsh/skills/real-device-test/` 目标文件现状及 `package.json`、`CHANGELOG.md` 定制基线

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: 统一全部工作流与技能 `.sh` 脚本的可执行权限基线

- [X] T002 [P] 将 `.specify/scripts/check-spec-number.sh`、`.specify/scripts/spec-number-lib.sh` 与 `.specify/scripts/sync-baseline.sh` 的 Git 索引权限设为 `100755`
- [X] T003 [P] 将 `.dsh/skills/release/scripts/wait-npm-version.sh` 的 Git 索引权限设为 `100755`

**Checkpoint**: 基础可执行权限基线就绪，可并行开展各用户故事同步。

---

## Phase 3: User Story 1 - 加固 Spec Kit 工作流与 PR 轮询脚本 (Priority: P1) 🎯 MVP

**Goal**: 同步模板 `d2e96d6` 与 `63a545e` 对 worktree 与轮询脚本的加固逻辑及 `100755` 权限位。

**Independent Test**: 按 `specs/038-sync-template-v005/quickstart.md` 使用隔离临时 Git 仓库与 `WORKTREE_GH` 桩脚本验证 5 个脚本的全部边界分支与克制输出。

### Implementation for User Story 1

- [X] T004 [P] [US1] 同步 `create-worktree.sh` 在推送远程占号前检查目标 `worktrees/<NNN>-<slug>` 存在性并回收失败占号 in `.specify/scripts/create-worktree.sh`
- [X] T005 [P] [US1] 同步 `finish-worktree.sh` 的已注册 worktree 校验、`core.longpaths=true`、重试回退删除与先本地后远程清理顺序 in `.specify/scripts/finish-worktree.sh`
- [X] T006 [P] [US1] 同步 `wait-pr-checks.sh` 单次 Node 进程解析与 `100755` 权限位 in `.specify/scripts/wait-pr-checks.sh`
- [X] T007 [P] [US1] 同步 `wait-pr-merge.sh` bot 评论过滤、初始 `CHANGES_REQUESTED` 基线、单次 Node 解析与 `100755` 权限位 in `.specify/scripts/wait-pr-merge.sh`
- [X] T008 [P] [US1] 同步 `wait-ci-run.sh` 单次 Node 进程解析与 `100755` 权限位 in `.dsh/skills/release/scripts/wait-ci-run.sh`
- [X] T009 [US1] 使用隔离临时 Git 仓库与 `WORKTREE_GH` 桩脚本验证 `.specify/scripts/create-worktree.sh`、`.specify/scripts/finish-worktree.sh`、`.specify/scripts/wait-pr-checks.sh`、`.specify/scripts/wait-pr-merge.sh` 与 `.dsh/skills/release/scripts/wait-ci-run.sh`（depends on T004–T008）

**Checkpoint**: 工作流与 PR/CI 轮询脚本加固完成并独立通过验证。

---

## Phase 4: User Story 2 - 统一脚本直接调用并简化实机测试 CLI (Priority: P2)

**Goal**: 同步 `real-device-test` 的直接调用示例、CLI 简化、`--help` 与 `gui-down.sh --clean` 安全清理保护。

**Independent Test**: 核对 `.dsh/` 与 `.specify/` 下无 `bash <script>.sh` 示例，执行三个脚本的 `--help`，并验证 `gui-down.sh --clean` 在合法与越界 `RDT_RUN_ROOT` 下的行为。

### Implementation for User Story 2

- [X] T010 [P] [US2] 同步 `setup-env.sh` 的 `#!/usr/bin/env bash`、`--help`、`--profile`、缺省当前仓库路径与直接调用提示 in `.dsh/skills/real-device-test/scripts/setup-env.sh`
- [X] T011 [P] [US2] 同步 `gui-up.sh` 的 `#!/usr/bin/env bash`、`--help`、缺省 `RDT_PROFILE` 与直接调用 `gui-down.sh` in `.dsh/skills/real-device-test/scripts/gui-up.sh`
- [X] T012 [P] [US2] 同步 `gui-down.sh` 的 `#!/usr/bin/env bash`、`--help`、缺省 `RDT_PROFILE`、`--clean` 隔离校验删除与 `100755` 权限位 in `.dsh/skills/real-device-test/scripts/gui-down.sh`
- [X] T013 [P] [US2] 同步 `browser-test.mjs` 中的 `RDT_GUI_URL` 直接调用提示 in `.dsh/skills/real-device-test/scripts/browser-test.mjs`
- [X] T014 [P] [US2] 同步 `SKILL.md` 与 `references/pitfalls.md` 的简化直接调用示例及 `--clean` 说明 in `.dsh/skills/real-device-test/SKILL.md` 和 `.dsh/skills/real-device-test/references/pitfalls.md`
- [X] T015 [US2] 验证 `.dsh/skills/real-device-test/scripts/setup-env.sh`、`gui-up.sh`、`gui-down.sh` 的 `--help`、`--clean` 隔离保护及全仓无 `bash <script>.sh` 调用（depends on T010–T014）

**Checkpoint**: 实机测试脚本 CLI 简化与直接调用文档同步完成并独立通过验证。

---

## Phase 5: User Story 3 - 保留插件定制并同步变更日志 (Priority: P3)

**Goal**: 保留本插件全部定制与历史归档，并在 `CHANGELOG.md` 的 `## Unreleased` 追加本次同步记录。

**Independent Test**: 核对 `package.json`、`src/`、`tests/`、`docs/`、`changelogs/` 未被修改，且 `CHANGELOG.md` 保留既有条目并包含本次同步条目。

### Implementation for User Story 3

- [X] T016 [US3] 保留既有 `e3f9322` 条目并在 `## Unreleased` 追加模板 `v0.0.5` 同步条目 in `CHANGELOG.md`
- [X] T017 [US3] 核对 `package.json`、`src/`、`tests/`、`docs/`、`locale/`、`changelogs/` 与历史 `specs/` 未引入模板覆盖或本机路径（depends on T016）

**Checkpoint**: 插件定制完整性与变更日志核对通过。

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: 宪章审查、按 `quickstart.md` 复核与全量交付门禁

- [X] T018 对照 `.specify/constitution.md` 原则 I–VII 审查全部同步文件、`CHANGELOG.md` 与 `specs/038-sync-template-v005/` 的合规性（含原则 II 与原则 V 公开引用审查）
- [X] T019 运行 `pnpm format && pnpm run full-check` 确认全部格式化、类型检查、lint、源码单测、构建与产物测试通过（退出码 `0`）

---

## Dependencies & Execution Order

- **Phase 1 (`T001`)**: 首先执行，确认待同步目标文件与定制基线。
- **Phase 2 (`T002`, `T003`)**: 依赖 `T001`，两者修改不同文件，可并行执行。
- **Phase 3 (`US1`: `T004`–`T009`)** 与 **Phase 4 (`US2`: `T010`–`T015`)** 及 **Phase 5 (`US3`: `T016`–`T017`)**: 相互独立，在 Phase 2 完成后可并行实施；其中各 Story 内部文件互不冲突的同步任务可并行执行，验证任务在各自文件写入完成后执行。
- **Phase 6 (`T018`, `T019`)**: 依赖 Phase 3–5 全部完成。

## Implementation Strategy

### MVP Scope

Phase 1 + Phase 2 + Phase 3（`US1`）即可交付核心工作流与轮询脚本加固；随后完成 `US2` 实机脚本与 `US3` 变更日志与定制核对，最后运行 Phase 6 全量交付门禁。
