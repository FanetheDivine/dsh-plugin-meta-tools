# 研究：会话列表按 id 与标题筛选

## 参数命名

**Decision**: 宿主参数名为 `session_id` 与 `title`。

**Rationale**: 现有工具参数统一 snake_case，`session_get`、`session_stop`、`session_send` 已使用 `session_id`。模型按工具说明调用，参数名与同类工具保持一致可减少误用。

**Alternatives considered**: 保留需求里的 camelCase `sessionId`。同一工具内出现两种风格，且与其他会话工具不一致。

## `title` 与 `query`

**Decision**: 移除 `query`，用 `title` 承担同一筛选。

**Rationale**: 两者语义相同。并存的同义参数会让调用方面临二选一，也会让工具说明出现重复条目。

**Alternatives considered**: 保留 `query` 作为兼容别名。增加分支与说明，收益仅覆盖旧调用写法；插件仍在 0.x，工具说明即契约，改名随次版本发布。

## 片段匹配

**Decision**: 参数值 `trim()` 后转小写，空串视为未提供；用 `includes` 匹配。

**Rationale**: 与现有标题筛选写法一致，模型可预期；空白参数不改变结果集。

**Alternatives considered**: 逐字符模糊匹配或正则。两者都会让结果不可预测，且需要新的说明与错误处理。

## subagent 命中

**Decision**: 由 `session_id` 过滤前先算出命中的主会话集合：遍历全部记录，id 命中片段的记录沿父链归并到主会话，集合用于过滤候选。

**Rationale**: 结果始终按主会话输出，片段落在任意成员上都能定位到主会话。复用既有 `rootOf`，不改变分组结构。

**Alternatives considered**: 让 `groupByRoot` 记录成员 id。分组结构要新增字段，收益相同。

## 筛选顺序

**Decision**: 工作区 → 目录 → 归档 → `session_id` → 标题扫描 → 排序取页。

**Rationale**: 标题扫描是唯一读日志的步骤，放在最后可让前面的条件真实缩小扫描范围。排序保持在扫描前，扫描对象仍是最新的候选。

**Alternatives considered**: 先扫标题再按 id 过滤。会读取多余的会话日志。

## 版本与发布

**Decision**: 发布 `0.2.0`，走既有 `pnpm run release` 链路，CI 在 tag 上发布。

**Rationale**: 移除 `query` 属于公开参数改动。发布脚本固定 patch，本次改用 minor 后执行归档与推送。

**Alternatives considered**: `0.1.9`。参数改名会被当作补丁，调用方难以从版本号判断。</think>

<｜DSML｜ calls>
<｜DSML｜ invoke name="write">
<｜DSML｜ parameter name="content" string="true"># 数据模型：会话列表筛选

## 会话记录

宿主 `sessionQuery.listSessions` 返回的记录，本功能只读以下字段。

| 字段 | 类型 | 用途 |
| --- | --- | --- |
| `header.id` | string | 结果 id、`session_id` 片段匹配、父链归并 |
| `header.createdAt` | number | 倒序排序 |
| `header.cwd` | string? | `cwd` 精确筛选与结果字段 |
| `header.parentSession` | string? | 归并到主会话 |
| `live` | boolean | 结果字段 |
| `persisted` | boolean | 现有逻辑使用 |

## 折叠标题

`sessionQuery.readTitleSnapshots(ids, signal)` 的返回值：`{ sessionId, status, value? }`。`value.title.title` 为标题字符串，缺失或失败时不参与 `title` 匹配。

## 输入参数

| 参数 | 类型 | 可选 | 语义 |
| --- | --- | --- | --- |
| `workspace_id` | string | 是 | 工作区已登记的会话 |
| `cwd` | string | 是 | 工作目录完全相等 |
| `session_id` | string | 是 | 主会话或其 subagent 的 id 含该片段，忽略大小写 |
| `title` | string | 是 | 折叠标题含该片段，忽略大小写 |
| `limit` | integer | 是 | 返回条数，1–100，默认 20 |
| `titles` | boolean | 是 | 是否读取折叠标题，默认 true；给出 `title` 时必定读取 |
| `include_archived` | boolean | 是 | 是否包含归档会话，默认 false |

`session_id` 与 `title` 的空白值等同未提供。

## 结果视图

结构保持不变。

```text
SessionListView
├── total: number          # 筛选后的候选总数
├── returned: number       # 本页条数
├── note?: string          # 扫描范围或标题读取失败说明
└── sessions: SessionSummaryView[]
    ├── id: string         # 主会话 id
    ├── title?: string
    ├── cwd?: string
    ├── createdAt: string  # ISO 时间
    ├── live: boolean
    ├── archived: boolean
    └── pinned: boolean
```

## 筛选流水线

1. 全部记录按父链归并为主会话集合，排除调用方所在的主会话。
2. `workspace_id`、`cwd`、`include_archived` 依次过滤。
3. 给出 `session_id` 时，用命中片段的主会话集合过滤候选。
4. 给出 `title` 时，对最新的 200 个候选批量读取标题并保留标题含片段的会话；候选超过 200 时附说明。
5. 按创建时间倒序，取 `limit` 条。

## 状态变化

无持久化状态。调用只读取宿主服务并返回视图。