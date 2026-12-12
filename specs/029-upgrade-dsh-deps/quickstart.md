# Quickstart: 升级后验证与实机测试

## 前置条件

1. 在 worktree 根目录完成依赖安装：`pnpm install`
2. 已安装本机 Chrome（供 Playwright 实机浏览器验证使用）

## 阶段一：静态检查、构建与测试

```sh
pnpm format
pnpm full-check
```

预期结果：

- `pnpm typecheck` 退出码 0。
- `pnpm lint` 退出码 0。
- `pnpm test:code` 退出码 0。
- `pnpm build`（含 `test:dist`）退出码 0。

## 阶段二：串行实机测试（基于 `@deepseek-ai/dsh@0.3.0-rc.1`）

实机测试串行执行，不并行占用同一全局宿主缓存与 GUI 端口。

1. 搭建隔离 profile 并链接安装当前 worktree 插件。
2. 后端实机验证（通过 `runProfile` 与 mock provider）：
   - 插件装载与激活（`fiber.state === 2`）及 `dist` 哈希核对。
   - 工具注册、工具调用（`workspace_list`、`session_list`、`list_models`、`list_presets`、`session_create`、`session_send`）。
   - 配置热更新（关闭并恢复工具开关）与非法配置键报错恢复。
3. 浏览器实机验证（Playwright headless Chrome）：
   - 启动 GUI，打开插件页确认显示「元工具」且处于启用状态。
   - 打开插件配置页，确认默认模型选择器、预设选择器与 14 个工具开关完整渲染。
   - 修改配置并保存，验证写入 `cordis.patch.yml`。
   - 热更新验证：临时修改 `src/client/locales.ts` 中 `config.save` 文案并执行 `pnpm build`，确认运行中页面无需刷新即更新且 GUI 进程号不变，随后还原文案并重建。
4. 清理临时 GUI 进程与测试 profile，将结果记录到 `specs/029-upgrade-dsh-deps/rdt-report.md`（不留本机绝对路径）。

## 阶段三：收尾、合并与发布

1. 运行 `pnpm full-check` 确保最终工作区全部通过。
2. 通过 `speckit-worktree-finish` 完成推送、PR 创建、CI 等待、PR 合并与 worktree 清理，并在主工作区同步 `main`。
3. 校验干净主分支后执行 `pnpm run release` 发布 npm patch 版本。
