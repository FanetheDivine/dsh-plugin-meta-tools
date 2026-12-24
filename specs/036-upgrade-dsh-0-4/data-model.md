# Data Model: 升级 DSH 依赖并适配 dsh-v0.4.0-alpha.1

本次升级保持既有 14 个工具参数、输出字段与插件配置键不变，重点对齐依赖版本清单、工作区环境接口契约与客户端组件边界。

## 1. 依赖与版本对齐清单

| 实体 | 位置 | 目标口径 | 约束 |
| --- | --- | --- | --- |
| DSH 子包直接依赖 | `package.json` `devDependencies` | `0.4.0-alpha.1` | 全部 `@deepseek-ai/dsh-*` 精确锁定同一版本 |
| 核心宿主框架依赖 | `package.json` `devDependencies` | `cordis: ~4.2.2-alpha.3`、`cordis-plugin-loader: ~1.2.2-alpha.3`、`schemastery: ~3.20.2-alpha.3` | 与 `@deepseek-ai/dsh@0.4.0-alpha.1` 的 `dependencies` 一致 |
| 冷却期放行列表 | `pnpm-workspace.yaml` `minimumReleaseAgeExclude` | 全部 `@deepseek-ai/dsh-*@0.4.0-alpha.1` 与锁文件内全量 `@deepseek-ai/*` 锁定版本 | 每个直属与传递条目与 `pnpm-lock.yaml` 一致且版本唯一 |

## 2. 后端服务与数据契约映射

| 类型 / 接口 | 位置 | 适配内容 |
| --- | --- | --- |
| `WorkspaceLike` | `src/types.ts` | 保留 `id`、`title`、`sessionIds`、`createdAt`、`updatedAt`、`setTitle`；新增 `readonly defaultEnvironmentId: string`，移除 `path` 与 `status()` |
| `WorkspaceRegistryLike` | `src/types.ts` | 新增 `readonly environments: WorkspaceEnvironmentStoreLike`（含 `mainDirectory(id: string): string`） |
| `WorkspaceView` | `src/workspace-tools.ts` | 保持既有字段结构；`path` 来自 `registry.environments.mainDirectory(workspace.defaultEnvironmentId)`，`status` 来自本地目录 `stat` 检查（`'ok' | 'missing-dir'`） |
| `SessionHeaderLike` | `src/types.ts` | `origin` 扩展为 `'subagent' | 'side' | 'rewind'` |

## 3. 客户端服务注入与组件边界映射

| 接口 / 组件 | 位置 | 适配内容 |
| --- | --- | --- |
| `inject` 与 `ctx.inject` | `src/client/index.ts` | 关联服务键名使用 `'remote:models'` 与 `'remote:agentPresets'` |
| `<ModelSelect />` | `src/client/config-page.tsx` | 新增 `useProjection={NO_SESSION_PROJECTION}`（`(_key, selector) => selector(undefined)`），满足 `PropsRuntime<'conversation.input.model'>` 必选签名 |
| `PLATFORM_MODULES` | `tsdown.config.ts` | 与 `@deepseek-ai/dsh-client-web@0.4.0-alpha.1` 的 `src/platform.ts` 保持一致 |
