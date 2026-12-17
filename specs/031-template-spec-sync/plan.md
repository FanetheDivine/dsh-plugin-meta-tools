# Implementation Plan: 同步模板的 Spec 工作流变更

**Branch**: `docs/031-template-spec-sync` | **Date**: 2026-12-17 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/031-template-spec-sync/spec.md`

**Status**: Waived

## Open Decisions

无待确认决策。

## Clarifications

### Session 2026-12-17

- [P-001] Q: `.specify/` 新布局如何落地？ -> A: 用 `git mv` 迁移宪章、配置与 6 个脚本到 `.specify/` 两层内，删除上游外壳，保持 5 个模板不变。
- [P-002] Q: 模板与本项目冲突的文档如何合并？ -> A: `AGENTS.md` 与 `docs/development.md` 以模板当前结构为准，保留本项目说明与文件地图条目；宪章保留既有原则与修订记录，只追加原则 VI 并升级版本。
- [P-003] Q: 模板 skill 的 `author` 字段写什么？ -> A: 写 `dsh-plugin-meta-tools`，其余内容与模板当前版本一致。
- [P-004] Q: 测试与脚本是否直接复制模板当前版本？ -> A: 是，`tests/worktree-extension.test.ts`、`tests/sync-main.test.ts` 与 `.specify/scripts/` 全部与模板当前版本一致。
- [P-005] Q: 本轮如何执行与验收？ -> A: 用户已授权自行推进；按阶段提交，完成后创建 PR、等待 CI 合并并清理 worktree。

## Review Record

- 2026-12-17 | Decision: Waived | Scope: current full document | Open items: none | Risks: 模板文件直接复制后可能与本项目历史文档存在措辞差异；由搜索与质量门禁兜底

## Summary

- 按模板当前 `main`（`3ecd88a`）同步 Spec 工作流资产：精简 `.specify/`，同步 12 个 `speckit-*` skill、worktree 脚本与两份测试。
- 宪章新增原则 VI（前端 UI 风格），版本由 `2.1.0` 升至 `2.2.0`，保留本项目原则 I–V 与修订记录。
- `AGENTS.md`、`docs/development.md`、`docs/how-it-works.md`、`docs/known-risks.md`、`.gitignore` 与 `CHANGELOG.md` 同步新路径、主流程与变更记录。
- 不修改 `src/` 与 `real-device-test` skill。

## Technical Context

**Language/Version**: Markdown、bash、TypeScript 5（仅测试）

**Primary Dependencies**: 无新增

**Storage**: 文件

**Testing**: `pnpm format && pnpm full-check`；`tests/worktree-extension.test.ts` 与 `tests/sync-main.test.ts`

**Target Platform**: DSH 会话；Windows Git Bash 与 Linux CI

**Project Type**: DSH 插件仓库，本次只改工作流资产、文档与测试

**Performance Goals**: N/A

**Constraints**: `src/` 不变；宪章 III 单一归属；宪章 V 公开引用；保留本项目既有宪章本地化内容

**Scale/Scope**: `.specify/` 13 个保留文件、12 个 skill、5 份文档、2 个测试、`.gitignore` 与 `CHANGELOG.md`

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原则 | 结果 | 依据 |
| --- | --- | --- |
| I 宿主依赖版本 | PASS | 不改依赖与锁文件 |
| II 测试同步 | PASS | 脚本行为变化同步更新既有测试；不新增测试文件 |
| III 文档结构 | PASS | 流程规则归 `AGENTS.md` 与 skill，命令与维护说明归 `docs/development.md`，宪章新增原则 VI 唯一归属 |
| IV 质量门禁 | PASS | 每阶段运行 `pnpm format && pnpm check`，收尾运行 `pnpm full-check` |
| V 公开引用 | PASS | 只使用仓库内相对路径 |
| VI 前端 UI 风格 | PASS | 在宪章新增该原则，`docs/development.md` 仅放链接；不修改前端实现 |

复核（设计后）：结论不变。

## Project Structure

### Documentation (this feature)

```text
specs/031-template-spec-sync/
├── spec.md
├── plan.md
├── research.md
├── quickstart.md
├── tasks.md
└── checklists/requirements.md
```

### Changed Files (repository root)

```text
.specify/
├── constitution.md
├── worktree-config.yml
├── templates/
└── scripts/
.dsh/skills/speckit-*/SKILL.md
AGENTS.md
docs/development.md
docs/how-it-works.md
docs/known-risks.md
tests/worktree-extension.test.ts
tests/sync-main.test.ts
.gitignore
CHANGELOG.md
```

**Structure Decision**: 不修改 `src/`、`package.json` 与构建配置。

## Complexity Tracking

无偏离。
