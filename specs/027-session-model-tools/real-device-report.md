# 实机测试报告 0.1.7

## 环境

- 宿主：`dsh 0.2.2-rc.5`（全局安装，与插件依赖一致）
- profile：`rdt-027`，插件以 `link:` 安装到 worktree，HMR 监听仓库 `dist`
- 模型：本地 mock provider，注册 `mock` 与 `mock2` 两条路由，无网络
- 浏览器：Playwright 驱动本机 Chrome，headless
- 仓库：`feat/027-session-model-tools`，commit `4336de3`

## 后端用例

| 用例 | 结果 | 关键断言 |
| --- | --- | --- |
| A1 插件装载 | PASS | fiber 已激活；加载版本 0.1.7；dist 哈希 `fde196f6e80c` 与仓库一致 |
| B1 list_models 目录 | PASS | 返回 `mock/mock-model`、`mock/mock-model-2`、`mock2/mock2-model`；efforts 为 `low`、`high` |
| B2 list_presets 名册 | PASS | 返回 4 个预设：`standard`、`ptc`、`minimal`、`cordis`，每项都有 id 与名称 |
| B3 工具注册 | PASS | 请求携带 14 个元工具，含 `list_models`、`session_model`、`list_presets` |
| B4 模型驱动 list_models | PASS | 首轮请求携带 list_models，工具结果含三个模型 |
| B5 模型驱动 list_presets | PASS | 工具结果含 4 个预设 |
| B6 session_model 切换 | PASS | `model/selection` 变为 `mock2/mock2-model`；切换前请求为 mock，切换后请求与下一轮均为 mock2 |
| B7 无效路由 | PASS | 返回 `Invalid model selection: no adapter registered for provider "nope"`，会话保持 mock |
| B8 关闭 list_models | PASS | 工具注销，请求不再携带；插件实例 uid 不变 |
| B9 关闭 list_presets 与 session_model | PASS | 只注销对应工具，其他工具保留；重新开启后恢复；插件实例 uid 不变 |

结果文件：[meta-results.json](real-device/results/meta-results.json)。

## 浏览器流程

| 流程 | 结果 | 截图 |
| --- | --- | --- |
| C1 对话冒烟 | PASS | 发送 `MODELS_CASE`，回复含工具结果，展开本轮出现 `list_models` 工具卡片 |
| C2 插件页 | PASS | 列出并启用“元工具”（`dsh-plugin-meta-tools`） |
| C3 配置页 | PASS | 14 个开关；“列出模型”“切换会话模型”“列出预设”文案可见 |
| C4 开关热更新 | PASS | 关闭“列出预设”并保存后，`cordis.patch.yml` 写入 `list_presets: false`，会话回复“工具不可用”；重新开启后恢复工具结果；GUI 进程 29388 未变化 |

截图归档在 `real-device/shots/`：`c1-toolcard.png`、`c3-config.png`、`c4-on.png`。

结果文件：[browser-results.json](real-device/results/browser-results.json)。

## 热更新验证

- C4 在同一 GUI 进程内保存开关，插件按新配置重注册工具，没有重启宿主。
- B8、B9 断言插件实例 `fiber.uid` 不变，确认 volatile 配置更新没有重新挂载插件。
- 未单独做前端文案热替换；前端产物由 `pnpm build` 生成并在页面加载时生效。

## 发现的问题

- 均通过，没有阻塞问题。
- mock provider 的 reasoning effort 必须带 `name`，否则宿主返回 `INVALID_MODEL_REASONING`；这是测试桩问题，已修正。
- 后端用例会把开关写进 profile 的 `cordis.patch.yml`；浏览器用例按当前状态归一化后再切换，避免依赖上一轮残留。

## 产物

- 驱动：`real-device/browser-test.mjs`；后端驱动保留在 profile 目录（`run-meta-test.mjs`）与 mock provider。
- 结果：本目录 `results/` 下两个 JSON。
- 截图：`real-device/shots/`。