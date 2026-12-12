# Data Model: 升级 DSH 依赖至 0.3.0-rc.1

本次升级不新增工具、配置字段或持久化数据结构，主要涉及依赖清单、构建外部表、客户端接口映射与测试支撑路径的对齐关系。

## 1. 依赖与版本对齐清单

| 实体 | 位置 | 目标口径 | 约束 |
| --- | --- | --- | --- |
| DSH 子包依赖 | `package.json` `devDependencies` | `0.3.0-rc.1` | 全部 `@deepseek-ai/dsh-*` 精确锁定同一版本 |
| 核心宿主框架依赖 | `package.json` `devDependencies` | `cordis: ~4.2.0`、`cordis-plugin-loader: ~1.2.0`、`schemastery: ~3.20.0` | 与 `@deepseek-ai/dsh@0.3.0-rc.1` 的 `dependencies` 一致 |
| 客户端 React 依赖 | `package.json` `devDependencies` | `react` / `react-dom: ^19.3.1`、`@types/react` / `@types/react-dom: ~19.3.0` | 与宿主 React 19 运行时对齐 |
| Node.js 运行要求 | `package.json` `engines.node` | `^24.22.3 || >=26.13.1` | 与 `@deepseek-ai/dsh@0.3.0-rc.1` 的 `engines.node` 一致 |
| 冷却期放行列表 | `pnpm-workspace.yaml` `minimumReleaseAgeExclude` | 全部直属 `@deepseek-ai/dsh-*@0.3.0-rc.1` | 每个直属 `@deepseek-ai/dsh-*` 均需列出 |

## 2. 客户端外部模块与接口映射

| 模块/接口 | 所属边界 | 对齐规则 |
| --- | --- | --- |
| `PLATFORM_MODULES` | `tsdown.config.ts` | 对齐 `@deepseek-ai/dsh-client-web@0.3.0-rc.1` 的 `src/platform.ts`，并放行动态平台包的 `/client` 子路径 |
| 模型目录类型 | `src/client/model-defaults.ts` | `ModelCatalogModel` 来自 `@deepseek-ai/dsh-api-settings-controller/types`；`ModelSelection` 来自 `@deepseek-ai/dsh-api-remotes/client` |
| 客户端服务声明 | `src/client/index.ts` | `inject` 声明 `['slots', 'locale', 'configForms', 'remote', 'remote.models']` |
| `ModelSelect` 透传属性 | `src/client/config-page.tsx` | 从 `ConfigPageProps` 透传 `useMobile` 与 `useDocumentPortal` |
| 测试原语解析 | `tests/support/primitives.ts`、`vitest.config.ts` | 解析 `@deepseek-ai/dsh-client-ui-primitives/src/client/*`，覆盖根路径与 `/client` 别名 |
