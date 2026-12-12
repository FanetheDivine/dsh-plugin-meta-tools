# Tasks: 对齐传递依赖并完善升级规范

**Input**: Design documents from `specs/030-align-transitive-deps/`

**Prerequisites**: `plan.md`、`spec.md`、`research.md`、`data-model.md`、`quickstart.md`

**Tests**: 宪章要求变更同步校验并运行质量门禁；本特性通过 `pnpm peers check`、`pnpm install --frozen-lockfile`、`pnpm format && pnpm check` 与 `pnpm full-check` 回归验证。

**Organization**: 每个阶段对应一次提交；同一阶段内标记 `[P]` 的不同文件修改可并行执行。

## Phase 1: 规格与计划基线

**Purpose**: 固化本次传递依赖对齐与升级规范修订的规格、研究、数据模型、核验指南与任务清单。

**Commit**: `docs(030): 规格与计划`

- [x] T001 确认并提交 `specs/030-align-transitive-deps/` 下的 `spec.md`、`checklists/requirements.md`、`research.md`、`data-model.md`、`quickstart.md`、`plan.md` 与 `tasks.md`

---

## Phase 2: User Story 1 - 重新锁定传递 peers 依赖并消除重复版本 (Priority: P1) 🎯 MVP

**Goal**: 将 `pnpm-lock.yaml` 中的 `@deepseek-ai/cordis-plugin-include` 与 `@deepseek-ai/cordis-plugin-group` 重新锁定至 `1.2.0`（满足 `~1.2.0`），移除 `@deepseek-ai/cosmokit@1.9.0` 统一为 `1.10.0`，并通过安装与质量门禁验证。

**Independent Test**: `pnpm peers check` 与 `pnpm install --frozen-lockfile` 退出码均为 `0`，`pnpm-lock.yaml` 中无 `@deepseek-ai/*` 旧版本残留或重复版本。

**Commit**: `chore(030): 对齐传递依赖与 peers 版本`

- [x] T002 [US1] 更新 `pnpm-lock.yaml`：将 `@deepseek-ai/cordis-plugin-include` 与 `@deepseek-ai/cordis-plugin-group` 重新锁定至 `1.2.0`（满足 `~1.2.0`），移除 `@deepseek-ai/cosmokit@1.9.0` 统一为 `1.10.0`，保持 `package.json` 不变
- [x] T003 [US1] 运行 `pnpm install --frozen-lockfile`、`pnpm peers check`、`pnpm dedupe --check` 与锁文件审计，核验全部 `@deepseek-ai/*` 版本唯一且被 `pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude` 覆盖
- [x] T004 [US1] 运行 `pnpm check` 与 `pnpm full-check`，确认类型检查、lint、源码测试、构建与产物测试全部通过

---

## Phase 3: User Story 2 - 将传递 peers 校验要求固化到宪章与开发文档 (Priority: P1)

**Goal**: 在宪章原则 I 固化「升级 DSH 依赖时一并处理并校验传递依赖与传递 `peerDependencies`」硬约束，同步更新风险说明、开发指引与变更日志，并通过最终门禁。

**Independent Test**: `.specify/memory/constitution.md` 版本升至 `2.1.0` 且原则 I 包含传递依赖与 peers 校验要求；`docs/known-risks.md`、`docs/development.md` 无规则复述且正确链接原则 I；`pnpm format && pnpm check` 与 `pnpm full-check` 退出码 `0`。

**Commit**: `docs(030): 固化传递 peers 升级校验规范`

- [x] T005 [P] [US2] 修订 `.specify/memory/constitution.md`：按 `speckit-constitution` 规范将版本由 `2.0.1` 递增至 `2.1.0`，在原则 I 补充升级 DSH 依赖时 MUST 一并更新并校验 `pnpm-lock.yaml` 传递依赖与传递 `peerDependencies` 的硬约束，并移除临时 Sync Impact Report 或按仓库约定保留历史记录
- [x] T006 [P] [US2] 更新 `docs/known-risks.md` 的 `## 宿主版本` 小节，补充仅修改 `package.json` 运行 `pnpm install` 时可能遗留旧版传递 `peerDependencies` 的风险，并链接至宪章原则 I
- [x] T007 [P] [US2] 更新 `docs/development.md`，补充升级宿主依赖后核验传递 `peerDependencies` 与锁文件一致性的操作命令（`pnpm peers check` 等），并链接至宪章原则 I
- [x] T008 [P] [US2] 更新 `CHANGELOG.md`，追加本分支传递依赖对齐与升级规范完善的变更条目
- [x] T009 [US2] 在 `specs/030-align-transitive-deps/tasks.md` 标记已完成任务并运行 `pnpm format && pnpm check`、`pnpm full-check` 与 `pnpm peers check` 完成最终门禁验证

---

## Phase 4: 合并收尾

**Purpose**: 将已通过检查与 CI 的变更合并至 `main`，清理 worktree 与远程分支（跳过 npm 发版）。

- [ ] T010 执行 `speckit-worktree-finish`：检查 spec 编号唯一性、推送分支、创建 PR、等待 CI 全部通过并合并 PR、清理 worktree 与远程分支、同步主工作区 `main`（不执行 `pnpm run release`）

---

## Dependencies & Execution Order

- Phase 1 无依赖。
- Phase 2 依赖 Phase 1；其中 `T002` 完成后依次执行 `T003`、`T004`。
- Phase 3 依赖 Phase 2；其中 `T005`、`T006`、`T007`、`T008` 分别修改不同文档文件，可并行执行，`T009` 依赖 `T005`–`T008`。
- Phase 4 依赖 Phase 3 全部通过并完成提交。

## Parallel Example

```text
Phase 3: T005 (.specify/memory/constitution.md)、T006 (docs/known-risks.md)、T007 (docs/development.md)、T008 (CHANGELOG.md) 可并行执行
```

## Implementation Strategy

先提交 Phase 1 的规格与计划基线，再在 Phase 2 重新锁定并验证传递依赖，随后在 Phase 3 同步更新宪章、文档与变更日志并通过完整质量门禁，最后在 Phase 4 执行 `speckit-worktree-finish` 合并 PR 并清理环境。
