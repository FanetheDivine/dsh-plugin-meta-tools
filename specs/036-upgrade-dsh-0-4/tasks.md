---

description: "Task list for upgrading DSH dependencies and adapting dsh-v0.4.0-alpha.1"
---

# Tasks: 升级 DSH 依赖并适配 dsh-v0.4.0-alpha.1

**Input**: Design documents from `specs/036-upgrade-dsh-0-4/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `quickstart.md`

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Phase 1: Setup

**Purpose**: 确认当前分支工作区状态与外部平台前置约束

- [X] T001 确认当前分支 `feat/036-upgrade-dsh-0-4` 处于 `worktrees/036-upgrade-dsh-0-4` 且 `specs/036-upgrade-dsh-0-4/` 设计产物就绪

---

## Phase 2: User Story 1 - 宿主依赖对齐 dsh-v0.4.0-alpha.1 (Priority: P1) 🎯 MVP Foundation

**Goal**: 将全部 `@deepseek-ai/*` 依赖、冷却期放行列表、`pnpm-lock.yaml` 与平台模块表对齐 `@deepseek-ai/dsh@0.4.0-alpha.1`。

**Independent Test**: `[Unit: Function I/O]` 运行 `pnpm peers check`、`pnpm dedupe --check` 与 `pnpm test:code -- tests/dependency-versions.test.ts` 全部通过。

- [X] T002 [US1] 更新 `package.json` 中全部 `@deepseek-ai/dsh-*` devDependencies 为 `0.4.0-alpha.1`，对齐 `@deepseek-ai/cordis` (`~4.2.2-alpha.3`)、`@deepseek-ai/cordis-plugin-loader` (`~1.2.2-alpha.3`)、`@deepseek-ai/schemastery` (`~3.20.2-alpha.3`)，遵循 `specs/036-upgrade-dsh-0-4/data-model.md` 第 1 节实体约束
- [X] T003 [US1] 更新 `pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude` 以放行 `@deepseek-ai/dsh-*@0.4.0-alpha.1` 及核心配套包并运行 `pnpm install` 刷新 `pnpm-lock.yaml`，遵循 `specs/036-upgrade-dsh-0-4/data-model.md` `minimumReleaseAgeExclude` 规则
- [X] T004 [US1] 将 `pnpm-lock.yaml` 中新解析的全部 `@deepseek-ai/*` 传递依赖版本补充至 `pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude`，运行 `pnpm peers check`、`pnpm dedupe --check` 与 `pnpm test:code -- tests/dependency-versions.test.ts` 校验版本唯一性与 peer 一致性
- [X] T005 [US1] 对照 `node_modules/@deepseek-ai/dsh-client-web/src/platform.ts` 核对并同步更新 `tsdown.config.ts` 的 `PLATFORM_MODULES`（引用 `specs/036-upgrade-dsh-0-4/data-model.md` `PLATFORM_MODULES`）

**Checkpoint**: 全部 `@deepseek-ai/*` 依赖安装、锁定与 peer 校验均已对齐 `0.4.0-alpha.1`

---

## Phase 3: User Story 2 - 工作区工具适配环境模型 (Priority: P1)

**Goal**: 将 `workspace_list`、`workspace_create`、`workspace_rename`、`workspace_remove` 迁移为读取 `defaultEnvironmentId` 与 `registry.environments.mainDirectory`，通过本地文件系统检查目录状态。

**Independent Test**: `[Unit: Function I/O]` 运行 `pnpm test:code -- tests/workspace-tools.test.ts tests/contract.test.ts tests/plugin.test.ts` 全部通过。

### Tests for User Story 2

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [X] T006 [US2] 更新 `tests/workspace-tools.test.ts` 中的工作区桩与边界用例（覆盖 `WorkspaceLike.defaultEnvironmentId`、`WorkspaceRegistryLike.environments.mainDirectory`、真实隔离 `mkdtemp` 临时目录与普通文件的 `checkDirectoryStatus` 边界、`workspace_remove` 在 `registry.delete` 前读取主目录），并验证在未适配实现下失败

### Implementation for User Story 2

- [X] T007 [P] [US2] 更新 `src/types.ts` 中 `WorkspaceLike`（新增 `defaultEnvironmentId`，移除 `path` 与 `status()`）、`WorkspaceRegistryLike`（新增 `environments`）与 `SessionHeaderLike.origin`（扩展为 `'subagent' | 'side' | 'rewind'`），引用 `specs/036-upgrade-dsh-0-4/data-model.md` `WorkspaceLike.defaultEnvironmentId`、`WorkspaceRegistryLike.environments` 与 `SessionHeaderLike.origin`
- [X] T008 [US2] 更新 `src/workspace-tools.ts`，新增可注入纯异步函数 `checkDirectoryStatus(directory)`（基于 `node:fs/promises` `stat`），将 `workspaceView`（`WorkspaceView.path`、`WorkspaceView.status`）与 `workspace_remove` 迁移为通过 `registry.environments.mainDirectory(workspace.defaultEnvironmentId)` 读取主目录并在 `delete` 前读取路径
- [X] T009 [US2] 运行 `pnpm test:code -- tests/workspace-tools.test.ts tests/contract.test.ts tests/plugin.test.ts` 验证工作区工具行为与 14 个工具契约通过

**Checkpoint**: 工作区工具全部通过源码测试与契约测试

---

## Phase 4: User Story 3 - 客户端配置页与 Cordis 关联键名适配 (Priority: P1)

**Goal**: 适配 `ModelSelect` 必选属性 `useProjection` 并将客户端服务键名迁至冒号分隔符，确保客户端类型检查、构建与插件配置页交互正常。

**Independent Test**: `[Unit: Function I/O]` 运行 `pnpm typecheck`、`pnpm test:code` 与 `pnpm build` 通过；`[Real-Device: DSH]` 在 Phase 5 隔离实例中完成配置页浏览器验证。

- [X] T010 [P] [US3] 更新 `src/client/index.ts` 中 `inject` 与 `ctx.inject` 的关联服务键名为 `'remote:models'` 与 `'remote:agentPresets'`（引用 `specs/036-upgrade-dsh-0-4/data-model.md` 第 3 节）
- [X] T011 [P] [US3] 更新 `src/client/config-page.tsx`，定义模块级 `NO_SESSION_PROJECTION` 并向 `<ModelSelect />` 传入 `useProjection={NO_SESSION_PROJECTION}`（引用 `specs/036-upgrade-dsh-0-4/data-model.md` 第 3 节 `<ModelSelect />`）
- [X] T012 [US3] 运行 `pnpm typecheck`、`pnpm test:code -- tests/config-form.test.ts tests/model-defaults.test.ts tests/preset-defaults.test.ts tests/preset-select.test.ts` 与 `pnpm build` 验证客户端类型、单测及打包产物测试通过

**Checkpoint**: 前后端代码与单元测试全部编译通过且产物新鲜

---

## Phase 5: User Story 4 - 文档同步与隔离实机回归 (Priority: P2)

**Goal**: 更新技术文档与变更日志，并在四重隔离的 `@deepseek-ai/dsh@0.4.0-alpha.1` 上完成前后端与浏览器实机回归测试。

**Independent Test**: `[Real-Device: DSH]` 隔离实例运行后端用例与浏览器配置页用例全部通过且控制台零报错。

- [X] T013 [P] [US4] 更新 `docs/known-risks.md`（当前对齐宿主版本 `0.4.0-alpha.1`）与 `docs/how-it-works.md`（工作区接口读取 `environments.mainDirectory` 说明）
- [X] T014 [P] [US4] 更新 `CHANGELOG.md` 的 `## Unreleased` 节，记录升级至 `dsh-v0.4.0-alpha.1` 与适配变更
- [X] T015 [US4] 运行 `pnpm format && pnpm run full-check` 确认静态检查、全部源码单测、构建与产物测试通过
- [X] T016 [US4] 使用 `.dsh/skills/real-device-test/` 在四重隔离的 `@deepseek-ai/dsh@0.4.0-alpha.1` 宿主上执行实机后端（激活装载、工作区与会话工具调用、热更新）与浏览器测试（插件页、配置页 `<ModelSelect />` 展开选择与开关保存、控制台零报错），清理运行目录并在 `specs/036-upgrade-dsh-0-4/rdt-report.md` 记录脱敏报告

**Checkpoint**: 隔离实机测试通过且报告归档完成

---

## Phase 6: Polish & Final Gate

**Purpose**: 最终宪章合规审查与全量质量门禁

- [X] T017 审查全部测试边界、脚本输出与公开引用（无本机绝对路径），再运行一次 `pnpm format && pnpm run full-check` 确认退出码为 0

---

## Dependencies & Execution Order

- **Phase 2 (US1)** 必须在 Phase 3、Phase 4 之前完成，使 `node_modules` 类型与运行包全部切至 `0.4.0-alpha.1`。
- **Phase 3 (US2)** 与 **Phase 4 (US3)** 在 Phase 2 完成后可并行推进，均独立可测。
- **Phase 5 (US4)** 依赖 Phase 2、Phase 3 与 Phase 4 全部完成（特别是 `T016` 实机测试依赖 `full-check` 通过后的新鲜 `dist/`）。
- **Phase 6 (Polish)** 在 Phase 5 之后执行。
