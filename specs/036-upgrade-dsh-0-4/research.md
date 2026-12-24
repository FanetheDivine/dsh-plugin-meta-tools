# Research: 升级 DSH 依赖并适配 dsh-v0.4.0-alpha.1

## External References

| Source | Public URL | Cached Path |
| --- | --- | --- |
| DSH v0.4.0-alpha.1 Release Notes | https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v0.4.0-alpha.1 | — |
| workspace-environment 升级指南 | https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.4.0-alpha.1/docs/upgrade-guide/v0.4.0-alpha.1/workspace-environment/guide.zh.md | — |
| cordis-associate-colon 升级指南 | https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.4.0-alpha.1/docs/upgrade-guide/v0.4.0-alpha.1/cordis-associate-colon/guide.zh.md | — |
| pi-ai-1-11-model-catalog 升级指南 | https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.4.0-alpha.1/docs/upgrade-guide/v0.4.0-alpha.1/pi-ai-1-11-model-catalog/guide.zh.md | — |
| Workspace types 源码 | https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.4.0-alpha.1/packages/workspace/workspace/src/types.ts | — |
| ModelSelect 源码 | https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.4.0-alpha.1/packages/client/ui-model-selection/src/client/ModelSelect.tsx | — |
| ui-session index 源码 | https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.4.0-alpha.1/packages/client/ui-session/src/client/index.ts | — |

## Repository Findings

- 当前仓库 `package.json` 锁定全套 `@deepseek-ai/dsh-*` devDependencies 为 `0.3.0-rc.1`，`@deepseek-ai/cordis` 为 `~4.2.0`，`@deepseek-ai/cordis-plugin-loader` 为 `~1.2.0`，`@deepseek-ai/schemastery` 为 `~3.20.0`，`engines.node` 为 `^24.22.3 || >=26.13.1`。
- npm 上 `@deepseek-ai/dsh@0.4.0-alpha.1` 已发布，其 `dependencies` 声明 `@deepseek-ai/cordis` 为 `~4.2.2-alpha.3`、`@deepseek-ai/cordis-plugin-loader` 为 `~1.2.2-alpha.3`、`@deepseek-ai/schemastery` 为 `~3.20.2-alpha.3`，其余 `@deepseek-ai/dsh-*` 均为 `0.4.0-alpha.1`。
- `tests/dependency-versions.test.ts` 要求全部 `@deepseek-ai/dsh-*` 直接依赖锁定到同一确切版本，并与 `pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude` 一一对应。
- `src/workspace-tools.ts` 与 `src/types.ts` 当前直接读取 `workspace.path` 并调用 `await workspace.status()`；在 `dsh-v0.4.0-alpha.1` 中这两个成员已从 `@deepseek-ai/dsh-workspace` 的 `Workspace` 移除，改为通过 `Workspace.defaultEnvironmentId` 与 `ctx.workspaceRegistry.environments.mainDirectory(id)` 读取主目录并自行检查目录存在性。
- `src/client/config-page.tsx` 通过源码子路径复用 `@deepseek-ai/dsh-client-ui-model-selection/src/client/ModelSelect.tsx`；`dsh-v0.4.0-alpha.1` 的 `ModelSelect` 新增必选 prop `useProjection` 并在组件体无条件调用 `useProjection('agentTeam', ...)`。
- `src/client/index.ts` 中 `inject` 与 `ctx.inject` 使用 `'remote.models'` 与 `'remote.agentPresets'`；`dsh-v0.4.0-alpha.1` 已将 Cordis 关联服务键名分隔符从 `.` 改为 `:`。
- `src/types.ts` 中 `SessionHeaderLike.origin` 当前仅声明 `'subagent'`，而 `dsh-v0.4.0-alpha.1` 的 `SessionOrigin` 包含 `'subagent' | 'side' | 'rewind'`。
- `tests/workspace-tools.test.ts` 中的测试桩目前按 `workspace.path` 与 `workspace.status()` 构造，需同步适配为环境模型桩。
- `.specify/constitution.md` 原则 I 要求升级时同步校验 `pnpm-lock.yaml` 中的传递依赖与 `peerDependencies` 并更新 `minimumReleaseAgeExclude`；原则 II 要求更新单元测试，并在 `dsh` 版本变更及涉及前端 UI 变更时执行四重隔离实机测试。

## Technical Decisions

### Decision 1: 宿主与配套包版本锁定策略

