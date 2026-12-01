# 契约：模型工具

## list_models

**名称**：`list_models`

**说明**：列出宿主当前可用的 provider 与 model，以及每条路由支持的 reasoning effort；用于选择 `session_create` 或 `session_model` 的参数。

**参数**：无。

**结果**：

```json
{
  "providers": [
    { "provider": "deepseek", "models": [{ "model": "deepseek-chat", "efforts": ["low", "high"] }] }
  ],
  "skipped": [
    { "provider": "acme", "model": "beta", "error": "..." }
  ]
}
```

**错误**：

| 条件 | 结果 |
| --- | --- |
| `llm` 未挂载 | `Model catalog is unavailable: the llm service is not mounted.` |
| 调用被取消 | 抛出取消结果，不返回部分目录 |
| 单个 provider/model 失败 | 记入 `skipped`，其余照常返回 |

**开关**：`list_models`，默认 `true`。

**渲染**：JSON 文本。

## session_model

**名称**：`session_model`

**说明**：切换一个会话的模型。新路由从该会话的下一步生效；已开始的回合保持原路由。

**参数**：

| 参数 | 类型 | 必填 | 约束 |
| --- | --- | --- | --- |
| `session_id` | string | 否 | 省略时为调用方会话 |
| `provider` | string | 是 | 去空白后非空 |
| `model` | string | 是 | 去空白后非空 |
| `effort` | string | 否 | 去空白后为空时省略 |

**结果**：

```json
{
  "sessionId": "s-1",
  "provider": "acme",
  "model": "alpha",
  "effort": "high",
  "previous": { "provider": "deepseek", "model": "deepseek-chat" },
  "archived": false
}
```

**错误**：

| 条件 | 结果 |
| --- | --- |
| `provider` 或 `model` 为空 | 参数错误：`provider and model must both be non-empty` |
| 没有目标会话且调用方无会话 | 参数错误：`session_id must name a session, or be omitted for the calling session` |
| `llm` 未挂载 | `Model selection is unavailable: the llm service is not mounted.` |
| 路由无效 | `Invalid model selection: <宿主原因>`，会话不变 |
| 会话不存在 | 宿主错误，会话不变 |

**开关**：`session_switch_model`，默认 `true`。

**渲染**：`session <id> now uses <provider>/<model>`；有 effort 时追加 `(<effort>)`。

## list_presets

**名称**：`list_presets`

**说明**：列出宿主名册中的全部预设，供 AI 把用户说的预设名称映射到 `session_create` 接受的 id。

**参数**：无。

**结果**：

```json
{
  "presets": [
    { "id": "sa-dispatch", "name": "SA-调度会话" },
    { "id": "broken-preset", "name": "broken-preset", "broken": "missing persona" }
  ]
}
```

**错误**：

| 条件 | 结果 |
| --- | --- |
| `agentPresets` 未挂载 | `Preset roster is unavailable: the agentPresets service is not mounted.` |
| `list()` 失败 | `Could not read the preset roster: <宿主原因>` |

**开关**：`list_presets`，默认 `true`。

**渲染**：JSON 文本。

## 兼容性

- 工具名、参数名与结果字段与 lark-bridge `sa-dispatch` 的实现一致。
- lark-bridge 升级本插件后，需要在调度预设的 meta-tools 行关闭 `list_models` 与 `session_switch_model`，再删除自己的实现，避免同名工具重复注册。
- 开关键 `session_switch_model` 是唯一与工具名不同名的开关。