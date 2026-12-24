# 实机测试报告 0.2.1 feat/036-upgrade-dsh-0-4

## 环境

- 宿主版本：`@deepseek-ai/dsh@0.4.0-alpha.1`
- profile：`rdt-036`（四重隔离，已清理）
- 浏览器：Playwright headless Chrome（中文环境）

## 后端用例

| 用例 | 结果 | 关键断言 |
| --- | --- | --- |
| A1 隔离装载与版本对齐 | 通过 | 宿主版本 `0.4.0-alpha.1`，`entry.fiber.state === 2`，`dist/index.mjs` 与 `dist/client.js` 哈希一致 |
| B1 14 个元工具注册与 `workspace_list` 环境读取 | 通过 | 请求携带全部 14 个元工具，`workspace_list` 通过环境主目录列出 `test-workspace` 且目录状态正常 |
| B2 `workspace_create/rename/remove` 环境链路 | 通过 | 依次完成独立临时工作区注册、重命名与移除，移除结果准确返回环境主目录 |
| B3 `list_models/list_presets` 与 `session_create/list/get` 链路 | 通过 | 列出 `mock-model` 与预设名册，完成子会话创建、列表查询与 `session.v4.jsonl` 日志导出 |
| B4 `volatile` 热重载与非法配置恢复 | 通过 | 关闭与恢复 `workspace_remove` 期间 `fiber.uid` 不变且工具同步注销/注册；未知键报错后恢复配置可重新激活 |

## 浏览器流程

| 流程 | 结果 | 依据 |
| --- | --- | --- |
| C1 对话冒烟 | 通过 | 发送触发消息后返回 `mock：工具返回` 并展示 `workspace_list` 工具卡片 |
| C2 插件页展示 | 通过 | 插件管理双栏导航中「元工具」处于已启用运行态（`status: running`） |
| C3 配置页与 `ModelSelect` 交互保存 | 通过 | `ModelSelect` 展开并选中 `mock-model`（含 `Medium` 推理档位），`PresetSelect` 与 14 个工具开关正常渲染，保存后 `cordis.patch.yml` 写入 `session_model: mock-model` 与 `workspace_remove: false` |
| C4 控制台与页面零报错 | 通过 | 全程监听 `consoleErrors: 0`、`pageErrors: 0` |

## 发现的问题

无阻塞问题；隔离 GUI 进程与临时测试目录已全部清理。
