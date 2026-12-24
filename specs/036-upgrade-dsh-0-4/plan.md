# Implementation Plan: 升级 DSH 依赖并适配 dsh-v0.4.0-alpha.1

**Branch**: `feat/036-upgrade-dsh-0-4` | **Date**: 2026-12-24 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/036-upgrade-dsh-0-4/spec.md`

## Summary

将插件全部 `@deepseek-ai/dsh-*` 依赖升级至 `0.4.0-alpha.1`，同步对齐 `@deepseek-ai/cordis`（`~4.2.2-alpha.3`）、`@deepseek-ai/cordis-plugin-loader`（`~1.2.2-alpha.3`）、`@deepseek-ai/schemastery`（`~3.20.2-alpha.3`）及 `pnpm-workspace.yaml` 放行清单与锁文件。适配 `dsh-v0.4.0-alpha.1` 的工作区环境模型（`defaultEnvironmentId` 与 `registry.environments.mainDirectory` 配合 `node:fs/promises` 目录状态检查）、客户端 `ModelSelect` 必选属性 `useProjection`、Cordis 关联服务冒号分隔符（`remote:models` / `remote:agentPresets`）与 `SessionHeaderLike.origin` 联合类型，在保持既有 14 个工具契约不变的前提下通过 `pnpm format && pnpm run full-check` 及四重隔离实机验证。

## Technical Context

**Language/Version**: TypeScript 6.0 / Node.js `^24.22.3 || >=26.13.1` / `pnpm@11.7.0`

**Primary Dependencies**: `@deepseek-ai/dsh-*@0.4.0-alpha.1`、`@deepseek-ai/cordis@~4.2.2-alpha.3`、`@deepseek-ai/cordis-plugin-loader@~1.2.2-alpha.3`、`@deepseek-ai/schemastery@~3.20.2-alpha.3`、`react@^19.3.1`、`react-dom@^19.3.1`

**Storage**: 无新增持久化存储；`workspace_list` / `workspace_create` / `workspace_rename` 读取本地目录 `stat`；实机测试使用隔离临时 `DSH_HOME`

**Testing**: `vitest`（`code` 与 `dist` 双 project）、`biome`、`tsc`、`pnpm peers check`、`pnpm dedupe --check`、Playwright Chrome 隔离实机测试

**Target Platform**: DSH Host（Node.js）与 DSH Web/Desktop Client（React 19 浏览器环境）

**Project Type**: DSH 插件（双构建入口：`dist/index.mjs` 与 `dist/client.js`）

**Performance Goals**: 保持既有打包体积与运行性能，仅保持宿主冻结平台模块为 external

**Constraints**: 保持 14 个工具既有参数与输出契约；全部 `@deepseek-ai/dsh-*` 直接依赖锁定同一确切版本；跟踪文件仅使用仓库相对路径或公网 URL；实机测试遵守四项硬性隔离约束

**Scale/Scope**: 依赖清单与锁文件、后端 `types.ts` 与 `workspace-tools.ts`、客户端 `index.ts` 与 `config-page.tsx`、对应单元测试与技术文档/变更日志

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原则 | 检查项 | 结果 |
| --- | --- | --- |
| I. 宿主依赖版本 | 全部 `@deepseek-ai/dsh-*` 锁定 `0.4.0-alpha.1`；`cordis` / `cordis-plugin-loader` / `schemastery` 对齐 `@deepseek-ai/dsh@0.4.0-alpha.1` 的 `dependencies`；安装后执行 `pnpm peers check` 与 `pnpm dedupe --check`；全部 `@deepseek-ai/*` 锁文件版本列入 `minimumReleaseAgeExclude` | 通过 |
| II. 测试原则 — 范围 | 同步更新 `tests/workspace-tools.test.ts` 与 `tests/dependency-versions.test.ts` 验证数据范围，测试仅覆盖插件自身行为、`package-pack` 与 `dependency-versions` | 通过 |
| II. 测试原则 — 单元测试 | `pnpm test:code` 在纯 Node 环境测试 `checkDirectoryStatus` 与工作区工具边界（正常目录、缺失目录、非目录文件、空/相对路径、移除顺序、未知 id），核心逻辑出错必败，无假 DOM 或 `renderToStaticMarkup` | 通过 |
| II. 测试原则 — 确定性 | `checkDirectoryStatus` 支持显式注入并在测试中用隔离 `mkdtemp` 临时目录驱动真实 `stat` 分支，用例结束清理临时目录 | 通过 |
| II. 测试原则 — 实机验证 | 涉及前端 `ModelSelect` 与 `dsh` 版本变更，通过 `.dsh/skills/real-device-test/` 在四重隔离的 `@deepseek-ai/dsh@0.4.0-alpha.1` 上执行前后端与浏览器实机验证 | 通过 |
| II. 测试原则 — 发布回归与升级提醒 | `package-pack` 结合全量产物新鲜度测试保持回归；交付汇报中明确提醒用户执行/复核基于 `0.4.0-alpha.1` 的隔离实机测试 | 通过 |
| III. 文档结构 | 同步更新 `docs/known-risks.md`、`docs/how-it-works.md` 与 `CHANGELOG.md`，保持每条信息单点归属与写作规范 | 通过 |
| IV. 质量门禁 | 局部变更后运行 `pnpm format && pnpm check`，收尾通过 `pnpm format && pnpm run full-check` | 通过 |
| V. 公开引用 | 所有 `specs/`、代码与文档只引用公网 URL 与仓库相对路径 | 通过 |
| VI. 前端 UI 风格 | 保持直接复用官方 `ModelSelect`、`SettingsForm` 与 `Switch`，仅补齐 `useProjection` 必选属性 | 通过 |
| VII. 脚本输出克制 | 本次不新增或改写无克制输出的脚本；如需调整 `real-device-test` 脚本适应 `0.4.0-alpha.1`，严格遵守单行阶段日志与日志文件分流要求 | 通过 |

## 函数边界清单与实机场景

### 函数边界清单（Pure / Service Boundary）

| 模块与符号 | 输入边界 | 输出 / 错误行为 | 验证方式 |
| --- | --- | --- | --- |
| `checkDirectoryStatus(dir)` (`src/workspace-tools.ts`) | 绝对路径字符串（真实目录、不存在路径、普通文件） | 目录存在返回 `'ok'`；不存在或非目录返回 `'missing-dir'` | `[Unit: Function I/O]` 使用隔离 `mkdtemp` 临时目录与普通文件覆盖 |
| `workspaceView(workspace, registry, checkDir)` (`src/workspace-tools.ts`) | `WorkspaceLike`（含 `defaultEnvironmentId`）与 `WorkspaceRegistryLike`（含 `environments.mainDirectory`） | 通过 `mainDirectory(workspace.defaultEnvironmentId)` 解析 `path` 并计算 `status` 与会话计数 | `[Unit: Function I/O]` `tests/workspace-tools.test.ts` |
| `workspace_remove` (`src/workspace-tools.ts`) | `{ workspace_id }` | 在 `registry.delete(id)` 前读取 `mainDirectory(workspace.defaultEnvironmentId)` 并返回 `{ removed, removedId, path }`；未知 id 抛错 | `[Unit: Function I/O]` 断言 `mainDirectory` 先于 `delete` 执行 |
| `NO_SESSION_PROJECTION` (`src/client/config-page.tsx`) | `(key, selector)` | 返回 `selector(undefined)`，供 `<ModelSelect useProjection={...} />` 消费 | `[Unit: Function I/O]` `tsc --noEmit` 类型匹配 + `[Real-Device: DSH]` 浏览器渲染与交互 |

### 隔离实机场景（基于 `@deepseek-ai/dsh@0.4.0-alpha.1`）

1. **隔离宿主装载与激活**：独立 `DSH_HOME`、独立 profile、仓库外 `test-workspace`，使用 `@deepseek-ai/dsh@0.4.0-alpha.1` 装载插件，核对 `fiber.state === 2` 与产物哈希一致。
2. **工作区与会话后端链路**：通过 mock provider 驱动对话调用 `workspace_list`、`workspace_create`、`workspace_rename`、`workspace_remove`、`session_list`、`list_models`、`list_presets`，确认工作区主目录与状态读取准确，验证配置热更新（`volatile-update`）。
3. **前端插件页与配置页交互**：在 `0.4.0-alpha.1` 插件管理页打开“元工具”配置页，确认 `ModelSelect`（含下拉搜索与推理档位）、`PresetSelect` 与 14 个工具开关正常渲染与保存，监听 `console.error` 与 `pageerror` 为 0。

## Project Structure

### Documentation (this feature)

```text
specs/036-upgrade-dsh-0-4/
├── spec.md              # Feature specification
├── research.md          # Exploration & technical decisions
├── plan.md              # This file
├── data-model.md        # Dependency & contract mapping
├── quickstart.md        # End-to-end validation steps
└── tasks.md             # Generated by /speckit-tasks
```

### Source Code (repository root)

```text
package.json                        # 升级 DSH / Cordis / Schemastery 依赖至 0.4.0-alpha.1 配套版本
pnpm-workspace.yaml                 # 更新 minimumReleaseAgeExclude
pnpm-lock.yaml                      # 更新并校验全量锁定依赖
tsdown.config.ts                    # 核对 PLATFORM_MODULES 与 0.4.0-alpha.1 平台表（按需同步）
src/
├── types.ts                        # 更新 WorkspaceLike / WorkspaceRegistryLike 环境契约与 SessionHeaderLike.origin
├── workspace-tools.ts              # 改用 defaultEnvironmentId + environments.mainDirectory + checkDirectoryStatus
└── client/
    ├── index.ts                    # 'remote.models' / 'remote.agentPresets' 迁移为冒号分隔符
    └── config-page.tsx             # 为 <ModelSelect /> 传入 useProjection={NO_SESSION_PROJECTION}
tests/
└── workspace-tools.test.ts         # 更新环境模型桩与临时目录 / 删除顺序边界用例
docs/
├── known-risks.md                  # 更新当前对齐的宿主版本（0.4.0-alpha.1）
└── how-it-works.md                 # 更新工作区接口读取说明（environments.mainDirectory）
CHANGELOG.md                        # 按分支规则记录升级变更条目
```

**Structure Decision**: 保持既有双构建入口、14 个工具契约与前后端分层结构，仅针对 `dsh-v0.4.0-alpha.1` 的依赖版本、工作区环境接口、`ModelSelect` 必选属性与 Cordis 关联服务分隔符实施最小适配。

## Complexity Tracking

*无宪章偏离项。*
