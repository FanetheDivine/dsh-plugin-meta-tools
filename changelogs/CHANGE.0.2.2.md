# Changelog

## [0.2.2] - 2026-12-24

## Unreleased

- 升级 DSH 宿主与前端依赖至 `0.4.0-alpha.1`（对齐 `@deepseek-ai/cordis` `~4.2.2-alpha.3`、`@deepseek-ai/cordis-plugin-loader` `~1.2.2-alpha.3` 与 `@deepseek-ai/schemastery` `~3.20.2-alpha.3`）；工作区工具适配默认环境模型（通过 `defaultEnvironmentId` 与 `environments.mainDirectory` 读取主目录并用文件系统检查目录状态），客户端配置页为 `ModelSelect` 补齐 `useProjection` 属性，关联服务键名迁移为 `remote:models` 与 `remote:agentPresets`。
- 发布流程由 `.dsh/skills/release/scripts/` 提供 `wait-ci-run.sh` 与 `wait-npm-version.sh` 轮询 CI 与 npm 版本，`release` skill 通过相对路径 `./scripts/` 调用；`pnpm dev` 与 `pnpm build` 为 `tsdown` 传入 `--logLevel warn` 抑制常规构建与热重建的 info 级输出。
- 迁移插件模板 `dsh-plugin-template` 的精简 Spec 流程与全部 `.dsh/skills/`：主流程收敛为 7 步，`speckit-clarify` 改造为通用提问规则，补齐 `speckit-*` 安全护栏与 `.specify/templates/research-template.md`，移除 `speckit-checklist` 与 `checklist-template.md`，`.dsh/skills/` 全量 13 个技能与模板版本对齐，同步更新 `AGENTS.md` 与 `docs/development.md`。
- 迁移模板测试与脚本优化：清理非插件脚本、静态文案与前端伪渲染测试，引入 `yaml` 依赖版本校验、全量工具无损 JSON 校验与基于 `tsdown.config.ts`/`package.json` 单一事实源的产物发布防线；新增非 TTY 克制输出轮询脚本 `wait-pr-checks.sh`、`wait-pr-merge.sh`、`wait-ci-run.sh`，修复 `release` 脚本执行顺序。
- 重构实机测试为四重隔离并适配元工具：独立同版本 `@deepseek-ai/dsh` 宿主缓存、独立 `DSH_HOME`、独立 profile 与独立 `test-workspace`，新增 `gui-down.sh` 精确停止 GUI 进程，端到端覆盖元工具装载、开关热重载、真实宿主服务链路、配置页 14 个开关保存与浏览器控制台零报错。
- 升级项目宪章至 v3.0.0（五项测试原则、交付门禁升级为 `full-check`、新增原则 VII「脚本输出克制」、补充 Governance Spec 阶段门禁表），同步更新模板、技能与 `docs/`。

- 实机测试 `gui-up.sh` 在期望端口被占用时改由系统分配空闲端口并从启动日志导出实际端口为 `RDT_GUI_PORT`，占用进程保持运行；新增 `tests/gui-up.test.ts`，同步 `real-device-test` skill 的端口说明与 `pitfalls.md`。
- 宪章升级至 v2.2.0：新增原则 VI（前端 UI 风格），要求涉及前端 UI 的变更符合 DSH 原生视觉与交互风格，优先在原有组件上微调并引用 DSH 自带前端组件与 CSS，偏离时在 Complexity Tracking 记录；`docs/development.md` 的「前端构建」增加原则 VI 链接。
- 精简 `.specify/`：只保留宪章、5 个产物模板、6 个 worktree 脚本与 `worktree-config.yml`，布局改为 `constitution.md`、`worktree-config.yml`、`templates/`、`scripts/`；删除 hook 配置、上游 bash 脚本、integration 清单、workflow 与 `init-options.json`。
- `.dsh/skills/speckit-*` 同步模板：删除 extension hook 检查段与上游脚本调用，按当前分支定位 `specs/<NNN>-<name>/` 并直接读取模板与宪章；新增 `speckit-intake`；`AGENTS.md` 主流程以 `speckit-worktree-create` 为步骤 1，补齐 issue 说明与规划/实施提交规则。
- worktree 脚本同步模板行为：`sync-main.sh --prepare` 整理主工作区，放弃模式关闭 PR 并删除远程分支；`tests/worktree-extension.test.ts` 与 `tests/sync-main.test.ts` 同步覆盖。
- 对齐 `@deepseek-ai/cordis-plugin-include`、`@deepseek-ai/cordis-plugin-group`（`1.2.0`）与 `@deepseek-ai/cosmokit`（`1.10.0`）锁定版本，并补充传递 `peerDependencies` 升级校验规范。
