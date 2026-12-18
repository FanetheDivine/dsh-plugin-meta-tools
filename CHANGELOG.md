# Changelog

- 实机测试 `gui-up.sh` 在期望端口被占用时改由系统分配空闲端口并从启动日志导出实际端口为 `RDT_GUI_PORT`，占用进程保持运行；新增 `tests/gui-up.test.ts`，同步 `real-device-test` skill 的端口说明与 `pitfalls.md`。
- 宪章升级至 v2.2.0：新增原则 VI（前端 UI 风格），要求涉及前端 UI 的变更符合 DSH 原生视觉与交互风格，优先在原有组件上微调并引用 DSH 自带前端组件与 CSS，偏离时在 Complexity Tracking 记录；`docs/development.md` 的「前端构建」增加原则 VI 链接。
- 精简 `.specify/`：只保留宪章、5 个产物模板、6 个 worktree 脚本与 `worktree-config.yml`，布局改为 `constitution.md`、`worktree-config.yml`、`templates/`、`scripts/`；删除 hook 配置、上游 bash 脚本、integration 清单、workflow 与 `init-options.json`。
- `.dsh/skills/speckit-*` 同步模板：删除 extension hook 检查段与上游脚本调用，按当前分支定位 `specs/<NNN>-<name>/` 并直接读取模板与宪章；新增 `speckit-intake`；`AGENTS.md` 主流程以 `speckit-worktree-create` 为步骤 1，补齐 issue 说明与规划/实施提交规则。
- worktree 脚本同步模板行为：`sync-main.sh --prepare` 整理主工作区，放弃模式关闭 PR 并删除远程分支；`tests/worktree-extension.test.ts` 与 `tests/sync-main.test.ts` 同步覆盖。
- 对齐 `@deepseek-ai/cordis-plugin-include`、`@deepseek-ai/cordis-plugin-group`（`1.2.0`）与 `@deepseek-ai/cosmokit`（`1.10.0`）锁定版本，并补充传递 `peerDependencies` 升级校验规范。
