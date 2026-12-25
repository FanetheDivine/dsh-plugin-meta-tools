# Changelog

## Unreleased

- `release` skill 统一使用仓库根目录相对路径 `.dsh/skills/release/scripts/` 调用 `wait-ci-run.sh` 与 `wait-npm-version.sh`（同步模板提交 `e3f9322a619f9cd2e876412ae75e9d659ce5f9a0`）。
- 同步模板 `v0.0.5`（提交 `63a545e` 与 `d2e96d6`）：统一工作流与技能脚本的直接调用写法及 `100755` 可执行权限，加固 `create-worktree.sh`、`finish-worktree.sh`、`wait-pr-merge.sh`、`wait-pr-checks.sh` 与 `wait-ci-run.sh`，并简化 `real-device-test` 脚本 CLI（含 `--help` 与 `gui-down.sh --clean`）。
