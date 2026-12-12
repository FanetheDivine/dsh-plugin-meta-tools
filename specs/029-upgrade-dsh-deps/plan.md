# Implementation Plan: 升级 DSH 依赖至最新版本

**Branch**: `chore/029-upgrade-dsh-deps` | **Date**: 2026-12-12 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/029-upgrade-dsh-deps/spec.md`

**Status**: Waived

## Open Decisions

无。

## Clarifications

### Session 2026-12-12

- [P-001] Q: `tsdown.config.ts` 的 `PLATFORM_MODULES` 是否保留 `/client` 子路径为 external？ -> A: 保留包名及 `@deepseek-ai/dsh-client-ui-slots/client`、`@deepseek-ai/dsh-client-ui-primitives/client`、`@deepseek-ai/dsh-client-ui-dockkit/client` 均为 external，并在 `src/client/` 统一采用 `/client` 导入以匹配宿主 `0.3.0-rc.1` 产物格式。
- [P-002] Q: 客户端 `inject` 是否由 `remote.session` 改为 `remote.models`？ -> A: 改为 `['slots', 'locale', 'configForms', 'remote', 'remote.models']`，匹配 `ModelCatalogDirectory` 在 `0.3.0-rc.1` 中对 `ctx.remote.models.catalog()` 的实际调用。
- [P-003] Q: `package.json` 的 `engines.node` 是否同步升级？ -> A: 升级为 `^24.22.3 || >=26.13.1`，与 `@deepseek-ai/dsh@0.3.0-rc.1` 一致。

## Review Record

- 2026-12-12 | Decision: Waived | Scope: current full document | Open items: none | Risks: 用户授权自行推进、串行实机测试、合并 PR 与发版；本机开发机 Node.js 为 v24.9.0，低于 `engines.node` 要求的 `24.22.3`，由 CI 的 Node 24 最新版及本机实机测试共同兜底验证。

## Summary

将插件全部 `@deepseek-ai/dsh-*` 依赖升级至 `0.3.0-rc.1`，同步对齐 `@deepseek-ai/cordis`（`~4.2.0`）、`@deepseek-ai/cordis-plugin-loader`（`~1.2.0`）、`@deepseek-ai/schemastery`（`~3.20.0`）、React 19 客户端依赖与 `engines.node`。完成 `0.3.0-rc.1` 客户端接口适配（`remote.models`、新增 `@deepseek-ai/dsh-api-settings-controller` 目录类型、`ModelSelect` 的 `useMobile`/`useDocumentPortal` 透传、动态平台包 `/client` external 规则与测试原语路径更新），通过 `pnpm full-check` 与串行实机测试后完成 PR 合并与 npm 发版。

## Technical Context

**Language/Version**: TypeScript（Node.js `^24.22.3 || >=26.13.1`，本地当前运行环境 `v24.9.0`）

**Primary Dependencies**: `@deepseek-ai/dsh-*@0.3.0-rc.1`、`@deepseek-ai/cordis@~4.2.0`、`@deepseek-ai/cordis-plugin-loader@~1.2.0`、`@deepseek-ai/schemastery@~3.20.0`、`react@^19.3.1`、`react-dom@^19.3.1`

**Storage**: 无新增持久化存储；实机测试使用隔离 profile 目录

**Testing**: `vitest`（`code` 与 `dist` 双 project）、`biome`、`tsc`、Playwright headless Chrome 实机测试

**Target Platform**: DSH Host（Node.js）与 DSH Web/Desktop Client（React 19 浏览器环境）

**Project Type**: DSH 插件（双构建入口：`dist/index.mjs` 与 `dist/client.js`）

**Performance Goals**: 保持既有构建体积与运行性能，不内联宿主平台模块

**Constraints**: 保持外部依赖 external、全部 `@deepseek-ai/dsh-*` 版本一致、公开引用不带本机绝对路径、实机测试串行执行

**Scale/Scope**: 依赖清单、构建配置、客户端 4 个源文件、测试设施及文档/变更日志同步

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原则 | 检查项 | 结果 |
| --- | --- | --- |
| I. 宿主依赖版本 | 全部 `@deepseek-ai/dsh-*` 锁定 `0.3.0-rc.1`；`cordis`/`cordis-plugin-loader`/`schemastery` 与 `@deepseek-ai/dsh@0.3.0-rc.1` 一致；全部 `@deepseek-ai/dsh-*@0.3.0-rc.1` 列入 `pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude` | 通过 |
| II. 测试同步 | 同步更新 `tests/` 适配新接口与产物契约；保持 `package-pack` 回归；执行 `0.3.0-rc.1` 实机测试并在交付汇报写明变更前后版本号与实机提醒 | 通过 |
| III. 文档结构 | 同步更新 `docs/development.md`、`docs/known-risks.md` 与 `CHANGELOG.md`，只写归属内容不相互复述，遵守写作规范 | 通过 |
| IV. 质量门禁 | 变更后运行 `pnpm format && pnpm check`，合并前通过 `pnpm full-check` | 通过 |
| V. 公开引用 | 跟踪文件、spec、plan、tasks 与实机报告不使用本机绝对路径或仓外路径 | 通过 |

## Project Structure

### Documentation (this feature)

```text
specs/029-upgrade-dsh-deps/
├── spec.md
├── checklists/
│   └── requirements.md
├── research.md
├── data-model.md
├── quickstart.md
├── plan.md
└── tasks.md             # 下一步 /speckit-tasks 生成
```

### Source Code (repository root)

```text
package.json                        # 升级 DSH/Cordis/Schemastery/React 19 依赖与 engines.node
pnpm-workspace.yaml                 # 更新 minimumReleaseAgeExclude
pnpm-lock.yaml                      # 锁定更新后的依赖树
tsdown.config.ts                    # 对齐 PLATFORM_MODULES 与 /client external
vitest.config.ts                    # 更新 ui-primitives 与 /client 别名
src/
├── types.ts                        # 更新宿主版本注释
└── client/
    ├── index.ts                    # inject 改为 remote.models
    ├── locales.ts                  # declare module 改为 ui-slots/client
    ├── model-defaults.ts           # ModelCatalogModel 改由 dsh-api-settings-controller/types 导入
    ├── config-form.ts              # 统一使用 ui-primitives/client
    ├── preset-select.tsx           # 统一使用 ui-primitives/client 与 ui-slots/client
    └── config-page.tsx             # 透传 useMobile 与 useDocumentPortal 至 ModelSelect
tests/
├── helpers.ts                      # makeClientCtx 对齐 remote.models.catalog
├── support/primitives.ts           # 对齐 ui-primitives/src/client/* 路径
├── model-defaults.test.ts          # 改 spy remote.models.catalog
├── client.test.ts                  # 更新 inject 断言与 ModelSelect 标准 props
└── client-bundle.test.ts           # 更新 inject 断言与 /client require 桩
docs/
├── development.md                  # 更新 Node.js 版本要求
└── known-risks.md                  # 更新当前对齐宿主版本
CHANGELOG.md                        # 记录本次升级条目
```

**Structure Decision**: 沿用既有双构建入口与前后端分层目录结构，仅在受 `0.3.0-rc.1` 接口与运行时变化影响的清单、构建、客户端、测试与文档中做最小修改。

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
| --- | --- | --- |
| 跳过 spec 与 plan 逐轮人工送审，记为 `Waived` | 用户要求：「自行推进，不用逐步等我确认，完成后汇报。」 | 等待人工逐轮审批违背用户直推进指令，且本次需求已在 `Clarifications` 中消解全部决策 |
