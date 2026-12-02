# 契约：session_list

**名称**：`session_list`

**说明**：按创建时间倒序列出会话，含 id、标题与工作目录。可按工作区、工作目录、会话 id 片段、标题片段筛选。调用方会话被排除，subagent 会话归并到主会话。

**参数**：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `workspace_id` | string | 否 | 只列该工作区登记的会话 |
| `cwd` | string | 否 | 只列工作目录完全相等的会话 |
| `session_id` | string | 否 | 只列主会话或其 subagent 的 id 含该片段的会话，忽略大小写 |
| `title` | string | 否 | 只列折叠标题含该片段的会话，忽略大小写 |
| `limit` | integer | 否 | 返回条数，1–100，默认 20 |
| `titles` | boolean | 否 | 是否读取折叠标题，默认 true；给出 `title` 时必定读取 |
| `include_archived` | boolean | 否 | 是否包含归档会话，默认 false |

`query` 不再是参数。

**结果**：

```json
{
  "total": 1,
  "returned": 1,
  "note": "Title matching scanned the newest 200 sessions; add workspace_id, cwd, or session_id to narrow the scan.",
  "sessions": [
    {
      "id": "ses_0f3a...",
      "title": "Login refactor",
      "cwd": "D:\\projects\\app",
      "createdAt": "2026-12-01T08:00:00.000Z",
      "live": false,
      "archived": false,
      "pinned": false
    }
  ]
}
```

**行为**：

- 两项片段参数先裁掉前后空白，空串等同未提供。
- 多项筛选同时给出时取交集。
- `session_id` 先于标题扫描生效，扫描上限按过滤后的候选计算。
- 候选超过 200 个时附 `note`，说明扫描范围与收窄方式。
- 标题读取整批失败时附 `note`，匹配结果为空。

**错误**：

| 条件 | 结果 |
| --- | --- |
| 给出 `workspace_id` 但工作区注册表未挂载 | `Workspace listing is unavailable.` |
| 给出 `workspace_id` 但该工作区不存在 | `No workspace with id '<id>'. Call workspace_list for current ids.` |
| 调用被取消 | 抛出取消结果 |