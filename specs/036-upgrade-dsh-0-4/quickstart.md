# Quickstart: 升级至 dsh-v0.4.0-alpha.1 后验证流程

## 前置条件

1. 在 `worktrees/036-upgrade-dsh-0-4` 根目录安装更新后的依赖：`pnpm install`。
2. 本机已安装 Google Chrome（供 Playwright 实机验证使用）且可访问 npm 拉取 `@deepseek-ai/dsh@0.4.0-alpha.1`。

## 阶段一：依赖与静态/产物质检

```sh
pnpm peers check
pnpm dedupe --check
pnpm format
pnpm run full-check
```

预期结果：

- `pnpm peers check` 与 `pnpm dedupe --check` 无未满足或重复版本告警，退出码 0。
- `pnpm typecheck`、`pnpm lint`、`pnpm test:code`、`pnpm build`（含 `test:dist`）全部退出码 0。

## 阶段二：四重隔离实机测试（基于 `@deepseek-ai/dsh@0.4.0-alpha.1`）

```sh
eval "$(bash .dsh/skills/real-device-test/scripts/setup-env.sh --export "$(pwd)" "rdt-040-$(date +%Y%m%d-%H%M%S)")"
(cd "$RDT_PROFILE_DIR" && node run-test.mjs)
eval "$(bash .dsh/skills/real-device-test/scripts/gui-up.sh "$RDT_PROFILE")"
node .dsh/skills/real-device-test/scripts/browser-test.mjs
bash .dsh/skills/real-device-test/scripts/gui-down.sh "$RDT_PROFILE"
```

验证重点：

1. **宿主版本与装载**：隔离环境中 `@deepseek-ai/dsh` 版本为 `0.4.0-alpha.1`，`dsh-plugin-meta-tools` 状态为已激活且产物哈希匹配。
2. **工作区与会话后端链路**：`workspace_list`、`workspace_create`、`workspace_rename`、`workspace_remove` 正确返回默认环境主目录与目录状态；配置开关热更新生效。
3. **浏览器配置页**：打开“插件”页的元工具配置页，`<ModelSelect />` 正常展开选择且不因 `useProjection` 报错，预设选择与工具开关保存成功，控制台 `console.error` 与 `pageerror` 为 0。
4. 实机结论记录到 `specs/036-upgrade-dsh-0-4/rdt-report.md`（仅保留仓库相对路径与脱敏环境摘要），并清理 `$RDT_RUN_ROOT`。
