# Implementation Plan: 同步模板发布轮询脚本与构建日志级别更新

**Branch**: `chore/035-sync-template-updates` | **Date**: 2026-12-23 | **Spec**: [spec.md](./spec.md)

## Summary

对照 `dsh-plugin-template` 最近两个 commit（`e139547` PR #37 与 `f6e419f` PR #38）与本仓库的差异，以最小增量完成同步：将 `.specify/scripts/wait-ci-run.sh` 移入 `.dsh/skills/release/scripts/`，新增 `.dsh/skills/release/scripts/wait-npm-version.sh`，更新 `.dsh/skills/release/SKILL.md` 与 `docs/development.md`；为 `package.json` 的 `dev` 与 `build` 脚本中的 `tsdown` 增加 `--logLevel warn`；在 `CHANGELOG.md` 记录变更并保持本仓库所有专属配置、依赖与文档完整不变。

## Technical Context

**Language/Version**: Bash / Node.js (`^24.22.3 || >=26.13.1`) / JSON / Markdown
**Primary Dependencies**: 无新增 npm 依赖；使用已安装的 `tsdown` (`^0.22.14`)、`node`、`npm`、`gh`
**Storage**: N/A（仓库脚本、配置与文档变更）
**Testing**: 非 TTY 下 `NPM_BIN` / `WORKTREE_GH` 模拟 CLI 验证 + `pnpm format && pnpm run full-check`（`vitest` `code` 与 `dist` 项目全量回归）
**Target Platform**: Windows Git Bash (MSYS2) 与 Linux CI (Node 24)
**Project Type**: DSH 插件仓库（构建配置、发布技能脚本与开发文档同步）
**Performance Goals**: N/A
**Constraints**: 严格遵守宪章原则 II（禁止测试 shell 脚本与静态文案）、原则 V（禁止本机盘符绝对路径）、原则 VII（脚本克制输出）
**Scale/Scope**: 移动 1 个脚本、新增 1 个脚本、修改 4 个现有文件（`.dsh/skills/release/SKILL.md`、`docs/development.md`、`package.json`、`CHANGELOG.md`）

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **I. 宿主依赖版本**: 通过。不修改 `dependencies`、`devDependencies`、`pnpm-workspace.yaml` 或 `pnpm-lock.yaml`。
- **II. 测试原则（五项条款逐条核对）**:
  - **范围**: 本次仅同步发布脚本、构建日志参数与文档，不改动插件源码函数逻辑，不新增测试 shell 脚本或静态文案的伪单元测试。
  - **单元测试**: 现有 `tests/` 纯函数边界测试与 `dependency-versions` 不受影响，通过 `pnpm test:code` 回归。
  - **确定性**: CLI 脚本验证通过临时目录与 `NPM_BIN` / `WORKTREE_GH` 注入桩在隔离进程中运行，用后清理临时文件。
  - **实机验证**: 不涉及前端 UI、DOM、用户交互、宿主装载或前后端 HTTP 通信，无需执行隔离实机测试。
  - **发布回归与升级提醒**: `.dsh/` 属于 `tests/package-pack.test.ts` 禁止进包前缀，`package.json` 仅改 `scripts`，通过 `pnpm run full-check` 内含的 `test:dist`（`dist-freshness` + `package-pack`）完整验证；不涉及 `dsh` 版本变更。
- **III. 文档结构**: 通过。`docs/development.md` 仅移除 `.specify/scripts/` 列表中已迁出的 `wait-ci-run.sh`；`.dsh/skills/release/SKILL.md` 同步发布命令；`CHANGELOG.md` 按本仓库 `## Unreleased` 扁平列表格式记录变更；`README.md` 无需改动。
- **IV. 质量门禁**: 通过。交付前运行 `pnpm format && pnpm run full-check`。
- **V. 公开引用**: 通过。全部跟踪文件仅使用公开 GitHub URL 与仓库内相对路径，不包含任何本机盘符绝对路径。
- **VI. 前端 UI 风格**: 通过（不涉及前端 UI 变更）。
- **VII. 脚本输出克制**: 通过。`wait-ci-run.sh` 与新增 `wait-npm-version.sh` 均按启动 1 行、状态/版本变化 1 行、未变化 0 行、终态/失败 1 行输出；`tsdown --logLevel warn` 抑制常规构建的 `info` 级输出并保留警告与错误。

Phase 1 设计复核：全部原则通过，无偏离项。

## Project Structure

### Documentation (this feature)

```text
specs/035-sync-template-updates/
├── spec.md              # 需求规格
├── research.md          # 差异调研与技术决策
├── plan.md              # 本计划文件
├── quickstart.md        # 可执行验证步骤
└── tasks.md             # 分阶段任务清单
```

### Target Files (repository root)

```text
.dsh/skills/release/
├── SKILL.md                   # 更新步骤 4/5 相对脚本路径与失败处理表
└── scripts/
    ├── wait-ci-run.sh         # 从 .specify/scripts/ 移入
    └── wait-npm-version.sh    # 从模板 e139547 新增
docs/development.md            # 从 .specify/scripts/ 清单移除 wait-ci-run.sh
package.json                   # scripts.dev 与 scripts.build 为 tsdown 增加 --logLevel warn
CHANGELOG.md                   # Unreleased 追加本次同步记录
```

**Structure Decision**: 保持 `.specify/scripts/` 其余 8 个脚本不变，保持 `docs/development.md`、`package.json`、`CHANGELOG.md` 中全部项目专属配置与历史归档不变，仅落地两个模板 commit 的有效差异。

## Complexity Tracking

无宪章偏离。
