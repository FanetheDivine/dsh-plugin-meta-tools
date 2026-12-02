# 验证指南：会话列表按 id 与标题筛选

## 前置

- Node.js `>=24.9.0`，pnpm `11.7.0`。
- 在 `worktrees/028-session-list-filters` 下执行命令。
- 依赖已安装：`pnpm install`。

## 自动化验证

```bash
pnpm format && pnpm check     # 格式、类型、lint 与源码测试
pnpm full-check               # 追加构建与产物测试，与 CI 一致
```

预期：全部通过，退出码 0。

定向验证：

```bash
pnpm vitest run tests/session-tools.test.ts tests/contract.test.ts
```

预期：覆盖以下行为。

| 场景 | 预期 |
| --- | --- |
| `session_id: '0F3A'`，存在 id 含 `0f3a` 的会话 | 只返回该会话 |
| `title: 'REFACTOR'`，存在标题 `Login refactor` | 只返回该会话 |
| 同时给出两个片段 | 只返回两者都满足的会话 |
| 片段落在 subagent 的 id 上 | 返回其主会话 |
| 参数为空白字符串 | 等同未提供 |
| 候选 201 个且给出 `title` | 只扫描 200 个，结果含收窄提示 |
| 工具参数清单 | 含 `session_id`、`title`，不含 `query` |

## 发布验证

```bash
npm view dsh-plugin-meta-tools version
```

预期：输出 `0.2.0`。发布由 tag 上的 CI 完成，需等待工作流结束。

## 回滚

发布后发现问题时，发布 `0.2.1` 修正；`0.2.0` 已发出的 tag 不回退。