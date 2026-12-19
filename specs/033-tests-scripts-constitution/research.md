# Research: 迁移模板测试优化、四重隔离实机脚本、轮询脚本与宪章 v3.0.0

## Repository Findings

### 1. 现有测试清单（`tests/`）

| 文件 | 当前内容 | 处置方向 |
| --- | --- | --- |
| `tests/gui-up.test.ts` | 测试 `gui-up.sh` shell 脚本 | 非插件脚本测试，删除 |
| `tests/sync-main.test.ts` | 测试 `sync-main.sh` shell 脚本 | 非插件脚本测试，删除 |
| `tests/worktree-extension.test.ts` | 测试 worktree shell 脚本 | 非插件脚本测试，删除 |
| `tests/release-archive.test.mjs` | 测试 `scripts/release-archive.mjs` | 非插件脚本测试，删除 |
| `tests/metadata.test.ts` | 校验 `locale/*.json` 键集、标题换行、禁用字符与静态文案 | 静态文本与元数据检查，删除 |
| `tests/client-bundle.test.ts` | 用 `vm` 执行 `dist/client.js` 并桩掉 `react`/primitives | 产物加载契约由隔离 DSH 实机验证，删除 |
| `tests/client.test.ts` | 混合前端 `ctx.inject`、字典文案与 `renderToStaticMarkup` 静态 HTML 渲染 | 整文件连同 `makeClientCtx` 一并删除，前端入口与渲染由隔离 DSH 实机验证 |
| `tests/contract.test.ts` | 14 个工具名称、必填项、schema、`output.render`，外加逐字复述 `DESCRIPTIONS` 与参数说明原文 | 移除 `DESCRIPTIONS` 与参数说明逐字复述断言，保留结构/边界校验并引入 `assertLosslessJson` 校验全部 14 个工具参数 |
| `tests/model-defaults.test.ts` | `ModelDefaults` 纯状态机逻辑测试，但通过 `makeClientCtx` 构造环境 | 替换为最小显式依赖对象（`on`、`remote.$on`、`remote.models.catalog`），脱离 `makeClientCtx` |
| `tests/preset-defaults.test.ts` | `PresetDefaults` 纯状态机逻辑测试，但通过 `makeClientCtx` 构造环境 | 替换为最小显式依赖对象（`on`），脱离 `makeClientCtx` |
| `tests/preset-select.test.ts` | `currentText` 与 `menuItems` 纯函数单测，导入 `src/client/preset-select.tsx` | 抽离 `currentText` 与 `menuItems` 至 `src/client/preset-select-model.ts`（`preset-select.tsx` 再导出），消除对假 JSX 组件桩的依赖 |
| `tests/config-form.test.ts` | `PluginConfigForm` 草稿、保存、恢复默认、放弃、只读与卸载 | 保留并补强非法布尔文本、保存失败状态（`mutateResult: false`）边界 |
| `tests/plugin.test.ts` | 入口契约、可选服务接入与热重载接线 | 保留并补强 `src/utils.ts` 纯函数（`isRecord`、`iso`、`clamp`、`textOf`）边界单测 |
| `tests/config.test.ts`、`workspace-tools.test.ts`、`session-tools.test.ts`、`session-log.test.ts`、`session-ops.test.ts`、`model-tools.test.ts`、`preset-tools.test.ts` | 后端纯函数与工具执行边界单测 | 保留 |
| `tests/dist-freshness.test.ts` | `assertFreshDist` 测试，当前硬编码 4 个产物路径 | 改为消费单一事实源 `expectedBuildProducts` 与 `exportDistTargets`，补强嵌套源码与配置文件过期用例 |
| `tests/package-pack.test.ts` | `npm pack --dry-run` 校验 + `dist/client.js` 源码字符串断言 + `collectPackedPaths` | 拆出 `tests/support/pack-report.ts` 与 `tests/pack-report.test.ts`，改由 `expectedBuildProducts` 与 `package.json` `exports` 动态校验进出包边界，移除 `dist/client.js` 字符串断言 |
| `tests/dependency-versions.test.ts` | 本项目当前缺失该测试 | 新增并使用 `yaml` 解析 `pnpm-workspace.yaml` 与 `pnpm-lock.yaml`，校验 `@deepseek-ai/dsh-*` 锁定 `0.3.0-rc.1` 与 `minimumReleaseAgeExclude` |
| `tests/helpers.ts` | 含未使用的 `makeMessage`/`textBlock` 与 `makeClientCtx` | 清理 `makeClientCtx`、`makeMessage`、`textBlock`，保留最小后端 `makeCtx`、`volatile`、`makeConfigFormScope` |
| `tests/support/primitives.ts` | 重导出 React 组件并手写 `Menu`/`IconChevronDownOutlineRegular` 桩 | 精简为仅导出 `SettingsFormModel` 及 `form-model.ts` 类型 |

