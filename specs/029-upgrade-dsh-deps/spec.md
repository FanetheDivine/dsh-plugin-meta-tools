# Feature Specification: 升级 DSH 依赖至最新版本

**Feature Branch**: `chore/029-upgrade-dsh-deps`

**Created**: 2026-12-12

**Status**: Waived

**Input**: User description: "要求将 dsh 依赖升级到最新版本。"

## Open Decisions

无。

## Clarifications

### Session 2026-12-12

- [D-001] Q: 目标 DSH 版本口径？ -> A: 升级至 `0.3.0-rc.1`（当前 npm 已发布的最新版本）。`@deepseek-ai/dsh-*` 全部锁定为 `0.3.0-rc.1`；`@deepseek-ai/cordis`、`@deepseek-ai/cordis-plugin-loader` 与 `@deepseek-ai/schemastery` 对齐 `@deepseek-ai/dsh@0.3.0-rc.1` 声明的 `~4.2.0`、`~1.2.0` 与 `~3.20.0`。
- [D-002] Q: 宿主变更的适配边界？ -> A: 仅做兼容性适配，保持既有 14 个工具契约与用户可见功能。随宿主 `0.3.0-rc.1` 同步更新 `react`/`react-dom` 至 React 19、`engines.node` 至 `^24.22.3 || >=26.13.1`，并适配客户端远程目录、Slot 标准 props 与服务端契约类型。
- [D-003] Q: 非 `@deepseek-ai/*` 第三方依赖是否保持现状？ -> A: 除宿主客户端运行时要求的 `react`、`react-dom`、`@types/react`、`@types/react-dom` 升级至 React 19 外，其余第三方依赖保持现状。
- [D-004] Q: `minimumReleaseAgeExclude` 如何维护？ -> A: `pnpm-workspace.yaml` 中的 `minimumReleaseAgeExclude` 全量列出所有 `@deepseek-ai/dsh-*@0.3.0-rc.1` 直接依赖。
- [D-005] Q: 实机测试与交付口径？ -> A: 用户要求串行执行实机测试、自行合并收尾与合并 PR，并在任务结束后发布 npm 版本；实机测试覆盖宿主 `0.3.0-rc.1` 的装载、工具调用、配置热更新与前端配置页。

## Review Record

- 2026-12-12 | Decision: Waived | Scope: current full document | Open items: none | Risks: 用户明确授权自行推进、合并与发版，规格与计划跳过逐轮送审；`0.3.0-rc.1` 宿主将前端运行时切至 React 19 并提高 Node.js 版本要求至 `^24.22.3 || >=26.13.1`，需以完整检查与实机测试验证兼容性。

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 宿主依赖对齐目标版本 (Priority: P1)

维护者需要插件全部 `@deepseek-ai/*` 与宿主运行时依赖对齐 `@deepseek-ai/dsh@0.3.0-rc.1`，避免宿主加载时产生重复实例或版本契约错位。

**Why this priority**: 依赖版本一致是插件在新版宿主下正确装载和运行的前提。

**Independent Test**: 检查 `package.json`、`pnpm-workspace.yaml` 与 `pnpm-lock.yaml` 中的依赖版本均对齐 `0.3.0-rc.1` 及配套子包版本，且 `pnpm install` 顺利完成。

**Acceptance Scenarios**:

1. **Given** `@deepseek-ai/dsh@0.3.0-rc.1` 声明了宿主与子包版本，**When** 检查 `package.json` 的 `devDependencies`，**Then** 全部 `@deepseek-ai/dsh-*` 精确锁定为 `0.3.0-rc.1`，`cordis` 系列与 `schemastery` 对齐该版本 `dsh` 的声明，客户端 React 依赖对齐 React 19。
2. **Given** `pnpm-workspace.yaml` 配置了 `minimumReleaseAgeExclude`，**When** 执行干净依赖安装，**Then** 全部 `@deepseek-ai/dsh-*@0.3.0-rc.1` 依赖均在放行列表中并安装成功。

---

### User Story 2 - 既有插件能力在新版依赖下保持可用 (Priority: P1)

插件开发者与用户在依赖升级后，需要工作区工具、会话工具、客户端配置界面与打包产物在 `0.3.0-rc.1` 环境下全部可用且通过门禁。

**Why this priority**: 宿主在 `0.3.0-rc.1` 调整了客户端模型目录接口、React 19 运行时与部分测试契约，必须完成适配并验证。

**Independent Test**: 运行 `pnpm format && pnpm check` 与 `pnpm full-check`，全部静态检查、源码测试、构建与产物测试通过。

