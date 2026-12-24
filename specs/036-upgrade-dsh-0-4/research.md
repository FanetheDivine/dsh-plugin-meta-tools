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

## Repository Findings

- 当前仓库 `package.json` 锁定全套 `@deepseek-ai/dsh-*` devDependencies 为 `0.3.0-rc.1`，`@deepseek-ai/cordis` 为 `~4.2.0`，`@deepseek-ai/cordis-plugin-loader` 为 `~1.2.0`，`@deepseek-ai/schemastery` 为 `~3.20.0`，`engines.node` 为 `^24.22.3 || >=26.13.1`。
- npm 上 `@deepseek-ai/dsh@0.4.0-alpha.1` 已发布，其 `dependencies` 声明 `@deepseek-ai/cordis` 为 `~4.2.2-alpha.3`、`@deepseek-ai/cordis-plugin-loader` 为 `~1.2.2-alpha.3`、`@deepseek-ai/schemastery` 为 `~3.20.2-alpha.3`，其余 `@deepseek-ai/dsh-*` 均为 `0.4.0-alpha.1`。
- `tests/dependency-versions.test.ts` 要求全部 `@deepseek-ai/dsh-*` 直接依赖锁定到同一确切版本，并与 `pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude` 一一对应。
- `src/workspace-tools.ts` 与 `src/types.ts` 当前直接读取 `workspace.path` 并调用 `await workspace.status()`；在 `dsh-v0.4.0-alpha.1` 中这两个成员已从 `@deepseek-ai/dsh-workspace` 的 `Workspace` 移除，改为通过 `Workspace.defaultEnvironmentId` 与 `ctx.workspaceRegistry.environments.mainDirectory(id)` 读取主目录并自行检查目录存在性。
- `src/client/config-page.tsx` 通过源码子路径复用 `@deepseek-ai/dsh-client-ui-model-selection/src/client/ModelSelect.tsx`；`dsh-v0.4.0-alpha.1` 的 `ModelSelect` 新增必选 prop `useProjection` 并在组件体无条件调用 `useProjection('agentTeam', ...)`。
- `src/client/index.ts` 中 `inject` 与 `ctx.inject` 使用 `'remote.models'` 与 `'remote.agentPresets'`；`dsh-v0.4.0-alpha.1` 已将 Cordis 关联服务键名分隔符从 `.` 改为 `:`（当前版本保留静默过渡兼容，推荐迁移到 `'remote:models'` 与 `'remote:agentPresets'`）。
- `src/types.ts` 中 `SessionHeaderLike.origin` 当前仅声明 `'subagent'`，而 `dsh-v0.4.0-alpha.1` 的 `SessionOrigin` 包含 `'subagent' | 'side' | 'rewind'`。
- `tests/workspace-tools.test.ts` 中的测试桩目前按 `workspace.path` 与 `workspace.status()` 构造，需同步适配为环境模型桩。
- `.specify/constitution.md` 原则 I 要求升级时同步校验 `pnpm-lock.yaml` 中的传递依赖与 `peerDependencies` 并更新 `minimumReleaseAgeExclude`；原则 II 要求更新单元测试，并在 `dsh` 版本变更及涉及前端 UI 变更时执行四重隔离实机测试。

## Technical Decisions

*Pending `/speckit-plan` Phase 0.*
