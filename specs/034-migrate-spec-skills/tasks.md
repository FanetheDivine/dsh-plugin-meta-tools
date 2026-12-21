---

description: "Task list for migrating template spec workflow and all .dsh/skills"
---

# Tasks: 迁移插件模板 Spec 流程与全部 Skill

**Input**: Design documents from `/specs/034-migrate-spec-skills/`

**Prerequisites**: plan.md (Waived), spec.md (Waived), research.md, quickstart.md

**Organization**: Tasks are grouped by user story to enable independent implementation and verification of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: 核对迁移源与当前分支工作区状态

- [X] T001 确认当前位于特性分支 `chore/034-migrate-spec-skills` 的 worktree 目录且插件模板 `.dsh/skills` 与 `.specify/templates` 可读

---

## Phase 2: User Story 1 - 完整同步模板 `.dsh/skills` 全部技能 (Priority: P1) 🎯 MVP

**Goal**: 将插件模板 `.dsh/skills/` 下全部 13 个技能完整覆盖到本项目，并删除模板已移除的 `.dsh/skills/speckit-checklist/`

**Independent Test**: 使用 `diff -qr` 对比模板 `.dsh/skills/` 与本项目 `.dsh/skills/`，确认差异数为 0

### Implementation for User Story 1

- [X] T002 [US1] 删除模板已移除的技能目录 `.dsh/skills/speckit-checklist/`
- [X] T003 [P] [US1] 将插件模板 `.dsh/skills/speckit-*` 全部 11 个技能完整覆盖到 `.dsh/skills/`
- [X] T004 [P] [US1] 将插件模板 `.dsh/skills/release/` 与 `.dsh/skills/real-device-test/` 完整覆盖到 `.dsh/skills/`
- [X] T005 [US1] 使用 `diff -qr` 验证 `.dsh/skills/` 与模板 `.dsh/skills/` 完全一致

**Checkpoint**: `.dsh/skills/` 与模板完全对齐，差异数为 0

---

## Phase 3: User Story 2 - 迁移模板 Spec 流程模板与研究产物约定 (Priority: P1)

**Goal**: 对齐 `.specify/templates/` 与模板结构，新增 `research-template.md`，移除 `checklist-template.md` 与旧审查区块

**Independent Test**: 使用 `diff -qr` 对比模板 `.specify/templates/` 与本项目 `.specify/templates/`，确认差异数为 0 且 `.specify/constitution.md` 保持项目定制内容

### Implementation for User Story 2

- [X] T006 [P] [US2] 删除 `.specify/templates/checklist-template.md`
- [X] T007 [P] [US2] 新增 `.specify/templates/research-template.md` 并按模板更新 `.specify/templates/spec-template.md` 与 `.specify/templates/plan-template.md`
- [X] T008 [US2] 使用 `diff -qr` 验证 `.specify/templates/`、`.specify/scripts/` 与 `.specify/worktree-config.yml` 与模板一致，且 `.specify/constitution.md` 保留项目定制内容

**Checkpoint**: `.specify/templates/` 与模板完全对齐

---

## Phase 4: User Story 3 - 同步项目开发流程文档与变更日志 (Priority: P2)

**Goal**: 更新 `AGENTS.md`、`docs/development.md` 与 `CHANGELOG.md`，使项目文档与迁移后的 7 步 Spec Kit 流程及技能一致

**Independent Test**: 核查 `AGENTS.md`、`docs/development.md` 与 `CHANGELOG.md`，确认无残留旧流程描述且保留插件专属内容

### Implementation for User Story 3

- [X] T009 [P] [US3] 更新 `AGENTS.md` 的「开发流程」与「提交规则」节为模板 7 步主流程与步骤/阶段提交规则
- [X] T010 [P] [US3] 更新 `docs/development.md` 的「Spec Kit 流程」「维护 Spec Kit 流程」与文件地图中 `.dsh/skills/`、`.specify/` 段落
- [X] T011 [US3] 在 `CHANGELOG.md` 的 `## Unreleased` 下追加本次 Spec 流程与全部 skill 迁移记录

**Checkpoint**: 项目流程文档、文件地图与变更日志同步完成

---

## Phase 5: Polish & Cross-Cutting Concerns

**Purpose**: 公开引用自检、格式化与全量质量门禁验证

- [ ] T012 检查本分支全部变更文件，确认不包含本机盘符绝对路径（符合 `.specify/constitution.md` 原则 V）且无敏感信息
- [ ] T013 运行 `pnpm format && pnpm run full-check` 并确认退出码为 0（覆盖类型检查、lint、`test:code`、构建与 `test:dist`）

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: 无依赖，已就绪
- **User Story 1 (Phase 2)**: 可直接执行
- **User Story 2 (Phase 3)**: 可与 User Story 1 并行，顺序执行各阶段以便按阶段独立提交
- **User Story 3 (Phase 4)**: 建议在 Phase 2、Phase 3 完成后执行，确保文档引用的文件与技能均已落盘
- **Polish (Phase 5)**: 依赖 Phase 2–4 全部完成

### Parallel Opportunities

- T003 与 T004 可并行（操作 `.dsh/skills/` 下不同子目录）
- T006 与 T007 可并行（操作 `.specify/templates/` 下不同文件）
- T009 与 T010 可并行（操作 `AGENTS.md` 与 `docs/development.md`）

## Implementation Strategy

### MVP First (User Story 1)

先完成 `.dsh/skills/` 与模板的完全对齐（Phase 2），再迁移 `.specify/templates/`（Phase 3），最后同步流程文档与门禁验证（Phase 4–5）。每个阶段结束后按 `AGENTS.md` 提交规则创建独立 commit。
