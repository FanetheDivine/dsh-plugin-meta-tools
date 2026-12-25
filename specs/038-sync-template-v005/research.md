# Research: 同步模板 0.0.4 到 0.0.5 更新

## External References

| Source | Public URL | Cached Path |
| --- | --- | --- |
| `dsh-plugin-template` `v0.0.4..v0.0.5` | `https://github.com/FanetheDivine/dsh-plugin-template/compare/v0.0.4...v0.0.5` | `N/A`（公开仓库对比，仅同步有效脚本与文档变更） |
| `dsh-plugin-template` PR #40 (`63a545e`) | `https://github.com/FanetheDivine/dsh-plugin-template/commit/63a545e1d82d5eb3a64c88d37a5af88228a7f3ff` | `N/A`（统一脚本直接调用与可执行权限） |
| `dsh-plugin-template` PR #41 (`d2e96d6`) | `https://github.com/FanetheDivine/dsh-plugin-template/commit/d2e96d6e37927a26645da98712e301323cf01a71` | `N/A`（加固工作流与实机测试脚本） |

## Repository Findings

- 本仓库此前已在提交 `4a964ef` 同步过模板提交 `e3f9322`，目前 `.dsh/skills/` 与 `.specify/scripts/` 的 13 个待同步文件与 `dsh-plugin-template` `v0.0.4` 内容完全一致，无本仓库专属分叉修改。
- 模板 `v0.0.4..v0.0.5` 包含两笔功能/文档提交与两笔模板自身发版提交：
  - `63a545e`（`docs/041 direct script invocation (#40)`）：去除脚本调用示例与脚本提示中的 `bash` 前缀，统一直接执行 `.sh` 路径，并将 `.dsh/skills/real-device-test/scripts/gui-down.sh`、`.dsh/skills/release/scripts/wait-ci-run.sh`、`.dsh/skills/release/scripts/wait-npm-version.sh`、`.specify/scripts/sync-baseline.sh`、`.specify/scripts/wait-pr-checks.sh`、`.specify/scripts/wait-pr-merge.sh` 设为 `100755`。
  - `d2e96d6`（`fix/042 harden workflow scripts (#41)`）：加固 `finish-worktree.sh`、`create-worktree.sh`、`wait-pr-merge.sh`、`wait-pr-checks.sh`、`wait-ci-run.sh`，并简化 `real-device-test` 脚本 CLI（`#!/usr/bin/env bash`、`-h | --help`、`setup-env.sh` 默认取当前目录并支持 `--profile`、`gui-up.sh`/`gui-down.sh` 默认取 `RDT_PROFILE`、`gui-down.sh --clean` 安全清理 `$RDT_RUN_ROOT`）及同步更新 `.dsh/skills/real-device-test/SKILL.md` 与 `references/pitfalls.md`。
  - `c92912b` 与 `58c9c98`：模板自身 `0.0.5` 发版与归档 `changelogs/CHANGE.0.0.4.md`，属于模板发布元数据，不同步。
- 本仓库 `.specify/scripts/check-spec-number.sh` 与 `.specify/scripts/spec-number-lib.sh` 当前 Git 索引 mode 为 `100644`，而模板中全部 `.specify/scripts/*.sh` 均为 `100755`；本次同步一并将仓库内全部 `.specify/scripts/*.sh` 与 `.dsh/skills/*/scripts/*.sh` 的索引权限统一为 `100755`，确保所有直接调用命令可执行。
- 本仓库专属定制内容位于 `package.json`（包名 `dsh-plugin-meta-tools`、版本 `0.2.2`、`@deepseek-ai/dsh-*@0.4.0-alpha.1` 依赖与脚本）、`src/`、`tests/`、`docs/`、`locale/`、`README.md`、`AGENTS.md`、`.specify/constitution.md`、`changelogs/` 及 `CHANGELOG.md` 的 `## Unreleased` 既有条目，同步期间完整保留。
- `specs/` 下历史需求目录为本仓库过往功能的归档记录，模板自身的 `specs/041-*`、`specs/042-*` 及模板历史 `specs/*/quickstart.md` 修改均不引入或改写本仓库历史 `specs/`。
- 宪章约束核对（`.specify/constitution.md`）：
  - 原则 II：禁止在 `tests/` 编写针对工作流/仓库 shell 脚本的测试，改用隔离临时仓库、模拟桩脚本与直接执行 `--help`/参数校验完成功能验证；保留现有全部插件单测与打包防线。
  - 原则 III：在 `CHANGELOG.md` 的 `## Unreleased` 节以平铺列表追加本次同步记录，保持 `changelogs/` 归档不变。
  - 原则 IV：交付门禁为 `pnpm format && pnpm run full-check`。
  - 原则 V：全部跟踪文件仅引用仓库内相对路径或公开 GitHub URL。
  - 原则 VII：轮询脚本维持单行克制输出与状态未变化周期 0 行输出契约。
