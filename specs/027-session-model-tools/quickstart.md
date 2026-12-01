# 快速验证：迁移会话模型工具

## 前置条件

- Node.js 24.9+ 与 pnpm 11。
- 在 `worktrees/027-session-model-tools` 内安装依赖：`pnpm install --frozen-lockfile`。
- 真实宿主验证需要一个可用的 DSH 实例与至少一个模型 provider。

## 自动验证

```sh
pnpm format
pnpm check
pnpm build
```

预期：

- `check` 通过类型检查、lint 与 `test:code`。
- `build` 生成 `dist/index.mjs`、`dist/client.js` 与类型声明，并运行 `test:dist`。
- `tests/contract.test.ts` 覆盖 13 个工具的名称、说明、参数与输出 schema。
- `tests/config.test.ts` 覆盖 13 个开关的默认值、校验与冻结。
- `tests/model-tools.test.ts` 覆盖目录遍历、跳过、取消与模型切换。

## 人工场景

1. **查看模型目录**：在会话里让 AI 列出可用模型。预期结果包含每个 provider、model 与支持的 effort；读取失败的条目出现在 `skipped`。
2. **切换本会话模型**：让 AI 换用另一条路由且不传会话 id。预期结果包含 `sessionId`、`previous`，下一轮请求使用新路由。
3. **切换其他会话**：对一个任务会话切换模型。预期进行中的回合不受影响，下一步起生效。
4. **归档会话**：对一个已归档会话切换模型。预期成功且 `archived: true`；恢复后生效。
5. **无效路由**：让 AI 传入不存在的 provider 或 model。预期返回可理解的错误，会话模型不变。
6. **列出预设**：让 AI 列出宿主预设。预期结果包含每个预设的 `id` 与 `name`，损坏项附带 `broken`。
7. **关闭开关**：在“插件”页关闭“列出模型”“切换会话模型”与“列出预设”，保存。预期 AI 的工具列表不再包含三者；重新打开后立即可用。

## 回归检查

- 现有 `session_create` 仍按默认模型、默认预设与显式参数创建会话。
- 配置页“新增会话”区域的模型与预设选择器行为不变。
- `pnpm full-check` 在合并前通过。