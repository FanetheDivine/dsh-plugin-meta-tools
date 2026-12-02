# Implementation Plan: 会话列表按 id 与标题筛选

**Branch**: `feat/028-session-list-filters` | **Date**: 2026-12-02 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/028-session-list-filters/spec.md`

**Status**: Waived

## Open Decisions

无。

## Clarifications

### Session 2026-12-02

- [D-101] Q: `session_id` 片段命中 subagent 时怎么处理？ -> A: 由命中片段的记录沿父链归并出主会话集合，用该集合过滤候选；分组结构不变。
- [D-102] Q: 两项筛选在流水线中的位置？ -> A: `session_id` 在归档过滤之后、标题扫描之前生效；`title` 保持现有标题扫描位置。
- [D-103] Q: 扫描上限说明文案写什么？ -> A: 保留「扫描了最新 200 个会话」，收窄提示改为 `workspace_id`、`cwd` 或 `session_id`。
- [D-104] Q: 版本号怎么定？ -> A: 发布 `0.2.0`。移除 `query` 是参数改名，按次版本号告知调用方。
- [D-105] Q: 配置页说明文案是否同步？ -> A: 中英两套字典都改为「按工作区、目录、标题或会话 id 列出会话」。

## Review Record

- 2026-12-02 | Decision: Waived | Scope: current full document | Open items: none | Risks: 用户委托自行决策并发布，计划不再逐轮送审；参数改名需要随 0.2.0 说明。

## Summary

`session_list` 增加 `session_id` 与 `title` 两个筛选参数，都做忽略大小写的子串匹配，与其他筛选取交集。`title` 取代既有 `query`。实现落在 `src/session-tools.ts`，同步测试、文档、配置页文案与 CHANGELOG，并以 `0.2.0` 发布。

## Technical Context

**Language/Version**: TypeScript，Node.js `>=24.9.0`

**Primary Dependencies**: `@deepseek-ai/dsh-tools` 的 `defineTool`；`@deepseek-ai/cordis` 上下文服务。本次不新增依赖。

**Storage**: 无。会话记录与标题快照由宿主的 `sessionQuery` 提供。

**Testing**: vitest，`tests/session-tools.test.ts` 与 `tests/contract.test.ts`

**Target Platform**: DSH 插件运行时，Windows 与 Linux 宿主

**Project Type**: 单仓库插件

**Performance Goals**: 无新增约束。标题扫描上限保持 200。

**Constraints**: 参数名统一 snake_case；结果结构与既有字段保持不变。

**Scale/Scope**: 一个工具的参数与筛选逻辑，一处配置页文案，三处文档。

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原则 | 结论 | 依据 |
| --- | --- | --- |
| I. 宿主依赖版本 | 通过 | 不新增或改动 `@deepseek-ai/*` 依赖 |
| II. 测试同步 | 通过 | 更新 `tests/session-tools.test.ts` 与 `tests/contract.test.ts`；包内容不变，package-pack 测试照常通过 |
| III. 文档结构 | 通过 | README 写用户可见行为，`docs/` 写机制与风险，CHANGELOG 记条目 |
| IV. 质量门禁 | 通过 | 提交前 `pnpm format && pnpm check`，合并前 `pnpm full-check` |
| V. 公开引用 | 通过 | 文档只引用仓库内路径 |

## Project Structure

### Documentation (this feature)

```text
specs/028-session-list-filters/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/session-list.md
├── checklists/requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
src/
├── session-tools.ts        # 参数、筛选与结果渲染
├── constants.ts            # TITLE_SCAN_LIMIT
└── client/locales.ts       # 配置页说明文案（中英）

tests/
├── session-tools.test.ts   # 筛选行为
└── contract.test.ts        # 工具说明与参数契约

docs/
├── how-it-works.md         # 工具一览与会话列表行为
└── known-risks.md          # 标题查询风险

README.md                   # 用户可见能力与限制
CHANGELOG.md                # 本次条目
package.json                # 版本号
```

**Structure Decision**: 沿用现有单仓库结构。改动集中在 `session-tools.ts`，其余为同步产物。

## Complexity Tracking

无违规项。