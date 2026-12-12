# 实机测试报告 0.2.0 chore/029-upgrade-dsh-deps

## 环境

- 宿主版本：`@deepseek-ai/dsh@0.3.0-rc.1`
- profile：`rdt-029`（隔离测试，已清理）
- 浏览器：Playwright headless Chrome（中文环境）

## 后端用例

| 用例 | 结果 | 关键断言 |
| --- | --- | --- |
| A1 插件装载与产物一致 | 通过 | `entry.fiber.state === 2`，版本 `0.2.0`，`dist/index.mjs` 哈希一致 |
| B1 14 个元工具注册与调用 | 通过 | 请求携带全部 14 个元工具，`workspace_list`、`list_models`、`list_presets` 执行成功 |
| B2 会话操作链路 | 通过 | `session_create` -> `session_send` -> `session_list` -> `session_get` 成功导出 `session.v4.jsonl` |
| B3 volatile 热更新开关 | 通过 | 开关关闭与恢复期间 `fiber.uid` 保持不变，工具清单同步增减 |
| B4 非法配置报错与恢复 | 通过 | 未知键触发配置校验拒绝，恢复默认配置后插件重新激活 |

## 浏览器流程

| 流程 | 结果 | 依据 |
| --- | --- | --- |
| C1 对话冒烟 | 通过 | 发送触发消息后返回 `mock：工具返回`，工具卡片展示 `workspace_list` |
| C2 插件页展示 | 通过 | 已安装列表展示 `dsh-plugin-meta-tools`，启用开关为开 |
| C3 配置页与保存 | 通过 | 渲染「新增会话」模型/预设选择器与 14 个工具开关；修改开关并保存同步写入 `cordis.patch.yml` 并成功还原 |

## 热更新验证

| 项目 | 结果 | 依据 |
| --- | --- | --- |
| 前端文案热更新 | 通过 | 修改 `src/client/locales.ts` 中 `config.save` 文案并运行 `pnpm build`，未刷新页面按钮文案自动更新并随还原重建恢复 |
| GUI 进程保持 | 通过 | 热更新前后 GUI 进程号一致，浏览器无未捕获页面错误（`pageErrors: 0`） |

## 发现的问题

无阻塞问题；实机测试前后均已清理隔离 profile 与临时测试进程。
