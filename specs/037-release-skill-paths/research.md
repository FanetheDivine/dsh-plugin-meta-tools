# Research: 统一 release skill 脚本调用路径

## External References

| Source | Public URL | Cached Path |
| --- | --- | --- |
| `dsh-plugin-template` commit `e3f9322` | `https://github.com/FanetheDivine/dsh-plugin-template/commit/e3f9322a619f9cd2e876412ae75e9d659ce5f9a0` | `N/A`（已确认公开提交内容，仅同步有效变更） |

## Repository Findings

- `.dsh/skills/release/SKILL.md` 第 9 行要求在 `main` 分支主工作区（仓库根目录）执行，`git pull`、`pnpm i` 与 `pnpm run release` 均以仓库根目录为工作目录；第 28 行与第 34 行的 `sh` 代码块当前使用 `./scripts/wait-ci-run.sh <run-id>` 与 `./scripts/wait-npm-version.sh`。
- 实际脚本位于 `.dsh/skills/release/scripts/wait-ci-run.sh` 与 `.dsh/skills/release/scripts/wait-npm-version.sh`，仓库根目录另存在 `scripts/` 目录（含 `scripts/release-archive.mjs`）。
- 仓库其余包含脚本调用的 skill 均在 `sh` 代码块中使用仓库根目录相对路径：
  - `.dsh/skills/speckit-worktree-create/SKILL.md` 与 `.dsh/skills/speckit-worktree-finish/SKILL.md` 使用 `.specify/scripts/...`。
  - `.dsh/skills/real-device-test/SKILL.md` 使用 `.dsh/skills/real-device-test/scripts/...`。
- 本仓库 `v0.2.2` 已发布并归档至 `changelogs/CHANGE.0.2.2.md`，当前 `CHANGELOG.md` 仅包含 `# Changelog`。已归档的 `changelogs/CHANGE.0.2.2.md` 保持只读，按 `.specify/constitution.md` 原则 III 在 `CHANGELOG.md` 的 `## Unreleased` 下补充本次同步条目。
- 模板提交 `e3f9322a619f9cd2e876412ae75e9d659ce5f9a0` 包含的 `specs/040-release-skill-paths/` 属于模板仓库自身 Spec 产物，本仓库在 `specs/037-release-skill-paths/` 独立记录。
- 宪章约束核对（`.specify/constitution.md`）：
  - 原则 II：禁止测试仓库或工作流 shell 脚本与静态文案；本次仅修改 skill 文档与 `CHANGELOG.md`，保留全部现有插件测试与打包防线。
  - 原则 IV：交付门禁为 `pnpm format && pnpm run full-check`。
  - 原则 V：跟踪文件仅使用仓库内相对路径或公开 GitHub URL。
  - 原则 VII：`.dsh/skills/*/SKILL.md` 命令片段保持简洁可读，不改动脚本输出契约。

## Technical Decisions

### Decision 1: `release` skill 命令块路径基准

- **Decision**: 在 `.dsh/skills/release/SKILL.md` 的 `sh` 代码块中使用仓库根目录相对路径 `.dsh/skills/release/scripts/wait-ci-run.sh <run-id>` 与 `.dsh/skills/release/scripts/wait-npm-version.sh`。
- **Rationale**: 与仓库内 `speckit-worktree-create`、`speckit-worktree-finish` 及 `real-device-test` 的 `sh` 命令块约定一致；命令在主工作区根目录执行时无需切换目录或人工改写，也避免了与仓库根目录 `scripts/` 混淆。
- **Alternatives considered**:
  - 维持 `./scripts/...` 并在文档中补充「先 `cd` 到 skill 目录」：仍与其余 skill 的仓库根基准冲突，且易直接报错。
  - 将两个脚本迁回 `.specify/scripts/`：两脚本为 `release` skill 专用，保留在 `.dsh/skills/release/scripts/` 内聚性更好。

### Decision 2: `CHANGELOG.md` 同步策略

- **Decision**: 在 `CHANGELOG.md` 新增 `## Unreleased` 小节并记录本次同步条目，保持已归档的 `changelogs/CHANGE.0.2.2.md` 原样不变。
- **Rationale**: `v0.2.2` 已完成发布归档，后续变更通过 `CHANGELOG.md` 的 `## Unreleased` 累积并在下一次 `pnpm run release` 时由 `scripts/release-archive.mjs` 归档，符合宪章原则 III 分支维护规则。
- **Alternatives considered**:
  - 直接修改 `changelogs/CHANGE.0.2.2.md`：会篡改已发布版本的归档记录。
