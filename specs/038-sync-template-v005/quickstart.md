# Quickstart: 同步模板 0.0.4 到 0.0.5 更新

## 前置条件

- 位于特征 worktree 根目录（`chore/038-sync-template-v005`）。
- 已安装项目依赖（`pnpm install`）。

## 验证步骤

1. 核对目标文件与权限位：
   - `.dsh/` 与 `.specify/` 下无 `bash <script>.sh` 调用示例。
   - `.specify/scripts/*.sh` 与 `.dsh/skills/*/scripts/*.sh` 在 `git ls-files --stage` 中的 mode 均为 `100755`。
2. 直接执行实机脚本 `--help` 与 `--clean` 隔离校验：

   ```sh
   .dsh/skills/real-device-test/scripts/setup-env.sh --help
   .dsh/skills/real-device-test/scripts/gui-up.sh --help
   .dsh/skills/real-device-test/scripts/gui-down.sh --help
   ```

   预期均输出用法说明并以退出码 `0` 结束；在临时目录构造有效与越界 `RDT_RUN_ROOT` 验证 `gui-down.sh --clean` 正常清理并拒绝越界路径。
3. 使用隔离临时 Git 仓库与 `WORKTREE_GH` 桩脚本验证工作流与轮询脚本：
   - `finish-worktree.sh` 拒绝未注册目录，正常清理已合并 worktree，远程删除失败时以退出码 `5` 退出并记录 `WARNINGS`。
   - `create-worktree.sh` 在 `worktrees/<NNN>-<slug>` 已存在时拒绝执行，远程仓库无新增占号分支。
   - `wait-pr-merge.sh` 在初始 `CHANGES_REQUESTED` 与新增 `[bot]`/`is_bot` 评论时不误报 `FEEDBACK`，在新增人工评论时输出 `FEEDBACK` 并退出 `0`。
   - `wait-pr-checks.sh` 与 `wait-ci-run.sh` 正常输出终态并遵守克制输出契约。
4. 核对本插件定制保留与 `CHANGELOG.md`：
   - `package.json`、`src/`、`tests/`、`docs/`、`changelogs/` 与历史 `specs/` 未被修改。
   - `CHANGELOG.md` 保留既有条目并在 `## Unreleased` 包含本次同步条目。
5. 运行全量质量门禁：

   ```sh
   pnpm format && pnpm run full-check
   ```

   预期全部检查通过，退出码为 `0`。
