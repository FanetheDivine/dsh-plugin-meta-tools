# Data Model & Contracts: 迁移模板测试优化、四重隔离实机脚本、轮询脚本与宪章 v3.0.0

## 1. 测试分层模型

| 层级 | 执行入口 | 运行环境 | 覆盖范围 | 明确边界 |
| --- | --- | --- | --- | --- |
| 函数边界单元测试 | `pnpm test:code` | 纯 Node（Vitest `code` project） | `src/` 后端工具与纯函数、`src/client/` 纯状态模型（`config-form`、`model-defaults`、`preset-defaults`、`preset-select-model`）、`tests/support/`、`dependency-versions` | 零 DOM/JSX 渲染、零 `makeClientCtx`、零 shell 脚本测试、零静态文案/元数据/逐字提示词断言 |
| 最小发布防线 | `pnpm test:dist`（`pnpm build` 末尾执行） | 纯 Node（Vitest `dist` project） | `package-pack.test.ts` + `assertFreshDist`（由 `tsdown.config.ts` 与 `package.json` `exports` 派生） | 仅验全量构建产物新鲜度与 `npm pack --dry-run` 进出包边界，不做 `dist/client.js` 源码字符串断言 |
| 四重隔离实机测试 | `.dsh/skills/real-device-test/` | 独立 `@deepseek-ai/dsh@0.3.0-rc.1` + Playwright Chrome | 14 个元工具装载、`workspace_list` 对话与开关热重载、错误配置恢复、`session_create`/`session_get`/`session_archive` 真实链路、插件页、配置页保存与控制台 0 error | 全程隔离 `~/.dsh` 与插件仓库/worktree |

## 2. 轮询脚本输出与退出契约（宪章原则 VII）

### PollingScriptConfig

| Field | Type | Constraints |
| --- | --- | --- |
| `PollingScriptConfig.interval` | integer (seconds) | `>= 1`；`wait-pr-checks.sh` 与 `wait-ci-run.sh` 默认 `15`；`wait-pr-merge.sh` 前 300s 为 `10`，之后为 `30` |
| `PollingScriptConfig.maxErrors` | integer | `>= 1`，默认 `5`；连续 `gh` 查询失败达到上限时输出错误并退出 `1`，成功后归零 |
| `PollingScriptConfig.ghBin` | string | 由环境变量 `WORKTREE_GH` 指定，默认 `gh` |
| `PollingScriptConfig.signature` | string | 每轮由排序后的检查/状态字段构造；与上一轮相同时输出 `0` 行，变化时输出 `1` 行 |

## 3. 实机测试四重隔离目录拓扑

| Entity / Path | Location | Invariants |
| --- | --- | --- |
| `IsolatedHostCache.root` | `${RDT_HOST_CACHE:-<tmpdir>/dsh-rdt-host}/dsh-<lockedVersion>` | MUST NOT overlap `~/.dsh`、插件仓库或主仓库；版本 MUST 与 `package.json` 全部 `@deepseek-ai/dsh-*` 锁定版本一致 |
| `IsolatedRun.dshHome` | `${RDT_RUN_ROOT:-<tmpdir>/dsh-rdt-runs/<profile>}/dsh-home` | MUST NOT overlap `~/.dsh`、插件仓库或主仓库；独立存放 `profiles/<profile>` |
| `IsolatedRun.workspace` | `${RDT_RUN_ROOT}/test-workspace` | MUST NOT overlap 插件仓库或主仓库（含 worktree）；包含预置样本文件并注册到隔离 `test-storage/workspace.json` |
| `IsolatedRun.guiPid` | `<dshHome>/profiles/<profile>/gui.pid` | 纯正整数真实 OS PID（Node detached `spawn` 直接获取）；由 `gui-up.sh` 写入、`gui-down.sh` 精确停止并删除 |

## 4. 文档单一归属映射（宪章原则 III）

| 主题 | 唯一归属文档 | 其他文档引用方式 |
| --- | --- | --- |
| 五项测试原则、交付门禁、脚本输出克制原则与 Spec 阶段门禁表 | `.specify/constitution.md` | 技能与 `docs/` 仅放链接引用 |
| 本地命令、测试文件清单、worktree 与轮询脚本清单、文件地图 | `docs/development.md` | `AGENTS.md` 索引链接 |
| 隔离实机测试四项约束、执行步骤与环境变量 | `.dsh/skills/real-device-test/SKILL.md` | `docs/development.md`、`docs/known-risks.md` 链接引用 |
| 国际化规范与核对方式 | `docs/i18n.md` | `docs/development.md` 链接引用 |
| 宿主版本与隔离实机已知风险 | `docs/known-risks.md` | `AGENTS.md` 索引链接 |
