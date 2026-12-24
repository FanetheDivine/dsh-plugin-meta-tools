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