**Acceptance Scenarios**:

1. **Given** 宿主前端模型目录调用与类型契约在 `0.3.0-rc.1` 中发生变化，**When** 完成代码与测试适配后运行 `pnpm check`，**Then** 类型检查、lint 与全部源码测试通过。
2. **Given** 插件需要产出宿主入口与浏览器入口，**When** 运行 `pnpm full-check`，**Then** 构建成功且全部产物测试通过。

---

### User Story 3 - 实机测试、文档同步与版本发布 (Priority: P2)

维护者需要依托 `dsh@0.3.0-rc.1` 完成实机端到端验证，并保持文档、变更记录、PR 合并与 npm 发布完整闭环。

**Why this priority**: 实机测试验证真实宿主装载、工具执行、前端页面渲染与 HMR 热更新行为，是发布前的最终防线。

**Independent Test**: 在隔离 profile 中链接安装本插件运行 `dsh@0.3.0-rc.1` 后端与浏览器用例全部通过，完成 PR 合并与 npm 发布。

**Acceptance Scenarios**:

1. **Given** `dsh@0.3.0-rc.1` 本地测试环境已搭建，**When** 串行运行后端与浏览器实机测试，**Then** 插件激活、工具调用、配置页渲染与 HMR 热更新均通过，并生成实机测试报告。
2. **Given** 全部代码、测试与文档变更通过检查，**When** 完成 PR 合并与主分支同步，**Then** 发布新的 npm patch 版本并归档变更日志。

---

### Edge Cases

- 本机开发环境中当前 Node.js 版本低于 `^24.22.3 || >=26.13.1` 时，记录环境版本差异并在实机与 CI 中分别核验运行结果。
- 实机测试占用隔离 profile 与固定 GUI 端口，必须串行执行并在结束后清理进程与临时 profile。
- 目标版本宿主若对 `PLATFORM_MODULES` 或动态客户端包导出做了调整，构建产物仍须保证仅 external 宿主提供的平台模块。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `package.json` 中全部 `@deepseek-ai/dsh-*` 依赖 MUST 精确锁定为 `0.3.0-rc.1`。
- **FR-002**: `package.json` 中 `@deepseek-ai/cordis`、`@deepseek-ai/cordis-plugin-loader` 与 `@deepseek-ai/schemastery` MUST 对齐 `@deepseek-ai/dsh@0.3.0-rc.1` 声明的版本（`~4.2.0`、`~1.2.0`、`~3.20.0`）。
- **FR-003**: `package.json` 中 `react` 与 `react-dom` MUST 升级至 `^19.3.1`，`@types/react` 与 `@types/react-dom` MUST 升级至 `~19.3.0`，`engines.node` MUST 对齐 `^24.22.3 || >=26.13.1`。
- **FR-004**: `pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude` MUST 列出全部 `@deepseek-ai/dsh-*@0.3.0-rc.1` 直接依赖，且 `pnpm-lock.yaml` 同步更新。
- **FR-005**: 代码与构建配置 MUST 适配 `0.3.0-rc.1` 引入的宿主 API、远程命名空间、组件接口与构建外部模块变更，保持既有 14 个工具契约不变。
- **FR-006**: `tests/` MUST 同步更新并验证升级后的前后端行为与打包产物。
- **FR-007**: `docs/` 与 `CHANGELOG.md` MUST 同步更新当前对齐的宿主版本、Node.js 版本要求与已知风险说明。
- **FR-008**: 变更完成后 MUST 串行执行基于 `dsh@0.3.0-rc.1` 的实机测试并记录报告，随后完成 PR 合并、清理与 npm 发版，并在交付汇报中写明变更前后版本号。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% 的 `@deepseek-ai/*` 依赖与 `@deepseek-ai/dsh@0.3.0-rc.1` 及其声明版本一致，`minimumReleaseAgeExclude` 覆盖全部 `@deepseek-ai/dsh-*` 直接依赖。
- **SC-002**: `pnpm install` 与 `pnpm full-check` 全部通过，退出码为 0。
- **SC-003**: 基于 `dsh@0.3.0-rc.1` 的实机后端测试、浏览器测试与热更新验证全部通过。
- **SC-004**: PR 成功合并至 `main`，worktree 清理完毕，且新的 npm 版本发布成功。

## Assumptions

- 实机测试依赖本机 Chrome（Playwright `channel: 'chrome'`）与可拉取 `@deepseek-ai/dsh@0.3.0-rc.1` 的 npm 网络环境。
- CI 在 Node 24 最新小版本上运行，满足 `^24.22.3` 要求。