### 2. 现有实机测试脚本（`.dsh/skills/real-device-test/`）

- `setup-env.sh`、`register-workspace.mjs`、`gui-up.sh`、`mock-provider.mjs`、`run-test.mjs`、`browser-test.mjs` 存在与模板一致的四重隔离缺失（触碰 `~/.dsh`、回退全局 `dsh`、把仓库当工作区、缺少 `gui-down.sh`、依赖 `netstat`、`run-test.mjs` `catch` 重复执行 B5），并且仍硬编码模板的 `demo_echo`、`prefix`、`demoEnabled` 与 `data-dsh-template-demo`，在本项目无法运行。
- 本次同步迁移模板 commit `3658e9f` 的四重隔离架构（含 Node detached `spawn` 精确 PID 追踪、跨平台端口探测、`gui-down.sh`、`--export`、`install.log`/`plugin-add.log` 克制日志），并将验证用例适配为 `dsh-plugin-meta-tools` 自身工具、开关热重载与配置页 UI。

### 3. 轮询脚本与发版脚本

- `.dsh/skills/speckit-worktree-finish/SKILL.md` 仍使用 `gh pr checks "<PR>" --watch` 与内联循环，`.dsh/skills/release/SKILL.md` 仍使用 `gh run watch`、`pnpm check` 且残留包名 `dsh-plugin-template`。
- `package.json` `scripts.release` 顺序为 `pnpm check && pnpm format && npm version patch ...`，存在格式化导致脏工作区失败与跳过 `full-check` 的风险。

## Technical Decisions

1. **单一事实源派生构建产物**：`tsdown.config.ts` 导出 `HOST_ENTRIES`（`{ index: 'src/index.ts' }`）与 `CLIENT_BUNDLE_FILES`（`['client.js']`），`tests/support/dist-freshness.ts` 综合二者与 `package.json` `exports` 的非通配 `dist/` 路径，驱动 `dist-freshness.test.ts` 与 `package-pack.test.ts`。
2. **轮询脚本三点输出契约**：新增 `.specify/scripts/wait-pr-checks.sh`、`wait-pr-merge.sh` 与 `wait-ci-run.sh`，通过 `node` 解析 `gh --json` 输出，支持 `WORKTREE_GH` 注入、连续错误重试阈值与状态签名去重，杜绝非 TTY 刷屏。
3. **纯逻辑与纯模型解耦**：将 `src/client/preset-select.tsx` 的 `currentText`/`menuItems` 移入 `src/client/preset-select-model.ts` 并保持原出口兼容；`tests/model-defaults.test.ts` 与 `tests/preset-defaults.test.ts` 改为局部最小显式依赖桩，彻底移除 `makeClientCtx` 与 React 组件桩。
4. **真实 `dsh-plugin-meta-tools` 实机适配**：隔离 `cordis.patch.yml` 移除 `prefix: rdt`，`mock-provider.mjs` 以 `META_CASE:<text>` 触发 `workspace_list`，`run-test.mjs` 验证 14 个工具装载、`workspace_list` 对话、开关热更新、未知键恢复与真实宿主会话/工作区链路，`browser-test.mjs` 验证对话工具卡片、插件页启用、配置页 14 个开关渲染与保存热重载以及控制台零报错。
