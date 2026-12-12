# Research: 升级 DSH 依赖至 0.3.0-rc.1

## 1. 目标版本与配套子包版本

- **Decision**: 目标宿主版本定为 `@deepseek-ai/dsh@0.3.0-rc.1`，全部 `@deepseek-ai/dsh-*` 依赖锁定为 `0.3.0-rc.1`，`@deepseek-ai/cordis` 对齐 `~4.2.0`，`@deepseek-ai/cordis-plugin-loader` 对齐 `~1.2.0`，`@deepseek-ai/schemastery` 对齐 `~3.20.0`。
- **Rationale**: `@deepseek-ai/dsh@0.3.0-rc.1` 为 npm 当前最新发布版本（`next` 标签），其 `dependencies` 直接声明了上述 `cordis`、`cordis-plugin-loader`、`schemastery` 及全套 `0.3.0-rc.1` 子包版本，符合宪章原则 I。
- **Alternatives Considered**: 停留在 `latest` 标签对应的 `0.2.2-rc.5`（当前已在使用，未完成升级）。

## 2. Node.js 最低版本要求

- **Decision**: 将 `package.json` 的 `engines.node` 更新为 `^24.22.3 || >=26.13.1`，并同步更新 `docs/development.md`。
- **Rationale**: `@deepseek-ai/dsh@0.3.0-rc.1` 声明 `engines.node` 为 `^24.22.3 || >=26.13.1`（`v0.2.3-alpha.1/node-24-22-3` 升级指南）。CI 工作流使用 `node-version: 24`，自动获取满足该要求的 Node 24 最新版本。
- **Alternatives Considered**: 保留 `>=24.9.0`（与目标宿主要求不一致）。

## 3. 客户端 React 19 与动态插件包导入

- **Decision**: 将 `package.json` 的 `react` 与 `react-dom` 升级至 `^19.3.1`，`@types/react` 与 `@types/react-dom` 升级至 `~19.3.0`；`src/client/` 对 `@deepseek-ai/dsh-client-ui-primitives` 与 `@deepseek-ai/dsh-client-ui-slots` 统一采用 `/client` 子路径导入与模块扩展。
- **Rationale**: `0.3.0-rc.1` 的 Web 与 Desktop 外壳切换为 React 19（`v0.2.3-alpha.2/react-19-client-runtime`），同时 `ui-slots`、`ui-primitives`、`ui-dockkit` 成为 `immediately: true` 动态插件包，官方推荐通过 `<包名>/client` 引用，且 `ModelSelect.tsx` 源码已使用 `@deepseek-ai/dsh-client-ui-primitives/client`。
- **Alternatives Considered**: 保留 React 18 类型与包根导入（会导致类型及运行期与宿主 React 19 不匹配，且混用根路径与 `/client` 会在 bundle 中产生双路径 require）。

## 4. 平台冻结模块表（`PLATFORM_MODULES`）与构建外部依赖

- **Decision**: 将 `tsdown.config.ts` 的 `PLATFORM_MODULES` 对齐 `@deepseek-ai/dsh-client-web@0.3.0-rc.1` 的 `src/platform.ts`，并在浏览器构建 `neverBundle` / `alwaysBundle` 中把平台动态包的 `/client` 子路径一并保持 external。
- **Rationale**: `0.3.0-rc.1` 平台模块表包含 `react`、`react/jsx-runtime`、`react-dom`、`react-dom/client`、`@deepseek-ai/cordis`、`zod`、`@tanstack/react-virtual`、`@deepseek-ai/dsh-client-store`、`@deepseek-ai/dsh-client-ui-slots`、`@deepseek-ai/dsh-client-ui-primitives`、`@deepseek-ai/dsh-client-ui-dockkit`，同时官方内置产物通过 `require('@deepseek-ai/dsh-client-ui-primitives/client')` 加载平台模块。
- **Alternatives Considered**: 仅匹配不含 `/client` 的包名（会导致 `ui-primitives/client` 被内联进 `dist/client.js`，违反不打包宿主实例的约束）。

## 5. 模型目录 Remote 命名空间与类型迁移

- **Decision**: 新增 devDependency `@deepseek-ai/dsh-api-settings-controller@0.3.0-rc.1`；`src/client/model-defaults.ts` 改为从 `@deepseek-ai/dsh-api-settings-controller/types` 导入 `ModelCatalogModel`；`src/client/index.ts` 的 `inject` 更新为 `['slots', 'locale', 'configForms', 'remote', 'remote.models']`；测试桩同步更新为 `remote.models.catalog`。
- **Rationale**: `0.3.0-rc.1` 将模型目录操作由 `remote.session.modelCatalog()` 迁至 `remote.models.catalog()`，目录类型迁至 `@deepseek-ai/dsh-api-settings-controller/types`（`v0.2.3-alpha.3/models-remote`），`ModelCatalogDirectory` 源码已改用 `ctx.remote.models.catalog()`。
- **Alternatives Considered**: 继续声明 `remote.session`（会导致客户端插件启动等待未使用的服务名或遗漏真正依赖的 `remote.models`）。

## 6. `ModelSelect` 与 Slot 标准 Props 适配

- **Decision**: `src/client/config-page.tsx` 向 `<ModelSelect />` 透传来自 `PropsRuntime<'plugins.row.config'>` 的 `useMobile` 与 `useDocumentPortal`；`tests/client.test.ts` 与 `tests/support/primitives.ts` 适配 `ui-primitives` 的 `src/client/` 源码路径及 `vitest.config.ts` 的 `/client` 别名。
- **Rationale**: `0.3.0-rc.1` 的 `ModelSelect` 新增必填 `useMobile` 与 `useDocumentPortal`（`v0.2.3-alpha.2/responsive-standard-props`），且 `@deepseek-ai/dsh-client-ui-primitives` 源码路径由 `src/` 迁至 `src/client/`。
- **Alternatives Considered**: 在测试或组件中伪造全局 `window.matchMedia`（与 `0.3.0-rc.1` 的 Slot 标准 Hook 契约不符）。

## 7. 服务端契约核验

- **Decision**: 保持 `src/types.ts`、`src/workspace-tools.ts`、`src/session-tools.ts`、`src/session-log.ts`、`src/session-ops.ts`、`src/model-tools.ts`、`src/preset-tools.ts`、`src/config.ts` 既有运行时逻辑不变，仅更新 `src/types.ts` 中宿主版本注释。
- **Rationale**: 核对 `0.3.0-rc.1` 中 `dsh-workspace`、`dsh-session-query`、`dsh-api-session-controller`、`dsh-agent`、`dsh-agent-preset-registry`、`dsh-llm` 与 `dsh-tools` 源码，本插件调用的服务方法与返回字段均保持兼容。
- **Alternatives Considered**: 无。
