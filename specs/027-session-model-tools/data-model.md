# 数据模型：迁移会话模型工具

## 配置

| 键 | 类型 | 默认 | 含义 |
| --- | --- | --- | --- |
| `list_models` | boolean，volatile | `true` | 是否向 AI 注册 `list_models` |
| `session_switch_model` | boolean，volatile | `true` | 是否向 AI 注册 `session_model` |
| `list_presets` | boolean，volatile | `true` | 是否向 AI 注册 `list_presets` |

- 两个键是严格校验的合法键，未知键、非布尔值继续报错。
- `session_model` 仍是“新建会话默认模型”的字符串配置，与本功能的开关无关。
- 工具名到开关键的映射由 `TOOL_CONFIG_KEYS` 维护；`session_model` 是唯一不同名的条目。

## 工具：list_models

| 项 | 内容 |
| --- | --- |
| 参数 | 无 |
| 结果 | `providers[]` 与 `skipped[]` |
| 依赖 | `llm`；缺失时执行报错 |
| 取消 | 循环中每个 provider 与 model 前检查 `signal` |

`providers[]`：

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| `provider` | string | provider id |
| `models[].model` | string | model id |
| `models[].efforts` | string[] | 该路由支持的 reasoning effort id；无则为空数组 |

`skipped[]`：

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| `provider` | string | 失败所属 provider |
| `model` | string，可选 | 失败所属 model；缺省表示整个 provider 目录失败 |
| `error` | string | 失败原因 |

## 工具：session_model

| 参数 | 必填 | 说明 |
| --- | --- | --- |
| `session_id` | 否 | 目标会话；省略时用调用方会话 |
| `provider` | 是 | provider id |
| `model` | 是 | model id |
| `effort` | 否 | reasoning effort id |

结果：

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| `sessionId` | string | 目标会话 id |
| `provider` | string | 新 provider |
| `model` | string | 新 model |
| `effort` | string，可选 | 新 effort；未提供时省略 |
| `previous` | object，可选 | 切换前路由；`agent.model.current()` 为空时省略 |
| `archived` | boolean | 该会话是否在归档集合中 |

校验顺序：

1. `provider` 与 `model` 去空白后必须都非空。
2. `session_id` 去空白后为空时取调用方会话；调用方也没有会话时返回参数错误。
3. `llm` 缺失时返回模型选择不可用的错误。
4. `llm.resolveCallConfig` 拒绝时返回无效路由错误，不写会话。
5. 解析 Agent 失败时返回宿主错误。
6. `agent.model.select` 写入新路由，返回结果。

## 状态变化

| 操作 | 状态变化 |
| --- | --- |
| 关闭开关 | 释放该工具的注册；AI 不再看到该工具 |
| 打开开关 | 立即注册，无需重启 |
| 切换模型 | 只改目标会话的路由；进行中的回合保持原路由 |
| 切换已归档会话 | 路由写入被记录的会话；恢复后生效 |
| 列目录遇到单个失败 | 不中断；失败项进入 `skipped` |
## 工具：list_presets

| 项 | 内容 |
| --- | --- |
| 参数 | 无 |
| 结果 | `presets[]` |
| 依赖 | `agentPresets`；缺失或读取失败时执行报错 |

`presets[]`：

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| `id` | string | 预设 id，供 `session_create.agent_preset` 使用 |
| `name` | string | 显示名称；名册没有名称时等于 id |
| `broken` | string，可选 | 不可用原因；存在时该预设不能用于新建会话 |

校验顺序：

1. 读取 `ctx.agentPresets`；缺失时返回 `Preset roster is unavailable: the agentPresets service is not mounted.`。
2. 调 `list()`；失败时返回 `Could not read the preset roster: <原因>`。
3. 按名册顺序映射为 `{ id, name, broken? }`。