- **Decision**: 将 `package.json` 中全部 `@deepseek-ai/dsh-*` devDependencies 锁定为 `0.4.0-alpha.1`，`@deepseek-ai/cordis` 对齐 `~4.2.2-alpha.3`，`@deepseek-ai/cordis-plugin-loader` 对齐 `~1.2.2-alpha.3`，`@deepseek-ai/schemastery` 对齐 `~3.20.2-alpha.3`；更新 `pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude` 覆盖全部 `@deepseek-ai/dsh-*@0.4.0-alpha.1` 与锁文件中全部 `@deepseek-ai/*` 传递依赖版本。
- **Rationale**: 与 npm 已发布的 `@deepseek-ai/dsh@0.4.0-alpha.1` 声明完全一致，避免共享运行时多实例与传递 `peerDependencies` 冲突，符合宪章原则 I。
- **Alternatives considered**: 仅更新 `@deepseek-ai/dsh-*` 而保留旧 `~4.2.0` / `~1.2.0` / `~3.20.0` 范围，可能在 pnpm lockfile 解析时遗留旧版 `cordis` 子包传递依赖。

### Decision 2: 工作区环境读取与目录状态检查方式

- **Decision**:
  - `WorkspaceLike` 声明 `readonly defaultEnvironmentId: string`，移除 `path` 与 `status()`；`WorkspaceRegistryLike` 声明 `readonly environments: { mainDirectory(id: string): string }`。
  - 新增纯异步目录检查函数 `checkDirectoryStatus(directory: string): Promise<'ok' | 'missing-dir'>`，通过 `node:fs/promises` 的 `stat(directory)` 判断 `stats.isDirectory()`，并在 `WorkspaceToolDeps` 中支持可选注入 `checkDirectoryStatus` 以便单元测试确定性覆盖。
  - `workspace_remove` 在调用 `await registry.delete(id)` 之前先调用 `registry.environments.mainDirectory(workspace.defaultEnvironmentId)` 读取主目录。
- **Rationale**: 官方 `workspace-environment` 升级指南明确建议插件通过本地文件系统检查目录替代 `workspace.status()`；同时删除工作区时会一并清除其所属环境，必须在 `delete` 前读取主目录；支持依赖注入与真实临时目录覆盖，符合宪章原则 II 确定性测试要求。
- **Alternatives considered**: 依赖 `registry.environments.unavailable()`，会要求插件声明并 mock 整个 `EnvironmentResource` 列表与宿主的不可用判定逻辑，耦合度更高。

### Decision 3: `ModelSelect` `useProjection` 适配方案

- **Decision**: 在 `src/client/config-page.tsx` 定义模块级常量 `NO_SESSION_PROJECTION`，类型为 `ComponentProps<typeof ModelSelect>['useProjection']`，实现为 `(_key, selector) => selector(undefined)`，作为 `useProjection` 属性传给 `<ModelSelect />`。
- **Rationale**: 插件配置页挂载在 `plugins.row.config` 全局插件管理槽位，处于会话作用域之外，不存在 `agentTeam` 投影；传入稳定的 `selector(undefined)` 调用完全匹配 `UseProjection` 泛型签名，使 `teamEnabled` 恒为 `false`，零额外状态与重渲染开销。
- **Alternatives considered**: 通过 `useCallback` 在组件内生成内联箭头函数（每次渲染产生新函数引用，虽不触发 `useEffect` 但不如模块级常量稳定）；或自建替代组件（违背宪章原则 VI 优先复用宿主组件的约束）。

### Decision 4: Cordis 关联服务键名迁移

- **Decision**: 将 `src/client/index.ts` 中的 `'remote.models'` 与 `'remote.agentPresets'` 分别改为 `'remote:models'` 与 `'remote:agentPresets'`，保持属性访问 `ctx.remote.models` 与 `scoped.remote.agentPresets` 不变。
- **Rationale**: 遵循 `cordis-associate-colon` 升级指南，避免后续版本移除 `.` → `:` 静默兼容层时失效。
- **Alternatives considered**: 暂时依赖兼容层保持 `.` 写法，会在未来版本直接触发注入失效。

### Decision 5: `SessionHeaderLike.origin` 与平台模块表核对

- **Decision**: 将 `src/types.ts` 中 `SessionHeaderLike.origin` 扩展为 `'subagent' | 'side' | 'rewind'`；在安装 `0.4.0-alpha.1` 依赖后，对照 `node_modules/@deepseek-ai/dsh-client-web/src/platform.ts` 核对 `tsdown.config.ts` 的 `PLATFORM_MODULES` 列表是否需要增删条目。
- **Rationale**: 使类型契约与宿主 `SessionOrigin` 对齐，并确保浏览器产物维持准确的 external 边界。
- **Alternatives considered**: 保持 `origin?: 'subagent'`，会在接触实际 `SessionHeader` 类型时收窄不匹配。
