# Quickstart: 测试体系、轮询脚本与四重隔离实机验证

## 1. 全量质量门禁（单测 + 构建 + 产物测试）

```sh
pnpm install
pnpm format && pnpm run full-check
```

预期结果：
- 退出码 `0`。
- `test:code` 无 shell 脚本测试、无静态元数据/文案测试、无 `renderToStaticMarkup`、无 `makeClientCtx`、无逐字 `DESCRIPTIONS` 复述。
- `test:dist` 执行 `package-pack.test.ts`，通过单一事实源覆盖全部构建产物、静态导出（含 `icon.svg`、`locale/*.json`）与禁止目录前缀。

## 2. 轮询脚本克制输出验证（非 TTY 管道 + 模拟 `WORKTREE_GH`）

在临时目录构造模拟 `gh` 脚本，验证初始空窗、连续重复 pending 零增量输出、状态变化单行输出、通过、快速失败与连续错误超限分支：

```sh
WORKTREE_GH="<mock-gh>" bash .specify/scripts/wait-pr-checks.sh --interval 1 123 | cat
WORKTREE_GH="<mock-gh>" bash .specify/scripts/wait-pr-merge.sh 123 | cat
WORKTREE_GH="<mock-gh>" bash .specify/scripts/wait-ci-run.sh --interval 1 999 | cat
```

预期结果：
- 零 `Refreshing ...` 与 `Press Ctrl+C` 刷屏行，重复状态轮询期间 0 行输出。
- 启动、状态变化与终态各 1 行清晰输出，退出码准确反映通过/失败。

## 3. 四重隔离 DSH 实机端到端验证

前置条件：已运行 `pnpm format && pnpm run full-check` 且本机已安装 Chrome。

```sh
eval "$(bash .dsh/skills/real-device-test/scripts/setup-env.sh --export "$(pwd)" "rdt-$(date +%Y%m%d-%H%M%S)")"
(cd "$RDT_PROFILE_DIR" && node run-test.mjs)
eval "$(bash .dsh/skills/real-device-test/scripts/gui-up.sh "$RDT_PROFILE")"
node .dsh/skills/real-device-test/scripts/browser-test.mjs
bash .dsh/skills/real-device-test/scripts/gui-down.sh "$RDT_PROFILE"
```

预期结果：
- `setup-env.sh` 独立安装 `@deepseek-ai/dsh@0.3.0-rc.1`，创建独立 `DSH_HOME`、独立 profile 与独立非仓库 `test-workspace`。
- `run-test.mjs` 与 `browser-test.mjs` 全部用例 PASS，退出码 `0`，浏览器 `console.error` 与 `pageerror` 为 `0`。
- `gui-down.sh` 精确停止 `gui.pid` 进程树并清理 `gui.pid`。
- 本机 `~/.dsh` 与项目仓库 `git status` 均无任何改动。
