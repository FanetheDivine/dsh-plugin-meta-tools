# Feature Specification: 升级 DSH 依赖并适配 dsh-v0.4.0-alpha.1

**Feature Branch**: `feat/036-upgrade-dsh-0-4`

**Created**: 2026-12-24

**Status**: Approved

**Input**: User description: "调查 deepseek-harness 的 dsh-v0.4.0-alpha.1 升级是否有破坏性变更" -> "需要升级"

## Clarifications

### Session 2026-12-24

- Q: 在 `dsh-v0.4.0-alpha.1` 中工作区支持配置多个本地目录，本插件工作区工具（`workspace_list`、`workspace_create`、`workspace_rename`）的返回视图应采用哪种契约范围？ → A: Option A - 仅保持现有字段（`path` 返回默认环境主目录，`status` 检查主目录是否存在），不改动既有 14 个工具的参数与输出结构。

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 宿主依赖对齐 dsh-v0.4.0-alpha.1 (Priority: P1)

维护者需要将插件的 `@deepseek-ai/dsh-*`、`@deepseek-ai/cordis`、`@deepseek-ai/cordis-plugin-loader`、`@deepseek-ai/schemastery` 依赖及锁文件全部对齐 `@deepseek-ai/dsh@0.4.0-alpha.1`，保证插件与新版本宿主共享同一套运行时实例与类型契约。

**Why this priority**: 依赖版本与宿主一致是插件被新版 DSH 正常装载与构建的前提。

**Independent Test**: `[Unit: Function I/O]` 检查 `package.json`、`pnpm-workspace.yaml` 与 `pnpm-lock.yaml` 的版本一致性及 `pnpm peers check`、`pnpm dedupe --check`、`tests/dependency-versions.test.ts` 通过情况。

**Acceptance Scenarios**:

1. **Given** `@deepseek-ai/dsh@0.4.0-alpha.1` 在 npm 上声明了宿主及配套包版本，**When** 更新 `package.json`、`pnpm-workspace.yaml` 并执行依赖安装，**Then** 全部 `@deepseek-ai/dsh-*` 直接依赖精确锁定为 `0.4.0-alpha.1`，`cordis` 系列与 `schemastery` 对齐目标宿主声明，且锁文件中全部 `@deepseek-ai/*` 传递依赖版本唯一。
2. **Given** `minimumReleaseAgeExclude` 配置了预发布放行列表，**When** 运行 `tests/dependency-versions.test.ts`，**Then** 全部 `@deepseek-ai/dsh-*@0.4.0-alpha.1` 直接依赖及 `@deepseek-ai/*` 锁文件条目均通过校验。

---

### User Story 2 - 工作区工具适配环境模型 (Priority: P1)

用户和 AI 在 `dsh-v0.4.0-alpha.1` 宿主上使用工作区工具（`workspace_list`、`workspace_create`、`workspace_rename`、`workspace_remove`）时，插件需要通过工作区默认环境（`defaultEnvironmentId`）与注册表 `environments` 读取主目录并检查目录存在性，保持工具可用且行为稳定。

**Why this priority**: `dsh-v0.4.0-alpha.1` 移除了 `Workspace.path` 与 `Workspace.status()`，未适配时工作区工具在运行期直接报错或返回 `undefined`。

**Independent Test**: `[Unit: Function I/O]` 运行 `tests/workspace-tools.test.ts` 验证四个工作区工具的正常输出、目录缺失状态与错误分支。

**Acceptance Scenarios**:

1. **Given** 工作区记录不再提供 `path` 与 `status()`，而是通过 `defaultEnvironmentId` 关联 `registry.environments`，**When** 调用 `workspace_list`、`workspace_create` 或 `workspace_rename`，**Then** 返回的工作区视图准确包含默认环境主目录 `path` 与实时目录存在性 `status`（`ok` 或 `missing-dir`）。
2. **Given** 已注册工作区指向不存在的目录，**When** 调用 `workspace_list` 并渲染文本输出，**Then** 输出包含 `status: 'missing-dir'` 与 `directory missing` 提示。
3. **Given** 调用 `workspace_remove` 移除已注册工作区，**When** 移除成功，**Then** 返回结果中的 `path` 为被移除工作区原默认环境的主目录。

---

### User Story 3 - 客户端配置页与 Cordis 关联键名适配 (Priority: P1)

用户在 `dsh-v0.4.0-alpha.1` 插件管理页打开本插件配置页时，模型选择器、预设选择器与工具开关必须正常加载、交互和保存，控制台无报错；客户端入口的服务注入需使用新版 `:` 关联分隔符。

**Why this priority**: `dsh-v0.4.0-alpha.1` 的 `ModelSelect` 新增必选 `useProjection` prop，未适配时升级构建会类型报错并在渲染配置页时崩溃。

**Independent Test**: `[Unit: Function I/O]` 通过 `pnpm run full-check` 验证类型检查、构建与产物校验；`[Real-Device: DSH]` 在隔离 `dsh@0.4.0-alpha.1` 宿主上验证插件装载、配置页打开与保存交互。

**Acceptance Scenarios**:

1. **Given** 宿主客户端使用 `dsh-v0.4.0-alpha.1` 的 `ModelSelect` 组件与 Cordis 关联服务规则，**When** 编译并打包插件，**Then** `pnpm typecheck` 与 `pnpm build` 顺利通过且无缺少 `useProjection` 的类型错误。
2. **Given** 在隔离 `dsh@0.4.0-alpha.1` 实例中打开“插件”页的元工具配置页，**When** 渲染并交互默认模型选择器、默认预设选择器与工具开关并点击保存，**Then** 页面无运行期异常，配置保存成功且热重载生效。
3. **Given** 客户端入口 `src/client/index.ts` 注入 `remote:models` 与 `remote:agentPresets`，**When** 插件在浏览器加载并运行，**Then** 模型目录与预设名册服务正常挂载与加载。

