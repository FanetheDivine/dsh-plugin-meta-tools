---

description: "Task list for syncing template release polling scripts and quiet tsdown output"
---

# Tasks: 同步模板发布轮询脚本与构建日志级别更新

**Input**: Design documents from `/specs/035-sync-template-updates/`

**Prerequisites**: plan.md (required), spec.md (required), research.md, quickstart.md

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2)
- Include exact file paths in descriptions

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: 核对当前分支工作区、模板源差异与现有工具链版本

- [X] T001 核对当前位于 `chore/035-sync-template-updates` worktree，确认 `.specify/scripts/wait-ci-run.sh` 存在且 `tsdown` 支持 `--logLevel warn`

---

## Phase 2: User Story 1 - 同步发布轮询脚本与 `release` Skill (Priority: P1) 🎯 MVP

**Goal**: 将 `wait-ci-run.sh` 移入 `.dsh/skills/release/scripts/`，新增 `wait-npm-version.sh`，并同步更新 `.dsh/skills/release/SKILL.md` 与 `docs/development.md`

**Independent Test**: 校验 `.specify/scripts/wait-ci-run.sh` 已移除且 `.dsh/skills/release/scripts/` 存在两个可执行脚本；使用隔离临时 `NPM_BIN` 桩在非 TTY 下验证 `wait-npm-version.sh` 默认解析 `dsh-plugin-meta-tools` 与当前版本号、输出行数及退出码

### Verification & Implementation for User Story 1

- [X] T002 [US1] 创建 `.dsh/skills/release/scripts/` 目录并通过 `git mv` 将 `.specify/scripts/wait-ci-run.sh` 移至 `.dsh/skills/release/scripts/wait-ci-run.sh`
- [X] T003 [P] [US1] 新增 `.dsh/skills/release/scripts/wait-npm-version.sh` 并保持可执行权限（与模板 `e139547` 一致）
- [X] T004 [P] [US1] 更新 `.dsh/skills/release/SKILL.md`：步骤 4 改为 `./scripts/wait-ci-run.sh <run-id>`，步骤 5 改为 `./scripts/wait-npm-version.sh`，失败处理表更新为「npm 版本轮询超时」
- [X] T005 [P] [US1] 更新 `docs/development.md`：从「维护 worktree 与轮询脚本」节移除 `- wait-ci-run.sh：...` 条目，保留本仓库全部专属章节与文件地图
- [X] T006 [US1] 使用隔离临时 `NPM_BIN` 桩脚本在非 TTY 下运行 `.dsh/skills/release/scripts/wait-npm-version.sh`（覆盖匹配成功与超时失败场景）并验证 `.dsh/skills/release/scripts/wait-ci-run.sh --help`

**Checkpoint**: 发布技能与轮询脚本同步完成，CLI 行为验证通过

---

## Phase 3: User Story 2 - 同步 `tsdown` 安静输出配置 (Priority: P2)

**Goal**: 为 `package.json` 的 `dev` 与 `build` 脚本中的 `tsdown` 增加 `--logLevel warn`，保留其余配置与脚本不变

**Independent Test**: 核对 `package.json` 的 `scripts.dev` 与 `scripts.build` 变更，运行 `pnpm build` 验证安静构建成功

### Implementation for User Story 2

- [X] T007 [US2] 更新 `package.json` 的 `scripts.dev` 为 `tsdown --watch --logLevel warn` 与 `scripts.build` 为 `tsdown --logLevel warn && tsc -p tsconfig.build.json && pnpm run test:dist --reporter=minimal --silent=passed-only`
- [X] T008 [US2] 运行 `pnpm build` 验证 `tsdown --logLevel warn` 正常完成构建与 `test:dist` 产物测试

**Checkpoint**: 构建与开发监听脚本均已启用 `--logLevel warn` 并通过构建验证

---

## Phase 4: Polish & Cross-Cutting Concerns

**Purpose**: 同步 `CHANGELOG.md`、自检公开引用与交付门禁验证

- [ ] T009 更新 `CHANGELOG.md`：在 `## Unreleased` 下按本仓库平铺列表格式记录本次模板同步更新
- [ ] T010 检查本分支全部变更文件，确认不含本机盘符绝对路径（符合 `.specify/constitution.md` 原则 V）且无敏感信息
- [ ] T011 运行 `pnpm format && pnpm run full-check` 并确认退出码为 `0`（覆盖类型检查、biome lint、`test:code`、构建与 `test:dist`）

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: 无依赖，立即可执行
- **User Story 1 (Phase 2)**: 依赖 Phase 1 完成
- **User Story 2 (Phase 3)**: 可独立执行，顺序排在 Phase 2 之后以按阶段独立提交
- **Polish (Phase 4)**: 依赖 Phase 2 与 Phase 3 完成

### Parallel Opportunities

- T003、T004、T005 可并行执行（分别修改不同文件）

## Implementation Strategy

### MVP First (User Story 1)

先完成 `release` skill 脚本迁移、新增与文档同步（Phase 2），再更新 `package.json` 构建脚本日志级别（Phase 3），最后补充 `CHANGELOG.md` 并运行全量质量门禁（Phase 4）。每个阶段完成后标记 `[X]` 并创建独立 commit。
