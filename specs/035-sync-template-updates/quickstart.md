# Quickstart: 同步模板发布轮询脚本与构建日志级别更新

## Prerequisites

- 当前位于特性分支 `chore/035-sync-template-updates` 的 worktree 目录。
- 已执行 `pnpm install`，可在 Git Bash 下运行 `node`、`bash` 与 `pnpm`。

## Validation Steps

1. **校验发布脚本位置与权限**
   - 确认 `.specify/scripts/wait-ci-run.sh` 不存在。
   - 确认 `.dsh/skills/release/scripts/wait-ci-run.sh` 与 `.dsh/skills/release/scripts/wait-npm-version.sh` 存在且具备可执行权限（`git ls-files -s` 模式为 `100755`）。

2. **验证 `wait-npm-version.sh` 非 TTY 克制输出与默认包解析**

   在临时目录创建模拟 `NPM_BIN` 桩脚本（首次返回旧版本、第二次返回 `package.json` 当前版本），不传 `--package` / `--version` 执行：

   ```sh
   NPM_BIN="$MOCK_NPM" bash .dsh/skills/release/scripts/wait-npm-version.sh --interval 1 --timeout 10 | cat
   ```

   预期：退出码 `0`；首行显示 `waiting for dsh-plugin-meta-tools@<version>`；观测旧版本输出 1 行 `current=...`；匹配时输出 1 行 `MATCH: dsh-plugin-meta-tools@<version>`；重复周期输出 0 行；清理临时目录。

3. **验证 `.dsh/skills/release/SKILL.md`、`docs/development.md` 与 `package.json`**
   - 确认 `.dsh/skills/release/SKILL.md` 不再包含 `dsh-plugin-template` 或 `.specify/scripts/wait-ci-run.sh`。
   - 确认 `docs/development.md` 不再在 `.specify/scripts/` 清单列示 `wait-ci-run.sh`，且保留项目专属章节。
   - 确认 `package.json` 仅 `scripts.dev` 与 `scripts.build` 中的 `tsdown` 增加 `--logLevel warn`。

4. **执行全量质量门禁与公开引用自检**

   ```sh
   pnpm format && pnpm run full-check
   ```

   预期：全部检查、源码测试、`tsdown --logLevel warn` 构建、类型声明与产物测试均以退出码 `0` 通过，且全部跟踪变更文件不含本机盘符绝对路径。
