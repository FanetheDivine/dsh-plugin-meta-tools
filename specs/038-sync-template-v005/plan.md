# Implementation Plan: 同步模板 0.0.4 到 0.0.5 更新

**Branch**: `chore/038-sync-template-v005` | **Date**: 2026-12-25 | **Spec**: [spec.md](./spec.md)

## Summary

将 `dsh-plugin-template` 从 `v0.0.4` 到 `v0.0.5` 的有效脚本与技能文档更新（`63a545e` 与 `d2e96d6`）同步到本仓库：更新 `.specify/scripts/` 5 个工作流/轮询脚本、`.dsh/skills/release/scripts/` 2 个脚本及 `.dsh/skills/real-device-test/` 6 个文件，统一 `.specify/scripts/*.sh` 与 `.dsh/skills/*/scripts/*.sh` 的 Git 索引可执行位为 `100755`，并在 `CHANGELOG.md` 的 `## Unreleased` 追加条目，同时完整保留本插件的定制文件与历史归档。

## Technical Context

**Language/Version**: Bash（`#!/usr/bin/env bash` / `#!/usr/bin/env sh`）、Node.js 24 ESM/内联脚本、Markdown

**Primary Dependencies**: Git、Node.js（`node:fs`、`node:path`、`node:os`）、`gh` CLI（测试时由 `WORKTREE_GH` 桩脚本注入）

**Storage**: N/A

**Testing**: 隔离临时 Git 仓库与 `WORKTREE_GH` 桩脚本验证工作流/轮询/实机脚本行为，以及 `pnpm format && pnpm run full-check`（含 biome、tsc、vitest 与构建产物校验）

**Target Platform**: Windows Git Bash (MSYS2)、Linux、macOS

**Project Type**: DSH 插件 `dsh-plugin-meta-tools`（模板工作流与实机测试脚本同步）

**Performance Goals**: 三个轮询脚本（`wait-pr-merge.sh`、`wait-pr-checks.sh`、`wait-ci-run.sh`）每轮状态解析仅启动 1 次 Node 进程

**Constraints**: 遵守 `.specify/constitution.md` 原则 I–VII，保留本插件 `package.json`、`src/`、`tests/`、`docs/`、`locale/`、`changelogs/` 与历史 `specs/` 不变

**Scale/Scope**: 更新 13 个目标文件（含权限位），调整 2 个既有 `.specify/scripts/*.sh` 权限位（`check-spec-number.sh`、`spec-number-lib.sh`），并更新 `CHANGELOG.md`

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原则 | 检查结果 | 说明 |
| --- | --- | --- |
| I. 宿主依赖版本 | PASS | 保持 `package.json` 与 `pnpm-workspace.yaml` 不变 |
| II. 测试原则（范围） | PASS | 原则 II 禁止在 `tests/` 中测试工作流 shell 脚本与静态文案；保留现有全部插件测试与打包防线 |
| II. 测试原则（单元测试） | PASS | 无插件后端或前端源码函数变更，函数边界清单为 N/A |
| II. 测试原则（确定性） | PASS | 脚本验证使用隔离临时仓库、`WORKTREE_GH` 桩脚本及临时环境变量，不依赖本机软件与用户配置 |
| II. 测试原则（实机验证） | PASS | 不涉及前端 UI、DOM、宿主装载或前后端 HTTP 通信变更，隔离实机场景为 N/A |
| II. 测试原则（发布回归与升级提醒） | PASS | `.dsh/` 与 `.specify/` 均在 npm 发布排除列表内，`package-pack` 与 `full-check` 保持通过；无 `dsh` 版本变更 |
| III. 文档结构 | PASS | 按分支规则在 `CHANGELOG.md` 的 `## Unreleased` 平铺追加本次同步条目，保留 `changelogs/` 与历史 `specs/` 原样 |
| IV. 质量门禁 | PASS | 交付前执行 `pnpm format && pnpm run full-check` |
| V. 公开引用 | PASS | 全部跟踪文件仅使用仓库内相对路径与公开 GitHub URL |
| VI. 前端 UI 风格 | PASS | 不涉及前端 UI |
| VII. 脚本输出克制 | PASS | 同步后的轮询脚本保持启动 1 行、状态变化 1 行、未变化 0 行、终态 1 行的克制输出契约 |

Phase 1 设计复核：无新增违例，无需填写 Complexity Tracking。

## Project Structure

### Documentation (this feature)

```text
specs/038-sync-template-v005/
├── spec.md              # Feature specification (/speckit-specify)
├── research.md          # Exploration & technical research (/speckit-specify, /speckit-plan)
├── plan.md              # This file (/speckit-plan command output)
├── quickstart.md        # Phase 1 validation guide (/speckit-plan command)
└── tasks.md             # Task breakdown (/speckit-tasks command)
```

### Source Code (repository root)

```text
.dsh/skills/
├── real-device-test/
│   ├── SKILL.md                      # 修改：简化直接调用示例与 --clean 说明
│   ├── references/pitfalls.md        # 修改：简化直接调用示例
│   └── scripts/
│       ├── browser-test.mjs          # 修改：错误信息改用直接调用路径
│       ├── gui-down.sh               # 修改：#!/usr/bin/env bash、--help、默认 RDT_PROFILE、--clean 与 100755
│       ├── gui-up.sh                 # 修改：#!/usr/bin/env bash、--help、默认 RDT_PROFILE、直接调用 gui-down.sh
│       └── setup-env.sh              # 修改：#!/usr/bin/env bash、--help、--profile、缺省 repo、直接调用提示
└── release/scripts/
    ├── wait-ci-run.sh                # 修改：单次 Node 解析输出与 100755
    └── wait-npm-version.sh           # 修改：索引权限 100755

.specify/scripts/
├── check-spec-number.sh              # 修改：索引权限 100755
├── create-worktree.sh                # 修改：推送占号前检查目标路径并回收失败占号
├── finish-worktree.sh                # 修改：已注册 worktree 校验、longpaths/重试与清理顺序调整
├── spec-number-lib.sh                # 修改：索引权限 100755
├── sync-baseline.sh                  # 修改：索引权限 100755
├── wait-pr-checks.sh                 # 修改：单次 Node 解析输出与 100755
└── wait-pr-merge.sh                  # 修改：过滤 bot 反馈、基线 CHANGES_REQUESTED、单次 Node 解析与 100755

CHANGELOG.md                          # 修改：在 ## Unreleased 追加本次同步条目
```

**Structure Decision**: 保持本插件全部定制文件与目录结构不变，按分类同步模板的工作流脚本、发布轮询脚本与实机测试脚本及文档，并将全部工作流/技能 `.sh` 脚本的索引权限统一为 `100755`。

## Complexity Tracking

无偏离，不适用。