---

### User Story 4 - 文档同步与隔离实机回归 (Priority: P2)

维护者需要同步更新技术文档中的宿主版本说明，并在隔离的 `dsh@0.4.0-alpha.1` 真实宿主上完成后端工具链、热更新与前端配置页端到端验证。

**Why this priority**: 遵循宪章原则 II 与原则 III，确保文档口径与真实宿主表现一致。

**Independent Test**: `[Real-Device: DSH]` 在独立 `DSH_HOME`、独立 profile 与隔离 `test-workspace` 中运行 `dsh@0.4.0-alpha.1` 实机测试全部通过，且 `pnpm format && pnpm run full-check` 通过。

**Acceptance Scenarios**:

1. **Given** 插件已适配并构建为最新产物，**When** 在隔离 `dsh@0.4.0-alpha.1` 宿主中执行装载、工具调用、配置热重载与浏览器配置页测试，**Then** 全部用例通过且控制台零报错。
2. **Given** 目标宿主版本与工作区接口机制已变更，**When** 检查 `docs/known-risks.md`、`docs/how-it-works.md` 与 `CHANGELOG.md`，**Then** 文档准确反映 `0.4.0-alpha.1` 的宿主版本与环境读取机制。

---

### Edge Cases

- 工作区默认环境对应的主目录在磁盘上已被移动或删除时，`workspace_list` 不抛出异常，返回 `status: 'missing-dir'`。
- 在 `workspace_remove` 时，若获取默认环境主目录时环境记录异常缺失或不可读，应安全降级或给出明确错误而不导致未捕获崩溃。
- 配置页中 `<ModelSelect>` 调用 `useProjection('agentTeam', ...)` 时，配置页上下文不存在会话投影，传入的安全实现不能引发报错或无限重渲染。
- 旧配置中若包含 `pi-ai` 1.11.0 已移除的模型 ID 或推理档位，配置页与 `session_create`/`session_model` 应按既有错误提示正常暴露失效原因而非静默崩溃。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `package.json` 中全部 `@deepseek-ai/dsh-*` 依赖 MUST 精确锁定为 `0.4.0-alpha.1`，`@deepseek-ai/cordis`、`@deepseek-ai/cordis-plugin-loader` 与 `@deepseek-ai/schemastery` MUST 对齐 `@deepseek-ai/dsh@0.4.0-alpha.1` 声明的版本范围。
- **FR-002**: `pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude` MUST 同步更新为全部 `@deepseek-ai/*` 锁定版本，且 `pnpm-lock.yaml` 满足传递依赖唯一性校验。
- **FR-003**: 工作区工具（`workspace_list`、`workspace_create`、`workspace_rename`、`workspace_remove`）与 `src/types.ts` 中的工作区契约 MUST 适配 `dsh-v0.4.0-alpha.1` 的环境模型，通过 `workspace.defaultEnvironmentId` 与 `registry.environments` 获取主目录并检查目录存在性。
- **FR-004**: `src/client/config-page.tsx` MUST 向 `<ModelSelect />` 传递 `useProjection` 属性以适配 `dsh-v0.4.0-alpha.1` 的组件签名与运行时调用。
- **FR-005**: `src/client/index.ts` 中的 Cordis 关联服务键名 MUST 从 `'remote.models'`、`'remote.agentPresets'` 迁移为 `'remote:models'`、`'remote:agentPresets'`。
- **FR-006**: `src/types.ts` 中的 `SessionHeaderLike.origin` MUST 兼容宿主最新 `SessionOrigin` 联合类型（`'subagent' | 'side' | 'rewind'`）。
- **FR-007**: `tests/` MUST 同步更新工作区环境模型桩、客户端测试桩与依赖版本校验，并在代码改动后通过 `pnpm format && pnpm run full-check`。
- **FR-008**: 变更完成后 MUST 更新相关技术文档（`docs/known-risks.md`、`docs/how-it-works.md` 等）与 `CHANGELOG.md`（按分支规则），并在隔离的 `@deepseek-ai/dsh@0.4.0-alpha.1` 实机环境中完成前后端验证。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% 的 `@deepseek-ai/*` 依赖与 `@deepseek-ai/dsh@0.4.0-alpha.1` 及其声明版本一致，`pnpm peers check` 与 `pnpm dedupe --check` 通过。
- **SC-002**: `pnpm format && pnpm run full-check` 退出码为 0（包含 typecheck、biome lint、全部源码单元测试、tsdown 构建与产物测试）。
- **SC-003**: 在四重隔离的 `dsh@0.4.0-alpha.1` 真实宿主上，工作区工具、会话工具、配置热重载及配置页（含模型选择器、预设选择器、14 个工具开关）全部通过验证且控制台零报错。

## Assumptions

- 本次升级保持既有 14 个元工具的名称、参数与输出字段结构不变（`WorkspaceView` 保持现有 `path` 与 `status` 字段对应默认环境主目录），不新增未请求的工具、字段或管理动作。
- 本机需具备可从 npm 拉取 `@deepseek-ai/dsh@0.4.0-alpha.1` 的网络环境及 Chrome 浏览器以完成隔离实机验证。
